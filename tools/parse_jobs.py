import re, json, sys
lines = open(sys.argv[1], encoding='utf-8').read().split('\n')
pages = {}; cur=None
for l in lines:
    m = re.match(r'^=====PAGE (\d+)$', l)
    if m: cur=int(m.group(1)); pages[cur]=[]; continue
    if cur: pages[cur].append(l.rstrip())
JOBS = [("Bastion","Stalwart",119,124),("Demon Slayer","Stalwart",125,130),("Colossus","Stalwart",133,138),("Knave","Stalwart",139,144),
 ("Fool","Vagabond",147,152),("Freelancer","Vagabond",153,158),("Shade","Vagabond",159,164),("Warden","Vagabond",166,171),
 ("Chanter","Mendicant",174,180),("Harvester","Mendicant",182,187),("Sealer","Mendicant",189,194),("Seer","Mendicant",197,203),
 ("Enochian","Wright",206,212),("Geomancer","Wright",215,221),("Spellblade","Wright",222,228),("Stormbender","Wright",230,236)]
CAPS = re.compile(r"^[A-ZÄÖÜ][A-ZÄÖÜ0-9’'\-, !]+$")
COST = re.compile(r"^(?:(?:\d|Free|One) [Aa]ctions?|Interrupt \d|Free action|Quick|Reaction)\b", re.I)
def text(ls): 
    s=' '.join(x.strip() for x in ls if x.strip()); return re.sub(r'\s+',' ',s).strip()
def section(ls, start_pat, stop_pats):
    out=[]; on=False
    for l in ls:
        if not on and re.match(start_pat, l.strip()): on=True; out.append(l); continue
        if on and any(re.match(p, l.strip()) for p in stop_pats): break
        if on: out.append(l)
    return out
def bullets(ls):
    items=[]; cur=None
    for l in ls:
        s=l.strip()
        if s.startswith('• '):
            if cur: items.append(cur)
            cur=[s[2:]]
        elif cur is not None and s: cur.append(s)
    if cur: items.append(cur)
    res=[]
    for it in items:
        t=text(it); m=re.match(r'^(.+?)\s*(?: - |:\s|-\s?)(.*)$', t)
        res.append({"term": m.group(1).strip() if m else t, "text": m.group(2).strip() if m else ""})
    return res
def named_paras(ls):
    # "Name: text" paragraphs, name is Title Case up to 6 words
    items=[]; cur=None
    for l in ls:
        s=l.strip()
        m=re.match(r"^([A-Z][\w’'\- ]{1,40}?(?: \([^)]{1,30}\))?):\s+(.*)$", s) or re.match(r"^(Limit Break|LIMIT BREAK):?\s*()$", s)
        if m and len(re.sub(r' \(.*\)','',m.group(1)).split())<=5 and not m.group(1) in ('Effect','Attack','Trigger','Heroic','Talents','Mastery','Refresh','Collide','Special','Area effect','Area Effect','Stance','Charge','Slay','Exceed','Delay','Combo','Infuse','Mark','Summon'):
            if cur: items.append(cur)
            cur={"name":m.group(1), "lines":[m.group(2)]}
        elif cur is not None and s: cur["lines"].append(s)
    if cur: items.append(cur)
    return [{"name":i["name"],"text":text(i["lines"])} for i in items]
