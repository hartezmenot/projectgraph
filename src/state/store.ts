import { documentsEqual } from '../domain/compare';
import { nowUtc } from '../domain/revision';
import type { Project, ProjectDocument, Viewport } from '../domain/types';

export type ExportState = 'from-file' | 'unexported' | 'requested';

export interface AppState {
  base: ProjectDocument | null;
  draft: ProjectDocument | null;
  markReviewed: ReadonlySet<string>;
  exportState: ExportState;
  /** True while the open document came from this file's embedded snapshot (ADR-027). */
  embedded: boolean;
  /** increments whenever a different document is loaded, to reset view state */
  loadCounter: number;
  selectedId: string | null;
  notice: string | null;
}

export const initialState: AppState = {
  base: null,
  draft: null,
  markReviewed: new Set(),
  exportState: 'from-file',
  embedded: false,
  loadCounter: 0,
  selectedId: null,
  notice: null,
};

export type Action =
  | { type: 'load'; doc: ProjectDocument; exportState: ExportState; notice?: string; embedded?: boolean }
  | { type: 'load-with-draft'; base: ProjectDocument; draft: ProjectDocument; exportState: ExportState; notice?: string }
  | { type: 'set-draft'; draft: ProjectDocument }
  | { type: 'set-project'; project: Project }
  | { type: 'set-viewport'; viewport: Viewport }
  | { type: 'toggle-mark-reviewed'; nodeId: string }
  | { type: 'discard' }
  | { type: 'applied'; doc: ProjectDocument }
  | { type: 'export-requested' }
  | { type: 'select'; id: string | null }
  | { type: 'notice'; notice: string | null }
  | { type: 'close' };

export function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'load':
      return { ...s, base: a.doc, draft: a.doc, markReviewed: new Set(), exportState: a.exportState, embedded: a.embedded ?? false, loadCounter: s.loadCounter + 1, selectedId: null, notice: a.notice ?? null };
    case 'load-with-draft':
      return { ...s, base: a.base, draft: a.draft, markReviewed: new Set(), exportState: a.exportState, embedded: false, loadCounter: s.loadCounter + 1, selectedId: null, notice: a.notice ?? null };
    case 'set-draft':
      return { ...s, draft: a.draft };
    case 'set-project':
      return s.draft ? { ...s, draft: { ...s.draft, project: a.project } } : s;
    case 'set-viewport': {
      if (!s.draft) return s;
      const v = s.draft.project.viewport;
      if (v.x === a.viewport.x && v.y === a.viewport.y && v.zoom === a.viewport.zoom) return s;
      return { ...s, draft: { ...s.draft, project: { ...s.draft.project, viewport: a.viewport } } };
    }
    case 'toggle-mark-reviewed': {
      const m = new Set(s.markReviewed);
      if (m.has(a.nodeId)) m.delete(a.nodeId);
      else m.add(a.nodeId);
      return { ...s, markReviewed: m };
    }
    case 'discard':
      return { ...s, draft: s.base, markReviewed: new Set(), loadCounter: s.loadCounter + 1, notice: 'Draft discarded; the applied baseline is restored.' };
    case 'applied':
      return { ...s, base: a.doc, draft: a.doc, markReviewed: new Set(), exportState: 'unexported', notice: `Applied revision ${a.doc.project.revision}. Download PROJECT.md to keep it.` };
    case 'export-requested':
      return { ...s, exportState: 'requested', notice: 'Download requested — place the file in your project folder (.projectgraph/PROJECT.md). If your browser renamed it (e.g. "PROJECT (1).md"), rename it to PROJECT.md.' };
    case 'select':
      return { ...s, selectedId: a.id };
    case 'notice':
      return { ...s, notice: a.notice };
    case 'close':
      return { ...initialState, loadCounter: s.loadCounter + 1 };
    default:
      return s;
  }
}

export function isDirty(s: AppState): boolean {
  if (!s.base || !s.draft) return false;
  return s.markReviewed.size > 0 || !documentsEqual(s.base, s.draft);
}

export function hasUnexportedWork(s: AppState): boolean {
  return !!s.base && (isDirty(s) || s.exportState === 'unexported');
}

export function newProjectDocument(id: string, title: string): ProjectDocument {
  const at = nowUtc();
  return {
    prefix: `# ${title}\n\nDescribe the project goal, constraints, and links here. This text is preserved around the data block.\n\n`,
    suffix: '\n\n## Working notes\n\nKeep HANDOFF.md, CONTINUATION.md and DECISIONS.md beside this file.\n',
    project: {
      schemaVersion: 1,
      id,
      title,
      revision: 0,
      sourceRef: 'unversioned',
      updatedAt: at,
      viewport: { x: 0, y: 0, zoom: 1 },
      nodes: [],
      edges: [],
      evidence: [],
      reviews: [],
      history: [],
    },
  };
}
