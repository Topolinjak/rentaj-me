// Preklic oddane rezervacije (US-13, docs/specs/001-preklic-rezervacije/spec.md, A1–A8).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../src/db.js';
import { terminIzDatumov } from '../src/utils/datumi.js';
import { api, ustvariKos, ustvariRezervacijo, ustvariUporabnika } from './pomocniki.js';

// Fiksen »danes« (10. 11. 2026), da so termini v testih stabilni.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-10T09:00:00Z'));
});
afterEach(() => vi.useRealTimers());

let student;
let kos;
beforeEach(async () => {
  student = await ustvariUporabnika({ vloga: 'STUDENT' });
  kos = await ustvariKos();
});

const rezervacija = (status = 'ODDANA', uporabnikId = student.uporabnik.id) =>
  ustvariRezervacijo({
    uporabnikId,
    kosi: [kos],
    status,
    ...terminIzDatumov('2026-11-20', '2026-11-22'),
  });

const preklici = (id, piskotek = student.piskotek) => {
  const zahteva = api().patch(`/api/rezervacije/${id}/preklic`);
  return piskotek ? zahteva.set('Cookie', piskotek) : zahteva;
};

const statusVBazi = async (id) => (await prisma.rezervacija.findUnique({ where: { id } })).status;

describe('PATCH /api/rezervacije/:id/preklic', () => {
  it('PATCH: lastnik prekliče oddano rezervacijo, vrne 200 in status PREKLICANA', async () => {
    const r = await rezervacija();

    const odgovor = await preklici(r.id);

    expect(odgovor.status).toBe(200);
    expect(odgovor.body).toMatchObject({ id: r.id, status: 'PREKLICANA' });
    expect(odgovor.body.kosi.map((k) => k.id)).toEqual([kos.id]);
    expect(await statusVBazi(r.id)).toBe('PREKLICANA');
  });

  it('PATCH: preklic lahko odda tudi profesor za svojo rezervacijo', async () => {
    const profesor = await ustvariUporabnika({ vloga: 'PROFESOR' });
    const r = await rezervacija('ODDANA', profesor.uporabnik.id);

    expect((await preklici(r.id, profesor.piskotek)).status).toBe(200);
  });

  it('PATCH: neprijavljen dobi 401', async () => {
    const r = await rezervacija();
    expect((await preklici(r.id, null)).status).toBe(401);
  });

  it.each(['TEHNIK', 'ADMIN'])('PATCH: vloga %s dobi 403', async (vloga) => {
    const r = await rezervacija();
    const osebje = await ustvariUporabnika({ vloga });

    expect((await preklici(r.id, osebje.piskotek)).status).toBe(403);
    expect(await statusVBazi(r.id)).toBe('ODDANA');
  });

  it.each(['ODDANA', 'ODOBRENA'])(
    'PATCH: tuja rezervacija s statusom %s vrne 403, status se ne spremeni',
    async (status) => {
      const drug = await ustvariUporabnika({ vloga: 'STUDENT' });
      const r = await rezervacija(status, drug.uporabnik.id);

      const odgovor = await preklici(r.id);

      expect(odgovor.status).toBe(403);
      expect(odgovor.body.sporocilo).toBe('Preklicati lahko le svojo rezervacijo.');
      expect(await statusVBazi(r.id)).toBe(status);
    },
  );

  it.each(['ODOBRENA', 'IZDANA', 'VRNJENA', 'ZAVRNJENA', 'PREKLICANA'])(
    'PATCH: lastna rezervacija s statusom %s vrne 409, status se ne spremeni',
    async (status) => {
      const r = await rezervacija(status);

      const odgovor = await preklici(r.id);

      expect(odgovor.status).toBe(409);
      expect(odgovor.body.sporocilo).toMatch(/ni mogoče spremeniti v »Preklicana«/);
      expect(await statusVBazi(r.id)).toBe(status);
    },
  );

  it('PATCH: neobstoječa rezervacija vrne 404', async () => {
    const odgovor = await preklici(999999);

    expect(odgovor.status).toBe(404);
    expect(odgovor.body.sporocilo).toBe('Rezervacija ne obstaja.');
  });

  it('PATCH: neveljaven id vrne 400', async () => {
    expect((await preklici('abc')).status).toBe(400);
  });

  it('PATCH: po preklicu termin kosa v koledarju zasedenosti ni več zaseden', async () => {
    const r = await rezervacija();
    const zasedenost = () =>
      api()
        .get(`/api/oprema/${kos.id}/zasedenost?od=2026-11-01&do=2026-11-30`)
        .set('Cookie', student.piskotek);

    expect((await zasedenost()).body).toHaveLength(1);
    await preklici(r.id);

    const odgovor = await zasedenost();
    expect(odgovor.status).toBe(200);
    expect(odgovor.body).toEqual([]);
  });
});
