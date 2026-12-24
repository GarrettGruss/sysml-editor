"""Tests of to_model.py and of the rule which capability lives in the model (h_spec.survey); no `sysml` needed. Run: python3 -m unittest architecture/tools/requirements/test_to_model.py"""
import os, shutil, sys, tempfile, unittest
from unittest import mock
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h_spec, to_model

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
        self.assertIn('                objective {\n                    verify One;\n                }\n            }', out)
        self.assertIn('@Issue { text = "tests are out"; }', out)
        self.assertIn('satisfy XCapability::One by P::Q;', out)
        self.assertNotIn('Arch::*', out)

    def test_proposed_stops(self):
        with self.assertRaises(SystemExit):
            to_model.convert(GEN.replace('value = "out of scope"; reason = "tests are out";', 'value = "proposed"; change = "c";'))

    def test_scenario_with_the_name_of_its_requirement(self):
        self.assertIn('verify XCapability::One;', to_model.convert(GEN.replace('> Case {', '> One {')))

    def test_evidence_and_retired_numbers_stay(self):
        ev = [['X-01', 'P::Q', 'a.rs', 'run', '3', 'the note'], ['X-01', 'P::Q', 'b.rs', 'go', '4', '']]
        out = to_model.convert(GEN, ev, [('X-02', 'Two')])
        self.assertIn('    // evidence when moved: a.rs `run` (the note); b.rs `go`\n    satisfy XCapability::One by P::Q;', out)
        self.assertIn('comment retired /* X-02 Two: retired before the move, not used again */', out)

    def test_evidence_without_its_link_stops(self):
        with self.assertRaises(SystemExit):
            to_model.convert(GEN, [['X-01', 'P::Gone', 'a.rs', 'run', '3', '']])


class Folder(unittest.TestCase):
    """A repository with one capability `x`, which is generated."""
    def setUp(self):
        self.w = tempfile.mkdtemp(prefix='to-model-'); self.addCleanup(shutil.rmtree, self.w)
        self.tools = self.w + '/architecture/tools/requirements'
        self.req = self.w + '/architecture/logical/requirements/x.sysml'
        for f, text in {self.req: GEN, self.w + '/openspec/specs/x/spec.md': 'spec', self.w + '/architecture/.sysml/ids.json': '{"elements": {}}',
                        self.tools + '/map/x.txt': 'map', self.tools + '/ids.tsv': '# head\nX-01\tx\tOne\t\nY-01\ty\tOther\t\n',
                        self.tools + '/evidence.tsv': 'requirement\tleaf\nX-01\tP::Q\ta.rs\trun\t1\t\nY-01\tP::Q\n'}.items(): self.put(f, text)
        for m, k, v in ((h_spec, 'W', self.w), (h_spec, 'REQ', os.path.dirname(self.req)), (h_spec, 'PREFIX', {'x': 'X'}), (to_model, 'W', self.w),
                        (to_model, 'PREFIX', {'x': 'X'}), (to_model, 'A', self.w + '/architecture'), (to_model, 'REQ', os.path.dirname(self.req)), (to_model, 'HERE', self.tools)):
            p = mock.patch.object(m, k, v); p.start(); self.addCleanup(p.stop)

    def put(self, f, text):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, 'w') as o: o.write(text)

    def state(self):
        return {os.path.join(r, f): open(os.path.join(r, f)).read() for r, _, fs in os.walk(self.w) for f in fs}


class Survey(Folder):
    def moved(self):
        self.put(self.req, to_model.convert(GEN)); shutil.rmtree(self.w + '/openspec/specs/x')

    def problem(self, *words):
        mine, bad = h_spec.survey()
        self.assertEqual(len(bad), 1, bad)
        for x in words: self.assertIn(x, bad[0])
        with self.assertRaises(SystemExit): h_spec.model_caps()

    def test_generated_and_moved(self):
        self.assertEqual(h_spec.survey(), (set(), []))
        self.moved()
        self.assertEqual(h_spec.survey(), ({'x'}, []))

    def test_word_in_a_text_is_no_annotation(self):
        self.moved(); self.put(self.req, open(self.req).read().replace('/* a */', '/* the @SpecRef { } goes */'))
        self.assertEqual(h_spec.survey(), ({'x'}, []))

    def test_one_specref_left(self):
        self.moved(); self.put(self.req, open(self.req).read().replace('doc /* a */', 'doc /* a */ @SpecRef { spec = "s"; title = "One"; }'))
        self.problem('line 9 has a @SpecRef', 'Delete it')

    def test_generated_file_without_its_spec(self):
        shutil.rmtree(self.w + '/openspec/specs/x'); self.problem('has no spec of x')

    def test_empty_and_absent_file(self):
        self.moved(); self.put(self.req, 'package ReqX { }\n'); self.problem('has no requirement')
        os.remove(self.req); self.problem('does not exist')

    def test_spec_is_back(self):
        self.moved(); self.put(self.w + '/openspec/specs/x/spec.md', 'spec'); self.problem('openspec/specs/x/spec.md exists', 'lives in the model')

    def test_open_change_adds_a_requirement(self):
        self.moved(); self.put(self.w + '/openspec/changes/c/specs/x/spec.md', 'spec'); self.problem('openspec/changes/c/specs/x/spec.md exists', 'status open')

    def test_new_capability_by_hand(self):
        self.put(os.path.dirname(self.req) + '/new.sysml', "package ReqNew {\n    requirement <'NEW'> NewCapability {\n    }\n}\n")
        self.assertEqual(h_spec.survey(), ({'new'}, []))


class Move(Folder):
    def move(self): return to_model.move('x', GEN, to_model.convert(GEN), [])

    def test_moved(self):
        with mock.patch.object(to_model, 'prove', return_value=[]): self.assertEqual(self.move(), [])
        self.assertEqual(sorted(os.path.basename(f) for f in self.state()), ['evidence.tsv', 'ids.json', 'ids.tsv', 'x.sysml'])
        self.assertEqual(open(self.tools + '/ids.tsv').read(), '# head\nY-01\ty\tOther\t\n')
        self.assertEqual(open(self.tools + '/evidence.tsv').read(), 'requirement\tleaf\nY-01\tP::Q\n')

    def test_nothing_changes_on_a_problem_or_an_interruption(self):
        before = self.state()
        def broken(*_):
            self.put(self.w + '/architecture/.sysml/ids.json', 'other'); return ['a problem']      # `sysml check` writes the IDs
        with mock.patch.object(to_model, 'prove', broken): self.assertEqual(self.move(), ['a problem'])
        self.assertEqual(self.state(), before)
        with mock.patch.object(to_model, 'prove', side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt): self.move()
        self.assertEqual(self.state(), before)
        def half(d): os.remove(d + '/spec.md'); raise OSError('disk')
        with mock.patch.object(to_model, 'prove', return_value=[]), mock.patch.object(to_model.shutil, 'rmtree', half), self.assertRaises(OSError): self.move()
        self.assertEqual(self.state(), before)


if __name__ == '__main__': unittest.main()
