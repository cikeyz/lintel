"""Render the live model and actor diagrams with Graphviz; no application code."""
from datetime import date
from html import escape
from pathlib import Path
import argparse
import os
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET

from check_baseline import parse_dbml

ROOT = Path(__file__).resolve().parents[1]
AS_OF = date.today().isoformat()


def schema_inventory():
    """Derive the table, group, module and view inventory from the sources.

    Tables and fields come from docs/02-data/erd.dbml; a table preceded by a
    `// Tnn` marker is a domain table, the rest are infra (check_baseline.py
    counts domain tables the same way). The table set must equal the CREATE
    TABLE set of db/migrations. Views are the CREATE VIEW names of
    db/migrations; each view's sources are the tables and views its latest
    definition reads. Module ranges are the `owns ... Tnn-Tnn` lines of
    docs/01-requirements/prd.md. Nothing here is a hard-coded count.
    """
    dbml = (ROOT / 'docs/02-data/erd.dbml').read_text()
    tables = parse_dbml(dbml)
    numbers, marker = {}, None
    for line in dbml.splitlines():
        found = re.fullmatch(r'// T(\d\d)', line)
        if found:
            marker = int(found[1])
            continue
        table = re.match(r'^Table (\w+) \{', line)
        if table:
            if marker is not None:
                numbers[table[1]] = marker
            marker = None
    domain = [t for t in tables if t in numbers]
    infra = [t for t in tables if t not in numbers]
    sql = {path.name: path.read_text() for path in sorted((ROOT / 'db/migrations').glob('*.sql'))}
    created = set()
    for name in sorted(sql):
        body = sql[name]
        for line in body.splitlines():
            line_clean = line.strip()
            if line_clean.startswith('--'):
                continue
            for m in re.finditer(r'CREATE TABLE (?:IF NOT EXISTS )?(?:\w+\.)?(\w+)', line, re.I):
                created.add(m.group(1).lower())
            for m in re.finditer(r'DROP TABLE (?:IF EXISTS )?(?:\w+\.)?(\w+)', line, re.I):
                created.discard(m.group(1).lower())
    if created != set(tables):
        raise SystemExit(f'erd.dbml and db/migrations disagree: only DBML {sorted(set(tables) - created)}, only SQL {sorted(created - set(tables))}')
    definitions = {}
    for name, body in sql.items():
        for view in re.finditer(r'CREATE (?:OR REPLACE )?VIEW (?:\w+\.)?(\w+)(.*?);\s*$', body, re.S | re.M | re.I):
            definitions[view[1]] = (name, view[2])
    views = {}
    for view, (migration, body) in definitions.items():
        reads = re.findall(r'\b(?:FROM|JOIN)\s+(?:\w+\.)?(\w+)', body, re.I)
        sources = list(dict.fromkeys(r for r in reads if r in tables or r in definitions))
        views[view] = {'migration': migration, 'sources': sources}
    prd = (ROOT / 'docs/01-requirements/prd.md').read_text()
    modules = []
    for line in prd.splitlines():
        found = re.match(r'^- Module (M\d), (Lintel \w+) .*?\bT(\d\d)-T(\d\d)\b', line)
        if found:
            modules.append((found[2], int(found[3]), int(found[4])))
    module_of = {t: next((m for m, low, high in modules if low <= numbers[t] <= high), None) for t in domain}
    # Reconcile post-consolidation module ownership (ADR0041 financial core, ADR0023 upkeep)
    for t, mod in (
        ('credit_use', 'Lintel Ledger'),
        ('credit_refund', 'Lintel Ledger'),
        ('verified_charge_report', 'Lintel Upkeep'),
    ):
        if t in module_of:
            module_of[t] = mod
    return tables, domain, infra, views, module_of, numbers, sorted(sql)[-1][:3]


def parse_composite_pks(dbml_text):
    """Extract composite primary keys declared inside DBML indexes blocks."""
    pks = {}
    current = None
    in_indexes = False
    for line in dbml_text.splitlines():
        table = re.match(r'^Table (\w+) \{', line)
        if table:
            current = table[1]
            in_indexes = False
            continue
        if current is None:
            continue
        stripped = line.strip()
        if stripped == '}' and not in_indexes:
            current = None
            continue
        if stripped.startswith('indexes {'):
            in_indexes = True
            match = re.search(r'\(([^)]+)\)\s*\[pk\]', stripped)
            if match:
                pks[current] = tuple(c.strip() for c in match[1].split(','))
            if stripped.endswith('}'):
                in_indexes = False
            continue
        if in_indexes:
            if stripped == '}':
                in_indexes = False
                continue
            match = re.search(r'\(([^)]+)\)\s*\[pk\]', stripped)
            if match:
                pks[current] = tuple(c.strip() for c in match[1].split(','))
    return pks


