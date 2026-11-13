import { JsonParseError, parseStrictJson, type JsonValue } from '../domain/json';
import { END_MARKER, LIMITS, START_MARKER, type GraphNode, type Project } from '../domain/types';

export type IssueCode = 'size' | 'encoding' | 'envelope' | 'json' | 'schema' | 'semantic' | 'limit';

export interface Issue {
  code: IssueCode;
  /** JSON-pointer-like path, e.g. nodes[2].criteria[0].id, or empty for document-level issues. */
  path: string;
  message: string;
  line?: number;
}

export type Result<T> = { ok: true; value: T } | { ok: false; issues: Issue[] };

export interface Envelope {
  prefix: string;
  suffix: string;
  json: JsonValue;
}

export function decodeBytes(bytes: Uint8Array): Result<string> {
  if (bytes.byteLength > LIMITS.maxBytes) {
    return {
      ok: false,
      issues: [
        {
          code: 'size',
          path: '',
          message: `File is ${bytes.byteLength.toLocaleString('en-US')} bytes; the limit is ${LIMITS.maxBytes.toLocaleString('en-US')} bytes (2 MiB). Nothing was truncated or loaded.`,
        },
      ],
    };
  }
  try {
    // fatal: reject invalid UTF-8. The default (ignoreBOM: false) removes a leading BOM.
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { ok: true, value: text };
  } catch {
    return { ok: false, issues: [{ code: 'encoding', path: '', message: 'File is not valid UTF-8 text.' }] };
  }
}

interface Line {
  start: number; // offset of first character
  contentEnd: number; // offset after content, before terminator
  end: number; // offset after terminator
  content: string;
}

function splitLines(text: string): Line[] {
  const lines: Line[] = [];
  let pos = 0;
  while (pos < text.length) {
    const nl = text.indexOf('\n', pos);
    const end = nl === -1 ? text.length : nl + 1;
    let contentEnd = nl === -1 ? text.length : nl;
    if (contentEnd > pos && text.charCodeAt(contentEnd - 1) === 13) contentEnd--;
    lines.push({ start: pos, contentEnd, end, content: text.slice(pos, contentEnd) });
    pos = end;
  }
  return lines;
}

function countOccurrences(text: string, needle: string): number {
  let count = 0;
  let at = text.indexOf(needle);
  while (at !== -1) {
    count++;
    at = text.indexOf(needle, at + needle.length);
  }
  return count;
}

export function parseEnvelope(textWithPossibleBom: string): Result<Envelope> {
  const text = textWithPossibleBom.charCodeAt(0) === 0xfeff ? textWithPossibleBom.slice(1) : textWithPossibleBom;
  const env = (message: string, line?: number): Result<Envelope> => ({
    ok: false,
    issues: [{ code: 'envelope', path: '', message, line }],
  });

  const startCount = countOccurrences(text, START_MARKER);
  const endCount = countOccurrences(text, END_MARKER);
  if (startCount === 0) return env(`Missing start marker line "${START_MARKER}".`);
  if (endCount === 0) return env(`Missing end marker line "${END_MARKER}".`);
  if (startCount > 1) return env(`The start marker occurs ${startCount} times; it must occur exactly once.`);
  if (endCount > 1) return env(`The end marker occurs ${endCount} times; it must occur exactly once.`);

  const lines = splitLines(text);
  const startIdx = lines.findIndex((l) => l.content === START_MARKER);
  const endIdx = lines.findIndex((l) => l.content === END_MARKER);
  if (startIdx === -1) return env('The start marker must be a complete, unindented line of its own.');
  if (endIdx === -1) return env('The end marker must be a complete, unindented line of its own.');
  if (endIdx < startIdx) return env('The end marker appears before the start marker.', endIdx + 1);

  const inner = lines.slice(startIdx + 1, endIdx);
  const nonBlank = inner.map((l, k) => ({ l, k })).filter(({ l }) => l.content.trim() !== '');
  if (nonBlank.length < 2) return env('The data block must contain a ```json fence, a JSON object, and a closing fence.', startIdx + 2);
  const open = nonBlank[0];
  const close = nonBlank[nonBlank.length - 1];
  if (open.l.content !== '```json') {
    return env('The first line inside the data block must be exactly ```json (unindented).', startIdx + 2 + open.k);
  }
  if (close.l.content !== '```') {
    return env('The last line inside the data block must be exactly ``` (unindented).', startIdx + 2 + close.k);
  }
  const jsonLines = inner.slice(open.k + 1, close.k);
  if (jsonLines.some((l) => l.content.startsWith('```'))) {
    const extra = jsonLines.findIndex((l) => l.content.startsWith('```'));
    return env('Extra code fence inside the data block.', startIdx + 2 + open.k + 1 + extra);
  }
  const jsonText = jsonLines.map((l) => l.content).join('\n');
  let json: JsonValue;
  try {
    json = parseStrictJson(jsonText, startIdx + 2 + open.k);
  } catch (e) {
    if (e instanceof JsonParseError) {
      return { ok: false, issues: [{ code: 'json', path: '', message: e.message, line: e.line }] };
    }
    throw e;
  }
  const prefix = text.slice(0, lines[startIdx].start);
  const suffix = text.slice(lines[endIdx].contentEnd);
  return { ok: true, value: { prefix, suffix, json } };
}

