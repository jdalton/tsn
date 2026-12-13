//! node:tls sessions: sans-IO rustls connections driven synchronously from the main thread (rt/tsn_tls.h,
//! lib/classes/tls.ts TLSWrap). Nothing here does I/O or runs on the background thread: TypeScript reads ciphertext
//! from the socket and feeds it in (tsn_tls_feed), takes the plaintext out (tsn_tls_take 0), hands plaintext to encrypt
//! (tsn_tls_write) and writes the resulting ciphertext to the socket (tsn_tls_take 1).
//!
//! Differences from rustls' defaults, to behave like Node (OpenSSL):
//! - A client does not fail the handshake when the server's certificate does not verify: the verification result is
//!   recorded (an OpenSSL X509_V_ERR code name and its text, tsn_tls_info 4 / 5) and TLSSocket decides, from
//!   rejectUnauthorized, whether to destroy the socket with it (Node's onConnectSecure). The host name is not checked
//!   here either: tls.checkServerIdentity does it in TypeScript, as in Node.
//! - Root certificates: Node's bundled Mozilla set (webpki-root-certs, as full certificates so that
//!   tls.rootCertificates / getCACertificates can return PEMs) plus NODE_EXTRA_CA_CERTS; tls.setDefaultCACertificates
//!   replaces that default store; a context's `ca` option replaces it for that context.
//!
//! Also: a small X.509 reader (getPeerCertificate's fields, x509_info) and PEM helpers.
use std::collections::HashMap;
use std::io::{Read, Write};
use std::sync::{Arc, Mutex, OnceLock};

use rustls::client::danger::{HandshakeSignatureValid, ServerCertVerified, ServerCertVerifier};
use rustls::pki_types::pem::PemObject;
use rustls::pki_types::{CertificateDer, PrivateKeyDer, ServerName, UnixTime};
use rustls::{CertificateError, DigitallySignedStruct, SignatureScheme};

// ---------------------------------------------------------------------------------------------------------------
// state
// ---------------------------------------------------------------------------------------------------------------

enum Ctx {
    Client { roots: Arc<rustls::RootCertStore>, alpn: Vec<Vec<u8>>, versions: Vec<&'static rustls::SupportedProtocolVersion> },
    Server(Arc<rustls::ServerConfig>),
}

struct Sess {
    conn: rustls::Connection,
    plain: Vec<u8>,
    peer_closed: bool,
    error: Option<String>,
    verify: Arc<Mutex<Option<(&'static str, &'static str)>>>,
}

struct State {
    next: u64,
    ctxs: HashMap<u64, Ctx>,
    sessions: HashMap<u64, Sess>,
    last_error: String,
    // the default CA store (None: bundled + NODE_EXTRA_CA_CERTS) and its parsed form
    default_store: Option<Vec<CertificateDer<'static>>>,
    default_roots: Option<Arc<rustls::RootCertStore>>,
    // client contexts are immutable and never freed by TypeScript (a SecureContext per tls.connect has no finalizer):
    // identical ones share one id. Key: the options' bytes plus the default store's generation when it is used
    client_ids: HashMap<Vec<u8>, u64>,
    default_gen: u64,
}

fn state() -> std::sync::MutexGuard<'static, State> {
    static S: OnceLock<Mutex<State>> = OnceLock::new();
    S.get_or_init(|| Mutex::new(State { next: 1, ctxs: HashMap::new(), sessions: HashMap::new(), last_error: String::new(), default_store: None, default_roots: None, client_ids: HashMap::new(), default_gen: 0 }))
        .lock()
        .unwrap_or_else(|e| e.into_inner())
}

fn provider() -> Arc<rustls::crypto::CryptoProvider> {
    static P: OnceLock<Arc<rustls::crypto::CryptoProvider>> = OnceLock::new();
    P.get_or_init(|| Arc::new(rustls::crypto::ring::default_provider())).clone()
}

unsafe fn bytes<'a>(p: *const u8, n: usize) -> &'a [u8] {
    if p.is_null() || n == 0 { &[] } else { unsafe { std::slice::from_raw_parts(p, n) } }
}

