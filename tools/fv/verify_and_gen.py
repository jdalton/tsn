#!/usr/bin/env python3
"""
tools/fv/verify_and_gen.py — Z3 SMT Verifier & Code Generator for tsn LIR Rewrite Rules

Reads the host-language-agnostic declarative rewrite specification in
`tools/fv/rules.tsnopt`, proves every rule sound under exact IEEE-754 Float64
and 64-bit / 32-bit BitVec semantics using Z3, optionally runs the built-in
negative counterexample suite (`--test-unsound`), and generates or byte-checks
`src/lir_opt_verified.rs`.

The exact same parsed & verified IR can target TypeScript after self-hosting
by swapping only the backend emitter (`emit_rust` -> `emit_ts`).

Usage:
  .venv-fv/bin/python tools/fv/verify_and_gen.py --gen
  .venv-fv/bin/python tools/fv/verify_and_gen.py --check --test-unsound
  .venv-fv/bin/python tools/fv/test_verify_and_gen.py

Only SAT provides a counterexample. UNKNOWN (including timeouts) fails
either suite and prevents code generation.
"""

from __future__ import annotations

import argparse
import dataclasses
import hashlib
import math
import pathlib
import re
import struct
import sys
import time
from typing import Dict, List, Optional, Sequence, Tuple

import z3

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
DEFAULT_RULES = REPO_ROOT / "tools" / "fv" / "rules.tsnopt"
DEFAULT_OUT_RS = REPO_ROOT / "src" / "lir_opt_verified.rs"

MAX_SAFE_INT = (1 << 53) - 1  # 9007199254740991 = Number.MAX_SAFE_INTEGER
TWO_POW_53 = 1 << 53
I32_MIN = -(1 << 31)
I32_MAX = (1 << 31) - 1

VALID_TYPES = ("f64", "i64", "i32", "bool")

# Operator signature table: op -> (arg_types, ret_type)
OP_SIGS: Dict[str, Tuple[Tuple[str, ...], str]] = {
    # IEEE-754 Float64 operations
    "FAdd": (("f64", "f64"), "f64"),
    "FSub": (("f64", "f64"), "f64"),
    "FMul": (("f64", "f64"), "f64"),
    "FNeg": (("f64",), "f64"),
    "FEq": (("f64", "f64"), "bool"),
    "FLt": (("f64", "f64"), "bool"),
    # Float64 bitwise operations (ECMAScript ToInt32 -> op -> f64)
    "FBitOr": (("f64", "f64"), "f64"),
    "FBitAnd": (("f64", "f64"), "f64"),
    "FBitXor": (("f64", "f64"), "f64"),
    "FBitShl": (("f64", "f64"), "f64"),
    # Int64 arithmetic & comparison (OOp::IntBin / OOp::IntCmp)
    "IAdd": (("i64", "i64"), "i64"),
    "ISub": (("i64", "i64"), "i64"),
    "IMul": (("i64", "i64"), "i64"),
    "ILt": (("i64", "i64"), "bool"),
    # Int32 bitwise operations (OOp::BitBin)
    "BitOr": (("i32", "i32"), "i32"),
    "BitAnd": (("i32", "i32"), "i32"),
    "BitXor": (("i32", "i32"), "i32"),
    "BitShl": (("i32", "i32"), "i32"),
    # Conversions (OOp::Conv)
    "I64ToF": (("i64",), "f64"),
    "FToI64": (("f64",), "i64"),
    "I32ToF": (("i32",), "f64"),
    "FToI32": (("f64",), "i32"),
}


# ---------------------------------------------------------------------------
# AST & Parser for `rules.tsnopt`
# ---------------------------------------------------------------------------


class Expr:
    pass


@dataclasses.dataclass(frozen=True)
class Var(Expr):
    name: str
    ty: Optional[str] = None


@dataclasses.dataclass(frozen=True)
class ConstF64(Expr):
    value: float
    bits: int  # IEEE-754 uint64 bits (preserves +0.0 vs -0.0)


@dataclasses.dataclass(frozen=True)
class ConstI32(Expr):
    value: int


@dataclasses.dataclass(frozen=True)
class ConstI64(Expr):
    value: int


@dataclasses.dataclass(frozen=True)
class ConstBool(Expr):
    value: bool


@dataclasses.dataclass(frozen=True)
class Op(Expr):
    name: str
    args: Tuple[Expr, ...]


@dataclasses.dataclass(frozen=True)
class Pred:
    name: str
    args: Tuple[object, ...]  # variable name (str) or int literal


@dataclasses.dataclass(frozen=True)
class Rule:
    name: str
    lhs: Expr
    preds: Tuple[Pred, ...]
    rhs: Expr
    var_types: Dict[str, str]
    ret_type: str


TOKEN_RE = re.compile(
    r"""
    \s*(?:
        (?P<COMMENT>\#[^\n]*)
      | (?P<FLOAT>[+-]?(?:\d+\.\d+))
      | (?P<I32>[+-]?\d+i32\b)
      | (?P<I64>[+-]?\d+i64\b)
      | (?P<INT>[+-]?\d+\b)
      | (?P<IDENT>[A-Za-z_][A-Za-z0-9_]*)
      | (?P<PUNCT>[(),:])
    )
    """,
    re.VERBOSE,
)


def tokenize(text: str) -> List[Tuple[str, str]]:
    pos = 0
    tokens: List[Tuple[str, str]] = []
    while pos < len(text):
        m = TOKEN_RE.match(text, pos)
        if not m:
            if text[pos:].strip() == "":
                break
            snippet = text[pos : pos + 32].replace("\n", "\\n")
            raise ValueError(f"Unexpected token near: {snippet!r}")
        pos = m.end()
        kind = m.lastgroup
        if kind and kind != "COMMENT":
            tokens.append((kind, m.group(kind)))
    return tokens


