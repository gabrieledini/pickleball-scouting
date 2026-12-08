// Prototipo app scouting: tabellone + <pb-shot-picker>. Nessun framework.
import './pb-shot-picker.js';
import { shotById } from './shots.js';
import { TRACKER_URL, TRACKER_CUSTOM, ENDPOINT, SCOUT_TOKEN } from '../config.js';

const LS_KEY = 'pb-scouting:state';
const MAX_HISTORY = 30;
const $ = (id) => document.getElementById(id);

const DEFAULTS = () => ({
  tournament: 'Open Firenze 2026',
  match: 'Semifinale · Campo 2',
  players: { A: ['Gianluca', 'Paolo'], B: ['Marco', 'Luca'] },
  score: { A: 0, B: 0 },
  loser: { A: 0, B: 0 }, // indice dell'avversario che ha subito il punto (per squadra che segna)
  history: [],
});

function cleanEntry(h) {
  if (!h || typeof h !== 'object') return null;
  const ok = (h.team === 'A' || h.team === 'B') && typeof h.winner === 'string' && typeof h.shot === 'string'
    && Number.isFinite(h.ts) && Array.isArray(h.score) && h.score.length === 2 && h.score.every(Number.isInteger);
  return ok ? { ts: h.ts, team: h.team, winner: h.winner, shot: h.shot, score: [h.score[0], h.score[1]] } : null;
}

function load() {
  const s = DEFAULTS();
  try {
    const r = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (r && typeof r === 'object') {
      if (typeof r.tournament === 'string') s.tournament = r.tournament;
      if (typeof r.match === 'string') s.match = r.match;
      for (const t of ['A', 'B']) {
        if (Array.isArray(r.players?.[t])) s.players[t] = [0, 1].map((i) => String(r.players[t][i] ?? s.players[t][i]));
        if (Number.isInteger(r.score?.[t]) && r.score[t] >= 0) s.score[t] = r.score[t];
        if (r.loser?.[t] === 1) s.loser[t] = 1;
      }
      if (Array.isArray(r.history)) s.history = r.history.map(cleanEntry).filter(Boolean).slice(0, MAX_HISTORY);
    }
  } catch { /* stato corrotto: default */ }
  return s;
}

const state = load();
const save = () => { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* noop */ } };
const other = (t) => (t === 'A' ? 'B' : 'A');
const name = (t, i) => (state.players[t][i] || '').trim() || `${t}${i + 1}`;
const teamLabel = (t) => `${name(t, 0)} / ${name(t, 1)}`;

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, err = false) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.toggle('err', err);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4000);
}

/* ---------- render ---------- */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderPoints() {
  for (const t of ['A', 'B']) {
    const o = other(t);
    const col = $(`pts-${t}`);
    const buttons = [0, 1].map((i) => `<button type="button" class="pt" data-team="${t}" data-i="${i}">Punto ${esc(name(t, i))}</button>`).join('');
    const opts = [0, 1].map((i) => `<option value="${i}"${state.loser[t] === i ? ' selected' : ''}>${esc(name(o, i))}</option>`).join('');
    col.innerHTML = `${buttons}<label>Subìto da<select data-loser="${t}">${opts}</select></label>`;
  }
}

function renderScore() {
  $('score-A').textContent = state.score.A;
  $('score-B').textContent = state.score.B;
}