def find_dot():
    found = shutil.which('dot')
    if found:
        return found
    candidates = [
        Path('C:/Program Files/Graphviz/bin/dot.exe'),
        Path('C:/Program Files (x86)/Graphviz/bin/dot.exe'),
    ]
    local_app = os.environ.get('LOCALAPPDATA')
    if local_app:
        candidates.extend(sorted(Path(local_app, 'Programs', 'Graphviz').glob('**/bin/dot.exe')))
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    return 'dot'


def quoted(value):
    return '"' + value.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


def render(path, lines):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    subprocess.run([find_dot(), '-Tsvg', str(path), '-o', str(path.with_suffix('.svg'))], check=True)
    ET.parse(path.with_suffix('.svg'))


def model_diagrams():
    tables, domain_list, infra, views, module_of, numbers, last_migration = schema_inventory()
    composite_pks = parse_composite_pks((ROOT / 'docs/02-data/erd.dbml').read_text(encoding='utf-8'))
    domain = set(domain_list)
    unassigned = [t for t in domain_list if module_of[t] is None]
    first, last = min(numbers.values()), max(numbers.values())
    groups = ', '.join(f'{sum(1 for t in domain_list if module_of[t] == m)} {m.split()[-1]}' for m in dict.fromkeys(v for v in module_of.values() if v))
    later = f', {len(unassigned)} T{min(numbers[t] for t in unassigned):02d}-T{max(numbers[t] for t in unassigned):02d} with no PRD module range' if unassigned else ''
    base = ['graph [fontname="Sans", bgcolor="white", pad="0.5", nodesep="0.45", ranksep="0.95", splines=true, overlap=false];',
            'node [fontname="Sans", fontsize=11];', 'edge [fontname="Sans", fontsize=9, color="#607080"];']
    view_names = ', '.join(views)
    logical = ['digraph Logical {', 'rankdir=LR;', *base,
               f'label="Lintel logical ERD | {AS_OF} | 32-table baseline (migrations 001-{last_migration})\\n{len(tables)} tables: {len(domain_list)} domain T{first:02d}-T{last:02d} ({groups}{later}) + {len(infra)} infra; {len(views)} derived views ({view_names}). Blue: Ledger; green: Upkeep; grey: infra. PK underlined; FK endpoints show required/optional and crow foot.";', 'labelloc=t;']
    palette = {'Lintel Ledger': '#00599C', 'Lintel Upkeep': '#446844', None: '#1F6F78'}
    for table, fields in tables.items():
        color = palette[module_of[table]] if table in domain else '#505766'
        table_cpks = composite_pks.get(table, ())
        rows = []
        for field, spec in fields.items():
            is_pk = 'pk' in spec['options'] or field in table_cpks
            name = '<U>' + escape(field) + '</U>' if is_pk else escape(field)
            mark = ' FK' if spec['ref'] else ''
            rows.append(f'<TR><TD ALIGN="LEFT">{name}{mark}</TD><TD ALIGN="LEFT">{escape(spec["type"])} {"?" if spec["nullable"] else "!"}</TD></TR>')
        label = f'<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5"><TR><TD COLSPAN="2" BGCOLOR="{color}"><FONT COLOR="white"><B>{table}</B></FONT></TD></TR>{"".join(rows)}</TABLE>>'
        logical.append(f'{table} [shape=plain, label={label}];')
    for child, fields in tables.items():
        for field, spec in fields.items():
            if not spec['ref']:
                continue
            parent, _ = spec['ref']
            head = 'teeodot' if spec['nullable'] else 'teetee'
            tail = 'teeodot' if 'unique' in spec['options'] else 'crowodot'
            logical.append(f'{parent} -> {child} [dir=both, arrowtail="{head}", arrowhead="{tail}", label={quoted(field)}];')
    for view, info in views.items():
        logical.append(f'{view} [shape=box, style=dashed, label="{view}\\nderived view ({info["migration"][:3]})"];')
        logical.extend(f'{source} -> {view} [style=dashed, arrowhead=none, color="#9AA5B1"];' for source in info['sources'])
    logical.append('}')
    render(ROOT / 'docs/02-data/exports/erd-logical.dot', logical)

    chen = ['graph Chen {', 'rankdir=LR;', *base,
            f'label="Lintel Chen conceptual ERD | {AS_OF} | 32-table baseline (migrations 001-{last_migration})\\n{len(domain_list)} domain entities + dashed v_repair_history view; {len(infra)} infra tables excluded. Double box: weak; diamond-in-box: associative. Double line: total child participation. Key attributes underlined. Other attributes: logical ERD / data dictionary.";', 'labelloc=t;']
    weak = {'bed_space', 'bill_item'}
    associative = {'tenancy', 'bill_item', 'utility_allocation', 'verified_charge', 'verified_charge_report'}
    for table in domain_list:
        title = table.upper() + ('\nassociative' if table in associative else '')
        label = f'<<TABLE BORDER="0"><TR><TD>{table.upper()}</TD></TR><TR><TD><FONT POINT-SIZE="22">&#9671;</FONT> associative</TD></TR></TABLE>>' if table in associative else quoted(title)
        chen.append(f'{table} [shape=box, peripheries={2 if table in weak else 1}, color="#00599C", label={label}];')
        fields = tables[table]
        if table == 'bed_space':
            key = 'space_label'
        elif table == 'bill_item':
            key = 'item_key'
        elif table in composite_pks:
            key = ', '.join(composite_pks[table])
        else:
            key = next((f for f, s in fields.items() if 'pk' in s['options']), next(iter(fields)))
        attribute = f'{table}_key'
        chen.append(f'{attribute} [shape=ellipse, label=<<U>{escape(key)}</U>>]; {table} -- {attribute};')
    number = 0
    for child in domain_list:
        for field, spec in tables[child].items():
            if not spec['ref'] or spec['ref'][0] not in domain:
                continue
            parent = spec['ref'][0]
            number += 1
            rel = f'rel_{number}'
            chen.append(f'{rel} [shape=diamond, color="#CA8A04", label={quoted(field)}];')
            chen.append(f'{parent} -- {rel} [label="1"];')
            total = ', color="#00599C:#00599C"' if not spec['nullable'] else ''
            chen.append(f'{rel} -- {child} [label="{ "0..1" if "unique" in spec["options"] else "N" }"{total}];')
    if 'v_repair_history' not in views:
        raise SystemExit('v_repair_history is not defined in db/migrations')
    if 'upkeep_task' not in domain:
        raise SystemExit('upkeep_task is not defined in domain tables')
    chen.append('v_repair_history [shape=box, style=dashed, label="V_REPAIR_HISTORY\\nderived"]; upkeep_task -- v_repair_history [style=dashed, label="derived"];')
    chen.append('}')
    render(ROOT / 'docs/02-data/exports/erd-chen.dot', chen)
    return {'tables': len(tables), 'domain': len(domain_list), 'infra': len(infra), 'views': len(views), 'relations': number}


