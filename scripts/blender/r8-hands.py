"""R8 steering and door-rest hands. Run from the repository root in Blender 4.5 LTS.
All design measurements are in car-space millimetres. Rebuild into a separate scratch
directory so hand edits to a saved master are never lost.
"""
import bpy,bmesh,numpy as np,json,math,pathlib
from mathutils import Vector as V,Matrix
from math import pi,cos,sin,exp,sqrt
p=pathlib.Path.cwd()/'test-results'/'r8-rebuild'
p.mkdir(exist_ok=True,parents=True)
if (p/'R8-hands.blend').exists(): raise FileExistsError('Preserve previous R8-hands.blend before rebuilding.')
bpy.ops.wm.read_factory_settings(use_empty=True)
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
H=V((-410,1065,-75));N=V((0,sin(.34),cos(.34)));U=N.cross(X)
a=.475;R=X*cos(a)+U*sin(a);T=N.cross(R);P=H+170*R
def grip(r,t,z):return P+r*R+t*T+z*N
RW=grip(34,-23,106);E=V((-159,904.5,291))
LW=V((-798.5,1011.6,165));LE=V((-899.4,1053.7,414))
F=(LW-LE).normalized()
B=(F.cross(Y)+Y*.165).normalized();D=B.cross(F).normalized()
def left(x,f,h):return LW+B*x+F*f+D*h
def mat(name,c):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);return m
skin=mat('Driver • warm ochre',(.805,.344,.173));cuticle=mat('Nail • satin',(.83,.402,.249))
def obj(name,v,f,m):
 me=bpy.data.meshes.new(name);me.from_pydata([tuple(.001*V((x,-z,y))) for x,y,z in v],[],f);me.update()
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(me);bm.free()
 o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);me.materials.append(m);return o
