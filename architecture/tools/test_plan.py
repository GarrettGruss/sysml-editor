#!/usr/bin/env python3
"""Tests of plan.py (#1042): one small model for each error, one model without errors, and `git status` stays empty.
Run: python3 -m unittest architecture/tools/test_plan.py   (needs `sysml` of architecture/planning/SYSML_VERSION in
SYSML_BIN or on the PATH; the tests are skipped with a message when it is not there)."""
import os, re, shutil, subprocess, sys, tempfile, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import plan

ARCH = os.path.dirname(HERE)
try:
    plan.find_sysml(ARCH)
    SKIP = None
except plan.Fail as x:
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
package Arch { private import ScalarValues::*; metadata def SpecRef { attribute spec : String; attribute title : String; } }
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
    'crates/x/tests/hello.rs': 'fn says_hello() {}\n',
    'docs/adr/1042-test.md': ADR,
}
REQ = 'architecture/requirements/cli.sysml'


def sh(repo, *args):
    env = dict(os.environ, GIT_AUTHOR_NAME='t', GIT_AUTHOR_EMAIL='t@t', GIT_COMMITTER_NAME='t', GIT_COMMITTER_EMAIL='t@t')
    return subprocess.run(['git', '-C', repo] + list(args), capture_output=True, text=True, env=env, check=True).stdout


@unittest.skipIf(SKIP, SKIP)
class PlanTest(unittest.TestCase):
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
        return r.returncode, r.stdout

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
        self.expect('CLI-01.1 HelloWorks', 'says_bye is not in crates/x/tests/hello.rs')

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

    # generated requirements are not subject to the rules (D272)
    def test_generated_requirements_are_skipped(self):
        self.edit(REQ, "requirement <'CLI-03'> 'In Force' {\n            doc /* Nothing planned here. */",
                  "requirement <'CLI-03'> 'In Force' {\n            doc /* Now. */\n            @SpecRef { spec = \"x\"; title = \"y\"; }\n            @StatusInfo { status = StatusKind::open; }")
        self.assertEqual(self.check('--since', 'HEAD')[0], 0)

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
