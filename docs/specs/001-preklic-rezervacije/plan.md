# Načrt 001: Preklic oddane rezervacije

Specifikacija: [spec.md](spec.md). Postopek sledi skilloma `nova-api-tocka` (backend) in
`nova-stran` (sprememba strani *Moje izposoje*).

## Pregled

| Plast | Datoteka | Sprememba |
|---|---|---|
| Servis | `backend/src/services/rezervacije.js` | nova funkcija `prekliciRezervacijo(id, uporabnik)` |
| Ruta | `backend/src/routes/rezervacije.js` | `PATCH /:id/preklic` |
| Testi backend | `backend/tests/preklic.test.js` (nova) | kriteriji A1–A8 |
| API frontend | `frontend/src/api/rezervacije.js` | `prekliciRezervacijo(id)` |
| Stran | `frontend/src/pages/MojeIzposoje.jsx` | gumb *Prekliči*, `PotrditvenoOkno`, posodobitev seznama |
| Testi frontend | `frontend/tests/mojeIzposoje.test.jsx` | kriteriji V1–V5 |
| Dokumentacija | `docs/04-…md`, `docs/07-pregled-projekta.md` | P-13 / F9 označena kot izvedena |

Brez sprememb sheme, migracij, odvisnosti in konfiguracije.

## Backend

### Servis `prekliciRezervacijo(id, uporabnik)`

```js
// Preklic lastne oddane rezervacije (US-13). PREKLICANA ni med statusi, ki zasedajo termin
// (termini.js), zato so kosi takoj spet prosti.
export async function prekliciRezervacijo(id, uporabnik) {
  const obstojeca = await prisma.rezervacija.findUnique({
    where: { id },
    select: { uporabnikId: true },
  });
  if (!obstojeca) throw new ApiError(404, 'Rezervacija ne obstaja.');
  if (obstojeca.uporabnikId !== uporabnik.id) {
    throw new ApiError(403, 'Preklicati lahko le svojo rezervacijo.');
  }
  const rezervacija = await spremeniStatus(id, 'PREKLICANA', {}, { include: vkljuciKose });
  return predstaviRezervacijo(rezervacija);
}
```

Odločitve:

- **Lastništvo pred statusom.** `spremeniStatus` najprej preveri prehod (409), zato lastništvo
  preverimo pred klicem. Tako tuja rezervacija vedno vrne `403` in odgovor ne razkrije njenega
  statusa (A4).
- **Pravilo prehoda ostane na enem mestu.** Prehod `ODDANA → PREKLICANA` je že v `PREHODI`
  (`services/statusi.js`); vse ostale statuse zavrne `spremeniStatus` s `409` (A5). Zaklep
  `FOR UPDATE` v `spremeniStatus` hkrati reši tekmo s tehnikom, ki rezervacijo odobri v istem
  trenutku: drugi od obeh dobi `409`.
- **Lastništvo se ne spreminja**, zato branje `uporabnikId` zunaj transakcije ni tekma.
- Termin se sprosti brez dodatne kode: `ZASEDAJOCI_STATUSI` (`services/termini.js`) ne
  vsebujejo `PREKLICANA` (A8).

### Ruta

```js
// PATCH /api/rezervacije/:id/preklic – lastnik prekliče svojo oddano rezervacijo (US-13).
rezervacijeRouter.patch(
  '/:id/preklic',
  zahtevajVlogo(...IZPOSOJEVALCI),
  validiraj(idShema, 'params'),
  async (req, res) => {
    res.json(await prekliciRezervacijo(req.params.id, req.uporabnik));
  },
);
```

`zahtevajVlogo(...IZPOSOJEVALCI)` vrne `403` tehniku in administratorju (A3), `idShema` vrne
`400` za neveljaven id (A7).

### Testi `backend/tests/preklic.test.js`

`describe('PATCH /api/rezervacije/:id/preklic', …)` s pomočniki `api`, `ustvariUporabnika`,
`ustvariKos`, `ustvariRezervacijo`:

- lastnik prekliče ODDANO → 200, `status: 'PREKLICANA'`, v bazi PREKLICANA (A1);
- neprijavljen → 401 (A2); tehnik in admin → 403 (A3);
- tuja ODDANA in tuja ODOBRENA → 403 s sporočilom, status nespremenjen (A4);
- `it.each` čez ODOBRENA, IZDANA, VRNJENA, ZAVRNJENA, PREKLICANA → 409, status nespremenjen (A5);
- neobstoječ id → 404 (A6); `abc` → 400 (A7);
- po preklicu `GET /api/oprema/:id/zasedenost` ne vrne termina (A8).

## Frontend

### API

```js
// Preklic lastne oddane rezervacije (US-13).
export const prekliciRezervacijo = (id) =>
  klic(`/api/rezervacije/${id}/preklic`, { metoda: 'PATCH' });
```

### Stran *Moje izposoje*

- `KarticaRezervacije` dobi prop `onPreklic`; pri statusu `ODDANA` prikaže
  `<Gumb razlicica="sekundarni" velikost="majhna">Prekliči</Gumb>` z
  `aria-label="Prekliči rezervacijo <obdobje>"`, da je gumb pri več karticah enoličen (V1).
- `MojeIzposoje` hrani `zaPreklic` (rezervacija ali `null`), `posiljanje` in `napakaPreklica`.
- `PotrditvenoOkno` (obstoječa komponenta v `components/PogovornoOkno.jsx`) z
  `naslov="Ali res želite preklicati rezervacijo?"`, `potrdi="Prekliči rezervacijo"`, `nevarno`,
  besedilo z obdobjem in »Preklica ni mogoče razveljaviti.« (V2).
- Ob potrditvi `prekliciRezervacijo(id)`; ob uspehu `setPodatki` zamenja rezervacijo z
  odgovorom (`{ ...staro, ...odgovor, zamujena: false }`), zato se kartica premakne med
  *Pretekle* brez ponovnega nalaganja (V3); `obvesti('Rezervacija je preklicana')`.
- Ob napaki okno ostane odprto in prikaže `napaka.message` prek propa `napaka` (V4).
- V5 velja samodejno, ker je gumb vezan na status `ODDANA`.

### Testi `frontend/tests/mojeIzposoje.test.jsx`

Lažni backend z `GET /api/rezervacije/moje` in `PATCH /api/rezervacije/:id/preklic`:

- gumb *Prekliči* le pri ODDANA, ne pri ODOBRENA, IZDANA in preteklih (V1, V5);
- *Nazaj* zapre okno, PATCH se ne pokliče (V2);
- potrditev → okno zaprto, kartica v *Pretekle* z značko *Preklicana*, obvestilo (V3);
- odgovor `409` → okno ostane odprto s sporočilom (V4).

## Tveganja

- **Oblika odgovora:** `predstaviRezervacijo` ne vrne `zamujena`/`dniZamude` – frontend ju
  ohrani iz obstoječe kartice in nastavi `zamujena: false`.
- **Vrstni red rut:** `/:id/preklic` ne trči z `/moje` in `/stevci` (te so GET, preklic je PATCH).
