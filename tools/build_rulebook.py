"""Build src/data/rulebook.json from the ICON 1.5 playtest PDF.

Usage: python3 tools/build_rulebook.py "/path/to/ICON 1.5.pdf"
Two-column pages are read column by column; headings come from font sizes.
Level tables are replaced by the app's own table; "page XX" stubs are removed.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import rb_extract as X

CHAPTERS = [
    ('narrative', 'Narrative play', 'Book of Tales', range(17, 39)),
    ('expeditions', 'Expeditions, camps and interludes', 'Book of Tales', range(39, 45)),
    ('creation', 'Narrative character creation', 'Book of Tales', range(45, 48)),
    ('tactical', 'Tactical combat', 'Book of Battle', range(81, 110)),
    ('jobs', 'Jobs, relics and advancement', 'Book of Battle', range(112, 116)),
    ('adventure', 'Game flow, advancement and rewards', 'Book of Adventure', range(238, 245)),
    ('camp', 'The camp', 'Book of Adventure', range(253, 261)),
    ('custom', 'Custom expedition rules', 'Book of Adventure (mostly for the GM)', range(261, 287)),
]
# Pages whose tables do not survive extraction: (page, first block text to keep up to) -> replace rest with the level table.
LEVEL_TABLE_PAGES = {47, 115, 241}

# Collections live in the Compendium, not on the Rules page (Heinrich, 15 Dec 2026).
COLLECTIONS = {
    'Camp Fixtures': ('Every camp fixture, with its cost and upgrades, is in the Compendium.', '/compendium/fixtures', 'Camp fixtures'),
    'General Dungeon Trophies': ('The general dungeon trophies are in the Compendium.', '/compendium/trophies', 'Trophies'),
}
KEEP_COLLECTIONS = False

ADV_LIST = [
    'Characters level from level 0 to level 1 after the first session.',
    'At the end of each session, each player checks the xp triggers for their character and gains xp if the trigger was fulfilled.',
    'At certain level ups, characters gain +1 ability point (ap). This ability point can be spent to gain a new ability, or unlock one of the two talents for an existing ability. Talents are mutually exclusive.',
    'At level 1 and every level afterwards, characters gain +1 ap when they hit 7 xp and go into a camp, enter an interlude, or at the end of a session.',
    'When a character hits 15 xp, they clear their xp bar and accumulate a level up, which can be spent at the end of an interlude (a downtime period) or at the end of a session to level up their character. Characters can’t level higher than the chapter the game is currently in.',
]

def clean(t):
    t = re.sub(r'_\s+_', ' ', t)
    t = re.sub(r'\*\*\s*\*\*', '', t)
    t = re.sub(r'\s*\((?:see )?(?:pg\.?|page) ?XX\)', '', t)
    t = re.sub(r'\s*(?:,\s*)?(?:on|see|at) (?:pg\.?|page) ?XX', '', t)
    t = re.sub(r'\s*(?:pg\.?|page) ?XX', '', t)
    t = re.sub(r'\s+([.,;:])', r'\1', t)
    t = re.sub(r'(\*\*[.,;:!?])(?=[A-Za-z])', r'\1 ', t)
    t = re.sub(r'([a-z][.,;:])(?=\*\*[A-Za-z])', r'\1 ', t)
    # A word split across a bold/italic run in the PDF ("**smash** ing", "_Dangerou_ s").
    t = re.sub(r'(\*\*|_)([A-Za-z]+)\1 (ing|ed|ng|s)\b', r'\1\2\3\1', t)
    t = re.sub(r'\s{2,}', ' ', t).strip()
    return t

def split_lists(b):
    t = b['text']
    out = []
    if b['type'] == 'p' and re.match(r'^- ', t):
        for part in re.split(r'(?:^|\s)- (?=\S)', t):
            if part.strip(): out.append({**b, 'type': 'li', 'text': part.strip()})
        return out
    # Inline dash lists: "...types: - **Attack Invoke:** ... - **Gambit Invoke:** ..."
    # Glossary-style runs: "**Difficult Terrain** - ... exit. **Dangerous Terrain** - ..."
    if b['type'] in ('p', 'li') and re.search(r'(?<=[.])\s+(?=\*\*[A-Z][^*]{1,30}\*\* - )', t):
        parts = re.split(r'(?<=[.])\s+(?=\*\*[A-Z][^*]{1,30}\*\* - )', t)
        out.append({**b, 'text': parts[0]})
        for x in parts[1:]:
            out.append({**b, 'text': x})
        return [y for z in out for y in split_lists(z)] if len(out) > 1 else out
    LIST = r'(?<=[.:?!…)])\s+-\s(?=[A-Z*_(])|(?<=:\*\*)\s+-\s|\s- (?=\*\*)'
    if b['type'] == 'p' and re.search(LIST, t):
        parts = re.split(LIST, t)
        if parts[0].strip(): out.append({**b, 'text': parts[0].strip()})
        for x in parts[1:]:
            out.append({**b, 'type': 'li', 'text': x.strip()})
        return out
    # Relic tiers: "I. ... II. ... III. ..."
    if re.search(r'(^|\s)I\. .*\sII\.', t):
        head, _, rest = t.partition(' I. ') if not t.startswith('I. ') else ('', '', t[3:])
        if head: out.append({**b, 'text': head.strip()})
        parts = re.split(r'\s(II|III)\.\s?', rest)
        tiers = ['I'] + parts[1::2]
        texts = [parts[0]] + parts[2::2]
        for n, x in zip(tiers, texts):
            out.append({**b, 'type': 'li', 'text': f'**{n}.** ' + x.strip()})
        return out
    return [b]

def build(pdf_path):
    X.pdf = X.pdfplumber.open(pdf_path)
    chapters = []
    for cid, title, book, pages in CHAPTERS:
        raw = X.blocks(pages)
        blocks = []
        for b in raw:
            if b['page'] in LEVEL_TABLE_PAGES:
                continue
            if b['type'] == 'box':
                # Boxed titles in the book are section headings.
                blocks.append({**b, 'type': 'h2', 'text': ' '.join(b['rows'])})
                continue
            if b['type'] == 'table' and b['page'] == 39:
                continue  # chapter title graphic
            if b['type'] == 'table':
                rows = [[clean(c) for c in r] if isinstance(r, list) else clean(r) for r in b['rows']]
                blocks.append({**b, 'rows': rows})
                continue
            b['text'] = clean(b['text'])
            if not b['text'] or re.fullmatch(r'[\d\s]+', b['text']):
                continue
            # A paragraph that is only bold text is a small heading.
            m = re.fullmatch(r'\*\*([^*]+?):?(?:\*\*)?:?', b['text'])
            if b['type'] == 'p' and m:
                b = {**b, 'type': 'h5', 'text': m.group(1).strip()}
            blocks.extend(split_lists(b))
        # Level tables
        if cid == 'jobs':
            blocks.append({'type': 'see', 'text': 'The full list of relics is in the Compendium.', 'to': '/compendium/relics', 'label': 'Relics', 'page': 114})
            blocks.append({'type': 'h4', 'text': 'Tactical combat advancement', 'page': 115})
            blocks.append({'type': 'levels', 'text': '', 'page': 115})
        if cid == 'creation':
            blocks.append({'type': 'h4', 'text': 'Narrative advancement', 'page': 47})
            blocks.append({'type': 'levels', 'text': '', 'page': 47})
        if cid == 'adventure':
            i = next((k for k, x in enumerate(blocks) if x['page'] > 241), len(blocks))
            ins = [{'type': 'h3', 'text': 'Character Advancement', 'page': 241}]
            ins += [{'type': 'li', 'text': x, 'page': 241} for x in ADV_LIST]
            ins.append({'type': 'levels', 'text': '', 'page': 241})
            blocks[i:i] = ins
        # Sections by h2 (h1 is the chapter title)
        sections = []
        cur = {'title': title, 'blocks': []}
        for b in blocks:
            if b['type'] == 'h1':
                continue
            if b['type'] == 'h2':
                if cur['blocks'] or sections:
                    sections.append(cur)
                cur = {'title': b['text'].strip().title() if b['text'].isupper() else b['text'].strip(), 'blocks': []}
                continue
            if b['type'] in ('h3', 'h4') and b['text'].isupper():
                b['text'] = b['text'].title()
            nb = {'t': b['type'], 'x': b['text'], 'p': b['page']}
            if b.get('to'): nb['to'], nb['label'] = b['to'], b['label']
            if b.get('rows'): nb['rows'] = b['rows']
            cur['blocks'].append(nb)
        sections.append(cur)
        if not KEEP_COLLECTIONS:
            kept = []
            for s in sections:
                if s['title'] in COLLECTIONS:
                    text, to, label = COLLECTIONS[s['title']]
                    (kept[-1] if kept else s)['blocks'].append({'t': 'see', 'x': text, 'to': to, 'label': label, 'p': s['blocks'][0]['p'] if s['blocks'] else 0})
                    continue
                kept.append(s)
            sections = kept
        for i, s in enumerate(sections):
            s['id'] = f'{cid}-{i}'
        chapters.append({'id': cid, 'title': title, 'book': book, 'pages': [pages.start, pages.stop - 1], 'sections': sections})
    return chapters

if __name__ == '__main__':
    out = build(sys.argv[1])
    path = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'rulebook.json')
    json.dump(out, open(path, 'w'), ensure_ascii=False, indent=0)
    n = sum(len(s['blocks']) for c in out for s in c['sections'])
    print(f'{len(out)} chapters, {sum(len(c["sections"]) for c in out)} sections, {n} blocks')
