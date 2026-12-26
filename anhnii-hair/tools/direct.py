#!/usr/bin/env python3
"""Тайзны заавар (story/direct.txt)-ыг game/data/season1.json-д оруулна.

Мөр бүр:  ҮЗЭГДЭЛ | БАЙРЛАЛ | үйлдэл; үйлдэл
  БАЙРЛАЛ: өгүүлбэрийн хэсэг (тэр мөрийн ӨМНӨ оруулна), @start (эхний loc/music/show-ийн дараа),
           @end (go/сонголт/төгсгөлийн өмнө), @show (show-ийн дүрүүдийг солино: үйлдлийн оронд дүрүүдийн id)
Дахин ажиллуулахад өмнөх заавраа хасаад шинээр оруулна (жагсаасан үзэгдлүүдэд).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from parse import CUE_VERBS, CUE_ITEMS

ROOT = os.path.join(os.path.dirname(__file__), '..')
DATA = os.path.join(ROOT, 'game', 'data', 'season1.json')
SRC = os.path.join(ROOT, 'story', 'direct.txt')
d = json.load(open(DATA, encoding='utf-8'))
rules, errors = [], []
for n, line in enumerate(open(SRC, encoding='utf-8'), 1):
    line = line.strip()
    if not line or line.startswith('#'): continue
    parts = [p.strip() for p in line.split('|')]
    if len(parts) != 3: errors.append(f'{n}: 3 хэсэгтэй байх ёстой'); continue
    sc, at, acts = parts
    if sc not in d['scenes']: errors.append(f'{n}: үзэгдэл алга {sc}'); continue
    if at == '@show': rules.append((sc, at, acts.split())); continue
    cues = []
    for a in acts.split(';'):
        w = a.split()
        if not w: continue
        if w[0] not in CUE_VERBS: errors.append(f'{n}: үл мэдэх үйлдэл {w[0]}'); continue
        if w[0] in ('prop', 'drop') and len(w) > 2 and w[2] not in CUE_ITEMS: errors.append(f'{n}: үл мэдэх эд {w[2]}'); continue
        cues.append(['cue'] + w)
    rules.append((sc, at, cues))
if errors: print('\n'.join(errors)); sys.exit(1)

touched = {r[0] for r in rules}
for sc in touched: d['scenes'][sc] = [o for o in d['scenes'][sc] if o[0] != 'cue']
TEXT = ('n', 'th', 'say', 'chat')
txt = lambda o: o[2] if o[0] in ('say', 'chat') else o[1]
count = 0
for sc, at, cues in rules:
    ops = d['scenes'][sc]
    if at == '@show':
        i = next((k for k, o in enumerate(ops) if o[0] == 'show'), None)
        if i is None: print(f'! {sc}: show алга'); continue
        ops[i] = ['show'] + cues; continue
    if at == '@start':
        i = 0
        while i < len(ops) and ops[i][0] in ('loc', 'music', 'show', 'flag'): i += 1
    elif at == '@end':
        i = len(ops)
        while i > 0 and ops[i - 1][0] in ('go', 'ch', 'endch', 'if'): i -= 1
    else:
        i = next((k for k, o in enumerate(ops) if o[0] in TEXT and at in txt(o)), None)
        if i is None: print(f'! {sc}: «{at}» олдсонгүй'); sys.exit(1)
    ops[i:i] = [list(c) for c in cues]; count += len(cues)
json.dump(d, open(DATA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'тайзны заавар: {count} үйлдэл, {len(touched)} үзэгдэл')
