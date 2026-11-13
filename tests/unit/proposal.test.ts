// AT21 rule coverage (item-level proposal review), SYNTHETIC data.
import { describe, expect, it } from 'vitest';
import { applyDraft } from '../../src/domain/apply';
import { applyProposalSelection, duplicateReason, emptyShellFor, reviewProposal, type ProposalReview } from '../../src/domain/proposal';
import type { Project, ProjectDocument } from '../../src/domain/types';
import { doc, ev, group, leaf, project, rv } from './fixtures';

const AT = '2026-11-12T10:00:00Z';
const ok = <T,>(r: { ok: true; value: T } | { ok: false; issues: unknown }): T => {
  if (!r.ok) throw new Error(JSON.stringify(r.issues));
  return r.value;
};
const keys = (r: ProposalReview) => r.items.map((i) => i.key);
const item = (r: ProposalReview, key: string) => r.items.find((i) => i.key === key)!;
const defaults = (r: ProposalReview) => new Set(r.items.filter((i) => i.selectable && i.defaultSelected).map((i) => i.key));

function baseline(): ProjectDocument {
  // revision 1 baseline with an approved node and a human-reviewed proposed node
  const p: Project = project({
    revision: 1,
    updatedAt: '2026-11-12T05:00:00Z',
    nodes: [
      group('auth'),
      leaf('login', { workflow: 'needs_review' }),
      leaf('profile', { scope: 'proposed', discovery: 'observed', confidence: 'medium', lastReviewedAt: '2026-11-12T05:00:00Z' }),
      leaf('legacy', { scope: 'proposed' }),
      leaf('export', { scope: 'proposed', discovery: 'inferred', confidence: 'low' }),
    ],
    edges: [{ id: 'e1', type: 'contains', source: 'auth', target: 'login' }],
    evidence: [ev('ev-1', 'login')],
    reviews: [rv('rv-1', 'login', ['ev-1'])],
    history: [{ id: 'apply-1', revision: 1, actor: 'Owner', at: '2026-11-12T05:00:00Z', reason: 'adopt', summary: 'initial', changedNodeIds: ['auth', 'login', 'profile', 'legacy', 'export'] }],
  });
  return doc(p);
}

function proposal(b: ProjectDocument, edit: (p: Project) => Project): ProjectDocument {
  return { ...b, project: edit(structuredClone(b.project)) };
}

