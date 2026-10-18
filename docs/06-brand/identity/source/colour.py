#!/usr/bin/env python3
import os, sys, json, html, subprocess
import cairosvg
from PIL import ImageFont
import marks as M
from paths import HERE, FONT_DIR as FD, out_dir
PG=out_dir("colour-pages")
FONTS={400:ImageFont.truetype(f"{FD}/figtree-400.ttf",100),600:ImageFont.truetype(f"{FD}/figtree-600.ttf",100),700:ImageFont.truetype(f"{FD}/figtree-750.ttf",100)}
INK="#1F2B39"; MUTED="#5A6675"; RULE="#DDD8D0"; PAPER="#FBFAF7"; ACC="#8A5A3C"
PAL=json.load(open(os.path.join(HERE,"palettes.json")))
WW,HH=1920,1080; pages=[]
def lum(h):
    h=h.lstrip("#"); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
def esc(s): return html.escape(s,quote=False)
def tw(s,size,wt): return FONTS[wt].getlength(s)*size/100
def wrap(s,size,wt,width):
    out=[]
    for para in s.split("\n"):
        line=""
        for w in para.split(" "):
            t=(line+" "+w).strip()
            if tw(t,size,wt)<=width: line=t
            else: out.append(line); line=w
        out.append(line)
    return out
def text(x,y,s,size=28,wt=400,fill=INK,width=None,lh=1.4,anchor="start"):
    lines=wrap(s,size,wt,width) if width else [s]; o=""
    for i,l in enumerate(lines):
        o+=f'<text x="{x}" y="{y+i*size*lh:.1f}" font-family="Figtree" font-weight="{wt}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{esc(l)}</text>'
    return o, y+len(lines)*size*lh
def T(*a,**k): return text(*a,**k)[0]
def rect(x,y,w,h,r=0,fill="#fff",stroke=None):
    st=f' stroke="{stroke}" stroke-width="2"' if stroke else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{st}/>'
def place(body,x,y,size,src=256): return f'<g transform="translate({x} {y}) scale({size/src:.4f})">{body}</g>'
def page(body,title=None,section=None,bg=PAPER,num=True):
    n=len(pages)+1; ch=""
    if num:
        ch+=T(80,1030,"Lintel identity, colour study",18,600,MUTED)+T(1840,1030,f"{n:02d}",18,600,MUTED,anchor="end")
        ch+=f'<line x1="80" y1="1000" x2="1840" y2="1000" stroke="{RULE}" stroke-width="2"/>'
    if section: ch+=T(80,70,section,22,600,ACC)
    if title: ch+=T(80,130,title,54,700,INK)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{WW}" height="{HH}" viewBox="0 0 {WW} {HH}"><rect width="{WW}" height="{HH}" fill="{bg}"/>{ch}{body}</svg>'
    p=os.path.join(PG,f"p{n:02d}.svg"); open(p,"w").write(svg); pages.append(p)
def setpal(p): M.S,M.P,M.B,M.D=p["tile"],p["main"],p["acc"],p["sec"]
def icon(p,fn): setpal(p); return fn()
FN={c[0]:c[1] for c in M.CONCEPTS}; NAME={c[0]:c[2] for c in M.CONCEPTS}
def lock(p,ink,fn=M.O):
    setpal(p); return M.lockup(fn(),ink=ink)
def swatches(p,x,y,w=150):
    o=""
    for i,(k,lab) in enumerate((("tile","Tile"),("main","Main shape"),("acc","Accent"),("sec","Secondary"))):
        xx=x+i*(w+18); o+=rect(xx,y,w,110,14,p[k],stroke=RULE if k=="main" else None)
        o+=T(xx,y+142,lab,18,600,MUTED)+T(xx,y+168,p[k].upper(),20,700,INK)
    return o
def ok(v,th): return ("#2E6B47" if v>=th else "#A3312B")
def ratios(p):
    return [("Main on tile",cr(p["main"],p["tile"]),4.5),("Accent on main",cr(p["acc"],p["main"]),3),("Accent on tile",cr(p["acc"],p["tile"]),3)]

# ---- cover
b=""
for i,p in enumerate(PAL):
    x=80+i*178; b+=place(icon(p,M.O),x,330,150)
    b+=T(x+75,520,p["name"].replace("Current: ",""),17,600,MUTED,anchor="middle")
b+=T(80,200,"One mark, ten palettes",84,700,INK)
b+=T(80,262,"Colour study for the Lintel shortlist: O Door bubble, X Door hanger, P Receipt L",30,400,MUTED)
b+=text(80,660,"Three senior designers each pitched palettes from a different lens: local Filipino materials, consumer apps on a home screen, and the trust a landlord needs before paying for software. Every palette is shown on the same three marks, with its contrast checked against the same floors.",28,400,INK,1300,1.5)[0]
b+=T(80,880,"October 18, 2026",22,600,MUTED)
page(b,num=False)

