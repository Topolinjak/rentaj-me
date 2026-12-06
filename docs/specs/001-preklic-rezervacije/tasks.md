# Naloge 001: Preklic oddane rezervacije

Načrt: [plan.md](plan.md). Vsaka naloga je končana, ko je izpolnjen njen pogoj *Končano*.
Testi se napišejo pred kodo in morajo najprej pasti iz pravega razloga.

## Backend (skill `nova-api-tocka`)

- [x] **T1 – Testi API.** `backend/tests/preklic.test.js` s primeri A1–A8 iz spec.md.
  *Končano:* `npx vitest run tests/preklic.test.js` pade, ker pot `/preklic` ne obstaja (404),
  ne zaradi napake v testu.
- [x] **T2 – Servis.** `prekliciRezervacijo(id, uporabnik)` v `backend/src/services/rezervacije.js`
  (404 → 403 → `spremeniStatus` na `PREKLICANA`).
- [x] **T3 – Ruta.** `PATCH /:id/preklic` v `backend/src/routes/rezervacije.js` z
  `zahtevajVlogo(...IZPOSOJEVALCI)` in `validiraj(idShema, 'params')`.
  *Končano (T2 + T3):* vsi testi v `tests/preklic.test.js` zeleni.

## Frontend (skill `nova-stran`)

- [x] **T4 – Testi strani.** V `frontend/tests/mojeIzposoje.test.jsx` primeri V1–V5.
  *Končano:* novi testi padejo, ker gumba *Prekliči* ni; obstoječi testi ostanejo zeleni.
- [x] **T5 – Klic API.** `prekliciRezervacijo(id)` v `frontend/src/api/rezervacije.js`.
- [x] **T6 – Stran.** Gumb *Prekliči* v `KarticaRezervacije`, `PotrditvenoOkno`, posodobitev
  seznama s `setPodatki` in obvestilo v `frontend/src/pages/MojeIzposoje.jsx`.
  *Končano (T5 + T6):* vsi testi v `tests/mojeIzposoje.test.jsx` zeleni.

## Zaključek

- [x] **T7 – Dokumentacija.** P-13 v `docs/04-arhitektura-in-tehnoloski-sklad.md` in F9 v
  `docs/07-pregled-projekta.md` označena kot izvedena; komentar na vrhu `MojeIzposoje.jsx`
  posodobljen; stanje v spec.md »izvedeno«.
- [x] **T8 – Preverjanje.** V `backend/` in `frontend/` zeleni `npm run lint`,
  `npm run format:check` in `npm test` (celoten nabor).
- [ ] **T9 – Ročni preizkus.** Prek Playwright MCP: prijava kot študent, oddaja rezervacije,
  preklic na *Moje izposoje*, rezervacija v zavihku *Pretekle*.
  *Izpuščeno* po odločitvi uporabnika: Playwright MCP potrebuje Google Chrome, ki na razvojnem
  računalniku ni nameščen. Vedenje strani pokrivajo testi V1–V5.
