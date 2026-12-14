"""Deterministic CLI checks for inconclusive solver results."""
import io
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import Mock, patch

import verify_and_gen as fv


class UnknownTests(unittest.TestCase):
    def check_cli(self, stage, rule, reason):
        # The lemma runs first, followed by one positive and one negative rule.
        solver = Mock()
        solver.check.side_effect = [fv.z3.unsat] * stage + [fv.z3.unknown]
        solver.reason_unknown.return_value = reason
        log = io.StringIO()
        with tempfile.TemporaryDirectory() as tmp:
            src, dst = Path(tmp, "rules.tsnopt"), Path(tmp, "out.rs")
            src.write_text(rule)
            with patch.object(fv.z3, "Solver", return_value=solver), \
                 patch.object(fv, "UNSOUND_SUITE_DSL", rule), \
                 redirect_stdout(log), redirect_stderr(log):
                rc = fv.main(["--rules", str(src), "--gen", "--out", str(dst), "--test-unsound"])
            self.assertEqual(rc, 1)
            self.assertFalse(dst.exists())
        solver.model.assert_not_called()
        text = log.getvalue()
        self.assertIn("[UNKNOWN]", text)
        self.assertIn(reason, text)
        self.assertNotIn("[REFUTED]", text)
        self.assertNotIn("counterexample:", text)

    def test_bridge(self):
        self.check_cli(0, "rule test: from: FNeg(x: f64) to: x", "timeout")

    def test_rules(self):
        for path, rule in [
            ("direct", "rule test: from: FAdd(x: f64, +0.0) to: x"),
            ("reduction", "rule test: from: FAdd(I64ToF(x: i64), I64ToF(y: i64)) to: I64ToF(IAdd(x, y))"),
        ]:
            for stage, reason in [(1, "incomplete"), (2, "timeout")]:
                with self.subTest(path=path, stage=stage):
                    self.check_cli(stage, rule, reason)


if __name__ == "__main__":
    unittest.main()
