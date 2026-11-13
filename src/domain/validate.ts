import type { Issue, Result } from '../document/envelope';
import { isJsonObject, type JsonObject, type JsonValue } from './json';
import {
  CONFIDENCES,
  DISCOVERIES,
  EDGE_TYPES,
  ID_PATTERN,
  IMPLEMENTATIONS,
  LIMITS,
  NODE_KINDS,
  SCOPES,
  TIMESTAMP_PATTERN,
  WORKFLOWS,
  type Criterion,
  type Evidence,
  type GraphEdge,
  type GraphNode,
  type HistoryEntry,
  type Project,
  type Review,
  type SourceReference,
} from './types';

const MAX_ISSUES = 50;

class Collector {
  issues: Issue[] = [];
  add(code: Issue['code'], path: string, message: string): void {
    if (this.issues.length < MAX_ISSUES) this.issues.push({ code, path, message });
  }
  get full(): boolean {
    return this.issues.length >= MAX_ISSUES;
  }
}

// ---------- primitive checks ----------

export function isValidTimestamp(s: string): boolean {
  if (!TIMESTAMP_PATTERN.test(s)) return false;
  const y = Number(s.slice(0, 4));
  const mo = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  const h = Number(s.slice(11, 13));
  const mi = Number(s.slice(14, 16));
  const se = Number(s.slice(17, 19));
  if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59 || se > 59) return false;
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return d <= dim;
}

/** Repository-relative display path rules (DATA_FORMAT.md). Returns an error message or null. */
export function checkRelativePath(p: string): string | null {
  if (p.length === 0) return 'Path is empty.';
  if (p.length > LIMITS.pathMax) return `Path exceeds ${LIMITS.pathMax} characters.`;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(p)) return 'Path contains control characters.';
  if (p.includes('\\')) return 'Use "/" separators; backslashes are not allowed.';
  if (p.startsWith('/')) return 'Path must be relative to the repository root (no leading "/").';
  if (/^[A-Za-z]:/.test(p)) return 'Drive prefixes are not allowed.';
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(p)) return 'URL schemes are not allowed.';
  const segments = p.split('/');
  for (const seg of segments) {
    if (seg === '') return 'Path has an empty segment ("//" or a trailing "/").';
    if (seg === '.' || seg === '..') return '"." and ".." segments are not allowed.';
  }
  return null;
}

function nonBlank(s: string): boolean {
  return s.trim().length > 0;
}

// ---------- shape (JSON Schema equivalent) ----------

type Shape<T> = (v: JsonValue | undefined, path: string, c: Collector) => T | undefined;

function exactKeys(o: JsonObject, required: readonly string[], optional: readonly string[], path: string, c: Collector): boolean {
  let ok = true;
  for (const k of required) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) {
      c.add('schema', path ? `${path}.${k}` : k, 'Required field is missing.');
      ok = false;
    }
  }
  for (const k of Object.keys(o)) {
    if (!required.includes(k) && !optional.includes(k)) {
      c.add('schema', path ? `${path}.${k}` : k, 'Unknown field (not allowed in schema version 1).');
      ok = false;
    }
  }
  return ok;
}

function str(v: JsonValue | undefined, path: string, c: Collector, min: number, max: number, mustBeNonBlank = false): string | undefined {
  if (typeof v !== 'string') {
    c.add('schema', path, 'Expected a string.');
    return undefined;
  }
  if (v.length < min) {
    c.add('semantic', path, min === 1 ? 'Must not be empty.' : `Must have at least ${min} characters.`);
    return undefined;
  }
  if (v.length > max) {
    c.add('limit', path, `Exceeds ${max} characters.`);
    return undefined;
  }
  if (mustBeNonBlank && !nonBlank(v)) {
    c.add('semantic', path, 'Must not be blank.');
    return undefined;
  }
  return v;
}

function id(v: JsonValue | undefined, path: string, c: Collector): string | undefined {
  if (typeof v !== 'string') {
    c.add('schema', path, 'Expected an ID string.');
    return undefined;
  }
  if (!ID_PATTERN.test(v)) {
    c.add('schema', path, `Invalid ID "${v}": use 1–64 characters, lowercase letters, digits and "-", starting with a letter.`);
    return undefined;
  }
  return v;
}