def inventory_table():
    """Rewrite the Scripted inventory section of erd-draft.md from the sources."""
    tables, domain, infra, views, module_of, numbers, last_migration = schema_inventory()
    rows = ['| No. | Domain table | Module (PRD range) | Fields | Parent FK links |', '|---|---|---|---|---|']
    for table in domain:
        links = ', '.join(f'{field} -> {spec["ref"][0]}' for field, spec in tables[table].items() if spec['ref']) or '-'
        rows.append(f'| T{numbers[table]:02d} | {table} | {module_of[table] or "not stated"} | {len(tables[table])} | {links} |')
    columns = sum(len(fields) for fields in tables.values())
    fks = sum(bool(spec['ref']) for fields in tables.values() for spec in fields.values())
    view_list = '; '.join(f'{view} (migration {info["migration"][:3]}, reads {", ".join(info["sources"])})' for view, info in views.items())
    unassigned = [t for t in domain if module_of[t] is None]
    body = '\n'.join([
        '## Scripted inventory', '',
        f'Generated by scripts/render_models.py from erd.dbml and db/migrations (001 to {last_migration}); do not edit by hand.', '',
        *rows, '',
        f'{len(domain)} domain tables + {len(infra)} infra ({", ".join(infra)}) = {len(tables)} Table blocks, {columns} columns, {fks} FK links; the CREATE TABLE set of db/migrations matches. '
        f'Derived views ({len(views)}): {view_list}. '
        + (f'The PRD module ranges cover T{min(numbers[t] for t in domain if module_of[t]):02d}-T{max(numbers[t] for t in domain if module_of[t]):02d}; {", ".join(unassigned)} came with later migrations and the PRD states no module range for them. ' if unassigned else '')
        + 'Field, FK and nullability agreement with the dictionary and catalog is checked by scripts/check_baseline.py.', ''])
    path = ROOT / 'docs/02-data/erd-draft.md'
    text = path.read_text()
    start, end = text.index('## Scripted inventory'), text.index('## Notation and participation')
    path.write_text(text[:start] + body + '\n' + text[end:])


