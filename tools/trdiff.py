"""Mostra as diferenças de tags/cores/números entre uma entrada in_ e out_.
Uso: python tools/trdiff.py NNN id"""
import re, sys
n, k = sys.argv[1], sys.argv[2]
from pathlib import Path
base = str(Path(__file__).resolve().parent.parent / 'data' / 'tr') + '/'
def get(f):
    for x in open(base + f, encoding='utf-8').read().split('@@'):
        if x.startswith(k):
            return x
s, d = get(f'in_{n}.txt'), get(f'out_{n}.txt')
for tag in ('b', 'i', 'li', 'ul', 'p'):
    a, b = len(re.findall(f'<{tag}>', s)), len(re.findall(f'<{tag}>', d))
    if a != b:
        print(tag, a, b)
        sa = re.findall(f'<{tag}>(.*?)</{tag}>', s)
        sb = re.findall(f'<{tag}>(.*?)</{tag}>', d)
        for i, (x, y) in enumerate(zip(sa, sb)):
            print(' ', i, repr(x[:50]), '|', repr(y[:50]))
ca = re.findall(r'\{#([0-9a-f]{6})\}', s)
cb = re.findall(r'\{#([0-9a-f]{6})\}', d)
if ca != cb:
    for i, (x, y) in enumerate(zip(ca, cb)):
        if x != y:
            print('colour diverges at', i, x, y)
            break
    print(len(ca), len(cb))
