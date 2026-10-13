"""Render the live model and actor diagrams with Graphviz; no application code."""
from html import escape
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

from check_baseline import parse_dbml

ROOT = Path(__file__).resolve().parents[1]


def quoted(value):
    return '"' + value.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


def render(path, lines):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('\n'.join(lines) + '\n')
    subprocess.run(['dot', '-Tsvg', str(path), '-o', str(path.with_suffix('.svg'))], check=True)
    ET.parse(path.with_suffix('.svg'))


def model_diagrams():
    tables = parse_dbml((ROOT / 'docs/02-data/erd.dbml').read_text())
    names = list(tables)
    domain = set(names[:25])
    base = ['graph [fontname="DejaVu Sans", bgcolor="white", pad="0.4", nodesep="0.35", ranksep="0.8"];',
            'node [fontname="DejaVu Sans", fontsize=11];', 'edge [fontname="DejaVu Sans", fontsize=9, color="#607080"];']
    logical = ['digraph Logical {', 'rankdir=LR;', *base,
               'label="Lintel logical ERD | 2026-10-13 | Authored, G1 review pending\\n25 domain + 5 infra tables; 3 derived views. PK underlined; FK endpoints show required/optional and crow foot. Full live fields.";', 'labelloc=t;']
    for index, (table, fields) in enumerate(tables.items()):
        color = '#00599C' if index < 16 else '#446844' if index < 25 else '#505766'
        rows = []
        for field, spec in fields.items():
            name = '<U>' + escape(field) + '</U>' if 'pk' in spec['options'] else escape(field)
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
    for view, parent in [('v_bill_paid', 'bill'), ('v_tenant_balance', 'tenancy'), ('v_repair_history', 'repair')]:
        logical.append(f'{view} [shape=box, style=dashed, label="{view}\\nderived view"]; {parent} -> {view} [style=dashed, arrowhead=none];')
    logical.append('}')
    render(ROOT / 'docs/02-data/exports/erd-logical.dot', logical)

    chen = ['graph Chen {', 'rankdir=LR;', *base,
            'label="Lintel Chen conceptual ERD | 2026-10-13 | Authored, G1 review pending\\n25 domain entities + dashed repair-history view; infra excluded. Double box: weak; diamond-in-box: associative. Double line: total child participation. Key attributes underlined. Other attributes: logical sheet/dictionary.";', 'labelloc=t;']
    weak = {'bed_space', 'bill_item'}
    associative = {'tenancy', 'bill_item', 'utility_allocation', 'verified_charge'}
    for table in names[:25]:
        title = table.upper() + ('\nassociative' if table in associative else '')
        label = f'<<TABLE BORDER="0"><TR><TD>{table.upper()}</TD></TR><TR><TD><FONT POINT-SIZE="22">&#9671;</FONT> associative</TD></TR></TABLE>>' if table in associative else quoted(title)
        chen.append(f'{table} [shape=box, peripheries={2 if table in weak else 1}, color="#00599C", label={label}];')
        fields = tables[table]
        key = 'space_label' if table == 'bed_space' else 'item_key' if table == 'bill_item' else next(iter(fields))
        attribute = f'{table}_key'
        chen.append(f'{attribute} [shape=ellipse, label=<<U>{escape(key)}</U>>]; {table} -- {attribute};')
    number = 0
    for child in names[:25]:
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
    chen.append('v_repair_history [shape=box, style=dashed, label="V_REPAIR_HISTORY\\nderived"]; repair -- v_repair_history [style=dashed, label="derived"];')
    chen.append('}')
    render(ROOT / 'docs/02-data/exports/erd-chen.dot', chen)
    return len(tables), number