# ---- method
b=""
cols=[("Local materials","Capiz, narra, banig, jeepney enamel, sari-sari signage, rice terraces. What a Filipino room is actually made of.",["Narra at Capiz","Pintura","Palayan"]),
      ("Consumer apps","How the icon sits beside GCash, Maya, Shopee, Grab, Messenger and Viber, and whether it feels safe enough to pay rent through.",["Patina","Narra & Gold","Gumamela"]),
      ("Trust and longevity","Landlords paying for software, billing statements, thermal receipts, plaques, and status colours in the web UI.",["Narra Evergreen","Treasury Ink","Graphite Signal"])]
for i,(h,d,ps) in enumerate(cols):
    x=80+i*600; b+=rect(x,190,560,470,22,"#fff",RULE)+T(x+36,250,h,32,700,INK)
    b+=text(x+36,300,d,22,400,MUTED,488,1.45)[0]
    for j,n in enumerate(ps):
        p=[q for q in PAL if q["name"]==n][0]
        b+=place(icon(p,M.O),x+36,470+0*j,0) if False else ""
        b+=rect(x+36,480+j*56,40,40,10,p["tile"])+rect(x+48,492+j*56,16,16,4,p["acc"])+T(x+92,508+j*56,n,24,600,INK)
b+=T(80,730,"The floors every palette was checked against (WCAG 2.x contrast)",28,700,INK)
b+=text(80,780,"Main shape on tile at least 4.5:1, so the silhouette holds at 16 px.  Accent at least 3:1 against whatever it touches.  Ratios computed from the hex values, not judged by eye.",24,400,INK,1640,1.5)[0]
b+=text(80,880,"The finding all three designers raised on their own: brick on slate is only 2.51:1. O and X get away with it because their accent sits on the light shape. P and any mark that puts brick on the tile does not.",24,600,"#A3312B",1640,1.5)[0]
page(b,"Three lenses, one test","How this was made")

# ---- overview grid
b=""
hdr=["Palette","O","X","P","Main/tile","Accent/main","Accent/tile"]
xs=[80,560,680,800,980,1180,1380]
for x,h in zip(xs,hdr): b+=T(x,200,h,20,700,MUTED)
for i,p in enumerate(PAL):
    y=222+i*76
    if i%2==0: b+=rect(60,y-4,1800,76,10,"#F2EFE9")
    b+=T(80,y+34,p["name"].replace("Current: ","Current, "),24,700,INK)+T(80,y+60,p["lens"],16,600,MUTED)
    for k,L in enumerate("OXP"): b+=place(icon(p,FN[L]),xs[1+k],y+4,64)
    for k,(lab,v,th) in enumerate(ratios(p)):
        b+=T(xs[4+k],y+44,f"{v:.2f}:1",24,700,ok(v,th))
    note="P fails" if ratios(p)[2][1]<3 else "All pass"
    b+=T(1600,y+44,note,22,700,ok(0 if note=="P fails" else 9,3))
page(b,"All ten at a glance","Overview")

# ---- home screen map
apps=[("GCash","#1972F9"),("Maya","#112432"),("Shopee","#EE4D2D"),("Lazada","#F85606"),("Grab","#00B14F"),("Messenger","#0866FF"),("Viber","#7360F2"),("BDO","#043673"),("BPI","#B11116"),("UnionBank","#FF8000"),("Metrobank","#00539F")]
b=text(80,190,"Flat brand colours of the apps a tenant already has, with each candidate O dropped into the row. Blue and navy are crowded; orange and red belong to the shopping apps. Deep teal, evergreen, warm brown and deep rose are open lanes.",24,400,MUTED,1640,1.45)[0]
for i,(n,c) in enumerate(apps):
    x=80+i*160; b+=rect(x,290,112,112,26,c)+T(x+56,432,n,16,600,MUTED,anchor="middle")
for i,p in enumerate(PAL):
    r,cidx=divmod(i,5); x=80+cidx*350; y=500+r*240
    b+=rect(x-10,y-10,330,210,20,"#1A1A1A")
    for k,(n,c) in enumerate(apps[:3] if r==0 else apps[4:7]):
        b+=rect(x+12+k*78,y+18,64,64,15,c)
    b+=place(icon(p,M.O),x+246,y+16,68)
    b+=T(x+12,y+130,p["name"].replace("Current: ",""),20,700,"#F2F2F2")
    b+=T(x+12,y+160,"Lintel on a dark wallpaper",15,400,"#A8A8A8")
page(b,"On a Filipino home screen","Context")

