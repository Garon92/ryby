"""Twice the size with smooth edges, bent fish pulled straight for swimming, and the shape of the trunk for the 3D body."""
import sys, os, glob, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
S=os.environ.get('FISH', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')) + '/'
OUT=S+'big/'; os.makedirs(OUT,exist_ok=True)
K=2
def disk(r):
    y,x=np.ogrid[-r:r+1,-r:r+1]; return x*x+y*y<=r*r
def sm(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

def enlarge(name):
    im=np.asarray(Image.open(S+f'clean/{name}.png')).astype(np.float32)
    rgb,a=im[...,:3],im[...,3]/255
    h,w=a.shape
    up=lambda x,flt=Image.LANCZOS: np.asarray(Image.fromarray(x.astype(np.float32),'F').resize((w*K,h*K),flt))
    RGB=np.stack([up(rgb[...,i]) for i in range(3)],-1).clip(0,255)
    solid=(a>0.02).astype(np.float32)
    # the outline: stairs melt into a curve; whiskers are too thin for that and keep their own pixels
    soft=sm(0.3,0.7,up(nd.gaussian_filter(solid,1.0),Image.BICUBIC))
    thick=nd.binary_opening(solid>0,disk(2))
    thin=(solid>0)&~nd.binary_dilation(thick,disk(2))
    wire=up(nd.gaussian_filter(np.where(thin,a,0),0.35)).clip(0,1)
    see=up(np.where(solid>0,a,0)/np.maximum(solid,1e-3)).clip(0,1)
    # translucency inside, without the edge steps
    body=nd.gaussian_filter(np.where(solid>0,a,0),0.6)/np.maximum(nd.gaussian_filter(solid,0.6),1e-3)
    A=np.maximum(soft*up(body).clip(0,1),wire)
    # a touch of crispness lost in the enlargement
    blur=np.stack([nd.gaussian_filter(RGB[...,i],1.6) for i in range(3)],-1)
    RGB=(RGB+(RGB-blur)*0.55).clip(0,255)
    return RGB,A

def spline(pts,n):
    p=np.array(pts,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    cs=CubicSpline(d,p); t=np.linspace(0,d[-1],n); return cs(t),cs(t,1),d[-1]

# spines of the bent ones, in pixels of the cleaned picture; 'flip' where the body twists its belly to the other side
BENT={
 'amur_bily':{'r':92,'segs':[([(36,48),(100,78),(160,102),(220,128),(280,151),(340,168),(400,180),(450,185),(500,189)],1)]},
 'piskor_pruhovany':{'r':78,'segs':[([(38,124),(70,118),(130,113),(200,108),(300,109),(400,112),(448,118),(484,132),(509,154),(517,180),(502,198),(470,210),(438,214)],1)]},
 'mnik_jednovousy':{'r':92,'own':34,'veto':[(82,100,1,(0,109,600,400))],'segs':[([(38,186),(80,176),(150,168),(250,163),(350,161),(405,161),(440,151),(459,128),(452,104),(428,93),(400,83),(370,73),(336,66)],1)]},
 'sumec_velky':{'r':108,'own':90,'mine':[(12,50,(180,168,274,216))],'segs':[([(38,212),(80,192),(130,160),(180,133),(230,108),(280,90),(330,82),(375,90),(410,112),(430,142)],1),([(430,142),(433,170),(415,200),(382,222),(340,232),(272,238)],-1)]},
 'uhor_ricni':{'r':62,'own':22,'join':1,'segs':[([(34,192),(70,196),(110,197),(160,208),(210,223),(260,242),(310,257),(360,264),(410,263)],1),([(410,152),(360,150),(310,151),(270,150)],-1),([(238,86),(258,75),(290,61),(336,42)],1)]},
 'mihule_potocni':{'r':104,'own':46,'join':1.06,'lift':-26,'veto':[(30,52,1,(0,264,142,400))],'segs':[([(262,52),(225,70),(180,94),(140,125),(105,162),(78,200),(66,228)],-1),([(118,252),(160,249),(220,240),(280,226),(340,210),(400,194),(460,178),(520,165),(580,154),(646,147)],1)]},
}
SQUASH={'mihule_potocni':(62,0.42)}
# local thickness, by hand: (place along the fish in %, times); evens out where the body was drawn edge-on
FAT={'sumec_velky':[(0,1),(60,1),(66,1.16),(69,1.36),(71,1.62),(73.5,1.42),(78,1.2),(86,1.05),(100,1)],'uhor_ricni':[(0,1),(45,1),(60,0.96),(70,0.84),(78,0.72),(83.5,0.62),(86,0.95),(100,1)],'mnik_jednovousy':[(0,1),(66,1),(74,1.35),(80,1.5),(86,1.2),(100,1)],
 'piskor_pruhovany':[(0,1),(76,1),(83,1.25),(88,1.75),(91,1.35),(95,1.0),(100,1)],'mihule_potocni':[(0,1),(26,1),(31,1.06),(36,1.0),(100,1)]}
FADE={'mihule_potocni':34,'uhor_ricni':26}

def straight(name,RGB,A):
    b=BENT[name]; R=b['r']; cols=[]
    prem=np.dstack([RGB*A[...,None],A])
    parts=[]
    # every pixel belongs to the nearest stretch of the spine: a tail that curls back is not picked up by the belly
    allp=[]; alls=[]; base=0
    for pts,sign in b['segs']:
        n0=spline(pts,10)[2]; p,_,_=spline(pts,int(n0)+1); allp.append(p); alls.append(base+np.linspace(0,n0,len(p))); base+=n0
    allp=np.concatenate(allp); alls=np.concatenate(alls)
    from scipy.spatial import cKDTree
    tree=cKDTree(allp); base=0
    for pts,sign in b['segs']:
        n0=spline(pts,10)[2]; n=int(round(n0*K))
        p,d,_=spline(pts,n); t=d/np.hypot(d[:,0],d[:,1])[:,None]
        nrm=np.stack([-t[:,1],t[:,0]],-1)*sign      # points to the belly when swimming left -> right in the picture
        v=np.arange(-R*K,R*K+1)/K
        X=p[:,0][None]+v[:,None]*nrm[:,0][None]; Y=p[:,1][None]+v[:,None]*nrm[:,1][None]
        q=np.stack([nd.map_coordinates(prem[...,c],[Y*K+(K-1)/2,X*K+(K-1)/2],order=1,cval=0) for c in range(4)],-1)
        _,near=tree.query(np.stack([X.ravel(),Y.ravel()],-1)); own=np.abs(alls[near].reshape(X.shape)-(base+np.linspace(0,n0,n))[None])
        own=(own<b.get('own',30)).astype(np.float32)
        for f0,f1,(vx0,vy0,vx1,vy1) in b.get('mine',[]):
            sp=(base+np.linspace(0,n0,n))/alls[-1]*100
            own=np.maximum(own,((sp[None]>=f0)&(sp[None]<=f1)&(X>vx0)&(X<vx1)&(Y>vy0)&(Y<vy1)).astype(np.float32))
        for f0,f1,which,(vx0,vy0,vx1,vy1) in b.get('veto',[]):
            sp=(base+np.linspace(0,n0,n))/alls[-1]*100
            own*=~((sp[None]>=f0)&(sp[None]<=f1)&(X>vx0)&(X<vx1)&(Y>vy0)&(Y<vy1))
        own=nd.gaussian_filter(own,1.5)
        parts.append(q*own[...,None]); base+=n0
    out=parts[0]
    F=FADE.get(name,14)*K
    for q in parts[1:]:
        f=np.linspace(0,1,F)[None,:,None]; f=f*f*(3-2*f)
        # heights meet at the joint: the new piece is scaled to the thickness of the old one there, then eases to its own
        ha=(out[:,-F:,3]>0.5*255 if out.max()>2 and False else out[:,-F:,3]>0.5).sum(0).mean(); hb=(q[:,:F,3]>0.5).sum(0).mean()
        ca=np.nonzero(out[:,-F//2,3]>0.5)[0].mean(); cb=np.nonzero(q[:,F//2,3]>0.5)[0].mean()
        H,W=q.shape[:2]; ease=np.clip(1-np.arange(W)/(W*0.75),0,1)**1.4
        k=1+(b.get('join',ha/hb)-1)*ease; shift=(ca-cb+b.get('lift',0)*K)*ease
        yy=np.arange(H)[:,None]; src=(yy-(cb+shift)[None])/k[None]+cb
        q=np.stack([nd.map_coordinates(q[...,c],[src,np.broadcast_to(np.arange(W)[None],(H,W))],order=1,cval=0) for c in range(4)],-1)
        out=np.concatenate([out[:,:-F],out[:,-F:]*(1-f)+q[:,:F]*f,q[:,F:]],1)
    if name in FAT:
        H,W=out.shape[:2]; k=np.interp(np.linspace(0,100,W),*zip(*FAT[name])); m=out[...,3]>0.5
        c=np.array([np.nonzero(m[:,x])[0].mean() if m[:,x].any() else np.nan for x in range(W)]); xs=np.arange(W); ok=~np.isnan(c)
        c=nd.gaussian_filter1d(np.interp(xs,xs[ok],c[ok]),14); src=(np.arange(H)[:,None]-c[None])/k[None]+c[None]
        out=np.stack([nd.map_coordinates(out[...,i],[src,np.broadcast_to(xs[None],(H,W))],order=1,cval=0) for i in range(4)],-1)
    if name in SQUASH:
        px,s=SQUASH[name]; W=out.shape[1]; cut=px*K; w2=int(cut*s)
        t=np.r_[np.linspace(0,cut,w2,endpoint=False),np.arange(cut,W)]
        out=np.stack([nd.map_coordinates(out[...,c],np.meshgrid(np.arange(out.shape[0]),t,indexing='ij'),order=1) for c in range(4)],-1)
    a=out[...,3]; rgb=out[...,:3]/np.maximum(a,1e-3)[...,None]
    lab,n=nd.label(a>0.12)
    if n>1:
        z=nd.sum(a>0.12,lab,range(1,n+1)); a=np.where(lab==int(np.argmax(z))+1,a,0)
    idx=nd.distance_transform_edt(a<0.3,return_distances=False,return_indices=True)
    rgb=np.where((a<0.3)[...,None],rgb[idx[0],idx[1]],rgb)
    return rgb.clip(0,255),a.clip(0,1)

# last touches on the straightened picture: polygons to cut off, in pixels of the finished file
CUT={'mihule_potocni':[[(258,176),(285,161),(300,154),(332,152),(332,248),(258,248)]],
 'uhor_ricni':[[(700,121),(760,115),(815,103),(852,89),(882,84),(882,158),(700,158)]],
 'mnik_jednovousy':[[(722,30),(835,30),(835,57),(800,62),(775,66),(752,73),(736,66)]],
 'piskor_pruhovany':[[(692,152),(714,152),(726,161),(722,184),(692,184)]]}
def cut(name,path):
    from PIL import ImageDraw, ImageFilter
    if name not in CUT: return
    i=Image.open(path); m=Image.new('L',i.size,255); d=ImageDraw.Draw(m)
    for p in CUT[name]: d.polygon(p,fill=0)
    m=m.filter(ImageFilter.GaussianBlur(1.3)); a=np.asarray(i).copy(); a[...,3]=(a[...,3]*(np.asarray(m)/255.)).round()
    ys,xs=np.nonzero(a[...,3]>16); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; Image.fromarray(a,'RGBA').save(path)

def crop(RGB,A,pad=5):
    ys,xs=np.nonzero(A>0.06); y0,y1,x0,x1=ys.min()-pad,ys.max()+pad+1,xs.min()-pad,xs.max()+pad+1
    y0=max(0,y0);x0=max(0,x0)
    return RGB[y0:y1,x0:x1],A[y0:y1,x0:x1]

def trunk(A):
    """Middle and half height of the trunk without fins, sampled along the fish."""
    m=A>0.5; m=nd.binary_fill_holes(m)
    f=max(1,int(round(A.shape[1]/420)))
    s=m[::f,::f]; d=nd.distance_transform_edt(np.pad(s,1))[1:-1,1:-1]
    r=max(3,int(d.max()*0.40)); t=nd.binary_opening(np.pad(s,r+1),disk(r))[r+1:-r-1,r+1:-r-1]
    lab,n=nd.label(t)
    if n>1: t=lab==int(np.argmax(nd.sum(t,lab,range(1,n+1))))+1
    h,w=t.shape; N=25; mid=[];half=[]
    cols=np.nonzero(t.any(0))[0]; x0,x1=cols.min(),cols.max()
    raw=[]
    for x in range(w):
        c=np.nonzero(t[:,x])[0]
        raw.append((np.nan,np.nan) if len(c)==0 else ((c[0]+c[-1])/2,(c[-1]-c[0]+1)/2))
    raw=np.array(raw); ok=~np.isnan(raw[:,0]); xs=np.arange(w)
    m1=np.interp(xs,xs[ok],raw[ok,0]); h1=np.interp(xs,xs[ok],raw[ok,1],left=0,right=0)
    m1=nd.gaussian_filter1d(m1,w*0.03,mode='nearest'); h1=nd.gaussian_filter1d(h1,w*0.012,mode='nearest')
    pos=np.linspace(0,w-1,N)
    return [round(float(np.interp(p,xs,m1))/h,3) for p in pos],[round(float(np.interp(p,xs,h1))/h,3) for p in pos],[round(x0/w,3),round(x1/w,3)]

def save(RGB,A,path,width):
    img=Image.fromarray(np.dstack([RGB,A*255]).round().clip(0,255).astype(np.uint8),'RGBA')
    if img.width>width:
        # premultiplied, so that no dark or light rim appears
        p=np.dstack([RGB*A[...,None],A*255]).astype(np.float32); W,H=width,int(round(img.height*width/img.width))
        q=np.stack([np.asarray(Image.fromarray(p[...,c],'F').resize((W,H),Image.LANCZOS)) for c in range(4)],-1)
        a=q[...,3].clip(0,255); rgb=q[...,:3]/np.maximum(a/255,0.02)[...,None]
        base=np.stack([np.asarray(Image.fromarray(RGB[...,c].astype(np.float32),'F').resize((W,H),Image.BILINEAR)) for c in range(3)],-1)
        rgb=np.where((a<20)[...,None],base,rgb)
        img=Image.fromarray(np.dstack([rgb,a]).round().clip(0,255).astype(np.uint8),'RGBA')
    img.save(path); return img.size

if __name__=='__main__':
    names=[a for a in sys.argv[1:] if a[0]!='-'] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S+'clean/*.png'))]
    info={}
    for n in names:
        RGB,A=enlarge(n)
        c=crop(RGB,A); size=save(*c,OUT+n+'.png',832)
        if n in BENT:
            r,a=crop(*straight(n,RGB,A)); ssize=save(r,a,OUT+n+'.swim.png',1024 if n in('uhor_ricni','mihule_potocni') else 832)
            if '--raw' not in sys.argv: cut(n,OUT+n+'.swim.png')
            q=np.asarray(Image.open(OUT+n+'.swim.png')).astype(np.float32); a=q[...,3]/255; ssize=(q.shape[1],q.shape[0])
        else: r,a=c; ssize=size
        mid,half,ends=trunk(a)
        info[n]={'size':size,'swim':ssize,'mid':mid,'half':half,'ends':ends}
    old=json.load(open(OUT+'shape.json')) if os.path.exists(OUT+'shape.json') else {}
    old.update(info); json.dump(old,open(OUT+'shape.json','w'))
    print(len(names))
