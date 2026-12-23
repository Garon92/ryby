"""What is left of the white paper between the fins; run with a number to see twelve fish with the leftovers numbered."""
import sys,os,glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
S=os.environ.get('FISH', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'work')) + '/'
def find(name):
    im=np.asarray(Image.open(S+f'clean/{name}.png')).astype(float); rgb,a=im[...,:3],im[...,3]/255
    # what is left of the white paper, seen on white again
    lo=(rgb*a[...,None]+255*(1-a[...,None])).min(-1); hi=(rgb*a[...,None]+255*(1-a[...,None])).max(-1)
    solid=a>0.05
    m=(lo>230)&((hi-lo)<20)&solid
    m=nd.binary_opening(m,np.ones((2,2)))
    lab,n=nd.label(m); out=[]
    for i,sl in enumerate(nd.find_objects(lab)):
        q=lab[sl]==i+1; s=int(q.sum())
        if s>=14 and lo[sl][q].mean()>240: ys,xs=np.nonzero(q); out.append((s,int(xs.mean())+sl[1].start,int(ys.mean())+sl[0].start,i+1))
    return im,lab,out
if __name__=='__main__':
    fs=[os.path.basename(f)[:-4] for f in sorted(glob.glob(S+'clean/*.png'))]
    part,cnt=int(sys.argv[1]),12; font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',15)
    sub=fs[part*cnt:part*cnt+cnt]; W=3;cw,ch=640,345
    sheet=Image.new('RGBA',(W*cw,((len(sub)+W-1)//W)*ch),(88,40,96,255)); d=ImageDraw.Draw(sheet)
    for k,n in enumerate(sub):
        im,lab,out=find(n); i=Image.fromarray(im.astype(np.uint8),'RGBA'); s=min((cw)/i.width,(ch-10)/i.height); ox,oy=(k%W)*cw,(k//W)*ch
        i=i.resize((int(i.width*s),int(i.height*s)),Image.LANCZOS); sheet.alpha_composite(i,(ox,oy)); d.text((ox+4,oy+4),n,fill='white',font=font)
        for j,(sz,x,y,l) in enumerate(out):
            X,Y=ox+x*s,oy+y*s; d.ellipse([X-3,Y-3,X+3,Y+3],outline=(255,0,0)); d.text((X+5,Y-16),str(j),fill=(255,240,0),font=font)
    sheet.convert('RGB').save(S+f'pockets-{part}.jpg',quality=90)
