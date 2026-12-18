"""Build the original court sculptures in atlas coordinates. Requires numpy, scipy, Pillow."""
import json, struct
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt,minimum_filter
from scipy.interpolate import PchipInterpolator, CubicSpline
from PIL import Image
root=Path(__file__).resolve().parents[1]/"public/classics/shahnameh-hero"
import sys, io
from scipy.ndimage import gaussian_filter
from PIL import ImageDraw
master = "--master" in sys.argv
output = root.parents[2]/"artifacts/portrait"
output.mkdir(exist_ok=True,parents=True)
source=np.asarray(Image.open(root.parents[2]/"artifacts/journey/atlas.png"))
alpha=source[:,:,3]
nearest=distance_transform_edt(minimum_filter(alpha,size=4)<200,return_distances=False,return_indices=True)
data=bytearray()
doc=dict(asset={"version":"2.0","generator":"Shahnameh court lofts"},scene=0,scenes=[{"nodes":[]}],nodes=[],skins=[],animations=[],meshes=[],accessors=[],bufferViews=[])
def accessor(arr,kind,component):
    while len(data)%4:data.append(0)
    view=len(doc["bufferViews"])
    doc["bufferViews"].append(dict(buffer=0,byteOffset=len(data),byteLength=arr.nbytes))
    item=dict(bufferView=view,componentType=component,type=kind,count=len(arr))
    if kind in ("VEC3","SCALAR") and component==5126:item.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
    doc["accessors"].append(item)
    data.extend(arr.tobytes())
    return len(doc["accessors"])-1

def begin(name,x,y,h,back):
    global verts,faces,uv,origin,patch,label,seams
    verts,faces,uv,seams=[],[],[],{}
    origin=x,y,h
    patch=back
    label=name
    global rig,weights,joints,binding,period
    rig,weights,joints={},[],[]
    period=dict(Jamshid=8,Kaveh=5,Fereydun=7,Zahhak=6,Rostam=4,Rakhsh=4).get(name)
    if period: bone("root",None,x,y,0)
    bind("root")


def bone(name,parent,x,y,z,motion=(0,0,0),phase=0,harmonic=1):
    cx,ground,scale=origin
    pos=np.array([x-cx,ground-y,z])/scale
    assert name not in rig
    rig[name]=(parent,pos,motion,phase,harmonic)


def bind(*chain):
    # Alternate joint names and (start,end) intervals along the loft curve.
    global binding
    binding=chain


def influence(t):
    if not period:return
    a=b=binding[0]
    f=0.
    for i in range(1,len(binding),2):
        lo,hi=binding[i]
        b=binding[i+1]
        f=np.clip((t-lo)/(hi-lo),0,1)
        if t<hi:break
        a=b
    w=round(255*f*f*(3-2*f))
    joints.append((list(rig).index(a) if w<255 else 0,list(rig).index(b) if w else 0,0,0))
    weights.append((255-w,w,0,0))


def skin(node,attr):
    from scipy.spatial.transform import Rotation
    assert len(weights)==len(verts)
    attr["JOINTS_0"]=accessor(np.array(joints,"u1"),"VEC4",5121)
    attr["WEIGHTS_0"]=accessor(np.array(weights,"u1"),"VEC4",5121)
    doc["accessors"][-1]["normalized"]=True
    nodes=doc["nodes"]
    ids={}
    inverse=[]
    clip=dict(name=label+"_Idle",samplers=[],channels=[])
    seconds=np.linspace(0,period,65,dtype="<f4")
    times=accessor(seconds[:,None],"SCALAR",5126)
    for name,(parent,pos,motion,phase,harmonic) in rig.items():
        ids[name]=len(nodes)
        local=pos-rig[parent][1] if parent else pos
        nodes.append(dict(name=label+"_"+name,translation=local.tolist()))
        if parent:nodes[ids[parent]].setdefault("children",[]).append(ids[name])
        else:doc["scenes"][0]["nodes"].append(ids[name])
        ibm=np.eye(4)
        ibm[3,:3]=-pos
        inverse.append(ibm.flatten())
        if not any(motion):continue
        t=seconds*2*np.pi/period*harmonic+phase
        angles=np.stack([np.sin(t),np.sin(t+.95),np.sin(t+.28)+.16*np.sin(2*t)],axis=1)*motion
        q=Rotation.from_euler("xyz",angles,degrees=True).as_quat().astype("<f4")
        q[-1]=q[0]
        clip["channels"].append(dict(sampler=len(clip["samplers"]),target=dict(node=ids[name],path="rotation")))
        clip["samplers"].append(dict(input=times,output=accessor(q,"VEC4",5126)))
    doc["animations"].append(clip)
    node["skin"]=len(doc["skins"])
    doc["skins"].append(dict(name=label+"Rig",skeleton=ids["root"],joints=list(ids.values()),
                             inverseBindMatrices=accessor(np.array(inverse,"<f4"),"MAT4",5126)))


def torso(x,y,neck,turn):
    bone("spine","root",x,y,0,(1.15,.85,.55),0,2)
    bone("neck","spine",*neck,(2.2,turn*.7,1.4),.75)
    bind("neck")


def arm(side,shoulder,elbow,wrist,amount=1):
    suffix="L" if side>0 else "R"
    a,e,h=[part+suffix for part in ("arm","elbow","hand")]
    bone(a,"spine",*shoulder,(2*amount,1,side*1.6*amount),side)
    bone(e,a,*elbow,(-3*amount,1,-side*2.7*amount),side-.3)
    bone(h,e,*wrist,(3,2,side*3),side-.55)
    bind(a,(.38,.75),e,(.84,1),h)
    return h


def finish():
    xyz=np.array(verts,dtype='<f4')
    ids=np.array(faces,dtype='<u4' if len(xyz)>=65535 else '<u2')
    assert  ids.max()<len(xyz) and np.isfinite(xyz).all()
    normal=np.zeros_like(xyz)
    tri=xyz[ids]
    cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    for i in range(3):np.add.at(normal,ids[:,i],cross)
    normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12)
    # Average normals at the duplicated side seams, keeping UV islands independent.
    for a,b in seams.items():
        avg=normal[a]+normal[b]
        normal[a]=normal[b]=avg/max(1e-8,np.linalg.norm(avg))
    pos=accessor(xyz,"VEC3",5126)
    nor=accessor(normal,"VEC3",5126)
    tex=accessor(np.array(uv,dtype='<f4'),"VEC2",5126)
    idx=accessor(ids.flatten(),"SCALAR",5125 if ids.itemsize==4 else 5123)
    i=len(doc["meshes"])
    doc["meshes"].append(dict(name=label,primitives=[dict(attributes=dict(POSITION=pos,NORMAL=nor,TEXCOORD_0=tex),indices=idx,material=0)]))
    node=dict(mesh=i,name=label)
    doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
    doc["nodes"].append(node)
    if period:
        skin(node,doc["meshes"][-1]["primitives"][0]["attributes"])
        # A distinct common ancestor keeps importers from merging unrelated rigs.
        roots=doc["scenes"][0]["nodes"]
        doc["nodes"].append(dict(name=label+"Actor",children=roots[-2:]))
        roots[-2:]=[len(doc["nodes"])-1]
    print(label,len(xyz),len(ids),np.round(np.ptp(xyz,axis=0),2))


# Source projection is used only for UVs. Inflate and articulate every piece in
# three dimensions, including under layers, hidden sides and reverse faces.
rgb=source[nearest[0],nearest[1],:3]
# Bake a dedicated coat tile in unused atlas space. Its pigment range is
# sampled only from the shoulder, so the saddle and boot never reappear.
coat_area=np.s_[16:176,790:950]
assert alpha[coat_area].max()<32
rng=np.random.default_rng(42)
grain=rng.normal(size=(160,160))
def noise(sigma):
    n=gaussian_filter(grain,sigma,mode="reflect")
    return n/n.std()
shade=-.25+.28*noise((2,6))+.29*noise((.52,1.6))+.17*grain+.25*noise((7,13))
samples=rgb[825:854,724:754].reshape(-1,3)
tones=np.percentile(samples,[1,20,50,80,99],axis=0)
rgb[coat_area]=np.stack([np.interp(shade,[-1.9,-.7,0,.7,1.9],v)
                         for v in tones.T],axis=-1)