function int(v: JsonValue | undefined, path: string, c: Collector, min: number): number | undefined {
  if (typeof v !== 'number' || !Number.isInteger(v)) {
    c.add('schema', path, 'Expected an integer.');
    return undefined;
  }
  if (v < min) {
    c.add('schema', path, `Must be ≥ ${min}.`);
    return undefined;
  }
  return v;
}

function num(v: JsonValue | undefined, path: string, c: Collector, min: number, max: number): number | undefined {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    c.add('schema', path, 'Expected a finite number.');
    return undefined;
  }
  if (v < min || v > max) {
    c.add('schema', path, `Must be between ${min} and ${max}.`);
    return undefined;
  }
  return v;
}

function oneOf<T extends string>(v: JsonValue | undefined, path: string, c: Collector, allowed: readonly T[]): T | undefined {
  if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) {
    c.add('schema', path, `Expected one of: ${allowed.join(', ')}.`);
    return undefined;
  }
  return v as T;
}

function timestamp(v: JsonValue | undefined, path: string, c: Collector): string | undefined {
  if (typeof v !== 'string') {
    c.add('schema', path, 'Expected a UTC timestamp string.');
    return undefined;
  }
  if (!isValidTimestamp(v)) {
    c.add('semantic', path, `Invalid timestamp "${v}": use a real UTC instant like 2026-11-12T09:30:00Z.`);
    return undefined;
  }
  return v;
}

function arr<T>(v: JsonValue | undefined, path: string, c: Collector, item: Shape<T>, maxItems?: number, minItems = 0): T[] | undefined {
  if (!Array.isArray(v)) {
    c.add('schema', path, 'Expected an array.');
    return undefined;
  }
  if (maxItems !== undefined && v.length > maxItems) {
    c.add('limit', path, `Has ${v.length} items; the limit is ${maxItems}. Nothing was truncated.`);
    return undefined;
  }
  if (v.length < minItems) {
    c.add('schema', path, `Needs at least ${minItems} item(s).`);
    return undefined;
  }
  const out: T[] = [];
  let ok = true;
  v.forEach((x, k) => {
    if (c.full) return;
    const r = item(x, `${path}[${k}]`, c);
    if (r === undefined) ok = false;
    else out.push(r);
  });
  return ok ? out : undefined;
}

function uniqueStrings(values: string[], path: string, c: Collector, label: string): boolean {
  const seen = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) {
      c.add('semantic', path, `Duplicate ${label} "${v}".`);
      return false;
    }
    seen.add(v);
  }
  return true;
}

function obj(v: JsonValue | undefined, path: string, c: Collector): JsonObject | undefined {
  if (!isJsonObject(v)) {
    c.add('schema', path, 'Expected an object.');
    return undefined;
  }
  return v;
}

const pathString: Shape<string> = (v, path, c) => {
  const s = str(v, path, c, 1, LIMITS.pathMax);
  if (s === undefined) return undefined;
  const err = checkRelativePath(s);
  if (err) {
    c.add('semantic', path, err);
    return undefined;
  }
  return s;
};

const criterion: Shape<Criterion> = (v, path, c) => {
  const o = obj(v, path, c);
  if (!o || !exactKeys(o, ['id', 'text'], [], path, c)) return undefined;
  const cid = id(o.id, `${path}.id`, c);
  const text = str(o.text, `${path}.text`, c, 1, LIMITS.criterionTextMax, true);
  if (cid === undefined || text === undefined) return undefined;
  return { id: cid, text };
};

const sourceReference: Shape<SourceReference> = (v, path, c) => {
  const o = obj(v, path, c);
  if (!o || !exactKeys(o, ['path', 'note'], [], path, c)) return undefined;
  const p = pathString(o.path, `${path}.path`, c);
  const note = str(o.note, `${path}.note`, c, 0, LIMITS.noteMax);
  if (p === undefined || note === undefined) return undefined;
  return { path: p, note };
};

const inferenceLine: Shape<string> = (v, path, c) => str(v, path, c, 1, LIMITS.inferenceTextMax, true);

const NODE_REQUIRED = ['id', 'kind', 'title', 'description', 'scope', 'workflow', 'contentVersion', 'criteria', 'sourcePaths', 'position'] as const;
const NODE_OPTIONAL = ['implementation', 'discovery', 'confidence', 'inferenceEvidence', 'sourceReferences', 'lastReviewedAt'] as const;

