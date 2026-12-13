//! A minimal X.509 reader: the fields of tls.TLSSocket#getPeerCertificate() (Node's X509ToObject in
//! src/crypto/crypto_x509.cc, formatted as OpenSSL prints them). Output: "key\tvalue" lines, with subject / issuer
//! attributes as "S\tname\tvalue" / "I\tname\tvalue" (lib/classes/tls.ts __x509Fields).

struct Der<'a> {
    tag: u8,
    body: &'a [u8],
}

fn next<'a>(input: &mut &'a [u8]) -> Option<Der<'a>> {
    let d = *input;
    if d.len() < 2 {
        return None;
    }
    let tag = d[0];
    let (len, hdr) = if d[1] < 0x80 {
        (d[1] as usize, 2)
    } else {
        let n = (d[1] & 0x7f) as usize;
        if n == 0 || n > 4 || d.len() < 2 + n {
            return None;
        }
        let mut l = 0usize;
        for &b in &d[2..2 + n] {
            l = l << 8 | b as usize;
        }
        (l, 2 + n)
    };
    if d.len() < hdr + len {
        return None;
    }
    *input = &d[hdr + len..];
    Some(Der { tag, body: &d[hdr..hdr + len] })
}

fn oid_text(b: &[u8]) -> String {
    let mut parts: Vec<u64> = Vec::new();
    let mut v: u64 = 0;
    for (i, &x) in b.iter().enumerate() {
        v = v << 7 | (x & 0x7f) as u64;
        if x & 0x80 == 0 {
            if parts.is_empty() && i < 4 {
                let (a, r) = if v < 40 { (0, v) } else if v < 80 { (1, v - 40) } else { (2, v - 80) };
                parts.push(a);
                parts.push(r);
            } else {
                parts.push(v);
            }
            v = 0;
        }
    }
    parts.iter().map(|p| p.to_string()).collect::<Vec<_>>().join(".")
}

fn attr_name(oid: &str) -> String {
    match oid {
        "2.5.4.3" => "CN",
        "2.5.4.4" => "SN",
        "2.5.4.5" => "serialNumber",
        "2.5.4.6" => "C",
        "2.5.4.7" => "L",
        "2.5.4.8" => "ST",
        "2.5.4.9" => "street",
        "2.5.4.10" => "O",
        "2.5.4.11" => "OU",
        "2.5.4.12" => "title",
        "2.5.4.15" => "businessCategory",
        "2.5.4.17" => "postalCode",
        "2.5.4.42" => "GN",
        "2.5.4.43" => "initials",
        "2.5.4.46" => "dnQualifier",
        "2.5.4.65" => "pseudonym",
        "2.5.4.97" => "organizationIdentifier",
        "1.2.840.113549.1.9.1" => "emailAddress",
        "0.9.2342.19200300.100.1.25" => "DC",
        "0.9.2342.19200300.100.1.1" => "UID",
        "1.3.6.1.4.1.311.60.2.1.1" => "jurisdictionL",
        "1.3.6.1.4.1.311.60.2.1.2" => "jurisdictionST",
        "1.3.6.1.4.1.311.60.2.1.3" => "jurisdictionC",
        o => return o.to_string(),
    }
    .to_string()
}

fn string_value(d: &Der) -> String {
    match d.tag {
        // BMPString (UTF-16BE)
        0x1e => {
            let u: Vec<u16> = d.body.chunks(2).map(|c| (c[0] as u16) << 8 | *c.get(1).unwrap_or(&0) as u16).collect();
            String::from_utf16_lossy(&u)
        }
        // UTF8String, PrintableString, IA5String, T61String (treated as Latin-1 when not UTF-8), ...
        _ => match std::str::from_utf8(d.body) {
            Ok(s) => s.to_string(),
            Err(_) => d.body.iter().map(|&b| b as char).collect(),
        },
    }
}

