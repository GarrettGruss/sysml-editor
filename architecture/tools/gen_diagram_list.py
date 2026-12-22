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


def kebab(s):
    s = s.replace('DoDAF', 'Dodaf').replace('SysML', 'Sysml').replace('VS Code', 'Vscode')
    s = re.sub(r'[^A-Za-z0-9]+', ' ', s)
    s = re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])', ' ', s)
    return '-'.join(w.lower() for w in s.split())


ACRONYMS = {}


def words(s, cap=True):
    s = re.sub(r'(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])', ' ', s)
    w = [ACRONYMS.get(x.lower(), x) for x in s.split()]
    out = ' '.join([w[0]] + [x if (x.isupper() and len(x) > 1) or x in ACRONYMS.values() else x.lower() for x in w[1:]]) if w else s
    return out


def unq(s):
    return s.replace("'", '')


def first_sentence(t, n=260):
    t = ' '.join((t or '').split())
    m = re.match(r'(.+?[.!?])(\s|$)', t)
    t = m.group(1) if m else t
    return t if len(t) <= n else t[:n - 1].rstrip() + '...'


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

    def add(s, family, path, kind, root, name, question, elements=None, lines=None, legend='', note='', **kw):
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
        leg = 'Question: ' + question + ('\n' + legend if legend else '')
        s.titles[path] = {'title': name, 'kind': fk, 'legend': leg}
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
        s.view_lines[path] = [(n, a, b) for n, a, b in s.edges(d) if a in parts and b in parts and (lines is None or n in lines)]
        s.view_defs[path] = d.qn
        return s.add(family, path, 'interconnection', d.qn, name, question, els, specs, legend, note)

    # -- families ---------------------------------------------------------------------------------
    def build(s):
        s.view_lines, s.view_defs = {}, {}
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
        return s

    def context(s):
        d = s.byqn[CTX]
        for v in s.t['context']:
            s.interconnection('context', f"context/{v['id']}.sysmld", d, v['name'], v['question'], v['parts'],
                              v.get('lines'), note=v.get('note', v.get('left-out', '')),
                              legend=v.get('note', ''))

    def system(s):
        for v in s.t['system']:
            s.interconnection('system', f"system/{v['id']}.sysmld", s.sysdef, v['name'], v['question'], v['parts'],
                              v.get('lines'), note=v.get('note', ''))

    def structure(s):
        splits = {x['def']: x for x in s.t.get('split', [])}
        s.struct_cover = {}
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
            base = f'structure/{subk}' if is_sub else f'structure/{subk}/{kebab(d.name)}'
            names = [unq(p.name) for p in ps]
            wh = f"{words(d.name)}" if is_sub else f"{words(d.name)} ({words(sub.name)})"
            what = 'subsystem' if is_sub else 'component'
            covered = set()
            if d.name in splits:
                for v in splits[d.name]['view']:
                    p = f"{base}-{v['id']}.sysmld"
                    e = s.interconnection('structure', p, d, f"{words(d.name)}: {v['name']}", v['question'], v['parts'],
                                          v.get('lines'), legend=f"Part of the structure of the {what} {words(d.name)}; the other views show the rest.")
                    covered |= {n for n, a, b in s.view_lines[p]}
            else:
                p = base + '.sysmld'
                q = (f"Which parts is the {what} {words(d.name)} made of, and how do they work together?")
                s.interconnection('structure', p, d, f"{words(d.name)}: structure", q, names,
                                  legend=first_sentence(s.doc(d)))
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
                      f'What does the {nm.lower()} interface offer' + ('' if gname is None else f' ({gname.lower()})') + f', in which groups? ({n_items} entries in {len(sel)} groups; the entries are in the documents.)',
                      [x.qn for x in sel], [], legend=leg)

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
                      f'In which order do the {len(parts)} parts send their {len(msgs)} messages in "{words(base)}"?',
                      legend=first_sentence(s.doc(e)), note=f'{len(parts)} lifelines, {len(msgs)} messages')
                s.topic_items[topic].append(('sequence', e, base))
        s.topic_index()

    def flow_view(s, e, path, name, fam, base):
        m = s.m
        els, steps, lanes = [], 0, 0
        for x in m.members(e):
            if x.kind == 'part':
                lanes += 1
                for y in m.members(x):
                    if y.kind == 'perform':
                        els.append(y.qn)
                        steps += 1
            elif x.kind in ('decide', 'merge', 'fork', 'join') and x.name:
                els.append(x.qn)
        els += [f'start of {e.qn}', f'done of {e.qn}']
        q = (f'Who does each of the {steps} steps of "{words(base)}", and what passes between the {lanes} parts?' if fam == 'flow'
             else f'What happens inside the step "{words(base)}", and who does each part of it?')
        s.add('flows' if fam == 'flow' else 'details', path, 'actionFlow', e.qn, name, q,
              els if s.lim.get('flow-element-list', 'explicit') == 'explicit' else None,
              legend=first_sentence(s.doc(e), 400), note=f'{steps} steps, {lanes} lanes',
              )
        s.flow_size[path] = steps + (len(els) - steps) + 1

    def topic_index(s):
        s.index_of = {}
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
                      f'Which user flows, sequences and detail flows are there for {tname.lower()}? (Open one to see who does each step.)',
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
                      f'Which states does "{words(base)}" go through, and what moves it from one to the next?',
                      legend=first_sentence(s.doc(e), 400), note=f'{len(sts)} states, {len(trs)} transitions')

    def ownglobs(s, leaf):
        out = []
        for x in s.m.members(leaf):
            if x.kind == 'metadata' and 'Owns' in x.d['resolved']:
                out += re.findall(r'glob\s*=\s*"([^"]*)"', x.text)
        return out

    def allocation(s):
        """One view for each subsystem: its components and direct leaves as boxes; the legend says which code each leaf owns."""
        m = s.m
        for sub in s.subsystems:
            kids = [m.type_of(p) for p in s.parts(sub) if m.type_of(p) is not None]
            leg = []
            nleaf = 0
            for k in kids:
                if s.level(k) == 'Leaf':
                    nleaf += 1
                    leg.append(f"{words(k.name)}: {'; '.join(s.ownglobs(k)) or '(no code)'}")
                else:
                    ls = [m.type_of(p) for p in s.parts(k) if m.type_of(p) is not None]
                    nleaf += len(ls)
                    leg.append(f"{words(k.name)} (component):")
                    for l in ls:
                        leg.append(f"  {words(l.name)}: {'; '.join(s.ownglobs(l)) or '(no code)'}")
            s.add('allocation', f'allocation/{kebab(sub.name)}.sysmld', 'general', sub.qn, f'Code ownership: {words(sub.name)}',
                  f'Which leaf of {words(sub.name)} owns which code? (The patterns of each leaf are in the legend; the files are listed by the coverage check.)',
                  [k.qn for k in kids], [], legend='\n'.join(leg), note=f'{len(kids)} boxes, {nleaf} leaves in the legend')

    # -- requirements --------------------------------------------------------------------------------
    def capabilities(s):
        m = s.m
        caps = []
        for e in m.els:
            if e.kind == 'requirement' and s.top_of(e).name and s.top_of(e).name.startswith('Req') and m.owner_of(e) is not None and m.owner_of(e).kind == 'package' and m.owner_of(e) is s.top_of(e):
                caps.append(e)
        return sorted(caps, key=lambda e: e.d['shortName'] or '')

    def reqs(s, cap):
        return [x for x in s.m.members(cap) if x.kind == 'requirement']

    def num(s, r):
        sn = r.d['shortName'] or ''
        mm = re.match(r'[A-Z]+-(\d+)$', sn)
        return int(mm.group(1)) if mm else None

    def cap_themes(s, cap):
        """[(theme name or None, [requirements])] of a capability."""
        rs = s.reqs(cap)
        short = cap.d['shortName']
        th = s.t.get('theme', {}).get(short)
        if len(rs) <= int(s.lim['requirement-theme-max']) or th is None:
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
            s.warn.append(f'capability {short}: {len(rest)} requirements in no theme: ' + ', '.join(r.d['shortName'] for r in rest))
        return out

    def capdir(s, cap):
        n = cap.name[:-len('Capability')] if cap.name.endswith('Capability') else cap.name
        return kebab(n)

    def requirements(s):
        lim = int(s.lim['requirement-theme-max'])
        for cap in s.capabilities():
            short = cap.d['shortName']
            cd = s.capdir(cap)
            cn = words(cap.name[:-len('Capability')] if cap.name.endswith('Capability') else cap.name)
            nsc = sum(len([y for y in s.m.members(r) if y.kind == 'requirement']) for r in s.reqs(cap))
            purpose = first_sentence(s.doc(cap), 300)
            for tn, rs in s.cap_themes(cap):
                p = f'requirements/{cd}/{cd}.sysmld' if tn is None else f'requirements/{cd}/{kebab(tn)}.sysmld'
                name = f'{short} {cn}' + ('' if tn is None else f': {tn.lower()}')
                q = (f'Which requirements make up "{cn.lower()}"?' if tn is None
                     else f'Which requirements of "{cn.lower()}" belong to the theme "{tn.lower()}"?')
                els = [cap.qn] + [r.qn for r in rs]
                leg = purpose + f'\n{len(rs)} requirements shown' + ('' if tn is None else f' of {len(s.reqs(cap))}') + f'; their {nsc if tn is None else "scenarios"} scenarios are in the requirements document, not drawn.'
                s.add('requirements', p, 'requirements', cap.qn, name, q, els, [], legend=leg)

    def satisfaction(s):
        """For each subsystem the requirements it satisfies and the parts that satisfy them.
        Units are capabilities; a unit that is too large is split by theme, then by component. Units of
        one capability group are packed together while the view stays within the bar."""
        m = s.m
        lim = int(s.lim['satisfaction-elements'])
        caps = {c.d['shortName']: c for c in s.capabilities()}
        group_of, order = {}, {}
        for g in s.t['capability-group']:
            for c in g['caps']:
                group_of[c] = g
                order[c] = len(order)
        links = collections.defaultdict(set)   # subsystem qn -> {(requirement qn, satisfying part def qn)}
        cap_of_req = {}
        for e in m.els:
            if e.kind != 'satisfy' or e.doc.get('library') or len(e.ends) < 2:
                continue
            rq, tg = m.resolve(e, e.ends[0]), m.resolve(e, e.ends[1])
            if rq is None or tg is None or tg.qn not in s.sub_of:
                continue
            x = rq
            while m.owner_of(x) is not None and m.owner_of(x).kind != 'package':
                x = m.owner_of(x)
            cap_of_req[rq.qn] = x
            links[s.sub_of[tg.qn].qn].add((rq.qn, tg.qn))
        theme_of = {}
        for cap in caps.values():
            for tn, rs in s.cap_themes(cap):
                for r in rs:
                    theme_of[r.qn] = tn
        s.sat_counts = {}
        depth = int(s.lim.get('satisfaction-depth', 3))

        maxlines = int(s.lim.get('satisfaction-lines', 14))

        def size(sel):
            # the larger of the number of elements and the number of lines, so that both bars hold
            return max(len({r for r, t in sel}) + len({t for r, t in sel}), len(sel) * lim // maxlines)

        stop = {'a', 'an', 'the', 'and', 'of', 'in', 'on', 'to', 'by', 'from', 'for', 'with', 'what', 'who'}

        def short(label, n=3):
            w = [x for x in kebab(label).split('-') if x not in stop]
            return '-'.join(w[:n])

        used_paths = set()
        for sub in s.subsystems:
            L = sorted(links.get(sub.qn, []))
            if not L:
                continue
            subk, subn = kebab(sub.name), words(sub.name)
            s.sat_counts[sub.name] = (len({r for r, t in L}), len(L))
            by_cap = collections.defaultdict(list)
            for r, t in L:
                by_cap[cap_of_req[r].d['shortName']].append((r, t))
            units = {}   # group id -> [(label, selection)]
            for cs in sorted(by_cap, key=lambda c: order.get(c, 999)):
                sel = by_cap[cs]
                cap = caps[cs]
                cn = words(cap.name[:-len('Capability')])
                gid = group_of.get(cs, {'id': 'other'})['id']
                if size(sel) <= lim:
                    units.setdefault(gid, []).append((cn, cs.lower(), sel))
                    continue
                by_theme = collections.defaultdict(list)
                for r, t in sel:
                    by_theme[theme_of.get(r) or 'all'].append((r, t))
                if depth < 2:
                    s.left_out.append(f'satisfaction {subn} {cs}: {len(sel)} links (more than one view; depth {depth})')
                    continue
                for tn, sel3 in by_theme.items():
                    if size(sel3) <= lim:
                        units.setdefault(gid, []).append((f'{cn}, {tn.lower()}', f'{cs.lower()}-{short(tn, 3)}', sel3))
                        continue
                    if depth < 3:
                        s.left_out.append(f'satisfaction {subn} {cs}, {tn}: {len(sel3)} links (depth {depth})')
                        continue
                    by_comp = collections.defaultdict(list)
                    for r, t in sel3:
                        c = s.parent_of.get(t)
                        by_comp[c.name if c is not None and c.qn != sub.qn else 'direct'].append((r, t))
                    for c2, sel4 in sorted(by_comp.items()):
                        if size(sel4) > lim:
                            s.warn.append(f'satisfaction {subn} {cs} {tn} {c2}: {size(sel4)} nodes')
                        units.setdefault(gid, []).append((f'{cn}, {tn.lower()}, by {words(c2)}', f'{cs.lower()}-{short(tn, 3)}-{kebab(c2)}', sel4))
            for gid, us in units.items():
                packs, cur = [], []
                for lab, pl, sel in us:
                    if cur and size(sum([x[2] for x in cur], []) + sel) > lim:
                        packs.append(cur)
                        cur = []
                    cur.append((lab, pl, sel))
                if cur:
                    packs.append(cur)
                for pk in packs:
                    sel = sorted(set(sum([x[2] for x in pk], [])))
                    labs = [x[0] for x in pk]
                    if len(labs) == 1:
                        nm, path = labs[0], pk[0][1]
                    else:
                        nm = ', '.join(labs[:3]) if len(labs) <= 3 else ', '.join(labs[:2]) + f' and {len(labs) - 2} more'
                        path = pk[0][1] + '-to-' + pk[-1][1]
                    p = f'satisfaction/{subk}/{path}.sysmld'
                    if p in used_paths:
                        p = f'satisfaction/{subk}/{path}-{gid}.sysmld'
                    used_paths.add(p)
                    els = sorted({r for r, t in sel}) + sorted({t for r, t in sel})
                    s.add('satisfaction', p, 'requirements', sub.qn, f'{subn} satisfies: {nm}',
                          f'Which requirements of {nm} does {subn} satisfy, and by which parts?', els, ['satisfy'],
                          legend=('Requirements of: ' + '; '.join(labs)),
                          note=f'{len({r for r, t in sel})} requirements, {len({t for r, t in sel})} parts, {len(sel)} lines')

    # -- maps (the way in) --------------------------------------------------------------------------------
    def maps(s):
        m = s.m
        sysq = SYS
        # interfaces
        pk = [e['root'] for e in s.entries if e['path'].startswith('surfaces/')]
        s.add('map', 'system/map-interfaces.sysmld', 'general', sysq, 'Map: the interfaces',
              'Which interfaces does the SysML Editor offer: command line, agent tools, VS Code, language server, page messages, file formats?',
              pk, [], legend='Open a node to see the groups of that interface.')
        # behaviour
        tops = []
        for pkgqn, ps in sorted(s.index_of.items()):
            tops.append(pkgqn)
        sts = [e['root'] for e in s.entries if e['path'].startswith('states/')]
        s.add('map', 'system/map-behaviour.sysmld', 'general', sysq, 'Map: what the editor does',
              'What does the SysML Editor do for its users, topic by topic, and which states do its long-lived parts go through?',
              tops + sts, [], legend='Open a topic to see its user flows; open a state machine to see its states.')
        # requirements
        caps = {c.d['shortName']: c for c in s.capabilities()}
        for g in s.t['capability-group']:
            els = [caps[c].qn for c in g['caps'] if c in caps]
            s.add('map', f"system/map-requirements-{g['id']}.sysmld", 'general', sysq, f"Map: requirements, {g['name'].lower()}",
                  f"Which capabilities are required of the editor in the area \"{g['name'].lower()}\"?",
                  els, [], legend='Open a capability to see its requirements.')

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
        print('context interfaces not in a context view:', sorted({n for n, a, b in s.edges(s.byqn[CTX])} - {n for p, ls in s.view_lines.items() if p.startswith('context/') for n, a, b in ls}))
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
