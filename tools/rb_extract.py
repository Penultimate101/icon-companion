import pdfplumber, json, re, sys, statistics
PDF='/mnt/project-files/ICON 1.5.pdf'
pdf=pdfplumber.open(PDF)

def style(w):
    s=round(w['size']); f=w['fontname']
    if s>=24: return 'h1'
    if s>=17: return 'h2'
    if s>=13 and 'Capitals' in f: return 'h3'
    if s>=11.5: return 'h3'
    if 'Capitals' in f: return 'h4'
    if 'Bold' in f: return 'b'
    if 'Italic' in f: return 'i'
    return 'n'

def lines_of(words):
    words=sorted(words,key=lambda w:(round(w['top']),w['x0']))
    lines=[]
    for w in words:
        if lines and abs(lines[-1]['top']-w['top'])<3:
            lines[-1]['words'].append(w)
        else:
            lines.append({'top':w['top'],'bottom':w['bottom'],'words':[w]})
    for l in lines:
        l['words'].sort(key=lambda w:w['x0'])
        l['x0']=l['words'][0]['x0']
        l['bottom']=max(w['bottom'] for w in l['words'])
    return lines

def _line_dict(ws, col):
    st=[style(w) for w in ws]
    head=st[0] if all(x==st[0] for x in st) and st[0] in('h1','h2','h3','h4') else None
    parts=[]
    for w,x in zip(ws,st):
        tag='b' if x=='b' else ('i' if x=='i' else 'n')
        if parts and parts[-1][0]==tag: parts[-1][1].append(w['text'])
        else: parts.append([tag,[w['text']]])
    txt=' '.join(('**'+' '.join(t)+'**') if tag=='b' and not head else ('_'+' '.join(t)+'_' if tag=='i' and not head else ' '.join(t)) for tag,t in parts)
    return {'col':col,'top':min(w['top'] for w in ws),'bottom':max(w['bottom'] for w in ws),'x0':ws[0]['x0'],'head':head,'text':txt}

def _clean_cell(c):
    return re.sub(r'\s+',' ',(c or '')).strip()

def page_blocks(pg):
    page=pdf.pages[pg-1]
    words=page.extract_words(extra_attrs=['size','fontname'])
    words=[w for w in words if w['top']<735]
    W=page.width/2
    out=[]
    big=[w for w in words if round(w['size'])>=24]
    if big:
        big.sort(key=lambda w:(round(w['top']/10),w['x0']))
        out.append({'col':-1,'top':0,'bottom':0,'x0':0,'head':'h1','text':' '.join(w['text'] for w in big),'page':pg})
        words=[w for w in words if round(w['size'])<24]
    # Tables and boxed callouts
    items=[]
    for t in page.find_tables():
        x0,y0,x1,y1=t.bbox
        inside=lambda w:(w['x0']>=x0-1 and w['x1']<=x1+1 and w['top']>=y0-1 and w['bottom']<=y1+1)
        rows=[[_clean_cell(c) for c in r] for r in t.extract()]
        rows=[r for r in rows if any(r)]
        words=[w for w in words if not inside(w)]
        full = x0 < W-20 and x1 > W+20
        col = -1 if full else (0 if x1 <= W+5 else 1)
        if rows and len(rows[0])==1:
            items.append({'col':col,'top':y0,'bottom':y1,'kind':'box','rows':[r[0] for r in rows]})
        elif rows:
            items.append({'col':col,'top':y0,'bottom':y1,'kind':'table','rows':rows})
    # Full-width rows: words that bridge the midline closely
    rows=lines_of(words)
    def is_full(l):
        ws=l['words']
        for a,b in zip(ws,ws[1:]):
            if a['x1']<=W+2 and b['x0']>=W-2 and b['x0']-a['x1']<14: return True
        return any(w['x0']<W-2 and w['x1']>W+2 for w in ws)
    bands=[]
    for l in rows:
        f=is_full(l)
        if bands and bands[-1][0]==f: bands[-1][1].append(l)
        else: bands.append([f,[l]])
    # A lone "full" row inside two-column text is usually a coincidence; fold it back.
    for i,(f,ls) in enumerate(bands):
        if f and len(ls)==1 and 0<i<len(bands)-1: bands[i][0]=False
    merged=[]
    for f,ls in bands:
        if merged and merged[-1][0]==f: merged[-1][1].extend(ls)
        else: merged.append([f,ls])
    for f,ls in merged:
        top=min(l['top'] for l in ls); bot=max(l['bottom'] for l in ls)
        if f:
            for l in ls:
                d=_line_dict(l['words'],-1); d['page']=pg; out.append(d)
        else:
            for col in (0,1):
                cw=[w for l in ls for w in l['words'] if (w['x0']<W-4)==(col==0)]
                for l in lines_of(cw):
                    d=_line_dict(l['words'],col); d['page']=pg; out.append(d)
                for it in items:
                    if it['col']==col and top-5<=it['top']<=bot+5 and not it.get('done'):
                        it['done']=True; out.append({**it,'page':pg})
    # Tables not yet placed: put them in order by top within their column.
    for it in items:
        if not it.get('done'):
            out.append({**it,'page':pg})
    # Order: keep band order, but place each table by its top within its column stream.
    return _order(out)