describe('proposal review', () => {
  const b = baseline();
  const prop = proposal(b, (p) => {
    p.nodes.push(leaf('logout', { scope: 'proposed', discovery: 'observed', confidence: 'high' })); // (a) new
    p.nodes.push(leaf('sign-in', { title: 'Login', scope: 'proposed' })); // (a) duplicate title
    p.nodes = p.nodes.map((n) => (n.id === 'login' ? { ...n, criteria: [{ id: 'c1', text: 'changed' }] } : n)); // (b)
    p.nodes = p.nodes.filter((n) => n.id !== 'legacy'); // (c) omit
    p.nodes = p.nodes.map((n) => (n.id === 'export' ? { ...n, scope: 'approved', confidence: 'medium' } : n)); // (d) promote + refine
    p.nodes = p.nodes.map((n) => (n.id === 'profile' ? { ...n, confidence: 'high' } : n)); // human-reviewed discovery
    p.edges.push({ id: 'e2', type: 'contains', source: 'auth', target: 'logout' });
    p.reviews.push(rv('rv-2', 'login', ['ev-1'])); // (e) agent-added review
    return p;
  });
  const r = ok(reviewProposal(b, b, prop));

  it('lists additions with duplicate detection', () => {
    expect(item(r, 'node-add:logout').defaultSelected).toBe(true);
    const dup = item(r, 'node-add:sign-in');
    expect(dup.conflict).toBe(true);
    expect(dup.flags.join(' ')).toMatch(/Possible duplicate of "Login" \(login\)/);
    expect(dup.defaultSelected).toBe(false);
  });
  it('flags approved definition changes, omissions, scope promotion and reviewed discovery as conflicts', () => {
    expect(item(r, 'field:login:criteria').conflict).toBe(true);
    expect(item(r, 'node-omit:legacy').defaultSelected).toBe(false);
    expect(item(r, 'field:export:scope').conflict).toBe(true);
    expect(item(r, 'field:export:confidence').defaultSelected).toBe(true);
    expect(item(r, 'field:profile:confidence').conflict).toBe(true);
  });
  it('rejects agent-added review records', () => {
    const rej = item(r, 'rejected-rv:rv-2');
    expect(rej.selectable).toBe(false);
  });
  it('edge to a new node requires that node', () => {
    const e = r.items.find((i) => i.kind === 'edge-add')!;
    expect(e.requires).toEqual(['node-add:logout']);
    const sel = new Set([e.key]);
    expect(applyProposalSelection(b, prop, r, sel).ok).toBe(false);
  });
  it('accepted subset enters the draft only; one apply creates one history entry; re-review creates no duplicates', () => {
    const draft = ok(applyProposalSelection(b, prop, r, defaults(r)));
    expect(draft.project.nodes.some((n) => n.id === 'logout')).toBe(true);
    expect(draft.project.nodes.some((n) => n.id === 'sign-in')).toBe(false);
    expect(draft.project.nodes.some((n) => n.id === 'legacy')).toBe(true);
    expect(draft.project.nodes.find((n) => n.id === 'export')!.scope).toBe('proposed');
    expect(draft.project.reviews).toHaveLength(1);
    expect(b.project.nodes.some((n) => n.id === 'logout')).toBe(false); // baseline untouched
    const applied = ok(applyDraft({ base: b, draft, actor: 'Owner', reason: 'Accept adoption items', at: AT }));
    expect(applied.project.revision).toBe(2);
    expect(applied.project.history).toHaveLength(2);
    const again = ok(reviewProposal(applied, applied, prop));
    expect(keys(again)).not.toContain('node-add:logout');
    expect(again.staleBase).toBe(true);
  });
  it('default selection is self-consistent: edges to an unselected (duplicate) node are not preselected (AT19 finding)', () => {
    const b2 = baseline();
    const prop2 = proposal(b2, (p) => {
      p.nodes.push(leaf('sign-in-again', { title: 'Login', scope: 'proposed' })); // duplicate title -> flagged, not preselected
      p.edges.push({ id: 'e-dup', type: 'related', source: 'login', target: 'sign-in-again' });
      return p;
    });
    const r2 = ok(reviewProposal(b2, b2, prop2));
    expect(item(r2, 'node-add:sign-in-again').defaultSelected).toBe(false);
    const edge = r2.items.find((i) => i.kind === 'edge-add' && i.requires.includes('node-add:sign-in-again'))!;
    expect(edge.defaultSelected).toBe(false);
    expect(applyProposalSelection(b2, prop2, r2, defaults(r2)).ok).toBe(true);
  });
  it('refuses a proposal for a different project', () => {
    const other = proposal(b, (p) => ({ ...p, id: 'other-project' }));
    expect(reviewProposal(b, b, other).ok).toBe(false);
  });
  it('first adoption: empty shell base, items become revision 1', () => {
    const first = doc(project({ id: 'adopted', title: 'Adopted repo', nodes: [group('core'), leaf('cli', { scope: 'proposed', implementation: 'present', discovery: 'observed', confidence: 'high' })], edges: [{ id: 'e1', type: 'contains', source: 'core', target: 'cli' }] }), '# Adopted\n\nProposed baseline.\n\n', '\n');
    const shell = emptyShellFor(first.project, AT);
    const rr = ok(reviewProposal(shell, shell, first));
    const draft = ok(applyProposalSelection(shell, first, rr, defaults(rr)));
    expect(draft.prefix).toBe(first.prefix);
    expect(draft.project.nodes).toHaveLength(2);
    expect(draft.project.edges).toHaveLength(1);
    const applied = ok(applyDraft({ base: shell, draft, actor: 'Owner', reason: 'Adopt', at: AT }));
    expect(applied.project.revision).toBe(1);
    expect(applied.project.sourceRef).toBe('unversioned');
  });
});

