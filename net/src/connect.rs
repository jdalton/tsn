//! Establishing connections: DNS resolution, TCP, TLS. We write our own instead of using an off-the-shelf connector so that errors can be reported in enough detail:
//! when Node's fetch fails, the cause carries a code (ECONNREFUSED, ENOTFOUND, DEPTH_ZERO_SELF_SIGNED_CERT, …) and fixed text,
//! and here we must produce the same.
use std::error::Error;
use std::future::Future;
use std::io;
use std::net::{IpAddr, SocketAddr};
use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll};

use hyper::Uri;
use hyper_util::client::legacy::connect::{Connected, Connection};
use hyper_util::rt::TokioIo;
use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::pki_types::{CertificateDer, ServerName, UnixTime};
use rustls::{CertificateError, DigitallySignedStruct, SignatureScheme};
use tokio::net::TcpStream;
use tokio_rustls::TlsConnector;
use tokio_rustls::client::TlsStream;

use crate::NetErr;

/// A connected connection: plaintext or TLS.
pub enum Conn {
    Plain(TokioIo<TcpStream>),
    Tls(Box<TokioIo<TlsStream<TcpStream>>>),
}

impl hyper::rt::Read for Conn {
    fn poll_read(self: Pin<&mut Self>, cx: &mut Context<'_>, buf: hyper::rt::ReadBufCursor<'_>) -> Poll<io::Result<()>> {
        match self.get_mut() {
            Conn::Plain(s) => Pin::new(s).poll_read(cx, buf),
            Conn::Tls(s) => Pin::new(&mut **s).poll_read(cx, buf),
        }
    }
}
impl hyper::rt::Write for Conn {
    fn poll_write(self: Pin<&mut Self>, cx: &mut Context<'_>, buf: &[u8]) -> Poll<io::Result<usize>> {
        match self.get_mut() {
            Conn::Plain(s) => Pin::new(s).poll_write(cx, buf),
            Conn::Tls(s) => Pin::new(&mut **s).poll_write(cx, buf),
        }
    }
    fn poll_flush(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<io::Result<()>> {
        match self.get_mut() {
            Conn::Plain(s) => Pin::new(s).poll_flush(cx),
            Conn::Tls(s) => Pin::new(&mut **s).poll_flush(cx),
        }
    }
    fn poll_shutdown(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<io::Result<()>> {
        match self.get_mut() {
            Conn::Plain(s) => Pin::new(s).poll_shutdown(cx),
            Conn::Tls(s) => Pin::new(&mut **s).poll_shutdown(cx),
        }
    }
}
impl Connection for Conn {
    fn connected(&self) -> Connected {
        Connected::new()
    }
}

#[derive(Clone)]
pub struct Connector {
    // the TLS configuration and the generation of the default CA list it was made from (tls.rs `default_ca`; 0: the list was never set)
    tls: Arc<std::sync::Mutex<(u64, TlsConnector)>>,
}

impl Connector {
    /// Trusted root certificates are the same as Node's: the bundled Mozilla set (the system certificate store is not consulted), plus those in the file pointed to by the environment variable NODE_EXTRA_CA_CERTS.
    /// tls.setDefaultCACertificates replaces that list for the connections made after it (fetch follows it in Node).
    /// When NODE_TLS_REJECT_UNAUTHORIZED=0 the certificate is not verified (also like Node). Only HTTP/1.1 is spoken.
    pub fn new() -> Self {
        Connector { tls: Arc::new(std::sync::Mutex::new((0, Self::tls(Self::roots())))) }
    }
    fn roots() -> Arc<rustls::RootCertStore> {
        let mut roots = rustls::RootCertStore::empty();
        roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
        if let Ok(path) = std::env::var("NODE_EXTRA_CA_CERTS") {
            use rustls::pki_types::pem::PemObject;
            if let Ok(iter) = CertificateDer::pem_file_iter(&path) {
                roots.add_parsable_certificates(iter.filter_map(|c| c.ok()));
            }
        }
        Arc::new(roots)
    }
    fn tls(roots: Arc<rustls::RootCertStore>) -> TlsConnector {
        #[allow(deprecated)] // here we only need the ring algorithm set
        let provider = Arc::new(rustls::crypto::ring::default_provider());
        // (an empty list trusts nobody; rustls makes no verifier of one)
        let nobody = roots.is_empty();
        let roots = if nobody { Self::roots() } else { roots };
        let inner = rustls::client::WebPkiServerVerifier::builder_with_provider(roots, Arc::clone(&provider)).build().expect("tsn: 根证书配不起来");
        let insecure = std::env::var("NODE_TLS_REJECT_UNAUTHORIZED").is_ok_and(|v| v == "0");
        let mut config = rustls::ClientConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .expect("tsn: TLS 配不起来")
            .dangerous()
            .with_custom_certificate_verifier(Arc::new(Verifier { inner, insecure, nobody }))
            .with_no_client_auth();
        config.alpn_protocols = vec![b"http/1.1".to_vec()];
        TlsConnector::from(Arc::new(config))
    }
    fn current(&self) -> TlsConnector {
        let mut cur = self.tls.lock().unwrap_or_else(|e| e.into_inner());
        if let Some((generation, roots)) = crate::tls::default_ca(cur.0) {
            *cur = (generation, Self::tls(roots));
        }
        cur.1.clone()
    }
}

impl tower_service::Service<Uri> for Connector {
    type Response = Conn;
    type Error = Box<dyn Error + Send + Sync>;
    type Future = Pin<Box<dyn Future<Output = Result<Conn, Self::Error>> + Send>>;
    fn poll_ready(&mut self, _: &mut Context<'_>) -> Poll<Result<(), Self::Error>> {
        Poll::Ready(Ok(()))
    }
    fn call(&mut self, uri: Uri) -> Self::Future {
        let tls = self.current();
        Box::pin(async move { connect(uri, tls).await.map_err(|e| Box::new(e) as Box<dyn Error + Send + Sync>) })
    }
}

const CONNECT_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(10);

async fn connect(uri: Uri, tls: TlsConnector) -> Result<Conn, NetErr> {
    let https = uri.scheme_str() == Some("https");
    let host = uri.host().unwrap_or("").trim_start_matches('[').trim_end_matches(']').to_string();
    let port = uri.port_u16().unwrap_or(if https { 443 } else { 80 });
    let addrs: Vec<IpAddr> = match host.parse::<IpAddr>() {
        Ok(ip) => vec![ip],
        Err(_) => {
            let h = host.clone();
            tokio::task::spawn_blocking(move || resolve(&h)).await.map_err(|_| NetErr::failed("getaddrinfo failed", ""))??
        }
    };
    let mut last = NetErr::failed(format!("getaddrinfo ENOTFOUND {host}"), "ENOTFOUND");
    let mut stream = None;
    for ip in addrs {
        // Wait at most 10 seconds to connect to one address (undici's default)
        match tokio::time::timeout(CONNECT_TIMEOUT, TcpStream::connect(SocketAddr::new(ip, port))).await {
            Ok(Ok(s)) => {
                stream = Some(s);
                break;
            }
            Ok(Err(e)) => {
                let code = errno_name(e.raw_os_error().unwrap_or(0));
                last = NetErr::failed(format!("connect {code} {ip}:{port}"), code);
            }
            Err(_) => {
                last = NetErr { message: "fetch failed", cause_name: "ConnectTimeoutError", cause_message: format!("Connect Timeout Error (attempted address: {host}:{port}, timeout: 10000ms)"), cause_code: "UND_ERR_CONNECT_TIMEOUT".into() };
            }
        }
    }
    let Some(stream) = stream else { return Err(last) };
    let _ = stream.set_nodelay(true);
    if !https {
        return Ok(Conn::Plain(TokioIo::new(stream)));
    }
    let name = ServerName::try_from(host.clone()).map_err(|_| NetErr::failed("invalid server name", ""))?;
    match tls.connect(name, stream).await {
        Ok(s) => Ok(Conn::Tls(Box::new(TokioIo::new(s)))),
        Err(e) => Err(explain_tls(&e, &host)),
    }
}

/// DNS resolution (blocking getaddrinfo, called on the blocking thread pool). On error the code follows Node: not found is ENOTFOUND, others are EAI_xxx.
fn resolve(host: &str) -> Result<Vec<IpAddr>, NetErr> {
    let Ok(c) = std::ffi::CString::new(host) else { return Err(NetErr::failed(format!("getaddrinfo ENOTFOUND {host}"), "ENOTFOUND")) };
    let mut hints: libc::addrinfo = unsafe { std::mem::zeroed() };
    hints.ai_socktype = libc::SOCK_STREAM;
    let mut res: *mut libc::addrinfo = std::ptr::null_mut();
    let rc = unsafe { libc::getaddrinfo(c.as_ptr(), std::ptr::null(), &hints, &mut res) };
    if rc != 0 {
        let code = match rc {
            libc::EAI_NONAME | libc::EAI_NODATA => "ENOTFOUND",
            libc::EAI_AGAIN => "EAI_AGAIN",
            libc::EAI_FAIL => "EAI_FAIL",
            libc::EAI_MEMORY => "EAI_MEMORY",
            libc::EAI_FAMILY => "EAI_FAMILY",
            libc::EAI_SERVICE => "EAI_SERVICE",
            libc::EAI_SOCKTYPE => "EAI_SOCKTYPE",
            _ => "EAI_FAIL",
        };
        return Err(NetErr::failed(format!("getaddrinfo {code} {host}"), code));
    }
    let mut out = Vec::new();
    let mut p = res;
    while !p.is_null() {
        let ai = unsafe { &*p };
        if ai.ai_family == libc::AF_INET {
            let sa = unsafe { &*(ai.ai_addr as *const libc::sockaddr_in) };
            out.push(IpAddr::from(u32::from_be(sa.sin_addr.s_addr).to_be_bytes()));
        } else if ai.ai_family == libc::AF_INET6 {
            let sa = unsafe { &*(ai.ai_addr as *const libc::sockaddr_in6) };
            out.push(IpAddr::from(sa.sin6_addr.s6_addr));
        }
        p = ai.ai_next;
    }
    unsafe { libc::freeaddrinfo(res) };
    if out.is_empty() {
        return Err(NetErr::failed(format!("getaddrinfo ENOTFOUND {host}"), "ENOTFOUND"));
    }
    Ok(out)
}

fn errno_name(no: i32) -> &'static str {
    match no {
        libc::ECONNREFUSED => "ECONNREFUSED",
        libc::ECONNRESET => "ECONNRESET",
        libc::ETIMEDOUT => "ETIMEDOUT",
        libc::ENETUNREACH => "ENETUNREACH",
        libc::EHOSTUNREACH => "EHOSTUNREACH",
        libc::EADDRNOTAVAIL => "EADDRNOTAVAIL",
        libc::EPIPE => "EPIPE",
        libc::EACCES => "EACCES",
        libc::EINVAL => "EINVAL",
        libc::EMFILE => "EMFILE",
        _ => "UNKNOWN",
    }
}

/// Certificate verification. Wraps rustls's built-in verification, just for two things:
/// - the "unknown issuer" failure is split into several codes by Node (OpenSSL); here we split it the same way;
/// - allow it through when NODE_TLS_REJECT_UNAUTHORIZED=0.
#[derive(Debug)]
struct Verifier {
    inner: Arc<rustls::client::WebPkiServerVerifier>,
    insecure: bool,
    nobody: bool,
}

fn self_signed(cert: &CertificateDer<'_>) -> bool {
    webpki::EndEntityCert::try_from(cert).is_ok_and(|c| c.issuer() == c.subject())
}

impl ServerCertVerifier for Verifier {
    fn verify_server_cert(&self, end_entity: &CertificateDer<'_>, intermediates: &[CertificateDer<'_>], server_name: &ServerName<'_>, ocsp: &[u8], now: UnixTime) -> Result<ServerCertVerified, rustls::Error> {
        if self.insecure {
            return Ok(ServerCertVerified::assertion());
        }
        let verdict = match self.inner.verify_server_cert(end_entity, intermediates, server_name, ocsp, now) {
            Ok(_) if self.nobody => Err(rustls::Error::InvalidCertificate(CertificateError::UnknownIssuer)),
            v => v,
        };
        match verdict {
            // Expired, name mismatch: each has its own wording, reported as-is
            Err(rustls::Error::InvalidCertificate(
                e @ (CertificateError::Expired
                | CertificateError::ExpiredContext { .. }
                | CertificateError::NotValidYet
                | CertificateError::NotValidYetContext { .. }
                | CertificateError::NotValidForName
                | CertificateError::NotValidForNameContext { .. }),
            )) => Err(rustls::Error::InvalidCertificate(e)),
            // Other verification failures: a self-signed certificate is a category of its own (in rustls it may be reported as "unknown issuer" or as
            // "using a CA certificate as a server certificate", and Node calls both DEPTH_ZERO_SELF_SIGNED_CERT); the remaining "unknown issuer" cases are subdivided by the shape of the certificate chain
            Err(rustls::Error::InvalidCertificate(e)) => {
                let code = if self_signed(end_entity) {
                    "DEPTH_ZERO_SELF_SIGNED_CERT"
                } else if !matches!(e, CertificateError::UnknownIssuer) {
                    return Err(rustls::Error::InvalidCertificate(e));
                } else if intermediates.iter().any(self_signed) {
                    "SELF_SIGNED_CERT_IN_CHAIN"
                } else if intermediates.is_empty() {
                    "UNABLE_TO_VERIFY_LEAF_SIGNATURE"
                } else {
                    "UNABLE_TO_GET_ISSUER_CERT_LOCALLY"
                };
                Err(rustls::Error::General(format!("tsn:{code}")))
            }
            r => r,
        }
    }
    fn verify_tls12_signature(&self, message: &[u8], cert: &CertificateDer<'_>, dss: &DigitallySignedStruct) -> Result<HandshakeSignatureValid, rustls::Error> {
        self.inner.verify_tls12_signature(message, cert, dss)
    }
    fn verify_tls13_signature(&self, message: &[u8], cert: &CertificateDer<'_>, dss: &DigitallySignedStruct) -> Result<HandshakeSignatureValid, rustls::Error> {
        self.inner.verify_tls13_signature(message, cert, dss)
    }
    fn supported_verify_schemes(&self) -> Vec<SignatureScheme> {
        self.inner.supported_verify_schemes()
    }
}

