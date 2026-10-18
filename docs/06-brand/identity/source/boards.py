"""Render one board per mark x palette combination and write combos.json (tournament inputs)."""
import os,sys,json,html
import cairosvg, marks as M
from paths import HERE, out_dir
PAL=json.load(open(os.path.join(HERE,"palettes.json")))
BOARDS=out_dir("boards")
def lum(h):
    h=h.lstrip("#"); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]; return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b): a,b=sorted([lum(a),lum(b)],reverse=True); return (a+.05)/(b+.05)
def setpal(p): M.S,M.P,M.B,M.D=p["tile"],p["main"],p["acc"],p["sec"]
def place(body,x,y,size): return f'<g transform="translate({x} {y}) scale({size/256:.4f})">{body}</g>'
def T(x,y,s,sz=20,c="#333",w=600): return f'<text x="{x}" y="{y}" font-family="Figtree" font-weight="{w}" font-size="{sz}" fill="{c}">{html.escape(s)}</text>'
CON={c[0]:c for c in M.CONCEPTS}
out={}
for p in PAL:
    for L,c in CON.items():
        setpal(p); fn=c[1]
        ic=fn(); icd=fn(True)
        wm=M.primary_wordmark(L,M.S,M.B,True)
        if wm: lk,w=wm
        elif L in "NS": lk,w=M.wm_plain(M.S)
        else: lk,w=M.lockup(ic,ink=M.S)
        b=f'<rect width="1400" height="560" fill="#FBFAF7"/>'
        b+=place(ic,40,60,256)
        x=330
        for s in (64,32,16): b+=place(ic,x,60+(64-s),s); x+=s+30
        b+=T(330,170,"64 / 32 / 16 px",16,"#777")
        b+=f'<rect x="330" y="200" width="300" height="120" rx="16" fill="#1B1F24"/>'+place(icd if False else ic,350,215,90)+place(ic,470,240,60)+place(ic,560,255,30)
        b+=T(330,345,"on a dark home screen",16,"#777")
        k=min(1,700/w); b+=f'<rect x="660" y="40" width="720" height="300" rx="16" fill="#FFFFFF"/>'+f'<g transform="translate(680 {60+(256-256*k)/2}) scale({k:.3f})">{lk}</g>'
        b+=f'<rect x="40" y="380" width="1340" height="150" rx="16" fill="{p["tile"]}"/>'+place(icd,60,395,120)
        if wm: lk2,w2=M.primary_wordmark(L,M.P,M.B,False)
        elif L in "NS": lk2,w2=M.wm_plain(M.P)
        else: lk2,w2=M.lockup(icd,ink=M.P)
        k2=min(0.5,500/w2); b+=f'<g transform="translate(220 {395+(256-256*k2)/2-60}) scale({k2:.3f})">{lk2}</g>'
        for i,kk in enumerate(("tile","main","acc","sec")):
            b+=f'<rect x="{900+i*115}" y="410" width="100" height="70" rx="10" fill="{p[kk]}" stroke="#ccc"/>'+T(900+i*115,505,p[kk],14,"#FFFFFF" if lum(p["tile"])<.2 else "#222")
        b+=T(40,32,f'{L} {c[2]}  ×  {p["name"]}',22,"#222",750)
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="560">{b}</svg>'
        cid=f'{L}-{p["id"]}'
        cairosvg.svg2png(bytestring=svg.encode(),write_to=os.path.join(BOARDS,f"{cid}.png"),output_width=1050)
        out[cid]={"logo":L,"logo_name":c[2],"idea":c[3],"palette":p["name"],"palette_id":p["id"],
          "main_on_tile":round(cr(p["main"],p["tile"]),2),"acc_on_tile":round(cr(p["acc"],p["tile"]),2),"acc_on_main":round(cr(p["acc"],p["main"]),2),"board":f"boards/{cid}.png"}
json.dump(out,open(os.path.join(out_dir(),"combos.json"),"w"),indent=1)
print(len(out))
