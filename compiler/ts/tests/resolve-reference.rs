#[path = "../../../src/resolve.rs"]
mod resolve;

mod nodelib {
    include!(env!("RESOLVE_NODELIB_SOURCE"));
}

mod npm {
    use crate::resolve;
    use std::path::Path;

    // These stand-ins give the original helpers the filename and enum interfaces
    // they use. The harness does not link the parser or checker.
    pub struct SourceFile<'a>(pub &'a str);
    impl SourceFile<'_> {
        fn file_name(&self) -> &str {
            self.0
        }
    }
    type P<'a, T> = &'a T;

    pub enum Dyn {
        NotFound(String),
        PackageNotFound(String),
    }
    pub mod tsrs_core {
        pub enum ScriptKind {
            TSX,
            TS,
            JS,
        }
    }

    include!(env!("RESOLVE_NPM_SOURCE"));

    pub fn ts_relative(dir: &Path, spec: &str) -> Option<std::path::PathBuf> {
        resolve_ts_relative(dir, spec)
    }
    pub fn script_kind(name: &str) -> &'static str {
        use tsrs_core::ScriptKind::*;
        match script_kind_of(name) {
            TSX => "tsx",
            TS => "ts",
            JS => "js",
        }
    }
}

use resolve::{Format, Fs, Kind, OsFs};
use std::cell::Cell;
use std::path::{Path, PathBuf};

#[derive(Default)]
struct CountingFs(Cell<usize>);

impl Fs for CountingFs {
    fn is_file(&self, path: &Path) -> bool {
        self.0.set(self.0.get() + 1);
        OsFs.is_file(path)
    }
    fn is_dir(&self, path: &Path) -> bool {
        OsFs.is_dir(path)
    }
    fn read(&self, path: &Path) -> Option<String> {
        OsFs.read(path)
    }
    fn real(&self, path: &Path) -> PathBuf {
        OsFs.real(path)
    }
}

fn print_optional(value: Option<impl std::fmt::Display>) {
    match value {
        Some(value) => println!("some\t{value}"),
        None => println!("none"),
    }
}

fn print_resolution(result: Result<PathBuf, resolve::Error>) {
    match result {
        Ok(path) => println!("ok\t{}", path.display()),
        Err(error) => println!("error\t{}", error.0),
    }
}

fn main() {
    let args: Vec<_> = std::env::args().collect();
    let cases = std::fs::read_to_string(&args[1]).unwrap();
    let expand = |value: &str| value.replace("$ROOT", &args[2]).replace("$REPO", &args[3]);
    let fs = CountingFs::default();
    let mut cached = resolve::Cached::new(&fs);
    for line in cases.lines() {
        let fields: Vec<_> = line.split('\t').collect();
        assert_eq!(fields.len(), 5);
        let id = fields[0];
        let base = expand(fields[2]);
        let dir = Path::new(&base);
        let spec = expand(fields[3]);
        let kind = if fields[4] == "require" { Kind::Require } else { Kind::Import };
        print!("{id}\t");
        match fields[1] {
            "resolve" => print_resolution(resolve::resolve(&OsFs, dir, &spec, kind)),
            "cached" => {
                let before = fs.0.get();
                let result = cached.resolve(dir, &spec, kind);
                print!("{}\t", u8::from(fs.0.get() != before));
                print_resolution(result);
            }
            "format" => {
                let mut count = 0;
                let format = match resolve::format(&OsFs, dir, || {
                    count += 1;
                    fields[4] == "esm"
                }) {
                    Format::Esm => "esm",
                    Format::Cjs => "cjs",
                    Format::Json => "json",
                    Format::Other => "other",
                };
                println!("{format}\t{count}");
            }
            "missing-file" => {
                let path = resolve::esm_missing_file(&OsFs, dir, &spec);
                print_optional(path.as_ref().map(|p| p.display()));
            }
            "missing-package" => print_optional(resolve::esm_missing_package(&OsFs, dir, &spec)),
            "missing-require" => println!("{}", resolve::cjs_missing(&OsFs, dir, &spec)),
            "path-spec" => println!("{}", resolve::is_path_spec(&spec)),
            "normalize" => println!("{}", resolve::normalize(dir).display()),
            "parent" => print_optional(dir.parent().map(|p| p.display())),
            "handles" => println!("{}", npm::handles(&base, &spec)),
            "builtin" => print_optional(nodelib::builtin_name(&spec)),
            "dyn-missing" => match npm::dyn_not_found(&npm::SourceFile(&base), &spec) {
                Some(npm::Dyn::NotFound(path)) => println!("file\t{path}"),
                Some(npm::Dyn::PackageNotFound(name)) => println!("package\t{name}"),
                None => println!("none"),
            },
            "ts-relative" => {
                let path = npm::ts_relative(dir, &spec);
                print_optional(path.as_ref().map(|p| p.display()));
            }
            "names" => println!(
                "{}\t{}\t{}\t{}",
                npm::is_js_name(&base),
                npm::is_ts_name(&base),
                npm::is_text_name(&base),
                npm::script_kind(&base)
            ),
            "require-key" => println!("{}", npm::require_key(&spec)),
            op => panic!("Unknown operation {op}"),
        }
    }
}
