---
name: nova-api-tocka
description: Dodajanje ali sprememba REST končne točke v backendu (ruta, zod validacija, dostop po vlogah, servis, supertest testi). Uporabi, ko naloga zahteva nov endpoint, novo operacijo nad obstoječim virom ali spremembo odgovora API.
---

# Nova API končna točka

Vzor za celoten postopek: `backend/src/routes/kategorije.js` in `backend/tests/kategorije.test.js`.

## 1. Zahteve

Iz uporabniške zgodbe (`docs/05-uporabniske-zgodbe.md`, oznaka `US-xx`) ali specifikacije
(`docs/specs/NNN-*/spec.md`) zapiši: metodo in pot, katere vloge imajo dostop, telo zahteve,
odgovor in vse napake (status + sporočilo). Če točka bere ali piše nove stolpce, preveri
`backend/prisma/schema.prisma`. Sprememba sheme zahteva migracijo, zato se pred tem ustavi in
vprašaj uporabnika.

Končano, ko imaš za vsak izid (uspeh, 400, 401, 403, 404, 409) znan status in sporočilo.

## 2. Test najprej

V `backend/tests/<vir>.test.js` (nova datoteka ali obstoječa za ta vir) napiši teste v
`describe('/api/<vir>', …)`. Imena so slovenski stavki z metodo na začetku:
`it('POST: tehnik ustvari …, vrne 201', …)`.

Pomočniki iz `tests/pomocniki.js`:
- `api()` – supertest odjemalec aplikacije,
- `ustvariUporabnika({ vloga })` – vrne uporabnika s `piskotek`, ki ga pošlješ z `.set('Cookie', piskotek)`,
- `ustvariKos`, `ustvariRezervacijo`, `ustvariPravila` – testni podatki.

Za vsako točko pokrij: uspešen primer (status in telo), neprijavljen → 401, napačna vloga → 403,
neveljavno telo → 400 s sporočilom, neobstoječ id → 404, kršitev unikatnosti → 409 (kjer velja).
Baza se pred vsakim testom izprazni, zato vsak test sam ustvari svoje podatke.

Poženi `npx vitest run tests/<vir>.test.js` – testi morajo pasti iz pravega razloga (404 poti
ali napačen odgovor), ne zaradi napake v testu.

## 3. Ruta

V `backend/src/routes/<vir>.js`:

```js
// <Kratek opis vira> (US-xx). <Kdo vidi, kdo spreminja.>
import { Router } from 'express';
import { z } from 'zod';
import { zahtevajPrijavo, zahtevajVlogo } from '../middleware/avtentikacija.js';
import { validiraj } from '../middleware/validiraj.js';
import { ApiError } from '../utils/ApiError.js';

export const <vir>Router = Router();
<vir>Router.use(zahtevajPrijavo);

<vir>Router.post('/', zahtevajVlogo('TEHNIK'), validiraj(shema), async (req, res) => {
  res.status(201).json(await ustvari<Vir>(req.body, req.uporabnik));
});
```

- Validacija: zod shema in `validiraj(shema)` za telo, `validiraj(idShema, 'params')` za `:id`.
  Najprej uporabi skupne sheme iz `src/utils/sheme.js` (`besedilo`, `neobveznoBesedilo`,
  `idShema`, `datumShema`, `obdobjeShema`, `emailShema`). Sporočila validacije so slovenska
  in naslovljena na uporabnika (»Vnesite naziv kategorije.«).
- Prijavljeni uporabnik je v `req.uporabnik` (`{ id, vloga }`).
- Napake: `throw new ApiError(status, 'Sporočilo.')`; middleware `napake.js` vrne `{ sporocilo }`.
  Prisma napake prevedi z `jeNeobstojecZapis` → 404 in `jeKrsitevUnikatnosti` → 409
  (`src/utils/prismaNapake.js`).
- Nov vir priklopi v `src/routes/index.js` z `router.use('/<vir>', <vir>Router)`.

## 4. Poslovna logika

Vse, kar ni validacija oblike ali preverjanje vloge, gre v `backend/src/services/<podrocje>.js`
(ADR-0002): pravila izposoje (`services/pravila.js`, pravila se vedno berejo iz baze, ADR-0010),
prehodi statusov (`services/statusi.js`), zasedenost terminov (`services/termini.js`).
Funkcije servisa sprejmejo `db` (`prisma` ali transakcijski odjemalec) kot prvi argument, da
jih lahko pokličeš znotraj `prisma.$transaction` (ADR-0006). Datume računaj z `utils/datumi.js`
(termini so celi dnevi, ADR-0013).

## 5. Frontend klic (če ga točka potrebuje)

Dodaj funkcijo v `frontend/src/api/<vir>.js` po vzoru `api/kategorije.js`:
`export const ustvari<Vir> = (podatki) => klic('/api/<vir>', { metoda: 'POST', telo: podatki });`
GET funkcije sprejmejo `{ signal }` za preklic.

## 6. Preverjanje

Končano, ko je izpolnjeno vse:
- v `backend/` so zeleni `npm run lint`, `npm run format:check` in `npm test` (celoten nabor, ne le nova datoteka);
- vsak izid iz koraka 1 ima svoj test;
- če si spremenil `frontend/`, so tam zeleni isti trije ukazi.