class Parser:
    def __init__(self, tokens: Sequence[Tuple[str, str]]):
        self.tokens = list(tokens)
        self.pos = 0

    def peek(self) -> Optional[Tuple[str, str]]:
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def next(self) -> Tuple[str, str]:
        if self.pos >= len(self.tokens):
            raise ValueError("Unexpected end of input")
        tok = self.tokens[self.pos]
        self.pos += 1
        return tok

    def expect(self, kind: str, val: Optional[str] = None) -> str:
        tok = self.next()
        if tok[0] != kind or (val is not None and tok[1] != val):
            raise ValueError(f"Expected ({kind}, {val!r}), got {tok!r}")
        return tok[1]

    def parse_expr(self) -> Expr:
        tok = self.peek()
        if tok is None:
            raise ValueError("Expected expression, got EOF")
        kind, val = tok
        if kind == "FLOAT":
            self.next()
            fval = float(val)
            # Preserve explicit sign on 0.0
            if val.startswith("-") and fval == 0.0:
                fval = -0.0
            bits = struct.unpack(">Q", struct.pack(">d", fval))[0]
            return ConstF64(fval, bits)
        if kind == "I32":
            self.next()
            v = int(val[:-3])
            if not (I32_MIN <= v <= I32_MAX):
                raise ValueError(f"i32 literal out of range: {val}")
            return ConstI32(v)
        if kind == "I64":
            self.next()
            return ConstI64(int(val[:-3]))
        if kind == "IDENT":
            self.next()
            if val == "true":
                return ConstBool(True)
            if val == "false":
                return ConstBool(False)
            if self.peek() == ("PUNCT", "("):
                self.next()
                args: List[Expr] = []
                if self.peek() != ("PUNCT", ")"):
                    while True:
                        args.append(self.parse_expr())
                        if self.peek() == ("PUNCT", ","):
                            self.next()
                            continue
                        break
                self.expect("PUNCT", ")")
                return Op(val, tuple(args))
            ty: Optional[str] = None
            if self.peek() == ("PUNCT", ":"):
                self.next()
                ty = self.expect("IDENT")
                if ty not in VALID_TYPES:
                    raise ValueError(f"Unknown type {ty!r}")
            return Var(val, ty)
        raise ValueError(f"Unexpected token in expression: {tok!r}")

    def parse_pred(self) -> Pred:
        name = self.expect("IDENT")
        self.expect("PUNCT", "(")
        args: List[object] = []
        if self.peek() != ("PUNCT", ")"):
            while True:
                tok = self.next()
                if tok[0] == "IDENT":
                    args.append(tok[1])
                elif tok[0] == "INT":
                    args.append(int(tok[1]))
                else:
                    raise ValueError(f"Unexpected predicate arg: {tok!r}")
                if self.peek() == ("PUNCT", ","):
                    self.next()
                    continue
                break
        self.expect("PUNCT", ")")
        return Pred(name, tuple(args))

    def parse_rules(self) -> List[Rule]:
        rules: List[Rule] = []
        while self.peek() is not None:
            self.expect("IDENT", "rule")
            rname = self.expect("IDENT")
            self.expect("PUNCT", ":")
            self.expect("IDENT", "from")
            self.expect("PUNCT", ":")
            lhs = self.parse_expr()
            preds: List[Pred] = []
            if self.peek() == ("IDENT", "where"):
                self.next()
                self.expect("PUNCT", ":")
                while True:
                    preds.append(self.parse_pred())
                    if self.peek() == ("PUNCT", ","):
                        self.next()
                        continue
                    break
            self.expect("IDENT", "to")
            self.expect("PUNCT", ":")
            rhs = self.parse_expr()
            rules.append(typecheck_rule(rname, lhs, tuple(preds), rhs))
        return rules


def typecheck_rule(name: str, lhs: Expr, preds: Tuple[Pred, ...], rhs: Expr) -> Rule:
    var_types: Dict[str, str] = {}

    def infer(e: Expr, allow_bind: bool) -> str:
        if isinstance(e, ConstF64):
            return "f64"
        if isinstance(e, ConstI32):
            return "i32"
        if isinstance(e, ConstI64):
            return "i64"
        if isinstance(e, ConstBool):
            return "bool"
        if isinstance(e, Var):
            if e.name in var_types:
                if e.ty is not None and e.ty != var_types[e.name]:
                    raise ValueError(f"Rule {name}: conflicting types for {e.name}")
                return var_types[e.name]
            if not allow_bind:
                raise ValueError(f"Rule {name}: unbound variable {e.name!r} on RHS")
            if e.ty is None:
                raise ValueError(f"Rule {name}: variable {e.name!r} must be annotated with a type on first use")
            var_types[e.name] = e.ty
            return e.ty
        if isinstance(e, Op):
            if e.name not in OP_SIGS:
                raise ValueError(f"Rule {name}: unknown operator {e.name!r}")
            arg_tys, ret_ty = OP_SIGS[e.name]
            if len(e.args) != len(arg_tys):
                raise ValueError(f"Rule {name}: {e.name} expects {len(arg_tys)} args, got {len(e.args)}")
            for a, expected in zip(e.args, arg_tys):
                got = infer(a, allow_bind)
                if got != expected:
                    raise ValueError(f"Rule {name}: {e.name} expects {expected}, got {got}")
            return ret_ty
        raise ValueError(f"Unknown expr: {e!r}")

    lhs_ty = infer(lhs, allow_bind=True)
    rhs_ty = infer(rhs, allow_bind=False)
    if lhs_ty != rhs_ty:
        raise ValueError(f"Rule {name}: LHS type {lhs_ty} != RHS type {rhs_ty}")

    for p in preds:
        for a in p.args:
            if isinstance(a, str) and a not in var_types:
                raise ValueError(f"Rule {name}: predicate {p.name} references unbound var {a!r}")

    return Rule(name=name, lhs=lhs, preds=preds, rhs=rhs, var_types=var_types, ret_type=lhs_ty)


def parse_rules_text(text: str) -> List[Rule]:
    return Parser(tokenize(text)).parse_rules()


# ---------------------------------------------------------------------------
# Z3 Formal Semantics (IEEE-754 Float64 + BitVec64 / BitVec32)
# ---------------------------------------------------------------------------

F64 = z3.Float64()
RNE = z3.RNE()
RTZ = z3.RTZ()
BV64 = z3.BitVecSort(64)
BV32 = z3.BitVecSort(32)


def z3_js_f64_eq(a: z3.FPRef, b: z3.FPRef) -> z3.BoolRef:
    """Exact ECMAScript SameValue equality on IEEE-754 Float64:
    - NaN == NaN (all JS NaNs are observationally equivalent)
    - +0.0 != -0.0 (sign bit checked explicitly!)
    - All other values compared by IEEE-754 fpEQ
    """
    both_nan = z3.And(z3.fpIsNaN(a), z3.fpIsNaN(b))
    both_zero_same_sign = z3.And(
        z3.fpIsZero(a), z3.fpIsZero(b), z3.fpIsNegative(a) == z3.fpIsNegative(b)
    )
    normal_eq = z3.And(
        z3.Not(z3.fpIsNaN(a)),
        z3.Not(z3.fpIsNaN(b)),
        z3.Not(z3.fpIsZero(a)),
        z3.Not(z3.fpIsZero(b)),
        z3.fpEQ(a, b),
    )
    return z3.Or(both_nan, both_zero_same_sign, normal_eq)


def z3_no_neg_zero(x: z3.FPRef) -> z3.BoolRef:
    return z3.Not(z3.And(z3.fpIsZero(x), z3.fpIsNegative(x)))


def z3_finite(x: z3.FPRef) -> z3.BoolRef:
    return z3.And(z3.Not(z3.fpIsNaN(x)), z3.Not(z3.fpIsInf(x)))


