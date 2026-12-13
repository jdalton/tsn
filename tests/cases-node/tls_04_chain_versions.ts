// node:tls with a certificate chain (root → intermediate → EC P-256 leaf, generated for this test, valid 100 years):
// verification through an intermediate the server sends, the verify error codes for missing pieces, EC certificate fields,
// protocol version and ALPN mismatches.
import * as tls from "node:tls";

const ROOT = "-----BEGIN CERTIFICATE-----\nMIIBiDCCAS+gAwIBAgIUA08piqNkiqfgVJNUfVRN+G4Ik5kwCgYIKoZIzj0EAwIw\nGTEXMBUGA1UEAwwOdHNuIGNoYWluIHJvb3QwIBcNMjYxMjA2MTQyNTU4WhgPMjEy\nNjExMTIxNDI1NThaMBkxFzAVBgNVBAMMDnRzbiBjaGFpbiByb290MFkwEwYHKoZI\nzj0CAQYIKoZIzj0DAQcDQgAEBSoYI3zxoSkmGoMPGxSgwHm3gUZ0iftXU7xjRTQx\nejIV/vCO5vcGFoLejdlGtVjedByMYOdKW0l/CQzvJo9TcqNTMFEwHQYDVR0OBBYE\nFEaBuieInCf40XrUT1LWKoRIHifkMB8GA1UdIwQYMBaAFEaBuieInCf40XrUT1LW\nKoRIHifkMA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDRwAwRAIgMJE3eQB0\npIhveTYPUGzVjGu6o0DgJC1yX7fGxFEOoK4CIGObNf8ZZxmDfJZeVK0ItATxzYsC\nVquULzU5oYjJdpNT\n-----END CERTIFICATE-----\n";
const INT = "-----BEGIN CERTIFICATE-----\nMIIBrzCCAVWgAwIBAgIUdQzOO0as8c/pN9tEdt0OvvZiGkUwCgYIKoZIzj0EAwIw\nGTEXMBUGA1UEAwwOdHNuIGNoYWluIHJvb3QwIBcNMjYxMjA2MTQyNTU4WhgPMjEy\nNjExMTIxNDI1NThaMC8xDDAKBgNVBAoMA3RzbjEfMB0GA1UEAwwWdHNuIGNoYWlu\nIGludGVybWVkaWF0ZTBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABCqr2m0b16sX\nP6AK4LPmneAFYh83XvWcs4Bvu6uMfY3sf3Q4lmaUX2VvlcWt9j07CqGHfwXzEdr6\nDY4A5j1q+D2jYzBhMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMB0G\nA1UdDgQWBBS5ZF56C8Hl4xkyos0hUI7i1nIX4zAfBgNVHSMEGDAWgBRGgboniJwn\n+NF61E9S1iqESB4n5DAKBggqhkjOPQQDAgNIADBFAiEA2+aLg1HZ2BVrDCZKkVIR\nRVzA26Dui6rCIHFe6KjZGwgCIFDl//J3uAi/7FzBdSqn3yxjLyEGJRGqRpUS9kdk\nRyY0\n-----END CERTIFICATE-----\n";
const LEAF = "-----BEGIN CERTIFICATE-----\nMIIB8zCCAZmgAwIBAgIUKJ18EohI6zFzeUqQjlB7rMNncbYwCgYIKoZIzj0EAwIw\nLzEMMAoGA1UECgwDdHNuMR8wHQYDVQQDDBZ0c24gY2hhaW4gaW50ZXJtZWRpYXRl\nMCAXDTI2MTIwNjE0MjU1OFoYDzIxMjYxMTEyMTQyNTU4WjBCMQswCQYDVQQGEwJV\nUzELMAkGA1UECAwCQ0ExEjAQBgNVBAoMCXRzbiB0ZXN0czESMBAGA1UEAwwJbG9j\nYWxob3N0MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEuPDSLGBwEwDJB3v3we3y\n4oyVwrQfH1WHuKWKwlB+vwcr4pnuZvmz/1rwQSFjyktNZsS8aGz7LbB/izmIAecI\nZKN+MHwwCQYDVR0TBAIwADAaBgNVHREEEzARgglsb2NhbGhvc3SHBH8AAAEwEwYD\nVR0lBAwwCgYIKwYBBQUHAwEwHQYDVR0OBBYEFB478FN9RM1+UocPkrQyF7PHG9z1\nMB8GA1UdIwQYMBaAFLlkXnoLweXjGTKizSFQjuLWchfjMAoGCCqGSM49BAMCA0gA\nMEUCIQCsfUtvW4R02lvk9c0LH1v4FxldOBTgForG52/fSmppSwIgcWgiNbef/Lz7\n8keVlk5COJMM8p5ijXTZcALuFSmxn0g=\n-----END CERTIFICATE-----\n";
const LEAF_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgWZjI2/sT8OojNPh9\nlAowLWe9MbAz0jjl4l4D0PWT1JWhRANCAAS48NIsYHATAMkHe/fB7fLijJXCtB8f\nVYe4pYrCUH6/Byvime5m+bP/WvBBIWPKS01mxLxobPstsH+LOYgB5whk\n-----END PRIVATE KEY-----\n";

