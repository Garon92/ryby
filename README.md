# Ryby – dědův rybářský deník

Dědovi spadl do vody rybářský deník a všechny obrázky se rozpily. Každá ryba, kterou chytíš, se do něj vrátí
i s barvami. Čtyři české vody, **59 druhů ryb**, jeden prut a kocour Mourek.

**Hraj:** https://garon.cz/ryby/ (jde nainstalovat jako aplikace a pak běží i bez internetu)

## Co ve hře je

- **Čtyři vody** s vlastní krajinou, hudbou a rybami podle skutečného výskytu: rybník, řeka s mlýnem, horský potok
  a přehrada se zatopenou vesnicí. Další se otevírají podle toho, kolik druhů už v deníku je.
- **Opravdové chytání:** nahodit do hloubky, počkat, nenechat se napálit okusováním, zaseknout a zdolat rybu
  podle ručičky napětí. Každý druh má jiné zuby, jinou sílu a jinou chuť.
- **Pět návnad a tři způsoby lovu:** splávek (žížala, kukuřice), hladina (rohlík, muška) a přívlač (třpytka).
  Pozor na kachny, rohlík mají taky rády.
- **Den, noc, počasí a roční doby.** Úhoři a mníci berou v noci, v zimě mrzne u břehů, v dešti to víc bere.
  Roční doba se řídí kalendářem, v nastavení se dá změnit.
- **Deník** s listem pro každou rybu: obrázek, délka na pravítku a vedle Mourka, zajímavosti, dědova poznámka
  a předčítání nahlas. Chráněné ryby jsou označené a stejně jako všechny ostatní se pouštějí zpátky.
- **Rybářské závody** na každé vodě ve třech stupních a **souboj dvou** na jedné obrazovce.
- **Akvárium**, kde plavou všechny ulovené ryby, **kůlna** s pruty, návnadami, splávky a čepicemi, úkoly od dědy,
  poklady ze dna a pár tajemství, na která si každý musí přijít sám.

## Ovládání

| | Myš a klávesnice | Dotyk |
|---|---|---|
| Nahodit | klik do vody, nebo šipky a mezerník | ťuknutí do vody, čím níž, tím hlouběji |
| Zaseknout | klik, mezerník | ťuknutí |
| Navíjet | držet tlačítko, mezerník | držet prst |
| Návnada, krmení | `1` až `5`, `K` | tlačítka vpravo dole |
| Pauza, zvuk | `P` nebo `Esc`, `M` | tlačítko vlevo nahoře |

Hrát se dá i s ovladačem. Ve dvou má každý svou polovinu vody: na klávesnici levý hráč `W A S D` a mezerník,
pravý šipky a `Enter`.

## Vývoj

```bash
npm install
npm run dev        # http://localhost:5175/ryby/
npm test           # logika hry, data, závody, zvuk a hudba
npm run typecheck
npm run build      # dist/ včetně service workeru
```

Vite a TypeScript bez frameworku, scéna v three.js (WebGL 2), vzhled a společné věci ze sdíleného kitu v `src/kit/`.
Ten se tady needituje: mění se v `g92-kit` v repu `garon` a kopíruje skriptem `g92-kit/kit/sync.sh`.

```
src/
  app.ts, outing.ts   obrazovky a jedna výprava k vodě
  data/               druhy ryb, poznámky, vody, výbava, úkoly, poklady
  game/               pravidla: záběry, zdolávání, deník, závody (bez obrazovky, otestované)
  scene/              voda, krajina, zvířata, rybář a Mourek
  ui/                 papírové obrazovky a ukazatele
  audio/              nástroje, zvuky a skladby; všechno se počítá v prohlížeči, žádné nahrávky
lab/                  dílna: malované obrázky (art), výřezy ryb (fish), ikona, nápis a náhledy scén
public/art, fish      hotové obrázky z dílny
```

- Obrázky krajiny a postav maluje `lab/art` štětcem v plátně: `node lab/pack.mjs` (potřebuje běžící `npm run dev`).
  Stejně vzniká nápis (`lab/logo.mjs`) a ikona (`lab/appicon.mjs`). Jak vznikly výřezy ryb, je v `lab/fish/`.
- Vyváženost hlídá trpělivý robot: `SLOW=1 npx vitest run tests/balance.slow.test.ts`.
- Postup hráče je v `localStorage` pod klíči `g92:ryby:*`.
- V konzoli je hra pod `window.ryby`.

Nasazení: GitHub Actions při pushi do `main` spustí kontrolu typů, testy a build a výsledek zveřejní na GitHub Pages.

---

Kresby ryb pocházejí z databáze českých ryb a slouží jen ke vzdělávání a zábavě. Údaje o rybách vycházejí z českých
rybářských atlasů a jsou zjednodušené pro děti.
