# Obrázky ryb

Kresby ryb jsou z původní verze hry (commit `29d3b81`). Tady se z nich dělají čisté výřezy, dvojnásobné zvětšení
bez schodů, narovnané ohnuté ryby pro plavání a obrys trupu, podle kterého se ve vodě ohýbá prostorové tělo.

```bash
mkdir -p lab/fish/work && git archive 29d3b81 ryby | tar -x -C lab/fish/work && mv lab/fish/work/ryby lab/fish/work/source
python3 lab/fish/1-clean.py && python3 lab/fish/2-erase.py && python3 lab/fish/3-finish.py
bash lab/fish/4-pack.sh && python3 lab/fish/5-shapes.py
```

Potřebuje Python s `numpy`, `scipy` a `pillow` a program `cwebp`. Pracovní složka `work/` se neukládá do gitu.
