#!/usr/bin/env python3
"""Build 11 (our own names) for DUETBlox's own code: the display name DUETBlox → DUET Jugnu, Junior Blocks (and the
workspace called just "Junior") → Titli Blocks. Only string literals and JSX text change – never identifiers, ids,
routes (#/junior), storage keys, file formats (schema 'duetblox-junior', .junior.json, .duet) or metadata written into
saved files (KEEP below), so old projects, models and offline packs keep working. A string with Devanagari gets the
Hindi names. usage: rename_src.py <file …>   (prints the files it changed)"""
import re, sys

KEEP = {  # written into saved / exported files or compared on import: not display text
    'DuetBlox Junior', 'DUETBlox image model', 'DUETBlox sound model', 'DUETBlox pose model', 'DUETBlox experimental object finder',
    'DUETBlox / TensorFlow.js', 'DUETBlox analog circuit', 'Choose a DuetBlox Junior .junior.json project.',
}
KEEP_FILES = {'src/hardware/firmware-source.js'}   # the board firmware's protocol answer ("DUETBLOX 1 …") is not display text
KEEP_PREFIX = ('Junior ${', 'Junior $\ue000')   # Scratch message names inside a compiled story (never shown)
DEV = re.compile('[ऀ-ॿ]')
NAME = re.compile(r'(?<![\w/.\-])(?:DUETBlox|DuetBlox|DUETBLOX)(?!\w|-[\w$]|/[a-z0-9_.])')

def text(s):
    if s in KEEP or s.startswith(KEEP_PREFIX) or 'DUETBLOX 1' in s: return s   # (the firmware handshake)
    hi = bool(DEV.search(s))
    s = re.sub(r'\bJunior [Bb]locks\b', 'तितली ब्लॉक्स' if hi else 'Titli Blocks', s)
    s = re.sub(r'(?<![\w\-.#/])Junior\b(?![-\w])', 'तितली ब्लॉक्स' if hi else 'Titli Blocks', s)
    s = NAME.sub('DUET जुगनू' if hi else 'DUET Jugnu', s)
    return s

def literals(src, jsx):
    out, i, n, prev = [], 0, len(src), ''
    while i < n:
        c, d = src[i], src[i + 1] if i + 1 < n else ''
        if c == '/' and d == '/':
            j = src.find('\n', i); j = n if j < 0 else j; out.append(src[i:j]); i = j; continue
        if c == '/' and d == '*':
            j = src.find('*/', i + 2); j = n if j < 0 else j + 2; out.append(src[i:j]); i = j; continue
        if c in '\'"`':
            j = i + 1
            while j < n and src[j] != c and (c == '`' or src[j] != '\n'):
                j += 2 if src[j] == '\\' else 1
            if j >= n or src[j] != c:   # not a string (an apostrophe in JSX text): leave it as it is
                out.append(c); i += 1; continue
            body = src[i + 1:j]
            if c == '`':   # template: only the text parts, never the ${…} code (kept aside while the text changes)
                keep = re.findall(r'\$\{[^}]*\}', body)
                body = re.sub(r'\$\{[^}]*\}', lambda m: '$\ue000', body); body = text(body)
                body = re.sub('\\$\ue000', lambda m: keep.pop(0), body)
            else: body = text(body)
            out.append(c + body + c); i = j + 1; prev = 'x'; continue
        if c == '/' and not (i and src[i - 1] == '<') and re.search(r'(^|[(,=:\[!&|?{};+\-*%<>~^]|return|typeof)$', prev):
            j, cls = i + 1, False
            while j < n and src[j] != '\n':
                e = src[j]
                if e == '\\': j += 2; continue
                if e == '[': cls = True
                elif e == ']': cls = False
                elif e == '/' and not cls: break
                j += 1
            out.append(src[i:j + 1]); i = j + 1; prev = 'x'; continue
        if jsx and c == '>':   # JSX text up to the next tag or {
            m = re.match(r'>([^<>{}=;`\'"]*[A-Za-z][^<>{}=;`\'"]*)(?=<)', src[i:])
            if m: out.append('>' + text(m.group(1))); i += len(m.group(0)); prev = 'x'; continue
        if not c.isspace():
            if re.match(r'[\w$]', c):
                m = re.match(r'[\w$]+', src[i:]); prev = m.group(0); out.append(prev); i += len(prev); continue
            prev = c
        out.append(c); i += 1
    return ''.join(out)

def html(src):
    return re.sub(r'(>[^<]*<)|(\b(?:content|title|alt|aria-label)="[^"]*")', lambda m: text(m.group(0)), src)

if __name__ == '__main__':
    for f in sys.argv[1:]:
        if any(f.endswith(k) for k in KEEP_FILES): continue
        s = open(f, encoding='utf-8').read()
        t = html(s) if f.endswith(('.html', '.htm')) else literals(s, f.endswith('.jsx')) if f.endswith(('.js', '.jsx', '.mjs', '.cjs')) else text(s)
        if t != s: open(f, 'w', encoding='utf-8').write(t); print(f)
