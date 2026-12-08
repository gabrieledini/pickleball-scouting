// <pb-shot-picker>: modale "con quale colpo?" per lo scouting pickleball.
// Shadow DOM, nessuna dipendenza dal CSS dell'host. Tema via custom properties --pb-*.
import { SHOTS, GROUPS, shotById } from './shots.js';

const ND = 'nd';
const CLOSE_DELAY_MS = 700;

const num = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

/**
 * Costruisce l'evento (contratto §6) dagli attributi.
 * @param {{getAttribute(name:string):string|null}} el
 * @param {string} shot
 */
export function buildEventFromAttrs(el, shot) {
  const get = (n) => {
    const v = el.getAttribute(n);
    return v === null || String(v).trim() === '' ? undefined : String(v).trim();
  };
  const ev = {};
  const tournament = get('tournament');
  const match = get('match');
  if (tournament) ev.tournament = tournament;
  if (match) ev.match = match;
  ev.winner = get('winner') ?? '';
  const loser = get('loser');
  if (loser) ev.loser = loser;
  ev.team = String(get('team') ?? 'A').toUpperCase() === 'B' ? 'B' : 'A';
  const teamA = get('team-a');
  const teamB = get('team-b');
  if (teamA) ev.teamA = teamA;
  if (teamB) ev.teamB = teamB;
  const sa = num(el.getAttribute('score-a'));
  const sb = num(el.getAttribute('score-b'));
  if (sa !== null && sb !== null) ev.score = [sa, sb];
  ev.shot = shot;
  return ev;
}

const SEND_TIMEOUT_MS = 15000;
const NET_MSG = 'Connessione non riuscita. Controlla la rete e riprova.';

/**
 * Esegue la POST del punto. Non lancia mai: ritorna {ok:true,status,data} oppure
 * {ok:false,status,message} (status 0 = rete/timeout, message 'Timeout' se scaduto).
 * fetchImpl e timeoutMs sono iniettabili per i test.
 */
export async function sendPoint({ endpoint, token, event, fetchImpl = globalThis.fetch, timeoutMs = SEND_TIMEOUT_MS }) {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs);
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetchImpl(endpoint, { method: 'POST', headers, body: JSON.stringify(event), signal: ctrl.signal });
    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text); } catch { data = { raw: text }; } }
    if (!res.ok) {
      return { ok: false, status: res.status, message: (data && (data.error || data.message)) || `Errore ${res.status}` };
    }
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 0, message: timedOut ? 'Timeout' : NET_MSG };
  } finally {
    clearTimeout(timer);
  }
}

