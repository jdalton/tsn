//! Which set of types codegen uses when the project doesn't enable strictNullChecks (upstream libraries written with strict:false, e.g. fflate).
//!
//! Runtime values are independent of this flag: `buf?: Uint8Array`, enabled or not, may be undefined at runtime. When disabled, the checker
//! absorbs undefined/null into every type (`Uint8Array | undefined` simplifies to `Uint8Array`), so the types codegen receives can't hold
//! the values that actually occur (an object literal missing one optional field can't be compiled, an optional parameter can't represent "not passed").
//! Hence: type checking (whether to report errors) follows the project's own config; after it passes, the program codegen uses is rebuilt with strictNullChecks enabled --
//! that set of types honestly writes out which values each position may hold. The extra errors the checker reports once enabled ("possibly undefined") aren't blocked: those places
//! are checked at runtime per Node's behavior (accessing a member of undefined throws TypeError), and what can't be represented is explicitly reported as not supported yet by codegen.
use tsrs_ast::SourceFile;
use tsrs_compiler::Program;
use tsrs_core::{P, Tristate};
use tsrs_tsoptions::ParsedCommandLine;

/// When the project's config doesn't enable strictNullChecks, return the config with it enabled (using names as the file list); return None when it's already enabled.
pub fn codegen_config(config: &ParsedCommandLine, names: &[String]) -> Option<ParsedCommandLine> {
    let opts = config.compiler_options()?;
    if opts.get_strict_option_value(opts.strict_null_checks) {
        return None;
    }
    let mut o = (*opts).clone();
    o.strict_null_checks = Tristate::True;
    let mut c = config.with_file_names(names.to_vec());
    c.parsed_config.compiler_options = Some(P::new(o));
    Some(c)
}

/// The source files in the new program with the same names as in old (order unchanged).
pub fn same_files(program: &Program, old: &[P<SourceFile>]) -> Vec<P<SourceFile>> {
    old.iter().filter_map(|f| program.source_files().iter().copied().find(|n| n.file_name() == f.file_name())).collect()
}