// ---------- deterministic serialization ----------

function orderedNode(node: GraphNode): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: node.id,
    kind: node.kind,
    title: node.title,
    description: node.description,
    scope: node.scope,
    workflow: node.workflow,
    contentVersion: node.contentVersion,
    criteria: node.criteria.map((c) => ({ id: c.id, text: c.text })),
    sourcePaths: [...node.sourcePaths],
    position: { x: node.position.x, y: node.position.y },
  };
  if (node.implementation !== undefined) out.implementation = node.implementation;
  if (node.discovery !== undefined) out.discovery = node.discovery;
  if (node.confidence !== undefined) out.confidence = node.confidence;
  if (node.inferenceEvidence !== undefined) out.inferenceEvidence = [...node.inferenceEvidence];
  if (node.sourceReferences !== undefined) {
    out.sourceReferences = node.sourceReferences.map((r) => ({ path: r.path, note: r.note }));
  }
  if (node.lastReviewedAt !== undefined) out.lastReviewedAt = node.lastReviewedAt;
  return out;
}

export function projectToOrderedJson(p: Project): Record<string, unknown> {
  return {
    schemaVersion: p.schemaVersion,
    id: p.id,
    title: p.title,
    revision: p.revision,
    sourceRef: p.sourceRef,
    updatedAt: p.updatedAt,
    viewport: { x: p.viewport.x, y: p.viewport.y, zoom: p.viewport.zoom },
    nodes: p.nodes.map(orderedNode),
    edges: p.edges.map((e) => ({ id: e.id, type: e.type, source: e.source, target: e.target })),
    evidence: p.evidence.map((e) => ({
      id: e.id,
      nodeId: e.nodeId,
      nodeVersion: e.nodeVersion,
      sourceRef: e.sourceRef,
      criterionIds: [...e.criterionIds],
      result: e.result,
      method: e.method,
      summary: e.summary,
      artifact: e.artifact,
      recordedAt: e.recordedAt,
      recordedBy: e.recordedBy,
    })),
    reviews: p.reviews.map((r) => ({
      id: r.id,
      nodeId: r.nodeId,
      nodeVersion: r.nodeVersion,
      sourceRef: r.sourceRef,
      evidenceIds: [...r.evidenceIds],
      decision: r.decision,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt,
      notes: r.notes,
    })),
    history: p.history.map((h) => ({
      id: h.id,
      revision: h.revision,
      actor: h.actor,
      at: h.at,
      reason: h.reason,
      summary: h.summary,
      changedNodeIds: [...h.changedNodeIds],
    })),
  };
}

export function serializeProjectJson(p: Project): string {
  return JSON.stringify(projectToOrderedJson(p), null, 2);
}

/** Prefix and suffix are preserved exactly; the managed region uses LF. */
export function serializeDocument(prefix: string, suffix: string, p: Project): string {
  return `${prefix}${START_MARKER}\n\`\`\`json\n${serializeProjectJson(p)}\n\`\`\`\n${END_MARKER}${suffix}`;
}

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}
