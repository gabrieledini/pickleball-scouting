import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEventFromAttrs } from '../src/pb-shot-picker.js';

const el = (attrs) => ({ getAttribute: (n) => (n in attrs ? attrs[n] : null) });

test('evento completo', () => {
  const ev = buildEventFromAttrs(el({
    winner: 'Gianluca', loser: 'Marco', match: 'Semifinale', tournament: 'Open', team: 'b',
    'team-a': 'G / P', 'team-b': 'M / L', 'score-a': '7', 'score-b': '5',
  }), 'drive');
  assert.deepEqual(ev, {
    tournament: 'Open', match: 'Semifinale', winner: 'Gianluca', loser: 'Marco', team: 'B',
    teamA: 'G / P', teamB: 'M / L', score: [7, 5], shot: 'drive',
  });
});

test('minimo: team default A, niente score se incompleto/non numerico', () => {
  assert.deepEqual(buildEventFromAttrs(el({ winner: 'Ana', 'score-a': '3' }), 'nd'), { winner: 'Ana', team: 'A', shot: 'nd' });
  assert.equal(buildEventFromAttrs(el({ winner: 'Ana', 'score-a': 'x', 'score-b': '2' }), 'lob').score, undefined);
  assert.deepEqual(buildEventFromAttrs(el({ winner: 'Ana', 'score-a': '0', 'score-b': '0' }), 'lob').score, [0, 0]);
});

import { sendPoint } from '../src/pb-shot-picker.js';

test('sendPoint: successo con header e body', async () => {
  let seen;
  const fetchImpl = async (url, opt) => { seen = { url, opt }; return { ok: true, status: 201, text: async () => '{"eventId":"x"}' }; };
  const r = await sendPoint({ endpoint: 'http://e/api/point', token: 'T', event: { winner: 'A', shot: 'nd' }, fetchImpl });
  assert.deepEqual(r, { ok: true, status: 201, data: { eventId: 'x' } });
  assert.equal(seen.opt.headers.Authorization, 'Bearer T');
  assert.equal(seen.opt.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(seen.opt.body).shot, 'nd');
});

test('sendPoint: senza token niente Authorization; errore HTTP con messaggio', async () => {
  let h;
  const fetchImpl = async (u, o) => { h = o.headers; return { ok: false, status: 400, text: async () => '{"error":"shot non valido"}' }; };
  const r = await sendPoint({ endpoint: 'x', event: {}, fetchImpl });
  assert.equal(h.Authorization, undefined);
  assert.deepEqual(r, { ok: false, status: 400, message: 'shot non valido' });
});

test('sendPoint: errore di rete e timeout', async () => {
  const net = await sendPoint({ endpoint: 'x', event: {}, fetchImpl: async () => { throw new TypeError('fail'); } });
  assert.equal(net.status, 0);
  assert.notEqual(net.message, 'Timeout');
  const hang = (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('abort'))));
  const t = await sendPoint({ endpoint: 'x', event: {}, fetchImpl: hang, timeoutMs: 20 });
  assert.deepEqual(t, { ok: false, status: 0, message: 'Timeout' });
});
