"""Clean cut-outs: leftover white paper around the fish goes away, holes are filled, fins turn translucent."""
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S=os.environ.get('FISH', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')) + '/'
OUT=S+'clean/'
os.makedirs(OUT,exist_ok=True)

def disk(r):
    y,x=np.ogrid[-r:r+1,-r:r+1]; return x*x+y*y<=r*r

def smooth(a,b,x): 
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

# how pale a pixel may be before it counts as paper, per fish that has pale fins or belly
PALE={'sumecek_americky':(205,60),'strevlicka_vychodni':(246,6),'mihule_potocni':(247,3),'vranka_obecna':(240,8),'slunka_obecna_stribrita':(244,8),'jelec_proudnik':(244,8)}

def clean(name):
    im=np.asarray(Image.open(S+f'source/{name}.png').convert('RGBA')).astype(np.float32)
    im=np.pad(im,((24,24),(24,24),(0,0)))
    rgb=im[...,:3].copy(); a=im[...,3]/255
    solid=a>0.5
    lab,n=nd.label(solid)
    if n>1:
        sizes=nd.sum(solid,lab,range(1,n+1)); keep=int(np.argmax(sizes))+1
        solid=lab==keep
    # holes that are not really holes
    outside,n=nd.label(~solid)
    big=outside==outside[0,0]
    holes=(~solid)&(~big)
    lab,n=nd.label(holes)
    fill=np.zeros_like(solid)
    for i in range(1,n+1):
        m=lab==i
        ring=nd.binary_dilation(m,disk(2))&solid
        fill|=m
    if fill.any():
        # colour of a filled hole flows in from around
        w=(solid&~nd.binary_dilation(fill,disk(1))).astype(np.float32)
        acc=np.zeros_like(rgb); ww=np.zeros_like(w)
        for s in (1.5,3,6,12):
            b=nd.gaussian_filter(w,s); c=np.stack([nd.gaussian_filter(rgb[...,k]*w,s) for k in range(3)],-1)
            need=(ww<1e-3)&(b>0.02)
            acc[need]=(c/np.maximum(b,1e-4)[...,None])[need]; ww[need]=1
        near=nd.binary_dilation(fill,disk(1))
        rgb[near]=acc[near]; solid|=fill
    lo=rgb.min(-1); hi=rgb.max(-1)
    T,depth=PALE.get(name,(226,14))
    pale=(lo>T)&((hi-lo)<34)&solid
    # paper is what can be walked to from the outside over pale pixels, not too deep
    out=~solid
    seed=out
    # paper never reaches deep into the trunk, whatever the colour of the belly
    d0=nd.distance_transform_edt(solid)
    core=nd.binary_opening(solid,disk(max(6,int(d0.max()*0.4))))
    core=nd.binary_erosion(core,disk(12 if name=='sumecek_americky' else 2))
    pale&=~core
    for _ in range(depth):
        seed=seed|(nd.binary_dilation(seed,np.ones((3,3)))&pale)
    paper=seed&solid
    # closed pockets of clean paper between a fin and the body
    flat=(lo>238)&((hi-lo)<14)&solid&~nd.binary_erosion(core,disk(3))
    flat=nd.binary_opening(flat,np.ones((3,3)))
    lab,n=nd.label(flat)
    if n and name not in ('strevlicka_vychodni','vranka_obecna','mihule_potocni','slunka_obecna_stribrita'):
        for i in range(1,n+1):
            m=lab==i
            if m.sum()>=26 and lo[m].std()<5.5: paper|=nd.binary_dilation(m,np.ones((3,3)))&solid&(lo>205)
    body=solid&~paper
    # crumbs
    lab,n=nd.label(body)
    sizes=nd.sum(body,lab,range(1,n+1)); keep=np.zeros(n+1,bool)
    for i,sz in enumerate(sizes): keep[i+1]= sz>=max(60,0.004*sizes.max())
    body=keep[lab]
    body=nd.binary_fill_holes(body) if name not in('sumecek_americky',) else body
    # trunk of the fish without fins
    d=nd.distance_transform_edt(body)
    r=max(6,int(d.max()*0.36))
    trunk=nd.binary_opening(body,disk(r))
    trunk=nd.binary_dilation(trunk,disk(2))&body
    # paper mixed into the last pixels of the edge
    white=np.clip(lo/255,0,1)
    edge=nd.distance_transform_edt(body)
    alpha=body.astype(np.float32)
    rim=body&(edge<=2.3)
    k=smooth(0.62,0.98,white)
    alpha=np.where(rim,1-k*0.92,alpha)
    # translucent membranes between the rays
    dist=nd.distance_transform_edt(~trunk)
    fin=body&~trunk
    f=smooth(1.0,7.0,dist)
    mem=smooth(0.5,0.97,white)*0.6*f
    alpha=np.where(fin,np.minimum(alpha,1-mem),alpha)
    al=np.maximum(alpha,1e-3)[...,None]
    col=np.clip((rgb-255*(1-al))/al,0,255)
    use=(alpha<0.995)
    rgb=np.where(use[...,None],col,rgb)
    # colour bleeds past the edge so that filtering never pulls in black
    m=(alpha>0.35).astype(np.float32)
    idx=nd.distance_transform_edt(m==0,return_distances=False,return_indices=True)
    bleed=rgb[idx[0],idx[1]]
    rgb=np.where((m==0)[...,None],bleed,rgb)
    res=np.dstack([rgb,alpha*255]).round().clip(0,255).astype(np.uint8)
    Image.fromarray(res,'RGBA').save(OUT+name+'.png')
    np.save(OUT+name+'.trunk.npy',trunk)
    return res

if __name__=='__main__':
    names=sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S+'source/*.png'))]
    for n in names: clean(n)
    print(len(names))
