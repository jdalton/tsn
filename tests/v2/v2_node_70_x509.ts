import { X509Certificate } from "node:crypto";
import * as tls from "node:tls";
const show = (x: any): void => {
  try { console.log("ok", new X509Certificate(x).fingerprint256.length); } catch (e: any) { console.log(e.name, e.code, e.message, Object.keys(e)); }
};
for (const x of ["abc", "", Buffer.from("abc"), Buffer.from([0x30, 3, 1, 1, 0]), 5, null]) show(x);
const c = new X509Certificate(`-----BEGIN CERTIFICATE-----
MIICGzCCAaGgAwIBAgIQQdKd0XLq7qeAwSxs6S+HUjAKBggqhkjOPQQDAzBPMQsw
CQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJuZXQgU2VjdXJpdHkgUmVzZWFyY2gg
R3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBYMjAeFw0yMDA5MDQwMDAwMDBaFw00
MDA5MTcxNjAwMDBaME8xCzAJBgNVBAYTAlVTMSkwJwYDVQQKEyBJbnRlcm5ldCBT
ZWN1cml0eSBSZXNlYXJjaCBHcm91cDEVMBMGA1UEAxMMSVNSRyBSb290IFgyMHYw
EAYHKoZIzj0CAQYFK4EEACIDYgAEzZvVn4CDCuwJSvMWSj5cz3es3mcFDR0HttwW
+1qLFNvicWDEukWVEYmO6gbf9yoWHKS5xcUy4APgHoIYOIvXRdgKam7mAHf7AlF9
ItgKbppbd9/w+kHsOdx1ymgHDB/qo0IwQDAOBgNVHQ8BAf8EBAMCAQYwDwYDVR0T
AQH/BAUwAwEB/zAdBgNVHQ4EFgQUfEKWrt5LSDv6kviejM9ti6lyN5UwCgYIKoZI
zj0EAwMDaAAwZQIwe3lORlCEwkSHRhtFcP9Ymd70/aTSVaYgLXTWNLxBo1BfASdW
tL4ndQavEi51mI38AjEAi/V3bNTIZargCyzuFJ0nN6T5U6VR5CmD1/iQMVtCnwr1
/q4AaOeMSQ+2b1tbFfLn
-----END CERTIFICATE-----`);
console.log(c.fingerprint, c.fingerprint256, c.serialNumber, c.validFrom, c.validTo, c.validToDate.getTime(), c.raw.length);
console.log(c.toString(), JSON.stringify({ c }).length, new X509Certificate(c.raw).fingerprint512 === c.fingerprint512);
// the fingerprints of a whole store
const all = tls.rootCertificates.map((p) => new X509Certificate("text\n" + p + "\nmore"));
console.log(all.every((x) => x.validToDate > x.validFromDate));
