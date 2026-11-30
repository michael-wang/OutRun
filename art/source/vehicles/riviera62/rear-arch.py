import bpy, math, pathlib, sys, time, json
from mathutils import Vector
from functools import lru_cache
from math import sin,cos,pi,sqrt
D=pathlib.Path(__file__).parent
t=time.perf_counter()
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,c,metal=0,rough=.35,coat=0,em=0,alpha=1):
    m=bpy.data.materials.new(name); m.diffuse_color=(*c,alpha); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    for k,v in {'Base Color':(*c,1),'Metallic':metal,'Roughness':rough,'Coat Weight':coat,'Coat Roughness':.17,'Emission Color':(*c,1),'Emission Strength':em,'Alpha':alpha}.items(): p.inputs[k].default_value=v
    if alpha<1: m.surface_render_method='DITHERED'
    return m
red=mat('Rosso Riviera / clearcoat',(.35,.006,.021),.48,.31,.42)
dark=mat('Carbon black',(.009,.011,.014),.2,.3)
grill=mat('Grille metal',(.025,.026,.029),.55,.42)
tire=mat('Tire rubber',(.013,.014,.016),.02,.64)
gold=mat('Satin champagne gold',(.66,.34,.14),.72,.28)
chrome=mat('Polished inner metal',(.47,.52,.58),.82,.22)
leather=mat('Saddle leather',(.56,.206,.065),.03,.48)
seam=mat('Leather piping',(.82,.37,.115),.1,.48)
stop=mat('Ruby red',(.7,.009,.019),.1,.26,0,1.1)
white=mat('Ivory running light',(.95,.82,.61),.19,.22,0,1.2)
glass=mat('Tinted windshield',(.047,.067,.09),.16,.23,.4,0,.35)
def mesh(n,v,f,m,sub=0):
    d=bpy.data.meshes.new(n); d.from_pydata(v,[],f); d.update(); ob=bpy.data.objects.new(n,d); bpy.context.collection.objects.link(ob); ob.data.materials.append(m)
    for p in d.polygons: p.use_smooth=True
    if sub: mo=ob.modifiers.new('Curvature continuity','SUBSURF'); mo.levels=sub; mo.render_levels=sub
    return ob
def rows(n,rs,m,sub=0):
    w=len(rs[0]); return mesh(n,sum(rs,[]),[(i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j) for i in range(len(rs)-1) for j in range(w-1)],m,sub)