/// The name in the certificate doesn't match the host being connected to: Node's wording. presented is the name(s) listed in the certificate (the form rustls gives is DnsName("a.com") / IpAddress(1.2.3.4)).
fn altname_message(host: &str, presented: &[String]) -> String {
    let mut dns = Vec::new();
    let mut ips = Vec::new();
    for p in presented {
        if let Some(d) = p.strip_prefix("DnsName(\"").and_then(|r| r.strip_suffix("\")")) {
            dns.push(format!("DNS:{d}"));
        } else if let Some(i) = p.strip_prefix("IpAddress(").and_then(|r| r.strip_suffix(')')) {
            ips.push(i.to_string());
        }
    }
    if host.parse::<IpAddr>().is_ok() {
        format!("Hostname/IP does not match certificate's altnames: IP: {host} is not in the cert's list: {}", ips.join(", "))
    } else {
        let mut all = dns;
        all.extend(ips.iter().map(|i| format!("IP Address:{i}")));
        format!("Hostname/IP does not match certificate's altnames: Host: {host}. is not in the cert's altnames: {}", all.join(", "))
    }
}

/// TLS handshake failure: translated into Node's wording.
fn explain_tls(e: &io::Error, host: &str) -> NetErr {
    let Some(r) = e.get_ref().and_then(|x| x.downcast_ref::<rustls::Error>()) else {
        return match e.raw_os_error() {
            Some(no) => NetErr::failed(format!("read {}", errno_name(no)), errno_name(no)),
            // the peer closed the connection mid-handshake
            None => NetErr::failed("Client network socket disconnected before secure TLS connection was established", "ECONNRESET"),
        };
    };
    let (msg, code): (String, &str) = match r {
        rustls::Error::General(g) if g.starts_with("tsn:") => {
            let code = match &g[4..] {
                "DEPTH_ZERO_SELF_SIGNED_CERT" => "DEPTH_ZERO_SELF_SIGNED_CERT",
                "SELF_SIGNED_CERT_IN_CHAIN" => "SELF_SIGNED_CERT_IN_CHAIN",
                "UNABLE_TO_VERIFY_LEAF_SIGNATURE" => "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
                _ => "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
            };
            let msg = match code {
                // Node 24 appends a hint to these two (not to the other issuer errors)
                "DEPTH_ZERO_SELF_SIGNED_CERT" => "self-signed certificate; if the root CA is installed locally, try running Node.js with --use-system-ca",
                "SELF_SIGNED_CERT_IN_CHAIN" => "self-signed certificate in certificate chain",
                "UNABLE_TO_VERIFY_LEAF_SIGNATURE" => "unable to verify the first certificate; if the root CA is installed locally, try running Node.js with --use-system-ca",
                _ => "unable to get local issuer certificate",
            };
            (msg.into(), code)
        }
        rustls::Error::InvalidCertificate(CertificateError::Expired) | rustls::Error::InvalidCertificate(CertificateError::ExpiredContext { .. }) => ("certificate has expired".into(), "CERT_HAS_EXPIRED"),
        rustls::Error::InvalidCertificate(CertificateError::NotValidYet) | rustls::Error::InvalidCertificate(CertificateError::NotValidYetContext { .. }) => ("certificate is not yet valid".into(), "CERT_NOT_YET_VALID"),
        rustls::Error::InvalidCertificate(CertificateError::NotValidForName) => (altname_message(host, &[]), "ERR_TLS_CERT_ALTNAME_INVALID"),
        rustls::Error::InvalidCertificate(CertificateError::NotValidForNameContext { presented, .. }) => (altname_message(host, presented), "ERR_TLS_CERT_ALTNAME_INVALID"),
        other => (other.to_string(), "ERR_SSL_HANDSHAKE_FAILURE"),
    };
    NetErr::failed(msg, code)
}

