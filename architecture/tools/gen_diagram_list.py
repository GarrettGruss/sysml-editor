#!/usr/bin/env python3
"""Writes the diagram list `architecture/diagrams.toml` from the model and the table `views.toml`.

    python3 architecture/tools/gen_diagram_list.py [--project architecture] [--out FILE] [--titles FILE] [--report]

What it writes:
  diagrams.toml         the list for `sysml diagrams build` (`docs/diagram-list.md`)
  diagram-titles.json   for each file: frame title, kind and legend (the question the view answers);
                        `apply_diagram_titles.py` sets them in the files (the list has no key for them)
  with --report         the views by family with elements and lines, the connections that no view of a
                        structure draws, the requirements that no theme names, and what is over the bar

The model decides what exists: every part that has parts, every user flow, composite flow, sequence and
state machine, every surface, every capability and every satisfy link gets its view; `views.toml` holds
the choices (top-level views, splits of large structures, themes, groups, what is left out).
Run `check_views.py` afterwards: it builds the list in a copy, counts, and proves the drill-down."""
import sys, os, re, json, tomllib, collections, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from archlib import Model, W

CTX = 'Context::EditorContext'
SYS = 'SystemStructure::SysMLEditor'
MODELER = 'Context::Modeler'   # the way in to the interfaces and the behaviour: what the modeler can look at


def kebab(s):
    s = s.replace('DoDAF', 'Dodaf').replace('SysML', 'Sysml').replace('VS Code', 'Vscode')
    s = re.sub(r'[^A-Za-z0-9]+', ' ', s)
    s = re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])', ' ', s)
    return '-'.join(w.lower() for w in s.split())


ACRONYMS = {}
EXPLICIT_ALLOC = False   # check_views: name each allocation line, so that the build proves it is drawn


def words(s, cap=True):
    s = re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])', ' ', s)
    w = [ACRONYMS.get(x.lower(), x) for x in s.split()]
    out = ' '.join([w[0]] + [x if (x.isupper() and len(x) > 1) or x in ACRONYMS.values() else x.lower() for x in w[1:]]) if w else s
    out = re.sub(r'\bVs [Cc]ode\b', 'VS Code', out)
    return out


def unq(s):
    return s.replace("'", '')


def first_sentence(t, n=260):
    """The text up to n characters, cut after a whole sentence (the first sentence is always kept whole)."""
    t = ' '.join((t or '').split())
    out = ''
    for sent in re.findall(r'.+?(?:[.!?](?=\s|$)|$)', t):
        if out and len(out) + len(sent) + 1 > n:
            break
        out = (out + ' ' + sent).strip()
    return out


def ranges(spec):
    out = []
    for p in str(spec).split(','):
        p = p.strip()
        if not p:
            continue
        a, _, b = p.partition('-')
        out += list(range(int(a), int(b or a) + 1))
    return out