def z3_to_i32_f64(x: z3.FPRef) -> z3.BitVecRef:
    """Exact ECMAScript ToInt32(x) over IEEE-754 Float64 via bit decomposition.
    - NaN, +/-0, +/-Inf, |x| < 1, |x| >= 2^84 -> 0i32
    - Finite 1 <= |x| < 2^84 -> trunc(x) mod 2^32 as signed 32-bit two's complement
    Note: NaN/Inf/Zero are guarded explicitly before `fpToIEEEBV` because Z3 leaves
    `fpToIEEEBV(NaN)` uninterpreted.
    """
    bv = z3.fpToIEEEBV(x)
    sign = z3.Extract(63, 63, bv)
    exp = z3.Extract(62, 52, bv)
    frac = z3.Extract(51, 0, bv)
    mant = z3.Concat(z3.BitVecVal(0, 11), z3.BitVecVal(1, 1), frac)  # 64-bit
    e_u = z3.ZeroExt(53, exp)  # 64-bit
    mag_hi = z3.Extract(31, 0, mant << (e_u - z3.BitVecVal(1075, 64)))
    mag_lo = z3.Extract(31, 0, z3.LShR(mant, z3.BitVecVal(1075, 64) - e_u))
    mag = z3.If(z3.UGE(exp, z3.BitVecVal(1075, 11)), mag_hi, mag_lo)
    signed_val = z3.If(sign == z3.BitVecVal(1, 1), -mag, mag)
    return z3.If(
        z3.Or(
            z3.fpIsNaN(x),
            z3.fpIsInf(x),
            z3.fpIsZero(x),
            z3.ULT(exp, z3.BitVecVal(1023, 11)),
            z3.UGE(exp, z3.BitVecVal(1107, 11)),
        ),
        z3.BitVecVal(0, 32),
        signed_val,
    )


def z3_is_i32_f64(x: z3.FPRef) -> z3.BoolRef:
    i = z3.fpToSBV(RTZ, x, BV32)
    return z3.And(z3_finite(x), z3_no_neg_zero(x), z3.fpEQ(z3.fpSignedToFP(RNE, i, F64), x))


def z3_is_int_in_range_f64(x: z3.FPRef, lo: int, hi: int) -> z3.BoolRef:
    i = z3.fpToSBV(RTZ, x, BV64)
    return z3.And(
        z3_finite(x),
        z3_no_neg_zero(x),
        i >= z3.BitVecVal(lo, 64),
        i <= z3.BitVecVal(hi, 64),
        z3.fpEQ(z3.fpSignedToFP(RNE, i, F64), x),
    )


def z3_const_f64(bits: int) -> z3.FPRef:
    return z3.fpBVToFP(z3.BitVecVal(bits, 64), F64)


def prove_f64_safe_int_bridge_lemma() -> Tuple[bool, float]:
    """Machine-check Lemma 1 directly on IEEE-754 Float64():
    For every 64-bit signed integer k in [-2^53, 2^53]:
      let f = fpSignedToFP(RNE, k, Float64) in
      finite(f) && !is_neg_zero(f) && fpToSBV(RTZ, f, 64) == k.

    Because IEEE-754 RNE rounds any exact mathematical result r that is
    representable as a Float64 to itself with zero error, this lemma bridges
    exact 128-bit integer arithmetic + sign-of-zero proofs to Float64 arithmetic.
    """
    t0 = time.perf_counter()
    s = z3.Solver()
    k = z3.BitVec("k", 64)
    f = z3.fpSignedToFP(RNE, k, F64)
    s.add(k >= z3.BitVecVal(-TWO_POW_53, 64), k <= z3.BitVecVal(TWO_POW_53, 64))
    prop = z3.And(
        z3_finite(f),
        z3_no_neg_zero(f),
        z3.fpToSBV(RTZ, f, BV64) == k,
    )
    s.add(z3.Not(prop))
    res = s.check()
    dt_ms = (time.perf_counter() - t0) * 1000.0
    if res == z3.unknown:
        print(f"  [UNKNOWN] lemma_f64_safe_int_exact ({s.reason_unknown()})")
    return res == z3.unsat, dt_ms


def is_f64_i64_reduction_rule(rule: Rule) -> Optional[str]:
    """Detect rules of the form:
    FAdd|FSub|FMul(I64ToF(x: i64), I64ToF(y: i64)) -> I64ToF(IAdd|ISub|IMul(x, y))
    which use the machine-checked Lemma 1 + 128-bit/64-bit exact BitVec proof
    (avoids triple 64-bit fpSignedToFP SAT explosion while remaining 100% sound
    and exact for overflow, 2^53 precision loss, and IEEE-754 -0.0).
    """
    mapping = {"FAdd": "IAdd", "FSub": "ISub", "FMul": "IMul"}
    if not isinstance(rule.lhs, Op) or rule.lhs.name not in mapping:
        return None
    a, b = rule.lhs.args
    if not (isinstance(a, Op) and a.name == "I64ToF" and isinstance(a.args[0], Var)):
        return None
    if not (isinstance(b, Op) and b.name == "I64ToF" and isinstance(b.args[0], Var)):
        return None
    if not (isinstance(rule.rhs, Op) and rule.rhs.name == "I64ToF"):
        return None
    inner = rule.rhs.args[0]
    if not (isinstance(inner, Op) and inner.name == mapping[rule.lhs.name]):
        return None
    if inner.args != (Var(a.args[0].name, None), Var(b.args[0].name, None)) and (
        not (
            isinstance(inner.args[0], Var)
            and isinstance(inner.args[1], Var)
            and inner.args[0].name == a.args[0].name
            and inner.args[1].name == b.args[0].name
        )
    ):
        return None
    return rule.lhs.name


def format_f64(bits: int) -> str:
    val = struct.unpack(">d", struct.pack(">Q", bits))[0]
    if math.isnan(val):
        return f"NaN (0x{bits:016x})"
    if math.isinf(val):
        return ("-Infinity" if val < 0 else "+Infinity") + f" (0x{bits:016x})"
    if val == 0.0:
        return ("-0.0" if (bits >> 63) else "+0.0") + f" (0x{bits:016x})"
    return f"{val!r} (0x{bits:016x})"


def format_z3_fp_model(m: z3.ModelRef, e: z3.FPRef) -> str:
    """Extract a concrete IEEE-754 Float64 string from a Z3 model.
    Handles NaN explicitly because Z3's `fpToIEEEBV(NaN)` is uninterpreted
    (multiple NaN payloads exist) and model_completion would default it to 0.
    """
    if z3.is_true(m.eval(z3.fpIsNaN(e), model_completion=True)):
        return "NaN (0x7ff8000000000000)"
    if z3.is_true(m.eval(z3.fpIsInf(e), model_completion=True)):
        neg = z3.is_true(m.eval(z3.fpIsNegative(e), model_completion=True))
        return "-Infinity (0xfff0000000000000)" if neg else "+Infinity (0x7ff0000000000000)"
    if z3.is_true(m.eval(z3.fpIsZero(e), model_completion=True)):
        neg = z3.is_true(m.eval(z3.fpIsNegative(e), model_completion=True))
        return "-0.0 (0x8000000000000000)" if neg else "+0.0 (0x0000000000000000)"
    bits = m.eval(z3.fpToIEEEBV(e), model_completion=True).as_long()
    return format_f64(bits)