fn name(mut b: &[u8], prefix: &str, out: &mut String) {
    while let Some(set) = next(&mut b) {
        let mut s = set.body;
        while let Some(atv) = next(&mut s) {
            let mut a = atv.body;
            let (Some(oid), Some(val)) = (next(&mut a), next(&mut a)) else { continue };
            // Node strips nothing; values with tabs or newlines would break the line format: replace them
            let v = string_value(&val).replace(['\t', '\n'], " ");
            out.push_str(&format!("{prefix}\t{}\t{v}\n", attr_name(&oid_text(oid.body))));
        }
    }
}

const MONTHS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/// UTCTime / GeneralizedTime → OpenSSL's ASN1_TIME_print form, "Dec  3 20:24:45 2026 GMT".
fn time(d: &Der) -> String {
    let s = std::str::from_utf8(d.body).unwrap_or("");
    let (year, rest) = if d.tag == 0x17 {
        if s.len() < 12 {
            return String::new();
        }
        let y: u32 = s[..2].parse().unwrap_or(0);
        (if y >= 50 { 1900 + y } else { 2000 + y }, &s[2..])
    } else {
        if s.len() < 14 {
            return String::new();
        }
        (s[..4].parse().unwrap_or(0), &s[4..])
    };
    let num = |i: usize| -> u32 { rest.get(i..i + 2).and_then(|x| x.parse().ok()).unwrap_or(0) };
    let mon = num(0).clamp(1, 12) as usize;
    format!("{} {:>2} {:02}:{:02}:{:02} {} GMT", MONTHS[mon - 1], num(2), num(4), num(6), num(8), year)
}

fn hex_upper(b: &[u8]) -> String {
    b.iter().map(|x| format!("{x:02X}")).collect()
}

fn fingerprint(alg: &'static ring::digest::Algorithm, der: &[u8]) -> String {
    ring::digest::digest(alg, der).as_ref().iter().map(|x| format!("{x:02X}")).collect::<Vec<_>>().join(":")
}

fn strip_zeros(b: &[u8]) -> &[u8] {
    let mut i = 0;
    while i + 1 < b.len() && b[i] == 0 {
        i += 1;
    }
    &b[i..]
}

fn ip_text(b: &[u8]) -> String {
    match b.len() {
        4 => format!("{}.{}.{}.{}", b[0], b[1], b[2], b[3]),
        16 => b.chunks(2).map(|c| format!("{:X}", (c[0] as u16) << 8 | c[1] as u16)).collect::<Vec<_>>().join(":"),
        _ => "<invalid>".into(),
    }
}

fn general_names(mut b: &[u8]) -> String {
    let mut parts = Vec::new();
    while let Some(g) = next(&mut b) {
        let text = String::from_utf8_lossy(g.body).to_string();
        match g.tag {
            0x81 => parts.push(format!("email:{text}")),
            0x82 => parts.push(format!("DNS:{text}")),
            0x86 => parts.push(format!("URI:{text}")),
            0x87 => parts.push(format!("IP Address:{}", ip_text(g.body))),
            _ => {}
        }
    }
    parts.join(", ")
}

fn curve(oid: &str) -> (&'static str, &'static str, u32) {
    match oid {
        "1.2.840.10045.3.1.7" => ("prime256v1", "P-256", 256),
        "1.3.132.0.34" => ("secp384r1", "P-384", 384),
        "1.3.132.0.35" => ("secp521r1", "P-521", 521),
        "1.3.132.0.10" => ("secp256k1", "", 256),
        _ => ("", "", 0),
    }
}

