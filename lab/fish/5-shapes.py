"""Outline of every trunk for the 3D body in the water: middle, half height and the place where the tail fin begins."""
import json, os
HERE=os.path.dirname(os.path.abspath(__file__)); S=os.environ.get('FISH', os.path.join(HERE,'work'))+'/'
out={}
for k,v in json.load(open(S+'big/shape.json')).items():
    h=v['half']; n=len(h); top=max(range(n),key=lambda i:h[i])
    best=None
    # the narrowest place behind the deepest one, if the fish widens again after it
    for i in range(max(top,int(n*.5)),n-1):
        if h[i]>0 and h[i]<=min(h[top:i+1]) and max(h[i+1:],default=0)>h[i]*1.12: best=i
    end=best if best is not None else max(i for i in range(n) if h[i]>0.004)
    out[k]={'a':round(v['size'][1]/v['size'][0],4),'s':round(v['swim'][1]/v['swim'][0],4),'m':[round(x*1000) for x in v['mid']],'h':[round(x*1000) for x in h],'e':end}
json.dump(out,open(HERE+'/../../src/data/shapes.json','w'),separators=(',',':'))
print(len(out))