def eval_z3_expr(expr: Expr, env: Dict[str, z3.ExprRef]) -> z3.ExprRef:
    if isinstance(expr, Var):
        return env[expr.name]
    if isinstance(expr, ConstF64):
        return z3_const_f64(expr.bits)
    if isinstance(expr, ConstI32):
        return z3.BitVecVal(expr.value, 32)
    if isinstance(expr, ConstI64):
        return z3.BitVecVal(expr.value, 64)
    if isinstance(expr, ConstBool):
        return z3.BoolVal(expr.value)
    if isinstance(expr, Op):
        args = [eval_z3_expr(a, env) for a in expr.args]
        op = expr.name
        if op == "FAdd":
            return z3.fpAdd(RNE, args[0], args[1])
        if op == "FSub":
            return z3.fpSub(RNE, args[0], args[1])
        if op == "FMul":
            return z3.fpMul(RNE, args[0], args[1])
        if op == "FNeg":
            return z3.fpNeg(args[0])
        if op == "FEq":
            return z3.fpEQ(args[0], args[1])
        if op == "FLt":
            return z3.fpLT(args[0], args[1])
        if op == "FBitOr":
            return z3.fpSignedToFP(RNE, z3_to_i32_f64(args[0]) | z3_to_i32_f64(args[1]), F64)
        if op == "FBitAnd":
            return z3.fpSignedToFP(RNE, z3_to_i32_f64(args[0]) & z3_to_i32_f64(args[1]), F64)
        if op == "FBitXor":
            return z3.fpSignedToFP(RNE, z3_to_i32_f64(args[0]) ^ z3_to_i32_f64(args[1]), F64)
        if op == "FBitShl":
            sh = z3_to_i32_f64(args[1]) & z3.BitVecVal(31, 32)
            return z3.fpSignedToFP(RNE, z3_to_i32_f64(args[0]) << sh, F64)
        if op == "IAdd":
            return args[0] + args[1]
        if op == "ISub":
            return args[0] - args[1]
        if op == "IMul":
            return args[0] * args[1]
        if op == "ILt":
            return args[0] < args[1]
        if op == "BitOr":
            return args[0] | args[1]
        if op == "BitAnd":
            return args[0] & args[1]
        if op == "BitXor":
            return args[0] ^ args[1]
        if op == "BitShl":
            return args[0] << (args[1] & z3.BitVecVal(31, 32))
        if op == "I64ToF":
            return z3.fpSignedToFP(RNE, args[0], F64)
        if op == "FToI64":
            return z3.fpToSBV(RTZ, args[0], BV64)
        if op == "I32ToF":
            return z3.fpSignedToFP(RNE, args[0], F64)
        if op == "FToI32":
            return z3.fpToSBV(RTZ, args[0], BV32)
        raise ValueError(f"Unsupported op in Z3 evaluator: {op}")
    raise ValueError(f"Unsupported expr: {expr!r}")


def eval_z3_pred(pred: Pred, env: Dict[str, z3.ExprRef], var_types: Dict[str, str]) -> z3.BoolRef:
    name = pred.name
    if name == "no_neg_zero":
        (v,) = pred.args
        assert isinstance(v, str) and var_types[v] == "f64"
        return z3_no_neg_zero(env[v])
    if name == "not_nan":
        (v,) = pred.args
        assert isinstance(v, str) and var_types[v] == "f64"
        return z3.Not(z3.fpIsNaN(env[v]))
    if name == "finite":
        (v,) = pred.args
        assert isinstance(v, str) and var_types[v] == "f64"
        return z3_finite(env[v])
    if name == "non_neg":
        (v,) = pred.args
        assert isinstance(v, str) and var_types[v] == "f64"
        return z3.Or(z3.fpIsNaN(env[v]), z3.Not(z3.fpIsNegative(env[v])))
    if name == "is_i32":
        (v,) = pred.args
        assert isinstance(v, str) and var_types[v] == "f64"
        return z3_is_i32_f64(env[v])
    if name == "is_int_in_range":
        v, lo, hi = pred.args
        assert isinstance(v, str) and isinstance(lo, int) and isinstance(hi, int)
        if var_types[v] == "f64":
            return z3_is_int_in_range_f64(env[v], lo, hi)
        if var_types[v] == "i64":
            return z3.And(env[v] >= z3.BitVecVal(lo, 64), env[v] <= z3.BitVecVal(hi, 64))
        raise ValueError(f"is_int_in_range unsupported for type {var_types[v]}")
    if name in ("fits_i64_add", "fits_i64_sub", "fits_i64_mul"):
        a, b = pred.args
        assert isinstance(a, str) and isinstance(b, str)
        assert var_types[a] == "i64" and var_types[b] == "i64"
        xa, yb = env[a], env[b]
        x128, y128 = z3.SignExt(64, xa), z3.SignExt(64, yb)
        conds = [
            xa >= z3.BitVecVal(-MAX_SAFE_INT, 64),
            xa <= z3.BitVecVal(MAX_SAFE_INT, 64),
            yb >= z3.BitVecVal(-MAX_SAFE_INT, 64),
            yb <= z3.BitVecVal(MAX_SAFE_INT, 64),
        ]
        if name == "fits_i64_add":
            r = x128 + y128
            conds += [r >= z3.BitVecVal(-MAX_SAFE_INT, 128), r <= z3.BitVecVal(MAX_SAFE_INT, 128)]
        elif name == "fits_i64_sub":
            r = x128 - y128
            conds += [r >= z3.BitVecVal(-MAX_SAFE_INT, 128), r <= z3.BitVecVal(MAX_SAFE_INT, 128)]
        else:
            r = x128 * y128
            conds += [
                r >= z3.BitVecVal(-MAX_SAFE_INT, 128),
                r <= z3.BitVecVal(MAX_SAFE_INT, 128),
                # Prevent IEEE-754 (-0.0) from 0 * negative
                z3.Not(z3.Or(z3.And(xa == 0, yb < 0), z3.And(yb == 0, xa < 0))),
            ]
        return z3.And(*conds)
    raise ValueError(f"Unknown predicate: {name!r}")


@dataclasses.dataclass
class ProofResult:
    rule_name: str
    proven: bool
    ms: float
    counterexample: Optional[str] = None
    unknown_reason: Optional[str] = None


