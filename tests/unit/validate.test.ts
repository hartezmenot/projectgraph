import { describe, expect, it } from 'vitest';
import { loadDocumentText } from '../../src/document/load';
import { projectToOrderedJson } from '../../src/document/envelope';
import { checkRelativePath, isValidTimestamp } from '../../src/domain/validate';
import type { Project } from '../../src/domain/types';
import { ev, group, leaf, project, rv, text } from './fixtures';

const load = (p: Project) => loadDocumentText(text(p));

function loadRaw(obj: unknown) {
  return loadDocumentText(`# t\n<!-- projectgraph:data:start -->\n\`\`\`json\n${JSON.stringify(obj, null, 2)}\n\`\`\`\n<!-- projectgraph:data:end -->\n`);
}

function expectReject(p: Project, pattern: RegExp) {
  const r = load(p);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.issues.map((i) => `${i.path} ${i.message}`).join('\n')).toMatch(pattern);
}

const valid = () =>
  project({
    nodes: [group('settings'), leaf('login'), leaf('logout'), leaf('session')],
    edges: [
      { id: 'e1', type: 'contains', source: 'settings', target: 'login' },
      { id: 'e2', type: 'depends_on', source: 'login', target: 'session' },
      { id: 'e3', type: 'related', source: 'login', target: 'logout' },
    ],
  });

describe('valid documents', () => {
  it('accepts a valid project', () => {
    expect(load(valid()).ok).toBe(true);
  });
  it('accepts edition-1.1 discovery fields', () => {
    const p = valid();
    p.nodes[1] = {
      ...p.nodes[1],
      implementation: 'present',
      discovery: 'observed',
      confidence: 'medium',
      inferenceEvidence: ['route /login in src/routes.ts'],
      sourceReferences: [{ path: 'src/routes.ts', note: 'route table' }],
      lastReviewedAt: '2026-11-12T03:00:00Z',
    };
    expect(load(p).ok).toBe(true);
  });
});