describe('duplicate detection uses feature identity, not shared files (ADR-023)', () => {
  // One CLI file implements several approved features (the AT19 fixture shape).
  const cli = (id: string, title: string, text: string, extra = {}) =>
    leaf(id, { title, criteria: [{ id: 'c1', text }], sourcePaths: ['src/cli.js', 'src/store.js'], ...extra });
  function cliBase(): ProjectDocument {
    return doc(project({
      revision: 1,
      updatedAt: '2026-11-12T05:00:00Z',
      nodes: [group('commands'), cli('notes-add', 'Add a note', 'Adds a note'), cli('notes-list', 'List notes', 'Lists notes'), cli('notes-delete', 'Delete a note', 'Deletes a note by ID')],
      history: [{ id: 'apply-1', revision: 1, actor: 'Owner', at: '2026-11-12T05:00:00Z', reason: 'adopt', summary: 'initial', changedNodeIds: ['commands', 'notes-add', 'notes-list', 'notes-delete'] }],
    }));
  }

  it('several legitimate features in one file coexist: no conflict, preselected, applied together', () => {
    const b = cliBase();
    const prop = proposal(b, (p) => {
      p.nodes.push(cli('notes-search', 'Search notes', 'Prints notes containing the query', { scope: 'proposed' }));
      p.nodes.push(cli('delete-input-validation', 'Validate the delete argument', 'Rejects a non-numeric ID', { kind: 'task', scope: 'proposed' }));
      return p;
    });
    const r = ok(reviewProposal(b, b, prop));
    for (const key of ['node-add:notes-search', 'node-add:delete-input-validation']) {
      const it = item(r, key);
      expect(it.conflict).toBe(false);
      expect(it.defaultSelected).toBe(true);
      expect(it.flags.join(' ')).not.toMatch(/Possible duplicate/);
      expect(it.flags.join(' ')).toMatch(/Shares source files with .*notes-add.*not a conflict/);
    }
    const draft = ok(applyProposalSelection(b, prop, r, defaults(r)));
    const applied = ok(applyDraft({ base: b, draft, actor: 'Owner', reason: 'Accept new commands', at: AT }));
    expect(applied.project.nodes.filter((n) => n.sourcePaths.includes('src/cli.js'))).toHaveLength(5);
  });

  it('real duplicates are still flagged and deselected', () => {
    const b = cliBase();
    const prop = proposal(b, (p) => {
      p.nodes.push(cli('list-all', 'List stored notes', 'Prints every note', { scope: 'proposed' })); // similar title + shared file
      p.nodes.push(leaf('remove-note', { title: 'Remove note', criteria: [{ id: 'x', text: 'Deletes a note by ID.' }], scope: 'proposed' })); // same criteria, other files
      p.nodes.push(leaf('add-notes', { title: 'Add notes', scope: 'proposed' })); // nearly identical title, no files
      return p;
    });
    const r = ok(reviewProposal(b, b, prop));
    expect(item(r, 'node-add:list-all').flags.join(' ')).toMatch(/Possible duplicate of "List notes" \(notes-list\): similar title and shared source files/);
    expect(item(r, 'node-add:remove-note').flags.join(' ')).toMatch(/\(notes-delete\): identical acceptance criteria/);
    expect(item(r, 'node-add:add-notes').flags.join(' ')).toMatch(/\(notes-add\): nearly identical title/);
    for (const k of ['node-add:list-all', 'node-add:remove-note', 'node-add:add-notes']) {
      expect(item(r, k).conflict).toBe(true);
      expect(item(r, k).defaultSelected).toBe(false);
    }
  });

  it('shared files never weaken approved-node protection', () => {
    const b = cliBase();
    const prop = proposal(b, (p) => {
      const d = p.nodes.find((n) => n.id === 'notes-delete')!;
      d.criteria = [...d.criteria, { id: 'c2', text: 'Rejects a non-numeric ID' }];
      return p;
    });
    const r = ok(reviewProposal(b, b, prop));
    const ch = item(r, 'field:notes-delete:criteria');
    expect(ch.conflict).toBe(true);
    expect(ch.defaultSelected).toBe(false);
  });

  it('duplicateReason: kinds and unrelated titles', () => {
    expect(duplicateReason(group('settings'), leaf('settings-page', { title: 'Settings' }))).toBeNull();
    expect(duplicateReason(leaf('a', { title: 'Search notes', sourcePaths: ['src/cli.js'] }), leaf('b', { title: 'Find notes', sourcePaths: ['src/cli.js'] }))).toBeNull();
    expect(duplicateReason(leaf('a', { title: 'Logout' }), leaf('b', { title: 'log-out!' }))).toBeNull(); // different normalized tokens
    expect(duplicateReason(leaf('a', { title: 'Log out' }), leaf('b', { title: 'log  OUT' }))).toBe('same title');
  });
});

describe('narrative line endings', () => {
  it('a CRLF/LF-only narrative difference is not offered as a replacement', () => {
    const b = doc(project({ revision: 0 }), '# Title\r\n\r\nNotes kept by the user.\r\n', '\r\n');
    const prop = { ...b, prefix: '# Title\n\nNotes kept by the user.\n', suffix: '\n', project: { ...b.project, nodes: [leaf('x', { scope: 'proposed' })] } };
    const r = ok(reviewProposal(b, b, prop));
    expect(keys(r).filter((k) => k.startsWith('narrative'))).toEqual([]);
    const changed = { ...prop, prefix: '# Title\n\nDifferent text.\n' };
    expect(keys(ok(reviewProposal(b, b, changed)))).toContain('narrative-prefix');
  });
});