function renderHistory() {
  const ol = $('history');
  ol.innerHTML = state.history.map((h) => {
    const shot = shotById(h.shot);
    const time = new Date(h.ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    return `<li class="${h.team === 'B' ? 'b' : ''}"><span class="time">${esc(time)}</span><span class="who">${esc(h.winner)}</span>`
      + `<span class="sc">${esc(h.score[0])}–${esc(h.score[1])}</span>`
      + `<span class="shot">${shot ? shot.svg : ''}${esc(shot ? shot.label : h.shot)}</span></li>`;
  }).join('');
  $('history-empty').hidden = state.history.length > 0;
}

/* ---------- init campi ---------- */
$('tournament').value = state.tournament;
$('match').value = state.match;
for (const t of ['A', 'B']) for (const i of [0, 1]) $(`p-${t}-${i}`).value = state.players[t][i];
$('tracker-link').href = TRACKER_URL;
$('endpoint').textContent = ENDPOINT;
if (TRACKER_CUSTOM) {
  $('override-origin').textContent = TRACKER_URL;
  $('override').hidden = false;
}
renderPoints(); renderScore(); renderHistory();

$('tournament').addEventListener('input', (e) => { state.tournament = e.target.value; save(); });
$('match').addEventListener('input', (e) => { state.match = e.target.value; save(); });
for (const t of ['A', 'B']) {
  for (const i of [0, 1]) {
    $(`p-${t}-${i}`).addEventListener('input', (e) => { state.players[t][i] = e.target.value; save(); renderPoints(); });
  }
  document.querySelectorAll(`[data-adj="${t}"]`).forEach((b) => b.addEventListener('click', () => {
    state.score[t] = Math.max(0, state.score[t] + Number(b.dataset.d));
    save(); renderScore();
  }));
}
$('reset').addEventListener('click', () => {
  if (!confirm('Azzerare il punteggio?')) return;
  state.score = { A: 0, B: 0 };
  save(); renderScore();
});

// Delegazione: i bottoni vengono ricreati quando cambiano i nomi.
for (const t of ['A', 'B']) {
  const col = $(`pts-${t}`);
  col.addEventListener('change', (e) => {
    if (e.target.matches('select[data-loser]')) { state.loser[t] = Number(e.target.value); save(); }
  });
  col.addEventListener('click', (e) => {
    const b = e.target.closest('button.pt');
    if (b) startPoint(t, Number(b.dataset.i));
  });
}

/* ---------- punto ---------- */
const picker = $('picker');
let pending = null; // {team, winner, score:[a,b], shot}

function startPoint(team, idx) {
  const after = { A: state.score.A + (team === 'A' ? 1 : 0), B: state.score.B + (team === 'B' ? 1 : 0) };
  pending = { team, winner: name(team, idx), score: [after.A, after.B], shot: null };
  const set = (k, v) => picker.setAttribute(k, v);
  set('winner', pending.winner);
  set('team', team);
  set('team-a', teamLabel('A'));
  set('team-b', teamLabel('B'));
  set('score-a', after.A);
  set('score-b', after.B);
  set('loser', name(other(team), state.loser[team]));
  set('match', `${state.tournament.trim()} · ${state.match.trim()}`.replace(/^ · | · $/g, ''));
  set('tournament', state.tournament.trim());
  set('token', SCOUT_TOKEN);
  set('endpoint', ENDPOINT);
  picker.open();
}

picker.addEventListener('pb-shot-selected', (e) => { if (pending) pending.shot = e.detail?.shot ?? null; });

picker.addEventListener('pb-point-sent', (e) => {
  if (!pending) return;
  const p = pending;
  pending = null;
  state.score.A = p.score[0];
  state.score.B = p.score[1];
  state.history.unshift({ ts: Date.now(), team: p.team, winner: p.winner, shot: p.shot || e.detail?.event?.shot || 'nd', score: p.score });
  state.history = state.history.slice(0, MAX_HISTORY);
  save(); renderScore(); renderHistory();
  const n = Number(e.detail?.sent) || 0;
  toast(`Punto registrato · notifica inviata a ${n} iscritti`);
});

picker.addEventListener('pb-error', (e) => {
  toast(`Errore: ${e.detail?.message || 'invio non riuscito'}. Punteggio invariato.`, true);
});
picker.addEventListener('pb-cancel', () => { pending = null; });

// PWA: service worker minimo (nessuna cache) + invito all'installazione. Non bloccante.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
}
{
  const LS_HINT = 'pb-scouting:install-hint-dismissed';
  const box = $('install'), btn = $('install-btn'), txt = $('install-text');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const dismissed = () => { try { return localStorage.getItem(LS_HINT) === '1'; } catch { return false; } };
  let deferred = null;
  $('install-close').addEventListener('click', () => {
    box.hidden = true;
    try { localStorage.setItem(LS_HINT, '1'); } catch { /* ignora */ }
  });
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    if (standalone) return;
    txt.textContent = 'Installa Pickleball Scouting sul dispositivo.';
    btn.hidden = false; box.hidden = false;
  });
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null; box.hidden = true;
  });
  window.addEventListener('appinstalled', () => { box.hidden = true; });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !standalone && !dismissed()) {
    txt.textContent = 'Per installare: Condividi → Aggiungi alla schermata Home';
    box.hidden = false;
  }
}