const STYLE = /* css */ `
:host {
  --_ink: var(--pb-ink, #0d1f1a);
  --_surface: var(--pb-surface, #ffffff);
  --_surface2: var(--pb-surface-2, #f3f6f4);
  --_muted: var(--pb-muted, #5d6b66);
  --_court: var(--pb-court, #1d9e75);
  --_kitchen: var(--pb-kitchen, #0f6e56);
  --_line: var(--pb-line, #ffffff);
  --_ball: var(--pb-ball, #e8d52a);
  --_ball-edge: var(--pb-ball-edge, #8a7a0b);
  --_a: var(--pb-team-a, #2f7fd8);
  --_b: var(--pb-team-b, #e0642e);
  --_accent: var(--pb-accent, var(--_court));
  --_danger: var(--pb-danger, #c0392b);
  --_border: var(--pb-border, rgba(13, 31, 26, .12));
  --_radius: var(--pb-radius, 14px);
  --_radius-btn: var(--pb-radius-btn, 10px);
  --_font-display: var(--pb-font-display, 'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif);
  --_font: var(--pb-font, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif);
  display: contents;
  font-family: var(--_font);
}
@media (prefers-color-scheme: dark) {
  :host {
    --_ink: var(--pb-ink, #e8efec);
    --_surface: var(--pb-surface, #121a17);
    --_surface2: var(--pb-surface-2, #1b2622);
    --_muted: var(--pb-muted, #9db0a8);
    --_border: var(--pb-border, rgba(232, 239, 236, .14));
  }
}
*, *::before, *::after { box-sizing: border-box; }
[hidden] { display: none !important; }

.overlay {
  position: fixed; inset: 0; z-index: var(--pb-z-index, 1000);
  display: flex; align-items: flex-end; justify-content: center;
  padding: 0;
  background: rgba(6, 16, 12, .62);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  animation: fade .18s ease-out both;
}
.dialog {
  container-type: inline-size;
  position: relative;
  width: 100%; max-width: 940px; max-height: 94dvh; overflow: auto;
  background: var(--_surface); color: var(--_ink);
  border-radius: calc(var(--_radius) + 6px) calc(var(--_radius) + 6px) 0 0;
  box-shadow: 0 -12px 48px rgba(0, 0, 0, .35);
  animation: rise .26s cubic-bezier(.2, .8, .2, 1) both;
  outline: none;
}
@media (min-width: 700px) {
  .overlay { align-items: center; padding: 24px; }
  .dialog { border-radius: calc(var(--_radius) + 6px); box-shadow: 0 24px 80px rgba(0, 0, 0, .45); }
}
@keyframes fade { from { opacity: 0; } }
@keyframes rise { from { opacity: 0; transform: translateY(18px) scale(.985); } }
@media (prefers-reduced-motion: reduce) {
  .overlay, .dialog, .spinner { animation-duration: .001s !important; }
  .spinner { animation-duration: 1.6s !important; }
}

/* Intestazione "tabellone" */
.head {
  position: relative; overflow: hidden;
  padding: 18px 20px 16px;
  color: #fff;
  background:
    linear-gradient(135deg, var(--_kitchen), var(--_court) 70%);
}
.head::before { /* linee di campo */
  content: ''; position: absolute; inset: 10px; pointer-events: none;
  border: 2px solid rgba(255, 255, 255, .22); border-radius: 8px;
  background:
    linear-gradient(rgba(255,255,255,.22), rgba(255,255,255,.22)) 62% 0 / 2px 100% no-repeat,
    linear-gradient(rgba(255,255,255,.22), rgba(255,255,255,.22)) 0 50% / 62% 2px no-repeat;
}
.head > * { position: relative; }
.who { display: flex; align-items: center; gap: 10px; }
.dot {
  flex: none; width: 16px; height: 16px; border-radius: 50%;
  background: var(--_a); box-shadow: 0 0 0 3px rgba(255, 255, 255, .85);
}
:host([data-team-b]) .dot { background: var(--_b); }
.winner {
  margin: 0; font: 700 1.05rem/1.2 var(--_font-display);
  letter-spacing: .08em; text-transform: uppercase;
}
.winner .tag {
  margin-left: 4px; padding: 2px 8px; border-radius: 999px;
  background: var(--_ball); color: #1b1800; border: 1px solid var(--_ball-edge);
  font-size: .78rem; letter-spacing: .1em; vertical-align: 1px;
}
.sub { margin: 4px 0 0 26px; font-size: .84rem; opacity: .9; }
.title {
  margin: 10px 0 0; font: 700 clamp(1.9rem, 6.5vw, 2.7rem)/1 var(--_font-display);
  letter-spacing: .01em; text-transform: uppercase;
}
.score {
  position: absolute !important; top: 16px; right: 20px;
  font: 700 1.5rem/1 var(--_font-display); letter-spacing: .04em;
  padding: 6px 12px; border-radius: 8px; background: rgba(6, 16, 12, .45);
  font-variant-numeric: tabular-nums;
}

/* Gruppi */
.body { padding: 16px 16px 4px; }
.groups { display: grid; grid-template-columns: 1fr; gap: 12px; }
.group {
  margin: 0; padding: 12px; min-width: 0;
  border: 1px solid var(--_border); border-radius: var(--_radius);
  background: var(--_surface2);
}
.group legend, .glabel {
  display: flex; align-items: center; gap: 8px; margin: 0 0 10px; padding: 0;
  font: 700 .95rem/1 var(--_font-display); letter-spacing: .14em; text-transform: uppercase;
  color: var(--_muted);
}
.glabel::before {
  content: ''; width: 18px; height: 3px; border-radius: 2px; background: var(--_accent);
}
.grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.shot {
  all: unset; box-sizing: border-box; cursor: pointer; position: relative;
  min-height: 84px; min-width: 48px;
  display: flex; flex-direction: column; align-items: stretch; gap: 6px;
  padding: 6px 6px 8px; text-align: center;
  background: var(--_surface); color: var(--_ink);
  border: 1px solid var(--_border); border-radius: var(--_radius-btn);
  box-shadow: 0 1px 2px rgba(0, 0, 0, .06);
  font: 600 .92rem/1.1 var(--_font);
  transition: transform .12s ease, box-shadow .12s ease, border-color .12s ease;
  -webkit-tap-highlight-color: transparent;
}
.ico {
  display: block; padding: 4px 6px; border-radius: 7px;
  background: linear-gradient(180deg, var(--_court), var(--_kitchen));
  color: var(--_line);
}
.ico svg { display: block; width: 100%; height: 34px; overflow: visible; }
.shot:hover:not(:disabled) { border-color: var(--_accent); box-shadow: 0 4px 14px rgba(0, 0, 0, .16); transform: translateY(-1px); }
.shot:hover:not(:disabled) .ico { color: var(--_ball); }
.shot:active:not(:disabled) { transform: scale(.97); }
.shot:disabled { cursor: default; opacity: .5; }
.shot.busy { opacity: 1; border-color: var(--_accent); }
.shot.busy .lbl { visibility: hidden; }
.shot.done { opacity: 1; border-color: var(--_accent); background: color-mix(in srgb, var(--_accent) 14%, var(--_surface)); }
:focus-visible { outline: 3px solid var(--_ball); outline-offset: 2px; box-shadow: 0 0 0 5px var(--_ball-edge); }
.shot .spinner {
  position: absolute; left: 50%; bottom: 10px; width: 18px; height: 18px; margin-left: -9px;
  border: 3px solid var(--_border); border-top-color: var(--_accent); border-radius: 50%;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* Stato */
.status { margin: 12px 0 0; min-height: 0; outline: none; }
.msg {
  display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
  padding: 10px 12px; border-radius: var(--_radius-btn); font-size: .92rem; font-weight: 600;
}
.msg.err { background: color-mix(in srgb, var(--_danger) 12%, var(--_surface)); color: var(--_danger); border: 1px solid var(--_danger); }
.msg.ok { background: color-mix(in srgb, var(--_accent) 16%, var(--_surface)); color: var(--_accent); border: 1px solid var(--_accent); font-family: var(--_font-display); font-size: 1.2rem; letter-spacing: .06em; text-transform: uppercase; }
.msg .grow { flex: 1 1 12ch; }

/* Footer */
.foot {
  display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between;
  padding: 12px 16px 16px;
}
.btn {
  all: unset; box-sizing: border-box; cursor: pointer;
  min-height: 48px; min-width: 48px; padding: 0 18px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: var(--_radius-btn); font: 600 .95rem/1 var(--_font);
  border: 1px solid var(--_border); background: var(--_surface); color: var(--_ink);
  transition: background .12s, border-color .12s;
}
.btn:hover:not(:disabled) { border-color: var(--_accent); }
.btn:disabled { opacity: .5; cursor: default; }
.btn.primary { background: var(--_accent); border-color: var(--_accent); color: #fff; }
.btn.ghost { background: transparent; }
.msg .btn { min-height: 40px; }

/* 3 gruppi affiancati quando c'è spazio (container query sul dialog) */
@container (min-width: 601px) {
  .groups { grid-template-columns: repeat(3, 1fr); align-items: start; }
  .group { padding: 14px; }
  .shot { min-height: 96px; }
  .ico svg { height: 40px; }
  .head { padding: 22px 28px 20px; }
  .body { padding: 20px 24px 4px; }
  .foot { padding: 14px 24px 22px; }
}
@container (max-width: 600px) {
  .score { position: static !important; display: inline-block; margin: 10px 0 0 26px; font-size: 1.2rem; }
}
`;

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

