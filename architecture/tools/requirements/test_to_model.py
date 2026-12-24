"""Tests of to_model.py's conversion (pure text, no `sysml`). Run: python3 -m unittest architecture/tools/requirements/test_to_model.py"""
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import to_model

GEN = """package ReqX {
    private import Arch::*;
    requirement <'X'> XCapability {
        doc /* c */
        @SpecRef { spec = "s"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'X-01'> One {
            doc /* a */
            @SpecRef { spec = "s"; title = "One"; }
            @Status { value = "out of scope"; reason = "tests are out"; }
            requirement <'X-01.1'> Case {
                doc /* WHEN x THEN y */
                @SpecRef { spec = "s"; title = "One: Case"; }
            }
        }
    }
    satisfy XCapability::One by P::Q;
    // derived from 1 of 1 requirements (leaves of S satisfy them); not a judgement of its own
    satisfy XCapability by P::S;
}
"""

class T(unittest.TestCase):
    def test_convert(self):
        out = to_model.convert(GEN)
        self.assertNotIn('@SpecRef', out); self.assertNotIn('@Status', out); self.assertNotIn('derived', out)
        self.assertIn("verification <'X-01.1'> Case {", out)
        self.assertIn('objective { verify One; }', out)
        self.assertIn('@Issue { text = "tests are out"; }', out)
        self.assertIn('satisfy XCapability::One by P::Q;', out)
        self.assertNotIn('Arch::*', out)

    def test_proposed_stops(self):
        with self.assertRaises(SystemExit):
            to_model.convert(GEN.replace('value = "out of scope"; reason = "tests are out";', 'value = "proposed"; change = "c";'))

if __name__ == '__main__': unittest.main()