def parse_abilities(ls):
    ls=[x for x in ls if x.strip() and not x.startswith('=====PAGE')]
    abil=[]; chapter=1; cur=None; ch3trait=[]
    i=0
    while i < len(ls):
        s=ls[i].strip()
        m=re.match(r'^Chapter ([123])$', s)
        if m:
            chapter=int(m.group(1)); i+=1
            if cur: abil.append(cur); cur=None
            continue
        nxt = ls[i+1].strip() if i+1 < len(ls) else ''
        if CAPS.match(s) and len(s)>2 and not s.startswith('MASTERY') and (COST.match(nxt) or CAPS.match(nxt) and i+2<len(ls) and COST.match(ls[i+2].strip())):
            if CAPS.match(nxt): s=s+' '+nxt; i+=1; nxt=ls[i+1].strip()
            if cur: abil.append(cur)
            cur={"name":s.title().replace("’S","’s"),"chapter":chapter,"cost":nxt,"lines":[]}
            i+=2; continue
        if cur: cur["lines"].append(ls[i])
        elif chapter==3 and s: ch3trait.append(s)
        i+=1
    if cur: abil.append(cur)
    out=[]
    for a in abil:
        L=[x.strip() for x in a.pop("lines") if x.strip()]
        # split talents and mastery
        body=[]; tal=[]; mas=[]; mode='body'
        for x in L:
            if re.match(r'^Talents?:?$', x): mode='tal'; continue
            mm=re.match(r'^Mastery:\s*(.*)$', x)
            if mm: mode='mas'; mas.append(mm.group(1)); continue
            if mode=='tal' and re.match(r'^Chapter [123]$',x): continue
            {'body':body,'tal':tal,'mas':mas}[mode].append(x)
        tags=[]; 
        while body and not re.match(r'^(Effect|Attack|Trigger|Stance|Mark|Summon|Area|Terrain|Special|Delay|Charge|Infuse|Combo|Aura)\b.*:', body[0]) and len(tags)<2 and re.match(r'^[A-Z][\w ,()\-]+$', body[0]) and len(body[0])<45 and not body[0].endswith('.'):
            tags.append(body.pop(0))
        # flavour = lines until first rules label
        fl=[]
        while body and not re.match(r'^[A-Z][\w ]{1,25}:', body[0]): fl.append(body.pop(0))
        # rules: break into labelled clauses
        rules=[]; c=None
        for x in body:
            mm=re.match(r'^([A-Z][\w ]{1,30}?|[A-Z][\w ]+ or [A-Z][\w]+):\s*(.*)$', x)
            if mm and not re.match(r'^(I|II)\.', x):
                if c: rules.append(c)
                c={"label":mm.group(1),"lines":[mm.group(2)]}
            elif c: c["lines"].append(x)
            else: c={"label":"","lines":[x]}
        if c: rules.append(c)
        rules=[{"label":r["label"],"text":text(r["lines"])} for r in rules]
        tt=text(tal); tl=re.split(r'\s*\bII\.\s+', re.sub(r'^I\.\s+','',tt),maxsplit=1) if tt else []
        mname=None; mtext=None
        if mas:
            mname=mas[0].strip().title(); mtext=text(mas[1:])
        out.append({"name":a["name"],"chapter":a["chapter"],"cost":a["cost"],"tags":", ".join(tags),"flavor":text(fl),"rules":rules,
                    "talents":tl,"mastery":{"name":mname,"text":mtext} if mname else None})
    return out, text(ch3trait)
jobs=[]
for name,cls,a,b in JOBS:
    L=[]; 
    for p in range(a,b+1): L += pages.get(p,[])
    play = section(L, r'^PLAYSTYLE$', [r'^Relevant Rules$', r'^=====', r'^Traits'])
    rel = section(L, r'^Relevant Rules$', [r'^Traits:?$', r'^TRAITS:?$', r'^Abilities:?$', r'^LIMIT BREAK'])
    tr = section(L, r'^(Traits|TRAITS):?$', [r'^LIMIT BREAK', r'^Abilities:?$', r'^Special Mechanic', r'^Summons$'])
    lb = section(L, r'^LIMIT BREAK', [r'^Abilities:?$', r'^Summons$', r'^Special Mechanic'])
    ab = section(L, r'^Abilities:?$', [r'^=====NEVER'])
    ex = section(L, r'^(Summons|Special Mechanics?:?|SPECIAL MECHANICS?:?)$', [r'^Abilities:?$'])
    abilities, ch3 = parse_abilities(ab[1:])
    jobs.append({"name":name,"class":cls,"pages":[a,b],"playstyle":text(play[1:]),"relevant_rules":bullets(rel[1:]),
                 "traits":named_paras(tr[1:]),"limit_break_raw":text(lb),"chapter3_trait":ch3,"extra_raw":"\n".join(x for x in ex if x.strip() and not x.startswith('=====')),"abilities":abilities})
json.dump(jobs, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for j in jobs:
    print(j["name"], "| play", len(j["playstyle"]), "| rules", len(j["relevant_rules"]), "| traits", [t["name"] for t in j["traits"]], "| LB", j["limit_break_raw"][:30], "| ch3", j["chapter3_trait"][:40])
    print("   ", [(x["name"],x["chapter"],x["cost"][:12]) for x in j["abilities"]])