/// Errors from sending the request and waiting for the response head: walk the cause chain layer by layer, and translate recognized ones into Node's wording.
pub fn explain(e: &hyper_util::client::legacy::Error) -> NetErr {
    let mut cur: Option<&(dyn Error + 'static)> = Some(e);
    while let Some(x) = cur {
        if let Some(n) = x.downcast_ref::<NetErr>() {
            return n.clone();
        }
        if let Some(h) = x.downcast_ref::<hyper::Error>()
            && let Some(n) = explain_hyper(h, "fetch failed")
        {
            return n;
        }
        if let Some(i) = x.downcast_ref::<io::Error>()
            && let Some(no) = i.raw_os_error()
        {
            return NetErr::failed(format!("read {}", errno_name(no)), errno_name(no));
        }
        cur = x.source();
    }
    NetErr::failed(e.to_string(), "")
}

fn explain_hyper(h: &hyper::Error, message: &'static str) -> Option<NetErr> {
    // First check whether it's a syscall error (the peer reset the connection)
    let mut cur: Option<&(dyn Error + 'static)> = h.source();
    while let Some(x) = cur {
        if let Some(i) = x.downcast_ref::<io::Error>()
            && let Some(no) = i.raw_os_error()
        {
            return Some(NetErr { message, cause_name: "Error", cause_message: format!("read {}", errno_name(no)), cause_code: errno_name(no).into() });
        }
        cur = x.source();
    }
    if h.is_incomplete_message() || h.is_canceled() || h.is_closed() {
        return Some(NetErr::socket(message));
    }
    if h.is_parse() {
        return Some(NetErr { message, cause_name: "HTTPParserError", cause_message: h.to_string(), cause_code: "HPE_INVALID".into() });
    }
    None
}

/// Errors from reading the response body partway: fetch's wording there is TypeError: terminated.
pub fn explain_body(h: &hyper::Error) -> NetErr {
    explain_hyper(h, "terminated").unwrap_or_else(|| NetErr::socket("terminated"))
}
