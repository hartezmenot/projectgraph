// Browser-only: reads the optional embedded project payload from this HTML file.
// The stock editor ships with payload "null". An agent (or the human) can generate an
// "openable copy" (projectgraph-open.html, see scripts/make-openable.mjs / ADR-027)
// whose payload is the full PROJECT.md text, JSON-encoded with "<" escaped so the
// payload can never close the inert script block. The copy is a derivative snapshot:
// .projectgraph/PROJECT.md on disk remains the only authority.

export const EMBEDDED_PROJECT_ID = 'projectgraph-embedded-project';
export const EMBEDDED_META_ID = 'projectgraph-embedded-meta';
export const EMBEDDED_ACTIVITY_ID = 'projectgraph-embedded-activity';

/** Provenance stamp written by make-openable.mjs next to the embedded snapshot. */
export interface EmbeddedMeta {
  generatedAt?: string;
  projectId?: string;
  revision?: number;
  sourceRef?: string;
}

/** Pure decoder for the metadata block content. Returns null for the stock "null". */
export function decodeEmbeddedMeta(raw: string | null | undefined): EmbeddedMeta | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'null') return null;
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const o = parsed as Record<string, unknown>;
    const meta: EmbeddedMeta = {};
    if (typeof o.generatedAt === 'string') meta.generatedAt = o.generatedAt;
    if (typeof o.projectId === 'string') meta.projectId = o.projectId;
    if (typeof o.revision === 'number') meta.revision = o.revision;
    if (typeof o.sourceRef === 'string') meta.sourceRef = o.sourceRef;
    return meta;
  } catch {
    return null;
  }
}

/** Reads the metadata block from the current document, if present. Never throws. */
export function readEmbeddedMeta(doc?: Document): EmbeddedMeta | null {
  try {
    const d = doc ?? (typeof document !== 'undefined' ? document : null);
    if (!d) return null;
    return decodeEmbeddedMeta(d.getElementById(EMBEDDED_META_ID)?.textContent ?? null);
  } catch {
    return null;
  }
}

/** Pure decoder for the payload block content. Returns PROJECT.md text or null. */
export function decodeEmbeddedPayload(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === 'null') return null;
  if (trimmed.startsWith('"')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === 'string' && parsed.trim() !== '') return parsed;
      return null;
    } catch {
      return null;
    }
  }
  // Tolerate a raw (unencoded) payload from other generators.
  return raw;
}

function readBlockText(id: string, doc?: Document): string | null {
  try {
    const d = doc ?? (typeof document !== 'undefined' ? document : null);
    if (!d) return null;
    return decodeEmbeddedPayload(d.getElementById(id)?.textContent ?? null);
  } catch {
    return null;
  }
}

/** Reads the payload block from the current document, if present. Never throws. */
export function readEmbeddedProjectText(doc?: Document): string | null {
  return readBlockText(EMBEDDED_PROJECT_ID, doc);
}

/** Reads the embedded agent-activity snapshot (ADR-034), if present. Never throws. */
export function readEmbeddedActivityText(doc?: Document): string | null {
  return readBlockText(EMBEDDED_ACTIVITY_ID, doc);
}
