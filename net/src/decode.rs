//! Response body decompression: decompress chunk by chunk according to the coding(s) named in content-encoding.
//! Same as undici: recognizes gzip / x-gzip, deflate (both zlib-wrapped and raw), and br; multiple layers are decompressed in reverse order;
//! an unrecognized coding means no decompression at all — pass the data through as-is; the data ending partway is not an error (whatever was already decompressed is still delivered).
use std::io::Write;

use hyper::header::HeaderMap;

enum Dec {
    Gzip(flate2::write::MultiGzDecoder<Vec<u8>>),
    Zlib(flate2::write::ZlibDecoder<Vec<u8>>),
    Raw(flate2::write::DeflateDecoder<Vec<u8>>),
    /// deflate: only the first byte reveals whether it's zlib-wrapped
    DeflateUnknown,
    Br(Box<brotli_decompressor::DecompressorWriter<Vec<u8>>>),
}

impl Dec {
    fn feed(&mut self, input: &[u8]) -> Result<Vec<u8>, String> {
        if input.is_empty() {
            return Ok(Vec::new());
        }
        if matches!(self, Dec::DeflateUnknown) {
            *self = if input[0] & 0x0F == 0x08 { Dec::Zlib(flate2::write::ZlibDecoder::new(Vec::new())) } else { Dec::Raw(flate2::write::DeflateDecoder::new(Vec::new())) };
        }
        fn run<W: Write>(w: &mut W, input: &[u8]) -> std::io::Result<()> {
            w.write_all(input)?;
            w.flush()
        }
        let (r, buf) = match self {
            Dec::Gzip(w) => (run(w, input), w.get_mut()),
            Dec::Zlib(w) => (run(w, input), w.get_mut()),
            Dec::Raw(w) => (run(w, input), w.get_mut()),
            Dec::Br(w) => (run(w, input), w.get_mut()),
            Dec::DeflateUnknown => unreachable!(),
        };
        let out = std::mem::take(buf);
        match r {
            Ok(()) => Ok(out),
            // The compressed stream has already fully ended and extra bytes follow: discard the extra, not an error
            Err(e) if e.kind() == std::io::ErrorKind::WriteZero => Ok(out),
            Err(e) => Err(e.to_string()),
        }
    }
    fn finish(self) -> Vec<u8> {
        match self {
            Dec::Gzip(mut w) => { let _ = w.try_finish(); std::mem::take(w.get_mut()) }
            Dec::Zlib(mut w) => { let _ = w.try_finish(); std::mem::take(w.get_mut()) }
            Dec::Raw(mut w) => { let _ = w.try_finish(); std::mem::take(w.get_mut()) }
            Dec::Br(mut w) => { let _ = w.flush(); std::mem::take(w.get_mut()) }
            Dec::DeflateUnknown => Vec::new(),
        }
    }
}

/// A chain of decompressors: data passes through each in order. An empty one means no decompression.
pub struct Chain(Vec<Dec>);

impl Chain {
    pub fn none() -> Self {
        Chain(Vec::new())
    }

    /// Configure from the content-encoding response header. More than 5 layers of coding is an error (undici too).
    pub fn for_headers(headers: &HeaderMap) -> Result<Self, String> {
        let mut codings: Vec<String> = Vec::new();
        for v in headers.get_all(hyper::header::CONTENT_ENCODING) {
            for c in String::from_utf8_lossy(v.as_bytes()).to_ascii_lowercase().split(',') {
                codings.push(c.trim().to_string());
            }
        }
        if codings.len() > 5 {
            return Err(format!("too many content-encodings in response: {}, maximum allowed is 5", codings.len()));
        }
        let mut decs = Vec::new();
        for c in codings.iter().rev() {
            match c.as_str() {
                "gzip" | "x-gzip" => decs.push(Dec::Gzip(flate2::write::MultiGzDecoder::new(Vec::new()))),
                "deflate" => decs.push(Dec::DeflateUnknown),
                "br" => decs.push(Dec::Br(Box::new(brotli_decompressor::DecompressorWriter::new(Vec::new(), 4096)))),
                _ => {
                    decs.clear();
                    break;
                }
            }
        }
        Ok(Chain(decs))
    }

    pub fn feed(&mut self, input: &[u8]) -> Result<Vec<u8>, String> {
        let mut data = input.to_vec();
        for d in &mut self.0 {
            data = d.feed(&data)?;
        }
        Ok(data)
    }

    /// End of data: flush out everything still left inside the decompressors.
    pub fn finish(self) -> Vec<u8> {
        let mut carry: Vec<u8> = Vec::new();
        for mut d in self.0 {
            let mut out = if carry.is_empty() { Vec::new() } else { d.feed(&carry).unwrap_or_default() };
            out.extend(d.finish());
            carry = out;
        }
        carry
    }
}
