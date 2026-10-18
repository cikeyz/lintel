#!/usr/bin/env python3
"""Build the Lintel A-Z logo exploration deck: SVG pages (1920x1080) -> PDF via cairosvg -> pdfunite."""
import os, json, subprocess, html
import cairosvg
from PIL import ImageFont
import marks as M
from paths import HERE, FONT_DIR as FD, out_dir
PG=out_dir("deck-pages")
FONTS={400:ImageFont.truetype(f"{FD}/figtree-400.ttf",100),600:ImageFont.truetype(f"{FD}/figtree-600.ttf",100),700:ImageFont.truetype(f"{FD}/figtree-750.ttf",100)}
S,B,P,D=M.S,M.B,M.P,M.D; INK="#1F2B39"; MUTED="#53657A"; RULE="#DDD6CB"; PAPER="#FBF9F6"
META=json.load(open(os.path.join(HERE,"meta.json")))
WW,HH=1920,1080
pages=[]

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
    lines=wrap(s,size,wt,width) if width else [s]
    o=""
    for i,l in enumerate(lines):
        o+=f'<text x="{x}" y="{y+i*size*lh:.1f}" font-family="Figtree" font-weight="{wt}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{esc(l)}</text>'
    return o, y+len(lines)*size*lh
def T(*a,**k): return text(*a,**k)[0]
def rect(x,y,w,h,r=0,fill=P,stroke=None):
    st=f' stroke="{stroke}" stroke-width="2"' if stroke else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{st}/>'
def place(body,x,y,size,src=256): return f'<g transform="translate({x} {y}) scale({size/src:.4f})">{body}</g>'
def placew(body,w0,h0,x,y,h): k=h/h0; return f'<g transform="translate({x} {y}) scale({k:.4f})">{body}</g>', w0*k

def page(body,num=True,bg=PAPER,title=None,section=None):
    n=len(pages)+1
    chrome=""
    if num:
        chrome+=T(80,1030,"Lintel identity, round 4",18,600,MUTED)+T(1840,1030,f"{n:02d}",18,600,MUTED,anchor="end")
        chrome+=f'<line x1="80" y1="1000" x2="1840" y2="1000" stroke="{RULE}" stroke-width="2"/>'
    if title: chrome+=T(80,130,title,56,700,INK)
    if section: chrome+=T(80,70,section,22,600,B)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="{WW}" height="{HH}" viewBox="0 0 {WW} {HH}"><rect width="{WW}" height="{HH}" fill="{bg}"/>{chrome}{body}</svg>'
    p=os.path.join(PG,f"p{n:02d}.svg"); open(p,"w").write(svg); pages.append(p)

def para(x,y,s,size=26,wt=400,fill=INK,width=760,lh=1.45):
    return text(x,y,s,size,wt,fill,width,lh)

def bullets(x,y,items,size=24,width=760,gap=14,fill=INK):
    o=""
    for it in items:
        o+=rect(x,y-size*0.42,8,8,2,B)
        t,y=text(x+26,y,it,size,400,fill,width-26,1.4); o+=t; y+=gap
    return o,y

CON={c[0]:c for c in M.CONCEPTS}
import re
def grey(body):
    def g(m):
        h=m.group(1); r,gg,b=(int(h[i:i+2],16) for i in (1,3,5)); y=round(0.299*r+0.587*gg+0.114*b)
        return f"#{y:02X}{y:02X}{y:02X}"
    return re.sub(r"(#[0-9A-Fa-f]{6})",g,body)
def icon(l,dark=False): return CON[l][1](dark)

