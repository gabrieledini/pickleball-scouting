// COPIA GEMELLA di tracker/public/shots.js: modificare entrambi insieme.
// Elenco dei colpi (usabile da browser e da Node, ESM senza dipendenze).
// Pittogrammi: palla da sinistra, rete al centro, cucina = fascia scura; colori via currentColor.

export const SHOTS = [
  { id: 'drive', label: 'Drive', group: 'fondo', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M6 22 Q32 14 58 30"></path><circle cx="58" cy="30" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'lob', label: 'Lob', group: 'fondo', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M6 28 Q30 -8 58 30"></path><circle cx="58" cy="30" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'drop', label: 'Drop', group: 'fondo', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="32" y="30" width="12" height="2" fill="currentColor" stroke="none" opacity=".35"></rect><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M4 26 Q24 0 40 30"></path><circle cx="40" cy="30" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'passante', label: 'Passante', group: 'fondo', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="56" height="26" opacity=".4"></rect><line x1="32" y1="4" x2="32" y2="30"></line><circle cx="42" cy="14" r="3" opacity=".6"></circle><path d="M8 25 L58 27"></path><circle cx="58" cy="27" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'volee', label: 'Volée', group: 'rete', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M24 14 L56 22"></path><circle cx="56" cy="22" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'smash', label: 'Smash', group: 'rete', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M26 4 L48 30"></path><path d="M41 28 L48 30 L48 23"></path></svg>' },
  { id: 'dink', label: 'Dink', group: 'rete', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="20" y="30" width="24" height="2" fill="currentColor" stroke="none" opacity=".35"></rect><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M22 30 Q32 12 42 30"></path><circle cx="42" cy="30" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'erne', label: 'Erne', group: 'speciali', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="2" width="56" height="26" opacity=".4"></rect><line x1="32" y1="2" x2="32" y2="28"></line><path d="M22 22 Q26 34 30 33" stroke-dasharray="3 3"></path><circle cx="30" cy="33" r="2.5" fill="currentColor"></circle><path d="M30 33 L48 20"></path></svg>' },
  { id: 'atp', label: 'ATP', group: 'speciali', svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="2" width="56" height="24" opacity=".4"></rect><line x1="32" y1="2" x2="32" y2="26"></line><circle cx="32" cy="26" r="2" fill="currentColor"></circle><path d="M12 20 Q32 42 52 20"></path><circle cx="52" cy="20" r="2.5" fill="currentColor"></circle></svg>' },
  { id: 'nd', label: 'Senza dettaglio', group: null, svg: '<svg viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="2" y1="32" x2="62" y2="32" opacity=".4"></line><line x1="32" y1="22" x2="32" y2="32"></line><path d="M6 24 Q32 8 56 24" stroke-dasharray="3 3"></path><circle cx="6" cy="24" r="2.5" fill="currentColor"></circle><text x="50" y="14" font-size="12" font-weight="700" fill="currentColor" stroke="none" text-anchor="middle">?</text></svg>' },
];

export const GROUPS = [
  { id: 'fondo', label: 'Da fondo' },
  { id: 'rete', label: 'A rete' },
  { id: 'speciali', label: 'Speciali' },
];

export const SHOT_IDS = SHOTS.map((s) => s.id);

export const shotById = (id) => SHOTS.find((s) => s.id === id) || null;