const node: Shape<GraphNode> = (v, path, c) => {
  const o = obj(v, path, c);
  if (!o || !exactKeys(o, NODE_REQUIRED, NODE_OPTIONAL, path, c)) return undefined;
  const nid = id(o.id, `${path}.id`, c);
  const kind = oneOf(o.kind, `${path}.kind`, c, NODE_KINDS);
  const title = str(o.title, `${path}.title`, c, 1, LIMITS.titleMax, true);
  const description = str(o.description, `${path}.description`, c, 0, LIMITS.descriptionMax);
  const scope = oneOf(o.scope, `${path}.scope`, c, SCOPES);
  const workflow = oneOf(o.workflow, `${path}.workflow`, c, WORKFLOWS);
  const contentVersion = int(o.contentVersion, `${path}.contentVersion`, c, 1);
  const criteria = arr(o.criteria, `${path}.criteria`, c, criterion, LIMITS.maxCriteria);
  const sourcePaths = arr(o.sourcePaths, `${path}.sourcePaths`, c, pathString, LIMITS.maxSourcePaths);
  const po = obj(o.position, `${path}.position`, c);
  let position: GraphNode['position'] | undefined;
  if (po && exactKeys(po, ['x', 'y'], [], `${path}.position`, c)) {
    const x = num(po.x, `${path}.position.x`, c, -LIMITS.coordMax, LIMITS.coordMax);
    const y = num(po.y, `${path}.position.y`, c, -LIMITS.coordMax, LIMITS.coordMax);
    if (x !== undefined && y !== undefined) position = { x, y };
  }
  if (
    nid === undefined || kind === undefined || title === undefined || description === undefined ||
    scope === undefined || workflow === undefined || contentVersion === undefined || criteria === undefined ||
    sourcePaths === undefined || position === undefined
  ) {
    return undefined;
  }
  const result: GraphNode = { id: nid, kind, title, description, scope, workflow, contentVersion, criteria, sourcePaths, position };
  let ok = true;
  if (o.implementation !== undefined) {
    const x = oneOf(o.implementation, `${path}.implementation`, c, IMPLEMENTATIONS);
    if (x === undefined) ok = false;
    else result.implementation = x;
  }
  if (o.discovery !== undefined) {
    const x = oneOf(o.discovery, `${path}.discovery`, c, DISCOVERIES);
    if (x === undefined) ok = false;
    else result.discovery = x;
  }
  if (o.confidence !== undefined) {
    const x = oneOf(o.confidence, `${path}.confidence`, c, CONFIDENCES);
    if (x === undefined) ok = false;
    else result.confidence = x;
  }
  if (o.inferenceEvidence !== undefined) {
    const x = arr(o.inferenceEvidence, `${path}.inferenceEvidence`, c, inferenceLine, LIMITS.maxInferenceEvidence);
    if (x === undefined) ok = false;
    else result.inferenceEvidence = x;
  }
  if (o.sourceReferences !== undefined) {
    const x = arr(o.sourceReferences, `${path}.sourceReferences`, c, sourceReference, LIMITS.maxSourceReferences);
    if (x === undefined) ok = false;
    else result.sourceReferences = x;
  }
  if (o.lastReviewedAt !== undefined) {
    const x = timestamp(o.lastReviewedAt, `${path}.lastReviewedAt`, c);
    if (x === undefined) ok = false;
    else result.lastReviewedAt = x;
  }
  return ok ? result : undefined;
};

const edge: Shape<GraphEdge> = (v, path, c) => {
  const o = obj(v, path, c);
  if (!o || !exactKeys(o, ['id', 'type', 'source', 'target'], [], path, c)) return undefined;
  const eid = id(o.id, `${path}.id`, c);
  const type = oneOf(o.type, `${path}.type`, c, EDGE_TYPES);
  const source = id(o.source, `${path}.source`, c);
  const target = id(o.target, `${path}.target`, c);
  if (eid === undefined || type === undefined || source === undefined || target === undefined) return undefined;
  return { id: eid, type, source, target };
};

const idItem: Shape<string> = (v, path, c) => id(v, path, c);

