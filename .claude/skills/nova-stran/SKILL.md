---
name: nova-stran
description: Dodajanje ali sprememba strani v React frontendu (stran, pot z zaščito po vlogi, meni, nalaganje podatkov, obrazec, Testing Library testi). Uporabi, ko naloga zahteva nov zaslon, nov pogled za vlogo ali večjo spremembo obstoječe strani.
---

# Nova stran v frontendu

Vzor za celoten postopek: `frontend/src/pages/AdminKategorije.jsx` in
`frontend/tests/adminKategorije.test.jsx`.

## 1. Zahteve in oblika

Iz uporabniške zgodbe (`docs/05-uporabniske-zgodbe.md`) ali specifikacije
(`docs/specs/NNN-*/spec.md`) zapiši: pot (URL), vloge, ki stran vidijo, podatke, ki jih stran
naloži (katera končna točka), dejanja uporabnika in sporočila ob uspehu ali napaki.
Postavitev vzemi iz `docs/06-wireframes.md`, tokene in pravila dostopnosti iz
`docs/oblikovanje.md`.

Če potrebna končna točka še ne obstaja, jo najprej dodaj s skillom `nova-api-tocka`.

Končano, ko so znani pot, vloge, končne točke in vsa stanja strani (nalaganje, napaka, prazno,
podatki).

## 2. Test najprej

V `frontend/tests/<imeStrani>.test.jsx` napiši teste v `describe('stran <Ime> (US-xx)', …)`.

- Izris: `izrisi('/pot', { vloga: 'TEHNIK', api: strezi() })` iz `tests/pomocniki.jsx`.
  `api` je lažni backend: objekt s ključi `'METODA /api/pot/:param'`, vrednost je funkcija
  `({ parametri, telo }) => [status, telo]`. Pravi backend se v frontend testih ne kliče.
- Elemente iskaj po vlogi in dostopnem imenu (`getByRole('button', { name: 'Shrani' })`,
  `getByLabelText(/Naziv/)`), dejanja izvajaj z `userEvent.setup()`.
- Pokrij: prikaz podatkov, prazno stanje, napako nalaganja (`[500, { sporocilo }]`), vsako
  dejanje uporabnika in napako validacije iz backenda (`[400, { sporocilo }]`), preusmeritev
  vloge, ki strani ne sme videti.

Poženi `npx vitest run tests/<imeStrani>.test.jsx` – testi morajo pasti, ker stran še ne obstaja.

## 3. Klic API

Klici so v `frontend/src/api/<vir>.js` in vsi gredo prek `klic` iz `api/klic.js`:

```js
export const seznam<Vira> = ({ signal } = {}) => klic('/api/<vir>', { signal });
export const ustvari<Vir> = (podatki) => klic('/api/<vir>', { metoda: 'POST', telo: podatki });
```

## 4. Stran

`frontend/src/pages/<ImeStrani>.jsx` (PascalCase, privzeti izvoz), komentar na vrhu z `US-xx`
in vlogo. Zgradi jo iz obstoječih komponent v `src/components/`:

- okvir: `Vsebina` > `GlavaStrani naslov="…" opis="…"` (gumbi dejanj kot otroci);
- podatki: `const { podatki, nalaganje, napaka, osvezi, setPodatki } = usePodatki(seznam<Vira>)`
  – funkcija za nalaganje mora biti stabilna (uvožena ali `useCallback`);
- stanja v tem vrstnem redu: `Skelet…` med nalaganjem → `NapakaNalaganja napaka onPonovi={osvezi}`
  → `PraznoStanje` → vsebina (`Tabela`, `KarticaOpreme`, …);
- obrazci: `useObrazec(zacetno, oddaj, { polje409 })` s `Polje` in `NapakaObrazca`, v
  `PogovornoOkno`, kadar je obrazec v oknu;
- gumbi: `Gumb` z `razlicica` / `velikost`; ikonskim gumbom dodaj `aria-label`;
- po uspešnem dejanju posodobi seznam s `setPodatki` (brez ponovnega nalaganja) in pokaži
  sporočilo z `obvesti` iz `useObvestila`.

Stil samo s Tailwind razredi in tokeni iz `src/index.css`. Besedila na strani so slovenska.

## 5. Pot in meni

- `frontend/src/poti.jsx`: uvozi stran in jo dodaj v skupino `ZascitenaPot` z ustreznimi
  vlogami (`IZPOSOJEVALCI`, `['TEHNIK']`, `['ADMIN']`, …). Če skupine za te vloge še ni, jo ustvari.
- `frontend/src/auth/vloge.js`: če mora biti stran v meniju, dodaj
  `{ pot: '/…', oznaka: '…' }` v `MENI` za vsako vlogo.

## 6. Preverjanje

Končano, ko je izpolnjeno vse:
- v `frontend/` so zeleni `npm run lint`, `npm run format:check` in `npm test` (celoten nabor);
- vsako stanje in dejanje iz koraka 1 ima svoj test;
- če si spremenil `backend/`, so tam zeleni isti trije ukazi;
- stran si preveril v brskalniku (`npm run dev` ali `docker compose up -d`, prijava s testnim
  računom iz README), če je to mogoče.
