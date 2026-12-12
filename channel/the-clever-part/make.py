import math, sys
NAVY="#0D1524"; LIGHT="#E6EBF2"; ORANGE="#FF7A1A"
def gear(cx,cy,ro,rr,n,rot=0.0):
    step=2*math.pi/n; P=lambda r,a:(cx+r*math.cos(a),cy+r*math.sin(a)); teeth=[]
    for i in range(n):
        a=rot+i*step
        x0,y0=P(rr,a-step*.27);x1,y1=P(ro,a-step*.17);x2,y2=P(ro,a+step*.17);x3,y3=P(rr,a+step*.27)
        teeth.append(f'M{x0:.1f},{y0:.1f} L{x1:.1f},{y1:.1f} A{ro},{ro} 0 0 1 {x2:.1f},{y2:.1f} L{x3:.1f},{y3:.1f} Z')
    return teeth
def solid_gear(cx,cy,ro,rr,n,hole,ring,dot):
    s=f'<circle cx="{cx}" cy="{cy}" r="{rr}" fill="{LIGHT}"/>'
    for i,t in enumerate(gear(cx,cy,ro,rr,n,-math.pi/2)):
        s+=f'<path d="{t}" fill="{ORANGE if i==0 else LIGHT}"/>'
    s+=f'<circle cx="{cx}" cy="{cy}" r="{hole}" fill="{NAVY}" stroke="{ORANGE}" stroke-width="{ring}"/>'
    s+=f'<circle cx="{cx}" cy="{cy}" r="{dot}" fill="{LIGHT}"/>'
    return s
def outline_gear(cx,cy,ro,rr,n):
    s=f'<g fill="none" stroke="#24395A" stroke-width="4"><circle cx="{cx}" cy="{cy}" r="{rr}"/><circle cx="{cx}" cy="{cy}" r="{rr*.45:.0f}"/>'
    return s+''.join(f'<path d="{t}"/>' for t in gear(cx,cy,ro,rr,n,0.2))+'</g>'
icon=f'''<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">
<defs><radialGradient id="bg" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#1B2B45"/><stop offset="1" stop-color="{NAVY}"/></radialGradient></defs>
<rect width="800" height="800" fill="url(#bg)"/>{solid_gear(400,410,290,225,10,128,18,42)}</svg>'''
banner=f'''<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440">
<defs><pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#17253B" stroke-width="2"/></pattern>
<radialGradient id="v" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#13213A"/><stop offset="1" stop-color="#0A111D"/></radialGradient>
<style>.t{{font-family:'Inter Display';font-weight:900;fill:#F2F5F9;letter-spacing:-2px}} .m{{font-family:'JetBrains Mono';font-weight:500;letter-spacing:4px}}</style></defs>
<rect width="2560" height="1440" fill="url(#v)"/><rect width="2560" height="1440" fill="url(#grid)"/>
{outline_gear(110,720,420,350,14)}{outline_gear(2450,720,420,350,14)}{outline_gear(520,180,190,155,9)}{outline_gear(2040,1270,190,155,9)}
{solid_gear(735,712,122,94,10,55,8,18)}
<text x="900" y="712" class="t" font-size="120">THE CLEVER <tspan fill="{ORANGE}">PART</tspan></text>
<text x="906" y="790" class="m" font-size="31" fill="#AFC0D6">THE GENIUS HIDING INSIDE ORDINARY THINGS</text>
<text x="906" y="850" class="m" font-size="26" fill="{ORANGE}">NEW VIDEO EVERY WEEK</text></svg>'''
open('icon.svg','w').write(icon); open('banner.svg','w').write(banner)