unsafe fn give(v: Vec<u8>, out: *mut *mut u8, out_len: *mut usize) {
    unsafe {
        *out_len = v.len();
        *out = if v.is_empty() { std::ptr::null_mut() } else { Box::into_raw(v.into_boxed_slice()) as *mut u8 };
    }
}

// ---------------------------------------------------------------------------------------------------------------
// root certificates
// ---------------------------------------------------------------------------------------------------------------

fn bundled() -> &'static [CertificateDer<'static>] {
    webpki_root_certs::TLS_SERVER_ROOT_CERTS
}

fn pem_certs(data: &[u8]) -> Result<Vec<CertificateDer<'static>>, ()> {
    let mut v = Vec::new();
    for c in CertificateDer::pem_slice_iter(data) {
        v.push(c.map_err(|_| ())?);
    }
    Ok(v)
}

fn extra() -> &'static [CertificateDer<'static>] {
    static E: OnceLock<Vec<CertificateDer<'static>>> = OnceLock::new();
    E.get_or_init(|| match std::env::var("NODE_EXTRA_CA_CERTS") {
        Ok(path) => std::fs::read(path).ok().and_then(|d| pem_certs(&d).ok()).unwrap_or_default(),
        Err(_) => Vec::new(),
    })
}

fn system() -> Vec<CertificateDer<'static>> {
    let mut files: Vec<String> = Vec::new();
    if let Ok(f) = std::env::var("SSL_CERT_FILE") {
        files.push(f);
    }
    files.extend(["/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt", "/etc/ssl/ca-bundle.pem", "/etc/ssl/cert.pem"].iter().map(|s| s.to_string()));
    for f in files {
        if let Ok(d) = std::fs::read(&f) {
            let v: Vec<_> = CertificateDer::pem_slice_iter(&d).filter_map(|c| c.ok()).collect();
            if !v.is_empty() {
                return v;
            }
        }
    }
    Vec::new()
}

fn default_certs(st: &State) -> Vec<CertificateDer<'static>> {
    match &st.default_store {
        Some(v) => v.clone(),
        None => bundled().iter().chain(extra().iter()).cloned().collect(),
    }
}

