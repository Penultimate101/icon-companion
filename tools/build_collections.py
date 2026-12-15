"""Build the Compendium collections from the ICON 1.5 PDF:
src/data/relics.json (p245-252), fixtures.json (camp fixtures, p254-260)
and trophies.json (general dungeon trophies, p243-244).

Usage: python3 tools/build_collections.py "/path/to/ICON 1.5.pdf"
Reuses the rulebook extraction, then splits each relic into tiers I-III,
Aspected and Aspect quest. A relic's colour is read from the fill of the
banner behind its name.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import build_rulebook as B
import rb_extract as X

COLOURS = {'red': (0.93, 0.13, 0.05), 'yellow': (0.99, 0.68, 0.0), 'green': (0.38, 0.85, 0.21)}

def nearest(c):
    best, bd = None, 9
    for k, v in COLOURS.items():
        d = sum((a - b) ** 2 for a, b in zip(c, v))
        if d < bd: best, bd = k, d
    return best if bd < 0.05 else 'blue'

def banner_colours(pdf, pages):
    out = {}
    for n in pages:
        pg = pdf.pages[n - 1]
        words = [w for w in pg.extract_words(extra_attrs=['size']) if 11.5 <= w['size'] < 20]
        rows = {}
        for w in words:
            rows.setdefault((round(w['top']), w['x0'] > pg.width / 2), []).append(w)
        for ws in rows.values():
            name = ' '.join(w['text'] for w in sorted(ws, key=lambda w: w['x0']))
            w = ws[0]
            rs = [r for r in pg.rects if r['x1'] - r['x0'] < 400 and r['x0'] <= w['x0'] + 1 and r['x1'] >= w['x1'] - 1 and r['top'] <= w['top'] + 1 and r['bottom'] >= w['bottom'] - 1]
            if rs and rs[0].get('non_stroking_color'):
                out[name.title()] = nearest(tuple(rs[0]['non_stroking_color'])[:3])
    return out

def chapter(pdf_path, cid, pages, keep=None):
    B.CHAPTERS = [(cid, cid, '', pages)]
    B.KEEP_COLLECTIONS = True
    return B.build(pdf_path)[0]

def fixtures(pdf_path):
    ch = chapter(pdf_path, 'camp', range(253, 261))
    sec = next(s for s in ch['sections'] if s['title'] == 'Camp Fixtures')
    intro, items, cur = [], [], None
    for b in sec['blocks']:
        if b['t'] == 'h3':
            cur = {'name': b['x'], 'page': b['p'], 'purchase': '', 'upgrade': '', 'blocks': []}
            items.append(cur)
            continue
        if cur is None:
            intro.append(b); continue
        m = re.match(r'\*\*Purchase:?\*\*:?\s*([^*]+?)\s*\*\*Upgrade:?\*\*:?\s*(.+)$', b.get('x') or '')
        if m and not cur['purchase']:
            cur['purchase'], cur['upgrade'] = m.group(1).strip(), m.group(2).strip(); continue
        cur['blocks'].append(b)
    return {'intro': intro, 'fixtures': items}

def trophies(pdf_path):
    ch = chapter(pdf_path, 'adventure', range(238, 245))
    sec = next(s for s in ch['sections'] if s['title'] == 'General Dungeon Trophies')
    rows = []
    for b in sec['blocks']:
        for r in b.get('rows') or []:
            if r and r[0].strip().isdigit():
                rows.append({'roll': int(r[0]), 'name': r[1], 'text': r[2], 'uses': r[3] if len(r) > 3 else ''})
    return {'trophies': rows}

def build(pdf_path):
    ch = chapter(pdf_path, 'relics', range(245, 253))
    blocks = [b for s in ch['sections'] for b in s['blocks']]
    colours = banner_colours(X.pdf, range(245, 253))
    rules, relics, cur = [], [], None
    for b in blocks:
        t, x = b['t'], b.get('x') or ''
        if t == 'h3':
            cur = {'name': x, 'page': b['p'], 'colour': colours.get(x.title(), 'blue'), 'look': '', 'tiers': ['', '', ''], 'aspected': '', 'quest': ''}
            relics.append(cur)
            continue
        if cur is None:
            rules.append({'t': t, 'x': x})
            continue
        # Pull an "Aspected:" or "Aspect quest:" that the PDF ran into the previous line.
        x = x.replace('A **spected:**', '**Aspected:**')
        parts = re.split(r'\s*(?=\*\*Aspected:?\*\*:?|\*\*Aspected:|_Aspect quest:?_|Aspect quest \*\*:\*\*)', x)
        for part in parts:
            part = part.strip()
            if not part: continue
            m = re.match(r'\*\*(I{1,3})\.\*\*\s*(.*)', part)
            if m:
                cur['tiers'][len(m.group(1)) - 1] = m.group(2).strip(); continue
            m = re.match(r'(?:\*\*Aspected:?\*\*:?|\*\*Aspected:)\s*(.*)', part)
            if m:
                cur['aspected'] = m.group(1).strip(); continue
            m = re.match(r'(?:_Aspect quest:?_|Aspect quest \*\*:\*\*)\s*(.*)', part)
            if m:
                cur['quest'] = m.group(1).strip(); continue
            if not cur['look'] and part.startswith('_'):
                cur['look'] = part.strip('_ ').strip(); continue
            # Continuation of the last filled field.
            for k in ('quest', 'aspected'):
                if cur[k]:
                    cur[k] += ' ' + part; break
            else:
                i = max((i for i, v in enumerate(cur['tiers']) if v), default=None)
                if i is not None: cur['tiers'][i] += ' ' + part
                else: cur['look'] += ' ' + part
    for r in relics:
        # "**Aspected: Invoke (Gambit):** ..." keeps its invoke label in bold.
        r['aspected'] = re.sub(r'^\*\*\s*', '', r['aspected'])
        if r['aspected'].count('**') % 2:
            r['aspected'] = '**' + r['aspected']
        r['name'] = r['name'].replace(' Of ', ' of ')
    return {'rules': rules, 'relics': relics}

if __name__ == '__main__':
    data = os.path.join(os.path.dirname(__file__), '..', 'src', 'data')
    fx = fixtures(sys.argv[1])
    json.dump(fx, open(os.path.join(data, 'fixtures.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(fx['fixtures']), 'fixtures', [f['name'] for f in fx['fixtures'] if not f['purchase']])
    tr = trophies(sys.argv[1])
    json.dump(tr, open(os.path.join(data, 'trophies.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(tr['trophies']), 'trophies')
    out = build(sys.argv[1])
    json.dump(out, open(os.path.join(data, 'relics.json'), 'w'), ensure_ascii=False, indent=1)
    from collections import Counter
    print(len(out['relics']), 'relics', Counter(r['colour'] for r in out['relics']))
    for r in out['relics']:
        miss = [k for k in ('look', 'aspected', 'quest') if not r[k]] + [f'tier{i+1}' for i, v in enumerate(r['tiers']) if not v]
        if miss: print('  missing', r['name'], miss)