let uid = 0;

const Base = globalThis.HTMLElement ?? class {};

export class PbShotPicker extends Base {
  static get observedAttributes() {
    return ['winner', 'loser', 'token', 'match', 'tournament', 'team', 'team-a', 'team-b', 'score-a', 'score-b', 'endpoint', 'open'];
  }

  constructor() {
    super();
    this._root = this.attachShadow({ mode: 'open' });
    this._shown = false;
    this._prevFocus = null;
    this._closeTimer = null;
    this._inflight = null; // {id, btn, detail}: invio in corso
    this._sendSeq = 0;
    this._id = `pb-sp-${++uid}`;
    this._build();
  }

  get isOpen() { return this._shown; }

  connectedCallback() {
    this._renderHead();
    if (this.hasAttribute('open')) this._show();
  }

  disconnectedCallback() {
    clearTimeout(this._closeTimer);
    if (this._shown) this._hide();
  }

  attributeChangedCallback(name) {
    if (name === 'open') {
      if (this.hasAttribute('open')) this._show(); else this._hide();
      return;
    }
    this._renderHead();
  }

  open() { this.setAttribute('open', ''); this._show(); }
  close() { this.removeAttribute('open'); this._hide(); }

  /* ---------- DOM ---------- */
  _build() {
    const groups = GROUPS.map((g) => {
      const shots = SHOTS.filter((s) => s.group === g.id).map((s) =>
        `<button type="button" class="shot" data-shot="${esc(s.id)}"><span class="ico" aria-hidden="true">${s.svg}</span><span class="lbl">${esc(s.label)}</span></button>`).join('');
      return `<fieldset class="group"><legend class="glabel">${esc(g.label)}</legend><div class="grid">${shots}</div></fieldset>`;
    }).join('');
    const nd = shotById(ND);
    this._root.innerHTML = `
      <style>${STYLE}</style>
      <div class="overlay" part="overlay" hidden>
        <div class="dialog" part="dialog" role="dialog" aria-modal="true" aria-labelledby="${this._id}-t" aria-describedby="${this._id}-s" tabindex="-1">
          <header class="head">
            <p class="winner"><span class="who"><span class="dot" aria-hidden="true"></span><span><span class="wname"></span><span class="tag">vincente</span></span></span></p>
            <p class="sub" id="${this._id}-s"></p>
            <span class="score" hidden></span>
            <h2 class="title" id="${this._id}-t">Con quale colpo?</h2>
          </header>
          <div class="body">
            <div class="groups">${groups}</div>
            <div class="status" role="status" aria-live="polite" tabindex="-1"></div>
          </div>
          <footer class="foot">
            <button type="button" class="btn ghost nd" data-shot="${ND}">Registra senza dettaglio</button>
            <button type="button" class="btn cancel">Annulla</button>
          </footer>
        </div>
      </div>`;
    const r = this._root;
    this._overlay = r.querySelector('.overlay');
    this._dialog = r.querySelector('.dialog');
    this._status = r.querySelector('.status');
    this._nd = r.querySelector('.nd');
    if (nd) this._nd.title = nd.label;

    r.querySelectorAll('[data-shot]').forEach((b) => b.addEventListener('click', () => this._choose(b.dataset.shot, b)));
    r.querySelector('.cancel').addEventListener('click', () => this._cancel());
    this._overlay.addEventListener('mousedown', (e) => { this._downOnOverlay = e.target === this._overlay; });
    this._overlay.addEventListener('click', (e) => {
      if (e.target === this._overlay && this._downOnOverlay) this._cancel();
    });
    this._onKey = (e) => this._keydown(e);
  }