const evidenceItem: Shape<Evidence> = (v, path, c) => {
  const o = obj(v, path, c);
  const keys = ['id', 'nodeId', 'nodeVersion', 'sourceRef', 'criterionIds', 'result', 'method', 'summary', 'artifact', 'recordedAt', 'recordedBy'];
  if (!o || !exactKeys(o, keys, [], path, c)) return undefined;
  const eid = id(o.id, `${path}.id`, c);
  const nodeId = id(o.nodeId, `${path}.nodeId`, c);
  const nodeVersion = int(o.nodeVersion, `${path}.nodeVersion`, c, 1);
  const sourceRef = str(o.sourceRef, `${path}.sourceRef`, c, 1, LIMITS.sourceRefMax, true);
  const criterionIds = arr(o.criterionIds, `${path}.criterionIds`, c, idItem, undefined, 1);
  const result = oneOf(o.result, `${path}.result`, c, ['pass', 'fail'] as const);
  const method = oneOf(o.method, `${path}.method`, c, ['automated', 'manual'] as const);
  const summary = str(o.summary, `${path}.summary`, c, 1, LIMITS.summaryMax, true);
  let artifact: string | null | undefined;
  if (o.artifact === null) artifact = null;
  else artifact = pathString(o.artifact, `${path}.artifact`, c);
  const recordedAt = timestamp(o.recordedAt, `${path}.recordedAt`, c);
  const recordedBy = str(o.recordedBy, `${path}.recordedBy`, c, 1, LIMITS.nameMax, true);
  if (
    eid === undefined || nodeId === undefined || nodeVersion === undefined || sourceRef === undefined ||
    criterionIds === undefined || result === undefined || method === undefined || summary === undefined ||
    artifact === undefined || recordedAt === undefined || recordedBy === undefined
  ) {
    return undefined;
  }
  if (!uniqueStrings(criterionIds, `${path}.criterionIds`, c, 'criterion ID')) return undefined;
  return { id: eid, nodeId, nodeVersion, sourceRef, criterionIds, result, method, summary, artifact, recordedAt, recordedBy };
};

const reviewItem: Shape<Review> = (v, path, c) => {
  const o = obj(v, path, c);
  const keys = ['id', 'nodeId', 'nodeVersion', 'sourceRef', 'evidenceIds', 'decision', 'reviewedBy', 'reviewedAt', 'notes'];
  if (!o || !exactKeys(o, keys, [], path, c)) return undefined;
  const rid = id(o.id, `${path}.id`, c);
  const nodeId = id(o.nodeId, `${path}.nodeId`, c);
  const nodeVersion = int(o.nodeVersion, `${path}.nodeVersion`, c, 1);
  const sourceRef = str(o.sourceRef, `${path}.sourceRef`, c, 1, LIMITS.sourceRefMax, true);
  const evidenceIds = arr(o.evidenceIds, `${path}.evidenceIds`, c, idItem);
  const decision = oneOf(o.decision, `${path}.decision`, c, ['verify', 'reject'] as const);
  const reviewedBy = str(o.reviewedBy, `${path}.reviewedBy`, c, 1, LIMITS.nameMax, true);
  const reviewedAt = timestamp(o.reviewedAt, `${path}.reviewedAt`, c);
  const notes = str(o.notes, `${path}.notes`, c, 1, LIMITS.summaryMax, true);
  if (
    rid === undefined || nodeId === undefined || nodeVersion === undefined || sourceRef === undefined ||
    evidenceIds === undefined || decision === undefined || reviewedBy === undefined || reviewedAt === undefined || notes === undefined
  ) {
    return undefined;
  }
  if (!uniqueStrings(evidenceIds, `${path}.evidenceIds`, c, 'evidence ID')) return undefined;
  return { id: rid, nodeId, nodeVersion, sourceRef, evidenceIds, decision, reviewedBy, reviewedAt, notes };
};

const historyItem: Shape<HistoryEntry> = (v, path, c) => {
  const o = obj(v, path, c);
  const keys = ['id', 'revision', 'actor', 'at', 'reason', 'summary', 'changedNodeIds'];
  if (!o || !exactKeys(o, keys, [], path, c)) return undefined;
  const hid = id(o.id, `${path}.id`, c);
  const revision = int(o.revision, `${path}.revision`, c, 1);
  const actor = str(o.actor, `${path}.actor`, c, 1, LIMITS.nameMax, true);
  const at = timestamp(o.at, `${path}.at`, c);
  const reason = str(o.reason, `${path}.reason`, c, 1, LIMITS.reasonMax, true);
  const summary = str(o.summary, `${path}.summary`, c, 1, LIMITS.historySummaryMax, true);
  const changedNodeIds = arr(o.changedNodeIds, `${path}.changedNodeIds`, c, idItem);
  if (
    hid === undefined || revision === undefined || actor === undefined || at === undefined ||
    reason === undefined || summary === undefined || changedNodeIds === undefined
  ) {
    return undefined;
  }
  if (!uniqueStrings(changedNodeIds, `${path}.changedNodeIds`, c, 'node ID')) return undefined;
  return { id: hid, revision, actor, at, reason, summary, changedNodeIds };
};

