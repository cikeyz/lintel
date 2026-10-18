#!/usr/bin/env python3
"""Lintel logo round 4: all 26 concepts A-Z as one consolidated module.
Each concept: icon(bg) -> svg body on a 256 canvas; wordmark(ink, accent) -> (body, width, height) for custom wordmarks."""
import os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from paths import HERE, font, out_dir
FONT=font("figtree-750.ttf")
S="#2F4156"; B="#C2603F"; P="#F6F3EE"; D="#4A5D72"; W="#FFFFFF"
_f=TTFont(FONT); _gs=_f.getGlyphSet(); _cm=_f.getBestCmap(); _hm=_f["hmtx"]

def rr(x,y,w,h,r,c): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def circ(cx,cy,r,c): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
def path(d,c,extra=""): return f'<path d="{d}" fill="{c}" {extra}/>'
def tile(): return rr(0,0,256,256,56,S)

def word(text,x0,baseline,xh,fill,dotless=False,track=-10):
    s=xh/_f["OS/2"].sxHeight
    pen=SVGPathPen(_gs,ntos=lambda v:("%.2f"%v).rstrip("0").rstrip("."))
    x=0; boxes=[]
    for ch in text:
        g=_cm[0x131] if (ch=="i" and dotless) else _cm[ord(ch)]
        bp=BoundsPen(_gs); _gs[g].draw(bp); b=bp.bounds
        boxes.append((ch,x0+(x+b[0])*s,baseline-b[3]*s,x0+(x+b[2])*s,baseline))
        _gs[g].draw(TransformPen(pen,(s,0,0,-s,x0+x*s,baseline)))
        x+=_hm[g][0]+track
    return path(pen.getCommands(),fill), x0+x*s, boxes

def glyph(ch,cx,baseline,cap,fill):
    g=_cm[ord(ch)]; s=cap/_f["OS/2"].sCapHeight
    bp=BoundsPen(_gs); _gs[g].draw(bp); x0,y0,x1,y1=bp.bounds
    pen=SVGPathPen(_gs); w=(x1-x0)*s
    _gs[g].draw(TransformPen(pen,(s,0,0,-s,cx-w/2-x0*s,baseline)))
    return path(pen.getCommands(),fill)

def Lshape(x,y,stem,h,foot,c,r=4):
    return rr(x,y,stem,h,r,c)+rr(x,y+h-stem,foot,stem,r,c)

# ---------------- A to I (rounds 1-3) ----------------
def A(dark=False):
    c=P if dark else B; k=S if dark else W
    return path(f"M64 232 V88 A64 64 0 0 1 192 88 V232 Z M88 88 A16 16 0 0 1 120 88 V168 H168 V200 H88 Z M131 120 A13 13 0 1 0 157 120 A13 13 0 1 0 131 120 Z",c,'fill-rule="evenodd"')
def Bc(dark=False):
    c=P if dark else S
    return path("M32 32 H80 V176 H224 V224 H32 Z",c)+path("M98 158 V32 A126 126 0 0 1 224 158 Z",B)
def C(dark=False):
    c=P if dark else S
    return path("M56 96 A72 72 0 0 1 200 96 V176 H160 V96 A32 32 0 0 0 96 96 Z",B)+path("M56 112 H96 V192 H200 V232 H56 Z",c)
def Dc(dark=False):
    out=tile(); lit={(0,0),(0,1),(0,2),(1,2),(2,2)}
    for c in range(3):
        for r in range(3): out+=rr(44+c*60,44+r*60,48,48,10,P if (c,r) in lit else D)
    return out
def E(dark=False):
    ring=P if dark else S
    fob=("M128 20 C140 20 150 28 156 38 L196 104 C200 110 202 118 202 126 V206 C202 224 188 236 170 236 H86 "
         "C68 236 54 224 54 206 V126 C54 118 56 110 60 104 L100 38 C106 28 116 20 128 20 Z "
         "M128 52 m-14 0 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0 Z M98 120 H124 V182 H160 V206 H98 Z")
    return (f'<g transform="translate(0 10) scale(0.92) translate(11 0) rotate(-14 128 128)">'
            f'<circle cx="128" cy="26" r="26" fill="none" stroke="{ring}" stroke-width="9"/>'
            + path(fob,B,'fill-rule="evenodd"') +
            f'<path d="M118 50 A26 26 0 0 0 138 50" fill="none" stroke="{ring}" stroke-width="9"/></g>')
def door(cx,top,w,h,c,knob):
    kr=w*0.08
    return path(f"M{cx-w/2:.1f} {top+h:.1f} V{top+w/2:.1f} A{w/2:.1f} {w/2:.1f} 0 0 1 {cx+w/2:.1f} {top+w/2:.1f} V{top+h:.1f} Z",c)+circ(f"{cx+w*0.2:.1f}",f"{top+h*0.6:.1f}",f"{kr:.1f}",knob)
