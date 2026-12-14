//! Normalized literal edges from the compiler's live module tables.
use crate::{compile, diag::json_str, nodelib, npm, resolve, snapshot};
use std::io::{BufWriter, Result, Write};
use std::path::Path;
use tsrs_ast::SourceFile;
use tsrs_checker::Checker;
use tsrs_core::P;

fn npm_target(target: &npm::Target) -> (&'static str, Option<&str>) {
    match target {
        npm::Target::Esm(f) => ("esm", Some(f.file_name())),
        npm::Target::Cjs(f) => ("cjs", Some(f.file_name())),
        npm::Target::Json(path) => ("json", Some(path)),
        npm::Target::Text(path) => ("text", Some(path)),
        npm::Target::NativeAddon(path) => ("native-addon", Some(path)),
    }
}

pub fn write_reference(
    dir: &Path,
    checker: &mut Checker,
    files: &[P<SourceFile>],
    lib: &nodelib::Lib,
    npm: &npm::Modules,
) -> Result<()> {
    use compile::ImportTarget;
    let mut out = BufWriter::new(std::fs::File::create(dir.join("rust.ndjson"))?);
    let mut sources: Vec<_> = files.iter().copied().filter(|f| !f.is_declaration_file()).collect();
    sources.sort_by(|a, b| a.file_name().cmp(b.file_name()));
    for file in sources {
        let from = json_str(file.file_name());
        for (spec, loader, kind) in snapshot::literal_sites(file) {
            let text = spec.text();
            let required;
            let required_builtin;
            let imported;
            let (label, target) = if loader == resolve::Kind::Require {
                if !npm.is_cjs(file) {
                    continue;
                }
                required = npm.required(file.file_name(), text);
                match &required {
                    Some(Ok(t)) => npm_target(t),
                    Some(Err(_)) => ("unresolved", None),
                    None => {
                        required_builtin = lib.module(text);
                        match &required_builtin {
                            Some(Ok(t)) => ("builtin", Some(t.file_name())),
                            _ => ("unresolved", None),
                        }
                    }
                }
            } else {
                imported = compile::import_target(checker, lib, npm, file, spec, kind == 2);
                match &imported {
                    Ok(Some(ImportTarget::Builtin(t))) => ("builtin", Some(t.file_name())),
                    Ok(Some(ImportTarget::Checker(t))) if !t.is_declaration_file() => {
                        ("checker", Some(t.file_name()))
                    }
                    Ok(Some(ImportTarget::Npm(t))) => npm_target(t),
                    Ok(None) => ("unknown-builtin", None),
                    _ => ("unresolved", None),
                }
            };
            let kind = ["import", "export", "dynamic", "require"][kind as usize];
            let start = spec.loc().source_pos().unwrap_or(u32::MAX);
            let end = spec.loc().source_end().unwrap_or(u32::MAX);
            let text = json_str(text);
            let target = target.map_or_else(|| "null".to_string(), json_str);
            writeln!(out, "[{from},{start},{end},\"{kind}\",{text},\"{label}\",{target}]")?;
        }
    }
    out.flush()
}
