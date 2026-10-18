#!/usr/bin/env python3
"""Lintel brand guidelines (draft). Parametric: change PAL / MARK to re-skin."""
import os, sys, html, subprocess, colorsys
import cairosvg
from PIL import ImageFont
import marks as M
from paths import HERE, font, out_dir
PG=out_dir("guide-pages")
# ---------------- palette (Patina) ----------------
V="#10413E"; PAPER="#F7F3EA"; CU="#DB6633"; TEAL="#2C6A64"; MANGO="#F2B33D"; INK="#16211F"
MUTED="#55635F"; RULE="#DCD6CA"; WHITE="#FFFFFF"
STAT={"Paid":"#2E6B47","Due soon":"#8F5A0E","Overdue":"#A3312B","Credit":"#2F5E9E"}
M.S,M.P,M.B,M.D=V,PAPER,CU,TEAL
F={4:"Work Sans",7:"Figtree"}
FT=ImageFont.truetype(font("Figtree.ttf"),100); FT.set_variation_by_axes([750])
FW=ImageFont.truetype(font("worksans.ttf"),100); FW.set_variation_by_axes([400])
WW,HH=1920,1080; pages=[]
def esc(s): return html.escape(s,quote=False)
def tw(s,size,fam): return (FT if fam=="Figtree" else FW).getlength(s)*size/100*1.02
def wrap(s,size,fam,width):
    out=[]
    for para in s.split("\n"):
        line=""
        for w in para.split(" "):
            t=(line+" "+w).strip()
            if tw(t,size,fam)<=width: line=t
            else: out.append(line); line=w
        out.append(line)
    return out
def text(x,y,s,size=24,wt=400,fill=INK,width=None,lh=1.45,anchor="start",fam=None,ls=0):
    fam=fam or ("Figtree" if wt>=600 else "Work Sans")
    lines=wrap(s,size,fam,width) if width else [s]; o=""
    for i,l in enumerate(lines):
        o+=f'<text x="{x}" y="{y+i*size*lh:.1f}" font-family="{fam}" font-weight="{wt}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" letter-spacing="{ls}">{esc(l)}</text>'
    return o, y+len(lines)*size*lh
def T(*a,**k): return text(*a,**k)[0]
def rect(x,y,w,h,r=0,fill=WHITE,stroke=None,sw=2,op=1):
    st=f' stroke="{stroke}" stroke-width="{sw}"' if stroke else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" opacity="{op}"{st}/>'
def place(body,x,y,size,src=256): return f'<g transform="translate({x} {y}) scale({size/src:.4f})">{body}</g>'
def g(body,x,y,k=1): return f'<g transform="translate({x} {y}) scale({k:.4f})">{body}</g>'

# ---------------- marks ----------------
BUB="M76 186 V96 Q76 52 128 52 Q180 52 180 96 V186 H118 L86 214 L92 186 Z"
def icon(tile=V,main=PAPER,acc=CU,r=56):
    return rr(0,0,256,256,r,tile)+f'<path d="{BUB}" fill="{main}"/>'+f'<circle cx="152" cy="134" r="14" fill="{acc}"/>'
def rr(x,y,w,h,r,c): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def bubble(main=V,acc=CU,cut=None):
    """mark without tile; units: bubble spans x76-180, y52-214"""
    k=f'<circle cx="152" cy="134" r="14" fill="{acc}"/>' if acc else ""
    return f'<path d="{BUB}" fill="{main}"/>'+k
def wordmark(fill,xh=92,x0=0,base=0):
    p,xe,_=M.word("lintel",x0,base,xh,fill); return p,xe
def horiz(ink=V,acc=CU,tile=None,tmain=None):
    """horizontal lockup: bubble mark + wordmark, height ~ 162 units (bubble)."""
    b=f'<g transform="translate(-76 -52)">{bubble(ink,acc) if tile is None else ""}</g>'
    p,xe=wordmark(ink,92,104+40,160)
    return b+p, 144+xe-0
def vert(ink=V,acc=CU):
    b=f'<g transform="translate(-76 -52)">{bubble(ink,acc)}</g>'
    p,xe=wordmark(ink,92,0,0)
    return b, p, xe
def vlock(cx,y,k,ink=PAPER,acc=CU):
    bm,p,xe=vert(ink,acc); return g(bm,cx-52*k,y,k)+g(p,cx-xe*k/2,y+312*k,k)
def page(body,bg=PAPER,num=True,dark=False,section=None,title=None,logo=True):
    n=len(pages)+1; ch=""; fg=PAPER if dark else INK; mu="#9DB5B0" if dark else MUTED
    if num:
        ch+=T(80,1030,"Lintel Brand Guidelines",18,600,mu)+T(1840,1030,f"{n:02d}",18,600,mu,anchor="end")
        ch+=lintel_line(80,995,1760,mu if dark else RULE,3)
    if title: ch+=text(80,120,title,48,750,V if not dark else PAPER,520,1.08)[0]
    if logo and not dark:
        b,w=horiz(V,CU); ch+=g(b,1840-w*0.24,62,0.24)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{WW}" height="{HH}" viewBox="0 0 {WW} {HH}"><rect width="{WW}" height="{HH}" fill="{bg}"/>{ch}{body}</svg>'
    p=os.path.join(PG,f"p{n:02d}.svg"); open(p,"w").write(svg); pages.append(p)
def lintel_line(x,y,w,c,t=4):
    """the lintel rule: a beam with two short posts drooping at the ends"""
    return rect(x,y-t/2,w,t,t/2,c)+rect(x+w*0.0,y,t,t*4,t/2,c)+rect(x+w-t,y,t,t*4,t/2,c)