def use_cases():
    names = {'UC-01': 'Assign / transfer occupancy', 'UC-02': 'Run billing', 'UC-03': 'Record payment',
             'UC-04': 'Move out / compare condition', 'UC-05': 'Report / resolve damage', 'UC-06': 'Restrict / clear space',
             'UC-07': 'Manage maintenance / history', 'UC-08': 'Read scoped statement / dashboard',
             'UC-02A': 'Allocate utility charge', 'UC-02B': 'Generate statement',
             'UC-04A': 'Compare baseline', 'UC-04B': 'Post verified charge'}
    actors = {'landlord': 'Landlord', 'admin': 'Admin / staff', 'tenant': 'Tenant', 'worker': 'Internal worker'}
    associations = [(a, key) for a in ('landlord', 'admin') for key in list(names)[:8]] + [('tenant', 'UC-05'), ('tenant', 'UC-08'), ('worker', 'UC-02'), ('worker', 'UC-07')]
    fragments = [('UC-02', 'UC-02A', 'include'), ('UC-02', 'UC-02B', 'include'), ('UC-04', 'UC-04A', 'include'), ('UC-04B', 'UC-04', 'extend')]
    dot = ['digraph UseCases {', 'rankdir=LR;', 'graph [fontname="DejaVu Sans", label="Lintel use cases | 2026-10-13 | Authored; not executed", labelloc=t, bgcolor=white];', 'node [fontname="DejaVu Sans"];', 'edge [fontname="DejaVu Sans", fontsize=10];']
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
    vertex('boundary', 'Lintel: one application | 2026-10-13 | authored, G1 review pending', 'swimlane;startSize=45;fillColor=#FFFFFF;strokeColor=#00599C;', 320, 40, 1300, 1080)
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
    common = ['digraph C4 {', 'rankdir=LR;', 'node [shape=box, style="rounded,filled", fillcolor="#EAF2F8", color="#00599C", fontname="DejaVu Sans"];', 'edge [fontname="DejaVu Sans"];', 'graph [label="Lintel target architecture | 2026-10-13 | not deployed", labelloc=t, bgcolor=white];']
    render(ROOT/'docs/03-architecture/exports/c4-context.dot', common + ['landlord [label="Landlord"]; admin [label="Admin / staff"]; tenant [label="Tenant"]; app [label="Lintel: one product"]; db [label="One PostgreSQL 16 schema"]; landlord -> app; admin -> app; tenant -> app; app -> db;', '}'])
    render(ROOT/'docs/03-architecture/exports/c4-containers.dot', common + ['spa [label="React browser SPA"]; api [label="Hono API: Ledger, Upkeep, shared core"]; worker [label="Internal worker"]; db [label="Single PostgreSQL 16"]; evidence [label="Private evidence root"]; spa -> api [label="same-origin session HTTP"]; api -> db [label="scoped transaction"]; worker -> db; api -> evidence [label="scoped opaque refs"];', '}'])
    steps = ['Assign tenancy + move-in inspection', 'Capture asset baseline; photos optional', 'Keep ongoing reports/repairs', 'Close stay + move-out inspection + final header', 'Compare with matching baseline', 'Classify: no baseline stays undetermined', 'Authorized tenant-caused verification', 'One charge + damage line + audit', 'Hold 4000 = apply 1500 + refund 2500', 'Unfit issue: restrict + history/audit', 'Repair/resolution + explicit clearance']
    damage = ['digraph Damage {', 'rankdir=TB;', 'graph [label="Lintel damage flow | 2026-10-13 | authored, not executed", labelloc=t, bgcolor=white];', 'node [shape=box, style="rounded,filled", fillcolor="#EAF2F8", color="#00599C", fontname="DejaVu Sans"];']
    damage += [f's{i} [label={quoted(str(i+1)+". "+step)}];' for i, step in enumerate(steps)]
    damage += [f's{i} -> s{i+1};' for i in range(len(steps)-1)]
    damage.append('}')
    render(ROOT/'docs/02-data/exports/damage-flow.dot', damage)


if __name__ == '__main__':
    tables, relations = model_diagrams()
    use_cases()
    architecture()
    print(f'Rendered: logical {tables} tables + 3 views; Chen 25 entities + repair view, {relations} domain FK relationships; 8 use cases + 4 fragments; 2 C4 views. SVG/XML parsed.')
