"""Check live document/model consistency. This does not apply or test SQL."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import re
import subprocess


def parse_dbml(text: str) -> dict:
    tables = {}
    current = None
    for line in text.splitlines():
        match = re.match(r'^Table (\w+) \{', line)
        if match:
            current = match[1]
            if current in tables:
                raise ValueError(f'duplicate DBML table {current}')
            tables[current] = {}
            continue
        if line == '}':
            current = None
        if current is None or line.lstrip().startswith(('//', 'indexes')):
            continue
        field = re.match(r'^  (\w+) ([\w(),\[\]]+)(?: (\[.*\]))?$', line)
        if field:
            name, kind, options = field[1], field[2], field[3] or ''
            if name in tables[current]:
                raise ValueError(f'duplicate DBML column {current}.{name}')
            ref = re.search(r'ref: > (\w+)\.(\w+)', options)
            tables[current][name] = {
                'type': kind,
                'nullable': not ('not null' in options or re.search(r'\bpk\b', options)),
                'ref': tuple(ref.groups()) if ref else None,
                'options': options,
            }
    return tables


def parse_dictionary(text: str) -> dict:
    tables = {}
    current = None
    for line in text.splitlines():
        heading = re.match(r'^#{2,3} (?:T\d\d|I\d\d) (\w+) - ', line)
        if heading:
            current = heading[1]
            if current in tables:
                raise ValueError(f'duplicate dictionary table {current}')
            tables[current] = {}
            continue
        if current and line.startswith('| '):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            if len(cells) == 6 and re.fullmatch(r'\w+', cells[0]) and cells[2] in ('YES', 'NO'):
                if cells[0] in tables[current]:
                    raise ValueError(f'duplicate dictionary column {current}.{cells[0]}')
                tables[current][cells[0]] = {'type': cells[1], 'nullable': cells[2] == 'YES'}
    return tables


def validate_model(dbml: str, dictionary: str, catalog: str) -> list[str]:
    try:
        tables, docs = parse_dbml(dbml), parse_dictionary(dictionary)
    except ValueError as exc:
        return [str(exc)]
    errors = []
    for table in sorted(tables.keys() | docs.keys()):
        if table not in tables or table not in docs:
            errors.append(f'table inventory mismatch {table}')
            continue
        for column in sorted(tables[table].keys() | docs[table].keys()):
            key = f'{table}.{column}'
            if column not in tables[table] or column not in docs[table]:
                errors.append(f'column inventory mismatch {key}')
                continue
            model, doc = tables[table][column], docs[table][column]
            if model['type'] != doc['type']:
                errors.append(f'type mismatch {key}: {model["type"]} / {doc["type"]}')
            if model['nullable'] != doc['nullable']:
                errors.append(f'nullability mismatch {key}')
            if model['ref']:
                parent, field = model['ref']
                if parent not in tables or field not in tables[parent]:
                    errors.append(f'unknown FK target {parent}.{field} from {key}')
                elif model['type'] != tables[parent][field]['type']:
                    errors.append(f'FK type mismatch {key} -> {parent}.{field}')
    names = set()
    catalog_fks = set()
    for line in catalog.splitlines():
        if not re.match(r'^\| (?:pk_|fk_|uq_|ck_|ex_)', line):
            continue
        cells = [c.strip() for c in line.split('|')[1:-1]]
        if len(cells) != 9:
            errors.append(f'malformed catalog row {line[:80]}')
            continue
        name, kind, table, migration, columns, target = cells[:6]
        if name in names:
            errors.append(f'duplicate catalog name {name}')
        names.add(name)
        if table not in tables:
            errors.append(f'unknown catalog table {table}')
            continue
        for column in columns.split(','):
            column = column.strip()
            if re.fullmatch(r'\w+', column) and column not in tables[table]:
                errors.append(f'unknown catalog column {table}.{column}')
        if not re.fullmatch(r'00[1-9]|01[0-9]|02[01]', migration):
            errors.append(f'invalid migration placement {name}: {migration}')
        if kind == 'FK':
            catalog_fks.add((table, columns, target))
            match = re.fullmatch(r'(\w+)\.(\w+)', target)
            if not match or match[1] not in tables or match[2] not in tables[match[1]]:
                errors.append(f'unknown catalog FK target {target}')
    if catalog:
        for table, fields in tables.items():
            for name, field in fields.items():
                if field['ref'] and (table, name, '.'.join(field['ref'])) not in catalog_fks:
                    errors.append(f'missing catalog FK {table}.{name} -> {".".join(field["ref"])}')
    return errors


def validate_requirements(prd: str, rtm: str) -> list[str]:
    required = set(re.findall(r'^- \*\*(FR-\d{3})\b', prd, re.M))
    rows = {}
    errors = []
    for line in rtm.splitlines():
        if not re.match(r'^\| FR-\d{3} \|', line):
            continue
        cells = [c.strip() for c in line.split('|')[1:-1]]
        if len(cells) != 10:
            errors.append(f'malformed RTM row {line[:50]}')
            continue
        req = cells[0]
        if req in rows:
            errors.append(f'duplicate RTM row {req}')
        rows[req] = cells
        if not cells[9] or 'TBD' in cells[9]:
            errors.append(f'missing owner {req}')
        if cells[3] not in ('Must', 'Should', 'Could', "Won't"):
            errors.append(f'missing priority {req}')
        if not cells[7] or cells[7].startswith('none'):
            errors.append(f'missing test specification {req}')
    errors.extend(f'missing RTM row {req}' for req in sorted(required - rows.keys()))
    errors.extend(f'unknown PRD requirement {req}' for req in sorted(rows.keys() - required))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence', type=Path)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    read = lambda name: (root / name).read_text()
    dbml, dictionary, catalog = (read(f'docs/02-data/{name}') for name in ('erd.dbml', 'data-dictionary.md', 'constraints-index.md'))
    prd, rtm = (read(f'docs/01-requirements/{name}') for name in ('prd.md', 'rtm.md'))
    errors = validate_model(dbml, dictionary, catalog) + validate_requirements(prd, rtm)
    br_register = read('docs/01-requirements/business-rules.md')
    live_brs = {}
    for line in br_register.splitlines():
        if re.match(r'^\| BR-', line):
            cells = [cell.strip() for cell in line.split('|')[1:-1]]
            if cells[-1].startswith('Live'):
                live_brs[cells[0]] = cells[2]
    linked_brs = set()
    for line in rtm.splitlines():
        if re.match(r'^\| FR-\d{3} \|', line):
            linked_brs.update(re.findall(r'BR-[A-Z]+-\d{2}', line))
    for rule, parents in live_brs.items():
        if re.search(r'FR-\d{3}', parents) and rule not in linked_brs:
            errors.append(f'unlinked live business rule {rule}')
    effort = re.findall(r'^\| (FR-\d{3}) \| (Must|Should|Could) \| ([\d.]+) \|', prd, re.M)
    total = sum(float(row[2]) for row in effort)
    must = sum(float(row[2]) for row in effort if row[1] == 'Must')
    if not total or must / total > .60:
        errors.append('functional Must effort exceeds 60 percent or is unspecified')
    live_docs = list((root / 'docs').rglob('*.md'))
    checked = 0
    for path in live_docs:
        if 'reference' in path.relative_to(root).parts:
            continue
        checked += 1
        body = path.read_text()
        if '\u2014' in body:
            errors.append(f'em dash in {path.relative_to(root)}')
        for href in re.findall(r'\[[^\]]+\]\(([^)]+)\)', body):
            if href.startswith(('https:', 'http:', '#', 'app:')):
                continue
            if not (path.parent / href.split('#')[0]).exists():
                errors.append(f'broken link {path.relative_to(root)} -> {href}')
    touched = subprocess.check_output(['git', 'diff', '--name-only', 'origin/main'], cwd=root, text=True).splitlines()
    if any(name.startswith('docs/reference/') for name in touched):
        errors.append('frozen reference file changed')
    tables = parse_dbml(dbml)
    domain = len(re.findall(r'^// T\d\d$', dbml, re.M))
    metrics = {
        'tables': len(tables), 'domain_tables': domain, 'infra_tables': len(tables) - domain,
        'columns': sum(len(t) for t in tables.values()),
        'foreign_keys': sum(bool(c['ref']) for t in tables.values() for c in t.values()),
        'catalog_rows': len(re.findall(r'^\| (?:pk_|fk_|uq_|ck_|ex_)', catalog, re.M)),
        'functional_requirements': len(re.findall(r'^\| FR-\d{3} \|', rtm, re.M)),
        'live_business_rules': len(live_brs), 'linked_business_rules': len(linked_brs),
        'functional_must_effort': must, 'functional_total_effort': total,
        'must_percent': round(100 * must / total, 2) if total else None,
        'live_markdown_files': checked,
    }
    result = {'check': 'document-model consistency only', 'metrics': metrics,
              'errors': errors, 'passed': not errors,
              'database_tests': 'not executed', 'G1': 'review and sign-off not recorded'}
    output = json.dumps(result, indent=2) + '\n'
    if args.evidence:
        target = root / args.evidence
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(output)
    print(output, end='')
    return bool(errors)


if __name__ == '__main__':
    raise SystemExit(main())
