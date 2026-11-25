"""Writes the plan lines of BLUEPRINT.md from gen/plans.txt ("R3.5 | plan text", one per line). Keeps a plan already
written unless plans.txt names the rule. Run from the build folder."""
import re

plans = {}
for ln in open('gen/plans.txt', encoding='utf8'):
    if '|' in ln and ln.strip() and not ln.startswith('#'):
        k, v = ln.split('|', 1)
        plans[k.strip()] = v.strip()
out, cur, used = [], None, set()
for ln in open('BLUEPRINT.md', encoding='utf8').read().split('\n'):
    m = re.match(r'- \[[ x]\] (R[\w.]+) ', ln)
    if m:
        cur = m.group(1)
    elif cur and ln.startswith('  plan:') and cur in plans:
        ln = '  plan: ' + plans[cur]; used.add(cur); cur = None
    out.append(ln)
open('BLUEPRINT.md', 'w', encoding='utf8').write('\n'.join(out))
print('filled', len(used), 'unknown:', sorted(set(plans) - used))