  _renderHead() {
    const r = this._root;
    const g = (n) => (this.getAttribute(n) || '').trim();
    r.querySelector('.wname').textContent = g('winner') || 'Giocatore';
    const parts = [g('tournament'), g('match')].filter(Boolean).join(' · ');
    const sub = [parts, g('loser') ? `su ${g('loser')}` : ''].filter(Boolean).join(' · ');
    const subEl = r.querySelector('.sub');
    subEl.textContent = sub;
    subEl.hidden = !sub;
    const sa = num(this.getAttribute('score-a'));
    const sb = num(this.getAttribute('score-b'));
    const sc = r.querySelector('.score');
    sc.hidden = sa === null || sb === null;
    if (!sc.hidden) sc.textContent = `${sa} – ${sb}`;
    // il colore del pallino segue :host([team]) ma accettiamo anche valori misti: normalizza
    this._root.host.toggleAttribute('data-team-b', g('team').toUpperCase() === 'B');
  }

  /* ---------- apertura / chiusura ---------- */
  _show() {
    // Non connesso (es. <pb-shot-picker open> nel markup): rimanda a connectedCallback.
    if (this._shown || !this.isConnected) return;
    this._shown = true;
    this._prevFocus = document.activeElement;
    this._renderHead();
    if (this._inflight) this._applyBusyUi(); else this._resetState();
    this._overlay.hidden = false;
    document.addEventListener('keydown', this._onKey, true);
    const first = this._inflight ? null : this._root.querySelector('.shot');
    (first || this._dialog).focus({ preventScroll: true });
  }

  _hide() {
    if (!this._shown) return;
    this._shown = false;
    clearTimeout(this._closeTimer);
    this._overlay.hidden = true;
    document.removeEventListener('keydown', this._onKey, true);
    const prev = this._prevFocus;
    this._prevFocus = null;
    if (prev && typeof prev.focus === 'function' && prev.isConnected) prev.focus({ preventScroll: true });
  }