def line(n,co,m,r=.012,closed=False):
    c=bpy.data.curves.new(n,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=2; c.resolution_u=16
    p=c.splines.new('POLY'); p.points.add(len(co)-1)
    for q,v in zip(p.points,co): q.co=(*v,1)
    p.use_cyclic_u=closed
    o=bpy.data.objects.new(n,c); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
def blob(n,xyz,scale,m,ang=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=xyz); o=bpy.context.object; o.name=n; o.scale=scale; o.rotation_euler.x=ang; o.data.materials.append(m); [setattr(p,'use_smooth',True) for p in o.data.polygons]; return o
def box(n,xyz,dim,r,m,ang=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz); o=bpy.context.object; o.name=n; o.scale=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.rotation_euler.x=ang; h=o.modifiers.new('Tool radius','BEVEL'); h.width=r; h.segments=4; o.modifiers.new('Stable normals','WEIGHTED_NORMAL'); o.data.materials.append(m); return o
def cat(rows,y,k):
    # PCHIP interpolation for monotone sections and no streaks across axle shifts.
    i=next((j for j in range(len(rows)-1) if y<=rows[j+1][0]),len(rows)-2)
    h=rows[i+1][0]-rows[i][0]; u=max(0,min(1,(y-rows[i][0])/h))
    def tangent(j):
        if j==0 or j==len(rows)-1:
            a,b=rows[max(j-1,0)],rows[min(j+1,len(rows)-1)];return (b[k]-a[k])/(b[0]-a[0])
        p,a,b=rows[j-1:j+2]; h0=a[0]-p[0];h1=b[0]-a[0];d0=(a[k]-p[k])/h0;d1=(b[k]-a[k])/h1
        return 0 if d0*d1<=0 else (3*(h0+h1))/((2*h1+h0)/d0+(h1+2*h0)/d1)
    return (2*u**3-3*u*u+1)*rows[i][k]+(u**3-2*u*u+u)*h*tangent(i)+(-2*u**3+3*u*u)*rows[i+1][k]+(u**3-u*u)*h*tangent(i+1)
# x outer / shoulder z / deck centre z / sill x; carefully relieved fenders and tapering profile.
sections=[
(-2.43,.72,.954,.936,.66),(-2.38,.94,.963,.948,.85),(-2.21,1.08,.991,.974,.96),(-1.92,1.135,1.036,1.001,1.015),(-1.48,1.17,1.114,1.04,1.03),(-1.14,1.15,1.102,1.063,1.018),(-.78,1.085,1.04,1.03,.95),(-.45,1.045,1.008,.995,.916),(.15,1.045,.993,.986,.912),(.50,1.067,1.005,1.008,.939),(.81,1.105,1.053,1.044,.982),(1.19,1.152,1.095,1.063,1.021),(1.49,1.157,1.083,1.025,1.03),(1.85,1.105,1.004,.959,1.006),(2.10,1.022,.901,.883,.96),(2.29,.867,.795,.810,.828),(2.43,.65,.742,.772,.64),(2.465,.42,.734,.748,.41)]
rear=-1.45; front=1.38
ymin,ymax=sections[0][0],sections[-1][0]
ys=sorted(set([round(ymin+(ymax-ymin)*j/158,5) for j in range(159)]+[ymin,ymax,-1.06,.65]))
@lru_cache(maxsize=30000)
def dimensions(y):return [cat(sections,y,k) for k in range(1,5)]

def half_pt(y,s,u):
    w,z,c,b=dimensions(y)
    ax=min(abs(y-front),abs(y-rear)); arch=.55
    low=.243+.083*(max(0,abs(y)-1.97)/.5)**1.6
    if ax<arch: low=max(low,.445+sqrt(arch**2-ax**2))
    hh=low+(z-low)*sin(u*pi*.5)
    fades=min(1,(z-low)/.43)
    side=b+(w-b)*sin(u*pi/2)-.024*sin(pi*u)**2*fades
    flank=math.exp(-((y+.12)/.91)**4)
    side-=fades*flank*.083*math.exp(-((u-(.48-.122*y))/.18)**2)
    side+=fades*flank*.025*math.exp(-((u-(.29-.10*y))/.10)**2)
    if ax<arch+.12:
        influence=min(1,max(0,1-(ax-arch)/.12))
        influence=influence*influence*(3-2*influence)
        side=side*(1-influence)+(w-.050*(1-u))*influence
    if u>=1:side=w-.008
    return (s*side,y,hh)
def half_side(y,s,n=16):return [half_pt(y,s,i/n) for i in range(n+1)]
def smoothstep(e0,e1,v):
    u=max(0,min(1,(v-e0)/(e1-e0)))
    return u*u*(3-2*u)

# The top reference shows a single raised tapered lid. Keep the high point
# within that outline; the outboard haunches are shaped independently.
def lid_extent(y):
    return .40+.40*smoothstep(-2.37,-1.43,y)
def rear_deck_relief(y,f):
    width=dimensions(y)[0]-.008
    lateral=abs(f)*width
    span=lid_extent(y)
    ramp=smoothstep(-2.438,-2.294,y)*(1-smoothstep(-1.41,-1.115,y))
    top=1-smoothstep(span-.17,span+.025,lateral)
    shoulder=.025*math.exp(-((f-.82)/.13)**2)*math.exp(-((y+1.60)/.57)**4)
    return ramp*.121*top + shoulder*(1-f**4)
def rear_brow(y,x):
    # A single shallow crown, level across the emblem, falling toward
    # the lamp tips. This affects both the deck edge and the fascia stamp.
    return .078*(1-smoothstep(.10,1.06,abs(x)))*(1-smoothstep(-2.42,-1.77,y))
def surface(y,x):
    w,z,c,b=dimensions(y); f=abs(x)/(w-.008)
    ridge=.051*math.exp(-((f-.60)/.125)**2)*math.exp(-((y-1.52)/.73)**4)
    rearRise=.035*math.exp(-((f-.80)/.20)**2)*math.exp(-((y+1.50)/.75)**4)
    return z+(c-z)*cos(min(1,max(0,f))*pi/2)+ (ridge+rearRise)*(1-f**4)+rear_deck_relief(y,f)+rear_brow(y,x)
def aperture(y):
    if y<-.96 or y>.64: return 0
    t=(y+.96)/1.60
    return .78*(min(1,sin(pi*t)*2.1)**.33)
# A continuous rear deck strip, welded down the middle. Keep separate
# side surfaces only where the cabin is actually open.
def deck_half(y,s):
    w,*_=dimensions(y); a=aperture(y)
    return [(s*(a+(w-.008-a)*i/22),y,surface(y,a+(w-.008-a)*i/22)) for i in range(23)]
ys=sorted(set(ys+[-.96,.64]))
def make_deck():
    rr=[[ *deck_half(y,-1)[:0:-1], *deck_half(y,1)] for y in ys if y<=-.96]
    rows('Continuous rear deck',rr,red)
make_deck()
for s in (-1,1):
    R=[half_side(y,s) for y in sorted(set([q for q in ys if -2.044<q<1.973]+[-2.044,1.973]))]
    if s>0:R=[list(reversed(r)) for r in R]
    rows('Coachwork / flank '+str(s),R,red)
    deck=[deck_half(y,s) for y in ys if y>=-.96]
    rows('Coachwork / hood and shoulder '+str(s),[row if s>0 else row[::-1] for row in deck],red)
    sy=[y for y in ys if -.96<y<.64]
    line('Cockpit sill '+str(s),[(s*aperture(y),y,surface(y,aperture(y))+.013) for y in sy],dark,.024)
    rows('Inner cockpit liner '+str(s),[[(s*aperture(y),y,surface(y,aperture(y))-.001),(s*aperture(y)*.89,y,.50)] for y in sy],dark)
    for yc in (rear,front):
        pts=[]
        for i in range(49):
            a=.05+(pi-.10)*i/48
            y=yc+.55*cos(a); w,*_=dimensions(y)
            z=.445+.55*sin(a)
            pts.append((s*(w-.049),y,z))
        line('Wheel opening rolled lip '+str(s),pts,red,.010)
        rows('Wheel opening return '+str(s),[[(x,y,z),(x-s*.09,y,z-.023)] for x,y,z in pts],dark)
    # Rocker scallop and subtly inset door seam
    ysill=[-1.00+1.92*i/32 for i in range(33)]
    rows('Carbon rocker '+str(s),[[(s*(dimensions(y)[3]-.037),y,.231),(s*(dimensions(y)[3]+.034),y,.252),(s*(dimensions(y)[3]+.018),y,.288)] for y in ysill],dark)
    for y0 in (-.77,.54):
        co=[]
        for j in range(4,17):
            x,y,z=half_side(y0+.12*(1-j/16),s)[j];co.append((x+s*.005,y,z+.004))
        line('Door cutline',co,grill,.004)
    patch=[]
    outline=[(.490,.787),(.506,.819),(.691,.846),(.727,.806),(.700,.660),(.639,.460),(.600,.412),(.565,.445),(.515,.621)]
    for y,v in outline:
        x,_,z=half_side(y,s,100)[int(v*100)]; patch.append((x+s*.012,y,z))
    x,y,z=half_side(.60,s,100)[64]; vertices=[(x+s*.013,y,z)]+patch
    mesh('Side cooling slot',vertices,[(0,i+1,(i+1)%len(patch)+1) for i in range(len(patch))],dark)
    line('Cooling slot trim',patch,grill,.009,True)
    x,y,z=half_side(-.39,s,100)[87]
    blob('Flush release', (x+s*.003,y,z+.002),(.02,.15,.019),red)
def fascia_info(y,loc,u):
    w,z,c,b=dimensions(y)
    q=min(1,max(0,u)); hu=math.asin(q)*2/pi
    x,_,z=half_pt(y,1,hu)
    return x,z
# Two beveled near-horizontal design breaks across the rear lamp panel.
# Heights in the rear stamping, from the lower edge to the deck lip.
REAR_BREAKS=[(0,.013),(.11,.032),(.23,.020),(.33,.032),(.395,.022),(.49,.042),(.57,.056),(.615,.077),(.66,.071),(.700,.004),(.735,-.047),(.79,-.059),(.855,-.057),(.902,-.042),(.943,.028),(.972,.050),(.993,.014),(1,0)]
def rear_plate_depth(x,q):
    # A wider opening at its base, with sloped cheeks and a real inset floor.
    opening=.410-.065*smoothstep(.315,.582,q)
    across=1-smoothstep(opening-.082,opening+.012,abs(x))
    return .09*across*smoothstep(.325,.391,q)*(1-smoothstep(.531,.596,q))

def valance_edge(x):
    # High shoulders cap the gold ports; the center just clears the plate.
    return .342+.103*math.exp(-((abs(x)-.720)/.182)**4)-.241*smoothstep(.838,1.058,abs(x))

def fascia_pos(x,loc,u):
    end=ymin if loc<0 else ymax
    v=-2.044 if loc<0 else 1.973
    a,b=(end,v) if loc<0 else (v,end)
    q=min(1,max(0,u))
    # Find the intersection with the original cross sections at this height.
    for _ in range(14):
        mid=(a+b)/2; wide=fascia_info(mid,loc,q)[0]
        if (wide<abs(x))==(loc<0): a=mid
        else: b=mid
    y=(a+b)/2
    w,side_z=fascia_info(y,loc,q)
    horiz=(end-y)/(end-v)
    rounding=max(0,1-horiz)**2
    top=surface(y,min(abs(x),dimensions(y)[0]-.008))
    shoulder=dimensions(y)[1]
    fade=max(0,1-abs(x)/max(.05,w))
    dz=(top-shoulder)*q
    if loc<0:
        dz+=rear_brow(y,x)*(smoothstep(.56,.995,q)-q)
    contour=.031*sin(pi*q)**2*rounding+.018*fade*(1-q)**1.2
    # Metal die lines are formed in the surface, not painted stripes.
    # Middle lamp panel recedes between the deck edge and lower belt shoulder.
    if loc<0:
        outside=abs(x)/max(.01,w)
        side_fade=1-smoothstep(.92,1,outside)
        wrap=1-smoothstep(.89,1,outside)
        crease=cat(REAR_BREAKS,q,1)
        contour+=wrap*crease-rear_plate_depth(x,q)
        # Carry the lower scallops from the wheel-side bumper into the diffuser.
        contour-=.038*side_fade*math.exp(-((abs(x)-.78)/.16)**2)*math.exp(-((q-.478)/.093)**2)
    return (x,y+loc*contour,side_z+dz+.59*(u-q))
# The black valance shares its exact boundary with the painted stamping.
# Mapping normalized x to its available width keeps the outer edge matched.
valance=mat('Satin charcoal diffuser',(.025,.028,.032),.18,.43)
valanceRim=mat('Graphite valance tooling',(.047,.050,.054),.32,.34)
lens=mat('Crimson tail lens',(.285,.003,.013),.15,.32,0,.20)
reflector=mat('Ruby lower reflectors',(.23,.006,.012),.15,.34,0,.08)
for loc in [-1,1]:
    if loc<0:
        def rear_row(t,upper):
            out=[]
            for i in range(113):
                a=i/56-1
                q=.26
                for k in range(5):
                    x=fascia_info(-2.044,-1,q)[0]*a
                    edge=valance_edge(x)
                    q=edge+(1-edge)*t if upper else edge*t
                x=fascia_info(-2.044,-1,q)[0]*a
                out.append(fascia_pos(x,-1,q))
            return out
        rows('Rear stamped body / lamp channel and plate pocket',[rear_row(i/48,True) for i in range(49)][::-1],red)
        rows('Full-width black rear diffuser',[rear_row(i/20,False) for i in range(21)][::-1],valance)
    else:
        R=[[fascia_pos(fascia_info(1.973,loc,u)[0]*(2*i/76-1),loc,u) for i in range(77)] for u in [j/24 for j in range(25)]]
        rows('Painted front bumper',R,red)
    lip=[]
    for i in range(77):
        x=fascia_info(-2.044 if loc<0 else 1.973,loc,0)[0]*(2*i/76-1); p=fascia_pos(x,loc,0)
        lip.append([(x,p[1]+loc*.013,p[2]-.032), (x,p[1]+loc*.022,p[2]-.011),(x,p[1]+loc*.009,p[2]+.014)])
    rows('Carbon splitter' if loc==1 else 'Diffuser lower return',lip,dark)
def patch2(name,origin,m,edge,warp,rad=.014):
    n=len(origin); xx=sum(p[0] for p in origin)/n; zz=sum(p[1] for p in origin)/n
    def smooth2(arr):
        new=[]
        for i in range(len(arr)):
            a,b=arr[i],arr[(i+1)%len(arr)]
            for u in (.20,.80):new.append((a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))
        return new
    for _ in range(2):origin=smooth2(origin)
    R=[]
    for u in ([0,.13,.26,.39,.52,.65,.78,.89,1] if name.startswith(('Simple','Inset tail','Crimson inset')) else [0,.33,.67,1]):
        R.append([warp(xx+(x-xx)*u,zz+(z-zz)*u) for x,z in origin+origin[:1]])
    o=rows(name,R,m)
    if edge:line(name+' / bead',R[-1][:-1],edge,rad,True)
    return o
def fascia_map(loc,delta=.010):
    def f(x,u):
        xx,y,z=fascia_pos(x,loc,u); return (xx,y+loc*delta,z)
    return f
# Clean front fascia: one dark shallow opening and two quiet corner silhouettes.
patch2('Simple front intake',[(-.76,.23),(-.71,.58),(-.59,.65),(.59,.65),(.71,.58),(.76,.23),(.63,.14),(-.63,.14)],dark,None,fascia_map(1,.035))
for s in [-1,1]:
    patch2('Simple corner intake',[(s*x,u) for x,u in [(.79,.25),(.73,.62),(.79,.67),(1.005,.58),(1.03,.40),(.94,.23)]],dark,None,fascia_map(1,.027))

for s in [-1,1]:
    # Headlamp cover lies on the actual hood, tapers back into the arch.
    outer=[(.43,2.40),(.61,2.42),(.81,2.31),(.94,2.11),(.98,1.949),(.92,1.978),(.71,2.235)]
    def hoodwarp(x,y,raised=.010):return (s*x,y,surface(y,x)+raised)
    patch2('Tapered headlight housing',outer,dark,grill,hoodwarp,.007)
    line('Ivory LED blade',[hoodwarp(x,y,.024) for x,y in [(.54,2.394),(.63,2.376),(.73,2.316),(.82,2.229),(.89,2.135),(.938,2.041)]],white,.013)
    def tail(x,q,off):return fascia_map(-1,off)(s*x,q)
    outline=[(.275,.812),(.382,.852),(.673,.884),(.956,.878),(1.042,.846),(1.018,.774),(.914,.750),(.594,.760),(.366,.786)]
    patch2('Inset tail lamp surround',outline,dark,None,lambda x,q:tail(x,q,.014))
    patch2('Crimson inset lens',[(.665+(x-.665)*.935,.815+(q-.815)*.78) for x,q in outline],lens,None,lambda x,q:tail(x,q,.026))
    line('Tail signature LED', [tail(.335+.665*i/40,.811+.021*sin(pi*i/40),.038) for i in range(41)],stop,.015)
    # The reflector is a separate unlit lens within the diffuser shoulder.
    patch2('Lower bumper reflector',[(.552,.374),(.599,.406),(.896,.412),(.938,.390),(.891,.368),(.606,.363)],reflector,dark,lambda x,q:tail(x,q,.016),.004)
    px=s*.728
    poly=[(s*x,q) for x,q in [(.548,.086),(.857,.086),(.923,.148),(.889,.291),(.828,.322),(.631,.313),(.520,.164)]]
    # Rounded trapezoid rings stepped in depth, black housing and satin gold.
    def cut(r):
        p=[(px+(x-px)*r,.205+(q-.205)*r) for x,q in poly]
        for _ in range(2):
            p=[(x+(X-x)*v,q+(Q-q)*v) for (x,q),(X,Q) in zip(p,p[1:]+p[:1]) for v in (.19,.81)]
        return p+p[:1]
    def port(r,off):return [fascia_map(-1,off)(x,q) for x,q in cut(r)]
    rows('Moulded graphite exhaust pocket',[port(1.17,.013),port(1.09,.033),port(1.00,.039)],valanceRim)
    rows('Satin gold exhaust bezel',[port(1.0,.039),port(.97,.055),port(.85,.056),port(.80,.039),port(.77,.028)],gold)
    rows('Burnished exhaust inner sleeve',[port(.77,.028),port(.735,.018)],grill)
    patch2('Exhaust black bore',[(px+(x-px)*.77,.205+(q-.205)*.77) for x,q in poly],dark,None,fascia_map(-1,.014))
for x in [-.34,0,.34]:
    q=.122;xp,yp,zp=fascia_map(-1,.015)(x,q)
    box('Diffuser fin',(xp,yp+.019,zp-.024),(.033,.116,.100),.014,valanceRim,.12)
plate_y=fascia_pos(0,-1,.460)[1]
plate_z=fascia_pos(0,-1,.460)[2]
box('Recessed plate rubber frame',(0,plate_y-.017,plate_z),(.518,.033,.117),.011,dark)
box('Rectangular plate',(0,plate_y-.035,plate_z),(.487,.014,.093),.006,grill)
def label(n,word,xyz,size,m,rot):
    d=bpy.data.curves.new(n,'FONT');d.body=word;d.size=size;d.align_x='CENTER';d.align_y='CENTER';d.extrude=.0006
    o=bpy.data.objects.new(n,d);bpy.context.collection.objects.link(o);o.location=xyz;o.rotation_euler=rot;o.data.materials.append(m)
label('Riviera plaque','R I V I E R A   6 2',(0,plate_y-.043,plate_z),.042,seam,(pi/2,0,0))
for loc in (-1,1):
    if loc<0:
        x,y,z=fascia_map(-1,.018)(0,.814)
        line('Rear badge ring',[(.045*cos(i*pi/16),y,z+.035*sin(i*pi/16)) for i in range(32)],chrome,.006,True)
        label('Rear badge','S',(0,y-.010,z),.068,chrome,(pi/2,0,0))
    else:
        y=2.16;z=surface(y,0)+.017
        line('Hood badge ring',[(.040*cos(i*pi/16),y+.025*sin(i*pi/16),z-.013*sin(i*pi/16)) for i in range(32)],chrome,.004,True)
        label('Hood badge','R',(0,y,z+.003),.041,chrome,(-.45,0,pi))
# Wheel reference geometry with a crowned sidewall and shaped swept five spoke layout.
def lathe(n,xc,yc,zc,profile,m,seg=60):
    rs=[[(xc+ux,yc+r*cos(i*pi*2/seg),zc+r*sin(i*pi*2/seg)) for i in range(seg+1)] for ux,r in profile]
    return rows(n,rs,m)
for s in [-1,1]:
    for yc in [rear,front]:
        xc=s*1.055; zc=.46
        def spun(n,prof,m):return lathe(n,xc,yc,zc,[(s*x*.76,r) for x,r in (prof if s>0 else prof[::-1])],m)
        spun('Crowned performance tire',[(-.155,.324),(-.155,.37),(-.143,.419),(-.115,.449),(-.065,.459),(.060,.46),(.105,.452),(.144,.437),(.162,.416),(.168,.380),(.160,.326),(-.155,.324)],tire)
        for x in [-.086,-.041,.041,.086]:
            line('Tread channel',[(xc+s*x,yc+.458*cos(i*pi/40),zc+.458*sin(i*pi/40)) for i in range(80)],dark,.003,True)
        spun('Alloy barrel',[(-.10,.325),(.123,.325),(.155,.336),(.169,.347),(.158,.365),(.136,.372),(.112,.353),(-.10,.353),(-.10,.325)],gold)
        spun('Rotor',[(-.08,.04),(-.08,.28),(-.04,.28),(-.04,.04)],chrome)
        spun('Wheel hub',[(.064,.02),(.064,.105),(.143,.105),(.158,.086),(.16,.02)],gold)
        for i in range(5):
            a=2*pi*i/5+.17
            def point(r,d,z):return (xc+s*z*.76,yc+r*cos(a+d),zc+r*sin(a+d))
            R=[]
            for r,v,w,h in [(.072,0,.28,.152),(.13,-.06,.29,.136),(.239,.005,.12,.119),(.34,.1,.092,.147),(.35,.12,.07,.15)]:
                R.append([point(r,v-w,h-.016),point(r,v-w*.71,h),point(r,v+w*.68,h),point(r,v+w,h-.016)])
            rows('Sweep forged spoke',R,gold,1)
            blob('Lug nut',point(.056,.22,.163),(.009,.011,.011),chrome)
# Dark trimmed, genuinely open cockpit with paired saddle inserts.
box('Vehicle belly',(0,-.04,.305),(1.73,3.66,.13),.051,dark)
box('Tub / floor',(0,-.13,.575),(1.55,1.62,.17),.081,dark)
box('Soft touch dashboard',(0,.444,.957),(1.49,.31,.17),.081,dark,-.035)
box('Transmission tunnel',(0,-.057,.751),(.26,1.18,.24),.072,dark)
box('Saddle armrest',(0,-.347,.89),(.201,.498,.071),.027,leather)
tonneau=mat('Rear cockpit charcoal',(.028,.024,.021),.04,.54)
# Shared black tonneau follows the painted deck; the rear edge rolls down.
panel=[]
for j in range(21):
    u=j/20
    width=.805-.058*u-.085*u**4
    row=[]
    for i in range(33):
        v=i/16-1
        x=v*width
        y=-.727-.635*u+.085*v*v*(1-.78*u)
        h=surface(y,x)+.012+.058*sin(pi*u)**.8*(1-.41*v*v)
        if u<.22: h-=.13*(1-u/.22)**1.4
        row.append((x,y,h))
    panel.append(row)
rows('Black rear cockpit tonneau',panel,tonneau)
for s in (-1,1):
    x=s*.410
    # Low open-cockpit bucket supports the lower back; shoulders and heads are deliberately unobstructed.
    # Slight rearward rake; the front face sits behind the existing animated occupants.
    box('Riviera leather seat cushion',(x,-.367,.595),(.46,.59,.143),.066,leather)
    box('Riviera seat outer back',(x,-.641,.849),(.435,.143,.365),.065,leather,.19)
    box('Riviera dark seat insert',(x,-.572,.857),(.269,.028,.277),.014,tonneau,.19)
    for bx in [-1,1]:
        blob('Riviera leather shoulder bolster',(x+bx*.164,-.588,.863),(.056,.055,.139),leather,.19)
    fair=[]
    for j in range(17):
        u=j/16; y=-.801-.411*u
        width=.209-.069*u
        rise=.036*(1-u)**1.55
        row=[]
        for i in range(21):
            v=i/10-1; xx=x+v*width
            base=surface(min(y,-.96),xx)+.008
            z=base+rise*max(0,1-v*v)**.67
            row.append((xx,y,z))
        fair.append(row)
    rows('Black seat-back fairing',fair,tonneau)
    windshield_attach=(s*.73,.288,1.008)
    line('Swept mirror stalk',[windshield_attach,(s*.90,.25,1.048),(s*1.002,.212,1.09)],dark,.025)
    mirror=blob('Body color mirror',(s*1.052,.197,1.125),(.146,.096,.056),red)
    blob('Mirror glass',(s*1.055,.130,1.124),(.120,.028,.044),chrome)
# Curved windshield bent in plan and side view, with a slender seal.
def wind(x,u):
    w=.82-.194*u; k=x
    return (k*w,.473-.465*u-.112*k*k+.093*u*k*k,1.005+.444*u-.093*u*k*k)
rs=[[wind(2*i/42-1,j/21) for i in range(43)] for j in range(22)]
rows('Windshield glazing',rs,glass)
line('Upper windshield header',rs[-1],dark,.024)
line('Lower windshield seal',rs[0],dark,.022)
for n in [0,-1]:line('Windshield side pillar',[r[n] for r in rs],dark,.030)
a=.51
co=[(-.377+.154*cos(i*pi/40),.119+.154*sin(a)*sin(i*pi/40),1.013+.154*cos(a)*sin(i*pi/40)) for i in range(80)]
line('Leather steering rim',co,dark,.019,True)
for i in range(3):line('Wheel spoke', [(-.377,.119,1.013),co[int(i*80/3)]],chrome,.011)
blob('Wheel center cap',(-.377,.115,1.015),(.055,.027,.044),dark)
box('Center shifter base',(0,.074,.858),(.131,.147,.035),.016,grill)
line('Gear lever',[(0,.059,.86),(0,.031,.97)],chrome,.012)
blob('Gear knob',(0,.031,.975),(.04,.038,.03),dark)
# Recalculate coherent normals on disconnected but volumetric appendage meshes.
opts=set(sys.argv[sys.argv.index('--')+1:]) if '--' in sys.argv else set()
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects: o.select_set(True)
bpy.context.scene.world=bpy.data.worlds.new('Workshop default')
bpy.context.scene.world.use_nodes=True
bpy.context.scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.194,.199,.217,1)
bpy.context.scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.7
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_distance=7.2
        area.spaces.active.region_3d.view_location=(0,0,.76)
        area.spaces.active.region_3d.view_rotation=Vector((4.8,-6.2,3.1)).to_track_quat('Z','Y')
        area.spaces.active.shading.type='MATERIAL'
bpy.context.preferences.filepaths.save_version=0
built=time.perf_counter()
bpy.ops.wm.save_as_mainfile(filepath=str(D/'Riviera62-A-arch.blend'))
saved=time.perf_counter()
bpy.ops.export_scene.gltf(filepath=str(D/'Riviera62-A-arch.glb'),export_format='GLB',export_apply=True, export_yup=True)
exported=time.perf_counter()
print('BENCHMARK',json.dumps(dict(scene_seconds=round(built-t,3),save_seconds=round(saved-built,3),export_seconds=round(exported-saved,3))))
