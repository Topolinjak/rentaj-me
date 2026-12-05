# AGENTS.md – Rentaj.me

Spletna aplikacija za izposojo opreme na fakulteti (študent, asistent, profesor, tehnik,
administrator). Monorepo: React frontend + Express REST API + PostgreSQL (Prisma).
Koda, komentarji, dokumentacija in commiti so v **slovenščini**.

## Ukazi

Node 24. Ukaze poganjaj na gostitelju v mapi `backend/` oziroma `frontend/`; baza teče v Dockerju.

```bash
# Enkratna priprava
cp .env.example .env                 # samo če .env še ne obstaja
docker compose up -d db              # PostgreSQL (potreben za backend in njegove teste)
cd backend && npm install && npm run db:generate
cd frontend && npm install

# Zagon celotnega sistema (db + backend :3000 + frontend :5173)
docker compose up -d
docker compose exec backend npm run db:seed   # testni podatki

# Zagon na gostitelju
cd backend && npm run dev
cd frontend && npm run dev
```

| Namen | Backend (`backend/`) | Frontend (`frontend/`) |
|---|---|---|
| Lint | `npm run lint` | `npm run lint` |
| Preverjanje oblike | `npm run format:check` | `npm run format:check` |
| Popravi obliko | `npm run format` | `npm run format` |
| Testi | `npm test` | `npm test` |
| En test | `npx vitest run tests/oprema.test.js` | `npx vitest run tests/katalog.test.jsx` |
| Build | – | `npm run build` |

Backend testi tečejo na ločeni bazi `rentaj_test` (ustvarijo jo sami, uveljavijo migracije
in jo pred vsakim testom izpraznijo). Če padejo z napako povezave, zaženi `docker compose up -d db`.
Frontend testi baze ne potrebujejo.

## Preden oddaš spremembo

Sprememba je končana šele, ko so v **obeh** mapah, ki jih je sprememba zadela, zeleni:
`npm run lint`, `npm run format:check` in `npm test`. To so iste preverbe kot v CI
(`.github/workflows/ci-cd.yml`), ki ščiti vejo `main`. Če preverba pade, popravi kodo –
testov ali pravil linterja ne prilagajaj zato, da bi prešli. Uporabniku poročaj dejanski izid.
Obliko popravljaj le v datotekah, ki si jih spremenil (`npx prettier --write <datoteke>`):
`npm run format` na Windows prepiše konce vrstic v vseh datotekah, tudi zaščitenih.

## Struktura

```
backend/
  src/app.js, server.js     # Express aplikacija in zagon
  src/routes/               # REST končne točke po virih (oprema, rezervacije, …), registrirane v routes/index.js
  src/services/             # poslovna logika (pravila izposoje, statusi, termini, zamude)
  src/middleware/           # avtentikacija (JWT piškotek), validiraj (zod), napake, cors
  src/utils/                # ApiError, sheme (skupne zod sheme), datumi, prismaNapake
  prisma/schema.prisma      # podatkovni model; prisma/migrations/ – migracije; seed.js – začetni podatki
  tests/                    # Vitest + supertest; pomocniki.js – prijava, ustvarjanje podatkov
frontend/
  src/poti.jsx              # vse poti (React Router) in zaščita po vlogah
  src/pages/                # strani (ena datoteka na stran)
  src/components/           # skupne komponente (Gumb, Polje, Tabela, PogovornoOkno, …)
  src/api/                  # klici REST API; vsi gredo prek api/klic.js
  src/auth/, izbira/, obvestila/   # React konteksti (Provider + kontekst.js + useX.js)
  src/hooks/, utils/        # useObrazec, usePodatki; datumi, oznake, termin
  tests/                    # Vitest + Testing Library; pomocniki.jsx – izris z vlogo in poti
docs/                       # dokumentacija (glej spodaj)
```

## Dokumentacija – kdaj jo preberi

- `docs/05-uporabniske-zgodbe.md` – pred vsako novo funkcionalnostjo; zgodbe so označene `US-xx`.
- `docs/03-podatkovni-model.md` – preden spreminjaš `schema.prisma` ali poizvedbe; vsebuje ključna pravila izposoje.
- `docs/adr/` – preden spreminjaš arhitekturo, avtentikacijo, delo z datumi ali transakcije.
  Pomembni: ADR-0002 (logika na backendu), ADR-0006 (transakcija pri oddaji), ADR-0007
  (status ZAMUJENA se izračuna), ADR-0008 (JWT v httpOnly piškotku), ADR-0010 (pravila v bazi),
  ADR-0013 (termini so celi dnevi). Nova odločitev → nov ADR po `docs/adr/adr-template.md`.
- `docs/06-wireframes.md`, `docs/07-oblikovanje.md`, `docs/oblikovanje.md` – pred delom na UI
  (tokeni, komponente, dostopnost).