def arch(x,y,w,h,c,op=1):
    r=w/2; return f'<path d="M{x} {y+h} V{y+r} A{r} {r} 0 0 1 {x+w} {y+r} V{y+h} Z" fill="{c}" opacity="{op}"/>'
def doorways(x,y,cols,rows,w,h,gap,cols_fill,lit=None,acc=CU):
    o=""
    for r in range(rows):
        for c in range(cols):
            xx=x+c*(w+gap); yy=y+r*(h+gap)
            col=cols_fill[(r*cols+c)%len(cols_fill)]
            o+=arch(xx,yy,w,h,col)
            if lit and (r,c) in lit: o+=arch(xx,yy,w,h,MANGO,0.9)
    return o
def divider(num,title,blurb):
    b=""
    b+=doorways(1180,-60,6,4,96,190,22,["#14504C","#124843","#174F4A"],lit={(1,3)})
    b+=f'<rect x="1100" y="0" width="820" height="1080" fill="url(#fade)"/>'
    defs=f'<defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="{V}"/><stop offset="0.5" stop-color="{V}" stop-opacity="0"/></linearGradient></defs>'
    bb,w=horiz(PAPER,CU); b+=g(bb,80,70,0.36)
    b+=T(80,700,num,40,750,MANGO)+text(80,800,title,96,750,PAPER,1000,1.05)[0]
    b+=text(1180,880,blurb,24,400,"#CFE0DC",620,1.5)[0]
    page(defs+b,bg=V,dark=True,num=False)

def hexrgb(h): h=h.lstrip("#"); return tuple(int(h[i:i+2],16) for i in (0,2,4))
def cmyk(h):
    r,g_,b=[c/255 for c in hexrgb(h)]; k=1-max(r,g_,b)
    if k>=1: return (0,0,0,100)
    return tuple(round(100*v) for v in ((1-r-k)/(1-k),(1-g_-k)/(1-k),(1-b-k)/(1-k),k))
def mix(a,b,t):
    A=hexrgb(a);B=hexrgb(b); return "#%02X%02X%02X"%tuple(round(A[i]+(B[i]-A[i])*t) for i in range(3))
def lum(h):
    c=[x/255 for x in hexrgb(h)]; c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b): la,lb=sorted([lum(a),lum(b)],reverse=True); return (la+0.05)/(lb+0.05)
def chip(x,y,w,h,col,name,role,dark_text=False):
    fg=INK if dark_text else PAPER
    o=rect(x,y,w,h,18,col,RULE if col in (PAPER,WHITE) else None)
    o+=T(x+24,y+44,name.upper(),20,750,fg,ls=1.5)
    r,g_,b=hexrgb(col); c,m,yy,k=cmyk(col)
    o+=T(x+24,y+h-82,f"HEX {col}",17,600,fg)+T(x+24,y+h-56,f"RGB {r} {g_} {b}",17,400,fg)+T(x+24,y+h-30,f"CMYK {c} {m} {yy} {k}",17,400,fg)
    return o
def ramp(x,y,w,col,steps):
    o=""
    for i,(t,lab) in enumerate(steps):
        c=mix(col,"#FFFFFF",t) if t>0 else mix(col,"#000000",-t)
        o+=rect(x,y+i*54,w,50,10,c)
        fg=INK if lum(c)>0.35 else PAPER
        o+=T(x+18,y+i*54+32,f"{lab}  {c}",16,600,fg)
    return o

# ======================= PAGES =======================
# 1 cover
b=doorways(980,120,7,5,110,210,24,["#14504C","#124843","#185550"],lit={(2,5)})
b+=f'<rect x="0" y="0" width="1920" height="1080" fill="url(#c)"/>'
defs=f'<defs><linearGradient id="c" x1="0" x2="1"><stop offset="0.35" stop-color="{V}"/><stop offset="0.75" stop-color="{V}" stop-opacity="0"/></linearGradient></defs>'
bb,w=horiz(PAPER,CU); b+=g(bb,80,300,0.9)
b+=T(80,640,"Brand logo and identity guidelines",36,600,"#CFE0DC")
b+=T(80,700,"Draft 0.1  ·  October 2026  ·  For review: mark and palette not yet final",22,400,"#9DB5B0")
b+=lintel_line(80,900,520,MANGO,4)
b+=T(80,960,"Rent, bills and repairs for shared condominiums",22,600,PAPER)
page(defs+b,bg=V,dark=True,num=False)

# 2 Brand guidelines intro
b=T(80,180,"Brand",110,750,PAPER)+T(80,300,"Guidelines",110,750,PAPER)
b+=text(1040,200,"This guide sets out the parts of the Lintel identity and how to use them, so the app, a printed bill and a note on a tenant's door all feel like one place.",30,400,"#CFE0DC",760,1.5)[0]
b+=text(1040,430,"The system is built on one idea, the doorway. A lintel is the beam over a door. It's the first thing you pass under on the way home. Lintel keeps everything at that threshold in order: who lives behind the door, what they owe, and what needs fixing.",24,400,"#9DB5B0",760,1.55)[0]
for i,(h,d) in enumerate((("Who it serves","Landlords, building staff and tenants in shared condominium units, from bedspaces to whole units."),("What it does","Tenancies, billing, payments, credits and refunds, inspections and repairs, in one system."),("How it sounds","Plain, warm and exact. A good building administrator, never a bank and never a startup."))):
    x=80+i*330; b+=lintel_line(x,640,280,MANGO,3)+T(x,700,h,24,750,PAPER)+text(x,740,d,20,400,"#CFE0DC",280,1.5)[0]
bb,w=horiz(PAPER,CU); b+=g(bb,80,900,0.3)
page(b,bg=V,dark=True,num=False)

