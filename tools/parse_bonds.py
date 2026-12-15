import re, json, sys
src = open(sys.argv[1], encoding='utf-8').read().split('\n')
names = ["Pathfinder","Seeker","Mighty","Wolf","Harlequin","Highborn","Mender","Brave","Broker","Elder","Outsider","Dreamer"]
starts = []
for i,l in enumerate(src):
    m = re.match(r'^[IVX]+\. The (\w+)$', l.strip())
    if m and m.group(1) in names: starts.append((i, m.group(1)))
starts.append((len(src), None))
def join(lines):
    s = ' '.join(x.strip() for x in lines if x.strip())
    s = re.sub(r'(\w)- (\w)', r'\1-\2', s) if False else s
    return re.sub(r'\s+', ' ', s).strip()
SKIP = re.compile(r'^(NAME:|KIN:|CULTURE:|BURDENS|AMBITIONS|ACTIONS|_/\d+|OOOO|XP _/15|Sneak|Traverse|Sense|Study|Charm|Command|Tinker|Excel|Smash|Endure)$')
bonds = []
for (a,name),(b,_) in zip(starts, starts[1:]):
    blk = src[a+1:b]
    txt = [l.rstrip() for l in blk]
    # description: lines until a stop marker
    desc=[]; i=0
    while i < len(txt) and not re.match(r'^(\+2 |Ideals|NAME:|Effort:|GEAR)', txt[i].strip()):
        desc.append(txt[i]); i+=1
    acts = next(re.match(r'^\+2 (\w+) or (\w+)', l.strip()).groups() for l in txt if l.strip().startswith('+2 '))
    eff = next(int(re.search(r'/(\d+)', l).group(1)) for l in txt if l.startswith('Effort:'))
    stn = next(int(re.search(r'/(\d+)', l).group(1)) for l in txt if l.startswith('Strain:'))
    # ideals
    ideals=[]; 
    if any(l.strip()=='Ideals' for l in txt):
        j = [k for k,l in enumerate(txt) if l.strip()=='Ideals'][0]+1
        cur=None
        while j < len(txt) and txt[j].strip() and not txt[j].strip() in ('GEAR',):
            l=txt[j].strip()
            if l.startswith('- '):
                if cur: ideals.append(join(cur))
                cur=[l[2:]]
            elif cur is not None: cur.append(l)
            j+=1
        if cur: ideals.append(join(cur))
    # second wind / special
    def grab(prefix, stops):
        k=[n for n,l in enumerate(txt) if l.startswith(prefix)]
        if not k: return None
        k=k[0]; out=[txt[k][len(prefix):]]
        k+=1
        while k < len(txt) and txt[k].strip() and not any(txt[k].startswith(s) for s in stops):
            out.append(txt[k]); k+=1
        return join(out)
    sw = grab('Second Wind:', ['Special Ability:','BURDENS'])
    sp = grab('Special Ability:', ['BURDENS','Second Wind:'])
    # gear
    gear=[]
    if any(l.strip()=='GEAR' for l in txt):
        j=[k for k,l in enumerate(txt) if l.strip()=='GEAR'][0]+1
        buf=[]
        while j < len(txt) and not txt[j].startswith('Effort:') and not txt[j].strip().startswith('Loose gear'):
            buf.append(txt[j]); j+=1
        g = join(buf)
        for part in re.split(r'•', g):
            part=part.strip()
            m=re.match(r"^(.+?) [Kk]it ?\((.*)\)$", part)
            if m:
                kn=re.sub(r'^(?:(?:Sneak|Traverse|Sense|Study|Charm|Command|Tinker|Excel|Smash|Endure) )+','',m.group(1).strip())
                gear.append({"kit": kn, "items": [x.strip() for x in re.split(r',(?![^()]*\))', m.group(2))]})
            elif False: gear.append({"kit": m.group(1).strip(), "items": [x.strip() for x in re.split(r',(?![^()]*\))', m.group(2))]})
            elif part: gear.append({"raw": part})
    # powers
    pk=[k for k,l in enumerate(txt) if l.strip().endswith('POWERS')]
    powers=[]
    if pk:
        cur=None
        for l in txt[pk[0]+1:]:
            s=l.strip()
            if not s: continue
            g=re.match(r"^• (Gambit of [^(:]+)(.*)$", s)
            m=re.match(r"^• (.{2,45}?) ?(?:- |\(requires 4 powers\):)(.*)$", s)
            if g:
                if cur: powers.append(cur)
                cur={"name": g.group(1).strip(), "lines":[re.sub(r"^\(requires 4( powers\):)?","",g.group(2).strip())], "gambit": True}
            elif m and not re.match(r'^(Chapter|I+\b|I+\.|I+:)', m.group(1)) and m.group(1)[0].isupper():
                if cur: powers.append(cur)
                nm=m.group(1).strip()
                cur={"name": nm, "lines":[m.group(2)], "gambit": False}
            elif cur: cur["lines"].append(s)
        if cur: powers.append(cur)
    for p in powers:
        body=[]; 
        for l in p.pop("lines"):
            if l.startswith('• '): body.append('\n- '+l[2:])
            else: body.append(' '+l)
        t=re.sub(r'[ ]+',' ',''.join(body)).strip()
        if p["gambit"]:
            t=re.sub(r'^(powers\):|\(requires 4 powers\):)\s*','',t); p["requires"]="4 powers"
        u=re.search(r'[\s:(-]*(\d)/session\)?$', p["name"])
        uses=None
        if u: uses=int(u.group(1)); p["name"]=p["name"][:u.start()].strip(' -:(')
        m2=re.match(r'^(\d)/session,?\s*-?\s*', t)
        if m2: uses=uses or int(m2.group(1)); t=t[m2.end():]
        if uses is None:
            m3=re.search(r'\b(\d)/session\b', t)
            if m3: uses=int(m3.group(1))
        p["per_session"]=uses
        p["text"]=t[0].upper()+t[1:] if t else t
    bonds.append({"id":name.lower(),"name":"The "+name,"description":join(desc),"actions":list(acts),"effort":eff,"strain":stn,
                  "ideals":ideals,"second_wind":sw,"special":sp,"gear":gear,"powers":powers})
json.dump(bonds, open(sys.argv[2],'w',encoding='utf-8'), ensure_ascii=False, indent=1)
for b in bonds: print(b["name"], b["actions"], b["effort"], b["strain"], len(b["ideals"]), len(b["powers"]), [p["name"] for p in b["powers"]], 'SW' if b['second_wind'] else 'noSW', 'SP' if b['special'] else 'noSP', [g.get('kit','RAW') for g in b['gear']])