lum=rgb.astype(float) @ [.299,.587,.114]
micro=lum-gaussian_filter(lum,1.8)
relief=np.clip((gaussian_filter(lum,2)-gaussian_filter(lum,10))/44,-1,1)
def surface_maps():
    # Calibrated roughness and metallic masks. Red stores fine relief for bump.
    zones=Image.new("L",alpha.shape)
    pen=ImageDraw.Draw(zones)
    def mark(i,*polys):
        for p in polys:pen.polygon(p,fill=i)
    # Leather, hair, flesh, solid metal, limestone, scales and coat.
    mark(1,[562,144,645,119,700,421,546,431],[491,456,575,460,554,571,490,571],
         [677,451,746,452,787,575,710,575],[496,294,505,248,545,257,522,307],
         [718,235,762,220,770,260,733,272],[476,896,718,812,715,946,480,1048])
    mark(2,[157,84,245,61,267,149,154,149],[567,0,668,0,677,87,575,103],
         [997,41,1068,22,1060,82,995,109],[151,661,246,629,262,704,158,712],
         [552,640,635,614,647,676,545,689],[673,660,806,589,740,671,673,799],
         [393,957,475,932,470,1048,546,1130,468,1206,393,1133])
    mark(3,[190,67,245,61,248,99,221,94,196,118],[196,108,232,140,237,157,191,156],
         [43,159,80,170,76,230,41,231],[326,220,370,221,370,289,322,289],
         [610,15,649,12,660,53,636,49,608,66],[607,71,646,89,633,125,587,135],
         [532,191,567,206,541,261,508,246],[494,288,524,295,536,333,488,346],
         [698,164,730,153,761,222,723,233],[732,264,772,262,779,315,715,315],
         [1016,51,1055,26,1070,67,1052,102,1027,102],[939,252,967,248,978,335,944,331],
         [1065,206,1111,212,1118,240,1062,243],[184,638,233,625,243,652,189,670],
         [6,721,83,770,86,799,12,795],[352,785,373,735,424,731,422,794,353,800],
         [591,621,621,600,636,641,596,649],[514,769,553,729,572,740,537,793],
         [484,815,516,816,536,852,507,866])
    mark(4,[12,98,343,51,345,174,267,151,154,149,14,140],
         [148,0,254,0,247,62,165,89],[19,265,90,265,80,567,20,567],
         [342,264,406,265,406,479,356,447],[157,244,251,228,259,272,153,271],
         [999,0,1064,0,1068,31,1001,46],[994,195,1081,181,1096,215,992,231],
         [1060,84,1094,84,1094,118,1060,118],[162,577,249,577,235,628,173,653],
         [169,794,281,780,289,833,168,840],[553,575,635,575,631,607,558,650],
         [602,674,666,682,693,766,588,779],[504,784,540,776,529,820,495,825],
         [506,841,525,841,570,926,528,937],[602,876,662,877,656,909,593,912])
    mark(3,[194,79,240,64,245,98,195,104])
    mark(2,[201,100,244,94,260,143,221,139])
    mark(5,[932,578,1254,578,1254,1254,932,1254])
    mark(6,[47,588,161,582,180,699,199,748,73,715],[253,583,356,583,361,702,242,740])
    mark(3,[185,632,231,624,242,656,191,664])
    mark(7,[737,665,792,603,875,661,866,718,765,777,696,788],
         [699,788,941,832,930,1092,816,1067,794,938,680,1010,541,1254,470,1249,517,1042,662,971])
    idx=np.asarray(zones)[nearest[0],nearest[1]]
    idx[coat_area]=7
    rough=np.take([.83,.56,.67,.53,.34,.82,.46,.58],idx)
    r,g,b=rgb.astype(float).transpose(2,0,1)
    thread=(idx==0)&(r>b*1.35)&(g>96)&(g>b*1.14)&(r>146)
    metal=np.where(idx==4,.61,np.where(thread,.42,.0))
    rough=np.where(thread,.49,rough)
    packed=np.stack([np.clip(.5+micro/190,.1,.9),np.clip(rough-micro/540,.23,.95),metal],axis=2)
    if not master:packed=np.round(packed*63)/63
    return (packed*255).astype('uint8')


def texture(arr,name,fmt):
    buf=io.BytesIO()
    Image.fromarray(arr).save(buf,fmt,quality=95,subsampling=0)
    if master:
        while len(data)%4:data.append(0)
        view=len(doc["bufferViews"])
        doc["bufferViews"].append(dict(buffer=0,byteOffset=len(data),byteLength=buf.tell()))
        data.extend(buf.getvalue())
        image=dict(bufferView=view,name=name,mimeType="image/"+fmt.lower())
    else:
        uri="court-color.jpg" if fmt=="JPEG" else "court-surface.png"
        (root/uri).write_bytes(buf.getvalue())
        image=dict(uri=uri,name=name)
    doc.setdefault("images",[]).append(image)
    doc.setdefault("textures",[]).append(dict(source=len(doc["images"])-1))