def F(dark=False): return tile()+door(128,58,100,140,B,S)
def G(dark=False):
    return (tile()+path("M84 44 H172 V196 H84 Z",B)+path("M132 196 H172 L208 228 H146 Z",P)
            +path("M84 44 L132 58 V186 L84 196 Z",P)+circ(120,124,5,S))
def H(dark=False):
    out=""; third=P if dark else D
    for (x,y,c) in [(36,24,P if dark else S),(36,132,B),(140,132,D if not dark else "#7A8BA0")]:
        out+=rr(x,y,96,96,18,c)+rr(x+30,y+30,36,36,7,S if dark and c==P else P)
    return out
def I(dark=False):
    return rr(28,52,200,152,26,B)+circ(52,76,6,P)+circ(204,76,6,P)+circ(52,180,6,P)+circ(204,180,6,P)+glyph("L",128,176,96,P)

# ---------------- J to Z (round 4) ----------------
def J(dark=False):
    sh=P
    return (tile()+rr(100,72,56,96,6,B)+path("M96 68 L60 56 V184 L96 172 Z",sh)+path("M160 68 L196 56 V184 L160 172 Z",sh)+rr(84,184,88,12,6,P))
def K(dark=False):
    out=tile()+rr(40,52,176,152,14,P)+rr(52,64,152,128,6,B)+rr(52,64,98,128,4,D)
    for x in (60,90,120):
        for y in (72,102,132,162): out+=rr(x,y,22,22,4,P)
    return out+rr(148,64,4,128,0,P)
def L(dark=False):
    return (tile()+rr(60,44,32,172,12,P)+rr(60,176,140,40,12,P)+rr(92,112,108,28,10,B)+rr(108,92,36,20,8,P)+rr(108,156,36,20,8,B))
def M(dark=False):
    return (tile()+'<g transform="translate(0 16)">'+rr(88,56,80,92,8,B)+f'<polyline points="88,64 128,96 168,64" fill="none" stroke="{S}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>'
            +rr(48,128,160,40,20,P)+rr(60,142,136,12,6,D)+"</g>")
def N(dark=False):
    out=rr(16,76,224,104,16,B)
    out+=path("M16 82 L8 88 L16 94 L8 100 L16 106 L8 112 L16 118 L8 124 L16 130 L8 136 L16 142 L8 148 L16 154 L8 160 L16 166 L8 172 L16 178 Z",B)+path("M240 82 L248 88 L240 94 L248 100 L240 106 L248 112 L240 118 L248 124 L240 130 L248 136 L240 142 L248 148 L240 154 L248 160 L240 166 L248 172 L240 178 Z",B)
    out+=f'<rect x="28" y="88" width="200" height="80" rx="10" fill="none" stroke="{P}" stroke-width="4"/>'
    p,xe,_=word("lintel",0,148,34,P); w=xe
    return out+f'<g transform="translate({128-w/2:.1f} 0)">{p}</g>'
def O(dark=False):
    return tile()+path("M76 186 V96 Q76 52 128 52 Q180 52 180 96 V186 H118 L86 214 L92 186 Z",P)+circ(152,134,14,B)
def Pc(dark=False):
    return (tile()+f'<g transform="translate(-12 8)">'+path("M72 40 H128 V144 H196 L212 158 L196 172 L212 186 L196 200 H72 Z",P)
            +path("M72 200 L128 144 V200 Z",B)+rr(86,62,28,8,4,S)+rr(86,80,20,8,4,S)+rr(144,168,32,8,4,S)+"</g>")
def Q(dark=False):
    return (tile()+rr(44,60,168,156,18,P)+path("M44 100 V78 A18 18 0 0 1 62 60 H194 A18 18 0 0 1 212 78 V100 Z",B)
            +rr(84,44,16,32,8,P)+rr(156,44,16,32,8,P)+path("M108 216 V156 A20 20 0 0 1 148 156 V216 Z",S)+circ(140,186,4,B))
def R(dark=False):
    return (tile()+rr(44,44,14,72,7,P)+rr(44,44,160,14,7,P)+rr(86,56,4,42,2,P)+rr(166,56,4,42,2,P)+rr(64,96,128,96,14,B)
            +rr(104,114,20,60,4,P)+rr(104,152,48,22,4,P))
