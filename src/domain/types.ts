// Authoritative domain model for schema version 1 (contract edition 1.1).
// React Flow types never leak into this module.

export const SCHEMA_VERSION = 1 as const;

export type NodeKind = 'group' | 'feature' | 'task';
export type Scope = 'proposed' | 'approved' | 'deferred';
export type Workflow = 'planned' | 'in_progress' | 'blocked' | 'needs_review' | 'failed';
export type EdgeType = 'contains' | 'depends_on' | 'related';
export type EvidenceResult = 'pass' | 'fail';
export type EvidenceMethod = 'automated' | 'manual';
export type ReviewDecision = 'verify' | 'reject';

// ADR-016 optional discovery metadata
export type Implementation = 'unknown' | 'absent' | 'partial' | 'present';
export type Discovery = 'documented' | 'observed' | 'inferred' | 'undocumented' | 'missing' | 'planned';
export type Confidence = 'high' | 'medium' | 'low';

export const NODE_KINDS: readonly NodeKind[] = ['group', 'feature', 'task'];
export const SCOPES: readonly Scope[] = ['proposed', 'approved', 'deferred'];
export const WORKFLOWS: readonly Workflow[] = ['planned', 'in_progress', 'blocked', 'needs_review', 'failed'];
export const EDGE_TYPES: readonly EdgeType[] = ['contains', 'depends_on', 'related'];
export const IMPLEMENTATIONS: readonly Implementation[] = ['unknown', 'absent', 'partial', 'present'];
export const DISCOVERIES: readonly Discovery[] = ['documented', 'observed', 'inferred', 'undocumented', 'missing', 'planned'];
export const CONFIDENCES: readonly Confidence[] = ['high', 'medium', 'low'];

export interface Position {
  x: number;
  y: number;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface Criterion {
  id: string;
  text: string;
}

export interface SourceReference {
  path: string;
  note: string;
}

export interface GraphNode {
  id: string;
  kind: NodeKind;
  title: string;
  description: string;
  scope: Scope;
  workflow: Workflow;
  contentVersion: number;
  criteria: Criterion[];
  sourcePaths: string[];
  position: Position;
  implementation?: Implementation;
  discovery?: Discovery;
  confidence?: Confidence;
  inferenceEvidence?: string[];
  sourceReferences?: SourceReference[];
  lastReviewedAt?: string;
}

export interface GraphEdge {
  id: string;
  type: EdgeType;
  source: string;
  target: string;
}

export interface Evidence {
  id: string;
  nodeId: string;
  nodeVersion: number;
  sourceRef: string;
  criterionIds: string[];
  result: EvidenceResult;
  method: EvidenceMethod;
  summary: string;
  artifact: string | null;
  recordedAt: string;
  recordedBy: string;
}

export interface Review {
  id: string;
  nodeId: string;
  nodeVersion: number;
  sourceRef: string;
  evidenceIds: string[];
  decision: ReviewDecision;
  reviewedBy: string;
  reviewedAt: string;
  notes: string;
}

export interface HistoryEntry {
  id: string;
  revision: number;
  actor: string;
  at: string;
  reason: string;
  summary: string;
  changedNodeIds: string[];
}

export interface Project {
  schemaVersion: 1;
  id: string;
  title: string;
  revision: number;
  sourceRef: string;
  updatedAt: string;
  viewport: Viewport;
  nodes: GraphNode[];
  edges: GraphEdge[];
  evidence: Evidence[];
  reviews: Review[];
  history: HistoryEntry[];
}

/** A parsed PROJECT.md: narrative around the managed block plus the data. */
export interface ProjectDocument {
  /** Text before the start marker line, byte-for-byte (line endings preserved, BOM removed). */
  prefix: string;
  /** Text after the end marker line, including the end marker's own line terminator. */
  suffix: string;
  project: Project;
}

export const LIMITS = {
  maxBytes: 2_097_152,
  maxNodes: 200,
  maxEdges: 400,
  maxCriteria: 50,
  maxSourcePaths: 50,
  maxInferenceEvidence: 20,
  maxSourceReferences: 50,
  titleMax: 120,
  descriptionMax: 10_000,
  criterionTextMax: 2_000,
  pathMax: 500,
  noteMax: 500,
  inferenceTextMax: 2_000,
  sourceRefMax: 200,
  nameMax: 120,
  summaryMax: 10_000,
  reasonMax: 2_000,
  historySummaryMax: 20_000,
  coordMax: 1_000_000,
  zoomMin: 0.1,
  zoomMax: 4,
} as const;

export const ID_PATTERN = /^[a-z][a-z0-9-]{0,63}$/;
export const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
export const START_MARKER = '<!-- projectgraph:data:start -->';
export const END_MARKER = '<!-- projectgraph:data:end -->';
export const UNVERSIONED = 'unversioned';

export function isLeaf(node: GraphNode): boolean {
  return node.kind !== 'group';
}
