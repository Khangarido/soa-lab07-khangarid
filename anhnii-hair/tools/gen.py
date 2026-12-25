# Gemini-ээр бүлэг бичүүлэх: python3 gen.py <model> <out.txt> <user message> [history.json]
import json, sys, urllib.request, urllib.error, os
model, out, msg = sys.argv[1], sys.argv[2], sys.argv[3]
hist_path = sys.argv[4] if len(sys.argv) > 4 else None
sysprompt = open('/home/user/soa-lab07-khangarid/anhnii-hair/gemini-prompt.md', encoding='utf-8').read()
msgs = [{'role': 'system', 'content': sysprompt}]
if hist_path and os.path.exists(hist_path): msgs += json.load(open(hist_path, encoding='utf-8'))
def call(messages):
    req = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
        data=json.dumps({'model': model, 'messages': messages, 'temperature': 0.9, 'max_tokens': 32000}).encode(),
        headers={'Content-Type': 'application/json', 'Authorization': 'Bearer proxy-injected'})
    import time
    for k in range(6):
        try:
            r = json.load(urllib.request.urlopen(req, timeout=600)); break
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and k < 5:
                print('retry', e.code, file=sys.stderr); time.sleep(20 * (k + 1)); continue
            raise
    return r['choices'][0]['message']['content'], r['choices'][0].get('finish_reason'), r.get('usage')
conv = [{'role': 'user', 'content': msg}]
text = ''
for i in range(4):
    part, fin, usage = call(msgs + conv)
    print('part', i, fin, usage, file=sys.stderr)
    text += ('\n' if text else '') + part
    conv.append({'role': 'assistant', 'content': part})
    if '(үргэлжлэл бий)' in part or fin == 'length':
        conv.append({'role': 'user', 'content': 'үргэлжлүүл'}); continue
    break
open(out, 'w', encoding='utf-8').write(text)
if hist_path: json.dump((json.load(open(hist_path)) if os.path.exists(hist_path) else []) + conv, open(hist_path, 'w', encoding='utf-8'), ensure_ascii=False)
