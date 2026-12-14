// Node v24.22.2 test/parallel/test-dns-promises-exists.js, also checking named ESM imports.
import dns, { promises } from "node:dns";
import dnsPromises, {
  NODATA, FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP,
  CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM, DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS,
  NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED,
} from "node:dns/promises";
import bare from "dns/promises";

console.log(dns.promises === dnsPromises, promises === dnsPromises, bare === dnsPromises);
const named = {
  NODATA, FORMERR, SERVFAIL, NOTFOUND, NOTIMP, REFUSED, BADQUERY, BADNAME, BADFAMILY, BADRESP,
  CONNREFUSED, TIMEOUT, EOF, FILE, NOMEM, DESTRUCTION, BADSTR, BADFLAGS, NONAME, BADHINTS,
  NOTINITIALIZED, LOADIPHLPAPI, ADDRGETNETWORKPARAMS, CANCELLED,
};
for (const key of Object.keys(named) as (keyof typeof named)[]) {
  console.log(key, named[key], dnsPromises[key], dns.promises[key], dns[key]);
}