def verify_rule(rule: Rule) -> ProofResult:
    t0 = time.perf_counter()
    s = z3.Solver()
    env: Dict[str, z3.ExprRef] = {}
    for vname, vty in rule.var_types.items():
        if vty == "f64":
            env[vname] = z3.FP(vname, F64)
        elif vty == "i64":
            env[vname] = z3.BitVec(vname, 64)
        elif vty == "i32":
            env[vname] = z3.BitVec(vname, 32)
        elif vty == "bool":
            env[vname] = z3.Bool(vname)
        else:
            raise ValueError(f"Unknown var type: {vty}")

    for p in rule.preds:
        s.add(eval_z3_pred(p, env, rule.var_types))

    red_op = is_f64_i64_reduction_rule(rule)
    if red_op is not None:
        # Two-step verified reduction (Lemma 1 + exact 128-bit/64-bit BitVec + IEEE-754 -0.0)
        assert isinstance(rule.lhs, Op)
        va = rule.lhs.args[0].args[0].name  # type: ignore[attr-defined]
        vb = rule.lhs.args[1].args[0].name  # type: ignore[attr-defined]
        xa, yb = env[va], env[vb]
        x128, y128 = z3.SignExt(64, xa), z3.SignExt(64, yb)
        if red_op == "FAdd":
            exact = x128 + y128
            bv_res = z3.SignExt(64, xa + yb)
            f64_neg_zero = z3.BoolVal(False)
        elif red_op == "FSub":
            exact = x128 - y128
            bv_res = z3.SignExt(64, xa - yb)
            f64_neg_zero = z3.BoolVal(False)
        else:  # FMul
            exact = x128 * y128
            bv_res = z3.SignExt(64, xa * yb)
            f64_neg_zero = z3.Or(z3.And(xa == 0, yb < 0), z3.And(yb == 0, xa < 0))
        # Exactness requirements for F64(x) op F64(y) == F64(i64_op(x, y)) with lossless i64 semantics:
        # (1) Operands are exact IEEE-754 safe ints (|x|, |y| <= 2^53)
        # (2) No signed 64-bit wraparound (SignExt(i64_op(x, y)) == exact)
        # (3) Exact result fits in IEEE-754 lossless integer range (|exact| <= 2^53)
        # (4) IEEE-754 result is not -0.0 (since I64ToF(0) is always +0.0)
        sound = z3.And(
            xa >= z3.BitVecVal(-TWO_POW_53, 64),
            xa <= z3.BitVecVal(TWO_POW_53, 64),
            yb >= z3.BitVecVal(-TWO_POW_53, 64),
            yb <= z3.BitVecVal(TWO_POW_53, 64),
            bv_res == exact,
            exact >= z3.BitVecVal(-TWO_POW_53, 128),
            exact <= z3.BitVecVal(TWO_POW_53, 128),
            z3.Not(f64_neg_zero),
        )
        s.add(z3.Not(sound))
    else:
        lhs_z3 = eval_z3_expr(rule.lhs, env)
        rhs_z3 = eval_z3_expr(rule.rhs, env)
        if rule.ret_type == "f64":
            eq = z3_js_f64_eq(lhs_z3, rhs_z3)
        else:
            eq = lhs_z3 == rhs_z3
        s.add(z3.Not(eq))

    res = s.check()
    dt_ms = (time.perf_counter() - t0) * 1000.0
    if res == z3.unsat:
        return ProofResult(rule.name, True, dt_ms)
    if res != z3.sat:
        return ProofResult(rule.name, False, dt_ms, unknown_reason=s.reason_unknown())

    m = s.model()
    if red_op is not None:
        xv = m.eval(xa, model_completion=True).as_signed_long()
        yv = m.eval(yb, model_completion=True).as_signed_long()
        if red_op == "FAdd":
            f_res = float(xv) + float(yv)
            i_res = ((xv + yv + (1 << 63)) % (1 << 64)) - (1 << 63)
        elif red_op == "FSub":
            f_res = float(xv) - float(yv)
            i_res = ((xv - yv + (1 << 63)) % (1 << 64)) - (1 << 63)
        else:
            f_res = float(xv) * float(yv)
            i_res = ((xv * yv + (1 << 63)) % (1 << 64)) - (1 << 63)
        f_bits = struct.unpack(">Q", struct.pack(">d", f_res))[0]
        i_bits = struct.unpack(">Q", struct.pack(">d", float(i_res)))[0]
        cex = (
            f"{va} = {xv}, {vb} = {yv} | "
            f"f64_lhs = {format_f64(f_bits)}, i64_rhs = {i_res} (as f64: {format_f64(i_bits)})"
        )
        return ProofResult(rule.name, False, dt_ms, cex)

    bindings: List[str] = []
    for vname, vty in rule.var_types.items():
        if vty == "f64":
            bindings.append(f"{vname} = {format_z3_fp_model(m, env[vname])}")
        elif vty in ("i64", "i32"):
            val = m.eval(env[vname], model_completion=True).as_signed_long()
            bindings.append(f"{vname} = {val}")
        else:
            val = m.eval(env[vname], model_completion=True)
            bindings.append(f"{vname} = {val}")
    if rule.ret_type == "f64":
        eval_str = f"lhs = {format_z3_fp_model(m, lhs_z3)}, rhs = {format_z3_fp_model(m, rhs_z3)}"
    elif rule.ret_type in ("i64", "i32"):
        lv = m.eval(lhs_z3, model_completion=True).as_signed_long()
        rv = m.eval(rhs_z3, model_completion=True).as_signed_long()
        eval_str = f"lhs = {lv}, rhs = {rv}"
    else:
        lv = m.eval(lhs_z3, model_completion=True)
        rv = m.eval(rhs_z3, model_completion=True)
        eval_str = f"lhs = {lv}, rhs = {rv}"
    return ProofResult(rule.name, False, dt_ms, ", ".join(bindings) + " | " + eval_str)


# ---------------------------------------------------------------------------
# Built-in Negative Counterexample Suite (--test-unsound)
# ---------------------------------------------------------------------------

UNSOUND_SUITE_DSL = """
# 1. Missing no_neg_zero(x): (-0.0) + (+0.0) == +0.0 != -0.0
rule unsound_fadd_pos_zero:
  from:  FAdd(x: f64, +0.0)
  to:    x

# 2. Missing finite(x) && non_neg(x) && no_neg_zero(x): (-0.0)*0, (-1)*0, NaN*0, Inf*0
rule unsound_fmul_pos_zero:
  from:  FMul(x: f64, +0.0)
  to:    +0.0

# 3. Missing finite(x): NaN - NaN == NaN, Inf - Inf == NaN
rule unsound_fsub_self:
  from:  FSub(x: f64, x)
  to:    +0.0

# 4. Missing not_nan(x): NaN === NaN is false
rule unsound_feq_self:
  from:  FEq(x: f64, x)
  to:    true

# 5. Missing overflow/i53 bound on FAdd -> IAdd
rule unsound_fadd_to_i64:
  from:  FAdd(I64ToF(x: i64), I64ToF(y: i64))
  to:    I64ToF(IAdd(x, y))

# 6. Bounded product (no overflow!) but missing no-(0 * neg) guard -> -0.0 mismatch
rule unsound_fmul_to_i64_neg_zero:
  from:  FMul(I64ToF(x: i64), I64ToF(y: i64))
  where: is_int_in_range(x, -1000, 1000), is_int_in_range(y, -1000, 1000)
  to:    I64ToF(IMul(x, y))

# 7. Missing is_i32(x) on FBitOr(x, 0) -> x (fails on -0.0, fractional, NaN)
rule unsound_fbitor_zero:
  from:  FBitOr(x: f64, +0.0)
  to:    x

# 8. Safe i53 integer (no -0.0, no NaN!) still fails FBitOr(x, 0) -> x outside i32 (e.g. 2^31)
rule unsound_fbitor_zero_i53:
  from:  FBitOr(x: f64, +0.0)
  where: is_int_in_range(x, -9007199254740991, 9007199254740991)
  to:    x
"""


