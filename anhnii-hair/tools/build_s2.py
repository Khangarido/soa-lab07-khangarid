#!/usr/bin/env python3
"""2–3-р улирлын бүлгүүдийг (story/s2c11..20.txt, s3c21..30.txt) тоглоомын data/season1.json-д нэгтгэнэ.

1-р улирлын үзэгдлүүдэд гараар оруулсан драмын эффект байдаг тул тэдгээрийг дахин үүсгэхгүй,
зөвхөн 2-р улирлаас хойшх бүлгүүдийг солино/нэмнэ. Романтик мөчүүдэд драмын эффект автоматаар нэмнэ.

Ашиглах: python3 tools/build_s2.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from parse import parse

ROOT = os.path.join(os.path.dirname(__file__), '..')
DATA = os.path.join(ROOT, 'game', 'data', 'season1.json')
files = [os.path.join(ROOT, 'story', f's2c{n}.txt') for n in range(11, 21)] + [os.path.join(ROOT, 'story', f's3c{n}.txt') for n in range(21, 31)]
files = [f for f in files if os.path.exists(f)]
s2, fixes, errors, warn = parse(files)
if errors:
    print('\n'.join(errors)); sys.exit(1)

BOYS = {'temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul'}
# Түлхүүр үг → драмын төрөл (эхэнд таарсан нь)
RULES = [(r'хацар.{0,30}үнс|үнс.{0,30}хацар', 'cheektouch'), (r'тэвр', 'stare'), (r'гар.{0,20}(атга|барь|хөтл)', 'handhold'),
         (r'хацар.{0,20}хүр', 'cheektouch'), (r'толгой.{0,20}ил', 'headpat'), (r'шүхэр', 'umbrella')]


def add_drama(sid, ops):
    if any(o[0] == 'drama' for o in ops): return False
    text = ' '.join(o[2] if o[0] == 'say' else o[1] for o in ops if o[0] in ('n', 'say') and isinstance(o[1], str))
    who = [o[1] for o in ops if o[0] == 'say' and o[1] in BOYS]
    if not who: return False
    for pat, kind in RULES:
        if re.search(pat, text, re.I):
            # эхний мөрийн (flag/music/loc/cast) дараа эхэлж, go/choice/end-ийн өмнө дуусна
            i = 0
            while i < len(ops) and ops[i][0] in ('flag', 'music', 'loc', 'show', 'outfit'): i += 1
            j = len(ops)
            while j > 0 and ops[j - 1][0] in ('go', 'ch', 'endch', 'if'): j -= 1
            if j <= i: return False
            ops.insert(j, ['drama', 'end'])
            ops.insert(i, ['drama', kind, 'me', who[0]])
            return True
    return False


PRI = {'cheektouch': 0, 'handhold': 1, 'headpat': 2, 'umbrella': 2, 'stare': 3}
cand = {}
for sid, ops in s2['scenes'].items():
    trial = [list(o) for o in ops]
    if add_drama(sid, trial):
        kind = next(o[1] for o in trial if o[0] == 'drama')
        cand.setdefault(sid.split('_')[0], []).append((PRI[kind], sid))
added = []
for ch, lst in cand.items():
    for _, sid in sorted(lst)[:2]:  # бүлэг бүрт хамгийн ихдээ 2 драм
        add_drama(sid, s2['scenes'][sid]); added.append(sid)
d = json.load(open(DATA, encoding='utf-8'))
d['chapters'] = [c for c in d['chapters'] if c['season'] == 1] + s2['chapters']
d['scenes'] = {k: v for k, v in d['scenes'].items() if k.startswith('s1c')}
d['scenes'].update(s2['scenes'])
json.dump(d, open(DATA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for c in s2['chapters']:
    print(f"S{c['season']} Б{c['ch']} «{c['title']}»: {c['lines']} мөр, {c['choices']} сонголт, {c['gems']} 💎")
print('драм нэмсэн:', len(added), added)
print('нийт бүлэг:', len(d['chapters']), 'үзэгдэл:', len(d['scenes']))
