import pdfplumber, sys
pdf = pdfplumber.open(sys.argv[1])
def page_text(p):
    w,h = p.width, p.height; mid = w/2
    words = p.extract_words(keep_blank_chars=False, use_text_flow=False)
    span = sum(1 for x in words if x['x0'] < mid-15 and x['x1'] > mid+15)
    if span > 3:
        return p.extract_text(layout=False)
    l = p.crop((0,0,mid,h)).extract_text() or ''
    r = p.crop((mid,0,w,h)).extract_text() or ''
    return l + '\n' + r
for n in range(int(sys.argv[2]), int(sys.argv[3])+1):
    print(f'=====PAGE {n}')
    print(page_text(pdf.pages[n-1]))
