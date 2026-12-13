// docs/bugs.md (w-nodet): `(st.callback as (err: E | null) => void)(e)` with `st` a top-level variable: the call used the field's
// own two-parameter C signature with one argument (gcc: too few arguments)
type E = { code: string };
type St = { callback: ((err: E | null, data?: string) => void) | null };
const st: St = { callback: (err, data) => console.log("cb", err ? err.code : "none", data ?? "no-data") };
const e: E = { code: "EX" };
(st.callback as (err: E | null) => void)(e);
(st.callback as (err: E | null) => void)(null);
st.callback?.(e, "d");
