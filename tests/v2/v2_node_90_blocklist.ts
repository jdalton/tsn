// net.BlockList and net.SocketAddress
import { BlockList as BL, SocketAddress as SA } from "node:net";
const BlockList: any = BL, SocketAddress: any = SA;
const sh = (n: string, f: () => unknown): void => { try { console.log(n, f()); } catch (e: any) { console.log(n, "THROWS", e.name, e.code, e.message); } };
const b=new BlockList();
b.addAddress("1.2.3.4");b.addAddress("1.2.3.4");b.addSubnet("10.1.2.3",8);b.addRange("5.0.0.1","5.0.0.9");b.addSubnet("fe80::1:2",10,"ipv6");b.addAddress("::FFFF:9.9.9.9","IPv6");b.addAddress("8.8.8.8");
console.log(b,b.rules,b.toJSON(), JSON.stringify(b));
for(const [a,f] of [["1.2.3.4"],["::ffff:1.2.3.4","ipv6"],["10.255.0.1"],["11.0.0.1"],["5.0.0.5"],["::ffff:5.0.0.5","ipv6"],["fe80::9","ipv6"],["febf::","ipv6"],["fec0::","ipv6"],["9.9.9.9"],["8.8.8.8"],["bad"],["1.2.3.4","ipv6"],["::1","ipv4"],["1.2.3.4","zzz"],["fe80::1%eth0","ipv6"],["::ffff:10.0.0.1","ipv6"]] as [string, string?][]) sh(a+" "+f,()=>b.check(a,f));
sh("sa",()=>b.check(new SocketAddress({address:"1.2.3.4",port:5})));
sh("bad1",()=>b.addAddress("x"));sh("bad2",()=>b.addAddress(5));sh("bad3",()=>b.addSubnet("1.1.1.1",33));sh("bad4",()=>b.addRange("5.0.0.9","5.0.0.1"));sh("bad5",()=>b.addAddress("1.1.1.1","zz"));sh("bad6",()=>b.addSubnet("1.1.1.1","8"));sh("bad7",()=>b.check(5));sh("bad8",()=>b.addSubnet("1.1.1.1",8.5));sh("f",()=>b.check("1.2.3.4",5));
sh("rm",()=>{b.removeAddress("1.2.3.4");return b.rules});sh("rm2",()=>{b.removeSubnet("10.1.2.3",8);b.removeRange("5.0.0.1","5.0.0.9");return b.rules});sh("rm3",()=>{b.removeAddress("7.7.7.7");return b.rules});
sh("cidr",()=>{b.addCIDR("192.168.0.0/16");b.addCIDRs(["a::/8"]);b.addAddresses(["2.2.2.2","3.3.3.3"]);return b.rules});sh("cidr bad",()=>b.addCIDR("1.1.1.1"));sh("cidr bad",()=>b.addCIDR("1.1.1.1/x"));
const z=new BlockList();z.addSubnet("::",0,"ipv6");sh("any",()=>[z.check("1.1.1.1"),z.check("a::","ipv6")]);z.clear();z.addSubnet("0.0.0.0",0);sh("any4",()=>[z.check("1.1.1.1"),z.check("a::","ipv6"),z.check("::ffff:1.1.1.1","ipv6")]);z.clear();z.addRange("::","ffff::","ipv6");sh("range6",()=>[z.check("1.1.1.1"),z.check("a::","ipv6"),z.check("::ffff:1.1.1.1","ipv6")]);
z.clear();z.fromJSON(b.toJSON());sh("json",()=>z.rules);z.fromJSON(JSON.stringify(["Range: IPv6 a::1-a::9","Subnet: IPv4 1.2.0.0/16"]));sh("json2",()=>z.rules);sh("json3",()=>z.fromJSON(5));sh("json4",()=>z.fromJSON([5]));
console.log(BlockList.isBlockList(z),BlockList.isBlockList({}),BlockList.PRIVATE_RANGES,BlockList.length,Object.getOwnPropertyNames(BlockList.prototype));
console.log(new SocketAddress(),new SocketAddress({address:"0:0:0:1:0:0:0:FF",family:"IPv6",port:80,flowlabel:7}),JSON.stringify(new SocketAddress({port:1})));
for(const a of ["::","::1","1::","1:0:0:2::","::1.2.3.4","::ffff:1.2.3.4","0:0:0:0:0:0:0:2","1:2:3:4:5:6:7:8","1:0:3:0:0:0:0:8","ABCD::0012","64:ff9b::1.2.3.4","::ffff","::1:0"]) sh(a,()=>new SocketAddress({address:a,family:"ipv6"}).address);
for(const a of ["1:2:3","::1::","12345::","1.2.3","01.2.3.4","1.2.3.4.5","256.1.1.1"," 1.1.1.1",""]) {sh(a,()=>new SocketAddress({address:a,family:"ipv6"}).address);sh(a,()=>new SocketAddress({address:a}).address)}
sh("o",()=>new SocketAddress(5));sh("o",()=>new SocketAddress({family:"x"}));sh("o",()=>new SocketAddress({port:70000}));sh("o",()=>new SocketAddress({port:"80"}).port);sh("o",()=>new SocketAddress({flowlabel:-1}));sh("o",()=>new SocketAddress({address:5}));
console.log(SocketAddress.isSocketAddress(new SocketAddress()), SocketAddress.isSocketAddress({}));