fn spki(whole: &[u8], body: &[u8], out: &mut String) {
    let mut b = body;
    let (Some(alg), Some(key)) = (next(&mut b), next(&mut b)) else { return };
    let mut a = alg.body;
    let Some(alg_oid) = next(&mut a) else { return };
    let alg_oid = oid_text(alg_oid.body);
    let bits_body = key.body.get(1..).unwrap_or(&[]);
    match alg_oid.as_str() {
        "1.2.840.113549.1.1.1" => {
            let mut k = bits_body;
            let Some(seq) = next(&mut k) else { return };
            let mut s = seq.body;
            let (Some(n), Some(e)) = (next(&mut s), next(&mut s)) else { return };
            let n = strip_zeros(n.body);
            let e = strip_zeros(e.body);
            let bits = if n.is_empty() { 0 } else { (n.len() as u32 - 1) * 8 + (8 - n[0].leading_zeros()) };
            out.push_str(&format!("modulus\t{}\nbits\t{bits}\n", hex_upper(n)));
            let mut ev: u64 = 0;
            for &x in e.iter().take(8) {
                ev = ev << 8 | x as u64;
            }
            out.push_str(&format!("exponent\t0x{ev:x}\npubkey\t{}\n", whole.iter().map(|x| format!("{x:02x}")).collect::<String>()));
        }
        "1.2.840.10045.2.1" => {
            let Some(param) = next(&mut a) else { return };
            let (asn1, nist, bits) = curve(&oid_text(param.body));
            out.push_str(&format!("bits\t{bits}\nasn1Curve\t{asn1}\nnistCurve\t{nist}\npubkey\t{}\n", bits_body.iter().map(|x| format!("{x:02x}")).collect::<String>()));
        }
        _ => {}
    }
}

fn extensions(mut b: &[u8], out: &mut String) {
    let Some(seq) = next(&mut b) else { return };
    let mut s = seq.body;
    while let Some(ext) = next(&mut s) {
        let mut e = ext.body;
        let Some(oid) = next(&mut e) else { continue };
        let mut val = next(&mut e);
        if val.as_ref().is_some_and(|v| v.tag == 0x01) {
            val = next(&mut e); // critical
        }
        let Some(val) = val else { continue };
        let mut inner = val.body;
        let Some(content) = next(&mut inner) else { continue };
        match oid_text(oid.body).as_str() {
            "2.5.29.17" => out.push_str(&format!("subjectaltname\t{}\n", general_names(content.body))),
            "2.5.29.19" => {
                let mut c = content.body;
                if let Some(ca) = next(&mut c)
                    && ca.tag == 0x01
                    && ca.body.first().is_some_and(|&x| x != 0)
                {
                    out.push_str("ca\t1\n");
                }
            }
            "2.5.29.37" => {
                let mut c = content.body;
                let mut v = Vec::new();
                while let Some(o) = next(&mut c) {
                    v.push(oid_text(o.body));
                }
                out.push_str(&format!("ext_key_usage\t{}\n", v.join(",")));
            }
            _ => {}
        }
    }
}

/// The fields of a DER certificate; None when it does not parse.
pub fn info(der: &[u8]) -> Option<String> {
    let mut d = der;
    let cert = next(&mut d)?;
    let mut c = cert.body;
    let tbs = next(&mut c)?;
    let mut t = tbs.body;
    let mut f = next(&mut t)?;
    if f.tag == 0xa0 {
        f = next(&mut t)?; // version
    }
    let serial = f;
    let _sig = next(&mut t)?;
    let issuer = next(&mut t)?;
    let validity = next(&mut t)?;
    let subject = next(&mut t)?;
    let key_start = t;
    let key = next(&mut t)?;
    let key_whole = &key_start[..key_start.len() - t.len()];
    let mut out = String::new();
    name(subject.body, "S", &mut out);
    name(issuer.body, "I", &mut out);
    let mut v = validity.body;
    let (from, to) = (next(&mut v)?, next(&mut v)?);
    out.push_str(&format!("valid_from\t{}\nvalid_to\t{}\n", time(&from), time(&to)));
    out.push_str(&format!("serialNumber\t{}\n", hex_upper(strip_zeros(serial.body))));
    out.push_str(&format!("fingerprint\t{}\n", fingerprint(&ring::digest::SHA1_FOR_LEGACY_USE_ONLY, der)));
    out.push_str(&format!("fingerprint256\t{}\n", fingerprint(&ring::digest::SHA256, der)));
    out.push_str(&format!("fingerprint512\t{}\n", fingerprint(&ring::digest::SHA512, der)));
    spki(key_whole, key.body, &mut out);
    while let Some(x) = next(&mut t) {
        if x.tag == 0xa3 {
            extensions(x.body, &mut out);
        }
    }
    if out.ends_with('\n') {
        out.pop();
    }
    Some(out)
}
