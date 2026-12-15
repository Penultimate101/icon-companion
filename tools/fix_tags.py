"""Split ability tag lines that swallowed the start of the flavor text (two-column PDF wrap)."""
import json, re, sys

STOP = {'your', 'you', 'a', 'an', 'the', 'with', 'their', 'can', 'and', 'of', 'to', 'in', 'is', 'as', 'such', 'even', 'like'}

def is_tag(piece):
    w = piece.split()
    if not w or len(w) > 3:
        return False
    if not (w[0][0].isupper() or w[0][0].isdigit()):
        return False
    return not any(x.lower().strip('(),') in STOP for x in w)

def fix(a):
    tags = a.get('tags') or ''
    if not tags:
        return False
    pieces = [p.strip() for p in tags.split(',')]
    keep = []
    for i, p in enumerate(pieces):
        if is_tag(p):
            keep.append(p)
        else:
            rest = ', '.join(pieces[i:])
            a['tags'] = ', '.join(keep)
            a['flavor'] = (rest + ' ' + (a.get('flavor') or '')).strip()
            return True
    return False

path = sys.argv[1]
jobs = json.load(open(path))
n = sum(fix(a) for j in jobs for a in j['abilities'])
json.dump(jobs, open(path, 'w'), ensure_ascii=False, indent=1)
print('fixed', n)
