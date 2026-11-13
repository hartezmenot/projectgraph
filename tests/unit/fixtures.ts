// SYNTHETIC test fixtures. Evidence and reviews here are invented for testing the
// status rules; they are not evidence about any real implementation.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serializeDocument } from '../../src/document/envelope';
import type { Evidence, GraphNode, Project, ProjectDocument, Review } from '../../src/domain/types';

export const SAMPLE_PATH = join(process.cwd(), 'examples', 'sample-project', '.projectgraph', 'PROJECT.md');
export const sampleText = (): string => readFileSync(SAMPLE_PATH, 'utf8');

export function leaf(id: string, extra: Partial<GraphNode> = {}): GraphNode {
  return {
    id,
    kind: 'feature',
    title: id[0].toUpperCase() + id.slice(1),
    description: '',
    scope: 'approved',
    workflow: 'planned',
    contentVersion: 1,
    criteria: [{ id: 'c1', text: `${id} works` }],
    sourcePaths: [],
    position: { x: 0, y: 0 },
    ...extra,
  };
}

export function group(id: string, extra: Partial<GraphNode> = {}): GraphNode {
  return { ...leaf(id), kind: 'group', criteria: [], scope: 'approved', workflow: 'planned', ...extra };
}

export function project(extra: Partial<Project> = {}): Project {
  return {
    schemaVersion: 1,
    id: 'demo-project',
    title: 'Demo',
    revision: 0,
    sourceRef: 'abc1234',
    updatedAt: '2026-11-12T00:00:00Z',
    viewport: { x: 0, y: 0, zoom: 1 },
    nodes: [],
    edges: [],
    evidence: [],
    reviews: [],
    history: [],
    ...extra,
  };
}

export function doc(p: Project, prefix = '# Demo\n\n', suffix = '\n'): ProjectDocument {
  return { prefix, suffix, project: p };
}

export function text(p: Project, prefix = '# Demo\n\n', suffix = '\n'): string {
  return serializeDocument(prefix, suffix, p);
}

export function ev(id: string, nodeId: string, extra: Partial<Evidence> = {}): Evidence {
  return {
    id,
    nodeId,
    nodeVersion: 1,
    sourceRef: 'abc1234',
    criterionIds: ['c1'],
    result: 'pass',
    method: 'automated',
    summary: 'SYNTHETIC: ran `npm test`, expected pass, observed pass.',
    artifact: null,
    recordedAt: '2026-11-12T01:00:00Z',
    recordedBy: 'test-fixture',
    ...extra,
  };
}

export function rv(id: string, nodeId: string, evidenceIds: string[], extra: Partial<Review> = {}): Review {
  return {
    id,
    nodeId,
    nodeVersion: 1,
    sourceRef: 'abc1234',
    evidenceIds,
    decision: 'verify',
    reviewedBy: 'Synthetic Reviewer',
    reviewedAt: '2026-11-12T02:00:00Z',
    notes: 'SYNTHETIC review for status tests.',
    ...extra,
  };
}

/** A verified single leaf: approved, needs_review, passing evidence, current verify review. */
export function verifiedLeafProject(): Project {
  return project({
    nodes: [leaf('login', { workflow: 'needs_review' })],
    evidence: [ev('ev-1', 'login')],
    reviews: [rv('rv-1', 'login', ['ev-1'])],
  });
}