def _order(out):
    # Re-sort items within each column segment by top so tables sit where they appear.
    res=[]; seg=[]
    def flush():
        seg.sort(key=lambda x:(x['col']!=0 and x['col']!=-1, x['col'], x['top'])) if False else None
        res.extend(sorted(seg,key=lambda x:x['top']))
        seg.clear()
    cur=None
    for x in out:
        if x.get('head')=='h1' and x['col']==-1 and x['top']==0:
            res.append(x); continue
        if x['col']!=cur:
            flush(); cur=x['col']
        seg.append(x)
    flush()
    return res

def blocks(pages):
    res=[]
    for pg in pages:
        ls=page_blocks(pg)
        prev=None
        for l in ls:
            if l.get('kind'):
                res.append({'type':l['kind'],'rows':l['rows'],'text':'','page':pg}); prev=None; continue
            t=l['text'].strip()
            if not t: continue
            if l['head']:
                if res and res[-1]['type']==l['head'] and prev and prev['head']==l['head'] and l['top']-prev['bottom']<14:
                    res[-1]['text']+=' '+t
                else:
                    res.append({'type':l['head'],'text':t,'page':pg})
            else:
                bullet=t.startswith('•') or re.match(r'^\d+\.\s',t)
                gap = prev is not None and (prev.get('col')!=l['col'] or l['top']-prev['bottom']>5.5)
                newpara = bullet or not res or res[-1]['type'] not in('p','li') or (gap and prev and prev.get('col')==l['col'])
                if newpara:
                    res.append({'type':'li' if bullet else 'p','text':re.sub(r'^•\s*','',t),'page':pg})
                else:
                    a=res[-1]['text']
                    if a.endswith('-') and not a.endswith(' -'): res[-1]['text']=a[:-1]+t
                    else: res[-1]['text']=a+' '+t
            prev=l
    # merge adjacent bold markers
    out=[]
    for b in res:
        if b['type'] in ('table','box'):
            out.append(b); continue
        t=re.sub(r'\*\*\s+\*\*',' ',b['text'])
        t=re.sub(r'\*\* ([.,;:!?)])',r'**\1',t)
        t=re.sub(r'\s+',' ',t).strip()
        if b['type']=='li' or b['type']=='p':
            parts=re.split(r'\s(?:\*\*)?•\s?',t)
            if len(parts)>1:
                first=parts[0]; rest=parts[1:]
                if first: out.append({**b,'text':first})
                for r in rest:
                    r=r.strip()
                    if r.count('**')%2: r='**'+r
                    out.append({**b,'type':'li','text':r})
                continue
        b['text']=t; out.append(b)
    return out

if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2])
    bl=blocks(range(a,b+1))
    for x in bl: print(f"[{x['page']}] {x['type']}: {x['text']}")
