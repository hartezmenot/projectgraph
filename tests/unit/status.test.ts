// AT08–AT10 rule coverage with SYNTHETIC fixtures.
import { describe, expect, it } from 'vitest';
import { deriveStatuses, projectCounts } from '../../src/domain/status';
import type { Project } from '../../src/domain/types';
import { ev, group, leaf, project, rv, verifiedLeafProject } from './fixtures';

const status = (p: Project, id: string) => deriveStatuses(p).get(id)!.display;

describe('AT08 no false green', () => {
  it('complete predicate is Verified', () => {
    expect(status(verifiedLeafProject(), 'login')).toBe('verified');
  });
  it('each missing predicate prevents Verified', () => {
    const base = verifiedLeafProject();
    const variants: [string, Project][] = [
      ['planned', { ...base, nodes: [{ ...base.nodes[0], workflow: 'planned' }] }],
      ['in_progress', { ...base, nodes: [{ ...base.nodes[0], workflow: 'in_progress' }] }],
      ['no evidence', { ...base, evidence: [], reviews: [] }],
      ['evidence, no review', { ...base, reviews: [] }],
      ['unversioned', { ...base, sourceRef: 'unversioned', evidence: [ev('ev-1', 'login', { sourceRef: 'unversioned' })], reviews: [rv('rv-1', 'login', ['ev-1'], { sourceRef: 'unversioned' })] }],
      ['no criteria', { ...base, nodes: [{ ...base.nodes[0], criteria: [] }], evidence: [], reviews: [] }],
      ['proposed', { ...base, nodes: [{ ...base.nodes[0], scope: 'proposed' }] }],
      ['implementation present only', project({ nodes: [leaf('login', { workflow: 'needs_review', implementation: 'present', discovery: 'observed', confidence: 'high' })] })],
    ];
    for (const [name, p] of variants) expect([name, status(p, 'login')]).not.toEqual([name, 'verified']);
  });
});

describe('AT09 freshness and failure', () => {
  it('sourceRef change makes the review stale', () => {
    const p = { ...verifiedLeafProject(), sourceRef: 'def5678' };
    const s = deriveStatuses(p).get('login')!;
    expect(s.display).toBe('needs_review');
    expect(s.staleReview).toBe(true);
  });
  it('version bump makes the review stale', () => {
    const p = verifiedLeafProject();
    expect(status({ ...p, nodes: [{ ...p.nodes[0], contentVersion: 2 }] }, 'login')).toBe('needs_review');
  });
  it('newer failing evidence → Failed; newer passing → Needs review until fresh review', () => {
    const p = verifiedLeafProject();
    const failed = { ...p, evidence: [...p.evidence, ev('ev-2', 'login', { result: 'fail' })] };
    expect(status(failed, 'login')).toBe('failed');
    const passedAgain = { ...failed, evidence: [...failed.evidence, ev('ev-3', 'login')] };
    expect(status(passedAgain, 'login')).toBe('needs_review');
    const reviewed = { ...passedAgain, reviews: [...passedAgain.reviews, rv('rv-2', 'login', ['ev-3'])] };
    expect(status(reviewed, 'login')).toBe('verified');
  });
  it('a newer reject prevents an older verify from resurfacing', () => {
    const p = verifiedLeafProject();
    const rejected = { ...p, reviews: [...p.reviews, rv('rv-2', 'login', [], { decision: 'reject', notes: 'Not convincing.' })] };
    const s = deriveStatuses(rejected).get('login')!;
    expect(s.display).toBe('needs_review');
    expect(s.freshReject).toBe(true);
  });
  it('workflow back to in_progress cannot stay Verified', () => {
    const p = verifiedLeafProject();
    expect(status({ ...p, nodes: [{ ...p.nodes[0], workflow: 'in_progress' }] }, 'login')).not.toBe('verified');
  });
});

describe('AT10 dependencies and groups', () => {
  function graph(sessionVerified: boolean): Project {
    return project({
      nodes: [
        group('settings'),
        leaf('login', { workflow: 'needs_review' }),
        leaf('logout'),
        leaf('session', { workflow: sessionVerified ? 'needs_review' : 'planned' }),
      ],
      edges: [
        { id: 'e1', type: 'contains', source: 'settings', target: 'login' },
        { id: 'e2', type: 'contains', source: 'settings', target: 'logout' },
        { id: 'e3', type: 'depends_on', source: 'login', target: 'session' },
      ],
      evidence: [ev('ev-1', 'login'), ev('ev-2', 'session')],
      reviews: [rv('rv-1', 'login', ['ev-1']), rv('rv-2', 'session', ['ev-2'])],
    });
  }
  it('dependent stays Blocked until the prerequisite verifies', () => {
    const s = deriveStatuses(graph(false));
    expect(s.get('login')!.display).toBe('blocked');
    expect(s.get('login')!.blockers).toEqual(['Session']);
    expect(deriveStatuses(graph(true)).get('login')!.display).toBe('verified');
  });
  it('failing prerequisite blocks immediately', () => {
    const g = graph(true);
    g.evidence.push(ev('ev-3', 'session', { result: 'fail' }));
    expect(status(g, 'login')).toBe('blocked');
  });
  it('group with one verified and one planned approved leaf is not green', () => {
    const s = deriveStatuses(graph(true)).get('settings')!;
    expect(s.display).toBe('planned');
    expect(s.counts!.approvedVerified).toBe(1);
    expect(s.counts!.approvedTotal).toBe(2);
  });
  it('proposed child prevents green; deferred child excluded from denominator', () => {
    const p = project({
      nodes: [group('g'), leaf('a', { workflow: 'needs_review' }), leaf('b', { scope: 'deferred' })],
      edges: [{ id: 'e1', type: 'contains', source: 'g', target: 'a' }, { id: 'e2', type: 'contains', source: 'g', target: 'b' }],
      evidence: [ev('ev-1', 'a')],
      reviews: [rv('rv-1', 'a', ['ev-1'])],
    });
    const s = deriveStatuses(p).get('g')!;
    expect(s.display).toBe('verified');
    expect(s.counts!.deferred).toBe(1);
    const withProposed = { ...p, nodes: [...p.nodes, leaf('c', { scope: 'proposed' })], edges: [...p.edges, { id: 'e3', type: 'contains' as const, source: 'g', target: 'c' }] };
    expect(deriveStatuses(withProposed).get('g')!.display).toBe('needs_review');
  });
  it('empty group is never complete; nested groups count distinct leaves', () => {
    const p = project({
      nodes: [group('outer'), group('inner'), group('empty'), leaf('a')],
      edges: [{ id: 'e1', type: 'contains', source: 'outer', target: 'inner' }, { id: 'e2', type: 'contains', source: 'inner', target: 'a' }],
    });
    const s = deriveStatuses(p);
    expect(s.get('empty')!.display).toBe('empty');
    expect(s.get('outer')!.counts!.approvedTotal).toBe(1);
    const totals = projectCounts(p, s);
    expect(totals.leaves).toBe(1);
    expect(totals.ungrouped).toBe(0);
  });
});