const ROOT_KEYS = ['schemaVersion', 'id', 'title', 'revision', 'sourceRef', 'updatedAt', 'viewport', 'nodes', 'edges', 'evidence', 'reviews', 'history'] as const;

export function shapeProject(json: JsonValue): Result<Project> {
  const c = new Collector();
  if (!isJsonObject(json)) {
    return { ok: false, issues: [{ code: 'schema', path: '', message: 'The data block must contain a JSON object.' }] };
  }
  // Version first: an unknown schema is rejected before anything else is interpreted.
  if (json.schemaVersion !== 1) {
    return {
      ok: false,
      issues: [
        {
          code: 'schema',
          path: 'schemaVersion',
          message: `Unsupported schemaVersion ${JSON.stringify(json.schemaVersion ?? null)}; this editor reads schema version 1 only. The file was not changed.`,
        },
      ],
    };
  }
  exactKeys(json, ROOT_KEYS, [], '', c);
  const pid = id(json.id, 'id', c);
  const title = str(json.title, 'title', c, 1, LIMITS.titleMax, true);
  const revision = int(json.revision, 'revision', c, 0);
  const sourceRef = str(json.sourceRef, 'sourceRef', c, 1, LIMITS.sourceRefMax, true);
  const updatedAt = timestamp(json.updatedAt, 'updatedAt', c);
  const vo = obj(json.viewport, 'viewport', c);
  let viewport: Project['viewport'] | undefined;
  if (vo && exactKeys(vo, ['x', 'y', 'zoom'], [], 'viewport', c)) {
    const x = num(vo.x, 'viewport.x', c, -LIMITS.coordMax, LIMITS.coordMax);
    const y = num(vo.y, 'viewport.y', c, -LIMITS.coordMax, LIMITS.coordMax);
    const zoom = num(vo.zoom, 'viewport.zoom', c, LIMITS.zoomMin, LIMITS.zoomMax);
    if (x !== undefined && y !== undefined && zoom !== undefined) viewport = { x, y, zoom };
  }
  const nodes = arr(json.nodes, 'nodes', c, node, LIMITS.maxNodes);
  const edges = arr(json.edges, 'edges', c, edge, LIMITS.maxEdges);
  const evidence = arr(json.evidence, 'evidence', c, evidenceItem);
  const reviews = arr(json.reviews, 'reviews', c, reviewItem);
  const history = arr(json.history, 'history', c, historyItem);
  if (
    c.issues.length > 0 || pid === undefined || title === undefined || revision === undefined || sourceRef === undefined ||
    updatedAt === undefined || viewport === undefined || nodes === undefined || edges === undefined ||
    evidence === undefined || reviews === undefined || history === undefined
  ) {
    return { ok: false, issues: c.issues.length ? c.issues : [{ code: 'schema', path: '', message: 'Invalid project data.' }] };
  }
  return {
    ok: true,
    value: { schemaVersion: 1, id: pid, title, revision, sourceRef, updatedAt, viewport, nodes, edges, evidence, reviews, history },
  };
}

// ---------- semantic validation ----------

function findCycle(nodeIds: string[], adj: Map<string, string[]>): string[] | null {
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  let found: string[] | null = null;
  function visit(u: string): boolean {
    state.set(u, 1);
    stack.push(u);
    for (const v of adj.get(u) ?? []) {
      const s = state.get(v) ?? 0;
      if (s === 1) {
        found = [...stack.slice(stack.indexOf(v)), v];
        return true;
      }
      if (s === 0 && visit(v)) return true;
    }
    stack.pop();
    state.set(u, 2);
    return false;
  }
  for (const id0 of nodeIds) {
    if ((state.get(id0) ?? 0) === 0 && visit(id0)) return found;
  }
  return null;
}