# 3 divider
divider("01","The Logo","The Lintel logo pairs the Door bubble, an arched door that is also a speech bubble, with a lowercase Figtree wordmark. Every conversation about a home starts at its door.")

# 4 The logo: anatomy + clearspace
b=""
b+=T(80,250,"Logomark: Door bubble",22,750,INK)+text(80,284,"An arched front door drawn as a speech bubble, with a copper knob. It stands for every conversation about a home: a bill, a request, a repair, a reply.",19,400,MUTED,400,1.5)[0]
b+=T(80,460,"Logotype: wordmark",22,750,INK)+text(80,494,"Lowercase lintel in Figtree at weight 750 with tight tracking. Friendly round letters that stay calm at text sizes. The wordmark is not redrawn and never set in another font.",19,400,MUTED,400,1.5)[0]
b+=T(80,680,"Clear space",22,750,INK)+text(80,714,"Keep a margin of at least x on every side, where x is the height of the wordmark's l from x-height to cap. Nothing else may sit inside it.",19,400,MUTED,400,1.5)[0]
# construction
X0,Y0,K=620,300,1.55
bb,w=horiz(V,CU)
wd=w*K; ht=162*K; xu=40*K
b+=rect(X0-xu,Y0-xu,wd+2*xu,ht+2*xu,0,"#E6F1EF")
b+=rect(X0,Y0,wd,ht,0,"#F7F3EA")
for xx in (X0-xu,X0,X0+wd,X0+wd+xu): b+=f'<line x1="{xx}" y1="{Y0-xu-30}" x2="{xx}" y2="{Y0+ht+xu+30}" stroke="#7FB5AE" stroke-width="1.5"/>'
for yy in (Y0-xu,Y0,Y0+ht,Y0+ht+xu): b+=f'<line x1="{X0-xu-30}" y1="{yy}" x2="{X0+wd+xu+30}" y2="{yy}" stroke="#7FB5AE" stroke-width="1.5"/>'
for (cx,cy) in ((X0-xu/2,Y0-xu/2),(X0+wd+xu/2,Y0-xu/2),(X0-xu/2,Y0+ht+xu/2),(X0+wd+xu/2,Y0+ht+xu/2)):
    b+=T(cx,cy+9,"x",26,750,TEAL,anchor="middle")
b+=g(bb,X0,Y0,K)
b+=T(X0,Y0+ht+xu+80,"Construction and clear space",18,600,MUTED)
# small renders
yy=840
b+=T(1250,yy-40,"Rendering at 40% and 20%",18,600,MUTED)
b+=g(bb,1250,yy,0.42)+g(bb,1600,yy+18,0.2)
b+=T(620,yy-40,"Minimum size",18,600,MUTED)+g(bb,620,yy+20,0.14)+T(620,yy+80,"Digital 96 px wide · Print 24 mm wide",17,400,MUTED)
page(b,title="The Logo")

# 5 treatments
b=""
bb,w=horiz(V,CU); b+=g(bb,240,380,1.2)+T(240,700,"PRIMARY HORIZONTAL",18,750,MUTED,ls=2)
bm,p,xe=vert(V,CU)
VX=1320; b+=g(bm,VX+ (xe*0.95-104*0.95)/2,300,0.95)+g(p,VX,300+162*0.95+150,0.95)
b+=T(VX,700,"PRIMARY VERTICAL",18,750,MUTED,ls=2)
b+=text(240,800,"Use the horizontal logo by default: app headers, statements, the website. Use the vertical logo where space is square or tall: splash screens, signage, merchandise.",22,400,MUTED,1400,1.5)[0]
page(b,title="Logo Treatments")

# 6 isotype
b=text(80,260,"The app icon",22,750,INK)[0]+text(80,294,"The Door bubble on a verdigris tile is Lintel's isotype. Use it where the full logo won't fit: app icons, favicons, avatars and stamps. The tile corner is 22% of its width.",19,400,MUTED,400,1.5)[0]
X0,Y0=720,240
b+=rect(X0-40,Y0-40,560,560,0,"#E6F1EF")
for i in range(1,8): b+=f'<line x1="{X0+i*60}" y1="{Y0-40}" x2="{X0+i*60}" y2="{Y0+520}" stroke="#BCD8D3" stroke-width="1"/>'+f'<line x1="{X0-40}" y1="{Y0+i*60}" x2="{X0+520}" y2="{Y0+i*60}" stroke="#BCD8D3" stroke-width="1"/>'
b+=place(icon(),X0,Y0,480)
b+=f'<circle cx="{X0+152*480/256}" cy="{Y0+134*480/256}" r="{14*480/256+10}" fill="none" stroke="{TEAL}" stroke-width="2" stroke-dasharray="6 6"/>'
for i,s in enumerate((128,64,32,16)):
    x=1400+sum((128,64,32,16)[:i])+i*40; b+=place(icon(),x,520-s,s)+T(x,560,f"{s}px",16,600,MUTED)
b+=text(1400,640,"At 16 px the knob still reads as a door. Below 24 px use the dedicated small master with a 2 px bigger knob.",18,400,MUTED,420,1.5)[0]
page(b,title="The Isotype")

# 7 misuse
b=""
bad=[("Don't recolour the knob in a new hue", icon(acc="#3572D8")),
     ("Don't stretch or squash it", f'<g transform="scale(1.35 0.8) translate(-30 30)">{icon()}</g>'),
     ("Don't add shadows or gradients", '<defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2C9C90"/><stop offset="1" stop-color="#0A2A28"/></linearGradient><filter id="sh"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-opacity="0.5"/></filter></defs>'+rr(0,0,256,256,56,"url(#gg)")+f'<path d="{BUB}" fill="{PAPER}" filter="url(#sh)"/><circle cx="152" cy="134" r="14" fill="{CU}"/>'),
     ("Don't rotate the mark", f'<g transform="rotate(-14 128 128)">{icon()}</g>'),
     ("Don't put copper on the verdigris tile as the main shape", icon(main=CU,acc=PAPER)),
     ("Don't outline it", f'<rect x="4" y="4" width="248" height="248" rx="54" fill="none" stroke="{V}" stroke-width="8"/><path d="{BUB}" fill="none" stroke="{V}" stroke-width="8"/>')]
