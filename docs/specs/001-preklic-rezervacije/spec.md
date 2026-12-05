# Specifikacija 001: Preklic oddane rezervacije

- **Uporabniška zgodba:** US-13 (`docs/05-uporabniske-zgodbe.md`)
- **Funkcionalnost:** F9 – Preklic rezervacije s strani uporabnika (`docs/02-funkcionalnosti-in-obseg.md`)
- **Stanje:** izvedeno

## Problem

Izposojevalec, ki opreme ne potrebuje več, oddane rezervacije ne more preklicati. Termin
ostane zaseden, dokler tehnik rezervacije ne zavrne, kar po nepotrebnem blokira opremo za
druge in obremeni tehnika. Prehod `ODDANA → PREKLICANA` je predviden v modelu stanj
(`docs/03-podatkovni-model.md`), končna točka `PATCH /api/rezervacije/:id/preklic` pa v
`docs/04-arhitektura-in-tehnoloski-sklad.md`, vendar nobeno od obojega ni izvedeno.

## Uporabniki

Izposojevalci: študent, asistent in profesor (vloge `STUDENT`, `ASISTENT`, `PROFESOR`).
Rezervacijo lahko prekliče samo njen lastnik.

## Zahteve

1. Izposojevalec lahko prekliče svojo rezervacijo s statusom `ODDANA`.
2. Preklic zahteva potrditev v pogovornem oknu.
3. Po preklicu je status rezervacije `PREKLICANA`; ta status je končen.
4. Preklicana rezervacija ne zaseda termina, zato so njeni kosi v koledarju zasedenosti in
   pri novih oddajah spet prosti.
5. Preklic tuje rezervacije, rezervacije v drugem statusu ali neobstoječe rezervacije je
   zavrnjen z ustrezno napako.

## Sprejemni kriteriji

### API: `PATCH /api/rezervacije/:id/preklic`

| # | Primer | Pričakovan odgovor |
|---|---|---|
| A1 | Lastnik prekliče svojo rezervacijo `ODDANA` | `200`, telo je rezervacija s statusom `PREKLICANA` |
| A2 | Neprijavljen uporabnik | `401` |
| A3 | Vloga `TEHNIK` ali `ADMIN` | `403` |
| A4 | Izposojevalec prekliče tujo rezervacijo | `403` s sporočilom »Preklicati lahko le svojo rezervacijo.« – tudi če tuja rezervacija ni v statusu `ODDANA` |
| A5 | Lastnik prekliče rezervacijo s statusom `ODOBRENA`, `IZDANA`, `VRNJENA`, `ZAVRNJENA` ali `PREKLICANA` | `409`, status rezervacije se ne spremeni |
| A6 | Rezervacija ne obstaja | `404` s sporočilom »Rezervacija ne obstaja.« |
| A7 | Neveljaven `:id` (npr. `abc`) | `400` |
| A8 | Po preklicu `GET /api/oprema/:id/zasedenost` za kos iz rezervacije | termin preklicane rezervacije ni več v odgovoru |

### Vmesnik: stran *Moje izposoje*

| # | Kriterij |
|---|---|
| V1 | Gumb *Prekliči* je prikazan le na karticah rezervacij s statusom `ODDANA`. |
| V2 | Klik na *Prekliči* odpre pogovorno okno z naslovom »Ali res želite preklicati rezervacijo?« in gumboma *Nazaj* ter *Prekliči rezervacijo* (rdeč, nevarno dejanje). Gumb *Nazaj* okno zapre brez klica API. |
| V3 | Po potrditvi in uspešnem odgovoru se okno zapre, rezervacija se premakne iz zavihka *Trenutne* v *Pretekle* z značko *Preklicana*, prikaže se obvestilo »Rezervacija je preklicana«. Stran se ne naloži znova. |
| V4 | Ob napaki API (npr. `409`, ker je tehnik rezervacijo medtem odobril) okno ostane odprto in prikaže sporočilo napake iz odgovora. |
| V5 | Na preklicani rezervaciji gumba *Prekliči* ni, zato je ni mogoče ponovno aktivirati. |

## Izven obsega

- Preklic odobrene ali izdane rezervacije (tak preklic ureja tehnik ročno).
- Razlog preklica in obveščanje tehnika o preklicu.
- Spremembe podatkovnega modela – status `PREKLICANA` že obstaja.
