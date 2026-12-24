#!/usr/bin/env python3
"""Tests of plan.py (#1042): one small model for each error, one model without errors, and `git status` stays empty.
Run: python3 -m unittest architecture/tools/test_plan.py   (needs `sysml` of architecture/planning/SYSML_VERSION in
SYSML_BIN or on the PATH; the tests are skipped with a message when it is not there)."""
import os, re, shutil, subprocess, sys, tempfile, time, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan

ARCH = os.path.dirname(HERE)
try:
    plan.find_sysml(ARCH)
    SKIP = None
except plan.Fail as x:
    if os.environ.get('SYSML_BIN'): raise      # it was named, as in CI: tests that are skipped would look like a success
    SKIP = str(x)

IMPORTS = 'private import Arch::*; private import Planning::*; private import ModelingMetadata::*; private import VerificationCases::*; private import Physical::*;'

MODEL = '''package ReqCli {
    %s
    requirement <'CLI'> CliCapability {
        doc /* The cli. A brace } and a quote " in a comment do not matter. */
        requirement <'CLI-01'> Built {
            doc /* The CLI SHALL say "hello" – with a dash. */
            @StatusInfo { status = StatusKind::done; }
            @Rationale { text = "A \\"quoted\\" reason (D260)."; }
            verification <'CLI-01.1'> HelloWorks {
                doc /* WHEN it runs THEN it says hello */
                @VerificationMethod { kind = VerificationMethodKind::test; }
                @CodeRef { path = "crates/x/tests/hello.rs"; symbol = "says_hello"; 'language' = "rust"; }
                objective { verify Built; }
            }
            verification <'CLI-01.2'> Reads {
                doc /* WHEN a person reads it THEN it is clear */
                @VerificationMethod { kind = VerificationMethodKind::inspect; }
                objective { verify Built; }
            }
        }
        requirement <'CLI-02'> Planned {
            doc /* The CLI SHALL say goodbye. */
            @StatusInfo { status = StatusKind::open; } @Issue { text = "#1050"; }
            @Rationale { text = "Users leave (D260)."; }
            verification <'CLI-02.1'> Goodbye {
                doc /* WHEN it ends THEN it says goodbye */
                objective { verify Planned; }
            }
        }
        requirement <'CLI-03'> 'In Force' {
            doc /* Nothing planned here. */
        }
    }
    satisfy CliCapability::Built by Parts::Hello;
    item cliSchema : Artifact {
        doc /* The answer. */
        attribute :>> path = "cli/answer.schema.json";
        attribute :>> role = ArtifactRole::contract;
        attribute :>> format = "json-schema";
    }
    item cliMockup : Artifact {
        doc /* The page. */
        @StatusInfo { status = StatusKind::done; }
        attribute :>> path = "cli/page.html";
        attribute :>> role = ArtifactRole::design;
        attribute :>> format = "html";
    }
}
package Parts { part Hello; }
package Arch { private import ScalarValues::*; metadata def SpecRef { attribute spec : String; attribute title : String; } metadata def Status { attribute value : String; } }
''' % IMPORTS

SCHEMA = '{"type": "object", "properties": {"ok": {"type": "boolean"}}, "required": ["ok"]}'
ADR = '# Test (#1042)\nStatus: accepted 2026-12-23\n\n## Decisions\n### D260: x\nWhy.\n```markdown\n### D260: an example in a fence\n```\n'

def rd(p):
    with open(os.path.join(ARCH, p)) as f: return f.read()


BASE = {
    'architecture/sysml.toml': '[project]\nname = "t"\nversion = "0.1.0"\n\n[physical]\nsource = ".."\nlanguages = ["rust"]\nroots = ["crates"]\n',
    'architecture/planning/SYSML_VERSION': rd('planning/SYSML_VERSION'),
    'architecture/planning/library.sysml': rd('planning/library.sysml'),
    'architecture/physical/Physical.sysml': rd('physical/Physical.sysml'),
    'architecture/requirements/cli.sysml': MODEL,
    'architecture/requirements/cli/answer.schema.json': SCHEMA,
    'architecture/requirements/cli/page.html': '<p>page</p>',
    'crates/x/tests/hello.rs': '// says_bye\n#[test]\nfn says_hello() { let s = "fn says_ciao()"; }\nfn helper() {}\n',
    'docs/adr/1042-test.md': ADR,
}
REQ = 'architecture/requirements/cli.sysml'