for i,(lab,body) in enumerate(bad):
    r,c=divmod(i,3); x=520+c*440; y=200+r*390
    b+=rect(x,y,380,300,18,WHITE,RULE)+place(body,x+100,y+30,180)
    b+=f'<line x1="{x+60}" y1="{y+260}" x2="{x+320}" y2="{y+40}" stroke="#A3312B" stroke-width="5" stroke-linecap="round" opacity="0.85"/>'
    b+=text(x,y+340,lab,18,600,INK,380,1.35)[0]
b+=text(80,260,"Keep the mark exactly as drawn. These are the mistakes that happen most when files get passed around.",19,400,MUTED,380,1.5)[0]
page(b,title="Logo Misuse")

# 8 colours divider
divider("02","The Colours","Taken from the materials of an old doorway: verdigris copper on the frame, warm paper and plaster on the wall, a polished copper knob. Calm enough for money, warm enough for home.")

# 9 primary
b=text(80,260,"Verdigris (deep teal)",20,750,INK)[0]+T(80,290,"Trust, calm, home",18,400,MUTED)
b+=T(80,350,"Paper (warm white)",20,750,INK)+T(80,380,"Space, clarity, quiet",18,400,MUTED)
b+=T(80,440,"Copper (accent)",20,750,INK)+T(80,470,"Warmth, the knob, a call to act",18,400,MUTED)
b+=text(80,560,"Verdigris carries the brand. Copper is the accent: the knob, one highlight, the active tab. Buttons are verdigris, since white on copper is only 3.5:1. It never fills more than about a tenth of a layout.",18,400,MUTED,380,1.5)[0]
for i,(col,n,dt) in enumerate(((V,"Verdigris",False),(PAPER,"Paper",True),(CU,"Copper",False))):
    x=560+i*440; b+=chip(x,190,400,250,col,n,"",dt)
    if col==PAPER: b+=ramp(x,470,400,"#D9D2C3",[(0.6,"Plaster 100"),(0.3,"Plaster 200"),(0,"Plaster 300"),(-0.25,"Plaster 400"),(-0.45,"Plaster 500")])
    else: b+=ramp(x,470,400,col,[(0.8,"100"),(0.55,"200"),(0.3,"300"),(0,"500"),(-0.3,"700")])
b+=T(560,780+10,"Tints and shades are for UI states and illustration only, never for the logo.",17,400,MUTED)
b+=text(560,830,"CMYK values are straight conversions from HEX. Proof against a printed swatch before a print run; no Pantone match has been set yet.",17,400,MUTED,1280,1.5)[0]
page(b,title="Primary Colours")

# 10 secondary + status
b=T(80,260,"Lifted teal",20,750,INK)+T(80,290,"Secondary surfaces, charts",18,400,MUTED)
b+=T(80,350,"Mango",20,750,INK)+T(80,380,"Highlights on dark only",18,400,MUTED)
b+=T(80,440,"Ink",20,750,INK)+T(80,470,"Body text",18,400,MUTED)
for i,(col,n,dt) in enumerate(((TEAL,"Lifted teal",False),(MANGO,"Mango",True),(INK,"Ink",False))):
    x=560+i*440; b+=chip(x,190,400,250,col,n,"",dt)
b+=T(560,520,"Status colours (app only)",22,750,INK)
for i,(n,c) in enumerate(STAT.items()):
    x=560+i*325; b+=rect(x,550,300,120,16,c)+T(x+20,600,n.upper(),18,750,WHITE,ls=1.5)+T(x+20,640,c,17,600,WHITE)
    b+=rect(x,690,300,56,28,mix(c,"#FFFFFF",0.88))+T(x+24,726,n,19,600,c)
    b+=T(x,790,f"{cr(c,WHITE):.1f}:1 on white",16,600,MUTED)
b+=text(560,850,"Status colours label bills and tenancies. Pair each one with a word, never colour alone. Mango is never text on light backgrounds (1.9:1).",18,400,MUTED,1280,1.5)[0]
page(b,title="Secondary Colours")