def run_unsound_suite() -> bool:
    print("\n=== Negative Counterexample Suite (must ALL be REFUTED by Z3) ===")
    unsound_rules = parse_rules_text(UNSOUND_SUITE_DSL)
    all_refuted = True
    for r in unsound_rules:
        res = verify_rule(r)
        if res.unknown_reason is not None:
            print(f"  [UNKNOWN] {r.name:<30s} ({res.ms:6.1f} ms) {res.unknown_reason}")
            all_refuted = False
        elif not res.proven and res.counterexample:
            print(f"  [REFUTED] {r.name:<30s} ({res.ms:6.1f} ms)")
            print(f"            counterexample: {res.counterexample}")
        else:
            print(f"  [ERROR! ] {r.name:<30s} was NOT refuted!")
            all_refuted = False
    return all_refuted


# ---------------------------------------------------------------------------
# Rust Code Generator (backend 1 of N; TypeScript backend can reuse the same AST)
# ---------------------------------------------------------------------------

RUST_OP_MATCH: Dict[str, Tuple[str, int]] = {
    "FAdd": ("LOp::F64Bin(BinOp::Add, {0}, {1})", 2),
    "FSub": ("LOp::F64Bin(BinOp::Sub, {0}, {1})", 2),
    "FMul": ("LOp::F64Bin(BinOp::Mul, {0}, {1})", 2),
    "FNeg": ("LOp::F64Neg({0})", 1),
    "FEq": ("LOp::F64Cmp(BinOp::StrictEq, {0}, {1})", 2),
    "FLt": ("LOp::F64Cmp(BinOp::Lt, {0}, {1})", 2),
    "FBitOr": ("LOp::F64Bin(BinOp::BitOr, {0}, {1})", 2),
    "FBitAnd": ("LOp::F64Bin(BinOp::BitAnd, {0}, {1})", 2),
    "FBitXor": ("LOp::F64Bin(BinOp::BitXor, {0}, {1})", 2),
    "FBitShl": ("LOp::F64Bin(BinOp::Shl, {0}, {1})", 2),
    "IAdd": ("LOp::Opt(OOp::IntBin(BinOp::Add, {0}, {1}))", 2),
    "ISub": ("LOp::Opt(OOp::IntBin(BinOp::Sub, {0}, {1}))", 2),
    "IMul": ("LOp::Opt(OOp::IntBin(BinOp::Mul, {0}, {1}))", 2),
    "ILt": ("LOp::Opt(OOp::IntCmp(BinOp::Lt, {0}, {1}))", 2),
    "BitOr": ("LOp::Opt(OOp::BitBin(BinOp::BitOr, {0}, {1}))", 2),
    "BitAnd": ("LOp::Opt(OOp::BitBin(BinOp::BitAnd, {0}, {1}))", 2),
    "BitXor": ("LOp::Opt(OOp::BitBin(BinOp::BitXor, {0}, {1}))", 2),
    "BitShl": ("LOp::Opt(OOp::BitBin(BinOp::Shl, {0}, {1}))", 2),
    "I64ToF": ("LOp::Opt(OOp::Conv(LTy::I64, LTy::F64, {0}))", 1),
    "FToI64": ("LOp::Opt(OOp::Conv(LTy::F64, LTy::I64, {0}))", 1),
    "I32ToF": ("LOp::Opt(OOp::Conv(LTy::I32, LTy::F64, {0}))", 1),
    "FToI32": ("LOp::Opt(OOp::Conv(LTy::F64, LTy::I32, {0}))", 1),
}

RUST_LTY: Dict[str, str] = {
    "f64": "LTy::F64",
    "i64": "LTy::I64",
    "i32": "LTy::I32",
    "bool": "LTy::Bool",
}