  get _busy() { return !!this._inflight; }

  _resetState() {
    this._status.innerHTML = '';
    this._root.querySelectorAll('[data-shot], .cancel').forEach((b) => {
      b.disabled = false;
      b.classList.remove('busy', 'done');
      b.removeAttribute('aria-busy');
    });
    this._root.querySelectorAll('.spinner').forEach((s) => s.remove());
  }

  // Stato "invio in corso" (anche quando la modale viene riaperta durante l'invio).
  _applyBusyUi() {
    this._resetState();
    this._root.querySelectorAll('[data-shot], .cancel').forEach((b) => { b.disabled = true; });
    const btn = this._inflight.btn;
    btn.classList.add('busy');
    btn.setAttribute('aria-busy', 'true');
    const sp = document.createElement('span');
    sp.className = 'spinner';
    btn.appendChild(sp);
  }

  _cancel() {
    if (this._busy) return;
    this.dispatchEvent(new CustomEvent('pb-cancel', { bubbles: true, composed: true }));
    this.close();
  }

  _focusables() {
    return [...this._dialog.querySelectorAll('button:not(:disabled)')];
  }

  _keydown(e) {
    if (!this._shown) return;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      this._cancel();
    } else if (e.key === 'Tab') {
      const items = this._focusables();
      if (!items.length) { e.preventDefault(); this._dialog.focus(); return; }
      const active = this._root.activeElement;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (active === first || active === this._dialog || !active)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !active)) { e.preventDefault(); first.focus(); }
    }
  }

  /* ---------- scelta e invio ---------- */
  _choose(shot, btn) {
    if (this._busy || !shotById(shot)) return;
    const detail = buildEventFromAttrs(this, shot);
    const ev = new CustomEvent('pb-shot-selected', { bubbles: true, composed: true, cancelable: true, detail });
    const notCancelled = this.dispatchEvent(ev);
    const endpoint = (this.getAttribute('endpoint') || '').trim();
    if (!notCancelled || !endpoint) {
      if (!notCancelled && endpoint) return; // l'host gestisce da sé: resta aperta finché non chiude lui
      this.close();
      return;
    }
    this._send(detail, btn);
  }

  // Un solo invio alla volta: finche' _inflight e' valorizzato _choose() e' ignorato, anche se la
  // modale viene chiusa e riaperta. Gli eventi pb-point-sent / pb-error partono SEMPRE alla fine
  // della richiesta; solo gli aggiornamenti UI sono condizionati a modale aperta e invio corrente.
  async _send(detail, btn) {
    if (this._inflight) return;
    const id = ++this._sendSeq;
    this._inflight = { id, btn, detail };
    this._applyBusyUi();

    const result = await sendPoint({
      endpoint: this.getAttribute('endpoint').trim(),
      token: (this.getAttribute('token') || '').trim(),
      event: detail,
    });

    const current = this._inflight && this._inflight.id === id;
    if (current) this._inflight = null;
    const ui = current && this._shown;

    if (result.ok) {
      if (ui) {
        btn.classList.remove('busy');
        btn.classList.add('done');
        btn.querySelectorAll('.spinner').forEach((x) => x.remove());
        btn.removeAttribute('aria-busy');
        this._status.innerHTML = '<div class="msg ok">Registrato \u2713</div>';
        this._status.focus({ preventScroll: true });
        this._closeTimer = setTimeout(() => this.close(), CLOSE_DELAY_MS);
      }
      this.dispatchEvent(new CustomEvent('pb-point-sent', { bubbles: true, composed: true, detail: result.data }));
      return;
    }

    if (ui) {
      this._resetState();
      const text = result.message === 'Timeout' ? 'Il server non risponde (timeout).' : result.message;
      this._status.innerHTML = `<div class="msg err"><span class="grow">${esc(text)}</span><button type="button" class="btn primary retry">Riprova</button></div>`;
      const retry = this._status.querySelector('.retry');
      // Riprova reinvia lo STESSO evento (stesso punto, stesso colpo): non ne crea uno nuovo.
      retry.addEventListener('click', () => this._send(detail, btn));
      retry.focus();
    }
    this.dispatchEvent(new CustomEvent('pb-error', { bubbles: true, composed: true, detail: { status: result.status, message: result.message } }));
  }
}

if (globalThis.customElements && !customElements.get('pb-shot-picker')) {
  customElements.define('pb-shot-picker', PbShotPicker);
}