def Sc(dark=False):
    out=path("M12 104 L4 120 L12 136 Z",B)+path("M244 104 L252 120 L244 136 Z",B)+rr(12,64,232,112,18,S)+rr(22,74,212,92,10,P)+circ(30,86,4,S)+circ(226,86,4,S)+circ(30,154,4,S)+circ(226,154,4,S)
    p,xe,_=word("lintel",0,140,40,B)
    return out+f'<g transform="translate({128-xe/2:.1f} 0)">{p}</g>'
def T(dark=False):
    out=tile()+rr(84,104,88,112,0,B)+circ(156,170,6,P)+path("M68 60 H188 L200 104 H56 Z",P)
    out+=path("M98 60 H128 L128 104 H92 Z",D)+path("M158 60 H188 L200 104 H164 Z",D)
    for cx,c in ((74,P),(110,D),(146,P),(182,D)): out+=path(f"M{cx-18} 104 A18 18 0 0 0 {cx+18} 104 Z",c)
    return out
def U(dark=False):
    return (tile()+rr(64,40,40,176,8,P)+rr(64,176,136,40,8,P)+rr(100,136,40,44,0,P)+rr(136,156,40,24,0,P)
            +f'<line x1="120" y1="104" x2="196" y2="144" stroke="{B}" stroke-width="10" stroke-linecap="round"/>')
def V(dark=False):
    return tile()+rr(52,44,24,168,4,P)+rr(52,188,160,24,4,P)+rr(92,84,72,92,10,B)+rr(100,92,56,20,6,P)
def Wc(dark=False):
    return tile()+f'<path d="M92 40 H164 L148 108 H108 Z" fill="{B}" stroke="{B}" stroke-width="12" stroke-linejoin="round"/>'+rr(108,126,40,94,6,P)
def X(dark=False):
    return (tile()+rr(80,32,96,192,22,P)+circ(128,76,22,S)+rr(128,71,48,10,0,S)+rr(104,128,22,68,4,B)+rr(104,174,48,22,4,B))
def Y(dark=False):
    return tile()+rr(100,36,56,184,10,P)+path("M114 220 V178 A14 14 0 0 1 142 178 V220 Z",B)
def Z(dark=False):
    g=rr(92,96,48,64,10,P)+rr(164,96,48,64,10,P)+rr(60,52,28,92,12,B)+rr(60,116,160,28,12,B)
    return tile()+f'<g transform="translate(-12 22)">{g}</g>'

# ---------------- custom wordmarks ----------------
XH=96; BASE=210
def wm_dot(kind,ink=S,acc=B,light_bg=True):
    p,xe,bx=word("lintel",24,BASE,XH,ink,dotless=True)
    _,a,_,b,_=[t for t in bx if t[0]=="i"][0]; s=b-a; cx=(a+b)/2; gap=0.22*XH; top=BASE-XH-gap
    if kind=="F":
        asc=bx[0][2]-0.12*XH; h=top-asc; w=min(s*1.02,h/1.3); extra=door(cx,asc,w,h,acc,W if light_bg else S)
    elif kind=="J":
        pw=s*0.8; sill=0.22*s; asc=bx[0][2]; ph=1.05*s; py=top-sill-0.12*s-ph; sc=ink if light_bg else P
        extra=(rr(f"{cx-pw/2:.1f}",f"{py:.1f}",f"{pw:.1f}",f"{ph:.1f}",f"{s*0.1:.1f}",acc)
               +path(f"M{cx-pw/2-0.08*s:.1f} {py:.1f} L{cx-pw/2-0.35*s:.1f} {py-0.15*s:.1f} V{py+ph+0.15*s:.1f} L{cx-pw/2-0.08*s:.1f} {py+ph:.1f} Z",sc)
               +path(f"M{cx+pw/2+0.08*s:.1f} {py:.1f} L{cx+pw/2+0.35*s:.1f} {py-0.15*s:.1f} V{py+ph+0.15*s:.1f} L{cx+pw/2+0.08*s:.1f} {py+ph:.1f} Z",sc)
               +rr(f"{cx-0.8*s:.1f}",f"{top-sill:.1f}",f"{1.6*s:.1f}",f"{sill:.1f}",f"{sill/2:.1f}",sc))
    elif kind=="W":
        h=1.15*s; y0=top-h
        extra=f'<path d="M{cx-0.6*s:.1f} {y0:.1f} H{cx+0.6*s:.1f} L{cx+0.45*s:.1f} {top:.1f} H{cx-0.45*s:.1f} Z" fill="{acc}" stroke="{acc}" stroke-width="{0.12*s:.1f}" stroke-linejoin="round"/>'
    return p+extra, xe+24
