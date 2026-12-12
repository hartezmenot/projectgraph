// Pure classification for files dropped onto (or folder-picked into) the editor.
// The human picks or drops a whole project folder — or the .projectgraph folder itself —
// and the editor finds PROJECT.md / a proposal inside it, instead of hunting through
// the operating system's file picker for a file inside a hidden folder (ADR-027).

export interface DroppedFileInfo {
  name: string;
  /** Path relative to the dropped/picked root, "/" or "\" separated; defaults to name. */
  relativePath?: string;
}

export type DropKind = 'project' | 'proposal';

export interface DropChoice {
  projectIndex: number | null;
  proposalIndex: number | null;
}

function norm(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '');
}

function baseName(p: string): string {
  const parts = norm(p).split('/').filter(Boolean);
  return (parts[parts.length - 1] ?? p).toLowerCase();
}

export function isProposalPath(path: string): boolean {
  const p = norm(path).toLowerCase();
  const base = baseName(p);
  if (base.startsWith('project.proposed') && base.endsWith('.md')) return true;
  const segs = p.split('/');
  return segs.includes('proposals') && base.endsWith('.md') && base.startsWith('project');
}

export function isProjectPath(path: string): boolean {
  return baseName(path) === 'project.md';
}

/** Project score: a real .projectgraph/PROJECT.md beats any stray PROJECT.md. */
function projectScore(path: string): number {
  const p = norm(path).toLowerCase();
  if (p.endsWith('.projectgraph/project.md') || p === '.projectgraph/project.md') return 3;
  if (p.includes('/.projectgraph/')) return 2;
  return 1;
}

/** Proposal score: proposals/PROJECT.proposed.md beats guesses; newest timestamped name wins ties. */
function proposalScore(path: string): number {
  const p = norm(path).toLowerCase();
  if (p.endsWith('proposals/project.proposed.md')) return 3;
  if (p.includes('/proposals/')) return 2;
  return 1;
}

export function classifyDroppedFiles(files: readonly DroppedFileInfo[]): DropChoice {
  let projectIndex: number | null = null;
  let projectBest = -1;
  let proposalIndex: number | null = null;
  let proposalBest = -1;
  let proposalBestName = '';
  files.forEach((f, i) => {
    const path = f.relativePath && f.relativePath.trim() !== '' ? f.relativePath : f.name;
    if (isProjectPath(path)) {
      const s = projectScore(path);
      if (s > projectBest) {
        projectBest = s;
        projectIndex = i;
      }
    } else if (isProposalPath(path)) {
      const s = proposalScore(path);
      const name = baseName(path);
      if (s > proposalBest || (s === proposalBest && name > proposalBestName)) {
        proposalBest = s;
        proposalBestName = name;
        proposalIndex = i;
      }
    }
  });
  return { projectIndex, proposalIndex };
}

/**
 * All proposal files in a dropped/picked set, in path order (chronological for the
 * usual PROJECT.proposed-<timestamp>.md naming). Used to queue proposal reviews
 * one after another instead of silently picking only the newest (ADR-028).
 */
export function proposalQueueIndices(files: readonly DroppedFileInfo[]): number[] {
  return files
    .map((f, i) => ({ i, path: norm(f.relativePath && f.relativePath.trim() !== '' ? f.relativePath : f.name) }))
    .filter((x) => isProposalPath(x.path))
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.i - b.i))
    .map((x) => x.i);
}

/** Identity key for a proposal file seen in a watched folder (ADR-030). */
export function proposalKey(name: string, size: number, lastModified: number): string {
  return `${name}|${size}|${lastModified}`;
}

/** Keys in `scanned` that the watcher has not seen yet (auto-refresh detection). */
export function diffNewKeys(known: ReadonlySet<string>, scanned: readonly string[]): string[] {
  return [...new Set(scanned)].filter((k) => !known.has(k));
}

/** The single file to act on: an authoritative project beats a proposal. */
export function pickDroppedFile(files: readonly DroppedFileInfo[]): { kind: DropKind; index: number } | null {
  const c = classifyDroppedFiles(files);
  if (c.projectIndex != null) return { kind: 'project', index: c.projectIndex };
  if (c.proposalIndex != null) return { kind: 'proposal', index: c.proposalIndex };
  return null;
}