export interface SemanticOptions {
  /**
   * Draft mode: content versions are not yet normalized (applyDraft bumps them), so a
   * definition edit can leave current-version evidence citing a removed criterion. That
   * evidence becomes historical at apply, where the full check runs again.
   */
  draft?: boolean;
}

export function semanticIssues(p: Project, opts: SemanticOptions = {}): Issue[] {
  const c = new Collector();
  const nodeById = new Map<string, GraphNode>();

  // 1. identities
  p.nodes.forEach((n, k) => {
    if (nodeById.has(n.id)) c.add('semantic', `nodes[${k}].id`, `Duplicate node ID "${n.id}".`);
    nodeById.set(n.id, n);
    const crit = new Set<string>();
    n.criteria.forEach((cr, j) => {
      if (crit.has(cr.id)) c.add('semantic', `nodes[${k}].criteria[${j}].id`, `Duplicate criterion ID "${cr.id}" in node "${n.id}".`);
      crit.add(cr.id);
    });
    if (new Set(n.sourcePaths).size !== n.sourcePaths.length) c.add('semantic', `nodes[${k}].sourcePaths`, 'Source paths must be unique.');
    // 2. group rules
    if (n.kind === 'group') {
      if (n.scope !== 'approved') c.add('semantic', `nodes[${k}].scope`, 'Groups must have scope "approved".');
      if (n.workflow !== 'planned') c.add('semantic', `nodes[${k}].workflow`, 'Groups must have workflow "planned"; their status is derived.');
      if (n.criteria.length) c.add('semantic', `nodes[${k}].criteria`, 'Groups cannot have criteria.');
      if (n.sourcePaths.length) c.add('semantic', `nodes[${k}].sourcePaths`, 'Groups cannot have source paths.');
      if (n.implementation !== undefined) c.add('semantic', `nodes[${k}].implementation`, 'Groups cannot have an implementation state.');
    }
  });
  const dupIds = (label: string, items: { id: string }[], path: string) => {
    const seen = new Set<string>();
    items.forEach((x, k) => {
      if (seen.has(x.id)) c.add('semantic', `${path}[${k}].id`, `Duplicate ${label} ID "${x.id}".`);
      seen.add(x.id);
    });
  };
  dupIds('edge', p.edges, 'edges');
  dupIds('evidence', p.evidence, 'evidence');
  dupIds('review', p.reviews, 'reviews');
  dupIds('history', p.history, 'history');

  // 2. relations
  const tuples = new Set<string>();
  const parentOf = new Map<string, string>();
  const containsAdj = new Map<string, string[]>();
  const dependsAdj = new Map<string, string[]>();
  p.edges.forEach((e, k) => {
    const path = `edges[${k}]`;
    const s = nodeById.get(e.source);
    const t = nodeById.get(e.target);
    if (!s) c.add('semantic', `${path}.source`, `Edge "${e.id}" references missing node "${e.source}".`);
    if (!t) c.add('semantic', `${path}.target`, `Edge "${e.id}" references missing node "${e.target}".`);
    if (e.source === e.target) c.add('semantic', path, `Edge "${e.id}" connects a node to itself.`);
    const tuple = `${e.type}|${e.source}|${e.target}`;
    if (tuples.has(tuple)) c.add('semantic', path, `Duplicate ${e.type} relation ${e.source} → ${e.target}.`);
    tuples.add(tuple);
    if (!s || !t) return;
    if (e.type === 'contains') {
      if (s.kind !== 'group') c.add('semantic', path, `Only groups can contain nodes; "${s.id}" is a ${s.kind}.`);
      if (parentOf.has(e.target)) c.add('semantic', path, `Node "${e.target}" has more than one parent group.`);
      parentOf.set(e.target, e.source);
      containsAdj.set(e.source, [...(containsAdj.get(e.source) ?? []), e.target]);
    } else if (e.type === 'depends_on') {
      if (s.kind === 'group' || t.kind === 'group') c.add('semantic', path, 'depends_on relations cannot involve groups.');
      dependsAdj.set(e.source, [...(dependsAdj.get(e.source) ?? []), e.target]);
    } else if (e.source > e.target) {
      c.add('semantic', path, `related edges store the lexicographically smaller ID as source; swap "${e.source}" and "${e.target}".`);
    }
  });
  const ids = p.nodes.map((n) => n.id);
  const cc = findCycle(ids, containsAdj);
  if (cc) c.add('semantic', 'edges', `contains cycle: ${cc.join(' → ')}.`);
  const dc = findCycle(ids, dependsAdj);
  if (dc) c.add('semantic', 'edges', `depends_on cycle: ${dc.join(' → ')}.`);

  // 4. evidence binding
  const evidenceById = new Map<string, Evidence>();
  p.evidence.forEach((ev, k) => {
    const path = `evidence[${k}]`;
    evidenceById.set(ev.id, ev);
    const n = nodeById.get(ev.nodeId);
    if (!n) {
      c.add('semantic', `${path}.nodeId`, `Evidence "${ev.id}" references missing node "${ev.nodeId}".`);
      return;
    }
    if (n.kind === 'group') c.add('semantic', `${path}.nodeId`, 'Groups cannot have evidence.');
    if (ev.nodeVersion > n.contentVersion) {
      c.add('semantic', `${path}.nodeVersion`, `Evidence "${ev.id}" is bound to future version ${ev.nodeVersion} of "${n.id}" (current ${n.contentVersion}).`);
    }
    if (ev.nodeVersion === n.contentVersion && !opts.draft) {
      const cids = new Set(n.criteria.map((x) => x.id));
      ev.criterionIds.forEach((cid, j) => {
        if (!cids.has(cid)) c.add('semantic', `${path}.criterionIds[${j}]`, `Criterion "${cid}" does not exist in the current version of "${n.id}".`);
      });
    }
  });
  p.reviews.forEach((r, k) => {
    const path = `reviews[${k}]`;
    const n = nodeById.get(r.nodeId);
    if (!n) {
      c.add('semantic', `${path}.nodeId`, `Review "${r.id}" references missing node "${r.nodeId}".`);
      return;
    }
    if (n.kind === 'group') c.add('semantic', `${path}.nodeId`, 'Groups cannot have reviews.');
    if (r.nodeVersion > n.contentVersion) c.add('semantic', `${path}.nodeVersion`, `Review "${r.id}" is bound to a future node version.`);
    if (r.decision === 'verify' && r.evidenceIds.length === 0) {
      c.add('semantic', `${path}.evidenceIds`, 'A verify review must reference passing evidence.');
    }
    r.evidenceIds.forEach((eid, j) => {
      const ev = evidenceById.get(eid);
      const ep = `${path}.evidenceIds[${j}]`;
      if (!ev) {
        c.add('semantic', ep, `Review "${r.id}" references missing evidence "${eid}".`);
        return;
      }
      if (ev.nodeId !== r.nodeId || ev.nodeVersion !== r.nodeVersion || ev.sourceRef !== r.sourceRef) {
        c.add('semantic', ep, `Evidence "${eid}" belongs to a different node, version or sourceRef than review "${r.id}".`);
      }
      if (r.decision === 'verify' && ev.result !== 'pass') {
        c.add('semantic', ep, `Verify review "${r.id}" cites failing evidence "${eid}".`);
      }
    });
  });

  // 5. history
  if (p.history.length !== p.revision) {
    c.add('semantic', 'history', `History has ${p.history.length} entries but revision is ${p.revision}; they must be equal.`);
  }
  p.history.forEach((h, k) => {
    if (h.revision !== k + 1) c.add('semantic', `history[${k}].revision`, `Expected revision ${k + 1}, found ${h.revision}.`);
  });
  if (p.history.length > 0 && p.history[p.history.length - 1].at !== p.updatedAt) {
    c.add('semantic', 'updatedAt', 'updatedAt must equal the last history entry time.');
  }
  return c.issues;
}

export function validateProjectJson(json: JsonValue): Result<Project> {
  const shaped = shapeProject(json);
  if (!shaped.ok) return shaped;
  const issues = semanticIssues(shaped.value);
  if (issues.length) return { ok: false, issues };
  return shaped;
}

/** IDs that appeared in history but are no longer present: retired and never reusable. */
export function retiredNodeIds(p: Project): Set<string> {
  const live = new Set(p.nodes.map((n) => n.id));
  const out = new Set<string>();
  for (const h of p.history) for (const nid of h.changedNodeIds) if (!live.has(nid)) out.add(nid);
  return out;
}
