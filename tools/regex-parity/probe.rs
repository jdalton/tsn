// Appended *inside* the temporary regex_c module so compile stays private.
fn decode(hex: &str) -> String {
    let bytes = (0..hex.len())
        .step_by(2)
        .map(|i| u8::from_str_radix(&hex[i..i + 2], 16).unwrap())
        .collect();
    String::from_utf8(bytes).unwrap()
}

pub fn probe() {
    for line in std::io::stdin().lines() {
        let line = line.unwrap();
        let mut fields = line.split('\t');
        let hash = fields.next().unwrap();
        let pattern = decode(fields.next().unwrap());
        let flags = decode(fields.next().unwrap());
        match compile(hash, &pattern, &flags, false, false) {
            Some((text, re, wide)) => {
                assert!(!wide);
                print!("={}", re.ncap);
                for (name, k) in re.names {
                    print!(" {k}:{name}");
                }
                println!("\n{text}");
            }
            None if rp::parse(&pattern, &flags).is_none() => println!("!parse"),
            None => println!("!size"),
        }
    }
}