- `docs/04-arhitektura-in-tehnoloski-sklad.md` – pregled sklada in toka zahtev.
- `docs/specs/NNN-<ime>/` – specifikacija, načrt in naloge funkcionalnosti v razvoju.

## MCP strežniki (`.mcp.json`)

- `github` – pull requesti, stanje cevovoda CI, issues v `leskovar02/FORK-rentaj-me`. Uporabi ga
  za pregled PR in razlogov za padle preverbe. Žeton je v okoljski spremenljivki
  `GITHUB_PERSONAL_ACCESS_TOKEN`, ne v datoteki.
- `playwright` – brskalnik za preverjanje frontenda na `http://localhost:5173` (prijava s testnim
  računom iz README). Uporabi ga po spremembi strani, ko teče `docker compose up -d`.

## Konvencije

**Splošno**
- Imena spremenljivk, funkcij, datotek in sporočil so slovenska (`steviloAktivnihKosov`,
  `praviloZaVlogo`); uveljavljeni angleški izrazi ostanejo (`router`, `provider`, `use…`).
- ES moduli (`import`/`export`), brez TypeScripta. Prettier: enojni narekovaji, širina 100,
  vejica na koncu (`.prettierrc.json`).
- Na vrhu datoteke kratek komentar, kaj datoteka dela, s sklicem na `US-xx` / `ADR-xxxx`.
  Komentarji razlagajo *zakaj*, ne *kaj*.

**Backend**
- Ruta: validacija z `validiraj(shema)` / `validiraj(idShema, 'params')` (zod), dostop z
  `zahtevajPrijavo` in `zahtevajVlogo('ADMIN' | 'TEHNIK' | …)`. Poslovna pravila sodijo v
  `src/services/`, ne v ruto.
- Napake: `throw new ApiError(status, 'Sporočilo uporabniku.')`; odgovor je `{ sporocilo }`.
  Prisma napake prevedi s `jeKrsitevUnikatnosti` / `jeNeobstojecZapis` (`utils/prismaNapake.js`).
- Dostop do baze prek `prisma` iz `src/db.js`; večkoračne spremembe v `prisma.$transaction`.
- Datumi: termini so celi dnevi – uporabljaj `utils/datumi.js`, ne lastnega računanja.

**Frontend**
- Komponente in strani: `PascalCase.jsx`; hooki `useX.js`; ostalo `camelCase.js`.
- Stil s Tailwind razredi in tokeni iz `src/index.css`; najprej uporabi obstoječe komponente
  iz `src/components/`.
- Podatke nalagaj z `usePodatki`, obrazce z `useObrazec`, klice API samo prek `src/api/`.

**Testi**
- Vsaka nova končna točka ali stran dobi test. Backend: `tests/<vir>.test.js` s supertest
  in pomočniki iz `tests/pomocniki.js`; preveri tudi napačne vloge (401/403) in validacijo (400).
  Frontend: `tests/<stran>.test.jsx`, API klic mockan, iskanje po vlogi/besedilu (Testing Library).
- Imena testov so slovenski stavki, ki opišejo vedenje.

**Git**
- Veja `vrsta/kratek-opis` (npr. `feat/obvestila`, `docs/adr-14`, `ci/komentarji`); v `main`
  samo prek pull requesta.
- Commit: slovenski stavek v velelniku s piko (»Dodaj filter po kategoriji v katalog.«).

## Ne spreminjaj brez izrecne potrditve uporabnika

Pred spremembo naslednjih datotek se ustavi, opiši predlagano spremembo in počakaj na potrditev:

- `backend/prisma/migrations/` – obstoječih migracij nikoli ne urejaj; nova migracija
  (`npm run db:migrate`) in sprememba `schema.prisma` le po potrditvi.
- `.github/workflows/` – CI/CD cevovod in zaščita veje `main`.
- `.env`, `.env.example`, `docker-compose.yml`, `Dockerfile*` – konfiguracija okolja.
  Datoteke `.env` ne beri in vanjo ne zapisuj skrivnosti.
- `package.json` odvisnosti in `package-lock.json` (nameščanje novih paketov).
- Konfiguracije orodij: `eslint.config.js`, `.prettierrc.json`, `vitest.config.js`,
  `vite.config.js`, `prisma.config.js`, `.claude/settings.json`, `.mcp.json`.
- Sprejeti ADR-ji v `docs/adr/` – odločitev spremeni z novim ADR-jem, ki starega nadomesti.
- Nobenih _secretov_ ali _environmental variables_ znotraj GitHuba.

Brez potrditve tudi ne pushaj na `main`, ne prepisuj zgodovine (`git push --force`,
`git reset --hard`) in ne briši baze (`docker compose down -v`).
