// Configurazione dello scouting (ES module).
// Sostituire con l'URL del sito tracker (placeholder).
const DEFAULT_TRACKER_URL = 'https://incandescent-marshmallow-c0b84a.netlify.app';
const LS_KEY = 'pb-scouting:tracker';

// Override via query string ?tracker=<url> (es. http://localhost:8888 con netlify dev), salvato in localStorage.
// Accetta solo http/https (normalizzato a url.origin). ?tracker= (vuoto) ripristina il default.
function parseOrigin(v) {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : null;
  } catch { return null; }
}

function resolveTracker() {
  try {
    const q = new URLSearchParams(globalThis.location?.search || '').get('tracker');
    if (q !== null) {
      const origin = q.trim() === '' ? null : parseOrigin(q);
      if (origin) {
        try { localStorage.setItem(LS_KEY, origin); } catch { /* storage non disponibile */ }
        return { url: origin, custom: true };
      }
      if (q.trim() === '') { try { localStorage.removeItem(LS_KEY); } catch { /* noop */ } }
    }
    const saved = parseOrigin(localStorage.getItem(LS_KEY) || '');
    if (saved) return { url: saved, custom: true };
  } catch { /* ambiente senza location/localStorage */ }
  return { url: DEFAULT_TRACKER_URL, custom: false };
}

const resolved = resolveTracker();

export const TRACKER_URL = resolved.url;
export const TRACKER_CUSTOM = resolved.custom; // true se attivo un override
export const ENDPOINT = `${TRACKER_URL}/api/point`;
export const SCOUT_TOKEN = 'demo-token';