# 11 neutrals
neu=[("#16211F","Ink 900"),("#2E3A37","Ink 800"),("#55635F","Stone 600"),("#8C9693","Stone 400"),("#DCD6CA","Plaster 300"),("#EFEAE0","Plaster 100"),("#FFFFFF","White")]
for i,(c,n) in enumerate(neu):
    x=560+(i%4)*330; y=190+(i//4)*330
    b2=rect(x,y,300,280,18,c,RULE if lum(c)>0.7 else None)
    fg=INK if lum(c)>0.35 else PAPER
    b2+=T(x+22,y+44,n.upper(),18,750,fg,ls=1.5)+T(x+22,y+230,f"HEX {c}",16,600,fg)+T(x+22,y+256,"RGB %d %d %d"%hexrgb(c),16,400,fg)
    b=b2 if i==0 else b+b2
b+=T(80,260,"Ink, stone and plaster",20,750,INK)+text(80,294,"Warm greys with a hint of teal, so they sit with verdigris instead of fighting it. Use Ink 900 for text and Stone 600 for secondary text. Avoid pure black.",18,400,MUTED,380,1.5)[0]
page(b,title="Neutral Colours")

# 12 logo colour treatments
tr=[(WHITE,V,CU,"Verdigris on white"),("#E6F1EF",V,CU,"Verdigris on mist"),(PAPER,V,CU,"Verdigris on paper"),
    (V,PAPER,CU,"Paper on verdigris"),(INK,PAPER,CU,"Paper on ink"),(CU,WHITE,None,"White on copper, large sizes only")]
for i,(bg,ink,acc,lab) in enumerate(tr):
    r,c=divmod(i,3); x=560+c*440; y=190+r*360
    b=(b if i else "")+rect(x,y,400,280,18,bg,RULE if bg in (WHITE,PAPER) else None)
    bb,w=horiz(ink,acc if acc else bg); k=300/w; b+=g(bb,x+50,y+140-81*k,k)
    b+=T(x,y+318,lab,17,600,MUTED)
b+=text(80,260,"Approved colourways. Use verdigris on light grounds and paper on dark ones. In one-colour print, the knob becomes a cut-out showing the ground behind it.",19,400,MUTED,400,1.5)[0]
page(b,title="Logo Colour Treatments")

# 13 isotype colour treatments
it=[(V,PAPER,CU),(PAPER,V,CU),("#E6F1EF",V,CU),(INK,PAPER,CU),(TEAL,PAPER,MANGO),(WHITE,V,CU)]
b=""
for i,(t,m,a) in enumerate(it):
    r,c=divmod(i,3); x=620+c*380; y=200+r*380
    body=icon(t,m,a)
    if t in (WHITE,PAPER): body=f'<rect x="1" y="1" width="254" height="254" rx="56" fill="{t}" stroke="{RULE}" stroke-width="3"/>'+f'<path d="{BUB}" fill="{m}"/><circle cx="152" cy="134" r="14" fill="{a}"/>'
    b+=place(body,x,y,280)
b+=text(80,260,"The isotype in its approved colours. Verdigris is the default app icon. The others are for avatars, stickers and print.",19,400,MUTED,400,1.5)[0]
page(b,title="Isotype Colour Treatments")

# 14 type divider
divider("03","Typography","Three typefaces, each with one job. Figtree carries the brand's voice, Work Sans does the reading and the numbers, and Archivo labels things like the directory board in a lobby.")

# 15 marketing type
b=T(80,260,"For marketing",20,750,INK)+T(80,290,"Posters, social media, signage",18,400,MUTED)
b+=text(80,350,"Figtree 750 for headlines and large text. It matches the wordmark.\n\nWork Sans 400 for body text, at 1.5 line height.",18,400,MUTED,380,1.5)[0]
b+=T(560,230,"FIGTREE 750",16,750,CU,ls=2)
b+=text(560,300,"Every door in the building, in order.",64,750,V,620,1.1)[0]
b+=text(560,560,"Bills, receipts, repairs and replies, kept where tenants and landlords can both see them.",30,600,TEAL,620,1.35,fam="Figtree")[0]
b+=T(1300,230,"WORK SANS 400",16,750,CU,ls=2)
b+=text(1300,280,"Lintel runs shared condominium rentals from one place. Landlords set up units, rooms and bedspaces. Staff record payments and inspections. Tenants see their statements, credits and repair requests the moment they change.\n\nWhen someone moves out, any unused credit comes back to them after the deposit is settled, with every step on the record.",20,400,INK,540,1.6,fam="Work Sans")[0]
b+=T(560,800,"Aa Bb Cc 0123456789",46,750,V,fam="Figtree")+T(1300,800,"Aa Bb Cc 0123456789",46,400,INK,fam="Work Sans")
page(b,title="Typography for Marketing")

# 16 dev type
b=T(80,260,"For the web app",20,750,INK)+text(80,294,"Work Sans for body, tables, forms and buttons: 400 body, 560 labels, 640 emphasis, tabular figures on every number.\n\nArchivo 700 for page titles and section labels, set condensed in the app.\n\nFigtree is only for the logo and marketing.",18,400,MUTED,380,1.5)[0]
X=560
b+=rect(X,190,1280,720,22,WHITE,RULE)
b+=rect(X,190,1280,72,0,V)+f'<rect x="{X}" y="190" width="1280" height="72" rx="22" fill="{V}"/>'+rect(X,230,1280,32,0,V)
bb,w=horiz(PAPER,CU); b+=g(bb,X+30,205,0.26)
for i,t in enumerate(("Properties","Bills","Payments","Inspections")): b+=T(X+300+i*150,236,t,18,560 if i!=1 else 640,PAPER if i==1 else "#BFD3CF",fam="Work Sans")
b+=rect(X+300+150,252,60,4,2,CU)
b+=T(X+40,320,"BILLS · UNIT 12B",15,700,MUTED,fam="Archivo",ls=2)
b+=T(X+40,372,"October 2026 statement",38,700,INK,fam="Archivo")
rows=[("Rent, Bedspace 2","PHP 4,500.00","Paid"),("Electricity, Sep 12 to Oct 11","PHP 812.40","Due soon"),("Water","PHP 186.00","Due soon"),("Repair: broken door closer","PHP 650.00","Overdue")]
b+=T(X+40,430,"Item",15,560,MUTED,fam="Work Sans")+T(X+760,430,"Amount",15,560,MUTED,anchor="end",fam="Work Sans")+T(X+820,430,"Status",15,560,MUTED,fam="Work Sans")
for i,(a,am,s) in enumerate(rows):
    y=480+i*64; b+=f'<line x1="{X+40}" y1="{y-36}" x2="{X+1000}" y2="{y-36}" stroke="{RULE}" stroke-width="1.5"/>'
    b+=T(X+40,y,a,20,400,INK,fam="Work Sans")+T(X+760,y,am,20,560,INK,anchor="end",fam="Work Sans")
    c=STAT[s]; b+=rect(X+820,y-26,140,36,18,mix(c,"#FFFFFF",0.88))+T(X+890,y-2,s,16,600,c,anchor="middle",fam="Work Sans")
b+=T(X+40,780,"Balance due",20,560,MUTED,fam="Work Sans")+T(X+760,780,"PHP 1,648.40",34,640,INK,anchor="end",fam="Work Sans")
b+=rect(X+40,820,200,56,12,V)+T(X+140,856,"Record payment",18,600,WHITE,anchor="middle",fam="Work Sans")
b+=rect(X+260,820,200,56,12,WHITE,V)+T(X+360,856,"Download PDF",18,600,V,anchor="middle",fam="Work Sans")
b+=rect(X+1040,300,210,580,16,"#F2EFE8")+T(X+1060,340,"CREDIT",14,700,MUTED,fam="Archivo",ls=2)+T(X+1060,390,"PHP 320.00",30,640,STAT["Credit"],fam="Work Sans")
b+=text(X+1060,430,"Applied to the next bill automatically.",16,400,MUTED,170,1.5,fam="Work Sans")[0]
page(b,title="Typography for Development")

# 17 divider supporting
divider("04","The Doorway System","Beyond the logo, Lintel builds with three shapes taken from a building: the lintel line over every heading, arched doorways as frames and patterns, and one lit window to show what's new.")

# 18 elements
b=""
b+=T(80,260,"Lintel line",20,750,INK)+text(80,290,"A beam with two short posts. It sits over headings and section breaks, the way a lintel sits over a door.",18,400,MUTED,380,1.5)[0]
b+=T(80,470,"Doorway arch",20,750,INK)+text(80,500,"A door with a semicircular head. Use it to frame photos and cards, and repeat it into a building-front pattern.",18,400,MUTED,380,1.5)[0]
b+=T(80,680,"Lit window",20,750,INK)+text(80,710,"One arch filled in mango marks what's new or needs attention: a new bill, a repair today. Only one per layout.",18,400,MUTED,380,1.5)[0]
b+=rect(560,190,620,260,22,WHITE,RULE)+lintel_line(620,280,500,V,8)+T(620,360,"Your October statement",36,750,V)+T(620,404,"Unit 12B · Bedspace 2",20,400,MUTED,fam="Work Sans")
b+=rect(1220,190,620,260,22,V)+lintel_line(1280,280,500,MANGO,8)+T(1280,360,"Repair scheduled",36,750,PAPER)+T(1280,404,"Tomorrow, 10:00 AM",20,400,"#CFE0DC",fam="Work Sans")
b+=rect(560,480,620,440,22,"#E6F1EF")
for i,(w_,h_) in enumerate(((150,300),(150,220),(150,260))):
    b+=arch(620+i*190,880-h_,w_,h_,[V,TEAL,CU][i])
b+=T(620,520+0,"",10)
b+=rect(1220,480,620,440,22,V)+f'<clipPath id="cp"><rect x="1220" y="480" width="620" height="440" rx="22"/></clipPath><g clip-path="url(#cp)">'+doorways(1240,500,6,3,80,130,16,["#14504C","#1A5A54","#124843"],lit={(1,3)})+'</g>'
page(b,title="Supporting Elements")

# 19 building pattern full-bleed
b=f'<clipPath id="cp2"><rect x="0" y="0" width="1920" height="1080"/></clipPath><g clip-path="url(#cp2)">'+doorways(40,-40,14,6,110,170,24,["#14504C","#124843","#185550","#174F4A"],lit={(2,9)})+'</g>'
b+=rect(80,700,760,260,24,PAPER)+lintel_line(130,780,400,V,6)+T(130,860,"The building pattern",40,750,V)+text(130,902,"Doorway arches on a 24-unit grid. One lit window, never more.",20,400,MUTED,660,1.45,fam="Work Sans")[0]
page(b,bg=V,dark=True,num=False)

# 20 samples divider
divider("05","Sample Usage and Applications","How the logo, colours and doorway system come together on the things tenants and landlords actually touch.")

# 21 phone + splash
def phone(x,y,inner):
    return rect(x,y,380,780,56,"#111")+f'<clipPath id="ph{x}"><rect x="{x+14}" y="{y+14}" width="352" height="752" rx="44"/></clipPath><g clip-path="url(#ph{x})">{inner}</g>'+rect(x+140,y+28,100,24,12,"#111")
# home screen
hs=rect(574,214,352,752,0,"#1E2B2A")+f'<rect x="574" y="214" width="352" height="752" fill="url(#wall)"/>'
cols=["#5B6B8C","#8C6B5B","#6B8C6B","#7A6B8C","#8C8A5B","#5B8C88","#8C5B6E","#6B7A8C","#7F8C5B","#8C7A6B","#5B7A8C"]
for i in range(16):
    r,c=divmod(i,4); x=600+c*82; y=290+r*110
    if i==6: b_=place(icon(),x,y,62)+T(x+31,y+86,"Lintel",14,600,WHITE,anchor="middle")
    else: b_=rect(x,y,62,62,15,cols[i%len(cols)],op=0.55)+rect(x+14,y+82,34,6,3,"#FFFFFF",op=0.35)
    hs+=b_
defs='<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3C3A"/><stop offset="1" stop-color="#0E1716"/></linearGradient></defs>'
b=defs+phone(560,200,hs)
sp=rect(1014,214,352,752,0,V)+doorways(1000,560,5,3,64,110,12,["#14504C","#124843","#185550"],lit={(1,2)})+f'<rect x="1014" y="214" width="352" height="752" fill="url(#spf)"/>'
sp+=vlock(1190,340,0.62)
defs2=f'<defs><linearGradient id="spf" x1="0" y1="0" x2="0" y2="1"><stop offset="0.4" stop-color="{V}"/><stop offset="1" stop-color="{V}" stop-opacity="0"/></linearGradient></defs>'
b+=defs2+phone(1000,200,sp)
b+=place(icon(),1460,300,240)+T(1460,600,"App icon and splash screen",22,750,INK)+text(1460,636,"The verdigris icon stands apart from the blue banking apps and orange shopping apps on a Filipino home screen.",18,400,MUTED,360,1.5)[0]
b+=T(80,260,"On the phone",20,750,INK)+text(80,294,"The isotype on the home screen, the vertical logo on splash, the building pattern below it.",18,400,MUTED,400,1.5)[0]
page(b,title="Sample Usage")

# 22 statement + door hanger + thermal receipt
b=T(80,260,"In print",20,750,INK)+text(80,294,"A statement in a tenant's hand, a hanger on their door, a receipt from the front desk. Each is the brand's whole first impression.",18,400,MUTED,400,1.5)[0]
X,Y=560,180
b+=rect(X+10,Y+12,560,780,6,"#000",op=0.08)+rect(X,Y,560,780,6,WHITE)
bb,w=horiz(V,CU); b+=g(bb,X+40,Y+44,0.22)
b+=T(X+520,Y+70,"STATEMENT",13,700,MUTED,anchor="end",fam="Archivo",ls=2)
b+=lintel_line(X+40,Y+120,480,V,4)
b+=T(X+40,Y+180,"Juan dela Cruz",22,700,INK)+T(X+40,Y+208,"Unit 12B, Bedspace 2 · October 2026",15,400,MUTED,fam="Work Sans")
for i,(a,am) in enumerate((("Rent","4,500.00"),("Electricity","812.40"),("Water","186.00"),("Repair, door closer","650.00"),("Credit applied","−320.00"))):
    y=Y+280+i*48; b+=T(X+40,y,a,16,400,INK,fam="Work Sans")+T(X+520,y,"PHP "+am,16,560,INK,anchor="end",fam="Work Sans")+f'<line x1="{X+40}" y1="{y+18}" x2="{X+520}" y2="{y+18}" stroke="{RULE}"/>'
b+=rect(X+40,Y+560,480,90,10,"#E6F1EF")+T(X+60,Y+614,"Balance due by Nov 5",17,600,V)+T(X+500,Y+618,"PHP 5,828.40",26,750,V,anchor="end")
b+=T(X+40,Y+730,"Questions about this bill? Reply in the Lintel app.",14,400,MUTED,fam="Work Sans")
# door hanger
HX,HY=1180,180
hang=f'<path d="M{HX} {HY+40} Q{HX} {HY} {HX+40} {HY} H{HX+240} Q{HX+280} {HY} {HX+280} {HY+40} V{HY+740} Q{HX+280} {HY+780} {HX+240} {HY+780} H{HX+40} Q{HX} {HY+780} {HX} {HY+740} Z" fill="{V}"/>'
b+=hang+f'<circle cx="{HX+140}" cy="{HY+110}" r="54" fill="{PAPER}"/>'+rect(HX+140,HY+100,140,20,0,PAPER)
b+=place(bubble(PAPER,CU),HX+86,HY+220,120)
b+=text(HX+30,HY+440,"Maintenance visit today",30,750,PAPER,220,1.15)[0]
b+=T(HX+30,HY+560,"Unit 12B · 2:00 PM",17,600,MANGO)+text(HX+30,HY+600,"Our staff will check the door closer. Reply in the app to move it.",15,400,"#CFE0DC",220,1.5,fam="Work Sans")[0]
# thermal receipt
RX,RY=1540,180
rc=f'<path d="M{RX} {RY} H{RX+280} V{RY+600} '+"".join(f"L{RX+280-14*(i+1)+7} {RY+612} L{RX+280-14*(i+1)} {RY+600} " for i in range(20))+'Z" fill="#FAFAF7"/>'
b+=rc+place(bubble("#111",None),RX+100,RY+30,80)+f'<circle cx="{RX+100+152*80/256 - 76*80/256}" cy="0" r="0"/>'
b+=f'<circle cx="{RX+100+(152-76)*80/256}" cy="{RY+30+(134-52)*80/256}" r="{14*80/256}" fill="#FAFAF7"/>'
b+=T(RX+140,RY+150,"lintel",26,750,"#111",anchor="middle")
for i,(a,am) in enumerate((("OR No. 000482",""),("Unit 12B",""),("Rent, Oct","4,500.00"),("Cash",""),("Total","4,500.00"))):
    y=RY+210+i*40; b+=T(RX+24,y,a,14,400 if i<4 else 700,"#111",fam="Work Sans")+T(RX+256,y,am,14,600,"#111",anchor="end",fam="Work Sans")
b+=T(RX+140,RY+480,"Thank you. Keep this receipt.",13,400,"#111",anchor="middle",fam="Work Sans")
b+=T(RX,RY+680,"One-colour thermal receipt",16,600,MUTED)+T(RX,RY+706,"Knob cut out to paper, mark ≥ 12 mm",15,400,MUTED)
page(b,title="Sample Usage")

# 23 social
b=T(80,260,"Social",20,750,INK)+text(80,294,"A Facebook page for a building or a landlord, plus a post announcing a new statement. The building pattern does the decorating, so photos never have to.",18,400,MUTED,400,1.5)[0]
X,Y=560,180
b+=rect(X,Y,1280,720,18,WHITE,RULE)
b+=f'<clipPath id="cov"><rect x="{X}" y="{Y}" width="1280" height="300" rx="18"/></clipPath><g clip-path="url(#cov)">'+rect(X,Y,1280,300,0,V)+doorways(X+640,Y-30,9,2,62,150,16,["#14504C","#124843","#185550"],lit={(1,6)})+'</g>'
b+=T(X+60,Y+130,"Every door in the building,",40,750,PAPER)+T(X+60,Y+180,"in order.",40,750,MANGO)
b+=place(icon(),X+60,Y+230,150)+T(X+240,Y+360,"Lintel",32,750,INK)+T(X+240,Y+392,"Rent, bills and repairs for shared condominiums",17,400,MUTED,fam="Work Sans")
b+=rect(X+1040,Y+330,200,52,10,V)+T(X+1140,Y+364,"Message",18,600,WHITE,anchor="middle")
# post card
PX,PY=X+60,Y+440
b+=rect(PX,PY,560,240,14,"#F2EFE8")+arch(PX+380,PY+40,140,200,V)+place(bubble(PAPER,CU),PX+405,PY+80,90)
b+=T(PX+30,PY+70,"Your November statement",24,750,V)+T(PX+30,PY+100,"is ready.",24,750,V)+text(PX+30,PY+140,"See it in the app, pay at the front desk or by bank transfer.",15,400,MUTED,320,1.5,fam="Work Sans")[0]
b+=rect(PX+620,PY,560,240,14,V)+lintel_line(PX+650,PY+70,240,MANGO,5)+T(PX+650,PY+130,"Water interruption",26,750,PAPER)+T(PX+650,PY+170,"Sat, Nov 7 · 9 AM to 1 PM",17,600,MANGO)+text(PX+650,PY+200,"Tower B only. Store water the night before.",15,400,"#CFE0DC",480,1.5,fam="Work Sans")[0]
page(b,title="Sample Usage")

# 24 signage + lanyard + tote
b=T(80,260,"In the building",20,750,INK)+text(80,294,"A lobby directory, a staff ID and a tote for move-in day. Paper on verdigris, copper only for the knob.",18,400,MUTED,400,1.5)[0]
X,Y=560,190
b+=rect(X,Y,560,720,12,V)+rect(X+20,Y+20,520,680,6,"#0D3532")
b+=vlock(X+280,Y+50,0.4)
for i,(u,n) in enumerate((("12A","Bedspaces 1 to 4"),("12B","Bedspaces 1 to 6"),("12C","Whole unit"),("PMO","Property office"),("RM","Repairs and inspections"))):
    y=Y+330+i*66; b+=T(X+60,y,u,26,700,MANGO if u=="PMO" else PAPER,fam="Archivo")+T(X+180,y,n,20,400,"#CFE0DC",fam="Work Sans")+f'<line x1="{X+60}" y1="{y+22}" x2="{X+500}" y2="{y+22}" stroke="#285A55"/>'
# lanyard
LX=1180
b+=f'<path d="M{LX+90} {Y-10} L{LX+150} {Y+150} M{LX+250} {Y-10} L{LX+190} {Y+150}" stroke="{CU}" stroke-width="22"/>'
b+=rect(LX,Y+150,340,500,22,WHITE,RULE)+rect(LX,Y+150,340,140,22,V)+rect(LX,Y+260,340,30,0,V)
bb,w=horiz(PAPER,CU); b+=g(bb,LX+40,Y+190,0.2)
b+=rect(LX+100,Y+250,140,150,70,"#D9D2C3")+T(LX+170,Y+460,"Maria Santos",26,750,INK,anchor="middle")+T(LX+170,Y+494,"Building staff",18,400,MUTED,anchor="middle",fam="Work Sans")
b+=lintel_line(LX+60,Y+540,220,V,4)+T(LX+170,Y+600,"STAFF 0042",15,700,MUTED,anchor="middle",fam="Archivo",ls=2)
# tote
TX=1580
b+=f'<path d="M{TX+70} {Y+180} V{Y+110} Q{TX+70} {Y+40} {TX+130} {Y+40} Q{TX+190} {Y+40} {TX+190} {Y+110} V{Y+180}" fill="none" stroke="{V}" stroke-width="16"/>'
b+=rect(TX,Y+170,260,330,8,"#E9E1CF")+place(bubble(V,CU),TX+70,Y+230,120)+T(TX+130,Y+430,"welcome home",20,750,V,anchor="middle")
b+=T(TX,Y+560,"Move-in tote",16,600,MUTED)
page(b,title="Sample Usage")

# 25 thank you
b=doorways(980,120,7,5,110,210,24,["#14504C","#124843","#185550"],lit={(2,3)})+f'<rect x="0" y="0" width="1920" height="1080" fill="url(#c2)"/>'
defs=f'<defs><linearGradient id="c2" x1="0" x2="1"><stop offset="0.35" stop-color="{V}"/><stop offset="0.75" stop-color="{V}" stop-opacity="0"/></linearGradient></defs>'
b+=T(80,200,"Thank you",64,750,PAPER)+text(80,270,"Questions about using the Lintel brand go to the Lintel team. This is a draft for review; the mark and palette may still change.",22,400,"#CFE0DC",800,1.5)[0]
bb,w=horiz(PAPER,CU); b+=g(bb,80,760,0.9)
page(defs+b,bg=V,dark=True,num=False)

pdfs=[]
for s in pages:
    out=s.replace(".svg",".pdf"); cairosvg.svg2pdf(url=s,write_to=out); pdfs.append(out)
raw=os.path.join(out_dir(),"guide-raw.pdf"); subprocess.run(["pdfunite",*pdfs,raw],check=True)
subprocess.run(["gs","-sDEVICE=pdfwrite","-dCompatibilityLevel=1.5","-dPDFSETTINGS=/prepress","-dNOPAUSE","-dQUIET","-dBATCH",f"-sOutputFile={out_dir()}/Lintel-Brand-Guidelines-DRAFT.pdf",raw],check=True)
print("pages",len(pages))