function serve(opts: tls.TlsOptions): Promise<tls.Server> {
  const server = tls.createServer(opts, (sock) => {
    sock.on("error", () => {});
    sock.end("hi");
  });
  server.on("tlsClientError", () => {});
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function port(s: tls.Server): number {
  const a = s.address();
  if (a === null || typeof a === "string") throw new Error("no address");
  return a.port;
}

function attempt(label: string, opts: tls.ConnectionOptions, fields: boolean): Promise<void> {
  return new Promise((resolve) => {
    const c = tls.connect(opts, () => {
      console.log(label, "authorized", c.authorized, c.getProtocol());
      if (fields) {
        const cert = c.getPeerCertificate();
        console.log("  subject", cert.subject.C, cert.subject.ST, cert.subject.O, cert.subject.CN);
        console.log("  issuer", cert.issuer.O, cert.issuer.CN);
        console.log("  ca", cert.ca, "bits", cert.bits, "curve", cert.asn1Curve, cert.nistCurve, "pubkey", cert.pubkey?.length);
        console.log("  eku", cert.ext_key_usage?.join(","), "san", cert.subjectaltname);
        console.log("  modulus", cert.modulus === undefined, "exponent", cert.exponent === undefined);
      }
      c.end();
    });
    c.on("data", () => {});
    // (the message of an alert error starts with OpenSSL's thread id, different in every run: printed only up to it)
    c.on("error", (e: Error & { code?: string }) => console.log(label, "error", e.code, e.message.replace(/^[0-9A-F]+:error:/, "<tid>:error:").split("\n")[0]));
    c.on("close", () => resolve());
  });
}

async function main(): Promise<void> {
  const chain = await serve({ key: LEAF_KEY, cert: LEAF + INT });
  const leafOnly = await serve({ key: LEAF_KEY, cert: LEAF });
  const tls12 = await serve({ key: LEAF_KEY, cert: LEAF + INT, maxVersion: "TLSv1.2" });
  const h2 = await serve({ key: LEAF_KEY, cert: LEAF + INT, ALPNProtocols: ["h2"] });
  const base = { host: "127.0.0.1", servername: "localhost" };
  await attempt("chain, ca root:", { ...base, port: port(chain), ca: ROOT }, true);
  await attempt("chain, default store:", { ...base, port: port(chain) }, false);
  await attempt("leaf only, ca root:", { ...base, port: port(leafOnly), ca: ROOT }, false);
  await attempt("leaf only, ca root+int:", { ...base, port: port(leafOnly), ca: [ROOT, INT] }, false);
  await attempt("tls1.2 server:", { ...base, port: port(tls12), ca: ROOT }, false);
  await attempt("tls1.2 server, client min 1.3:", { ...base, port: port(tls12), ca: ROOT, minVersion: "TLSv1.3" }, false);
  await attempt("client max 1.2:", { ...base, port: port(chain), ca: ROOT, maxVersion: "TLSv1.2" }, false);
  await attempt("alpn match:", { ...base, port: port(h2), ca: ROOT, ALPNProtocols: ["http/1.1", "h2"] }, false);
  await attempt("alpn mismatch:", { ...base, port: port(h2), ca: ROOT, ALPNProtocols: ["http/1.1"] }, false);
  for (const s of [chain, leafOnly, tls12, h2]) await new Promise<void>((r) => s.close(() => r()));
  console.log("done");
}

main();