class Gen:
    def __init__(s, project, table):
        s.m = Model(project)
        s.t = table
        s.lim = table['limits']
        s.entries = []          # dicts of diagrams.toml
        s.titles = {}           # path -> {title, kind, legend}
        s.info = []             # report rows
        s.warn = []
        s.left_out = []
        s.paths = set()
        m = s.m
        s.byqn = {}
        for e in m.els:
            if e.qn and not e.doc.get('library'):
                s.byqn.setdefault(e.qn, e)
        s.sysdef = s.byqn[SYS]
        # decomposition: subsystem of every part definition, parent of every part definition
        s.sub_of, s.parent_of = {}, {}
        for p in s.parts(s.sysdef):
            t = m.type_of(p)
            s.sub_of[t.qn] = t
            s.walk(t, t)
        s.subsystems = [m.type_of(p) for p in s.parts(s.sysdef)]

    # -- model access ---------------------------------------------------------------------------
    def walk(s, d, sub):
        for p in s.parts(d):
            t = s.m.type_of(p)
            if t is not None and t.kind == 'part def' and t.qn not in s.parent_of:
                s.parent_of[t.qn] = d
                s.sub_of[t.qn] = sub
                s.walk(t, sub)

    def parts(s, d):
        return [x for x in s.m.members(d) if x.kind == 'part']

    def level(s, d):
        r = d.d['resolved']
        for l in ('Leaf', 'Component'):
            if l in r:
                return l
        return None

    def edges(s, d):
        """Interface lines inside part definition d: (usage name, source part, target part)."""
        names = {unq(p.name) for p in s.parts(d)}
        out = []
        for i in s.m.members(d):
            if i.kind == 'interface' and len(i.ends) >= 2:
                a, b = (unq(x.split('.')[0]) for x in i.ends[:2])
                if a in names and b in names and a != b:
                    out.append((i.name, a, b))
        return out

    def doc(s, e):
        return e.d.get('documentation') or ''

    def add(s, family, path, kind, root, name, question, elements=None, lines=None, legend='', note='', hide=None, groups=None, arrange=None, **kw):
        assert path not in s.paths, 'duplicate path ' + path
        s.paths.add(path)
        e = {'path': path, 'kind': kind, 'root': root}
        if elements is not None:
            e['elements'] = elements
        if lines is not None:
            e['lines'] = lines
        e.update(kw)
        s.entries.append(e)
        fk = {'interconnection': 'ibd', 'general': 'bdd', 'requirements': 'req', 'actionFlow': 'act',
              'stateTransition': 'stm', 'sequence': 'sd'}[kind]
        leg = '\n'.join(x for x in (question, legend) if x)
        s.titles[path] = {'title': name, 'kind': fk, 'legend': leg}
        if hide:
            s.titles[path]['hide'] = hide
        if groups:
            s.titles[path]['groups'] = groups
        if arrange:
            s.titles[path]['arrange'] = arrange
        n = len(elements) if elements is not None else None
        s.info.append({'family': family, 'path': path, 'kind': kind, 'name': name, 'question': question,
                       'elements': n, 'note': note})
        return e

    def line_specs(s, d, parts, chosen, root_qn):
        """`lines` of an entry: the chosen interface usages as `interface A -> B` (all lines between the pair)."""
        by = {n: (a, b) for n, a, b in s.edges(d)}
        specs, seen = [], set()
        for n in chosen:
            if n not in by:
                s.warn.append(f'{root_qn}: line {n} is not an interface of {d.qn}')
                continue
            a, b = by[n]
            sp = f'interface {root_qn}::{a} -> {root_qn}::{b}'
            if sp not in seen:
                seen.add(sp)
                specs.append(sp)
        return specs

    def part_qn(s, d, name):
        if '::' in name:
            return name
        for p in s.parts(d):
            if unq(p.name) == name:
                return p.qn
        s.warn.append(f'{d.qn}: no part {name}')
        return d.qn + '::' + name

    def interconnection(s, family, path, d, name, question, parts, lines=None, legend='', note=''):
        """An Interconnection View of part definition d with the parts named; lines None: all between them."""
        if lines is None:
            chosen = [n for n, a, b in s.edges(d) if a in parts and b in parts]
        else:
            chosen = lines
        specs = None
        if lines is not None:
            specs = s.line_specs(d, parts, lines, d.qn)
        els = [s.part_qn(d, p) for p in parts]
        by = {n: (a, b) for n, a, b in s.edges(d)}
        pairs = None if lines is None else {by[n] for n in lines if n in by}
        s.view_lines[path] = [(n, a, b) for n, a, b in s.edges(d) if a in parts and b in parts and (pairs is None or (a, b) in pairs)]
        s.view_defs[path] = d.qn
        s.view_parts[path] = list(parts)
        return s.add(family, path, 'interconnection', d.qn, name, question, els, specs, legend, note)

    # -- families ---------------------------------------------------------------------------------
    def build(s):
        s.view_lines, s.view_defs, s.view_parts = {}, {}, {}
        s.alloc_of_leaf = collections.defaultdict(list)
        s.context()
        s.system()
        s.structure()
        s.surfaces()
        s.flows()
        s.states()
        s.allocation()
        s.requirements()
        s.satisfaction()
        s.maps()
        s.decorate()
        return s

    def port_doc(s, owner_qn, name):
        o = s.byqn.get(owner_qn)
        if o is None:
            return ''
        for x in s.m.members(o):
            if x.kind == 'port' and x.name == name:
                for y in s.m.members(x):
                    if y.kind == 'doc':
                        return first_sentence(re.sub(r'^\s*(doc\s*)?/\*|\*/\s*$', '', y.text), 300)
                return first_sentence(s.doc(x), 300)
        return ''

    def context(s):
        d = s.byqn[CTX]
        c0 = s.t.get('c0')
        if c0:
            els = [s.part_qn(d, p) for p in c0['parts']] + [c0['box']]
            path = f"context/{c0['id']}.sysmld"
            qn = lambda x: c0['box'] if x == 'editorContext' else s.part_qn(d, x)
            s.add('context', path, 'general', c0['root'], c0['name'], '', els, [], legend=c0['legend'],
                  hide={qn(x): c0['hide'] for x in c0['parts'] + ['editorContext']},
                  groups=[{'title': g['title'], 'members': [qn(x) for x in g['parts']]} for g in c0['groups']],
                  arrange=c0.get('arrange'),
                  note=f"{len(els)} boxes")
        for v in s.t['context']:
            if v.get('ports'):
                # parts of another definition, each with its port, joined by the binds
                dd = s.byqn[v['def']]
                els = [s.part_qn(dd, p) for p in v['parts']]
                for pn in v['ports']:
                    els.append(dd.qn + '::' + pn)
                leg = '\n'.join(v['sentences']) if v.get('sentences') else '\n'.join(s.port_doc(v.get('sentences-from', ''), pn) for pn in v['ports'])
                path = f"context/{v['id']}.sysmld"
                s.view_lines[path] = [(f'bind {pn}', pn, pn) for pn in v['ports']]
                s.view_defs[path] = dd.qn
                s.add('context', path, 'interconnection', dd.qn, v['name'], v['question'], els, v.get('lines'), legend=leg,
                      note=f"{len(v['parts'])} subsystems with {len(v['ports'])} ports to the files")
                continue
            s.interconnection('context', f"context/{v['id']}.sysmld", d, v['name'], v['question'], v['parts'],
                              v.get('lines'), note=v.get('note', v.get('left-out', '')))

    def system(s):
        for v in s.t['system']:
            path = f"system/{v['id']}.sysmld"
            if v.get('kind') == 'general':
                # no frame round the parts: a group drawn as a dashed hull would be hidden behind the filled box of the root
                els = [s.part_qn(s.sysdef, x) for x in v['parts']]
                s.view_lines[path] = []
                s.add('system', path, 'general', s.sysdef.qn, v['name'], v['question'], els, v.get('lines'), note=v.get('note', ''),
                      hide={q: (v['hide'] + ['performs'] if '::' in x else v['hide']) for q, x in zip(els, v['parts'])} if v.get('hide') else None)
            else:
                s.interconnection('system', path, s.sysdef, v['name'], v['question'], v['parts'], v.get('lines'), note=v.get('note', ''))
            if v.get('groups'):
                s.titles[path]['groups'] = [{'title': g['title'], 'members': [s.part_qn(s.sysdef, x) for x in g['parts']]} for g in v['groups']]
            if v.get('legend'):
                s.titles[path]['legend'] += '\n' + v['legend']

    def structure(s):
        splits = {x['def']: x for x in s.t.get('split', [])}
        s.struct_cover = {}
        s.skipped_structure = []
        for d in s.m.els:
            if d.kind != 'part def' or d.qn == SYS or d.doc.get('library'):
                continue
            top = d.qn.split('::')[0]
            if not top.endswith('Structure') or top == 'SystemStructure':
                continue
            ps = s.parts(d)
            if not ps or d.qn not in s.sub_of:
                continue
            sub = s.sub_of[d.qn]
            subk = kebab(sub.name)
            is_sub = d.qn == sub.qn
            if not is_sub and len(ps) < int(s.lim.get('structure-min-parts', 3)) and d.name not in splits:
                s.skipped_structure.append(d.qn)
                continue
            base = f'structure/{subk}' if is_sub else f'structure/{subk}/{kebab(d.name)}'
            names = [unq(p.name) for p in ps]
            wh = f"{words(d.name)}" if is_sub else f"{words(d.name)} ({words(sub.name)})"
            what = 'subsystem' if is_sub else 'component'
            covered = set()
            if d.name in splits:
                for v in splits[d.name]['view']:
                    p = f"{base}-{v['id']}.sysmld"
                    e = s.interconnection('structure', p, d, f"{words(d.name)}: {v['name']}", v['question'], v['parts'],
                                          v.get('lines'))
                    covered |= {n for n, a, b in s.view_lines[p]}
            else:
                p = base + '.sysmld'
                nl = len([1 for n_, a_, b_ in s.edges(d)])
                q = f"How do the parts of {words(d.name)} work together?" if nl else ''
                s.interconnection('structure', p, d, f"{words(d.name)}: structure", q, names)
                covered |= {n for n, a, b in s.view_lines[p]}
            alln = {n for n, a, b in s.edges(d)}
            s.struct_cover[d.qn] = sorted(alln - covered)

    def surfaces(s):
        m = s.m
        for pkg in sorted([e for e in m.els if e.kind == 'package' and e.name and e.name.startswith('Surface') and m.owner_of(e) is None], key=lambda e: e.name):
            cont = [x for x in m.members(pkg) if x.kind == 'item def' and any(y.kind == 'item' for y in m.members(x))]
            if not cont:
                continue
            lim = int(s.lim['target-elements']) - 2
            groups = [(None, cont)]
            sg = s.t.get('surface-groups', {}).get(pkg.name)
            if len(cont) > lim:
                if sg is None:
                    s.warn.append(f'{pkg.name}: {len(cont)} groups and no surface-groups in views.toml')
                else:
                    groups, left = [], list(cont)
                    for gname, rx in sg.items():
                        sel = [x for x in left if rx and re.search(rx, x.name)] if rx else list(left)
                        left = [x for x in left if x not in sel]
                        groups.append((gname, sel))
            suffix = pkg.name[len('Surface'):]
            nm = {'Cli': 'Command line', 'Mcp': 'Agent tools (MCP)', 'Lsp': 'Language server protocol',
                  'Webview': 'Page messages (webviews)', 'Formats': 'File formats', 'Vscode': 'VS Code'}.get(suffix, words(suffix))
            for gname, sel in groups:
                n_items = sum(len([y for y in m.members(x) if y.kind == 'item']) for x in sel)
                leg = '\n'.join(f"{words(x.name)}: {len([y for y in m.members(x) if y.kind == 'item'])} entries" for x in sel)
                title = f'{nm}: groups of the interface' if gname is None else f'{nm}: {gname.lower()}'
                path = f'surfaces/{kebab(suffix)}.sysmld' if gname is None else f'surfaces/{kebab(suffix)}-{kebab(gname)}.sysmld'
                s.add('surfaces', path, 'general', pkg.qn, title,
                      f'What does the {nm} interface offer' + ('' if gname is None else f' ({gname.lower()})') + '?',
                      [x.qn for x in sel], [], legend='Each box is a group of entries; the entries are in the documents.')

    def topic_of(s, pkgname):
        return re.sub(r'^(FnComposite|Flow|State)', '', pkgname)

    def top_of(s, e):
        while s.m.owner_of(e) is not None:
            e = s.m.owner_of(e)
        return e

    def flows(s):
        m = s.m
        s.topic_items = collections.defaultdict(list)   # topic -> [(kind, element)]
        for e in m.els:
            if e.doc.get('library') or e.kind not in ('action def', 'part def'):
                continue
            top = s.top_of(e)
            tn = top.name or ''
            if not tn.startswith(('Flow', 'FnComposite')) or m.owner_of(e) is not top:
                continue
            topic = s.topic_of(tn)
            kt = kebab(topic)
            if e.kind == 'action def' and 'UserFlow' in e.d['resolved']:
                base = e.name[:-4] if e.name.endswith('Flow') else e.name
                s.flow_view(e, f'flows/{kt}/{kebab(base)}.sysmld', f'Flow: {words(base)}', 'flow', base)
                s.topic_items[topic].append(('flow', e, base))
            elif e.kind == 'action def' and tn.startswith('FnComposite') and any(p.kind == 'part' for p in m.members(e)):
                base = e.name[:-6] if e.name.endswith('Detail') else e.name
                s.flow_view(e, f'flows/{kt}/detail-{kebab(base)}.sysmld', f'Detail of a step: {words(base)}', 'detail', base)
                s.topic_items[topic].append(('detail', e, base))
            elif e.kind == 'part def' and any(x.kind == 'message' for x in m.members(e)):
                base = e.name[:-8] if e.name.endswith('Sequence') else e.name
                parts = [p for p in s.parts(e)]
                msgs = [x for x in m.members(e) if x.kind == 'message']
                s.add('sequences', f'flows/{kt}/seq-{kebab(base)}.sysmld', 'sequence', e.qn, f'Sequence: {words(base)}',
                      '', legend=s.story(top, base) or first_sentence(s.doc(e)), note=f'{len(parts)} lifelines, {len(msgs)} messages')
                s.topic_items[topic].append(('sequence', e, base))
        s.topic_index()

    def story(s, pkg, base):
        """The sentence of the use case of a flow (what the person does), or ''."""
        for x in s.m.members(pkg):
            if x.kind == 'use case def' and x.name == base:
                return first_sentence(s.doc(x), 300)
        return ''

    def flow_view(s, e, path, name, fam, base):
        m = s.m
        els, steps, lanes, per = [], 0, 0, []
        for x in m.members(e):
            if x.kind == 'part':
                lanes += 1
                k = 0
                for y in m.members(x):
                    if y.kind == 'perform':
                        els.append(y.qn)
                        steps += 1
                        k += 1
                per.append(f'{words(x.name)} {k}')
            elif x.kind in ('decide', 'merge', 'fork', 'join') and x.name:
                els.append(x.qn)
        els += [f'start of {e.qn}', f'done of {e.qn}']
        story = s.story(s.top_of(e), base) if fam == 'flow' else ''
        s.add('flows' if fam == 'flow' else 'details', path, 'actionFlow', e.qn, name, '',
              els if s.lim.get('flow-element-list', 'explicit') == 'explicit' else None,
              legend=story, note=f'{steps} steps, {lanes} lanes (' + ', '.join(per) + ')', **{'exclude-lines': ['flow']},
              )
        s.flow_size[path] = steps + (len(els) - steps) + 1

    def topic_index(s):
        s.index_of = {}
        s.direct_items = []
        groups = s.t.get('topic', {})
        for topic, items in sorted(s.topic_items.items()):
            pkg = s.byqn['Flow' + topic] if ('Flow' + topic) in s.byqn else None
            if pkg is None:
                continue
            kt = kebab(topic)
            tname = words(topic)
            order = {'flow': 0, 'sequence': 1, 'detail': 2}
            items = sorted(items, key=lambda x: (order[x[0]], x[2]))
            lim = int(s.lim['target-elements']) - 2
            g = groups.get('Flow' + topic)
            if len(items) <= int(s.lim.get('index-min', 3)) and g is None:
                s.direct_items += [it[1].qn for it in items]
                continue
            if g is None and len(items) <= lim:
                parts = [(None, items)]
            elif g is None:
                s.warn.append(f'topic {topic}: {len(items)} entries and no groups in views.toml')
                parts = [(None, items)]
            else:
                parts, used = [], set()
                gl = list(g.items())
                for gi, (gname, names) in enumerate(gl):
                    if names:
                        sel = [it for it in items if it[2] in names or any(it[2].startswith(n) for n in names if it[0] != 'flow')]
                    else:
                        sel = [it for it in items if it[2] not in used]
                    # sequences and details follow their flow by name when the name starts with it
                    for it in sel:
                        used.add(it[2])
                    parts.append((gname, sel))
            for gname, sel in parts:
                els = [it[1].qn for it in sel]
                nm = f'{tname}: flows' if gname is None else f'{tname}: {gname.lower()}'
                gp = '' if gname is None else '-' + kebab(gname)
                p = f'flows/{kt}/index{gp}.sysmld'
                nflow = sum(1 for it in sel if it[0] == 'flow')
                s.add('flow-index', p, 'general', pkg.qn, nm,
                      f'Which flows are there for {tname.lower()}?',
                      els, [], legend=first_sentence(s.doc(pkg), 300), note=f'{nflow} flows, {len(sel) - nflow} sequences and details')
                s.index_of.setdefault(pkg.qn, []).append(p)

    flow_size = {}

    def states(s):
        m = s.m
        for e in m.els:
            if e.kind == 'state def' and not e.doc.get('library') and (s.top_of(e).name or '').startswith('State'):
                sts = [x for x in m.members(e) if x.kind == 'state']
                trs = [x for x in m.members(e) if x.kind == 'transition']
                base = e.name
                s.add('states', f'states/{kebab(base)}.sysmld', 'stateTransition', e.qn, f'States: {words(base)}',
                      f'Which states does {words(base)} go through, and what moves it from one to the next?',
                      hide={e.qn: ['transitions']},   # the lines say it; the list of transitions only takes room
                      note=f'{len(sts)} states, {len(trs)} transitions')

    def ownglobs(s, leaf):
        out = []
        for x in s.m.members(leaf):
            if x.kind == 'metadata' and 'Owns' in x.d['resolved']:
                out += re.findall(r'glob\s*=\s*"([^"]*)"', x.text)
        return out

    def physical(s):
        """The code modules of the physical model: [(element, path, entry points)]."""
        if hasattr(s, '_phys'):
            return s._phys
        m = s.m
        out = []
        for e in m.els:
            if e.kind == 'part' and e.qn and e.qn.startswith('PhysicalModel::') and m.owner_of(e) is not None and m.owner_of(e).qn == 'PhysicalModel':
                path = None
                for x in m.members(e):
                    if x.kind == 'metadata':
                        r = re.search(r'path\s*=\s*"([^"]*)"', x.text)
                        if r:
                            path = r.group(1)
                eps = len([x for x in m.members(e) if x.kind in ('action', 'part')])
                if path:
                    out.append((e, path, eps))
        s._phys = out
        return out

    def leaf_modules(s, leaf):
        from archlib import spec_match
        globs = s.ownglobs(leaf)
        spec = ';'.join(globs)
        return [(e, p, n) for e, p, n in s.physical() if globs and spec_match(spec, p)]

    def allocation(s):
        """Which leaf owns which code: leaves and the code modules they own, joined by the allocation lines of the
        model. One view for a subsystem when it fits, else one for each component; a leaf with too many modules shows
        those with most entry points and the legend says how many more."""
        lim = int(s.lim.get('allocation-elements', 18))
        K = int(s.lim.get('allocation-modules-per-leaf', 4))
        m = s.m

        def leaves_under(d):
            out = []
            for p in s.parts(d):
                t = m.type_of(p)
                if t is None:
                    continue
                if s.level(t) == 'Leaf':
                    out.append(t)
                else:
                    out += leaves_under(t)
            return out

        def view(d, leaves, label=None):
            rows, nodes, leg = [], [], []
            mods = {l.qn: s.leaf_modules(l) for l in leaves}
            share = {l.qn: min(len(mods[l.qn]), K) for l in leaves}
            els = []
            for l in leaves:
                els.append(l.qn)
                ms = sorted(mods[l.qn], key=lambda x: (-x[2], x[1]))
                keep = ms[:share[l.qn]]
                els += [e.qn for e, pth, n in keep]
                more = len(ms) - len(keep)
                g = '; '.join(s.ownglobs(l)) or '(no code)'
                if more:
                    folders = collections.Counter(os.path.dirname(pth) or '.' for e, pth, n in ms[len(keep):])
                    top = ', '.join(f'{f} ({c})' for f, c in folders.most_common(3))
                    leg.append(f'{words(l.name)} owns {len(ms)} modules; the {len(keep)} with most entry points are shown, {more} more are in {top}.')
            return els, '\n'.join(leg)

        def emit(d, leaves, sub, suffix=None):
            els, leg = view(d, leaves)
            is_sub = d.qn == sub.qn
            base = f'allocation/{kebab(sub.name)}' if is_sub else f'allocation/{kebab(sub.name)}/{kebab(d.name)}'
            nm = f'Code ownership: {words(d.name)}'
            if suffix:
                base += '-' + '-'.join(kebab(x) for x in ([suffix[0]] + ([suffix[-1]] if len(suffix) > 1 else [])))
                names = [words(x) for x in suffix]
                nm += ': ' + (names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1])
            shown = set(els)
            lines = [f'allocation {l.qn} -> {mm.qn}' for l in leaves for mm, pp, nn in s.leaf_modules(l) if mm.qn in shown] if EXPLICIT_ALLOC else ['allocation']
            for l in leaves:
                s.alloc_of_leaf[l.qn].append(nm)
            s.add('allocation', base + '.sysmld', 'general', d.qn, nm,
                  f'Which code does each leaf of {words(d.name)} own?',
                  els, lines, legend=leg, hide={l.qn: ['ports', 'performs'] for l in leaves}, note=f'{len(leaves)} leaves, {len([x for x in els if x.startswith("PhysicalModel::")])} modules')

        def size(leaves):
            return len(leaves) + sum(min(len(s.leaf_modules(l)), K) for l in leaves)

        def rec(d, sub):
            leaves = leaves_under(d)
            if not leaves:
                return
            if size(leaves) <= lim:
                emit(d, leaves, sub)
                return
            direct = [m.type_of(p) for p in s.parts(d) if m.type_of(p) is not None and s.level(m.type_of(p)) == 'Leaf']
            comps = [m.type_of(p) for p in s.parts(d) if m.type_of(p) is not None and s.level(m.type_of(p)) != 'Leaf']
            for c in comps:
                rec(c, sub)
            # direct leaves are packed into views of at most `lim` elements
            pack, cur = [], []
            for l in direct:
                if cur and size(cur + [l]) > lim:
                    pack.append(cur)
                    cur = []
                cur.append(l)
            if cur:
                pack.append(cur)
            for pk in pack:
                emit(d, pk, sub, None if len(pack) == 1 and not comps else [x.name for x in pk])

        for sub in s.subsystems:
            rec(sub, sub)

    # -- requirements --------------------------------------------------------------------------------
    def capabilities(s):
        m = s.m
        caps = []
        for e in m.els:
            if e.kind == 'requirement' and s.top_of(e).name and s.top_of(e).name.startswith('Req') and m.owner_of(e) is not None and m.owner_of(e).kind == 'package' and m.owner_of(e) is s.top_of(e) and not s.is_open(e):
                caps.append(e)
        return sorted(caps, key=lambda e: e.d['shortName'] or '')

    def reqs(s, cap):
        return [x for x in s.m.members(cap) if x.kind == 'requirement' and not s.is_open(x)]

    def is_open(s, e):
        """Whether the element or an owner of it is planned (`@StatusInfo { status = StatusKind::open; }`): left out until built (D267)."""
        while e is not None:
            for x in s.m.members(e):
                if x.kind == 'metadata' and re.match(r'@\s*(?:\w+::)*StatusInfo\b.*\bstatus\s*=\s*(?:\w+::)*open\b', x.text, re.S):
                    return True
            e = s.m.owner_of(e)
        return False

    def num(s, r):
        sn = r.d['shortName'] or ''
        mm = re.match(r'[A-Z]+-(\d+)$', sn)
        return int(mm.group(1)) if mm else None

    def cap_themes(s, cap):
        """[(theme name or None, [requirements])] of a capability."""
        rs = s.reqs(cap)
        short = cap.d['shortName']
        th = s.t.get('theme', {}).get(short)
        if (len(rs) <= int(s.lim['requirement-theme-max']) and short not in s.lim.get('theme-force', [])) or th is None:
            if len(rs) > int(s.lim['requirement-theme-max']):
                s.warn.append(f'capability {short}: {len(rs)} requirements and no themes')
            return [(None, rs)]
        out, used = [], set()
        for nm, spec in th.items():
            nums = set(ranges(spec))
            sel = [r for r in rs if s.num(r) in nums]
            used |= {id(r) for r in sel}
            out.append((nm, sel))
        rest = [r for r in rs if id(r) not in used]
        if rest:
            out.append(('Other', rest))
            s.warn.append(f'ERROR capability {short}: {len(rest)} requirements in no theme: ' + ', '.join(r.d['shortName'] for r in rest))
        return out

    def capdir(s, cap):
        n = cap.name[:-len('Capability')] if cap.name.endswith('Capability') else cap.name
        return kebab(n)

    def sat_links(s):
        """{requirement qn: {satisfying part definition qn}} and {requirement qn: capability element}."""
        if hasattr(s, '_sat'):
            return s._sat
        m = s.m
        sat, capof = collections.defaultdict(set), {}
        for e in m.els:
            if e.kind != 'satisfy' or e.doc.get('library') or len(e.ends) < 2:
                continue
            rq, tg = m.resolve(e, e.ends[0]), m.resolve(e, e.ends[1])
            if rq is None or tg is None or rq.kind != 'requirement' or s.is_open(rq):
                continue
            x = rq
            while m.owner_of(x) is not None and m.owner_of(x).kind != 'package':
                x = m.owner_of(x)
            sat[rq.qn].add(tg.qn)
            capof[rq.qn] = x
        s._sat = (sat, capof)
        return s._sat

    def status(s, r):
        for x in s.m.members(r):
            if x.kind == 'metadata' and 'Status' in x.d['resolved']:
                v = re.search(r'value\s*=\s*"([^"]*)"', x.text)
                why = re.search(r'(?:reason|change)\s*=\s*"([^"]*)"', x.text)
                return (v.group(1) if v else ''), (why.group(1) if why else '')
        return '', ''

    def requirements(s):
        """One view for each theme of a capability: its requirements and the leaves that satisfy them, with the
        satisfy lines. A leaf that is only a minor second satisfier is left out when the view would be too large."""
        lim = int(s.lim.get('requirement-elements', 18))
        maxr = int(s.lim['requirement-theme-max'])
        sat, capof = s.sat_links()
        s.left_sat = []
        chmax = int(s.lim.get('theme-chooser-max', 8))
        for cap in s.capabilities():
            short = cap.d['shortName']
            cd = s.capdir(cap)
            cn = words(cap.name[:-len('Capability')] if cap.name.endswith('Capability') else cap.name)
            purpose = first_sentence(s.doc(cap), 300)
            themes = s.cap_themes(cap)
            many = len(themes) > chmax
            if many:
                # more theme views than a person can choose from: an index view of the capability whose boxes are the
                # first requirement of each theme, and each theme view has that requirement as its root
                firsts = [r.qn for tn, rs in themes for r in rs[:1]]
                rows = sorted(((s.num(r) or 0, r.d['shortName'], tn) for (tn, rs), r in zip(themes, [x[1][0] for x in themes])))
                leg = 'Each box stands for the theme named on its outline; open it to see the theme. The same list by number:\n' + '\n'.join(f'{sn}: {tn}' for n_, sn, tn in rows)
                s.add('requirements', f'requirements/{cd}/index.sysmld', 'requirements', cap.qn, f'{cn}: the themes',
                      f'Which themes does {cn.lower()} have?', firsts, [], legend=leg,
                      groups=[{'title': tn, 'members': [rs[0].qn]} for tn, rs in themes],
                      note=f'{len(themes)} themes')
            for tn, rs in themes:
                if len(rs) > maxr:
                    s.warn.append(f'{short} {tn}: {len(rs)} requirements in one view')
                links = {r.qn: sorted(sat.get(r.qn, [])) for r in rs}
                leaves = collections.Counter(t for v in links.values() for t in v)
                kept = set(leaves)
                dropped = []
                while len(rs) + len(kept) > lim and len(kept) > 1:
                    def second(t):
                        return all(len([u for u in links[r] if u in kept]) >= 2 for r in links if t in links[r])
                    cand = sorted(kept, key=lambda t: (not second(t), leaves[t], t))
                    dropped.append(cand[0])
                    kept.discard(cand[0])
                p = f'requirements/{cd}.sysmld' if tn is None else f'requirements/{cd}/{kebab(tn)}.sysmld'
                name = f'{cn}' if tn is None else f'{cn}: {tn[0].lower() + tn[1:] if not tn[:2].isupper() else tn}'
                q = (f'What is required about {cn.lower()}, and which parts do it?' if tn is None
                     else f'What is required about {tn[0].lower() + tn[1:] if not tn[:2].isupper() else tn} ({cn.lower()}), and which parts do it?')
                els = [r.qn for r in rs] + sorted(kept)
                nl = sum(1 for r in links for t in links[r] if t in kept)
                leg = f'{short}: {purpose}'
                for r in rs:
                    if not links[r.qn]:
                        val, why = s.status(r)
                        if val in ('out of scope', 'proposed') or not val:
                            leg += f'\n{r.d["shortName"]} {words(r.name)}: not satisfied by a part' + (f' ({val}' + (f': {why}' if why else '') + ')' if val else ' (no part is recorded)') + '.'
                if dropped:
                    leg += '\nLeft out because they only share the work: ' + ', '.join(words(x.split('::')[-1]) for x in dropped)
                    s.left_sat.append((p, len(dropped)))
                s.add('requirements', p, 'requirements', rs[0].qn if many else cap.qn, name, q, els, ['satisfy'], legend=leg,
                      note=f'{len(rs)} requirements, {len(kept)} parts, {nl} lines' + (f', {len(dropped)} left out' if dropped else ''))

    def satisfaction(s):
        """One view for each subsystem: the capabilities it serves (satisfy lines from the subsystem to the capability
        requirements, once the model has them)."""
        m = s.m
        lim = int(s.lim.get('subsystem-satisfaction-elements', 16))
        sat, capof = s.sat_links()
        caps = {c.qn: c for c in s.capabilities()}
        grp = {}
        for g in s.t['capability-group']:
            for c in g['caps']:
                grp[c] = g
        s.sat_counts = {}
        s.cap_reached = set()
        direct = collections.defaultdict(set)   # subsystem qn -> {capability qn} with a capability-level satisfy statement
        subq = {x.qn for x in s.subsystems}
        for e in m.els:
            if e.kind == 'satisfy' and not e.doc.get('library') and len(e.ends) >= 2:
                rq, tg = m.resolve(e, e.ends[0]), m.resolve(e, e.ends[1])
                if rq is not None and tg is not None and rq.qn in caps and tg.qn in subq:
                    direct[tg.qn].add(rq.qn)
        for sub in s.subsystems:
            n = collections.defaultdict(set)
            for rq, ts in sat.items():
                if any(s.sub_of.get(t) is not None and s.sub_of[t].qn == sub.qn for t in ts):
                    n[capof[rq].qn].add(rq)
            if not n and not direct[sub.qn]:
                continue
            s.sat_counts[sub.name] = (sum(len(v) for v in n.values()), len(n))
            subn, subk = words(sub.name), kebab(sub.name)
            order = sorted(direct[sub.qn], key=lambda q: caps[q].d['shortName'])
            others = sorted((q for q in n if q not in direct[sub.qn]), key=lambda q: caps[q].d['shortName'])
            note_others = ''
            if others:
                note_others = f'{subn} also helps to satisfy ' + ', '.join(words(caps[q].name[:-len('Capability')]) for q in others) + ' through its leaves (see their requirement views).'
            if not order:
                continue
            parts = [(None, order)] if len(order) + 1 <= lim else None
            if parts is None:
                bg = collections.defaultdict(list)
                for q in order:
                    bg[grp.get(caps[q].d['shortName'], {'id': 'other', 'name': 'Other'})['id']].append(q)
                gname = {g['id']: g['name'] for g in s.t['capability-group']}
                parts = [(gname.get(k, k), v) for k, v in bg.items()]
            for gname, qs in parts:
                path = f'satisfaction/{subk}.sysmld' if gname is None else f'satisfaction/{subk}-{kebab(gname)}.sysmld'
                nm = f'{subn}: the capabilities it serves' + ('' if gname is None else f' ({gname.lower()})')
                s.add('satisfaction', path, 'requirements', sub.qn, nm,
                      f'Which capabilities does {subn} serve' + ('' if gname is None else f' in the area {gname.lower()}') + '?',
                      [sub.qn] + qs, ['satisfy'], legend=note_others,
                      note=f'{len(qs)} capabilities')
                s.cap_reached |= set(qs)
        s.cap_reached |= {capof[rq].qn for rq in sat}     # a capability whose requirements are satisfied has no subsystem view of its own (D272) but is not unsatisfied
        rest = [c for c in s.capabilities() if c.qn not in s.cap_reached]
        if rest:
            leg = '\n'.join(f"{c.d['shortName']}: {first_sentence(s.doc(c), 160)}" for c in rest)
            arc = [c for c in s.capabilities() if c.d['shortName'] == 'ARC']
            s.add('satisfaction', 'satisfaction/not-satisfied-by-code.sysmld', 'requirements', (arc or s.capabilities())[0].qn,
                  'Capabilities that no part of the editor satisfies',
                  'Which capabilities are required of the project but satisfied by no part of the editor (tests and process)?',
                  [c.qn for c in rest], [], legend=leg, note=f'{len(rest)} capabilities')

    # -- maps (the way in) --------------------------------------------------------------------------------
    def maps(s):
        sysq = SYS
        pk = [e['root'] for e in s.entries if e['path'].startswith('surfaces/')]
        pk = list(dict.fromkeys(pk))
        s.add('map', 'context/map-interfaces.sysmld', 'general', MODELER, 'Map: the interfaces',
              'Which interfaces does the SysML Editor offer: command line, agent tools, VS Code, language server, page messages, file formats?',
              pk, [], legend='Open a node to see the groups of that interface.')
        tops = sorted(s.index_of)
        sts = [e['root'] for e in s.entries if e['path'].startswith('states/')]
        s.add('map', 'context/map-behaviour.sysmld', 'general', MODELER, 'Map: what the editor does',
              'What does the SysML Editor do for its users, topic by topic, and which states do its long-lived parts go through?',
              tops + s.direct_items + sts, [], legend='Open a topic to see its user flows; open a state machine to see its states.')
        caps = {c.d['shortName']: c for c in s.capabilities()}
        for g in s.t['capability-group']:
            els = [caps[c].qn for c in g['caps'] if c in caps]
            s.add('map', f"context/map-requirements-{g['id']}.sysmld", 'general', CTX, f"Map: what is required, {g['name'].lower()}",
                  f"Which capabilities does the editor need to have in the area {g['name'].lower()}?",
                  els, [], legend='Open a capability to see its requirements and the parts that satisfy them.')

    def decorate(s):
        """Text under a view that the list can say: the interfaces it leaves out and where they are drawn, parts without a line, the allocation views of its leaves."""
        byname = collections.defaultdict(list)
        for p, ls in s.view_lines.items():
            if p in s.view_defs:
                for n, a, b in ls:
                    byname[(s.view_defs[p], n)].append(p)
        ttl = lambda p: s.titles[p]['title']
        for p, parts in s.view_parts.items():
            d = s.byqn[s.view_defs[p]]
            drawn = {n for n, a, b in s.view_lines[p]}
            more = [n for n, a, b in s.edges(d) if a in parts and b in parts and n not in drawn]
            extra = []
            if more:
                where = []
                for n in more:
                    for q in byname[(d.qn, n)]:
                        if q != p and ttl(q) not in where:
                            where.append(ttl(q))
                extra.append(f"{len(more)} more interface{'s' if len(more) > 1 else ''} between these parts " + ('are drawn in: ' + '; '.join(where) + '.' if where else 'are not drawn here.'))
            lines = s.view_lines[p]
            if len(parts) > 1 and lines:
                for x in parts:
                    if not any(x in (a, b) for n, a, b in lines):
                        extra.append(f'{words(x)} has no interface with the other parts shown here.')
            if p.startswith('structure/'):
                leaves = [s.m.type_of(q) for q in s.parts(d) if unq(q.name) in parts]
                tl = []
                for l in leaves:
                    if l is not None and s.level(l) == 'Leaf':
                        for t in s.alloc_of_leaf.get(l.qn, []):
                            if t not in tl:
                                tl.append(t)
                if tl:
                    extra.append('The code of the leaves is in: ' + '; '.join(tl) + '.')
            if extra:
                s.titles[p]['legend'] = (s.titles[p]['legend'] + '\n' if s.titles[p]['legend'] else '') + '\n'.join(extra)

    def write(s, out, titles):
        L = ['# Written by architecture/tools/gen_diagram_list.py from the model and architecture/tools/views.toml. Do not edit by hand.',
             '', '[defaults]', 'max-elements = 20', 'max-crossings = 10', '']
        for e in s.entries:
            L.append('[[diagram]]')
            for k in ('path', 'kind', 'root'):
                L.append(f'{k} = {json.dumps(e[k])}')
            for k in ('elements', 'lines'):
                if k in e:
                    L.append(f'{k} = ' + json.dumps(e[k]))
            for k in ('exclude', 'exclude-lines', 'direction', 'strategy', 'swimlanes', 'max-elements', 'max-crossings'):
                if k in e:
                    L.append(f'{k} = ' + (str(e[k]).lower() if isinstance(e[k], bool) else json.dumps(e[k])))
            L.append('')
        open(out, 'w').write('\n'.join(L))
        # the folders exist before the first build: an editor that writes the first file of a missing folder can fail
        for e in s.entries:
            os.makedirs(os.path.join(os.path.dirname(os.path.abspath(out)), os.path.dirname(e['path'])), exist_ok=True)
        json.dump(s.titles, open(titles, 'w'), indent=1, ensure_ascii=False)

    def report(s):
        fam = collections.Counter(i['family'] for i in s.info)
        print('views by family:', dict(fam), 'total', len(s.info))
        for i in s.info:
            if i['family'] in ('context', 'system', 'structure'):
                p = i['path']
                ls = s.view_lines.get(p, [])
                print(f"  {p}: {i['elements']} parts, {len(ls)} lines  - {i['name']}")
        print('connections of a structure that no view draws:')
        for d, miss in sorted(s.struct_cover.items()):
            if miss:
                print('  ', d, miss)
        print('system connections not in a system view:', sorted({n for n, a, b in s.edges(s.sysdef)} - {n for p, ls in s.view_lines.items() if p.startswith('system/') for n, a, b in ls}))
        print('context interfaces not in a context view:', sorted({n for n, a, b in s.edges(s.byqn[CTX])} - {n.replace('bind ', '') for p, ls in s.view_lines.items() if p.startswith('context/') for n, a, b in ls}))
        print('satisfaction (requirements, links) by subsystem:', s.sat_counts)
        for w in s.left_out:
            print('LEFT OUT', w)
        for w in s.warn:
            print('WARNING', w)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default=os.path.join(W, 'architecture'))
    ap.add_argument('--table', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'views.toml'))
    ap.add_argument('--out')
    ap.add_argument('--titles')
    ap.add_argument('--report', action='store_true')
    a = ap.parse_args()
    table = tomllib.load(open(a.table, 'rb'))
    ACRONYMS.update({k.lower(): v for k, v in table.get('words', {}).items()})
    g = Gen(a.project, table).build()
    out = a.out or os.path.join(a.project, 'diagrams.toml')
    titles = a.titles or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'diagram-titles.json')
    g.write(out, titles)
    print(f'{len(g.entries)} diagrams written to {out}; titles to {titles}')
    if a.report or g.warn:
        g.report()


if __name__ == '__main__':
    main()