# ---- per palette pages
for p in PAL:
    b=""
    b+=T(80,180,p["lens"]+" lens",22,600,MUTED)
    for k,L in enumerate("OXP"):
        x=80+k*300; b+=place(icon(p,FN[L]),x,220,260)+T(x,512,f"{L}  {NAME[L]}",20,600,MUTED)
    # lockup on paper and reversed
    body,w=lock(p,p["tile"]); k=0.42
    b+=f'<g transform="translate(1000 215) scale({k})">{body}</g>'
    b+=rect(1000,370,840,150,22,p["tile"])
    body,w=lock(p,p["main"]); b+=f'<g transform="translate(1010 375) scale(0.38)">{body}</g>'
    # small sizes
    b+=T(80,580,"64, 32 and 16 px",20,700,INK)
    for k,L in enumerate("OXP"):
        x=80+k*300
        for j,s in enumerate((64,32,16)):
            b+=place(icon(p,FN[L]),x+[0,80,128][j],600+(64-s),s)
    b+=swatches(p,1000,560,190)
    b+=T(80,730,"Contrast",20,700,INK)
    for k,(lab,v,th) in enumerate(ratios(p)):
        b+=T(80+k*290,770,lab,18,600,MUTED)+T(80+k*290,806,f"{v:.2f}:1",30,700,ok(v,th))
    b+=text(1000,790,p["story"],22,400,INK,800,1.45)[0]
    b+=T(80,870,"Suits",18,700,MUTED)+T(80,900,p["fits"],22,600,INK)
    b+=T(380,870,"Risk",18,700,MUTED)+text(380,900,p["risk"],20,400,INK,1400,1.4)[0]
    page(b,p["name"],"Palette")

# ---- all 26 in the top picks
for pid in ("patina","evergreen"):
    p=[q for q in PAL if q["id"]==pid][0]; b=""
    for i,c in enumerate(M.CONCEPTS):
        r,cc=divmod(i,9); x=80+cc*200; y=190+r*260
        b+=place(icon(p,c[1]),x,y,160)+T(x,y+190,f"{c[0]}  {c[2]}".replace(" wordmark",""),16,600,MUTED)
    b+=T(1280,985-200,"",10)
    page(b,f"All 26 concepts in {p['name']}","Stress test")

# ---- verdict
b=""
rows=[("Local materials","Narra at Capiz","Built from the frame and window of a Filipino room. Gives capiz concept K a real reason to exist."),
      ("Consumer apps","Patina","The only alternative that stands apart from the blue banking wall and passes on O, X and P."),
      ("Trust and longevity","Narra Evergreen","Looks like a building before it looks like software. Natural on a plaque, far from both banned looks.")]
for i,(l,n,why) in enumerate(rows):
    y=200+i*130; p=[q for q in PAL if q["name"]==n][0]
    b+=place(icon(p,M.O),80,y,100)+T(210,y+36,l+" designer picked",20,600,MUTED)+T(210,y+72,n,32,700,INK)+text(700,y+40,why,22,400,INK,1140,1.45)[0]
b+=f'<line x1="80" y1="610" x2="1840" y2="610" stroke="{RULE}" stroke-width="2"/>'
p=[q for q in PAL if q["id"]=="patina"][0]
b+=place(icon(p,M.O),80,650,200)+place(icon(p,M.X),300,650,200)+place(icon(p,M.Pc),520,650,200)
b+=T(780,690,"My pick: Patina",40,700,INK)
b+=text(780,740,"Two of three designers converged on the same family: a deep green-teal tile with a warm metal accent. Patina is the stronger of the two because its copper keeps the warmth you liked in brick, it owns an empty lane on the home screen, and O, X and P all pass on it. Narra Evergreen is the backup if you want it calmer and more premium.",24,400,INK,1060,1.5)[0]
page(b,"What the designers concluded","Verdict")

# ---- next
b=bullets=""
items=["Tell me a palette (or two to mix, like Patina's tile with Evergreen's brass), plus O, X or P.",
 "Lock exact hexes, then derive UI tints, text-safe accent shades and paid, due-soon, overdue and credit status colours that don't clash.",
 "Build a one-colour version for thermal receipts: no tile, main shape in black, accent cut to paper. Keep it at least 12 mm wide on 58 mm paper.",
 "Do a quick App Store check that no Philippine digital bank or rental app already owns the chosen tile colour.",
 "Update the web design-language colour table and tokens, then place the system in Figma under Brand / Colour and type."]
y=220
for it in items:
    b+=rect(80,y-14,10,10,3,ACC); t,y=text(110,y,it,28,400,INK,1600,1.45); b+=t; y+=24
page(b,"Next steps","What happens next")

pdfs=[]
for s in pages:
    out=s.replace(".svg",".pdf"); cairosvg.svg2pdf(url=s,write_to=out); pdfs.append(out)
raw=os.path.join(out_dir(),"colour-raw.pdf"); subprocess.run(["pdfunite",*pdfs,raw],check=True)
subprocess.run(["gs","-sDEVICE=pdfwrite","-dCompatibilityLevel=1.5","-dPDFSETTINGS=/prepress","-dNOPAUSE","-dQUIET","-dBATCH",f"-sOutputFile={out_dir()}/Lintel-Colour-Study.pdf",raw],check=True)
print("pages",len(pages))