GEN = """package ReqGen { private import Arch::*; private import ModelingMetadata::*;
    requirement <'GEN'> Gen { doc /* g */ @SpecRef { spec = "s"; title = "Purpose"; }
        requirement <'GEN-01'> One { doc /* a */ @SpecRef { spec = "s"; title = "One"; } @Status { value = "proposed"; }
            requirement <'GEN-01.1'> Case { doc /* WHEN x THEN it is */ @SpecRef { spec = "s"; title = "One: Case"; } }
        }
        /*end*/
    }
}
"""
CONVERTED = """package ReqGen {
    requirement <'GEN'> Gen { doc /* g */
        requirement <'GEN-01'> One { doc /* a */
            verification <'GEN-01.1'> Case { doc /* WHEN x THEN it is */ objective { verify One; } }
        }
    }
}
"""


def sh(repo, *args):
    env = dict(os.environ, GIT_AUTHOR_NAME='t', GIT_AUTHOR_EMAIL='t@t', GIT_COMMITTER_NAME='t', GIT_COMMITTER_EMAIL='t@t')
    return subprocess.run(['git', '-C', repo] + list(args), capture_output=True, text=True, env=env, check=True).stdout


@unittest.skipIf(SKIP, SKIP)
class PlanTest(unittest.TestCase):
    maxDiff = None

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = os.path.realpath(self.tmp.name)
        sh(self.repo, 'init', '-q')
        self.write(BASE)
        self.commit('base')

    def tearDown(self):
        self.tmp.cleanup()

    def write(self, files):
        for p, t in files.items():
            full = os.path.join(self.repo, p)
            os.makedirs(os.path.dirname(full), exist_ok=True)
            with open(full, 'w', encoding='utf-8') as f: f.write(t)

    def commit(self, msg):
        sh(self.repo, 'add', '-A'); sh(self.repo, 'commit', '-q', '-m', msg)

    def edit(self, path, old, new):
        full = os.path.join(self.repo, path)
        with open(full, encoding='utf-8') as f: t = f.read()
        self.assertIn(old, t)
        with open(full, 'w', encoding='utf-8') as f: f.write(t.replace(old, new, 1))

    def check(self, *args):
        r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'check'] + list(args),
                           capture_output=True, text=True)
        self.assertEqual(r.stderr, '')
        self.assertIn('plan.py check: ', r.stdout.splitlines()[-1])      # the verdict is in the log
        return r.returncode, ''.join(l for l in r.stdout.splitlines(True) if not l.startswith('plan.py check: '))

    def expect(self, *words, since=None):
        code, out = self.check(*(['--since', since] if since else []))
        self.assertEqual(code, 1, out)
        for w in words: self.assertIn(w, out)
        return out

    # the model without errors
    def test_clean(self):
        code, out = self.check()
        self.assertEqual((code, out), (0, ''))
        code, out = self.check('--since', 'HEAD')
        self.assertEqual((code, out), (0, ''))

    # Open requirements name their issue
    def test_open_without_issue(self):
        self.edit(REQ, '@Issue { text = "#1050"; }', '')
        out = self.expect('CLI-02 Planned', 'no @Issue', 'cli.sysml:')
        self.assertEqual(out.count('\n'), 1)   # the scenario has the status of its owner: one error, not two

    def test_issue_of_the_owner(self):
        self.edit(REQ, '@Issue { text = "#1050"; }', '')
        self.edit(REQ, "requirement <'CLI'> CliCapability {", "requirement <'CLI'> CliCapability {\n        @Issue { text = \"#7\"; }")
        self.assertEqual(self.check()[0], 0)

    def test_issue_is_not_a_number(self):
        self.edit(REQ, '"#1050"', '"soon"')
        self.expect('not an issue number')

    # Errors in decision records
    def test_adr_without_status(self):
        self.edit('docs/adr/1042-test.md', 'Status: accepted 2026-12-23\n', '')
        self.expect('docs/adr/1042-test.md', 'no `Status:`')

    def test_adr_without_issue_in_name(self):
        self.write({'docs/adr/notes.md': '# n\nStatus: proposed\n'})
        self.expect('docs/adr/notes.md', 'no issue number')

    def test_decision_used_twice(self):
        self.write({'docs/adr/1043-other.md': '# o (#1043)\nStatus: proposed\n### D260: again\n'})
        out = self.expect('D260 is used twice')
        self.assertIn('docs/adr/1042-test.md', out); self.assertIn('docs/adr/1043-other.md', out)

    def test_rationale_names_missing_decision(self):
        self.edit(REQ, 'Users leave (D260)', 'Users leave (D999)')
        self.expect('CLI-02 Planned', 'D999')

    # Evidence for done
    def test_done_without_satisfy(self):
        self.edit(REQ, 'satisfy CliCapability::Built by Parts::Hello;', '')
        self.expect('CLI-01 Built', 'no element satisfies it')

    def test_done_without_scenario(self):
        self.edit(REQ, 'satisfy CliCapability::Built by Parts::Hello;', 'satisfy CliCapability::Built by Parts::Hello;\n    satisfy CliCapability::InForce2 by Parts::Hello;')
        self.edit(REQ, "requirement <'CLI-03'> 'In Force' {", "requirement <'CLI-04'> InForce2 {\n            doc /* x */\n            @StatusInfo { status = StatusKind::done; }\n        }\n        requirement <'CLI-03'> 'In Force' {")
        self.expect('CLI-04 InForce2', 'no scenario')

    def test_done_scenario_without_method(self):
        self.edit(REQ, '@VerificationMethod { kind = VerificationMethodKind::inspect; }', '')
        self.expect('CLI-01 Built / CLI-01.2 Reads', 'no verification method')

    def test_test_file_missing(self):
        self.edit(REQ, 'crates/x/tests/hello.rs', 'crates/x/tests/gone.rs')
        self.expect('CLI-01.1 HelloWorks', 'crates/x/tests/gone.rs does not exist')

    def test_test_not_in_file(self):
        self.edit(REQ, 'says_hello', 'says_bye')
        self.expect('CLI-01.1 HelloWorks', 'the test `says_bye` is not in crates/x/tests/hello.rs')

    def test_status_left_out_since_base(self):
        self.edit(REQ, "requirement <'CLI-03'> 'In Force' {\n            doc /* Nothing planned here. */", "requirement <'CLI-03'> 'In Force' {\n            doc /* Now it says more. */")
        self.assertEqual(self.check()[0], 0)    # without a base revision nothing is compared
        self.expect("CLI-03 In Force", 'has a new text since HEAD', since='HEAD')

    def test_new_requirement_without_status(self):
        self.edit(REQ, "requirement <'CLI-03'> 'In Force' {", "requirement <'CLI-09'> Fresh {\n            doc /* New. */\n        }\n        requirement <'CLI-03'> 'In Force' {")
        self.expect('CLI-09 Fresh', 'is new since HEAD', since='HEAD')

    def test_unreachable_base(self):
        r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'check', '--since', 'nonesuch'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 2); self.assertIn('not a commit', r.stderr)

    # Errors in the words of planning
    def test_misspelled_status(self):
        self.edit(REQ, 'StatusKind::open', 'StatusKind::opn')
        self.expect('cli.sysml:', '`StatusKind::opn` is not a status word')

    def test_misspelled_attribute_and_method(self):
        self.edit(REQ, '@Issue { text = "#1050"; }', '@Issue { txt = "#1050"; }')
        self.edit(REQ, 'VerificationMethodKind::inspect', 'VerificationMethodKind::inspekt')
        self.expect('`txt` is not an attribute of @Issue', 'inspekt')

    def test_unknown_annotation(self):
        self.edit(REQ, '@Issue { text = "#1050"; }', '@Isue { text = "#1050"; }')
        self.expect('Unresolved metadata tag')

    # Errors in artifacts
    def test_missing_artifact_file(self):
        os.rename(os.path.join(self.repo, 'architecture/requirements/cli/page.html'), os.path.join(self.repo, 'architecture/requirements/cli/page2.html'))
        out = self.expect('page.html does not exist', 'named by no Artifact')   # both sides of a rename
        self.assertIn('page2.html', out)

    def test_path_outside_repository(self):
        self.edit(REQ, '"cli/page.html"', '"../../../../outside.html"')
        self.expect('lies outside the repository')

    def test_two_artifacts_one_file(self):
        self.edit(REQ, '"cli/page.html"', '"cli/answer.schema.json"')
        self.expect('has another Artifact')

    def test_contract_not_json(self):
        self.write({'architecture/requirements/cli/answer.schema.json': '{"type": '})
        self.expect('is not valid JSON')

    def test_contract_not_a_schema(self):
        self.write({'architecture/requirements/cli/answer.schema.json': '{"type": "objekt"}'})
        self.expect('not a valid JSON Schema', '/type')

    def test_approved_design_changed(self):
        self.write({'architecture/requirements/cli/page.html': '<p>other</p>'})
        self.assertEqual(self.check()[0], 0)
        self.expect('approved design cli/page.html changed since HEAD', since='HEAD')

    def approval_history(self, last_page):
        """base; then a commit with the design changed and the Artifact `tbc`; then one with `done` and `last_page`."""
        base = sh(self.repo, 'rev-parse', 'HEAD').strip()
        self.write({'architecture/requirements/cli/page.html': '<p>other</p>'})
        self.edit(REQ, "@StatusInfo { status = StatusKind::done; }\n        attribute :>> path = \"cli/page.html\"", "@StatusInfo { status = StatusKind::tbc; }\n        attribute :>> path = \"cli/page.html\"")
        self.commit('design changed, tbc')
        self.write({'architecture/requirements/cli/page.html': last_page})
        self.edit(REQ, 'StatusKind::tbc', 'StatusKind::done')
        self.commit('approved')
        return base

    def test_approved_design_changed_through_tbc(self):
        base = self.approval_history('<p>other</p>')
        self.assertEqual(self.check('--since', base)[0], 0)

    def test_approved_design_changed_after_tbc(self):
        base = self.approval_history('<p>again</p>')      # changed once more after the approval was asked for
        self.expect('approved design cli/page.html changed since', 'Commit the status `tbc`', since=base)

    def test_approved_design_changed_in_a_shallow_clone(self):
        base = self.approval_history('<p>other</p>')
        clone = os.path.join(self.repo, 'clone')
        sh(self.repo, 'clone', '-q', '--depth=1', 'file://' + self.repo, clone)
        sh(clone, 'fetch', '-q', '--depth=1', 'origin', base)       # the base is there, the commit with `tbc` is not
        def run_check():
            return subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(clone, 'architecture'), 'check', '--since', base], capture_output=True, text=True)
        r = run_check()
        self.assertEqual(r.returncode, 1, r.stdout + r.stderr)
        self.assertIn('This clone is shallow', r.stdout)
        sh(clone, 'fetch', '-q', '--unshallow')
        r = run_check()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_wrong_role(self):
        self.edit(REQ, 'ArtifactRole::design', 'ArtifactRole::sketch')
        self.expect('is not an ArtifactRole')

    # list
    def test_list(self):
        self.write({'docs/adr/1043-other.md': '# o (#1043)\nStatus: proposed\n'})
        r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'list'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn('#1050', r.stdout); self.assertIn('CLI-02 Planned (requirement, 1 scenario(s))', r.stdout)
        self.assertNotIn('CLI-01', r.stdout)
        self.assertIn('docs/adr/1043-other.md: proposed', r.stdout)
        r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'list', '--format', 'md'], capture_output=True, text=True)
        self.assertIn('### #1050', r.stdout); self.assertIn('- CLI-02 Planned', r.stdout)

    # generated requirements are not subject to the rules (D272), and nothing escapes them by mistake
    def test_generated_requirements_are_skipped(self):
        self.write({'architecture/requirements/gen.sysml': GEN})
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))

    def test_hand_written_in_a_generated_file(self):
        self.write({'architecture/requirements/gen.sysml': GEN.replace('/*end*/', "requirement <'GEN-02'> Two { doc /* b */ verification V { doc /* c */ } }")})
        out = self.expect('GEN-02 Two', 'this file is generated from OpenSpec', since='HEAD')
        self.assertEqual(out.count('\n'), 1, out)

    def test_status_info_on_a_generated_requirement(self):
        self.write({'architecture/requirements/gen.sysml': GEN.replace('@Status { value = "proposed"; }', '@StatusInfo { status = StatusKind::open; }')})
        self.expect('GEN-01 One', 'is generated from OpenSpec (@SpecRef) and has @StatusInfo')

    def test_spec_ref_left_behind(self):
        for where in ("requirement <'CLI'> CliCapability {", "requirement <'CLI-02'> Planned {"):
            with self.subTest(where):
                self.edit(REQ, where, where + ' @SpecRef { spec = "x"; title = "y"; }')
                out = self.expect('it still has @SpecRef')
                self.assertEqual(out.count('\n'), 1, out)
                self.edit(REQ, ' @SpecRef { spec = "x"; title = "y"; }', '')

    # a capability that is converted (group 3): requirements to requirements, scenarios to verification cases
    def test_converted_capability(self):
        self.write({'architecture/requirements/gen.sysml': GEN.replace('proposed', 'implemented')}); self.commit('generated')
        self.write({'architecture/requirements/gen.sysml': CONVERTED})
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))
        self.edit('architecture/requirements/gen.sysml', 'THEN it is', 'THEN it was')
        out = self.expect('GEN-01.1 Case', 'has a new text', since='HEAD')
        self.assertEqual(out.count('\n'), 1, out)

    def test_converted_proposed_requirement_needs_a_status(self):
        self.write({'architecture/requirements/gen.sysml': GEN}); self.commit('generated')
        self.write({'architecture/requirements/gen.sysml': CONVERTED})
        self.expect('GEN-01 One', 'had the status `proposed`', since='HEAD')

    # --since: what is a change of text and what is not
    def test_moved_file_and_new_number(self):
        shutil.move(os.path.join(self.repo, REQ), os.path.join(self.repo, 'architecture/requirements/moved.sysml'))
        shutil.move(os.path.join(self.repo, 'architecture/requirements/cli'), os.path.join(self.repo, 'architecture/requirements/moved'))
        for a in ('answer.schema.json', 'page.html'): self.edit('architecture/requirements/moved.sysml', '"cli/' + a, '"moved/' + a)
        self.edit('architecture/requirements/moved.sysml', 'CLI-03', 'CLI-33')
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))

    def test_base_that_went_on(self):
        sh(self.repo, 'branch', 'work')
        self.edit(REQ, 'Nothing planned here.', 'Another pull request.'); self.commit('other'); sh(self.repo, 'branch', 'deploy')
        sh(self.repo, 'checkout', '-q', 'work')
        self.edit(REQ, 'The CLI SHALL say goodbye.', 'The CLI SHALL say goodbye twice.'); self.commit('mine')
        self.assertEqual(self.check('--since', 'deploy'), (0, ''))
        sh(self.repo, 'merge', '-q', '-m', 'm', 'deploy')
        self.assertEqual(self.check('--since', 'deploy'), (0, ''))

    def test_typed_requirement_crlf_and_status_first(self):
        t = MODEL.replace("requirement <'CLI-03'> 'In Force' {", "requirement <'CLI-03'> 'In Force' : Own {\n            @Rationale { text = \"why\"; }").replace('package Parts {', 'requirement def Own;\npackage Parts {')
        self.write({REQ: t}); self.commit('typed')
        self.write({REQ: t.replace('\n', '\r\n').replace('CLI-02.1', 'CLI-02.2')})
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))

    def test_status_removed(self):
        self.edit(REQ, '@StatusInfo { status = StatusKind::open; } @Issue { text = "#1050"; }', '')
        out = self.expect('CLI-02 Planned', 'had the status `open`', since='HEAD')
        self.assertEqual(out.count('\n'), 1, out)

    def test_dropped_text_goes_back(self):
        self.edit(REQ, 'doc /* Nothing planned here. */', 'doc /* Planned. */ @StatusInfo { status = StatusKind::open; } @Issue { text = "#7"; }'); self.commit('proposal')
        self.edit(REQ, 'doc /* Planned. */ @StatusInfo { status = StatusKind::open; } @Issue { text = "#7"; }', 'doc /* Nothing planned here. */')
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))
        self.edit(REQ, 'Nothing planned here.', 'Never seen.')
        self.expect('CLI-03 In Force', 'has a new text', since='HEAD')

    # more ways to forget a step
    def test_issue_left_on_done(self):
        self.edit(REQ, 'doc /* The CLI SHALL say "hello" – with a dash. */', 'doc /* x */ @Issue { text = "#5"; }')
        self.expect('CLI-01 Built', '@Issue still names')

    def test_open_question_is_no_issue_number(self):
        self.edit(REQ, 'doc /* Nothing planned here. */', 'doc /* Nothing planned here. */ @Issue { text = "Process rule; no code."; }')
        self.assertEqual(self.check(), (0, ''))

    def test_done_scenario_without_objective(self):
        self.edit(REQ, 'objective { verify Built; }', '')
        self.expect('CLI-01 Built / CLI-01.1 HelloWorks', 'no objective')

    def test_planned_scenario_of_a_done_requirement(self):
        self.edit(REQ, "verification <'CLI-01.2'> Reads {", """verification <'CLI-01.3'> Later {
                doc /* WHEN later THEN more */ @StatusInfo { status = StatusKind::open; } @Issue { text = "#9"; }
                objective { verify Built; } }
            verification <'CLI-01.2'> Reads {""")
        self.assertEqual(self.check('--since', 'HEAD'), (0, ''))

    def test_done_of_the_owner_needs_evidence(self):
        self.edit(REQ, "requirement <'CLI-03'> 'In Force' {\n            doc /* Nothing planned here. */", "requirement <'CLI-03'> 'In Force' {\n            doc /* Nothing planned here. */ @StatusInfo { status = StatusKind::done; } requirement Inner { doc /* i */ }")
        self.expect('requirement', 'Inner: the status is `done` and no element satisfies it')

    def test_link_to_a_deleted_requirement(self):
        self.edit(REQ, 'by Parts::Hello;', 'by Parts::Hello;\n    satisfy CliCapability::Gone by Parts::Hello;')
        self.expect("Unresolved satisfy end 'CliCapability::Gone'")

    def test_annotation_forms(self):
        self.edit(REQ, '@StatusInfo { status = StatusKind::open; }', '@ModelingMetadata::StatusInfo { :>> status = ModelingMetadata::StatusKind::open; }')
        self.assertEqual(self.check(), (0, ''))
        self.edit(REQ, '@ModelingMetadata::StatusInfo { :>> status', 'metadata StatusInfo { status')
        self.edit(REQ, '@Issue { text = "#1050"; }', '')
        self.expect('CLI-02 Planned', 'no @Issue')

    def test_annotation_about_another_element(self):
        self.edit(REQ, 'satisfy CliCapability::Built', '@StatusInfo about CliCapability::Planned { status = StatusKind::done; }\n    satisfy CliCapability::Built')
        self.expect('is `about` another element')

    def test_emoji_and_strings(self):
        self.edit(REQ, 'The cli.', 'The cli \U0001F600\U0001F600 äöü.')
        self.edit(REQ, 'Users leave (D260).', 'a */ b // c { \\"ü\\" } (D260)')
        self.assertEqual(self.check(), (0, ''))
        self.edit(REQ, 'StatusKind::open', 'StatusKind::opn')
        self.expect('CLI-02 Planned', '`StatusKind::opn` is not a status word')

    def test_code_ref_outside_the_repository(self):
        for p in ('../outside.rs', '/etc/passwd'):
            self.edit(REQ, 'crates/x/tests/hello.rs', p)
            self.expect('lies outside the repository')
            self.edit(REQ, p, 'crates/x/tests/hello.rs')

    # decision records
    def test_decision_of_the_archive_used_again(self):
        self.write({'openspec/changes/archive/a/design.md': '~~~\n### D260: example\n~~~\n### D7: old\n', 'docs/adr/1043-o.md': '# o (#1043)\nStatus: replaced by D260\n**D260** is named here.\n### D7: again\n'})
        out = self.expect('D7 is used twice', 'archive/a/design.md:4')
        self.assertEqual(out.count('\n'), 1, out)

    # `sysml` that fails
    def test_failing_sysml(self):
        fake = os.path.join(self.repo, '.git', 'sysml')
        for body in ('echo oops >&2; exit 101', 'echo \'{"ok":false,"error":"broken","data":{},"diagnostics":[]}\'; exit 3'):
            with open(fake, 'w') as f: f.write('#!/bin/sh\n[ "$1" = --version ] && { echo "sysml %s"; exit 0; }\n%s\n' % (BASE['architecture/planning/SYSML_VERSION'].strip(), body))
            os.chmod(fake, 0o755)
            r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'check'], capture_output=True, text=True, env=dict(os.environ, SYSML_BIN=fake))
            self.assertEqual(r.returncode, 2, r.stdout + r.stderr)
            self.assertRegex(r.stderr, 'gave no JSON.*oops|failed.*broken')
            self.assertEqual(sh(self.repo, 'status', '--porcelain', '--ignored'), '')

    def test_interrupted(self):
        fake, tmp = os.path.join(self.repo, '.git', 'sysml'), tempfile.mkdtemp()
        try:
            with open(fake, 'w') as f: f.write('#!/bin/sh\n[ "$1" = --version ] && { echo "sysml %s"; exit 0; }\nexec sleep 3\n' % BASE['architecture/planning/SYSML_VERSION'].strip())
            os.chmod(fake, 0o755)
            p = subprocess.Popen([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture'), 'check'],
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, SYSML_BIN=fake, TMPDIR=tmp))
            for _ in range(100):
                if os.listdir(tmp): break
                time.sleep(0.05)
            p.terminate(); p.wait(20)
            self.assertEqual((os.listdir(tmp), sh(self.repo, 'status', '--porcelain', '--ignored')), ([], ''))
        finally:
            shutil.rmtree(tmp)

    # the script writes nothing (D269)
    def test_git_status_stays_empty(self):
        for args in (['check'], ['check', '--since', 'HEAD'], ['list'], ['list', '--format', 'md']):
            subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), '--project', os.path.join(self.repo, 'architecture')] + args, capture_output=True, text=True)
            self.assertEqual(sh(self.repo, 'status', '--porcelain', '--ignored'), '')

    def test_real_repository_is_untouched(self):
        root = plan.git_root(ARCH)
        before = sh(root, 'status', '--porcelain', '--', 'architecture', 'docs')
        subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), 'list'], capture_output=True, text=True)
        self.assertEqual(sh(root, 'status', '--porcelain', '--', 'architecture', 'docs'), before)


