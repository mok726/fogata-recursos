#!/usr/bin/env python3
"""Reemplaza las comillas angulares por comillas rectas en fichas .md.
Uso: python3 scripts/comillas.py content/activities/*.md content/material/*.md
Correrlo antes de commitear fichas nuevas (los generadores todavía escriben comillas angulares).
- En el texto: «x» -> "x"; una cita dentro de otra pasa a comillas simples: «a "b" c» -> "a 'b' c".
- En el front matter YAML las comillas nuevas dentro de valores "..." se escapan como \\".
"""
import re, sys

SP = r'[ \u00a0\u202f]'

def linea(s, q='"'):
    s = re.sub('«' + SP + '+', '«', s)
    s = re.sub(SP + '+»', '»', s)
    if '«' not in s and '»' not in s:
        return s
    balanceada = s.count('«') == s.count('»')
    out, depth = [], 0
    for ch in s:
        if ch == '«':
            out.append(q if (depth == 0 or not balanceada) else "'")
            depth += 1
        elif ch == '»':
            depth = max(depth - 1, 0)
            out.append(q if (depth == 0 or not balanceada) else "'")
        elif ch == q and depth > 0 and balanceada:
            out.append("'")
        else:
            out.append(ch)
    return ''.join(out)

def texto(t):
    return '\n'.join(linea(l) for l in t.split('\n'))

DQ = re.compile(r'^(\s*(?:- )?(?:[\w-]+: )?)"(.*)"(\s*(?:#.*)?)$')

def fm_linea(l):
    if '«' not in l and '»' not in l:
        return l
    m = DQ.match(l)
    if m:
        pre, body, post = m.groups()
        body = body.replace('\\"', '\x01')
        body = linea(body, '\x01')
        return pre + '"' + body.replace('\x01', '\\"') + '"' + post
    m = re.match(r'^(\s*(?:- )?[\w-]+: )(.*)$', l) or re.match(r'^(\s*- )(.*)$', l)
    if m and not m.group(2).startswith(("'", '|', '>')):
        v = linea(m.group(2), '\x01').replace('\\', '\\\\').replace('\x01', '\\"')
        return m.group(1) + '"' + v + '"'
    if m and m.group(2).startswith("'"):
        return m.group(1) + linea(m.group(2)[1:-1], '"').replace("'", "''").join(["'", "'"])
    return linea(l)  # dentro de un bloque | o >

def archivo(t):
    m = re.match(r'^---\n(.*?\n)---\n', t, re.S)
    if not m:
        return texto(t)
    fm = '\n'.join(fm_linea(l) for l in m.group(1).split('\n'))
    return '---\n' + fm + '---\n' + texto(t[m.end():])

if __name__ == '__main__':
    n = 0
    for p in sys.argv[1:]:
        t = open(p, encoding='utf-8').read()
        if '«' in t or '»' in t:
            open(p, 'w', encoding='utf-8').write(archivo(t)); n += 1
    print(f'{n} archivos modificados')