fn store_of(certs: &[CertificateDer<'static>]) -> Arc<rustls::RootCertStore> {
    let mut roots = rustls::RootCertStore::empty();
    roots.add_parsable_certificates(certs.iter().cloned());
    Arc::new(roots)
}

fn default_roots(st: &mut State) -> Arc<rustls::RootCertStore> {
    if let Some(r) = &st.default_roots {
        return r.clone();
    }
    let r = store_of(&default_certs(st));
    st.default_roots = Some(r.clone());
    r
}

/// The default CA list for `fetch` (connect.rs), when it changed after `seen` (a generation; 0 is the list nobody set).
pub fn default_ca(seen: u64) -> Option<(u64, Arc<rustls::RootCertStore>)> {
    let mut st = state();
    (st.default_gen != seen).then(|| (st.default_gen, default_roots(&mut st)))
}

const B64: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

fn base64(data: &[u8]) -> String {
    let mut s = String::with_capacity(data.len().div_ceil(3) * 4);
    for ch in data.chunks(3) {
        let b = [ch[0], *ch.get(1).unwrap_or(&0), *ch.get(2).unwrap_or(&0)];
        let n = (b[0] as u32) << 16 | (b[1] as u32) << 8 | b[2] as u32;
        for i in 0..4 {
            if i <= ch.len() { s.push(B64[(n >> (18 - 6 * i) & 63) as usize] as char) } else { s.push('=') }
        }
    }
    s
}

/// A certificate as PEM (64-column base64, no trailing newline: the form of Node's tls.rootCertificates entries).
fn to_pem(der: &[u8]) -> String {
    let b = base64(der);
    let mut s = String::from("-----BEGIN CERTIFICATE-----\n");
    for line in b.as_bytes().chunks(64) {
        s.push_str(std::str::from_utf8(line).unwrap());
        s.push('\n');
    }
    s.push_str("-----END CERTIFICATE-----");
    s
}

// ---------------------------------------------------------------------------------------------------------------
// certificate verification (client): record, don't fail
// ---------------------------------------------------------------------------------------------------------------

#[derive(Debug)]
struct Recorder {
    inner: Arc<rustls::client::WebPkiServerVerifier>,
    result: Arc<Mutex<Option<(&'static str, &'static str)>>>,
}

fn self_signed(cert: &CertificateDer<'_>) -> bool {
    webpki::EndEntityCert::try_from(cert).is_ok_and(|c| c.issuer() == c.subject())
}

/// A failed verification as OpenSSL's X509_V_ERR code name and X509_verify_cert_error_string text.
fn verify_code(e: &CertificateError, end_entity: &CertificateDer<'_>, intermediates: &[CertificateDer<'_>]) -> Option<(&'static str, &'static str)> {
    Some(match e {
        CertificateError::NotValidForName | CertificateError::NotValidForNameContext { .. } => return None,
        CertificateError::Expired | CertificateError::ExpiredContext { .. } => ("CERT_HAS_EXPIRED", "certificate has expired"),
        CertificateError::NotValidYet | CertificateError::NotValidYetContext { .. } => ("CERT_NOT_YET_VALID", "certificate is not yet valid"),
        CertificateError::Revoked => ("CERT_REVOKED", "certificate revoked"),
        _ if self_signed(end_entity) => ("DEPTH_ZERO_SELF_SIGNED_CERT", "self-signed certificate"),
        CertificateError::UnknownIssuer => {
            if intermediates.iter().any(self_signed) {
                ("SELF_SIGNED_CERT_IN_CHAIN", "self-signed certificate in certificate chain")
            } else if intermediates.is_empty() {
                ("UNABLE_TO_VERIFY_LEAF_SIGNATURE", "unable to verify the first certificate")
            } else {
                ("UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "unable to get local issuer certificate")
            }
        }
        CertificateError::BadSignature => ("CERT_SIGNATURE_FAILURE", "certificate signature failure"),
        CertificateError::InvalidPurpose | CertificateError::InvalidPurposeContext { .. } => ("INVALID_PURPOSE", "unsupported certificate purpose"),
        _ => ("CERT_REJECTED", "certificate rejected"),
    })
}

impl ServerCertVerifier for Recorder {
    fn verify_server_cert(&self, end_entity: &CertificateDer<'_>, intermediates: &[CertificateDer<'_>], server_name: &ServerName<'_>, ocsp: &[u8], now: UnixTime) -> Result<ServerCertVerified, rustls::Error> {
        let r = match self.inner.verify_server_cert(end_entity, intermediates, server_name, ocsp, now) {
            Ok(_) => None,
            Err(rustls::Error::InvalidCertificate(e)) => verify_code(&e, end_entity, intermediates),
            Err(_) => Some(("CERT_REJECTED", "certificate rejected")),
        };
        *self.result.lock().unwrap() = r;
        Ok(ServerCertVerified::assertion())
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

// ---------------------------------------------------------------------------------------------------------------
// contexts and sessions
// ---------------------------------------------------------------------------------------------------------------

fn versions(minv: &[u8], maxv: &[u8]) -> Vec<&'static rustls::SupportedProtocolVersion> {
    let lo = if minv == b"TLSv1.3" { 3 } else { 2 };
    let hi = if maxv == b"TLSv1.2" { 2 } else { 3 };
    let mut v = Vec::new();
    if hi >= 3 && lo <= 3 {
        v.push(&rustls::version::TLS13);
    }
    if lo <= 2 && hi >= 2 {
        v.push(&rustls::version::TLS12);
    }
    v
}

fn alpn_list(alpn: &[u8]) -> Vec<Vec<u8>> {
    if alpn.is_empty() { Vec::new() } else { alpn.split(|&b| b == b'\n').map(|s| s.to_vec()).collect() }
}

fn ctx_new(server: bool, cert: &[u8], key: &[u8], ca: &[u8], has_ca: bool, alpn: &[u8], minv: &[u8], maxv: &[u8]) -> Result<Ctx, String> {
    let vers = versions(minv, maxv);
    if vers.is_empty() {
        return Err("no protocols available".into());
    }
    if server {
        let chain = pem_certs(cert).map_err(|_| "cert".to_string())?;
        if chain.is_empty() {
            return Err("cert".into());
        }
        let key = PrivateKeyDer::from_pem_slice(key).map_err(|e| format!("key: {e:?}"))?;
        let mut config = rustls::ServerConfig::builder_with_provider(provider())
            .with_protocol_versions(&vers)
            .map_err(|e| e.to_string())?
            .with_no_client_auth()
            .with_single_cert(chain, key)
            .map_err(|e| format!("key: {e}"))?;
        config.alpn_protocols = alpn_list(alpn);
        config.ignore_client_order = false;
        return Ok(Ctx::Server(Arc::new(config)));
    }
    let roots = if has_ca {
        let certs = pem_certs(ca).map_err(|_| "cert".to_string())?;
        store_of(&certs)
    } else {
        default_roots(&mut state())
    };
    Ok(Ctx::Client { roots, alpn: alpn_list(alpn), versions: vers })
}

fn sess_new(ctx: &Ctx, name: &[u8]) -> Result<Sess, String> {
    let verify = Arc::new(Mutex::new(None));
    let mut conn: rustls::Connection = match ctx {
        Ctx::Server(cfg) => rustls::ServerConnection::new(cfg.clone()).map_err(|e| e.to_string())?.into(),
        Ctx::Client { roots, alpn, versions } => {
            let inner = rustls::client::WebPkiServerVerifier::builder_with_provider(roots.clone(), provider())
                .build()
                .map_err(|e| e.to_string())?;
            let mut cfg = rustls::ClientConfig::builder_with_provider(provider())
                .with_protocol_versions(versions)
                .map_err(|e| e.to_string())?
                .dangerous()
                .with_custom_certificate_verifier(Arc::new(Recorder { inner, result: verify.clone() }))
                .with_no_client_auth();
            cfg.alpn_protocols = alpn.clone();
            cfg.resumption = rustls::client::Resumption::disabled();
            let host = std::str::from_utf8(name).unwrap_or("localhost");
            let sn = ServerName::try_from(host.trim_start_matches('[').trim_end_matches(']').to_string())
                .or_else(|_| ServerName::try_from("localhost".to_string()))
                .map_err(|e| e.to_string())?;
            rustls::ClientConnection::new(Arc::new(cfg), sn).map_err(|e| e.to_string())?.into()
        }
    };
    conn.set_buffer_limit(None);
    Ok(Sess { conn, plain: Vec::new(), peer_closed: false, error: None, verify })
}

impl Sess {
    /// Move whatever plaintext the session has decrypted into `plain`; notice close_notify.
    fn drain(&mut self) {
        let mut buf = [0u8; 16384];
        loop {
            match self.conn.reader().read(&mut buf) {
                Ok(0) => {
                    self.peer_closed = true;
                    return;
                }
                Ok(n) => self.plain.extend_from_slice(&buf[..n]),
                Err(_) => return,
            }
        }
    }

    fn feed(&mut self, mut data: &[u8]) -> i32 {
        if self.error.is_some() {
            return -1;
        }
        if data.is_empty() {
            // transport EOF
            let _ = self.conn.read_tls(&mut data);
            return 0;
        }
        while !data.is_empty() {
            if let Err(e) = self.conn.read_tls(&mut data) {
                self.error = Some(e.to_string());
                return -1;
            }
            if let Err(e) = self.conn.process_new_packets() {
                self.error = Some(e.to_string());
                return -1;
            }
            self.drain();
        }
        0
    }

    fn take_cipher(&mut self) -> Vec<u8> {
        let mut out = Vec::new();
        while self.conn.wants_write() {
            match self.conn.write_tls(&mut out) {
                Ok(0) | Err(_) => break,
                Ok(_) => {}
            }
        }
        out
    }

    fn state(&self) -> i32 {
        let mut s = 0;
        if self.conn.is_handshaking() {
            s |= 1;
        }
        if self.peer_closed {
            s |= 2;
        }
        if self.error.is_some() {
            s |= 4;
        }
        if !self.plain.is_empty() {
            s |= 8;
        }
        if self.conn.wants_write() {
            s |= 16;
        }
        s
    }
}

/// OpenSSL's name of a cipher suite (TLS 1.3 suites keep the standard name).
fn openssl_cipher(std_name: &str) -> String {
    let table = [
        ("TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256", "ECDHE-RSA-AES128-GCM-SHA256"),
        ("TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384", "ECDHE-RSA-AES256-GCM-SHA384"),
        ("TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256", "ECDHE-RSA-CHACHA20-POLY1305"),
        ("TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256", "ECDHE-ECDSA-AES128-GCM-SHA256"),
        ("TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384", "ECDHE-ECDSA-AES256-GCM-SHA384"),
        ("TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256", "ECDHE-ECDSA-CHACHA20-POLY1305"),
    ];
    table.iter().find(|(s, _)| *s == std_name).map(|(_, o)| o.to_string()).unwrap_or_else(|| std_name.to_string())
}

fn info(s: &Sess, what: i32) -> Vec<u8> {
    let suite_std = || s.conn.negotiated_cipher_suite().map(|c| format!("{:?}", c.suite()).replacen("TLS13_", "TLS_", 1)).unwrap_or_default();
    match what {
        0 => s.conn.alpn_protocol().map(|a| a.to_vec()).unwrap_or_default(),
        1 => match s.conn.protocol_version() {
            Some(rustls::ProtocolVersion::TLSv1_3) => b"TLSv1.3".to_vec(),
            Some(rustls::ProtocolVersion::TLSv1_2) => b"TLSv1.2".to_vec(),
            Some(v) => format!("{v:?}").into_bytes(),
            None => Vec::new(),
        },
        2 => openssl_cipher(&suite_std()).into_bytes(),
        3 => suite_std().into_bytes(),
        4 => s.verify.lock().unwrap().map(|v| v.0.as_bytes().to_vec()).unwrap_or_default(),
        5 => s.verify.lock().unwrap().map(|v| v.1.as_bytes().to_vec()).unwrap_or_default(),
        6 => match &s.conn {
            rustls::Connection::Server(c) => c.server_name().map(|n| n.as_bytes().to_vec()).unwrap_or_default(),
            _ => Vec::new(),
        },
        7 => s.error.clone().unwrap_or_default().into_bytes(),
        i if i >= 100 => s.conn.peer_certificates().and_then(|c| c.get((i - 100) as usize)).map(|c| c.as_ref().to_vec()).unwrap_or_default(),
        _ => Vec::new(),
    }
}

// ---------------------------------------------------------------------------------------------------------------
// C interface (rt/tsn_tls.h)
// ---------------------------------------------------------------------------------------------------------------

#[unsafe(no_mangle)]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn tsn_tls_ctx_new(server: i32, cert: *const u8, cert_len: usize, key: *const u8, key_len: usize, ca: *const u8, ca_len: usize, has_ca: i32, alpn: *const u8, alpn_len: usize, minv: *const u8, minv_len: usize, maxv: *const u8, maxv_len: usize) -> u64 {
    let (ca, alpn, minv, maxv) = unsafe { (bytes(ca, ca_len), bytes(alpn, alpn_len), bytes(minv, minv_len), bytes(maxv, maxv_len)) };
    let key_of = |generation: u64| -> Vec<u8> {
        let mut k = Vec::new();
        for part in [ca, alpn, minv, maxv] {
            k.extend_from_slice(&(part.len() as u64).to_le_bytes());
            k.extend_from_slice(part);
        }
        k.push(has_ca as u8);
        if has_ca == 0 {
            k.extend_from_slice(&generation.to_le_bytes());
        }
        k
    };
    if server == 0 {
        let st = state();
        if let Some(&id) = st.client_ids.get(&key_of(st.default_gen)) {
            return id;
        }
    }
    let r = unsafe { ctx_new(server != 0, bytes(cert, cert_len), bytes(key, key_len), ca, has_ca != 0, alpn, minv, maxv) };
    let mut st = state();
    match r {
        Ok(c) => {
            let id = st.next;
            st.next += 1;
            st.ctxs.insert(id, c);
            if server == 0 {
                let k = key_of(st.default_gen);
                st.client_ids.insert(k, id);
            }
            id
        }
        Err(e) => {
            st.last_error = e;
            0
        }
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_last_error(out: *mut *mut u8, out_len: *mut usize) {
    let e = state().last_error.clone().into_bytes();
    unsafe { give(e, out, out_len) }
}

#[unsafe(no_mangle)]
pub extern "C" fn tsn_tls_ctx_free(ctx: u64) {
    let mut st = state();
    st.ctxs.remove(&ctx);
    st.client_ids.retain(|_, id| *id != ctx);
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_new(ctx: u64, name: *const u8, name_len: usize) -> u64 {
    let name = unsafe { bytes(name, name_len) };
    let mut st = state();
    let Some(c) = st.ctxs.get(&ctx) else { return 0 };
    match sess_new(c, name) {
        Ok(s) => {
            let id = st.next;
            st.next += 1;
            st.sessions.insert(id, s);
            id
        }
        Err(e) => {
            st.last_error = e;
            0
        }
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_feed(id: u64, p: *const u8, n: usize) -> i32 {
    let data = unsafe { bytes(p, n) };
    let mut st = state();
    match st.sessions.get_mut(&id) {
        Some(s) => s.feed(data),
        None => -1,
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_take(id: u64, which: i32, out: *mut *mut u8, out_len: *mut usize) {
    let mut st = state();
    let v = match st.sessions.get_mut(&id) {
        Some(s) if which == 0 => std::mem::take(&mut s.plain),
        Some(s) => s.take_cipher(),
        None => Vec::new(),
    };
    unsafe { give(v, out, out_len) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_write(id: u64, p: *const u8, n: usize) -> i32 {
    let data = unsafe { bytes(p, n) };
    let mut st = state();
    let Some(s) = st.sessions.get_mut(&id) else { return -1 };
    if s.error.is_some() {
        return -1;
    }
    match s.conn.writer().write_all(data) {
        Ok(()) => 0,
        Err(_) => -1,
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn tsn_tls_state(id: u64) -> i32 {
    state().sessions.get(&id).map(|s| s.state()).unwrap_or(4)
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_info(id: u64, what: i32, out: *mut *mut u8, out_len: *mut usize) {
    let v = state().sessions.get(&id).map(|s| info(s, what)).unwrap_or_default();
    unsafe { give(v, out, out_len) }
}

#[unsafe(no_mangle)]
pub extern "C" fn tsn_tls_close_notify(id: u64) {
    if let Some(s) = state().sessions.get_mut(&id) {
        s.conn.send_close_notify();
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn tsn_tls_free(id: u64) {
    state().sessions.remove(&id);
}

/// PEM certificates separated by "\n": 0 the default store, 1 bundled, 2 NODE_EXTRA_CA_CERTS, 3 the system's.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_roots(which: i32, out: *mut *mut u8, out_len: *mut usize) {
    let certs: Vec<CertificateDer<'static>> = match which {
        0 => default_certs(&state()),
        1 => bundled().to_vec(),
        2 => extra().to_vec(),
        _ => system(),
    };
    let text = certs.iter().map(|c| to_pem(c.as_ref())).collect::<Vec<_>>().join("\n");
    unsafe { give(text.into_bytes(), out, out_len) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_set_default(p: *const u8, n: usize) -> i32 {
    let data = unsafe { bytes(p, n) };
    let Ok(certs) = pem_certs(data) else { return -1 };
    if certs.iter().any(|c| webpki::anchor_from_trusted_cert(c).is_err()) {
        return -1;
    }
    let mut st = state();
    st.default_store = Some(certs);
    st.default_roots = None;
    st.default_gen += 1;
    0
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_x509(p: *const u8, n: usize, out: *mut *mut u8, out_len: *mut usize) {
    let der = unsafe { bytes(p, n) };
    let text = crate::x509::info(der).unwrap_or_default();
    unsafe { give(text.into_bytes(), out, out_len) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn tsn_tls_pem_der(p: *const u8, n: usize, out: *mut *mut u8, out_len: *mut usize) {
    let data = unsafe { bytes(p, n) };
    let v = CertificateDer::pem_slice_iter(data).find_map(|c| c.ok()).map(|c| c.as_ref().to_vec()).unwrap_or_default();
    unsafe { give(v, out, out_len) }
}