class RustRuleEmitter:
    def __init__(self, rule: Rule):
        self.rule = rule
        self.tmp_idx = 0
        self.bound: Dict[str, str] = {}
        self.matched_exprs: Dict[Expr, str] = {}

    def _strip_types(self, e: Expr) -> Expr:
        if isinstance(e, Var):
            return Var(e.name, None)
        if isinstance(e, Op):
            return Op(e.name, tuple(self._strip_types(a) for a in e.args))
        return e

    def fresh(self, prefix: str) -> str:
        self.tmp_idx += 1
        return f"__{prefix}{self.tmp_idx}"

    def emit_match_val(self, expr: Expr, val_expr: str, indent: str, cont: str) -> str:
        """Generate nested `if` / `if let` checks matching `expr` against `val_expr: LVal`."""
        if isinstance(expr, Var):
            if expr.name in self.bound:
                prev = self.bound[expr.name]
                return f"{indent}if {val_expr} == {prev} {{\n{cont}{indent}}}\n"
            self.bound[expr.name] = val_expr
            return cont
        if isinstance(expr, ConstF64):
            return (
                f"{indent}if ctx.const_f64_bits({val_expr}) == Some(0x{expr.bits:016x}_u64) {{\n"
                f"{cont}"
                f"{indent}}}\n"
            )
        if isinstance(expr, ConstI32):
            return (
                f"{indent}if ctx.const_i32({val_expr}) == Some({expr.value}_i32) {{\n"
                f"{cont}"
                f"{indent}}}\n"
            )
        if isinstance(expr, ConstI64):
            return (
                f"{indent}if ctx.const_i64({val_expr}) == Some({expr.value}_i64) {{\n"
                f"{cont}"
                f"{indent}}}\n"
            )
        if isinstance(expr, ConstBool):
            b = "true" if expr.value else "false"
            return f"{indent}if ctx.const_bool({val_expr}) == Some({b}) {{\n{cont}{indent}}}\n"
        if isinstance(expr, Op):
            self.matched_exprs[self._strip_types(expr)] = val_expr
            pat_tmpl, arity = RUST_OP_MATCH[expr.name]
            arg_vars = [self.fresh("v") for _ in range(arity)]
            pat = pat_tmpl.format(*arg_vars)
            inner = cont
            for sub, v in reversed(list(zip(expr.args, arg_vars))):
                inner = self.emit_match_val(sub, v, indent + "    ", inner)
            return (
                f"{indent}if let Some({pat}) = ctx.def({val_expr}).cloned() {{\n"
                f"{inner}"
                f"{indent}}}\n"
            )
        raise ValueError(f"Unsupported pattern expr: {expr!r}")

    def emit_pred_cond(self, pred: Pred) -> str:
        name = pred.name
        if name == "no_neg_zero":
            (v,) = pred.args
            return f"ctx.no_neg_zero({self.bound[str(v)]})"
        if name == "not_nan":
            (v,) = pred.args
            return f"ctx.not_nan({self.bound[str(v)]})"
        if name == "finite":
            (v,) = pred.args
            return f"ctx.finite({self.bound[str(v)]})"
        if name == "non_neg":
            (v,) = pred.args
            return f"ctx.non_neg({self.bound[str(v)]})"
        if name == "is_i32":
            (v,) = pred.args
            return f"ctx.is_i32({self.bound[str(v)]})"
        if name == "is_int_in_range":
            v, lo, hi = pred.args
            return f"ctx.is_int_in_range({self.bound[str(v)]}, {lo}_i64, {hi}_i64)"
        if name == "fits_i64_add":
            a, b = pred.args
            return f"ctx.fits_i64_add({self.bound[str(a)]}, {self.bound[str(b)]})"
        if name == "fits_i64_sub":
            a, b = pred.args
            return f"ctx.fits_i64_sub({self.bound[str(a)]}, {self.bound[str(b)]})"
        if name == "fits_i64_mul":
            a, b = pred.args
            return f"ctx.fits_i64_mul({self.bound[str(a)]}, {self.bound[str(b)]})"
        raise ValueError(f"Unsupported pred in Rust emitter: {name!r}")

    def emit_build(self, expr: Expr, indent: str, stmts: List[str]) -> str:
        stripped = self._strip_types(expr)
        if stripped in self.matched_exprs:
            return self.matched_exprs[stripped]
        if isinstance(expr, Var):
            return self.bound[expr.name]
        if isinstance(expr, ConstF64):
            tmp = self.fresh("r")
            stmts.append(
                f"{indent}let {tmp} = ctx.emit(LTy::F64, LOp::ConstF64(f64::from_bits(0x{expr.bits:016x}_u64)));\n"
            )
            return tmp
        if isinstance(expr, ConstI32):
            tmp = self.fresh("r")
            stmts.append(f"{indent}let {tmp} = ctx.emit_const_i32({expr.value}_i32);\n")
            return tmp
        if isinstance(expr, ConstI64):
            tmp = self.fresh("r")
            stmts.append(f"{indent}let {tmp} = ctx.emit_const_i64({expr.value}_i64);\n")
            return tmp
        if isinstance(expr, ConstBool):
            tmp = self.fresh("r")
            b = "true" if expr.value else "false"
            stmts.append(f"{indent}let {tmp} = ctx.emit(LTy::Bool, LOp::ConstBool({b}));\n")
            return tmp
        if isinstance(expr, Op):
            arg_vals = [self.emit_build(a, indent, stmts) for a in expr.args]
            op_tmpl, _ = RUST_OP_MATCH[expr.name]
            _, ret_ty = OP_SIGS[expr.name]
            tmp = self.fresh("r")
            stmts.append(
                f"{indent}let {tmp} = ctx.emit({RUST_LTY[ret_ty]}, {op_tmpl.format(*arg_vals)});\n"
            )
            return tmp
        raise ValueError(f"Unsupported RHS expr: {expr!r}")

    def emit_body(self, root_arg_vars: List[str], base_indent: str) -> str:
        assert isinstance(self.rule.lhs, Op)
        # First bind variables / check nested patterns in root arguments
        # Because emit_match_val builds from inside out, we collect bindings in forward order first
        return self._emit_seq(list(zip(self.rule.lhs.args, root_arg_vars)), base_indent)

    def _emit_seq(self, pairs: List[Tuple[Expr, str]], indent: str) -> str:
        if not pairs:
            # All pattern components matched; now check semantic preconditions and build RHS
            stmts: List[str] = []
            body_indent = indent + "    " if self.rule.preds else indent
            res = self.emit_build(self.rule.rhs, body_indent, stmts)
            stmts.append(f"{body_indent}return Some({res});\n")
            body = "".join(stmts)
            if self.rule.preds:
                cond = " && ".join(self.emit_pred_cond(p) for p in self.rule.preds)
                return f"{indent}if {cond} {{\n{body}{indent}}}\n"
            return body
        expr, val_expr = pairs[0]
        rest = pairs[1:]
        if isinstance(expr, Var):
            if expr.name in self.bound:
                prev = self.bound[expr.name]
                inner = self._emit_seq(rest, indent + "    ")
                return f"{indent}if {val_expr} == {prev} {{\n{inner}{indent}}}\n"
            self.bound[expr.name] = val_expr
            return self._emit_seq(rest, indent)
        if isinstance(expr, ConstF64):
            inner = self._emit_seq(rest, indent + "    ")
            return (
                f"{indent}if ctx.const_f64_bits({val_expr}) == Some(0x{expr.bits:016x}_u64) {{\n"
                f"{inner}{indent}}}\n"
            )
        if isinstance(expr, ConstI32):
            inner = self._emit_seq(rest, indent + "    ")
            return (
                f"{indent}if ctx.const_i32({val_expr}) == Some({expr.value}_i32) {{\n"
                f"{inner}{indent}}}\n"
            )
        if isinstance(expr, ConstI64):
            inner = self._emit_seq(rest, indent + "    ")
            return (
                f"{indent}if ctx.const_i64({val_expr}) == Some({expr.value}_i64) {{\n"
                f"{inner}{indent}}}\n"
            )
        if isinstance(expr, ConstBool):
            b = "true" if expr.value else "false"
            inner = self._emit_seq(rest, indent + "    ")
            return (
                f"{indent}if ctx.const_bool({val_expr}) == Some({b}) {{\n"
                f"{inner}{indent}}}\n"
            )
        if isinstance(expr, Op):
            self.matched_exprs[self._strip_types(expr)] = val_expr
            pat_tmpl, arity = RUST_OP_MATCH[expr.name]
            arg_vars = [self.fresh("v") for _ in range(arity)]
            pat = pat_tmpl.format(*arg_vars)
            inner = self._emit_seq(list(zip(expr.args, arg_vars)) + rest, indent + "    ")
            return (
                f"{indent}if let Some({pat}) = ctx.def({val_expr}).cloned() {{\n"
                f"{inner}{indent}}}\n"
            )
        raise ValueError(f"Unsupported pattern expr: {expr!r}")


