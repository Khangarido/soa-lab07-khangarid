#!/usr/bin/env python3
"""«Анхны хайр» зохиолын текстийг тоглоомын JSON болгож, алдааг шалгана.

Ашиглах: python3 parse.py story/s1c1.txt [story/s1c2.txt ...] --out story.json

ChatGPT-ээс хуулахад {НЭР} ихэвчлэн устдаг тул түүнийг сэргээнэ:
  ": текст"        -> гол дүрийн яриа
  "* үйл үг..."    -> "* {НЭР} үйл үг..."
  " -ийн", "Би ." г.м. -> {НЭР}
"""
import json, re, sys
CUE_VERBS = ['walk', 'stop', 'prop', 'drop', 'enter', 'exit', 'hide', 'bump', 'spill', 'wipe', 'clean', 'cam']
CUE_ITEMS = ['cup', 'bag', 'letter', 'flowers', 'umbrella']

NAME = '{НЭР}'
LOCS = {'gate', 'class', 'hall', 'roof', 'library', 'gym', 'cafeteria', 'music', 'council', 'bedroom', 'kitchen',
        'park', 'cafe', 'street', 'busstop', 'rink', 'festival', 'stage', 'erdenet'}
TIMES = {'day', 'dusk', 'night', 'rain', 'snow'}
EXPR = {'neutral', 'happy', 'sad', 'angry', 'surprised', 'shy', 'smirk'}
POSE = {'idle', 'cross', 'wave', 'point', 'phone', 'guitar', 'think', 'pocket'}
MUSIC = {'calm', 'happy', 'sad', 'tense', 'romantic', 'fun', 'none'}
STATS = {'temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul', 'confident', 'kind', 'funny', 'enkhjin', 'eej'}
SPEAKERS = {'ЭНХЖИН': 'enkhjin', 'ТЭМҮҮЛЭН': 'temuulen', 'БИЛГҮҮН': 'bilguun', 'ХАНГАЙ': 'khangai', 'ИРМҮҮН': 'irmuun',
            'САРУУЛ': 'saruul', 'НОМИН': 'nomin', 'ЭЭЖ': 'eej', 'ОЮУН БАГШ': 'teacher', 'ДҮҮ': 'duu', 'АМИНА': 'amina', 'НАНДИН': 'nandin', 'БОЛД': 'bold', 'ОЧИР': 'ochir',
            NAME: 'me'}
SUFFIX = r'(-?(?:ийн|ын|ийг|ыг|тэй|тай|той|ээс|аас|оос|өөс|д|т|ыхаа|ийхээ|руу|рүү))'


def fix_name(text, fixes, where):
    orig = text
    # " -ийн" / "-ийн" эхэнд
    text = re.sub(r'(^|\s)-(ийн|ын|ийг|ыг|тэй|тай|той|ээс|аас|д|т|руу|рүү)\b', lambda m: m.group(1) + NAME + '-' + m.group(2), text)
    text = re.sub(r'Намайг\s+гэдэг', f'Намайг {NAME} гэдэг', text)
    text = re.sub(r'\bБи\s+\.', f'Би {NAME}.', text)
    text = re.sub(r',\s+([!.?])', f', {NAME}\\1', text)
    text = re.sub(r'^,\s*', f'{NAME}, ', text)
    if text != orig:
        fixes.append(f'{where}: «{orig}» → «{text}»')
    return text


