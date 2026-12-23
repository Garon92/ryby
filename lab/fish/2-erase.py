"""Pockets of paper chosen by eye (numbers from pockets.py) go away."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from pockets import find, S
LIST={'bolen_dravy':[0,1,2],'candat_obecny':[0],'candat_vychodni':[1],'cejn_perletovy':[0],'cejn_siny':[0,1],'cejn_velky':[0,1,2],'cejnek_maly':[0],'hlavacka_mramorovana':[0,1],'hlavatka_obecna_podunajska':[0],'horavka_duhova':[0],'hrouzek_kessleruv':[2,3],'jelec_jesen':[0,1],'jelec_tloust':[0],'jeseter_maly':[0],'jezdik_obecny':[2],'jezdik_zluty':[0,1,2],'kapr_obecny':[0,1],'karas_obecny':[0,1],'karas_stribrity':[0],'koljuska_triostna':[0],'lin_obecny':[0],'lipan_podhorni':[0],'mnik_jednovousy':[0,1,2],'ostroretka_stehovava':[0],'ouklejka_pruhovana':[0],'perlin_ostrobrichy':[0,1],'piskor_pruhovany':[0,1],'plotice_obecna':[0,1,2],'pstruh_duhovy_americky':[1],'pstruh_obecny_potocni':[0],'sekavcik_horsky':[0,1],'sekavec_podunajsky':[0,1],'sih_marena_severni':[0],'siven_americky':[1],'slunecnice_pestra':[6,7],'slunka_obecna_stribrita':[0],'stika_obecna':[0],'strevle_potocni':[0,2],'strevlicka_vychodni':[3,7],'sumec_velky':[0,1],'sumecek_americky':list(range(13)),'tolstolobec_pestry':[0],'tolstolobik_bily':[0]}
MORE={'piskor_pruhovany':[(490,162),(500,170)],'sumec_velky':[(342,251),(298,137),(232,175)],'mnik_jednovousy':[(392,104),(385,101)],'tolstolobec_pestry':[(262,232)]}
def sm(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
for name in sorted(set(LIST)|set(MORE)):
    im,lab,out=find(name); a=im[...,3]/255
    onw=im[...,:3]*a[...,None]+255*(1-a[...,None]); lo=onw.min(-1); hi=onw.max(-1)
    pale=(lo>204)&((hi-lo)<30)
    seed=np.zeros(a.shape,bool)
    for i in LIST.get(name,[]): seed|=lab==out[i][3]
    for x,y in MORE.get(name,[]): seed[y-1:y+2,x-1:x+2]=True
    m=seed.copy()
    for _ in range(9): m=m|(nd.binary_dilation(m,np.ones((3,3)))&pale)
    m=nd.binary_dilation(m,np.ones((3,3)))
    k=sm(0.66,0.9,lo/255)
    a2=np.where(m,np.minimum(a,1-k),a)
    if name=='sumecek_americky':
        head=np.zeros(a.shape,bool); head[:,:112]=True
        a2=np.where(head,np.minimum(a2,1-sm(0.5,0.86,lo/255)),a2)
        lb,n=nd.label(a2>0.25); z=nd.sum(a2>0.25,lb,range(1,n+1)); a2=np.where((lb>0)&(np.r_[0,z][lb]<14),0,a2)
    a2[a2<0.06]=0
    keep=(a2>0.3); idx=nd.distance_transform_edt(~keep,return_distances=False,return_indices=True)
    rgb=np.where((a2<0.3)[...,None],im[...,:3][idx[0],idx[1]],im[...,:3])
    Image.fromarray(np.dstack([rgb,a2*255]).round().clip(0,255).astype(np.uint8),'RGBA').save(S+f'clean/{name}.png')
print('ok')