def emit_rust(rules: Sequence[Rule], rules_sha256: str, z3_version: str) -> str:
    # Group rules by top-level operator for O(1) match dispatch
    groups: Dict[str, List[Rule]] = {}
    for r in rules:
        assert isinstance(r.lhs, Op), f"Top-level LHS must be an Op: {r.name}"
        groups.setdefault(r.lhs.name, []).append(r)

    lines: List[str] = []
    lines.append(
        f"""//! AUTO-GENERATED BY `tools/fv/verify_and_gen.py` — DO NOT EDIT BY HAND.
//!
//! Source specification : `tools/fv/rules.tsnopt`
//! Specification SHA-256: `{rules_sha256}`
//! Verified rules       : {len(rules)} / {len(rules)} PROVEN UNSAT
//! SMT prover           : Z3 {z3_version} (exact IEEE-754 Float64 + 64-bit/32-bit BitVec)
//!
//! Host-language-agnostic design note:
//! `tools/fv/rules.tsnopt` contains zero Rust syntax. The exact same Z3-verified
//! rule specification can emit a TypeScript matcher after self-hosting by adding
//! a TypeScript emitter backend to `tools/fv/verify_and_gen.py`.
//!
//! Re-verify & regenerate:
//!   `.venv-fv/bin/python tools/fv/verify_and_gen.py --gen --test-unsound`
//! CI byte-identity & proof check:
//!   `.venv-fv/bin/python tools/fv/verify_and_gen.py --check --test-unsound`

use super::hir::BinOp;
use super::lir::{{LOp, LTy, LVal}};
use super::lir_opt::OOp;

#[allow(dead_code)]
pub const RULES_SHA256: &str = "{rules_sha256}";
#[allow(dead_code)]
pub const Z3_VERSION: &str = "{z3_version}";
#[allow(dead_code)]
pub const RULE_COUNT: usize = {len(rules)};
#[allow(dead_code)]
pub const RULE_NAMES: &[&str] = &[
"""
    )
    for r in rules:
        lines.append(f'    "{r.name}",\n')
    lines.append(
        """];

/// Context implemented by the LIR optimizer (and unit tests) to inspect
/// operand definitions, exact constants, and sound range/value facts, and
/// to emit replacement LIR instructions when a verified rule fires.
#[allow(dead_code)]
pub trait RewriteCtx {
    fn def(&self, v: LVal) -> Option<&LOp>;
    fn const_f64_bits(&self, v: LVal) -> Option<u64>;
    fn const_i32(&self, v: LVal) -> Option<i32>;
    fn const_i64(&self, _v: LVal) -> Option<i64> {
        None
    }
    fn const_bool(&self, _v: LVal) -> Option<bool> {
        None
    }

    // Sound semantic predicates (each matched against Z3 formal definitions):
    fn no_neg_zero(&self, v: LVal) -> bool;
    fn not_nan(&self, v: LVal) -> bool;
    fn finite(&self, v: LVal) -> bool;
    fn non_neg(&self, v: LVal) -> bool;
    fn is_i32(&self, v: LVal) -> bool;
    fn is_int_in_range(&self, v: LVal, lo: i64, hi: i64) -> bool;
    fn fits_i64_add(&self, a: LVal, b: LVal) -> bool;
    fn fits_i64_sub(&self, a: LVal, b: LVal) -> bool;
    fn fits_i64_mul(&self, a: LVal, b: LVal) -> bool;

    // Replacement instruction builders (bypass rewriter to guarantee O(1) termination):
    fn emit(&mut self, ty: LTy, op: LOp) -> LVal;
    fn emit_const_i32(&mut self, val: i32) -> LVal;
    fn emit_const_i64(&mut self, val: i64) -> LVal {
        let f = self.emit(LTy::F64, LOp::ConstF64(val as f64));
        self.emit(LTy::I64, LOp::Opt(OOp::Conv(LTy::F64, LTy::I64, f)))
    }
}

/// Attempt to rewrite a candidate LIR operation using the Z3-verified ruleset.
/// Returns `Some(replacement_lval)` if a rule matched and all its preconditions held.
#[allow(clippy::collapsible_if)]
pub fn try_rewrite<C: RewriteCtx>(ctx: &mut C, op: &LOp) -> Option<LVal> {
    match op {
"""
    )

    for op_name, group in groups.items():
        pat_tmpl, arity = RUST_OP_MATCH[op_name]
        arg_names = [f"a{i}" for i in range(arity)]
        pat = pat_tmpl.format(*arg_names)
        lines.append(f"        &{pat} => {{\n")
        for r in group:
            lines.append(f"            // rule {r.name}\n")
            emitter = RustRuleEmitter(r)
            lines.append(emitter.emit_body(arg_names, "            "))
        lines.append("            None\n")
        lines.append("        }\n")

    lines.append(
        """        _ => None,
    }
}
"""
    )
    return "".join(lines)


# ---------------------------------------------------------------------------
# CLI Driver
# ---------------------------------------------------------------------------


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Verify tsn LIR rewrite DSL with Z3 and generate Rust.")
    ap.add_argument("--rules", type=pathlib.Path, default=DEFAULT_RULES, help="Path to rules.tsnopt")
    ap.add_argument("--out", type=pathlib.Path, default=DEFAULT_OUT_RS, help="Output Rust file")
    ap.add_argument("--gen", action="store_true", help="Write generated Rust file after proofs pass")
    ap.add_argument("--check", action="store_true", help="Verify proofs AND check output matches byte-for-byte")
    ap.add_argument("--test-unsound", action="store_true", help="Run built-in negative counterexample suite")
    args = ap.parse_args(argv)

    raw_bytes = args.rules.read_bytes()
    rules_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    rules = parse_rules_text(raw_bytes.decode("utf-8"))
    z3_ver = z3.get_version_string()

    print(f"tsn FV Rewrite Verifier | Z3 {z3_ver} | {len(rules)} rules | sha256={rules_sha256[:16]}...")
    lemma_ok, lemma_ms = prove_f64_safe_int_bridge_lemma()
    print(
        f"  [{'PROVEN ' if lemma_ok else 'FAILED '}] lemma_f64_safe_int_exact       ({lemma_ms:6.1f} ms)"
    )
    if not lemma_ok:
        print("FATAL: IEEE-754 Float64 safe-integer bridge lemma failed!", file=sys.stderr)
        return 1

    total_ms = lemma_ms
    failed = 0
    for r in rules:
        res = verify_rule(r)
        total_ms += res.ms
        if res.proven:
            print(f"  [PROVEN ] {res.rule_name:<30s} ({res.ms:6.1f} ms)")
        elif res.unknown_reason is not None:
            failed += 1
            print(f"  [UNKNOWN] {res.rule_name:<30s} ({res.ms:6.1f} ms) {res.unknown_reason}")
        else:
            failed += 1
            print(f"  [REFUTED] {res.rule_name:<30s} ({res.ms:6.1f} ms)")
            print(f"            counterexample: {res.counterexample}")

    print(f"\nPositive rules: {len(rules) - failed}/{len(rules)} PROVEN in {total_ms:.1f} ms")
    if failed > 0:
        print("FAIL: one or more rules could not be proven sound.", file=sys.stderr)
        return 1

    if args.test_unsound:
        if not run_unsound_suite():
            print("FAIL: negative counterexample suite did not refute all unsound rules!", file=sys.stderr)
            return 1
        print("Negative suite: ALL unsound rules REFUTED with concrete counterexamples.")

    generated = emit_rust(rules, rules_sha256, z3_ver)

    if args.gen:
        args.out.write_text(generated, encoding="utf-8")
        print(f"\nGenerated {args.out} ({len(generated)} bytes, sha256={rules_sha256[:16]}...).")

    if args.check:
        if not args.out.exists():
            print(f"FAIL: {args.out} does not exist (run with --gen).", file=sys.stderr)
            return 1
        existing = args.out.read_text(encoding="utf-8")
        if existing != generated:
            print(f"FAIL: {args.out} is out of date with {args.rules} (run with --gen).", file=sys.stderr)
            return 1
        print(f"\nCheck OK: {args.out} matches verified codegen byte-for-byte.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
