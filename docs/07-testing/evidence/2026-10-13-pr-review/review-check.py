"""Reproduce this review's PM/source-route/XML/hygiene observations only."""
from pathlib import Path
import json
import re
import subprocess
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[4]


def rows(name, pattern):
    return [[cell.strip() for cell in line.split('|')[1:-1]]
            for line in (root / name).read_text().splitlines()
            if re.match(pattern, line)]


def git(*args):
    return subprocess.check_output(['git', *args], cwd=root, text=True).strip()


wbs = rows('docs/00-pm/wbs-schedule.md', r'^\| \d+\.\d+ \|')
groups = [row for row in wbs if row[0].endswith('.0')]
leaves = [row for row in wbs if not row[0].endswith('.0')]
effort = sum(float(row[4]) for row in leaves)
assert (len(groups), len(leaves), effort) == (10, 37, 64.5)
raci = rows('docs/00-pm/raci.md', r'^\| (?!Activity\b)(?!---)[A-Za-z]')
assert len(raci) == 12
assert all(row[1] in ['Carl Kristian Ortiz', 'Alfonso Leon Paulo'] for row in raci)
risks = rows('docs/00-pm/risk-register.md', r'^\| RK\d+ \|')
assert len(risks) == 13
assert all(1 <= int(row[2]) <= 5 and 1 <= int(row[3]) <= 5 and row[4] for row in risks)
xml = [path for path in (root / 'docs').rglob('*')
       if path.suffix in ['.svg', '.drawio'] and 'reference' not in path.parts]
for path in xml:
    ET.parse(path)
reference = (root / 'docs/reference/planning-snapshot/consolidation/C03-contracts.md').read_text()
section = reference.split('### 2.2', 1)[1].split('### 2.3', 1)[0]
baseline = set(re.findall(r'^\| (GET|POST|PATCH|DELETE|PUT) \| `([^`]+)`', section, re.M))
manifest = json.loads((root / 'contracts/routes.json').read_text())
current = {(route['method'], route['path']) for route in manifest['routes']}
assert len(baseline) == 50
assert baseline <= current, sorted(baseline - current)
touched = set(git('diff', '--name-only', '230d76c').splitlines())
touched.update(git('ls-files', '--others', '--exclude-standard').splitlines())
assert not any(name.startswith('docs/reference/') for name in touched)
forbidden = [name for name in touched
             if {'node_modules', 'dist', '.agents', 'build', 'pgdata', 'backups'} & set(Path(name).parts)
             or Path(name).name in ['.env', 'MEMORY.md', 'JOURNAL.md']]
assert not forbidden, forbidden
subprocess.run(['git', 'diff', '--check', '230d76c'], cwd=root, check=True)
result = {
    'source_commit': git('rev-parse', 'HEAD'),
    'pm': {'groups': len(groups), 'leaves': len(leaves), 'effort_half_days': effort,
           'raci_rows': len(raci), 'one_named_accountable_per_row': True,
           'risk_scores': {row[0]: int(row[2]) * int(row[3]) for row in risks}},
    'diagrams': {'parsed_xml_artifacts': len(xml), 'errors': []},
    'source_routes': {'baseline_pairs': len(baseline), 'current_pairs': len(current), 'missing': []},
    'hygiene': {'forbidden_changes': forbidden, 'frozen_reference_changes': [],
                'full_base_diff_check': 'PASS'},
    'passed': True,
}
print(json.dumps(result, indent=2))
