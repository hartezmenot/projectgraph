import { describe, expect, it } from 'vitest';
import { serializeDocument } from '../../src/document/envelope';
import { loadDocumentText } from '../../src/document/load';
import { applyDraft } from '../../src/domain/apply';
import { compareCandidate } from '../../src/domain/compare';
import { diffDocuments } from '../../src/domain/diff';
import { deriveStatuses } from '../../src/domain/status';
import type { ProjectDocument } from '../../src/domain/types';
import { addEdge, addEvidence, addNode, deleteEdge, deleteNode, freePosition, moveNode, updateNode } from '../../src/state/edits';
import { doc, group, leaf, project, verifiedLeafProject } from './fixtures';

const AT = '2026-11-12T10:00:00Z';
const apply = (base: ProjectDocument, draft: ProjectDocument, at = AT) => applyDraft({ base, draft, actor: 'Owner', reason: 'Test change', at });
const ok = <T,>(r: { ok: true; value: T } | { ok: false; issues: unknown }): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.issues));
  return r.value;
};

describe('apply', () => {
  it('AT02 slice: create, edit, apply, export, reimport identically', () => {
    let p = project({ sourceRef: 'unversioned' });
    p = ok(addNode(null, p, { id: 'settings', kind: 'group', title: 'Settings', position: { x: 0, y: 0 } }));
    p = ok(addNode(null, p, { id: 'logout', kind: 'feature', title: 'Logout', position: { x: 0, y: 0 } }));
    p = ok(updateNode(p, 'logout', { criteria: [{ id: 'session-cleared', text: 'Session cleared' }], scope: 'approved' }));
    p = ok(addEdge(p, 'contains', 'settings', 'logout'));
    p = moveNode(p, 'logout', 420, 180);
    p = { ...p, viewport: { x: 20, y: 30, zoom: 1.2 } };
    const base = doc(project({ sourceRef: 'unversioned' }));
    const applied = ok(apply(base, doc(p, base.prefix, base.suffix)));
    expect(applied.project.revision).toBe(1);
    expect(applied.project.history).toHaveLength(1);
    expect(applied.project.updatedAt).toBe(AT);
    const exported = serializeDocument(applied.prefix, applied.suffix, applied.project);
    const re = ok(loadDocumentText(exported));
    expect(re.project).toEqual(applied.project);
    expect(re.project.nodes.find((n) => n.id === 'logout')!.position).toEqual({ x: 420, y: 180 });
    expect(re.project.viewport).toEqual({ x: 20, y: 30, zoom: 1.2 });
    expect(serializeDocument(re.prefix, re.suffix, re.project)).toBe(exported);
    expect(exported).not.toMatch(/"selected"|"measured"|"dragging"/);
  });

  it('rejects missing actor/reason and no-op apply without changing anything', () => {
    const base = doc(project({ nodes: [leaf('a')] }));
    expect(applyDraft({ base, draft: base, actor: 'x', reason: 'y', at: AT }).ok).toBe(false);
    const draft = doc(moveNode(base.project, 'a', 5, 5));
    expect(applyDraft({ base, draft, actor: ' ', reason: 'y', at: AT }).ok).toBe(false);
    expect(applyDraft({ base, draft, actor: 'x', reason: '', at: AT }).ok).toBe(false);
    expect(base.project.revision).toBe(0);
  });

  it('AT09: definition changes bump contentVersion exactly once; layout/related/contains do not', () => {
    const base = doc(verifiedLeafProject());
    const titleChanged = ok(apply(base, doc(ok(updateNode(base.project, 'login', { title: 'Sign in' })))));
    expect(titleChanged.project.nodes[0].contentVersion).toBe(2);
    expect(deriveStatuses(titleChanged.project).get('login')!.display).not.toBe('verified');
    const moved = ok(apply(base, doc(moveNode(base.project, 'login', 99, 99))));
    expect(moved.project.nodes[0].contentVersion).toBe(1);
    expect(deriveStatuses(moved.project).get('login')!.display).toBe('verified');
    const multi = ok(updateNode(ok(updateNode(base.project, 'login', { title: 'A' })), 'login', { description: 'B' }));
    expect(ok(apply(base, doc(multi))).project.nodes[0].contentVersion).toBe(2);
  });

  it('removing a prerequisite increments the dependent version (AT06)', () => {
    let p = project({ nodes: [leaf('a'), leaf('b')] });
    p = ok(addEdge(p, 'depends_on', 'a', 'b'));
    const base = ok(apply(doc(project({ nodes: [leaf('a'), leaf('b')] })), doc(p)));
    const edgeId = base.project.edges[0].id;
    const after = ok(apply(base, doc(ok(deleteEdge(base.project, edgeId)))));
    expect(after.project.nodes.find((n) => n.id === 'a')!.contentVersion).toBe(base.project.nodes.find((n) => n.id === 'a')!.contentVersion + 1);
    expect(after.project.nodes.find((n) => n.id === 'b')!.contentVersion).toBe(1);
  });

  it('rejects cycles, duplicates and group prerequisites at edit time', () => {
    let p = project({ nodes: [group('g'), leaf('a'), leaf('b')] });
    p = ok(addEdge(p, 'depends_on', 'a', 'b'));
    expect(addEdge(p, 'depends_on', 'b', 'a').ok).toBe(false);
    expect(addEdge(p, 'depends_on', 'a', 'b').ok).toBe(false);
    expect(addEdge(p, 'depends_on', 'a', 'g').ok).toBe(false);
    const rel = ok(addEdge(p, 'related', 'b', 'a'));
    const e = rel.edges.find((x) => x.type === 'related')!;
    expect([e.source, e.target]).toEqual(['a', 'b']);
  });

  it('AT05: deleting a node removes incident records; deleted IDs are retired', () => {
    const base = doc(verifiedLeafProject());
    const deleted = ok(apply(base, doc(ok(deleteNode(base.project, 'login')))));
    expect(deleted.project.evidence).toHaveLength(0);
    expect(deleted.project.reviews).toHaveLength(0);
    expect(deleted.project.history[0].changedNodeIds).toContain('login');
    expect(addNode(deleted.project, deleted.project, { id: 'login', kind: 'feature', title: 'Again', position: { x: 0, y: 0 } }).ok).toBe(false);
  });

  it('deleting a group keeps children as roots', () => {
    const p = project({ nodes: [group('g'), leaf('a')], edges: [{ id: 'e', type: 'contains', source: 'g', target: 'a' }] });
    const r = ok(deleteNode(p, 'g'));
    expect(r.nodes.map((n) => n.id)).toEqual(['a']);
    expect(r.edges).toHaveLength(0);
  });

  it('evidence entry is refused while the definition has unapplied edits (AT11)', () => {
    const base = verifiedLeafProject();
    const edited = ok(updateNode(base, 'login', { title: 'Changed' }));
    const r = addEvidence(base, edited, 'login', { criterionIds: ['c1'], result: 'pass', method: 'manual', summary: 's', artifact: '', recordedAt: AT, recordedBy: 'me' });
    expect(r.ok).toBe(false);
  });

  it('diff lists criteria removal as destructive and AT13 comparison flags divergence', () => {
    const base = doc(verifiedLeafProject());
    const draft = doc(ok(updateNode(base.project, 'login', { criteria: [] })));
    const d = diffDocuments(base, draft);
    expect(d.items.some((i) => i.destructive && /REMOVED c1/.test(i.text))).toBe(true);
    const applied = ok(apply(base, draft));
    // removing a criterion is a definition change: v2, old evidence kept as historical
    expect(applied.project.nodes[0].contentVersion).toBe(2);
    expect(applied.project.evidence).toHaveLength(1);
    expect(deriveStatuses(applied.project).get('login')!.display).not.toBe('verified');
    // the committed form is still strictly validated
    const stale = { ...applied.project, nodes: [{ ...applied.project.nodes[0], contentVersion: 1 }] };
    expect(loadDocumentText(serializeDocument(applied.prefix, applied.suffix, stale)).ok).toBe(false);
    // same revision, different content
    const fake = { ...applied, project: { ...applied.project, revision: 0, history: [], updatedAt: base.project.updatedAt } };
    expect(compareCandidate(applied, base).kind).toBe('diverged');
    expect(compareCandidate(applied, applied).kind).toBe('same');
    expect(compareCandidate(base, applied).kind).toBe('update');
    expect(compareCandidate(base, { ...fake, project: { ...fake.project, title: 'Other' } }).kind).toBe('diverged');
    expect(compareCandidate(base, { ...applied, project: { ...applied.project, id: 'other' } }).kind).toBe('switch');
  });

  it('AT20: discovery metadata changes do not bump contentVersion; mark-reviewed sets apply time', () => {
    const base = doc(verifiedLeafProject());
    const draft = doc(ok(updateNode(base.project, 'login', { implementation: 'present', discovery: 'inferred', confidence: 'low', inferenceEvidence: ['a', 'b'], sourceReferences: [{ path: 'src/a.ts', note: '' }] })));
    const applied = ok(applyDraft({ base, draft, actor: 'Owner', reason: 'r', at: AT, markReviewed: new Set(['login']) }));
    const n = applied.project.nodes[0];
    expect(n.contentVersion).toBe(1);
    expect(n.lastReviewedAt).toBe(AT);
    expect(deriveStatuses(applied.project).get('login')!.display).toBe('verified');
  });

  it('new nodes are placed in a free slot instead of on top of existing nodes', () => {
    const start = { x: 320.4, y: 200 };
    let p = project();
    const placed: { x: number; y: number }[] = [];
    for (const id of ['a', 'b', 'c']) {
      const pos = freePosition(p, start);
      placed.push(pos);
      p = ok(addNode(null, p, { id, kind: 'feature', title: id, position: pos }));
    }
    expect(placed[0]).toEqual({ x: 320, y: 200 });
    expect(new Set(placed.map((q) => `${q.x},${q.y}`)).size).toBe(3);
    for (let i = 0; i < placed.length; i++)
      for (let j = i + 1; j < placed.length; j++)
        expect(Math.abs(placed[i].x - placed[j].x) >= 260 || Math.abs(placed[i].y - placed[j].y) >= 130).toBe(true);
  });
});

describe('AT18 byte limit at apply', () => {
  it('an apply whose document would exceed 2 MiB fails before committing; the baseline is untouched', () => {
    const nodes = Array.from({ length: 200 }, (_, i) => leaf(`n${String(i).padStart(3, '0')}`, { description: 'd'.repeat(9_500) }));
    const base = doc(project({ nodes }));
    expect(serializeDocument(base.prefix, base.suffix, base.project).length).toBeLessThan(2_097_152);
    let p = base.project;
    for (const n of nodes) p = ok(updateNode(p, n.id, { description: 'D'.repeat(10_000) }));
    const r = apply(base, doc(p));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0].message).toMatch(/over the 2 MiB limit\. Nothing was applied\./);
    expect(base.project.revision).toBe(0);
    expect(base.project.nodes[0].description).toBe('d'.repeat(9_500));
  });
});