describe('AT04 rejection matrix', () => {
  it('unknown schemaVersion', () => {
    const r = loadRaw({ ...projectToOrderedJson(valid()), schemaVersion: 2 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].message).toMatch(/Unsupported schemaVersion 2/);
  });
  it('unknown field at root and node level', () => {
    const o = projectToOrderedJson(valid()) as Record<string, unknown>;
    expect(loadRaw({ ...o, extra: 1 }).ok).toBe(false);
    const nodes = (o.nodes as Record<string, unknown>[]).map((n, k) => (k === 0 ? { ...n, color: 'red' } : n));
    expect(loadRaw({ ...o, nodes }).ok).toBe(false);
  });
  it('wrong primitive type', () => {
    const o = projectToOrderedJson(valid()) as Record<string, unknown>;
    expect(loadRaw({ ...o, revision: '0' }).ok).toBe(false);
  });
  it('duplicate node, edge, criterion IDs', () => {
    const p = valid();
    expectReject({ ...p, nodes: [...p.nodes, leaf('login')] }, /Duplicate node ID/);
    expectReject({ ...p, edges: [...p.edges, { id: 'e1', type: 'related', source: 'logout', target: 'session' }] }, /Duplicate edge ID/);
    expectReject({ ...p, nodes: [leaf('x', { criteria: [{ id: 'c1', text: 'a' }, { id: 'c1', text: 'b' }] })], edges: [] }, /Duplicate criterion/);
  });
  it('dangling endpoint, self-edge, duplicate relation', () => {
    const p = valid();
    expectReject({ ...p, edges: [{ id: 'x', type: 'related', source: 'login', target: 'nope' }] }, /missing node/);
    expectReject({ ...p, edges: [{ id: 'x', type: 'related', source: 'login', target: 'login' }] }, /itself/);
    expectReject({ ...p, edges: [...p.edges, { id: 'e9', type: 'depends_on', source: 'login', target: 'session' }] }, /Duplicate depends_on/);
  });
  it('contains cycle, multiple parents, depends_on cycle', () => {
    const base = project({ nodes: [group('a'), group('b'), leaf('x'), leaf('y')] });
    expectReject({ ...base, edges: [{ id: 'e1', type: 'contains', source: 'a', target: 'b' }, { id: 'e2', type: 'contains', source: 'b', target: 'a' }] }, /contains cycle/);
    expectReject({ ...base, edges: [{ id: 'e1', type: 'contains', source: 'a', target: 'x' }, { id: 'e2', type: 'contains', source: 'b', target: 'x' }] }, /more than one parent/);
    expectReject({ ...base, edges: [{ id: 'e1', type: 'depends_on', source: 'x', target: 'y' }, { id: 'e2', type: 'depends_on', source: 'y', target: 'x' }] }, /depends_on cycle/);
  });
  it('depends_on with group, contains from leaf', () => {
    const base = project({ nodes: [group('g'), leaf('x'), leaf('y')] });
    expectReject({ ...base, edges: [{ id: 'e1', type: 'depends_on', source: 'x', target: 'g' }] }, /cannot involve groups/);
    expectReject({ ...base, edges: [{ id: 'e1', type: 'contains', source: 'x', target: 'y' }] }, /Only groups can contain/);
  });
  it('noncanonical related ordering', () => {
    expectReject({ ...valid(), edges: [{ id: 'e3', type: 'related', source: 'logout', target: 'login' }] }, /lexicographically smaller/);
  });
  it('future nodeVersion and cross-node evidence in review', () => {
    const p = project({ nodes: [leaf('a'), leaf('b')] });
    expectReject({ ...p, evidence: [ev('ev-1', 'a', { nodeVersion: 2 })] }, /future version/);
    expectReject({ ...p, evidence: [ev('ev-1', 'a')], reviews: [rv('rv-1', 'b', ['ev-1'])] }, /different node/);
  });
  it('verify review citing failing evidence or no evidence', () => {
    const p = project({ nodes: [leaf('a')] });
    expectReject({ ...p, evidence: [ev('ev-1', 'a', { result: 'fail' })], reviews: [rv('rv-1', 'a', ['ev-1'])] }, /failing evidence/);
    expectReject({ ...p, reviews: [rv('rv-1', 'a', [])] }, /must reference passing evidence/);
  });
  it('invalid date, blank title, path traversal, URL path', () => {
    expectReject(project({ updatedAt: '2026-02-30T00:00:00Z' }), /Invalid timestamp/);
    expectReject(project({ nodes: [leaf('a', { title: '   ' })] }), /blank/);
    expectReject(project({ nodes: [leaf('a', { sourcePaths: ['../etc/passwd'] })] }), /segments/);
    expectReject(project({ nodes: [leaf('a', { sourcePaths: ['https://x.test/a'] })] }), /URL/);
  });
  it('wrong history sequence and tail timestamp', () => {
    const h = { id: 'h1', revision: 1, actor: 'A', at: '2026-11-12T05:00:00Z', reason: 'r', summary: 's', changedNodeIds: [] };
    expectReject(project({ revision: 1, history: [{ ...h, revision: 2 }], updatedAt: h.at }), /Expected revision 1/);
    expectReject(project({ revision: 1, history: [h] }), /updatedAt must equal/);
    expectReject(project({ revision: 2, history: [h], updatedAt: h.at }), /revision is 2/);
  });
  it('over 200 nodes or 400 edges', () => {
    const nodes = Array.from({ length: 201 }, (_, k) => leaf(`n${k}`));
    expectReject(project({ nodes }), /limit is 200/);
  });
  it('group rule violations', () => {
    expectReject(project({ nodes: [group('g', { scope: 'proposed' })] }), /Groups must have scope/);
    expectReject(project({ nodes: [group('g', { implementation: 'present' })] }), /Groups cannot have an implementation/);
  });
  it('AT20: invalid discovery values', () => {
    expectReject(project({ nodes: [leaf('a', { discovery: 'verified' as never })] }), /Expected one of/);
    expectReject(project({ nodes: [leaf('a', { inferenceEvidence: Array.from({ length: 21 }, () => 'x') })] }), /limit is 20/);
    expectReject(project({ nodes: [leaf('a', { sourceReferences: [{ path: '../x', note: '' }] })] }), /segments/);
  });
});

describe('primitives', () => {
  it('timestamps', () => {
    expect(isValidTimestamp('2024-02-29T23:59:59Z')).toBe(true);
    expect(isValidTimestamp('2025-02-29T00:00:00Z')).toBe(false);
    expect(isValidTimestamp('2026-11-12T24:00:00Z')).toBe(false);
    expect(isValidTimestamp('2026-11-12T10:00:00+01:00')).toBe(false);
  });
  it('relative paths', () => {
    expect(checkRelativePath('src/a b/ü.ts')).toBeNull();
    for (const bad of ['/abs', 'C:/x', 'a\\b', 'a//b', './a', 'a/..', 'file:x', 'a/']) expect(checkRelativePath(bad)).not.toBeNull();
  });
});
