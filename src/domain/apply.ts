import { serializeDocument, serializeProjectJson, utf8ByteLength, type Issue, type Result } from '../document/envelope';
import { diffDocuments, diffSummaryText } from './diff';
import { parseStrictJson } from './json';
import { normalizeVersions } from './revision';
import { LIMITS, type Project, type ProjectDocument } from './types';
import { retiredNodeIds, validateProjectJson } from './validate';

export interface ApplyInput {
  base: ProjectDocument;
  draft: ProjectDocument;
  actor: string;
  reason: string;
  /** UTC timestamp, YYYY-MM-DDTHH:mm:ssZ */
  at: string;
  markReviewed?: ReadonlySet<string>;
}

/**
 * The single commit path: validate atomically, normalize content versions,
 * append exactly one history entry, increment revision once.
 * Any error returns issues and leaves the caller's baseline untouched.
 */
export function applyDraft(input: ApplyInput): Result<ProjectDocument> {
  const { base, draft, at } = input;
  const actor = input.actor.trim();
  const reason = input.reason.trim();
  const markReviewed = input.markReviewed ?? new Set<string>();
  const issues: Issue[] = [];
  if (!actor) issues.push({ code: 'semantic', path: 'actor', message: 'Enter your name as the person applying this change.' });
  if (actor.length > LIMITS.nameMax) issues.push({ code: 'limit', path: 'actor', message: `Name exceeds ${LIMITS.nameMax} characters.` });
  if (!reason) issues.push({ code: 'semantic', path: 'reason', message: 'Enter why this change is being applied.' });
  if (reason.length > LIMITS.reasonMax) issues.push({ code: 'limit', path: 'reason', message: `Reason exceeds ${LIMITS.reasonMax} characters.` });
  if (draft.project.id !== base.project.id) issues.push({ code: 'semantic', path: 'id', message: 'The project ID cannot change.' });

  const retired = retiredNodeIds(base.project);
  const baseIds = new Set(base.project.nodes.map((n) => n.id));
  for (const n of draft.project.nodes) {
    if (!baseIds.has(n.id) && retired.has(n.id)) {
      issues.push({ code: 'semantic', path: `nodes.${n.id}`, message: `ID "${n.id}" belonged to a deleted node and is retired; choose another ID.` });
    }
  }

  const diff = diffDocuments(base, draft, markReviewed);
  if (diff.empty) issues.push({ code: 'semantic', path: '', message: 'There are no changes to apply.' });
  if (issues.length) return { ok: false, issues };

  const normalized = normalizeVersions(base.project, draft.project);
  const revision = base.project.revision + 1;
  const historyIds = new Set(base.project.history.map((h) => h.id));
  let hid = `apply-${revision}`;
  for (let k = 2; historyIds.has(hid); k++) hid = `apply-${revision}-${k}`;

  const next: Project = {
    ...normalized,
    revision,
    updatedAt: at,
    nodes: normalized.nodes.map((n) => (markReviewed.has(n.id) ? { ...n, lastReviewedAt: at } : n)),
    history: [
      ...base.project.history,
      {
        id: hid,
        revision,
        actor,
        at,
        reason,
        summary: diffSummaryText(diff),
        changedNodeIds: diff.changedNodeIds,
      },
    ],
  };

  // Re-validate the exact serialized form so the committed baseline is always importable.
  const json = serializeProjectJson(next);
  const checked = validateProjectJson(parseStrictJson(json));
  if (!checked.ok) return checked;
  const text = serializeDocument(draft.prefix, draft.suffix, checked.value);
  const bytes = utf8ByteLength(text);
  if (bytes > LIMITS.maxBytes) {
    return {
      ok: false,
      issues: [{ code: 'size', path: '', message: `The applied document would be ${bytes.toLocaleString('en-US')} bytes, over the 2 MiB limit. Nothing was applied.` }],
    };
  }
  return { ok: true, value: { prefix: draft.prefix, suffix: draft.suffix, project: checked.value } };
}