def parse(paths):
    scenes, order, fixes, errors, warn = {}, [], [], [], []
    chapters = []
    cur = None
    for path in paths:
        for ln, raw in enumerate(open(path, encoding='utf-8'), 1):
            line = raw.strip()
            where = f'{path}:{ln}'
            if not line:
                continue
            m = re.match(r'^===\s*S(\d+)\s*Б(\d+)\s*:\s*(.+?)\s*===$', line)
            if m:
                chapters.append({'season': int(m.group(1)), 'ch': int(m.group(2)), 'title': m.group(3), 'first': None})
                continue
            m = re.match(r'^#scene\s+([a-z0-9_]+)$', line)
            if m:
                cur = m.group(1)
                if cur in scenes:
                    errors.append(f'{where}: давхардсан үзэгдэл {cur}')
                scenes[cur] = []
                order.append(cur)
                if chapters and not chapters[-1]['first']:
                    chapters[-1]['first'] = cur
                continue
            if cur is None:
                continue  # бүлгийн дараах тайлбар
            ops = scenes[cur]
            if line == '[/сонголт]':
                continue
            if line == '[сонголт]':
                ops.append(['ch', []])
                continue
            if line == '[бүлэг дуусав]':
                ops.append(['endch'])
                cur = None
                continue
            m = re.match(r'^\[газар:\s*(\w+)\s+(\w+)\]$', line)
            if m:
                if m.group(1) not in LOCS: errors.append(f'{where}: үл мэдэх газар {m.group(1)}')
                if m.group(2) not in TIMES: errors.append(f'{where}: үл мэдэх цаг {m.group(2)}')
                ops.append(['loc', m.group(1), m.group(2)])
                continue
            m = re.match(r'^\[хөгжим:\s*(\w+)\]$', line)
            if m:
                if m.group(1) not in MUSIC: errors.append(f'{where}: үл мэдэх хөгжим {m.group(1)}')
                ops.append(['music', m.group(1)])
                continue
            m = re.match(r'^\[дүр:\s*(.*)\]$', line)
            if m:
                ids = [x.strip() for x in m.group(1).split(',') if x.strip() and x.strip() != 'none']
                if len(ids) > 3: warn.append(f'{where}: 3-аас олон дүр')
                ops.append(['show'] + ids)
                continue
            m = re.match(r'^\[чат:\s*([^\]]+)\]\s*(.+)$', line)
            if m:
                ops.append(['chat', m.group(1).strip(), fix_name(m.group(2), fixes, where)])
                continue
            m = re.match(r'^\[хувцас:\s*(.+)\]$', line)
            if m:
                ops.append(['outfit', m.group(1)])
                continue
            m = re.match(r'^\[үйлдэл:\s*(.+)\]$', line)
            if m:
                # [үйлдэл: walk me enkhjin] ; нэг мөрөнд ; -ээр олныг бичиж болно
                for part in m.group(1).split(';'):
                    w = part.split()
                    if not w: continue
                    if w[0] not in CUE_VERBS: errors.append(f'{where}: үл мэдэх үйлдэл «{w[0]}»'); continue
                    if w[0] in ('prop', 'drop') and len(w) > 2 and w[2] not in CUE_ITEMS: errors.append(f'{where}: үл мэдэх эд «{w[2]}»'); continue
                    ops.append(['cue'] + w)
                continue
            m = re.match(r'^\[тэмдэг:\s*(\w+)\]$', line)
            if m:
                ops.append(['flag', m.group(1)])
                continue
            m = re.match(r'^\[нөхцөл:\s*(.+?)\]\s*->\s*([a-z0-9_]+)$', line)
            if m:
                ops.append(['if', m.group(1).strip(), m.group(2)])
                continue
            m = re.match(r'^->\s*([a-z0-9_]+)$', line)
            if m:
                ops.append(['go', m.group(1)])
                continue
            if line.startswith('- ') and ops and ops[-1][0] == 'ch':
                body = line[2:]
                gems = 0
                g = re.match(r'^💎\s*(\d+)\s*(.*)$', body)
                if g:
                    gems, body = int(g.group(1)), g.group(2)
                fx = ''
                f = re.search(r'\{([^}]*)\}', body)
                if f and f.group(1) != 'НЭР':
                    fx = f.group(1)
                    body = body[:f.start()] + body[f.end():]
                t = re.search(r'->\s*([a-z0-9_]+)\s*$', body)
                target = t.group(1) if t else None
                if t: body = body[:t.start()]
                keep = []
                for tok in fx.split():
                    mm = re.match(r'^(\w+)[+-]\d+$', tok)
                    if not mm or mm.group(1) not in STATS: warn.append(f'{where}: үл мэдэх оноог хасав «{tok}»')
                    else: keep.append(tok)
                fx = ' '.join(keep)
                ops[-1][1].append({'t': fix_name(body.strip(), fixes, where), 'fx': fx, 'gems': gems, 'go': target})
                continue
            if line.startswith('* '):
                text = line[2:]
                if re.match(r'^[а-яөү]', text):  # жижиг үсгээр эхэлсэн = нэр устсан
                    fixes.append(f'{where}: «{text}» → «{NAME} {text}»')
                    text = NAME + ' ' + text
                ops.append(['n', fix_name(text, fixes, where)])
                continue
            if line.startswith('~ '):
                ops.append(['th', fix_name(line[2:], fixes, where)])
                continue
            m = re.match(r'^([^:()]*?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$', line)
            if m:
                who = m.group(1).strip() or NAME
                if not m.group(1).strip():
                    fixes.append(f'{where}: «{line}» → яригч {NAME}')
                sid = SPEAKERS.get(who)
                if not sid:
                    errors.append(f'{where}: үл мэдэх яригч «{who}»')
                    sid = who
                ex, pose = None, None
                for a in [x.strip() for x in (m.group(2) or '').split(',') if x.strip()]:
                    a = {'romantic': 'shy', 'blush': 'shy', 'worried': 'sad', 'scared': 'surprised', 'cold': 'neutral', 'serious': 'neutral', 'embarrassed': 'shy', 'laugh': 'happy', 'smile': 'happy', 'cry': 'sad'}.get(a, a)
                    if a in EXPR: ex = a
                    elif a in POSE: pose = a
                    else: errors.append(f'{where}: үл мэдэх илэрхийлэл/байрлал «{a}»')
                text = fix_name(m.group(3), fixes, where)
                if len(text) > 140: warn.append(f'{where}: 140-өөс урт мөр')
                ops.append(['say', sid, text, ex, pose])
                continue
            errors.append(f'{where}: танигдаагүй мөр «{line}»')
    # шалгалт
    for sid in order:
        ops = scenes[sid]
        if not ops or ops[-1][0] not in ('go', 'ch', 'endch'):
            errors.append(f'{sid}: үзэгдэл -> / [сонголт] / [бүлэг дуусав]-аар дуусаагүй')
        for op in ops:
            tg = [op[1]] if op[0] == 'go' else [op[2]] if op[0] == 'if' else [c['go'] for c in op[1]] if op[0] == 'ch' else []
            for t in tg:
                if not t: errors.append(f'{sid}: сонголтод -> алга')
                elif t not in scenes: errors.append(f'{sid}: байхгүй үзэгдэл рүү -> {t}')
            if op[0] == 'ch' and len(op[1]) < 2: errors.append(f'{sid}: 2-оос цөөн сонголт')
    for c in chapters:
        pre = f"s{c['season']}c{c['ch']}_"
        ids = [s for s in order if s.startswith(pre)]
        c['choices'] = sum(1 for s in ids for op in scenes[s] if op[0] == 'ch')
        c['gems'] = sum(1 for s in ids for op in scenes[s] if op[0] == 'ch' for x in op[1] if x['gems'])
        c['outfit'] = sum(1 for s in ids for op in scenes[s] if op[0] == 'outfit')
        c['lines'] = sum(1 for s in ids for op in scenes[s] if op[0] in ('n', 'th', 'say', 'chat'))
        if c['choices'] < 5: warn.append(f"S{c['season']} Б{c['ch']}: сонголт {c['choices']} (5–8 байх ёстой)")
        if c['gems'] < 1: warn.append(f"S{c['season']} Б{c['ch']}: 💎 сонголт алга")
        if c['outfit'] < 1: warn.append(f"S{c['season']} Б{c['ch']}: хувцасны мөч алга")
    return {'chapters': chapters, 'scenes': scenes}, fixes, errors, warn


if __name__ == '__main__':
    args = sys.argv[1:]
    out = None
    if '--out' in args:
        i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    data, fixes, errors, warn = parse(args)
    for c in data['chapters']:
        print(f"S{c['season']} Б{c['ch']} «{c['title']}»: {c['lines']} мөр, {c['choices']} сонголт, {c['gems']} 💎, {c['outfit']} хувцас")
    print(f'\nНэр сэргээсэн: {len(fixes)}')
    print(f'Алдаа: {len(errors)}')
    for e in errors: print('  ✗', e)
    print(f'Анхааруулга: {len(warn)}')
    for w in warn: print('  !', w)
    if out:
        json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('→', out)
    sys.exit(1 if errors else 0)