# ---------- 1 cover ----------
o=rect(0,0,WW,HH,0,S)
for i,l in enumerate("OXPIVZ"):
    o+=place(icon(l),1040+(i%3)*270,250+(i//3)*290,230)
o+=T(120,380,"Lintel",120,700,P)+T(120,470,"Logo exploration, A to Z",54,600,P)
o+=T(120,560,"Round 4. 26 directions, scored, critiqued and narrowed to a shortlist.",28,400,"#C9D2DC",)
o+=T(120,900,"Prepared for CK, 18 October 2026",24,600,"#C9D2DC")+T(120,940,"Palette slate, brick and plaster. Wordmark in Figtree 750.",22,400,"#93A3B5")
page(o,num=False,bg=S)

# ---------- 2 how to read ----------
o,y=para(80,230,"This deck collects every direction we've drawn since round 1 and adds sixteen new ones, so you can see the whole field in one place and pick with confidence.",32,400,INK,1100)
items=["A to I are the earlier rounds, redrawn in the brand colours so they compare fairly. J was reworked. K to Z are new.",
 "Each concept gets one page: the mark on light and dark, the lockup with the wordmark, a 64, 32 and 16 px test, the idea, what it means for Lintel, the risks, and a verdict.",
 "Scores are out of 25: clarity, distinction, simplicity, relevance and how it holds at 16 px, five points each. Each score blends my rating with an independent critic's.",
 "The last pages hold the scorecard, the small-size test, the shortlist and my recommendation, and what happens next."]
t,_=bullets(80,y+40,items,26,1100,18); o+=t
o+=rect(1300,220,540,700,12,"#FFFFFF")
o+=T(1340,290,"Verdicts",30,700,INK)
yy=350
for v,dsc in [("Shortlist","Strong enough to take to finished art now."),("Develop","Good idea with a fixable flaw."),("Park","Useful elsewhere: merch, signage, campaigns."),("Cut","Fails the brief. Kept here so we don't redraw it.")]:
    o+=rect(1340,yy-24,14,14,3,{"Shortlist":B,"Develop":S,"Park":D,"Cut":"#B9B2A7"}[v])+T(1370,yy-10,v,26,700,INK)
    t,yy=text(1370,yy+26,dsc,22,400,MUTED,430); o+=t; yy+=36
page(o,title="How to read this deck",section="Introduction")

# ---------- 3 brief ----------
br=META["_brief"]
o,y=para(80,230,br["summary"],30,400,INK,820)
t,_=bullets(80,y+30,br["learned"],24,820,14); o+=t
o+=rect(1000,200,840,760,12,"#FFFFFF")
o+=T(1040,270,"What a good Lintel mark must do",30,700,INK)
t,_=bullets(1040,330,br["criteria"],24,760,16); o+=t
page(o,title="The brief, and what the last three rounds taught us",section="Brief")

# ---------- 4 the word ----------
o,y=para(80,230,"A lintel is the beam over a door or window. It carries the load of the wall above, so the opening below can stay open and people can come and go. The sill is its partner at the bottom; it carries nothing.",30,400,INK,820)
o+=para(80,y+30,"That's a precise picture of the product. Lintel carries the admin weight above every unit (bills, payments, repairs, move-ins) so the people living below it don't have to think about it.",30,400,INK,820)[0]
o+=T(80,y+330,"Source: Wikipedia, Lintel (accessed 18 Oct 2026).",18,400,MUTED)
# diagram
gx,gy=1060,240
o+=rect(gx,gy,760,620,12,"#FFFFFF")
o+=rect(gx+120,gy+80,520,70,6,"#B9B2A7")
for r in range(4):
    for c in range(6): o+=rect(gx+120+c*88+(44 if r%2 else 0)-(44 if r%2 else 0),gy+160+r*0,0,0)
o+=rect(gx+120,gy+150,520,40,0,B)+rect(gx+120,gy+190,170,330,0,"#B9B2A7")+rect(gx+470,gy+190,170,330,0,"#B9B2A7")
o+=rect(gx+290,gy+190,180,330,0,P)
o+=T(gx+380,gy+250,"the opening",22,600,MUTED,anchor="middle")
o+=T(gx+380,gy+60,"wall above",20,600,MUTED,anchor="middle")+T(gx+660,gy+176,"lintel",20,700,B)
o+=T(gx+380,gy+570,"The lintel (brick) carries the wall so the door can stay open.",22,400,MUTED,anchor="middle")
page(o,title="What the word gives us",section="Meaning")

# ---------- 5 landscape ----------
o,y=para(80,220,"Most property brands reach for the same handful of things. Each one is a reason a mark gets forgotten.",28,400,INK,1700)
rows=META["_cliches"]; yy=300
o+=T(80,yy,"Cliché",22,700,MUTED)+T(560,yy,"How crowded",22,700,MUTED)+T(860,yy,"Where it shows up",22,700,MUTED)
for c,s,w in rows:
    yy+=56; o+=f'<line x1="80" y1="{yy-38}" x2="1840" y2="{yy-38}" stroke="{RULE}" stroke-width="2"/>'
    o+=T(80,yy,c,24,600,INK)+T(560,yy,s,24,400,B if s in ("Extreme","Very high") else INK)+T(860,yy,w,22,400,MUTED)
yy+=70
t,_=para(80,yy,META["_landscape_note"],24,400,INK,1700); o+=t
page(o,title="The category, and what to stay away from",section="Research")

# ---------- 6 inspiration ----------
o,y=para(80,220,"Concrete, single-idea marks from in and out of the category, and the lesson each one gives us.",28,400,INK,1700)
cards=META["_inspiration"]
for i,(name,why,lesson,src) in enumerate(cards):
    x=80+(i%3)*590; yy=290+(i//3)*350
    o+=rect(x,yy,560,320,12,"#FFFFFF")
    o+=T(x+30,yy+56,name,26,700,INK)
    t,y2=text(x+30,yy+100,why,20,400,MUTED,500,1.4); o+=t
    t,y2=text(x+30,y2+14,"For Lintel: "+lesson,20,600,INK,500,1.4); o+=t
    o+=T(x+30,yy+300,src,15,400,"#8A97A6")
page(o,title="Inspiration",section="Research")

# ---------- 7 PH cues ----------
o,y=para(80,220,"Things every Filipino renter has touched or seen. Any of them can make the mark feel like ours rather than imported.",28,400,INK,1700)
for i,(name,dsc) in enumerate(META["_ph"]):
    x=80+(i%3)*590; yy=300+(i//3)*320
    o+=rect(x,yy,560,290,12,"#FFFFFF")+T(x+30,yy+56,name,26,700,INK)
    o+=text(x+30,yy+100,dsc,21,400,MUTED,500,1.45)[0]
page(o,title="Philippine cues worth borrowing",section="Research")

# ---------- 8 constants ----------
o=""
sw=[("Slate","#2F4156","Structure and text. Steady, not corporate blue."),("Brick","#C2603F","The warm accent. Owns the symbol."),("Plaster","#F6F3EE","Walls and backgrounds."),("Dim slate","#4A5D72","Supporting fills only.")]
for i,(n,h,d) in enumerate(sw):
    x=80+i*300; o+=rect(x,220,270,200,12,h,RULE if h=="#F6F3EE" else None)+T(x,470,n,26,700,INK)+T(x,505,h,22,400,MUTED)+text(x,545,d,20,400,MUTED,260)[0]
o+=T(80,720,"lintel",160,700,S)
o+=T(80,800,"Figtree 750, lowercase, -10 tracking. Rounded terminals make it friendly; geometric bones keep it orderly.",22,400,MUTED)
o+=T(1340,250,"App tile",26,700,INK)+place(M.tile(),1340,280,220)+text(1340,540,"256 grid, corner radius 56. Symbols sit inside a 176 px live area.",20,400,MUTED,460)[0]
page(o,title="Constants across every concept",section="System")

# ---------- 9 overview ----------
o=""
for i,c in enumerate(M.CONCEPTS):
    l=c[0]; x=80+(i%9)*196; yy=200+(i//9)*260
    o+=place(icon(l),x+18,yy,150)
    t,y3=text(x+18,yy+184,f"{l}  {c[2]}",17,600,INK,170,1.25); o+=t
    o+=T(x+18,y3+2,f"{META[l]['score']}/25  {META[l]['verdict']}",15,400,B if META[l]['verdict']=="Shortlist" else MUTED)
page(o,title="All 26 at a glance",section="Overview")

# ---------- concept pages ----------
for c in M.CONCEPTS:
    l,fn,name,idea,kind,rnd=c; m=META[l]
    o=""
    nx=80+tw(l,120,700)+32
    o+=T(80,150,l,120,700,B)+T(nx,150,name,56,700,INK)
    o+=T(nx,190,f"Round {rnd}" + ("  (reworked)" if l=="J" else ""),22,600,MUTED)
    # big mark
    wm=M.primary_wordmark(l)
    o+=rect(80,240,520,520,16,"#FFFFFF")
    if wm:
        g,wd=placew(wm[0],wm[1],256,0,0,256*440/wm[1]); o+=f'<g transform="translate({340-wd/2:.0f} {500-128*440/wm[1]:.0f})">{g}</g>'
    else: o+=place(fn(),130,290,420)
    o+=rect(620,240,250,250,16,"#FFFFFF")+place(grey(fn()),645,265,200)+T(745,480,"Greyscale",16,600,MUTED,anchor="middle")
    o+=rect(620,510,250,250,16,P,RULE)
    for j,sz in enumerate((64,32,16)):
        o+=place(fn(),650+[0,90,150][j],600+(64-sz)//2,sz)
    o+=T(650,700,"64, 32, 16 px",18,600,MUTED)
    # lockup
    if wm: body,w0=M.lockup(fn())
    elif l in "NS": body,w0=M.wm_plain()
    else: body,w0=M.lockup(fn())
    o+=rect(80,780,790,190,16,"#FFFFFF")
    g,wd=placew(body,w0,256,0,0,150)
    if wd>740: g,wd=placew(body,w0,256,0,0,150*740/wd)
    o+=f'<g transform="translate({475-wd/2:.0f} 800)">{g}</g>'
    # notes
    x=940; y=262
    for head,key in (("The idea","idea"),("What it says about Lintel","meaning"),("Risks","risks"),("If we keep it","fix")):
        o+=T(x,y,head,24,700,INK); t,y=text(x,y+38,m[key],24,400,"#334354",880,1.38); o+=t; y+=24
    # score bar
    o+=rect(x,860,880,110,12,"#FFFFFF")
    o+=T(x+30,912,f"{m['score']}/25",44,700,B)+T(x+200,905,m['verdict'],28,700,INK)
    o+=T(x+200,942,m['breakdown'],18,400,MUTED)
    page(o)

# ---------- small size test ----------
o=para(80,220,"Every mark at real app and favicon sizes, in colour and in greyscale. If you can't tell it apart from its neighbours here, a tenant won't on their home screen.",26,400,INK,1700)[0]
o+=rect(80,290,1760,300,12,"#FFFFFF")+rect(80,620,1760,300,12,"#FFFFFF")+T(1820,575,"Colour",18,600,MUTED,anchor="end")+T(1820,905,"Greyscale",18,600,MUTED,anchor="end")
for i,c in enumerate(M.CONCEPTS):
    l=c[0]; x=110+i*66
    o+=place(c[1](),x,320,48)+place(c[1](),x+8,390,32)+place(c[1](),x+16,440,16)+T(x+24,560,l,18,700,MUTED,anchor="middle")
    o+=place(grey(c[1]()),x,650,48)+place(grey(c[1]()),x+8,720,32)+place(grey(c[1]()),x+16,770,16)+T(x+24,890,l,18,700,MUTED,anchor="middle")
page(o,title="The 16 px test",section="Evaluation")

# ---------- honest take ----------
o,y=para(80,230,META["_honest"]["lead"],34,600,INK,1100)
t,_=bullets(80,y+40,META["_honest"]["points"],26,1100,18); o+=t
o+=rect(1300,220,540,700,12,"#FFFFFF")+T(1340,290,"Near-duplicates",30,700,INK)
yy=350
for grp,keep in META["_honest"]["dupes"]:
    o+=T(1340,yy,grp,24,700,INK); t,yy=text(1340,yy+34,keep,21,400,MUTED,460,1.35); o+=t; yy+=22
page(o,title="The honest take",section="Evaluation")

# ---------- scorecard ----------
order=sorted([c[0] for c in M.CONCEPTS],key=lambda l:-META[l]["score"])
o=""
for i,l in enumerate(order):
    col=i//13; r=i%13; x=80+col*890; yy=230+r*56
    o+=place(icon(l),x,yy-34,44)+T(x+64,yy,f"{l}  {CON[l][2]}",22,600,INK)+T(x+520,yy,f"{META[l]['score']}",22,700,B)+T(x+590,yy,META[l]['verdict'],22,400,MUTED)
    o+=f'<line x1="{x}" y1="{yy+16}" x2="{x+840}" y2="{yy+16}" stroke="{RULE}" stroke-width="1.5"/>'
o+=T(80,980,"Verdicts weigh more than the score: A and B were already rejected by you, and N and S are parked for merch and campaigns rather than as the logo.",20,400,MUTED)
page(o,title="Scorecard",section="Evaluation")

# ---------- shortlist ----------
rec=META["_recommendation"]
o=para(80,220,rec["intro"],28,400,INK,1700)[0]
for i,(l,why) in enumerate(rec["shortlist"]):
    x=80+i*590
    o+=rect(x,300,560,640,16,"#FFFFFF")+place(icon(l),x+150,340,260)
    o+=T(x+30,660,f"{l}  {CON[l][2]}",30,700,INK)+(T(x+30,700,f"{META[l]['score']}/25, my pick",22,700,B) if i==0 else T(x+30,700,f"{META[l]['score']}/25",22,600,MUTED))
    o+=text(x+30,750,why,22,400,"#334354",500,1.45)[0]
page(o,title="The shortlist",section="Recommendation")

# ---------- recommended system ----------
l=rec["shortlist"][0][0]; fn=CON[l][1]
o=para(80,220,rec["system"],26,400,INK,1700)[0]
# phone home row
o+=rect(80,300,560,640,40,"#1B2531")
apps=[("#3B7D5B",None),("#E3B341",None),(None,l),("#6C8EBF",None)]
for i,(colr,ll) in enumerate(apps):
    x=130+i*125; yy=380
    o+=place(fn(),x,yy,96) if ll else rect(x,yy,96,96,24,colr)
    o+=T(x+48,yy+128,"Lintel" if ll else ["Maps","Notes","","Bank"][i],18,600,"#E8ECF0",anchor="middle")
for r2 in range(2):
    for i2 in range(4): o+=rect(130+i2*125,560+r2*150,96,96,24,["#5B6B7C","#7C6F64","#4F7A8C","#8C5B5B"][(i2+r2)%4])
o+=T(360,880,"Home screen",20,600,"#93A3B5",anchor="middle")
# browser tab
o+=rect(680,300,560,300,16,"#FFFFFF")+rect(700,320,300,56,10,"#EEF0F2")+place(fn(),716,334,28)+T(760,357,"Bills, Lintel",20,400,INK)
o+=place(fn(),1030,334,28)+T(1072,357,"Bookmark",20,400,INK)+place(fn(),716,420,16)+T(744,433,"Favicon at 16 px",18,400,INK)+place(fn(),716,460,32)+T(760,482,"Favicon at 32 px",18,400,INK)+T(700,570,"Browser",20,600,MUTED)
# door plaque
o+=rect(680,640,560,300,16,"#B9B2A7")+rect(780,690,360,200,16,S)
g,wd=placew(M.lockup(fn(),P)[0],M.lockup(fn(),P)[1],256,0,0,110); o+=f'<g transform="translate({960-wd/2:.0f} 735)">{g}</g>'
o+=T(700,925,"Building plaque",20,600,"#2F4156")
# lockups
lk,w0=M.lockup(fn()); g,wd=placew(lk,w0,256,0,0,160); o+=rect(1280,300,560,300,16,"#FFFFFF")+f'<g transform="translate({1560-wd/2:.0f} 370)">{g}</g>'
lk2,w2=M.lockup(fn(True),P); g,wd=placew(lk2,w2,256,0,0,160); o+=rect(1280,640,560,300,16,S)+f'<g transform="translate({1560-wd/2:.0f} 710)">{g}</g>'
page(o,title=f"How {l} would live in the world",section="Recommendation")

# ---------- next steps ----------
o,y=para(80,230,"Here's how we get from this deck to a finished, usable kit.",32,400,INK,1200)
t,_=bullets(80,y+40,META["_next"],26,1200,18); o+=t
page(o,title="What happens next",section="Next steps")

pdfs=[]
for p in pages:
    q=p[:-4]+".pdf"; cairosvg.svg2pdf(url=p,write_to=q); pdfs.append(q)
raw=os.path.join(out_dir(),"deck-raw.pdf")
subprocess.run(["pdfunite",*pdfs,raw],check=True)
out=os.path.join(out_dir(),"Lintel-Logo-Exploration-A-to-Z.pdf")
subprocess.run(["gs","-sDEVICE=pdfwrite","-dCompatibilityLevel=1.5","-dPDFSETTINGS=/prepress","-dNOPAUSE","-dQUIET","-dBATCH",f"-sOutputFile={out}",raw],check=True)
print(out,len(pages))