# Local PBR samples in a previously unused, block-aligned atlas island.
surface=surface_maps()
assert alpha[240:368,784:912].max()<32
skin_rng=np.random.default_rng(638)
for k,(tone,rough) in enumerate([
    ((145,86,60),.54),((159,96,66),.52),((128,72,50),.6),((175,111,82),.49),
    ((152,124,103),.37),((250,225,198),.25),((75,43,24),.3),((30,18,14),.53),
    ((56,42,35),.75),((69,54,46),.72),((69,32,23),.58),((145,68,47),.56),
    ((145,76,56),.52),((86,70,61),.72)]):
    x,y=784+32*(k%4),240+32*(k//4)
    grain=skin_rng.normal(size=(32,32))
    variation=grain*3+gaussian_filter(grain,1.6)*24
    if k in (0,1,3):
        U,V=np.meshgrid(np.arange(32)-16,np.arange(32)-16)
        variation+=8*gaussian_filter(grain,1)+12-27*(U/10)**2-14*(V/11)**4
        variation-=22*np.exp(-((V+1+.014*U**2)/.81)**2)
    if k in (8,9,13):
        variation+=gaussian_filter(grain,(3,.38))*30
    rgb[y:y+32,x:x+32]=np.clip(tone+variation[:,:,None],0,255)
    surface[y:y+32,x:x+32]=np.stack([126+grain*10,255*rough+variation,grain*0],axis=2)
# Extend the atlas on a JPEG block boundary. The original UV domain stays intact.
size=1200 if master else 752
paint=np.array(Image.open(output/'albedo.png').convert('RGB').resize((size,size),Image.Resampling.LANCZOS))
luma=paint.astype(float) @ [.25,.64,.11]
detail=luma-gaussian_filter(luma,2.1)
V,U=np.indices(luma.shape)*1254/size
hair_mask=np.clip((98-gaussian_filter(luma,6))/49,0,1)
wet=np.exp(-((abs(U-632)-206)/84)**4-((V-283)/25)**4)
rough=.575+.21*hair_mask-.44*wet-detail/690
skin_map=np.stack([128+detail*1.18,255*np.clip(rough,.29,.9),U*0],axis=2).clip(0,255).astype('uint8')
def island(original,patch):
    return np.concatenate([np.pad(original,((0,0),(0,10),(0,0)),mode='edge'),
        np.pad(patch,((16,1238-size),(16,16),(0,0)),mode='edge')],axis=1)
rgb=island(rgb,paint)
surface=island(surface,skin_map)
atlas_width=rgb.shape[1]

texture(rgb,"Court pigment","PNG" if master else "JPEG")
texture(surface,"Relief Roughness Metal","PNG")
doc["materials"]=[dict(name="Court inlay",pbrMetallicRoughness=dict(
    baseColorTexture=dict(index=0),baseColorFactor=[.87,.87,.87,1],metallicRoughnessTexture=dict(index=1)))]

if not master:
    doc["extensionsUsed"]=["KHR_texture_transform"]
    for slot in ("baseColorTexture","metallicRoughnessTexture"):
        doc["materials"][0]["pbrMetallicRoughness"][slot]["extensions"]={
            "KHR_texture_transform":{"scale":[1254/atlas_width,1]}}
    
def sweep(keys,fold=0,n=24,back=None,*,tube=False,hem=None,sculpt=None,swatch=None,
          relief_gain=0,roundness=1,tilt=0,flute=10,portrait=None):
    # Horizontal stations: y, left edge, right edge, depth centre and radius.
    # Bent anatomical axes use x, y, depth centre and two perpendicular radii.
    n+=n%2
    if master:n*=2
    m=(len(keys)-1)*(6 if master else (4 if tube and n>=20 else (3 if n>=32 else 2)))+1
    t=np.linspace(0,1,m)[:,None]
    p=PchipInterpolator(np.linspace(0,1,len(keys)),keys)(t[:,0])
    if tube and len(keys)>3:
        p[:,:3]=CubicSpline(np.linspace(0,1,len(keys)),np.array(keys)[:,:3],bc_type="natural")(t[:,0])
    if not tube:
        y,l,h,z,r=p.T[:,:,None]
        x=(l+h)*.5
        w=(h-l)*.5
        dx,dy=1,0
    else:
        x,y,z,w,r=p.T[:,:,None]
        vx,vy=np.gradient(p[:,:2],axis=0).T[:,:,None]
        norm=np.maximum(.00001,np.hypot(vx,vy))
        dx,dy=vy/norm,-vx/norm
    a=np.linspace(0,2*np.pi,n+1)[None,:]
    u,v=np.cos(a),np.sin(a)
    v[abs(v)<1e-8]=0
    waves=np.sin(a*flute+.94*np.sin(t*4.4+a*2)+t*1.7)+.53*np.cos((flute-3)*a-3*t)
    bulge=fold*waves*(.44+.56*t)
    px=x+dx*w*u*(1+bulge*.27)
    py=y+dy*w*u*(1+bulge*.27)+tilt*u
    if hem is not None:
        py=py+t**4*(np.interp(px,*np.array(hem).T)-keys[-1][0])
    pz=z+r*np.sign(v)*abs(v)**roundness*(1+bulge)
    if sculpt:pz=pz+sculpt(px,py)*np.maximum(0,v)**.42
    if relief_gain:
        field=relief[py.round().astype(int).clip(0,1253),px.round().astype(int).clip(0,1253)]
        pz+=field*relief_gain*np.maximum(v,0)
    # Constrain excess volume near the silhouette without cutting or
    # alpha-masking geometry. Keep a little overhang for articulation.
    if portrait:
        px,py,pz,portrait_x,portrait_y=portrait(px,py,pz,u,v,t)
    elif not swatch:
        iy,ix=py.round().astype(int).clip(0,1253),px.round().astype(int).clip(0,1253)
        py=py+.81*(nearest[0,iy,ix]-iy)
        px=px+.81*(nearest[1,iy,ix]-ix)
    cx,ground,scale=origin
    xyz=np.stack([px-cx,ground-py,pz],axis=-1)/scale
    # Weld the normals, not texture coordinates, at the two side seams.
    rings=[]
    for side in range(2):
        pick=slice(side*n//2,(side+1)*n//2+1)
        coords=xyz[:,pick].reshape(-1,3)
        idx=np.arange(len(coords)).reshape(m,-1)+len(verts)
        rings.append(idx)
        verts.extend(coords)
        fabric=swatch or (back if side else None)
        if portrait and not side:
            tx,ty=portrait_x[:,pick],portrait_y[:,pick]
        elif fabric:
            bx,by,bw,bh=fabric
            arc=np.arcsin(u[:,pick])*2/np.pi
            # Keep reverse weaves at a similar scale to the front, with
            # reflected repeats at the selvage rather than one enlarged motif.
            def weave(q,repeats):
                return 1-abs((q*repeats)%2-1)
            rows=max(1,min(4,round(np.ptp(y)/bh)))
            cols=max(1,min(5,round(np.max(w)/bw)))
            tx=bx+bw*(2*weave((arc+1)*.5,cols)-1)+t*0
            ty=by+bh*(weave(t,rows)-.5)+u[:,pick]*0
        else:
            # Give grazing surfaces a finite texel density at the side of each ring.
            arc=np.arcsin(u[:,pick])*2/np.pi
            edge=arc-u[:,pick]
            # Cylindrical mapping at both poles. A monotone blend leaves
            # the central portrait intact without a zero derivative at the seam.
            if side:
                adjust=(edge-.09*arc)*w*.85
            else:
                adjust=w*(edge*.23-.018*arc)*abs(u[:,pick])**12
            tx=px[:,pick]+adjust*dx
            ty=py[:,pick]+adjust*dy
        right=atlas_width-.5 if portrait and label=="Rostam" and not side else 1253.5
        texels=(np.stack([tx,ty],axis=2).reshape(-1,2)+.5).clip(.5,[right,1253.5])
        uv.extend(texels/([atlas_width,1254] if master else 1254))
        if period:
            for fraction in t[:,0]:
                influence(fraction)
                weights.extend([weights[-1]]*(n//2))
                joints.extend([joints[-1]]*(n//2))
        A,B,C,D=idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]
        faces.extend(np.stack([A,B,C,A,C,D],axis=-1).reshape(-1,3))
    f,b=rings
    seams.update(zip(f[:,0],b[:,-1]))
    seams.update(zip(f[:,-1],b[:,0]))
    for end in (0,-1):
        row=np.r_[f[end,:-1],b[end,:-1]]
        if end==0:row=row[::-1]
        for j in range(1,len(row)-1):faces.append((row[0],row[j],row[j+1]))


def path(keys,n=16,**kw):
    sweep([(x,y,z,w,ds[0] if ds else w) for x,y,z,w,*ds in keys],n=n,tube=True,**kw)


def orb(x,y,z,w,h,d,**kw):
    sweep([(y+h*t,x-w*s,x+w*s,z,d*s) for t,s in
           [(-1,.11),(-.67,.75),(0,1),(.67,.75),(1,.11)]],n=12,**kw)



# Portrait calibration in source pixels: eye line, centre, inner axis at
# nose/lips, projected half eye spacing, head turn and chin elevation.
portraits = {
    "Jamshid": (79,229,232,232,11,18,3),
    "Kaveh": (35,641,645,645,11,22,4),
    "Fereydun": (41,1052,1055,1054,10,19,3),
    "Zahhak": (640,216,218,218,11,10,4),
    "Rostam": (622,621,625,625,10,24,4),
    "Ferdowsi": (642,1111,1115,1109,12,17,-6)
}


# Small surfaces are modelled in the local coordinates of the head or hand.
# Transport a moving frame along each curved digit instead of extruding in XY.
def strand(points, pigment, transform=None, sides=10, depth=1.0):
    p=np.asarray(points,dtype=float)
    q=np.linspace(0,len(p)-1,(len(p)-1)*(5 if master else 3)+1)
    c=CubicSpline(np.arange(len(p)),p[:,:3],bc_type="natural")(q)
    widths=PchipInterpolator(np.arange(len(p)),p[:,3])(q)
    n=sides*(2 if master else 1)
    tangents=np.gradient(c,axis=0)
    tangents/=np.linalg.norm(tangents,axis=1)[:,None]
    forward=np.array([0.,0.,1.])
    if abs(tangents[0,2])>.95:forward=np.array([0.,1.,0.])
    start=len(verts)
    theta=np.arange(n)*2*np.pi/n
    for k,(v,t,r) in enumerate(zip(c,tangents,widths)):
        right=np.cross(t,forward)
        right/=np.linalg.norm(right)
        forward=np.cross(right,t)
        xyz=v+r*(np.cos(theta)[:,None]*right+depth*np.sin(theta)[:,None]*forward)
        if transform:xyz=np.array([transform(*a) for a in xyz])
        verts.extend((xyz-[662,1246,0])*[1,-1,1]/664)
        influence(0)
        weights.extend([weights[-1]]*(n-1))
        joints.extend([joints[-1]]*(n-1))
        for j in range(n):
            uv.append(((800+32*(pigment%4)+10*np.cos(theta[j]))/1254,
                       (256+32*(pigment//4)+22*(k/(len(q)-1)-.5))/1254))
            if k:
                a=start+(k-1)*n+j
                b=start+(k-1)*n+(j+1)%n
                faces.extend([(a,b,b+n),(a,b+n,a+n)])
    end=start+(len(q)-1)*n
    for j in range(1,n-1):
        faces.extend([(start,start+j+1,start+j),(end,end+j,end+j+1)])


def rostam_hand(far):
    def hand(x,y,z):
        return (715+x,777+y,-74-z) if far else (510+x,840+y,80+z)
    def digit(points,color=0,depth=1):
        strand(points,color,hand,14,depth)
    if far:
        digit([(-11,3,-3,8),(-6,1,-1,13),(1,0,1,15),(10,-1,1,13),(15,-3,0,5)],0,.87)
    else:
        digit([(2,-21,-6,10),(0,-12,-3,13),(-2,-4,-1,16),
               (-1,4,-1,15),(1,10,-1,11),(3,13,0,4)],0,.84)
    for i in range(4):
        r=[3.87,3.94,3.69,3.46][i]
        if far:
            x=11-6.5*i
            digit([(x,-7,5,r*.75),(x+1,1,9,r),(x+2,8,9,r*.9),
                   (x+1,14,6,r*.96),(x,16,1,r*.8),(x,15,-3,r*.48)],i%2)
            digit([(x+1,10,10.6,.3),(x+.6,12,10.38,1.66),(x,14,8.8,.6)],3,.28)
            digit([(x*.6,-7,4,.16),(x*.7,-4,6.4,.55),(x,2,7.5,.25)],1,.47)
        else:
            # Stagger the metacarpals and taper each middle and distal phalanx.
            y=-8+6.22*i
            x=-15+i*1.64+.21*(i-1)**2
            digit([(x+4,y-3,1,r*1.04),(x,y,6,r*1.13),(x+3,y+1,11,r*.96),
                   (x+8,y-.3,15.6,r*.86),(x+12,y-1.6,17.6,r*1.02),
                   (x+16,y-2.7,17.9,r*.83),(x+20,y-4.4,16.3,r*.91),
                   (x+23,y-5.3,13.7,r*.74),(x+23.8,y-5.4,11.3,r*.43)],i%2)
            digit([(x+17,y-3.5,17.8+r*.83-.32,.12),
                   (x+19,y-4,16.94+r*.89+.06,1.69),
                   (x+21,y-4.9,15.61+r*.9-.04,1.56),
                   (x+22,y-5.2,14.75+r*.78,.17)],3,.24)
            digit([(x+6,-17,-1,.11),(x+4,(y-17)/2,5,.75),(x,y,8,.22)],1,.48)
    if far:
        digit([(11,-5,1,5),(16,2,4,5),(15,8,8,4),(10,11,10,3),(8,11,9,1)],1)
    else:
        digit([(10,-15,-1,5),(13,-10,4,6),(13,-7,10,5),
               (10,-6,15,4.7),(5,-4.8,18.6,4.1),(1,-2,19.3,3.45),(-1,-1,19,1.45)],1)
        digit([(5,-5,22.15,.42),(3,-3.6,22.75,2.38),(.6,-2,22.78,1.95),
               (-.25,-1.45,22.04,.32)],3,.19)



def face(x,y,z,w,h,eyes,nose,mouth,hair,beard=None,stone=False):
    ey,mid,tip,lip,spacing,yaw,pitch=portraits[label]
    ny,my=nose[1],mouth[1]
    if label=="Zahhak":ny,my=646,655
    if label=="Ferdowsi":ny,my=655,663
    bottom=beard[1] if beard else my+13
    neck=(1089,675,6,15) if stone else (727,207,6,15)
    # Carry the orbital plane and mandible continuously across the sagittal
    # plane. Turning the entire cranium keeps the nose centred between the eyes.
    def portrait(px,py,pz,u,v,t):
        local=px-x
        d=np.abs(local)
        front=np.maximum(v,0)
        def bump(a,b,s,r):
            return np.exp(-((d-a)/s)**2-((py-b)/r)**2)
        cheeks=2.3*bump(.45*w,ey+8,.29*w,6)
        brow=2.45*bump(.39*w,ey-4,.32*w,3.8)
        orbit=-2.2*bump(.38*w,ey,.25*w,3)
        nose_shape=4.2*bump(0,ny-6,4.5,8)+5.6*bump(0,ny,4.8,3.85)
        nostrils=2.6*bump(4.6,ny+.4,2.1,2.3)-1.4*bump(3.2,ny+2,1.35,1.2)
        lips=1.6*bump(1,my-1.6,8,1.35)+1.4*bump(0,my+1.6,7,1.6)
        pz=pz+(cheeks+brow+orbit+nose_shape+nostrils+lips)*front**1.25
        if beard:
            curls=np.sin(1.11*local+.35*np.sin(py*.6))+.36*np.cos(.66*py+.43*local)
            pz+=1.15*curls*front*np.clip((py-my-2)/6,0,1)
        # Match the cheek on the occluded side to the visible cheek.
        # Neither the silhouette nor the helmet is allowed to supply eye pixels.
        centre=np.interp(py,[ey-17,ey,ny,my,bottom],[mid-2,mid,tip,lip,lip-2])
        angle=np.abs(np.arcsin(u))
        dist=np.interp(angle,[0,.385,.78,1.22,1.571],
                       [0,spacing,.73*w,1.07*w,1.29*w])
        shrink=np.interp(py,[ey,my,bottom],[1,.96,.62])
        tx=centre-dist*shrink
        ty=py+.055*dist
        if label not in ("Kaveh","Ferdowsi"):
            ty=np.maximum(ty,ey-9+.04*dist)
        if beard:
            ty=np.minimum(ty,bottom-4-.19*dist)
            tx+=1.2*np.sin(dist*.47+py*.24)*np.clip((py-my-3)/10,0,1)
        else:
            ty=np.minimum(ty,bottom-1.5)
        # Lift the jaw hinge near the ear, keeping the chin forward.
        py=py-np.clip((py-my)/max(1,bottom-my),0,1)*(bottom-my)*.24*(1-front**2)*np.clip((bottom-py)/9,0,1)
        turn,up=np.radians([yaw,pitch])
        depth=pz-z
        X=x+local*np.cos(turn)+depth*np.sin(turn)
        Z=depth*np.cos(turn)-local*np.sin(turn)
        Y=ey+(py-ey)*np.cos(up)-Z*np.sin(up)
        return X,Y,z+Z*np.cos(up)+(py-ey)*np.sin(up),tx,ty

    start=ey-w*1.05
    profile=[(start,.12,0,.14),(ey-w*.91,.69,0,.67),
             (ey-w*.63,.93,0,.89),(ey-10,.99,0,.97),
             (ey-5,1,0,.98),(ey-2,1,0,.985),(ey,1,0,.985),
             (ey+3,.992,0,.99),(ny,.97,0,.98),(ny+2,.95,0,.965),
             (my-2,.93,.01,.95),(my,.92,.025,.942),(my+3,.91,.05,.93)]
    if beard:
        profile.extend([(my+8,.86,.15,.87),((bottom+my+9)/2,.79,.34,.72),
                        (bottom-5,.63,.52,.52),(bottom-2,.47,.61,.35),
                        (bottom,.075,.68,.07)])
    else:
        profile.extend([(my+7,.82,.16,.83),(my+11,.63,.32,.61),(bottom,.09,.46,.09)])
    if label=="Rostam":
        # A single cranium. Stations concentrate edge loops at the canthi,
        # nasal sill and lip seam, then move the jaw forward under the beard.
        sections=[(-29,3,0,4),(-24,19,0,19),(-18,26,0,25),(-10,27,0,27),
                  (-7,27,0,27),(-5,27,0,27),(-3,27,0,27),(-2,27,0,27),
                  (-1,27,0,27),(0,27,0,27),(1,27,0,27),(2,27,0,27),
                  (3,27,0,27),(5,27,0,27),(7,27,0,27),(9,26.7,0,27),
                  (10,26.5,0,27),(11,26.4,0,27),(12,26.3,0,27),
                  (13,26.1,0,27),(15,26,0,27),(17,25.7,.5,27),
                  (18,25.5,.8,27),(19,25.4,1,27),(20,25.2,1.4,26.5),
                  (22,25,2,26),(25,24,4,25),(28,23,7,23),(31,21,10,21),
                  (34,18,14,17),(37,15,18,12),(39,11,20,8),(40,2,21,2)]
        def carving(px,py,pz,u,v,t):
            local=px-x
            d=abs(local)
            h=py-ey
            front=np.maximum(0,v)
            arc=np.arcsin(u)
            tx=632+np.interp(arc,[-1.571,-1.19,-.78,-.38,0,.38,.78,1.19,1.571],
                             [-602,-519,-403,-208,0,205,399,518,586])*(1-.31*np.clip((h-24)/17,0,1))
            ty=np.interp(h,[-29,-10,-4,0,3,10,12,18,20,29,41],
                           [3,41,192,282,347,523,575,742,800,991,1220])
            def hill(a,b,s,r):
                return np.exp(-((d-a)/s)**2-((h-b)/r)**2)
            # Orbital rim, recessed globe surface and continuous lid margins.
            q=(abs(tx-632)-206)/104
            arch=np.maximum(0,1-q*q)
            top=298-45*arch-6*q
            low=298+16*arch-6*q
            orbit=-2.85*hill(10,0,7,4.2)+2.15*hill(10,.3,4.85,2.25)
            orbit+=(.85*np.exp(-((ty-top)/12)**2)+.55*np.exp(-((ty-low)/12)**2)
                    -.29*np.exp(-((ty-top+18)/11)**2))*np.exp(-q**6)
            brow=2.25*hill(10,-4-.17*(d-10),9,3.1)+1.2*hill(0,-3,4,3)
            cheek=3.15*hill(15,6,7.8,5.3)-1.2*hill(19,14,5,6)
            nose=hill(0,5,3.8,7.4)*6.8+hill(0,10,4,3.2)*5.15
            nose+=3.8*hill(4.3,10.6,2.25,2.25)-1.7*hill(3.3,11.6,1.42,.91)
            nose+=1.25*hill(0,12,1.4,1.25)-.65*hill(0,14,1,2)
            line=18+.008*d*d
            muzzle=2.35*hill(0,16,12,6)+2.52*hill(6+.7*(h-15),16,5,4)
            mouth=1.15*hill(2,line-1.2,6,1)-0.72*hill(0,line,7,.62)+1.44*hill(0,line+1.4,7,1.25)
            jaw=2.1*hill(0,26,13,6)+.92*hill(0,22,8,2)+1.65*hill(18,21,6,9)
            flow=local+.74*np.sin(.46*h+.36*local)+.27*np.sin(.97*h-.57*local)
            locks=(.51*np.sin(1.14*flow)+.28*np.sin(2.43*flow)+.16*np.sin(3.7*flow))
            locks*=np.clip((h-21+.52*d)/6,0,1)*np.clip((41-h)/5,0,1)
            # Clear the fixed helmet at the lateral orbital rim.
            pz+=front**1.1*(3.45*hill(12,0,12,7)+2.55*hill(0,18,16,6)+1.35*hill(0,4,8,9))
            pz+=(orbit+brow+cheek+nose+muzzle+mouth+jaw+locks)*front**1.36
            py=py-5*np.clip((h-17)/16,0,1)*(1-front**2)*np.clip((41-h)/9,0,1)
            turn,up=np.radians([yaw,pitch])
            depth=pz-z
            X=x+local*np.cos(turn)+depth*np.sin(turn)
            Z=depth*np.cos(turn)-local*np.sin(turn)
            Y=ey+(py-ey)*np.cos(up)-Z*np.sin(up)
            return X,Y,z+Z*np.cos(up)+(py-ey)*np.sin(up),1280+tx*size/1254,16+ty*size/1254
        sweep([(ey+k,x-r,x+r,z+c,b) for k,r,c,b in sections],n=192,back=hair,portrait=carving)
    else:
        sweep([(yy,x-w*a,x+w*a,z+w*c,w*r) for yy,a,c,r in profile],
              n=72,back=hair,portrait=portrait)
    # Recessed headband prevents the cropped brow texture from showing
    # through the lower rim when viewed from below.
    bands={"Jamshid":(198,53,18,8),"Fereydun":(1034,23,17,8),
           "Rostam":(597,603,11,8),"Zahhak":(209,620,19,8)}
    if label in bands:
        sweep([(ey-22,x-1.08*w,x+1.05*w,z,w*1.04),
               (ey-13,x-1.115*w,x+1.11*w,z,w*1.10),
               (ey-10,x-1.115*w,x+1.11*w,z,w*1.11),
               (ey-8.5,x-1.06*w,x+1.05*w,z,w*1.035),
               (ey-8,x-.87*w,x+.87*w,z,w*.90)],
              n=48,swatch=bands[label],tilt=-3)
    # A neck overlaps the collar at every frame of the idle cycle.
    a,b=np.radians([yaw,pitch])
    def local_point(dx,dy,dz):
        q=dz*np.cos(a)-dx*np.sin(a)
        return (x+dx*np.cos(a)+dz*np.sin(a),ey+dy*np.cos(b)-q*np.sin(b),
                z+q*np.cos(b)+dy*np.sin(b))
    sweep([(ey+7,x-.54*w,x+.54*w,z-6,w*.6),
           (ey+27,x-.62*w,x+.62*w,z-8,w*.60),
           (ey+44,x-.56*w,x+.56*w,z-14,w*.57),
           (ey+52,x-.59*w,x+.59*w,z-15,w*.57)],n=32,swatch=neck)
    if not stone and label!="Rostam":
        for sign in (-1,1):
            # Inset irises share the local orientation of the skull.
            ex,eyy,ez=local_point(sign*.367*w+.12,-.12,w*.917-.66)
            orb(ex,eyy-.32,ez,1.84,1.28,.72,swatch=(634,33,1.7,1.7))
            orb(ex+.39,eyy-.66,ez+.7,.15,.13,.11,swatch=(1092,606,2,2))
    # Recessed nape and temples stay clear of both cheeks.
    orb(x-4,y-6,z-w*.36,w*.91,h*.80,w*.77,swatch=hair)
    for i in range(13):
        a=i*np.pi/12
        dx=-w*np.cos(a)
        dz=z-w*.92*np.sin(a)-5
        length=h*(1.12+.26*np.sin(i*4))
        path([(x+dx*.84,y-15,dz,4),(x+dx,y,dz,6),
              (x+dx*1.08-3,y+length*.56,dz-2,6),
              (x+dx-2,y+length*.78,dz,5),
              (x+dx*1.06-6,y+length,dz,.85)],12,swatch=hair,fold=.09)


def crown(keys,points,back,tilt):
    sweep(keys,.038,40,back,tilt=tilt,relief_gain=2,flute=14)
    for x,y,z,w in points:
        sweep([(y,x-.65,x+.65,z,1),(y+8,x-w,x+w,z,4),
               (y+19,x-w*.79,x+w*.79,z,3)],n=12,back=back)
        orb(x,y+9,z+3,w*.42,3,1.7)


def legs(x,y,z,side,shoe):
    name="leg"+str(side)
    if period:
        bone(name,"root",x,y,z)
        bone("ankle"+str(side),name,shoe[0],shoe[1],z)
        bind(name,(.45,.82),"ankle"+str(side))
    a,b,w,h=shoe
    sweep([(y,x-13,x+13,z,13),(b-16,a-15,a+15,z,16),(b,a-17,a+17,z+6,21),
           (b+h*.47,a-22,a+22,z+15,31),(b+h*.8,a-w,a+w,z+21,36),
           (b+h,a-w*.98,a+w*.98,z+21,34)],.03,24,relief_gain=1.5)


def fingers(x,y,z,side,spread=1,length=24):
    orb(x,y,z,14,16,10)
    for i in range(4):
        dx=(i-1.5)*6.35*spread
        path([(x+dx*.9,y+2,z+3,4),(x+dx,y+length*.52,z+7,3.55),
              (x+dx-2,y+length*.86-abs(i-1)*2,z+5,3),
              (x+dx-3,y+length-abs(i-1)*2,z+2,1.72)],10)
    path([(x-side*9,y-7,z,5),(x-side*15,y+4,z+6,4),
          (x-side*15,y+12,z+8,2.6)],10)


# Jamshid: throne, folded seated robe, asymmetric hands and winged standard.
begin("Jamshid",218,566,564,(134,161,13,28))
torso(215,269,(219,125,13),8)
bind("root")
gold=(56,473,18,98)
sweep([(89,179,255,-71,9),(104,96,330,-73,14),(129,72,355,-73,15),
       (266,70,362,-71,18),(375,71,359,-70,18)],n=56,swatch=(114,156,15,37),roundness=.44)
sweep([(302,57,370,-2,67),(335,50,383,-4,76),(516,42,390,-3,75),
       (554,30,398,1,81)],n=52,swatch=(56,477,17,95),roundness=.36)
# Carved rails, recessed panels and the pendant on the back of the throne.
for height in (139,279,342,518):
    path([(75,height,-85,8),(212,height,-89,9),(352,height,-85,8)],16,swatch=(179,37,8,21))
for xpos in (92,157,273,338):
    sweep([(134,xpos-8,xpos+8,-85,8),(272,xpos-7,xpos+7,-90,8),
           (337,xpos-8,xpos+8,-87,9),(520,xpos-8,xpos+8,-85,8)],n=16,swatch=gold)
for height in (209,431):
    orb(215,height,-93,41,46,8,swatch=(219,250,27,34))
    for j in range(12):
        a=j*np.pi/6
        orb(215+43*np.cos(a),height+47*np.sin(a),-95,6,6,5,swatch=(181,46,5,10))
for side,a in [(-1,56),(1,376)]:
    sweep([(274,a-7,a+9,76,15),(289,a-22,a+22,79,26),(324,a-24,a+24,81,28),
           (356,a-20,a+20,77,24),(411,a-13,a+13,78,15),(423,a-24,a+24,76,22),
           (438,a-25,a+25,76,24),(510,a-21,a+21,76,22),(530,a-28,a+28,76,25),
           (562,a-30,a+30,76,27)],.035,24,gold,relief_gain=3,roundness=.55)
    orb(a,300,96,22,25,22)
    orb(a,307,111,12,10,9)
    for j in (-1,1):orb(a+j*15,282,102,5,8,6)
    tx=213+side*107
    path([(tx,66,-61,8),(tx,86,-62,19),(tx-side*27,107,-62,14),
          (tx-side*59,97,-62,6)],18,back=gold)
    orb(tx,77,-47,13,12,10)
    path([(a-side*29,132,-64,10),(a-side*27,195,-59,13),(a,276,-56,15)],16,swatch=gold)
    sweep([(273,a-15,a+15,7,72),(285,a-17,a+17,7,76),(298,a-14,a+14,7,74)],n=24,swatch=gold)
    # Solid throne rails with side-facing rosettes.
    for ri in (315,418,526):
        orb(a,ri,1,29,25,48,swatch=(57,472,18,56))
    legs(212+side*70,439,101,side,(212+side*85,529,28,37))
bind("spine",(.58,.93),"root")
sweep([(112,196,239,-4,27),(148,158,267,-3,42),(160,117,302,-3,55),
       (191,96,335,1,59),(222,144,282,3,56),(267,142,284,11,53),
       (314,111,321,42,62)],.065,48,(146,181,25,46),relief_gain=3)
bind("root")
sweep([(258,165,262,68,31),(282,135,299,84,48),(303,117,322,95,58),
       (348,108,334,98,57),(400,99,347,102,55),(471,86,352,107,48),
       (515,84,349,109,42)],.119,64,(169,376,53,124),relief_gain=4,
      hem=[(84,522),(132,487),(174,481),(208,514),(242,520),(271,488),(311,444),(350,465)],
      sculpt=lambda x,y:13*np.cos((x-148)*np.pi/71)*np.exp(-((y-310)/60)**2))
sweep([(306,184,304,70,25),(382,233,337,81,34),(462,244,361,72,32),
       (520,248,386,63,29),(557,318,404,58,18)],.14,36,(299,365,20,99),relief_gain=3)
sweep([(333,122,258,54,30),(490,96,267,55,35),(551,100,260,52,36)],.11,28)
for s in (-1,1):
    if s<0:
        wrist=arm(s,(126,183,0),(104,242,48),(67,214,78),.29)
        path([(135,183,6,24),(116,216,22,37),(100,249,42,41),(80,228,65,29),
              (67,209,78,17)],26,back=(103,239,16,32),fold=.085)
        bind(wrist)
        path([(65,128,100,6),(68,201,101,6),(69,281,99,6)],12)
        path([(17,109,94,4),(46,121,93,13),(67,119,94,16),
              (92,110,93,9),(101,106,94,3)],16)
        orb(66,125,104,11,26,10)
        orb(59,198,100,16,27,15)
        for j in range(4):
            path([(45,187+8*j,103,4),(59,181+8*j,114,5),(76,184+8*j,112,3)],10)
    else:
        wrist=arm(s,(300,183,4),(359,218,58),(352,244,91),.52)
        path([(292,181,8,28),(330,202,30,28),(351,227,58,28),(351,241,88,17)],24,fold=.1)
        bind(wrist)
        fingers(349,247,103,1,1.24,36)
        bind("elbowL")
        sweep([(210,312,346,44,18),(234,298,361,55,26),(260,288,329,56,22),(277,273,313,53,18)],.13,24,swatch=(302,210,22,32))
bind("neck")
face(219,87,20,31,42,[(219,79),(237,77)],(233,91),(231,99),(180,121,8,33),(232,140,26))
crown([(20,158,243,14,33),(36,158,246,14,43),(58,170,244,15,37),
       (73,176,244,18,35)],[(166+i*12,18-i*2.7,34+14*np.sin(i*.48),6) for i in range(7)],
      (196,43,20,26),-12)
finish()


# Kaveh: broad shoulders, rolled linen, leather apron and hanging sash.
begin("Kaveh",620,570,568,(618,327,55,83))
torso(622,222,(630,91,9),13)
face(625,44,12,34,41,[(630,34),(646,32)],(645,43),(643,52),
     (598,58,12,43),(644,82,27))
bind("spine",(.45,.86),"root")
sweep([(65,596,651,0,29),(94,590,691,0,38),(120,558,711,0,52),
       (149,549,715,0,53),(193,566,701,1,44),(222,568,683,2,40),
       (257,557,694,0,44),(329,531,716,1,55),(415,534,724,1,61)],
      .09,48,(610,314,48,140),relief_gain=3)
for s in (-1,1):
    x=624+s*75
    bind("root")
    sweep([(312,x-8,x+13,-4,25),(351,x-25,x+26,0,39),
           (411,x-35,x+36,0,47),(438,x-42,x+42,3,44),(463,x-30,x+30,4,33)],
          .11,32,relief_gain=4)
    a=544 if s<0 else 711
    legs(a,447,9,s,(524 if s<0 else 745,541,34,29))
    sweep([(450,a-26,a+27,10,26),(474,a-28,a+25,10,29),
           (512,a+s*14-22,a+s*14+22,12,25),(545,a+s*18-19,a+s*18+18,15,21)],
          .05,24,relief_gain=3)
    if s<0:
        wrist=arm(s,(572,132,2),(542,223,13),(508,295,31),1.18)
        path([(575,130,0,20),(559,178,4,27),(544,218,13,22),(527,253,21,19),
              (508,295,31,14)],24,relief_gain=2)
        bind("armR")
        path([(588,117,1,12),(566,146,3,25),(549,180,4,24),(547,196,6,21)],
             24,fold=.085,relief_gain=3)
        bind("elbowR")
        path([(527,253,21,19),(518,270,24,18),(509,295,31,15)],16,relief_gain=2)
        bind(wrist)
        path([(534,300,38,7),(506,324,38,8),(477,359,38,7)],12)
        path([(458,348,42,12),(472,358,43,17),(492,381,42,14)],16,roundness=.56)
        orb(510,316,37,17,21,16)
        for j in range(4):orb(497+j*6,318+j*4,48,5,8,6)
    else:
        wrist=arm(s,(688,119,1),(739,208,16),(752,267,36),1.2)
        path([(691,125,1,23),(716,168,4,25),(738,210,16,19),
              (746,231,23,20),(752,267,36,14)],24,relief_gain=3)
        bind("armL")
        path([(674,110,0,19),(696,127,1,35),(716,157,4,31),
              (721,173,5,25)],26,fold=.09,relief_gain=3)
        bind("elbowL")
        path([(744,231,23,20),(750,250,27,19),(752,267,36,16)],18)
        bind(wrist)
        orb(750,286,38,20,23,17)
        for j in range(4):orb(739+j*7,299-j,47,5,9,7)
bind("spine",(.39,.73),"root")
sweep([(129,590,641,48,8),(146,580,655,49,11),(197,568,677,47,12),
       (219,565,677,47,13),(282,558,682,55,14),(366,555,687,61,15),
       (430,552,690,66,15)],.17,44,(626,341,49,133),roundness=.54,relief_gain=4,
      hem=[(552,428),(621,431),(690,419)])
for a,b in [(602,576),(668,641)]:
    path([(a,91,32,6),(b+6,117,49,9),(b,146,61,8)],14)
    orb(b,140,68,3,3,2)
bind("root")
sweep([(197,579,665,7,53),(209,568,678,8,58),(224,567,681,8,56),
       (233,566,681,8,55)],n=34,back=(611,213,36,14),relief_gain=2)
orb(610,208,65,10,9,3)
sweep([(208,674,684,23,12),(247,675,708,23,17),(308,677,721,28,21),
       (371,687,746,25,17),(394,709,736,20,9)],.18,30,(698,299,12,65),relief_gain=3)
finish()

# Fereydun: open mantle over a fitted coat and uneven gathered skirt.
begin("Fereydun",1048,570,570,(1046,350,55,140))
torso(1045,207,(1041,85,11),10)
face(1038,49,12,28,36,[(1042,41),(1058,39)],(1054,49),(1051,59),(1014,68,8,29))
crown([(11,1012,1057,9,23),(24,1002,1065,9,35),(36,1004,1064,10,32)],
      [(1008+i*12,9-2*i,24+14*np.sin(i*.65),6) for i in range(5)],(1031,24,17,10),-9)
for s in (-1,1):
    legs(1038+s*66,472,12,s,(1038+s*77,540,32,28))
bone("cape","spine",1069,105,-39,(2,1.8,2.1),-.7)
bind("spine",(.12,.74),"cape")
red=(1158,289,31,128)
sweep([(85,1040,1115,-28,17),(123,977,1146,-32,37),(196,943,1181,-44,37),
       (294,924,1204,-48,42),(379,906,1231,-56,46),(419,924,1208,-58,42),
       (454,919,1217,-58,33),(509,935,1183,-58,30),(548,951,1166,-55,23)],
      .19,54,red,relief_gain=4,flute=13)
bind("spine",(.24,.52),"root")
sweep([(63,1019,1054,-1,22),(95,994,1098,1,36),(125,978,1121,2,48),
       (181,984,1093,2,40),(209,992,1091,2,37),(258,974,1106,2,45),
       (330,957,1121,3,53),(403,943,1126,4,62),(464,928,1132,6,67),
       (537,918,1140,7,75)],.135,64,(1033,377,66,178),flute=13,relief_gain=3,
      hem=[(918,539),(948,513),(987,494),(1009,506),(1048,525),(1090,522),(1140,534)])
bind("root")
sweep([(188,1003,1080,6,39),(200,994,1092,7,44),(218,991,1094,8,43),
       (224,993,1091,7,40)],n=36,back=(1039,204,36,17),relief_gain=2,tilt=-4)
wrist=arm(-1,(995,138,4),(965,221,10),(957,279,20),.77)
path([(991,141,2,21),(976,189,4,25),(962,234,11,24),(958,261,17,20),
      (958,280,20,10)],24,fold=.08,relief_gain=2)
bind(wrist)
fingers(959,295,22,-1,.81,28)
wrist=arm(1,(1106,119,4),(1122,191,9),(1102,229,50),.3)
path([(1106,118,0,17),(1120,170,7,24),(1125,205,20,18),(1105,229,49,11)],20)
bind(wrist)
orb(1094,225,53,17,11,10)
for j in range(4):
    path([(1100,222+j*3,59,3),(1089,216+j*5,62,3),(1071+j*4,218+j*6,61,1.9)],10)
bind("spine",(.14,.83),"cape")
sweep([(84,1072,1092,16,13),(96,1066,1119,25,24),(133,1088,1154,31,32),
       (189,1105,1182,30,37),(294,1115,1206,27,43),(369,1112,1228,23,46)],
      .147,42,red,hem=[(1112,359),(1174,378),(1228,370)],relief_gain=4)
path([(1076,101,43,14),(1032,114,42,14),(988,135,36,14),
      (956,176,26,10),(942,212,16,3)],24,back=red,fold=.1)
bind("spine")
orb(1080,102,57,16,16,6)
orb(1081,102,62,6,6,3)
finish()


# Zahhak: independent forearms, split sleeves and two tapering vipers.
begin("Zahhak",216,1246,662,(216,962,60,158))
torso(215,818,(212,689,4),9)
face(207,649,8,33,40,[(201,641),(223,639)],(215,652),(215,660),
     (180,686,9,26),(217,686,26))
crown([(596,201,218,8,13),(608,181,238,9,29),(625,173,244,10,37),
       (640,176,242,10,34)],[(184,602,28,5),(196,594,37,6),(211,582,38,7),
       (226,597,36,6),(237,607,25,5)],(207,618,21,17),-7)
for s in (-1,1):
    legs(218+s*76,1139,32,s,(218+s*84,1217,30,26))
bind("spine",(.22,.48),"root")
dark=(186,977,31,210)
sweep([(669,187,239,0,27),(701,168,265,0,40),(727,120,302,0,55),
       (753,108,320,0,58),(795,149,287,0,48),(825,169,282,3,44),
       (902,146,304,4,50),(975,129,322,3,60),(1100,100,331,3,77),
       (1180,88,339,3,82)],.116,64,dark,flute=12,relief_gain=4,
      hem=[(88,1187),(122,1167),(172,1147),(204,1147),(216,1164),(268,1169),(316,1181),(339,1198)])
bind("root")
sweep([(1011,119,317,-24,53),(1138,97,331,-21,68),(1230,70,347,-16,65)],
      .17,52,(189,1197,19,55),relief_gain=3)
sweep([(787,183,267,3,49),(798,174,281,4,54),(825,170,284,4,55),
       (835,172,285,3,50)],n=36,back=(222,814,37,22),relief_gain=3)
orb(239,808,57,15,16,8)
orb(239,812,63,8,7,5)
for s in (-1,1):
    def X(u):return 216+s*u
    wrist=arm(s,(X(68),742,0),(X(107),803,19),(X(144),791,49),.72)
    path([(X(60),736,4,26),(X(83),764,10,34),(X(107),802,19,30),
          (X(137),797,42,19),(X(146),790,50,12)],26,back=dark,fold=.08)
    bind("arm"+wrist[-1])
    path([(X(46),709,9,14),(X(76),735,22,32),(X(98),755,30,22),
          (X(113),772,31,5)],28,swatch=(182,924,24,64))
    bind("elbow"+wrist[-1])
    sweep([(787,X(112)-19,X(112)+19,24,16),(805,X(110)-48,X(110)+48,25,28),
           (885,X(113)-49,X(113)+49,18,29),(951,X(117)-36,X(117)+36,9,23),
           (1037,X(119)-27,X(119)+27,3,21),(1095,X(121)-14,X(121)+14,0,14),
           (1150,X(126)-8,X(126)+8,-6,9)],.18,42,(112,897,21,158),flute=8,relief_gain=4,
           hem=[(X(126)-9,1118),(X(126)+9,1161)])
    bind(wrist)
    path([(X(139),794,48,11),(X(156),782,53,16),(X(168),775,56,11)],16)
    for i in range(4):
        dx=161+i*8
        path([(X(dx-6),781,55-i,5.3),(X(dx),777-i,59-i,4.2),
              (X(dx+7),769-i*2,60-i,4.4),(X(dx+6),761-i*2,59-i,3.4)],10)
    path([(X(151),781,60,6),(X(156),763,62,5.6),(X(165),746,63,4)],12)
    # Follow the actual centre line. Blend rings at the two bends.
    rootname,coil,jaw=[n+wrist[-1] for n in ("viper","coil","jaw")]
    bone(rootname,"spine",X(58),733,38,(5,6,s*4),s*1.45)
    bone(coil,rootname,X(116),669,14,(-8,7,-s*9),s*1.45-.85)
    bone(jaw,coil,X(89),608,24,(8,9,s*10),s*1.45-1.6,2)
    bind(rootname,(.25,.57),coil,(.66,.9),jaw)
    snake=[(51,748,48,6),(47,729,54,15),(60,703,49,22),(93,691,36,20),
           (116,676,25,21),(127,648,19,22),(123,625,19,19),(105,611,22,15),
           (86,607,26,12),(69,608,31,12),(58,612,36,5)]
    path([(X(x),y,z,r) for x,y,z,r in snake],44,swatch=(94,646,12,43),
         sculpt=lambda x,y: .74*np.sin(y*.74+np.cos(x*.6)*1.7))
    # Staggered relief on the hood follows the neck weights.
    bind(coil)
    for k in range(10):
        a=-.72+k*.147
        for j in range(-2,3):
            phi=.42*j
            angle=a+.068*(j%2)
            radius=37+20*np.sin(phi)
            orb(X(90+radius*np.cos(angle)),649+radius*np.sin(angle),
                19+19*np.cos(phi),2.65,3.8,1.55)
    bind(jaw)
    path([(X(98),616,24,5),(X(92),628,29,7),(X(81),639,34,5),(X(72),642,37,2)],16,swatch=(111,645,5,11))
    path([(X(91),614,26,4),(X(87),626,27,6),(X(80),635,30,2)],12,swatch=(1153,199,7,17))
    for d in (-1,1):
        orb(X(85),603,26+d*10,3.8,2.8,2.8,swatch=(192,39,4,4))
        orb(X(85),603,26+d*12.3,1.2,2,.75,swatch=(634,33,1,1))
        path([(X(68),613,30+d*5,2.4),(X(69),619,30+d*5,1.5),
              (X(72),624,30+d*5,.25)],8,swatch=(1092,606,4,5))
    path([(X(77),638,36,1.7),(X(68),642,40,1.2),(X(64),655,41,.54)],8,swatch=(1153,199,5,10))
finish()

# Rakhsh: barrel, croup, deep chest, arched neck, jaw, fetlocks and hooves.
begin("Rakhsh",662,1246,664,(749,860,22,36))
bone("neck","root",748,828,13,(1,3,3))
bone("poll","neck",775,658,22,(3,4,-4.5),-.7)
bind("root")
coat=(870,96,76,151)
# Orient each cross-section along a constant rib-cage axis.
path([(476,1024,-8,17,28),(529,997,-7,63,69),(591,966,-6,72,76),
      (650,936,-3,74,76),(707,907,0,76,80),(756,882,3,69,72),
      (784,868,5,45,49),(799,860,6,9,12)],48,fold=.012,swatch=coat)
orb(544,1004,-4,69,67,71,swatch=coat)
orb(753,855,5,75,78,79,swatch=coat)
for s in (-1,1):
    orb(747,858,53*s,46,57,38,swatch=coat)
path([(650,936,-3,73,75),(654,934,-3,78,80),(666,928,-3,79,81),
      (670,926,-3,74,76)],40,swatch=(1058,204,21,14))
bind("neck",(.16,.87),"root")
sweep([(639,759,799,18,26),(664,728,809,19,42),(703,716,818,15,54),
       (742,702,820,11,63),(790,688,820,8,70),(827,680,837,6,78),
       (840,687,830,7,73)],n=42,relief_gain=4,
      sculpt=lambda x,y:6*np.sin((x+y*.52)/18))
# Weight from the shoulder up to the poll, reversing vertical station order.
bind("root")
for s in (-1,1):
    orb(813,811,s*56,12,14,5,swatch=(1080,102,13,26))
bind("neck")
path([(698,772,51,4),(743,749,72,5),(793,729,62,5),(818,710,47,4)],20,swatch=(1045,207,18,11))
bind("poll")
path([(746,646,17,18,22),(774,650,21,37,41),(804,662,31,32,38),
      (827,680,39,23,26),(848,692,46,22,23),(862,701,46,12,16)],32,relief_gain=3)
path([(775,674,19,22),(802,698,25,21),(837,718,36,13),(854,717,44,7)],20)
for s in (-1,1):
    bind("poll")
    orb(797,652,31+s*35,9,6,5,swatch=(798,652,7,8))
    orb(851,691,43+s*20,8,6,4,swatch=(851,691,7,8))
    path([(763,646,20+s*37,5),(791,677,27+s*40,6),(815,697,31+s*32,5)],12)
    orb(769,655,20+s*40,8,9,4,swatch=(769,655,6,10))
    ear="ear"+str(s)
    bone(ear,"poll",767+s*18,635,21+s*16,(10,4,9),s,3)
    bind(ear)
    path([(766+s*18,639,20+s*16,9),(766+s*19,620,19+s*19,9),
          (758+s*21,599,17+s*22,1)],12)
    # Distinct near and far hind legs, with separate hock and pastern.
    hind,hock,pastern=[k+str(s) for k in ("thigh","hock","pastern")]
    a=492 if s>0 else 581
    b=530 if s>0 else 665
    z=s*48
    bone(hind,"root",a+60,982,z)
    bone(hock,hind,a,1114,z)
    bone(pastern,hock,b-18,1196,z)
    bind(hind,(.29,.54),hock,(.68,.88),pastern)
    path([(a+55,983,z,40,38),(a+63,1033,z,42,35),(a+30,1080,z,29,22),
          (a,1115,z,19,19),(a+5,1137,z,15,16),(b-27,1177,z,16,15),
          (b-22,1199,z,22,19),(b-9,1221,z,19,19)],26,relief_gain=2)
    bind(pastern)
    sweep([(1213,b-24,b+10,z,14),(1222,b-29,b+20,z,21),
           (1242,b-26,b+30,z,24),(1245,b-25,b+30,z,24)],n=22,roundness=.68)
    leg,knee,fetlock=[k+str(s) for k in ("foreleg","knee","fetlock")]
    x,y,z=(865,851,52) if s>0 else (906,917,-51)
    bone(leg,"root",758,851,z,(2,2,s*6),s)
    bone(knee,leg,x,y,z,(2,1,-s*12),s-.5)
    bone(fetlock,knee,x-13,y+82,z,(2,2,s*9),s-.9)
    bind(leg,(.36,.62),knee,(.71,.91),fetlock)
    path([(738,841,z*.64,13),(759,y+24,z,38,40),(786,y+34,z,29,30),
          (x-36,y+11,z,20),(x-10,y+1,z,20),(x+1,y+12,z,19),(x+1,y+33,z,13),
          (x-7,y+65,z,14),(x-11,y+83,z,20),(x-29,y+115,z,16)],26,relief_gain=3)
    bind(fetlock)
    path([(x-24,y+105,z,16),(x-36,y+120,z,21),(x-44,y+146,z,15)],18,roundness=.68)
bone("tail","root",509,948,-14,(9,6,4),-.7)
bone("tip","tail",448,1082,-11,(14,7,7),-1.5)
bind("tail",(.32,.68),"tip")
for i in range(12):
    a=2*np.pi*i/12
    dx=24*np.cos(a)
    dz=25*np.sin(a)-17
    path([(521,946,-19,14),(461+dx*.42,974,dz,15),(432+dx*.71,1016,dz,16),
          (451+dx,1068,dz,13),(445+dx,1100,dz,12),(471+dx,1146,dz,10),
          (473+dx,1172-21*np.sin(i*3),dz,1)],16,fold=.14,relief_gain=2,swatch=(438+i%3*4,1064,16,128))
bone("mane","neck",746,705,7,(5,4,4),-.8,2)
bind("neck",(.08,.88),"mane")
for i in range(13):
    y=615+i*12
    x=775-min(i*8,68)
    path([(x+7,y+7,15,12),(x-18,y+4,20,16),(x-45,y+15,13,13),
          (x-62,y+34,8,7),(x-84,y+43,2,1.3)],14,fold=.1,relief_gain=2)
finish()


# Rostam and the saddle share the horse's bind space.
begin("Rostam",662,1246,664,(575,769,12,30))
torso(622,805,(609,665,18),13)
face(605,632,26,28,37,[(611,622),(626,620)],(628,633),(623,640),
     (579,662,9,23),(626,663,21))
sweep([(589,595,615,21,14),(597,572,625,21,32),(612,565,629,20,36),
       (626,561,627,20,33)],.032,34,(588,609,13,10),tilt=-9,relief_gain=2)
for s in (-1,1):
    path([(577,606,20+s*18,13),(550,597,20+s*25,12),(524,604,20+s*31,10),
          (513,622,20+s*34,8),(518,638,20+s*37,5),(534,640,20+s*38,1.3)],
         18,fold=.036,relief_gain=1.6)
bind("spine",(.53,.96),"root")
sweep([(650,588,618,3,23),(675,547,652,3,41),(702,537,676,2,54),
       (733,558,678,3,52),(765,580,679,6,43),(792,575,678,8,46),
       (810,563,666,6,48),(827,574,648,4,43)],.024,44,(629,728,23,55),relief_gain=4)
orb(639,707,53,21,18,6,relief_gain=2)
orb(654,756,51,14,12,5)
bind("root")
sweep([(788,599,635,39,14),(825,563,674,40,25),(860,526,695,42,37),
       (895,501,712,48,41),(938,481,650,55,42),(986,475,588,54,38),
       (1046,480,574,45,32)],.047,48,swatch=(533,977,39,59),tilt=-12)
# Woven borders run over the saddle blanket, under the rider.
for side in [-1,1]:
    path([(483,1039,side*73,6),(529,1024,side*89,6),
          (574,1016,side*84,6),(589,966,side*79,5),
          (608,924,side*76,5)],16,swatch=(553,1019,10,8))
for s in (-1,1):
    thigh,knee,ankle=[n+str(s) for n in ("hip","knee","ankle")]
    bone(thigh,"root",603,819,s*46)
    bone(knee,thigh,644,852,s*93)
    bone(ankle,knee,618,960,s*107)
    bind(thigh,(.33,.68),knee)
    path([(582,829,s*38,31),(620,828,s*73,40),(647,845,s*89,36),
          (639,875,s*99,31),(628,896,s*108,24)],30,fold=.073,relief_gain=3)
    bind(knee,(.44,.81),ankle)
    sweep([(878,609,653,s*108,23),(893,598,652,s*109,27),(910,601,648,s*109,22),
           (949,598,632,s*110,18),(970,598,647,s*110,21),
           (985,598,655,s*110,23),(993,598,653,s*110,24)],.039,26,relief_gain=2)
    if s<0:
        wrist=arm(s,(653,707,-22),(681,754,-55),(711,779,-72),.6)
        path([(653,707,-22,19),(681,754,-55,19),(711,779,-72,14)],20,swatch=(530,762,8,30))
        bind(wrist)
        rostam_hand(True)
        continue
    wrist=arm(s,(566,705,25*s),(532,775,s*57),(514,831,s*76),.96)
    path([(562,707,26*s,21),(550,748,s*47,23),(532,775,s*57,17),
          (522,799,s*66,19),(511,832,s*76,13)],24,relief_gain=3)
    bind("elbow"+wrist[-1])
    path([(528,784,s*60,19),(519,806,s*69,17),(513,821,s*73,15)],16,relief_gain=2)
    bind(wrist)
    rostam_hand(False)
    if s>0:
        # Decorative mace silhouette from the painting.
        path([(509,835,90,6),(523,871,97,7),(542,906,102,8)],14)
        orb(541,913,104,19,22,18,relief_gain=3)
        for i in range(8):
            a=i*np.pi/4
            orb(541+15*np.cos(a),913+18*np.sin(a),112,4,4,4)

bone("cape","spine",564,698,2,(4,4,4),-.7)
bind("spine",(.08,.84),"cape")
sweep([(676,546,594,11,14),(702,511,600,12,26),(759,485,571,6,29),
       (812,451,557,1,33),(874,423,544,-4,30),(917,431,497,-13,23),
       (945,423,453,-19,8)],.11,48,swatch=(460,879,15,53))
bind("spine")
for j in range(5):
    path([(522+j*5,656-j*3,-29,3),(543+j*5,702,-29,3)],10)
path([(544,686,-24,18),(561,735,-24,17),(573,761,-24,12)],16)
bind("armL")
orb(559,710,54,41,38,33,relief_gain=3)
orb(578,706,79,22,16,13)
orb(576,739,68,15,12,12)
for side in (-1,1):
    orb(574+side*12,695,82,5,4,3)
    path([(578+side*9,716,84,3),(579+side*9,729,82,.6)],8)
finish()

# Static marble. The book, its raised cover and two draped sleeves are solid.
begin("Ferdowsi",1074,1244,668,(1081,1020,49,154))
stone=(1110,1045,49,202)
face(1098,648,19,34,47,[(1099,642),(1118,644)],(1116,659),(1108,668),
     (1072,671,9,28),(1102,707,22),True)
for j in range(4):
    a=625-j*7
    w=45-j*5
    sweep([(a-18,1093-w*.58,1093+w*.58,10,26),(a-9,1093-w,1093+w,10,w*.92),
           (a+2,1092-w,1092+w,10,w),(a+11,1092-w*.88,1092+w*.88,10,w*.9)],
          n=36,back=(1090,610,19,17),tilt=-10+j*3,relief_gain=1.7)
sweep([(651,1054,1104,-8,29),(687,1024,1114,-8,40),(704,996,1147,-5,48),
       (756,977,1171,-2,53),(820,990,1172,-2,53),(901,975,1177,-4,61),
       (985,960,1181,-4,65),(1080,964,1172,-1,69),(1170,951,1164,0,72),
       (1237,945,1178,0,79)],.152,72,stone,relief_gain=5,flute=16,
      hem=[(945,1240),(1006,1228),(1056,1194),(1107,1234),(1152,1215),(1178,1229)])
# Diagonal outer sash and nested folded cuffs.
sweep([(683,1024,1046,21,14),(736,1006,1068,34,19),(791,1014,1101,47,21),
       (845,997,1091,50,24),(930,986,1073,52,29),(1012,963,1063,53,27),
       (1075,963,1108,57,23),(1142,946,1018,56,17)],.18,42,stone,flute=8,
      hem=[(946,1144),(987,1118),(1018,1087)],relief_gain=4)
path([(1021,707,4,24),(1007,751,21,34),(1011,814,45,32),
      (1049,803,68,31),(1084,783,84,18)],32,back=stone,fold=.09,relief_gain=4)
path([(1134,716,10,21),(1162,763,24,29),(1178,801,45,24),
      (1156,824,64,26),(1120,797,89,13)],30,back=stone,fold=.09,relief_gain=3)
sweep([(769,1044,1074,72,14),(812,1014,1075,76,23),
       (879,984,1050,76,22),(963,971,1019,70,19),(1006,961,988,63,11)],
      .17,32,stone,tilt=-15,relief_gain=4)
sweep([(779,1134,1167,65,11),(802,1130,1201,72,18),(853,1125,1184,75,18),
       (934,1145,1182,67,13),(1016,1166,1198,60,8)],.16,32,stone,tilt=9,relief_gain=4)
for off,depth,inset in [(0,72,0),(1,80,3),(0,86,0)]:
    sweep([(721+off,1096+inset,1161-inset,depth,3),(726,1094+inset,1161-inset,depth,5),
           (785,1076+inset,1142-inset,depth,5),(791,1075+inset,1140-inset,depth,3)],
          n=28,back=stone,roundness=.12,tilt=10,relief_gain=1.6)
path([(1134,794,92,12),(1111,787,99,15),(1094,778,99,11)],18)
for j in range(4):
    path([(1109,783+5*j,106,4),(1092,775+6*j,108,3.8),(1076,767+j*6,106,2.4)],10)
path([(1109,779,104,5),(1099,766,106,4),(1093,755,105,2.5)],10)
for x in [1041,1168]:legs(x,1172,36,1,(x,1220,27,24))
finish()
while len(data)%4:data.append(0)
doc["buffers"]=[dict(byteLength=len(data))]
meta=json.dumps(doc,separators=(',',':')).encode()
meta+=b' '*(-len(meta)%4)
target=output/"master.glb" if master else root/"court.glb"
target.write_bytes(struct.pack("<4sIIII",b'glTF',2,28+len(data)+len(meta),len(meta),0x4e4f534a)+meta+struct.pack("<II",len(data),0x004e4942)+data)



