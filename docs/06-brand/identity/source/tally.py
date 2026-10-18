"""Recompute the 2026-10-18 tournament scores from data/tournament-ballots.json.

Scoring is a Borda count: in a ranking of n items, first place gets n points
and last place 1. Round 1 ranks the top 10 marks and top 6 palettes, round 2
the top 12 combinations, round 3 each group of 3, and the final all 8.
Ties in the final were broken by how many judges put the combination in
their final three. Run: python3 tally.py
"""
import json, os
from collections import Counter
from paths import HERE

data = json.load(open(os.path.join(HERE, "..", "data", "tournament-ballots.json")))
R = data["rounds"]


def borda(rankings):
    score = Counter()
    for ranking in rankings:
        for i, item in enumerate(ranking):
            score[item] += len(ranking) - i
    return score


def show(title, score, keep=None):
    print(f"\n{title}")
    for i, (item, pts) in enumerate(sorted(score.items(), key=lambda kv: (-kv[1], kv[0]))):
        mark = "" if keep is None else ("  advances" if i < keep else "  out")
        print(f"  {item:<14}{pts:>4}{mark}")


r1_marks = borda(b["logos_ranked"] for b in R["r1"])
r1_pals = borda(b["palettes_ranked"] for b in R["r1"])
show("Round 1 marks (top 8 advance)", r1_marks, 8)
show("Round 1 palettes (top 5 advance)", r1_pals, 5)
show("Round 2 combinations (top 12 advance)", borda(b["ranked"] for b in R["r2"]), 12)
print("\nRound 3 groups (2 of 3 advance)")
for g, members in R["r3_groups"].items():
    s = borda(b[g] for b in R["r3"])
    print(f"  Group {g}: " + ", ".join(f"{m} {s[m]}" for m in sorted(members, key=lambda m: -s[m])))
final = borda(b["ranked"] for b in R["r4"])
votes = Counter(c for b in R["r4"] for c in b["final_three"])
print("\nFinal (Borda, then final-three votes)")
for c in sorted(final, key=lambda c: (-final[c], -votes[c])):
    print(f"  {c:<14}{final[c]:>4}   final-three votes {votes[c]}")
