import { serializeProjectJson } from '../document/envelope';
import { definitionChanges } from './revision';
import type { ProjectDocument } from './types';

export type CandidateKind = 'new' | 'switch' | 'same' | 'update' | 'diverged';

export interface CandidateComparison {
  kind: CandidateKind;
  warnings: string[];
}

export function documentsEqual(a: ProjectDocument, b: ProjectDocument): boolean {
  return a.prefix === b.prefix && a.suffix === b.suffix && serializeProjectJson(a.project) === serializeProjectJson(b.project);
}

/** Compare an explicitly reimported, already-validated candidate with the open baseline. Never merges. */
export function compareCandidate(base: ProjectDocument | null, cand: ProjectDocument): CandidateComparison {
  if (!base) return { kind: 'new', warnings: [] };
  const a = base.project;
  const b = cand.project;
  if (a.id !== b.id) {
    return { kind: 'switch', warnings: [`Different project ID: open "${a.id}", candidate "${b.id}". Opening it switches projects; nodes are not compared.`] };
  }
  if (documentsEqual(base, cand)) return { kind: 'same', warnings: [] };

  const w: string[] = [];
  if (b.revision === a.revision) w.push(`Candidate has the same revision (${b.revision}) as the open project but different content.`);
  if (b.revision < a.revision) w.push(`Candidate revision ${b.revision} is LOWER than the open revision ${a.revision}; replacing would discard later applied work.`);

  const histPrefix = a.history.every((h, k) => b.history[k] && JSON.stringify(serializeHist(h)) === JSON.stringify(serializeHist(b.history[k])));
  if (!histPrefix) w.push('Candidate history does not contain the open project history unchanged (lost or revised history).');

  const bEv = new Map(b.evidence.map((e) => [e.id, e]));
  const candNodes = new Set(b.nodes.map((n) => n.id));
  for (const e of a.evidence) {
    const x = bEv.get(e.id);
    if (!x && candNodes.has(e.nodeId)) w.push(`Evidence ${e.id} is missing from the candidate.`);
    else if (x && JSON.stringify(x) !== JSON.stringify(e)) w.push(`Evidence ${e.id} was altered in the candidate.`);
  }
  const bRv = new Map(b.reviews.map((r) => [r.id, r]));
  for (const r of a.reviews) {
    const x = bRv.get(r.id);
    if (!x && candNodes.has(r.nodeId)) w.push(`Review ${r.id} is missing from the candidate.`);
    else if (x && JSON.stringify(x) !== JSON.stringify(r)) w.push(`Review ${r.id} was altered in the candidate.`);
  }

  const jump = b.revision - a.revision;
  const bById = new Map(b.nodes.map((n) => [n.id, n]));
  for (const o of a.nodes) {
    const n = bById.get(o.id);
    if (!n) continue;
    const changes = definitionChanges(a, o, b, n);
    if (changes.length === 0 && n.contentVersion !== o.contentVersion) {
      w.push(`${o.id}: contentVersion changed (${o.contentVersion} → ${n.contentVersion}) without a definition change.`);
    } else if (changes.length > 0) {
      if (jump === 1 && n.contentVersion !== o.contentVersion + 1) {
        w.push(`${o.id}: definition changed (${changes.join(', ')}) but contentVersion is ${n.contentVersion}, expected ${o.contentVersion + 1}.`);
      } else if (jump > 1 && n.contentVersion <= o.contentVersion) {
        w.push(`${o.id}: definition changed (${changes.join(', ')}) without a contentVersion increase.`);
      }
    }
  }
  if (jump > 1) w.push(`Candidate is ${jump} revisions ahead; intermediate definitions cannot be reconstructed from summary history.`);

  return { kind: w.length ? 'diverged' : 'update', warnings: w };
}

function serializeHist(h: { id: string; revision: number; actor: string; at: string; reason: string; summary: string; changedNodeIds: string[] }) {
  return [h.id, h.revision, h.actor, h.at, h.reason, h.summary, h.changedNodeIds];
}