class Evidence(unittest.TestCase):
    def has(self, name, text, symbol):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, name)
            with open(p, 'w', encoding='utf-8') as f: f.write(text)
            return plan.has_test(p, symbol)

    def test_rust(self):
        t = '''// fn gone() {}
/* #[test] fn also_gone() {} */
fn helper() {}
mod tests {
    #[test]
    #[should_panic(expected = "x")]
    fn real() { let s = r#"#[test] fn text() {}"#; let c = '"'; }
    #[tokio::test]
    async fn later<'a>() {}
}
'''
        for s, want in (('real', True), ('tests::real', True), ('later', True), ('gone', False), ('also_gone', False), ('helper', False), ('text', False), ('rea', False)):
            self.assertEqual(self.has('a.rs', t, s), want, s)

    def test_typescript(self):
        t = r'''// it("in a comment", () => {});
const re = /["'`]/g; const other = "just a string"; f("argument");
describe("group", () => {
  it("says \\"hello\\" to 'you'", () => {});
  it('it\\'s fine', () => {});
  it.each([[1, 2], [3, 4]])("adds %i", () => {});
  it.skipIf(process.platform === "win32")("not on Windows", () => {});
});
const tests: Test[] = [["in the window", async () => {}]];
'''.replace('\\\\', '\\')
        for s, want in (('says "hello" to \'you\'', True), ("it's fine", True), ('adds %i', True), ('not on Windows', True), ('in the window', True), ("group > it's fine", True),
                        ('in a comment', False), ('just a string', False), ('argument', False), ('win32', False), ('fine', False)):
            self.assertEqual(self.has('a.test.ts', t, s), want, s)

    def test_python(self):
        t = 'class A:\n    def test_x(self):\n        """\n        def test_doc(): x\n        """\n# def test_y():\n'
        for s, want in (('test_x', True), ('A.test_x', True), ('test_doc', False), ('test_y', False)):
            self.assertEqual(self.has('a.py', t, s), want, s)


class NoSysml(unittest.TestCase):
    def test_wrong_version_and_missing(self):
        env = dict(os.environ, SYSML_BIN='/nonexistent/sysml', PATH='/usr/bin:/bin')
        r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), 'list'], capture_output=True, text=True, env=env)
        self.assertEqual(r.returncode, 2)
        self.assertIn('scripts/install.sh', r.stderr)
        fake = tempfile.mkdtemp()
        try:
            p = os.path.join(fake, 'sysml')
            with open(p, 'w') as f: f.write('#!/bin/sh\necho "sysml 0.0.1"\n')
            os.chmod(p, 0o755)
            r = subprocess.run([sys.executable, os.path.join(HERE, 'plan.py'), 'list'], capture_output=True, text=True, env=dict(env, SYSML_BIN=p))
            self.assertEqual(r.returncode, 2); self.assertIn('is version 0.0.1', r.stderr)
        finally:
            shutil.rmtree(fake)


if __name__ == '__main__':
    unittest.main()
