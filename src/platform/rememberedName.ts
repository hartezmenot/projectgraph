// Browser-only convenience (ADR-027): remembers the name the human last typed in
// apply / evidence / review / handoff forms, so they do not retype it every time.
// This is form prefill only — never graph data, never an identity claim. The recorded
// name is exactly what is shown in the (prefilled, editable) field at the moment of
// applying, and imported documents are unaffected. Storage failures (private mode,
// file:// quirks) degrade silently to in-memory only.

const KEY = 'projectgraph.your-name';
const MAX_LEN = 120; // matches the domain limit for recorded-by / actor labels

let memoryName = '';

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function getRememberedName(): string {
  if (memoryName) return memoryName;
  const s = storage();
  if (!s) return '';
  try {
    const v = s.getItem(KEY) ?? '';
    memoryName = v.slice(0, MAX_LEN);
    return memoryName;
  } catch {
    return '';
  }
}

export function rememberName(name: string): void {
  const v = name.trim().slice(0, MAX_LEN);
  if (!v) return;
  memoryName = v;
  const s = storage();
  if (!s) return;
  try {
    s.setItem(KEY, v);
  } catch {
    // In-memory fallback already recorded it for this tab.
  }
}