def focus(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def modifier(o,name,k,**params):
 mod=o.modifiers.new(name,k)
 for key,val in params.items():setattr(mod,key,val)
 bpy.ops.object.modifier_apply(modifier=mod.name)
def curve(xs,count=3):
 def tangent(i):return (xs[min(len(xs)-1,i+1)]-xs[max(0,i-1)])*.5
 out=[]
 for i,j in zip(range(len(xs)-1),range(1,len(xs))):
  for k in range(count):
   t=k/count
   out.append(xs[i]*(1-t*t*(3-2*t))+xs[j]*(t*t*(3-2*t))+t*(1-t)*((1-t)*tangent(i)-t*tangent(j)))
 return out+[xs[-1]]
def tube(vs,fs,points,wide,n=22,count=3,dorsal=0):
 cs=curve([r[0] for r in points],count);sizes=curve([V([r[1],r[2]]) for r in points],count)
 for i,(c,(w,h)) in enumerate(zip(cs,sizes)):
  di=(cs[min(len(cs)-1,i+1)]-cs[max(0,i-1)]).normalized()
  b=(wide-di*di.dot(wide)).normalized();up=di.cross(b)
  start=len(vs)
  for j in range(n):
   phi=j*2*pi/n;u,v=cos(phi),sin(phi)
   vs.append(c+b*(w*u)+up*(h*v))
  if i:
   for j in range(n):
    a=start+j;b=start+(j+1)%n
    fs.append((a-n,b-n,b,a))
  else:fs.append(tuple(reversed(range(start,start+n))))
 fs.append(tuple(range(start,start+n)))
def nail(c,axis,out,width,length):
 ax=axis.normalized();n=(out-ax*ax.dot(out)).normalized();b=ax.cross(n)
 v=[];f=[]
 for i in range(6):
  u=i/5
  for j in range(7):
   q=(j-3)/3
   v.append(c+ax*(length*(u-.5)+q*q*(1.3-2.25*u))+b*q*width*(.93+.1*sin(pi*u))+n*(.62-1.69*q*q-1.85*(u-.45)**2))
   if i*j:
    k=i*7+j;f.append([k-8,k-7,k,k-1])
 return v,f
def as_car(c):return V((c[0],c[2],-c[1]))*1000
def pos(x):return V((x[0],-x[2],x[1]))*.001
def path(frame,rows):return [(frame(*r[:3]),*r[3:]) for r in rows]
def stem(wrist,elbow):return [(wrist-(wrist-elbow).normalized()*t,w,h) for t,w,h in [(73,31.5,24.9),(42,30.5,24),(16,30,22.9),(0,31,22.4)]]
def armature(side,wrist,elbow,digits):
 rig=bpy.data.armatures.new('Hand.'+side);o=bpy.data.objects.new('R8 • '+side,rig);bpy.context.collection.objects.link(o);focus(o);bpy.ops.object.mode_set(mode='EDIT')
 root=rig.edit_bones.new('palm.'+side);root.head=pos(wrist);root.tail=pos(digits[1][0])
 for digit,chain in zip(('Index','Middle','Ring','Little','Thumb'),digits):
  parent=root
  for i,(s,t) in enumerate(zip(chain,chain[1:])):
   b=rig.edit_bones.new('%s.%d.%s'%(digit,i+1,side));b.head=pos(s);b.tail=pos(t);b.parent=parent;b.use_connect=i>0;parent=b
 bpy.ops.object.mode_set(mode='OBJECT');o.show_in_front=True;rig.display_type='OCTAHEDRAL';return o
def bind(ob,rig,nailindex=None):
 ob.parent=rig
 bones=rig.data.bones
 for b in bones:ob.vertex_groups.new(name=b.name)
 if nailindex is not None:
  ob.vertex_groups[3*(nailindex+1)].add(list(range(len(ob.data.vertices))),1,'REPLACE')
 else:
  v=np.array([list(a.co*1000) for a in ob.data.vertices]);dist=[]
  for j,b in enumerate(bones):
   a=np.array(b.head_local*1000);u=np.array((b.tail_local-b.head_local)*1000)
   d=v-a-np.clip((v-a)@u/(u@u),0,1)[:,None]*u
   dist.append(np.linalg.norm(d,axis=1)/(1.5 if j==0 else 1.22 if j>=13 else 1))
  ds=np.array(dist).T
  for i,kv in enumerate(np.argsort(ds,axis=1)[:,:3]):
   weights=np.exp(-.012*(ds[i,kv]**2-np.min(ds[i,kv])**2))
   for j,w in zip(kv,weights/weights.sum()):
    if w>.00001:ob.vertex_groups[int(j)].add([i],float(w),'REPLACE')
 ob.modifiers.new('Editable finger chains','ARMATURE').object=rig
from mathutils.bvhtree import BVHTree
def occlusion(o,side):
 me=o.data;me.update()
 vs=[v.co*1000 for v in me.vertices];pts=list(vs)
 faces=[list(f.vertices) for f in me.polygons]
 if side=='R':
  for i in range(96):
   for j in range(14):
    a=2*pi*i/96;b=2*pi*j/14
    pts.append(pos(H+(X*cos(a)+U*sin(a))*(170+18*cos(b))+N*(18*sin(b)))*1000)
  for i in range(96):
   for j in range(14):
    k=len(vs)+14*i+j;d=len(vs)+14*((i+1)%96)+j;dj=(j+1)%14-j
    faces.extend([[k,d,d+dj],[k,d+dj,k+dj]])
 tree=BVHTree.FromPolygons(pts,faces)
 res=[]
 for v,c in zip(me.vertices,vs):
  normal=v.normal;frame=normal.to_track_quat('Z','Y')
  shade=0
  for i in range(32):
   a=2.39996323*i;r=sqrt((i+.5)/32)
   direction=frame@V((r*cos(a),r*sin(a),sqrt(1-r*r)))
   hit=tree.ray_cast(c+normal*.12,direction,29)[3]
   if hit!=None:shade+=(1-hit/29)**.7
  res.append(round(shade/32,3))
 return res
hands={}
def build(side):
 vs=[];fs=[];nails=[];digits=[]
 if side=='R':
  wrist=RW;elbow=E
  tube(vs,fs,stem(RW,E)+path(grip,[(34,-13,87,34,21),(32,-5,65,41,22),(31,1,46,46,20),(33,3,29,44,16.8),(33,3,17,42,13),(32,3,10,32,9),(29,3,5,19,5)]),T,36)
  # Full metacarpal heads and flat phalanges. The grip rises with the rim in the palm.
  for i,(t,w,k,reach) in enumerate([(33,10.0,1,.94),(10.8,10.6,0,1.06),(-10.8,9.76,1,1),(-31.4,8.43,5,.83)]):
   def limb(x,z,u):return grip(x-(t+u)**2/340,t+u,z)
   y=(1.3-i*.90)
   m=limb(34.3,13+k,0);pip=limb(26.7,-20+1.3*k,y);dip=limb(-6.5,-29.3+1.2*k,y*1.7);tip=limb(-27.5,3+(reach-1)*73,y*2.0)
   if i==3:dip=limb(2,-28.5,y);pip=limb(26,-16,y)
   c=limb(-23,-19+(1-reach)*53,y*1.8)
   chain=[m,pip,dip,tip];digits.append(chain)
   seq=[(limb(39,38+k,0),.69),(limb(37,24+k,0),1.11),(m,1.12),(m.lerp(pip,.43),.98),(m.lerp(pip,.73),.934),(pip,1.044),(pip.lerp(dip,.22),.951),(pip.lerp(dip,.60),.90),(dip,.926),(c,.857),(c.lerp(tip,.64),.821),(tip,.70),(tip+(tip-c).normalized()*4,.23)]
   tube(vs,fs,[(q,w*s,w*s*1.025) for q,s in seq],T)
   axis=(tip-c).normalized()
   nails.append(nail(tip-axis*6.7-R*(w*.76),axis,-R,w*.567,w*1.15))
  thumb=path(grip,[(27,5,76,14,14),(21,16,61,21,19),(6,24,46,18,17),(-10,32,33,14.2,13.9),(-21,42,23,13.1,12.2),(-27,50,13,11.4,12.1),(-30,54,3,10.4,10.2),(-32,56,-5,8.5,8.7),(-33,56,-10,2,3)])
  tube(vs,fs,thumb,T)
  digits.append([thumb[j][0] for j in [1,3,5,7]])
  nails.append(nail(grip(-39.9,54,3),thumb[7][0]-thumb[5][0],-R+T*.38,6.9,14))
 else:
  wrist=LW;elbow=LE
  tube(vs,fs,stem(LW,LE)+path(left,[(0,15,1,34,22.8),(1,34,1.5,40,21.5),(2,52,.3,44,18),(2,67,-2,45,16.3),(3,77,-4,40,13.7),(4,82,-6,29,8.4)]),B,36)
  # Fingers relax progressively from index to pinky, rather than bending as one board.
  for i,(x,w,at,n,spread,angle) in enumerate([(34,9.95,78,78,.095,.27),(11.6,10.6,82,84,.002,.41),(-10.5,9.78,77,79,-.076,.55),(-30.8,8.79,68,65,-.21,.67)]):
   m=left(x,at,-3-i*.96)
   def step(c,t,l,s):return c+(F*cos(t)-D*sin(t)+s*B)*l
   pip=step(m,angle,n*.47,spread);dip=step(pip,angle+.39+.055*i,n*.29,spread+.045);tip=step(dip,angle+.59+.047*i,n*.24,spread+.10)
   digits.append([m,pip,dip,tip]);ax=(tip-dip).normalized()
   seq=[(left(x*.61,36,3),.65),(left(x*.87,at-17,-1),1.07),(m,1.135),(m.lerp(pip,.45),.971),(m.lerp(pip,.78),.925),(pip,1.016),(pip.lerp(dip,.25),.913),(pip.lerp(dip,.73),.871),(dip,.901),(dip.lerp(tip,.56),.832),(tip,.744),(tip+ax*4,.57),(tip+ax*6.7,.18)]
   tube(vs,fs,[(q,w*s,w*s*1.056) for q,s in seq],B)
   nails.append(nail(tip-ax*4.1+B.cross(ax).normalized()*(w*.82),ax,D,w*.548,w*1.19))
  thumb=path(left,[(16,22,-6,13,13),(24,32,-10,21,17),(35,43,-17,18,17),(43,56,-24,14.8,14.5),(50,67,-33,12.7,12.2),(54,78,-41,12,12),(56,82,-43,10.9,10.6),(55,91,-47,8.5,9),(54,96,-49,3,3)])
  tube(vs,fs,thumb,D)
  digits.append([thumb[i][0] for i in [1,3,5,7]])
  nails.append(nail(left(66,83,-42),thumb[7][0]-thumb[5][0],B+D*.24,6.5,14))
 palm=obj('Grip' if side=='R' else 'Rest',vs,fs,skin);focus(palm)
 palm.data.remesh_voxel_size=.00118;palm.data.use_remesh_preserve_volume=True
 bpy.ops.object.voxel_remesh()
 modifier(palm,'Join finger roots','SMOOTH',iterations=4,factor=.52)
 # Shape to the actual walnut rim. Prevent the inside pads crossing into the wood.
 if side=='R':
  for v in palm.data.vertices:
   c=as_car(v.co);rel=c-H;rim=H+(rel-N*rel.dot(N)).normalized()*170
   delta=c-rim;dist=delta.length
   if dist<18.55:v.co=pos(rim+delta.normalized()*(18.44+.015*dist))
 n=len(palm.data.polygons);print(side,n,flush=True)
 modifier(palm,'Sculpt resolution','DECIMATE',ratio=min(1,3270/n),use_collapse_triangulate=True)
 # Shape after decimation so the palm wrap, finger pads and rim clearances
 # keep their original topology. Elliptical expansion fades into the palm.
 axis=(wrist-elbow).normalized()
 wide=T if side=='R' else B
 # Blend in planes perpendicular to a common axis, following the natural
 # change of direction from shaft to palm without folding the inner wrist.
 palm_axis=(grip(32,-5,65)-RW).normalized() if side=='R' else axis
 along=(axis+palm_axis).normalized()
 lateral=(wide-along*wide.dot(along)).normalized();normal=along.cross(lateral)
 def smooth(a,b,x):
  f=max(0,min(1,(x-a)/(b-a)));return f*f*(3-2*f)
 for vert in palm.data.vertices:
  p0=as_car(vert.co);offset=p0-wrist;f=offset.dot(along)
  if f>55:continue
  center=axis.lerp(palm_axis,smooth(-16,22,f))*(f/axis.dot(along))
  r=offset-center
  broad=1-smooth(-52,7,f);falloff=1-smooth(0,53,f)
  if side=='R':
   w=(.083+.087*broad)*falloff
   h=(.212+.123*broad)*falloff
  else:
   w=(.006+.16*(1-smooth(-54,-17,f))+.027*smooth(-10,12,f))*falloff
   h=(.158+.1*broad)*falloff
  vert.co=pos(p0+lateral*(r.dot(lateral)*w)+normal*(r.dot(normal)*h))
 for f in palm.data.polygons:f.use_smooth=True
 rig=armature(side,wrist,elbow,digits)
 bind(palm,rig)
 plates=[]
 for i,(v,f) in enumerate(nails):
  o=obj('Nail.'+side+'.'+str(i),v,f,cuticle)
  for face in o.data.polygons:face.use_smooth=True
  bind(o,rig,i);plates.append(o)
 def output(ob):
  me=ob.data;me.calc_loop_triangles()
  return dict(v=[list(as_car(v.co)) for v in me.vertices],tri=[list(f.vertices) for f in me.loop_triangles])
 hands[side]=dict(ao=occlusion(palm,side),mesh=output(palm),nails=[output(o) for o in plates],joints=[[list(v) for v in d] for d in digits],wrist=list(wrist))
build('R');build('L')
(p/'hands.json').write_text(json.dumps(hands,separators=(',',':')))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(p/'R8-hands.blend'),compress=True)