def wm_Y(ink=S,acc=B):
    p,xe,bx=word("lintel",24,BASE,XH,ink,dotless=False)
    _,a,t,b,base=bx[0]; s=b-a; cx=(a+b)/2; w=0.56*s; h=0.95*s
    d=path(f"M{cx-w/2:.1f} {base:.1f} V{base-h+w/2:.1f} A{w/2:.1f} {w/2:.1f} 0 0 1 {cx+w/2:.1f} {base-h+w/2:.1f} V{base:.1f} Z",acc)
    return p+d, xe+24
def wm_plain(ink=S):
    p,xe,_=word("lintel",24,BASE,XH,ink); return p, xe+24

def lockup(icon_body,ink=S,k=176/256):
    s=f'<g transform="translate(40 40) scale({k:.4f})">{icon_body}</g>'
    p,xe,_=word("lintel",40+176+36,40+176-26,92,ink)
    return s+p, xe+40

CONCEPTS=[
 # letter, fn, name, idea, kind ('icon' | 'wordmark' | 'badge'), round, score/25 (Hark/critic), status
 ("A",A,"Doorway L","An arched door slab with the L carved out of it and a knob.","icon",1),
 ("B",Bc,"Swing","The wall and threshold make the L, and the door swing is a quarter circle.","icon",1),
 ("C",C,"Shared arch","Two pieces close one doorway: an arched hood and an L.","icon",1),
 ("D",Dc,"Lit windows","A building at night where the lit windows spell L.","icon",2),
 ("E",E,"Room key tag","The motel key fob you get on move-in day, with the L punched through.","icon",2),
 ("F",F,"Door-dot wordmark","The dot on the i is a small front door.","wordmark",2),
 ("G",G,"Lights on","A door left open with the light on. Someone is home.","icon",3),
 ("H",H,"Stacked units","Three homes stacked into an L, one building with many tenants.","icon",3),
 ("I",I,"Room plate","The number plate on your unit door, and the number is L.","icon",3),
 ("J",J,"Shutter-dot wordmark","The i's dot is a lit window with its shutters open.","wordmark",4),
 ("K",K,"Capiz slide","A capiz sliding window half open, with the room glowing behind it.","icon",4),
 ("L",L,"Bunk L","Side view of a double-deck bed: the post and the lower bunk make the L.","icon",4),
 ("M",M,"Bill in the slot","An envelope half through the door's mail slot.","icon",4),
 ("N",N,"Doormat","A coir doormat that says lintel instead of welcome.","badge",4),
 ("O",O,"Door bubble","A speech bubble shaped like an arched door, with a knob.","icon",4),
 ("P",Pc,"Receipt L","A receipt folded at a right angle into an L.","icon",4),
 ("Q",Q,"Due-day door","A calendar page whose day square is a little door.","icon",4),
 ("R",R,"Hanging shingle","A brick board on a wall bracket, carrying an L.","icon",4),
 ("S",Sc,"Jeepney signboard","lintel painted on a jeepney route board.","badge",4),
 ("T",T,"Awning door","A scalloped awning over a brick doorway, a friendly lintel.","icon",4),
 ("U",U,"Stairwell L","An L whose inside corner steps down like a stair, with a handrail.","icon",4),
 ("V",V,"Plan L","The corner of a floor plan, with one bed drawn in plan view.","icon",4),
 ("W",Wc,"Keystone-dot wordmark","The i's dot is the keystone that locks an arch.","wordmark",4),
 ("X",X,"Door hanger","A brick door-hanger tag with an L, the polite note on your handle.","icon",4),
 ("Y",Y,"Tower l","The first l is a slim tower with a lit door at its base.","wordmark",4),
 ("Z",Z,"Barrel bolt L","The sliding bolt on every Filipino door; its handle makes the L.","icon",4),
]

def svgdoc(body,w=256,h=256,title="Lintel"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}"><title>{title}</title>{body}</svg>\n'

def primary_wordmark(letter,ink=S,acc=B,light=True):
    if letter in "FJW": return wm_dot(letter,ink,acc,light)
    if letter=="Y": return wm_Y(ink,acc)
    return None

if __name__=="__main__":
    out=out_dir("marks")
    for letter,fn,name,*_ in CONCEPTS:
        open(f"{out}/{letter}-icon.svg","w").write(svgdoc(fn(),title=f"Lintel {letter} {name}"))
        open(f"{out}/{letter}-icon-dark.svg","w").write(svgdoc(fn(True),title=f"Lintel {letter} {name} reverse"))
        wm=primary_wordmark(letter)
        if wm: body,w=wm
        elif letter in "NS": body,w=wm_plain()
        else: body,w=lockup(fn())
        open(f"{out}/{letter}-lockup.svg","w").write(svgdoc(body,w,256,title=f"Lintel {letter} lockup"))
    print("ok",len(CONCEPTS))
