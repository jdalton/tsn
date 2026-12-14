"""Mutation checks against the actual getter helpers."""
import io
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch

import verify_getter_field as fv


class GetterTests(unittest.TestCase):
    def setUp(self):
        self.src = fv.HEADER.read_text()

    def test_header(self):
        fv.verify(self.src)

    def test_mutations(self):
        for old, new, error in [
            ("uint32_t acc, data;", "uint32_t data, acc;", "structure"),
            ("->code == code, 1);", "->code != code, 1);", "structure"),
            ("(uint32_t)i, (uint32_t)j, false", "(uint32_t)j, (uint32_t)i, false", "accessor slot"),
            ("s[c->data]", "s[c->acc]", "inline data slot"),
            ("!h->proto || h->nkeys > h->cap", "h->nkeys > h->cap", "prototype at fill"),
            ("i < 0 || j < 0 || !", "j < 0 || !", "holder attribute index"),
            (" || h->nkeys > h->cap) return false;", ") return false;", "inline data slot"),
            ("(q->oflags & TSN2_HC_DICT) || tsn2_hc_find(h, k)", "tsn2_hc_find(h, k)", "accessor slot"),
            ("h->proto->hc != c->holder", "false", "accessor slot"),
            ("tsn2p_isfnc(get, code)", "true", "live getter"),
            ("tsn2_isnum(value), 1", "true, 1", "live getter"),
        ]:
            with self.subTest(old=old), redirect_stdout(io.StringIO()):
                self.assertEqual(self.src.count(old), 1)
                with self.assertRaisesRegex(ValueError, error):
                    fv.verify(self.src.replace(old, new))

    def test_timeout(self):
        with patch.object(fv.z, "Solver") as solver:
            solver.return_value.check.return_value = fv.z.unknown
            solver.return_value.reason_unknown.return_value = "timeout"
            with self.assertRaisesRegex(ValueError, "unknown .*timeout"):
                fv.verify(self.src)


if __name__ == "__main__":
    unittest.main()
