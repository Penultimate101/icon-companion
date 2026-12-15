import json, re, sys
b=json.load(open(sys.argv[1], encoding='utf-8'))
for x in b:
    kits=[]; notes=[]; custom=0
    for g in x['gear']:
        if 'kit' in g:
            k=g['kit']
            m=re.match(r'^(.*\.)\s*(\S+’s)$', k)
            if m: notes.append(m.group(1)); k=m.group(2)
            kits.append({"name": k+(' kit' if not k.lower().endswith('kit') else ''), "items": g['items']})
        else:
            r=g['raw']
            if r.startswith('Custom Kit'): custom=len(re.findall(r'_{3,}', r))
            else: notes.append(r)
    x['kits']=kits; x['custom_kit_slots']=custom; x['gear_notes']=notes; del x['gear']
    x['adventurers_kit']= any(k['name'].lower().startswith(('adventurer','weathered')) for k in kits)
    for p in x['powers']:
        if p['gambit']: p['text']=re.sub(r'^Powers\)\s*-\s*','',p['text']); p['text']=p['text'].rstrip('.')+'.'
json.dump(b, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for x in b: print(x['id'], x['custom_kit_slots'], [k['name'] for k in x['kits']], x['gear_notes'][:1])