def use_cases():
    names = {'UC-01': 'Assign / transfer occupancy', 'UC-02': 'Run billing', 'UC-03': 'Record payment',
             'UC-04': 'Move out / compare condition', 'UC-05': 'Report / resolve damage', 'UC-06': 'Restrict / clear space',
             'UC-07': 'Manage maintenance / history', 'UC-08': 'Read scoped statement / dashboard',
             'UC-02A': 'Allocate utility charge', 'UC-02B': 'Generate statement',
             'UC-04A': 'Compare baseline', 'UC-04B': 'Post verified charge'}
    actors = {'landlord': 'Landlord', 'admin': 'Admin / staff', 'tenant': 'Tenant', 'worker': 'Internal worker'}
    associations = [(a, key) for a in ('landlord', 'admin') for key in list(names)[:8]] + [('tenant', 'UC-05'), ('tenant', 'UC-08'), ('worker', 'UC-02'), ('worker', 'UC-07')]
    fragments = [('UC-02', 'UC-02A', 'include'), ('UC-02', 'UC-02B', 'include'), ('UC-04', 'UC-04A', 'include'), ('UC-04B', 'UC-04', 'extend')]
    dot = ['digraph UseCases {', 'rankdir=LR;', 'graph [fontname="DejaVu Sans", label="Lintel use cases | ' + AS_OF + ' | Authored; not executed", labelloc=t, bgcolor=white];', 'node [fontname="DejaVu Sans"];', 'edge [fontname="DejaVu Sans", fontsize=10];']
    dot += [f'{a} [shape=plaintext, label={quoted(label)}];' for a, label in actors.items()]
    dot += ['subgraph cluster_lintel { label="One Lintel application"; color="#00599C";']
    dot += [f'{quoted(key)} [shape=ellipse, label={quoted(key + chr(10) + title)}];' for key, title in names.items()]
    dot.append('}')
    dot += [f'{a} -> {quoted(key)} [arrowhead=none{", label=\"file own report only\"" if a == "tenant" and key == "UC-05" else ""}];' for a, key in associations]
    dot += [f'{quoted(a)} -> {quoted(b)} [style=dashed, label="<<{kind}>>"];' for a, b, kind in fragments]
    dot.append('}')
    render(ROOT / 'docs/01-requirements/use-case-diagram.dot', dot)

    mxfile = ET.Element('mxfile', host='app.diagrams.net', version='24.7.17')
    diagram = ET.SubElement(mxfile, 'diagram', id='lintel-use-cases', name='Lintel use cases')
    model = ET.SubElement(diagram, 'mxGraphModel', dx='1800', dy='1200', grid='1', page='1', pageWidth='1800', pageHeight='1200')
    root = ET.SubElement(model, 'root')
    ET.SubElement(root, 'mxCell', id='0'); ET.SubElement(root, 'mxCell', id='1', parent='0')
    def vertex(key, value, style, x, y, width, height):
        cell = ET.SubElement(root, 'mxCell', id=key, value=value, style=style, vertex='1', parent='1')
        ET.SubElement(cell, 'mxGeometry', x=str(x), y=str(y), width=str(width), height=str(height), **{'as': 'geometry'})
    vertex('boundary', f'Lintel: one application | {AS_OF} | authored, G1 review pending', 'swimlane;startSize=45;fillColor=#FFFFFF;strokeColor=#00599C;', 320, 40, 1300, 1080)
    for index, (key, title) in enumerate(names.items()):
        vertex(key, key+'\n'+title, 'ellipse;whiteSpace=wrap;html=0;fillColor=#FFFFFF;strokeColor=#00599C;', 420+(index//6)*550, 130+(index%6)*150, 420, 85)
    for index, (key, label) in enumerate(actors.items()):
        vertex(key, label, 'shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=0;', 100, 130+index*230, 90, 120)
    for index, (a, b, kind) in enumerate([(a,b,'association') for a,b in associations]+fragments):
        style = 'endArrow=none;html=0;' if kind=='association' else 'dashed=1;endArrow=open;html=0;'
        cell = ET.SubElement(root, 'mxCell', id=f'edge{index}', value='' if kind=='association' else f'<<{kind}>>', style=style, edge='1', parent='1', source=a, target=b)
        ET.SubElement(cell, 'mxGeometry', relative='1', **{'as': 'geometry'})
    ET.ElementTree(mxfile).write(ROOT/'docs/01-requirements/use-case-diagram.drawio', encoding='utf-8', xml_declaration=True)


def architecture():
    # As of main: no public deployment. One Docker runtime image (ADR0026) runs
    # the API, which serves the built SPA on one origin, and the worker; the
    # local Compose stack adds PostgreSQL 16, migrate and the demo seed.
    # Evidence storage (SR-29) is not built (app/README.md, Upkeep gaps).
    common = ['digraph C4 {', 'rankdir=LR;', 'node [shape=box, style="rounded,filled", fillcolor="#EAF2F8", color="#00599C", fontname="DejaVu Sans"];', 'edge [fontname="DejaVu Sans"];', f'graph [label="Lintel architecture as built on main | {AS_OF} | one Docker image, local Compose stack; no public deployment", labelloc=t, bgcolor=white];']
    render(ROOT/'docs/03-architecture/exports/c4-context.dot', common + ['landlord [label="Landlord"]; admin [label="Admin / staff"]; tenant [label="Tenant: own statements and reports"]; app [label="Lintel: one product\\n(Ledger + Upkeep)"]; db [label="One PostgreSQL 16 schema"]; landlord -> app; admin -> app; tenant -> app; app -> db;', '}'])
    render(ROOT/'docs/03-architecture/exports/c4-containers.dot', common + ['spa [label="Browser SPA (web/)\\nReact 19 + Vite bundle"]; subgraph cluster_image { label="Docker runtime image (ADR0026)"; style="rounded,dashed"; color="#00599C"; fontname="DejaVu Sans"; api [label="API (app/main.ts)\\nHono on Node 22: shared core, Ledger, Upkeep\\nserves the SPA bundle (APP_WEB_ROOT), port 3000"]; worker [label="Worker (app/worker.ts)\\nsession cleanup every 5 minutes"]; } db [label="Single PostgreSQL 16\\nordered SQL migrations, Drizzle mirror"]; evidence [label="Private evidence store (SR-29)\\nnot built", style="rounded,dashed", fillcolor="white", color="#9AA5B1", fontcolor="#505766"]; spa -> api [label="same origin: API serves the bundle\\n(Vite proxies /v1 in development)"]; api -> db [label="scoped transaction"]; worker -> db; api -> evidence [style=dashed, color="#9AA5B1", label="planned"];', '}'])
    steps = ['Assign tenancy + move-in inspection', 'Capture asset baseline; photos optional', 'Keep ongoing reports/repairs', 'Close stay + move-out inspection + final header', 'Compare with matching baseline', 'Classify: no baseline stays undetermined', 'Authorized tenant-caused verification', 'One charge + damage line + audit', 'Hold 4000 = apply 1500 + refund 2500', 'Unfit issue: restrict + history/audit', 'Repair/resolution + explicit clearance']
    damage = ['digraph Damage {', 'rankdir=TB;', f'graph [label="Lintel damage flow | {AS_OF} | authored, not executed", labelloc=t, bgcolor=white];', 'node [shape=box, style="rounded,filled", fillcolor="#EAF2F8", color="#00599C", fontname="DejaVu Sans"];']
    damage += [f's{i} [label={quoted(str(i+1)+". "+step)}];' for i, step in enumerate(steps)]
    damage += [f's{i} -> s{i+1};' for i in range(len(steps)-1)]
    damage.append('}')
    render(ROOT/'docs/02-data/exports/damage-flow.dot', damage)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--as-of', default=AS_OF, help='date printed on every diagram (default: today)')
    AS_OF = parser.parse_args().as_of
    counts = model_diagrams()
    inventory_table()
    use_cases()
    architecture()
    print(f"Rendered as of {AS_OF}: logical {counts['tables']} tables ({counts['domain']} domain + {counts['infra']} infra) + {counts['views']} views; "
          f"Chen {counts['domain']} entities + repair view, {counts['relations']} domain FK relationships; 8 use cases + 4 fragments; 2 C4 views. SVG/XML parsed.")
