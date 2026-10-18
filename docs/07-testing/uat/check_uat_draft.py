"""Check the UAT draft scripts against the live requirement registers.

Reads docs/07-testing/uat/uat-e2e-scripts.md and reports:
- every live BR, every PRD FR and every AC-A/AC-D criterion that no step cites;
- cited IDs that are not live or not known;
- linked test-case IDs that do not appear in test-cases.md, rtm.md,
  test-plan.md or uat-scripts.md (ranges such as X-01..X-04 expand);
- any Actual, Pass, Tester or Date cell that is not blank (the draft must
  carry no results).
With --write it regenerates traceability-proposal.md from the scripts.
It does not execute any test. Exit 1 when a check fails.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
SCRIPTS = HERE / 'uat-e2e-scripts.md'
PROPOSAL = HERE / 'traceability-proposal.md'


def read(rel: str) -> str:
    return (ROOT / rel).read_text()


def registers():
    live = {}
    for line in read('docs/01-requirements/business-rules.md').splitlines():
        if line.startswith('| BR-'):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            live[cells[0]] = (cells[-1].startswith('Live'), cells[1])
    frs = re.findall(r'^- \*\*(FR-\d{3}) ([^*]+)\*\*', read('docs/01-requirements/prd.md'), re.M)
    nfrs = set(re.findall(r'^\| (NFR-[A-Z]+-\d{3}) \|', read('docs/01-requirements/nfr.md'), re.M))
    acs = [f'AC-A{i}' for i in range(1, 7)] + [f'AC-D{i}' for i in range(1, 7)]
    known = set()
    for rel in ('docs/07-testing/test-cases.md', 'docs/01-requirements/rtm.md',
                'docs/07-testing/test-plan.md', 'docs/07-testing/uat-scripts.md'):
        text = read(rel)
        for a, b in re.findall(r'(TC-[A-Z0-9-]+-\d\d)\.\.(TC-[A-Z0-9-]+-\d\d)', text):
            pa, na = a.rsplit('-', 1)
            pb, nb = b.rsplit('-', 1)
            if pa == pb:
                known.update(f'{pa}-{n:02d}' for n in range(int(na), int(nb) + 1))
        known.update(re.findall(r'[A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)+', text))
        known.update(re.findall(r'\bQ\d+[a-z]?\b', text))
    return live, dict(frs), nfrs, acs, known


def parse_steps():
    steps = []
    scenario = None
    for line in SCRIPTS.read_text().splitlines():
        head = re.match(r'^## (UAT-D-\d\d) (.+)$', line)
        if head:
            scenario = (head[1], head[2])
            continue
        if re.match(r'^\| UAT-D-\d\d-\d\d \|', line):
            cells = [c.strip() for c in line.split('|')[1:-1]]
            steps.append({
                'id': cells[0], 'build': cells[1], 'scenario': scenario,
                'reqs': [r.strip() for r in cells[5].split(',') if r.strip()],
                'tcs': [t.strip() for t in cells[6].split(',') if t.strip()],
                'result_cells': cells[7:11], 'ncells': len(cells),
            })
    return steps


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='regenerate traceability-proposal.md')
    args = parser.parse_args()
    live, frs, nfrs, acs, known = registers()
    live_brs = sorted(k for k, (is_live, _) in live.items() if is_live)
    steps = parse_steps()
    errors = []
    cover: dict[str, list[str]] = {}
    for s in steps:
        if s['ncells'] != 11:
            errors.append(f"{s['id']}: expected 11 cells, found {s['ncells']}")
        if any(s['result_cells']):
            errors.append(f"{s['id']}: a result cell is filled; the draft carries no results")
        for r in s['reqs']:
            ok = (r in frs or r in acs or r in nfrs or (r in live and live[r][0]))
            if not ok:
                errors.append(f"{s['id']}: {r} is not a live or known requirement")
            cover.setdefault(r, []).append(s['id'])
        for t in s['tcs']:
            if t not in known:
                errors.append(f"{s['id']}: linked case {t} not found in the testing docs")
    for group, ids in (('BR', live_brs), ('FR', sorted(frs)), ('AC', acs)):
        missing = [i for i in ids if i not in cover]
        if missing:
            errors.append(f'uncovered {group}: {", ".join(missing)}')
    scenarios = sorted({s['scenario'][0] for s in steps})
    not_built = [s['id'] for s in steps if s['build'] != 'Built']
    cited_nfrs = sorted(r for r in cover if r.startswith('NFR-'))
    print(f'scenarios {len(scenarios)}, steps {len(steps)}, not built {len(not_built)}')
    print(f'FR covered {sum(f in cover for f in frs)}/{len(frs)}, '
          f'AC covered {sum(a in cover for a in acs)}/{len(acs)}, '
          f'live BR covered {sum(b in cover for b in live_brs)}/{len(live_brs)}, '
          f'NFR cited {len(cited_nfrs)}/{len(nfrs)}')
    for e in errors:
        print('ERROR', e)
    if args.write and not errors:
        PROPOSAL.write_text(render(steps, cover, frs, acs, live, live_brs, cited_nfrs, nfrs, not_built))
        print(f'wrote {PROPOSAL.relative_to(ROOT)}')
    return 1 if errors else 0


def render(steps, cover, frs, acs, live, live_brs, cited_nfrs, nfrs, not_built) -> str:
    nb = set(not_built)

    def cell(rid):
        ids = cover.get(rid, [])
        built = [i for i in ids if i not in nb]
        blocked = [i for i in ids if i in nb]
        return ', '.join(built) or 'none', ', '.join(blocked) or 'none'

    out = []
    w = out.append
    w('# Lintel UAT Traceability Proposal (draft)\n')
    w('Date: 2026-10-19. Status: DRAFT proposal for the QA lead; nothing here is applied to the [RTM](../../01-requirements/rtm.md), '
      '[test-cases.md](../test-cases.md) or [uat-scripts.md](../uat-scripts.md). It maps each requirement to the draft steps in '
      '[uat-e2e-scripts.md](uat-e2e-scripts.md). No step is executed, so no requirement changes state.\n')
    w('Generated by `python docs/07-testing/uat/check_uat_draft.py --write` from the scripts file and the live registers; '
      'rerun it after any edit to the scripts. Counts below are computed by that script.\n')
    w('## Summary\n')
    w(f'- Steps: {len(steps)} in {len({s["scenario"][0] for s in steps})} scenarios; {len(not_built)} need routes that are not built and are recorded Blocked until they land.')
    w(f'- Functional requirements with at least one step: {sum(f in cover for f in frs)} of {len(frs)}.')
    w(f'- Acceptance criteria A1-A6 and AC-D1..AC-D6 with at least one step: {sum(a in cover for a in acs)} of {len(acs)}.')
    w(f'- Live business rules with at least one step: {sum(b in cover for b in live_brs)} of {len(live_brs)}.')
    w(f'- NFRs cited: {len(cited_nfrs)} of {len(nfrs)} (UAT covers the user-visible NFRs only; the rest stay with the test plan).')
    only_blocked = [r for r in list(frs) + acs + live_brs if r in cover and all(i in nb for i in cover[r])]
    w(f'- Requirements whose only steps are Not built: {", ".join(only_blocked) or "none"}.\n')
    w('## Proposed changes for the QA lead to consider\n')
    w('1. Register the UAT-D steps (or the subset accepted) in uat-scripts.md, either as new UAT-NN scenarios after UAT-15 or under a separate draft table, so the RTM can cite them.')
    w('2. Add the accepted step IDs to the RTM Test IDs column of each row listed below, next to the existing aliases; RTM state stays as is until a run is recorded under evidence/.')
    w('3. Where a step cites no existing case (blank Linked test cases cell), decide whether it needs a TC ID. Any new ID should embed its parent (for example a `TC-FR-NNN-UAT-NN` family, unused today) and must not reuse a taken ID.')
    w('4. Keep the Not built steps as Blocked until their routes land: billing run engine, transfer, restriction and clearance writes, maintenance schedule and task writes, the reminder worker.\n')
    w('## Functional requirements to UAT steps\n')
    w('| Requirement | Statement (PRD heading) | Built steps | Not built steps |')
    w('|---|---|---|---|')
    for f in sorted(frs):
        a, b = cell(f)
        w(f'| {f} | {frs[f].strip()} | {a} | {b} |')
    w('\n## Acceptance criteria to UAT steps\n')
    w('| Criterion | Built steps | Not built steps |')
    w('|---|---|---|')
    for ac in acs:
        a, b = cell(ac)
        w(f'| {ac} | {a} | {b} |')
    w('\n## Live business rules to UAT steps\n')
    w('| Business rule | Parent requirements (register) | Built steps | Not built steps |')
    w('|---|---|---|---|')
    for br in live_brs:
        a, b = cell(br)
        w(f'| {br} | {live[br][1]} | {a} | {b} |')
    w('\n## NFRs cited by UAT steps\n')
    w('| NFR | Built steps | Not built steps |')
    w('|---|---|---|')
    for n in cited_nfrs:
        a, b = cell(n)
        w(f'| {n} | {a} | {b} |')
    w('\n## Steps with no existing test case\n')
    w('| Step ID | Requirements |')
    w('|---|---|')
    for s in steps:
        if not s['tcs']:
            w(f"| {s['id']} | {', '.join(s['reqs'])} |")
    w('')
    return '\n'.join(out)


if __name__ == '__main__':
    raise SystemExit(main())
