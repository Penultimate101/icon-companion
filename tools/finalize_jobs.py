import json, re, sys
J=json.load(open(sys.argv[1], encoding='utf-8'))
for j in J:
    tr=j['traits']; lbparts=[]
    idx=next((i for i,t in enumerate(tr) if t['name'].lower().startswith('limit break')), None)
    if idx is not None:
        lbparts=[('', tr[idx]['text'])]+[(t['name'], t['text']) for t in tr[idx+1:]]
        j['traits']=tr[:idx]
    raw=j.pop('limit_break_raw')
    if raw: lbparts=[('', re.sub(r'^LIMIT BREAK:?\s*','',raw))]+lbparts
    full=' '.join((f"{n}: {t}" if n else t) for n,t in lbparts).strip()
    m=re.match(r"^((?:[A-ZÄÖÜ][A-ZÄÖÜ’'\-]+\s?)+)", full)
    name=m.group(1).strip().title() if m else ''
    rest=full[m.end():].strip() if m else full
    rm=re.search(r'(\d)\s*[Rr]esolve', rest)
    rest=rest.replace('Utlimate','Ultimate')
    extra=None
    sm=re.search(r'\bSummons Many ', rest)
    if sm: extra=rest[sm.start():]; rest=rest[:sm.start()].strip()
    ult=re.split(r'\b[Uu]ltimate:?\s*', rest, maxsplit=1)
    OV={"Chanter":"March of the Saints","Stormbender":"Elemental"}
    if j['name'] in OV:
        name=OV[j['name']]; rest=re.sub(r'^(March of the Saints|Elemental)\s*','',rest)
        rm=re.search(r'(\d)\s*[Rr]esolve', rest); ult=re.split(r'\b[Uu]ltimate:?\s*', rest, maxsplit=1)
    if extra: j['summons_raw']=extra
    j['limit_break']={"name":name,"resolve":int(rm.group(1)) if rm else None,"text":ult[0].strip(),"ultimate":ult[1].strip() if len(ult)>1 else None}
for j in J:
    merged=[]
    for t in j['traits']:
        if re.match(r'^Summon (action|effect)$', t['name'], re.I) and merged:
            merged[-1]['text'] += '\n' + t['name'] + ': ' + t['text']
        else: merged.append(t)
    j['traits']=merged
json.dump(J, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for j in J: print(j['name'],'|',j['limit_break']['name'],'|',j['limit_break']['resolve'],'|',j['limit_break']['text'][:70],'| ULT', (j['limit_break']['ultimate'] or '')[:40], '| traits', [t['name'] for t in j['traits']])
