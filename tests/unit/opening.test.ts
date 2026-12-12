// ADR-027 opening paths: embedded openable copies, dropped/picked folders,
// and remembered-name prefill. Pure logic only; browser drag/drop itself is AT24.
import { describe, expect, it } from 'vitest';
import { decodeEmbeddedMeta, decodeEmbeddedPayload } from '../../src/platform/embedded';
import { classifyDroppedFiles, diffNewKeys, isProjectPath, isProposalPath, pickDroppedFile, proposalKey, proposalQueueIndices } from '../../src/platform/dropFiles';
import { layoutPreviewTiles, previewLinks } from '../../src/platform/groupPreview';
import { hasActivity, parseAgentActivity } from '../../src/platform/agentActivity';
import { parseScreenPreview } from '../../src/platform/screenPreview';
import { appendDecisionNote, isOptionApproved, optionGroupsOf } from '../../src/platform/options';
import { getRememberedName, rememberName } from '../../src/platform/rememberedName';
import { formatAgentRequest, formatBrainstormRequest, formatNodeForChat } from '../../src/platform/clipboardText';
import { approveProposedDescendants, approveProposedLeaves, proposedLeaves } from '../../src/state/edits';
import { group, leaf, project } from './fixtures';

describe('embedded payload (openable copy)', () => {
  it('stock editor payload "null" opens nothing', () => {
    expect(decodeEmbeddedPayload('null')).toBeNull();
    expect(decodeEmbeddedPayload('')).toBeNull();
    expect(decodeEmbeddedPayload(null)).toBeNull();
    expect(decodeEmbeddedPayload(undefined)).toBeNull();
  });

  it('round-trips a PROJECT.md through JSON encoding with "<" escaped', () => {
    const md = '# P\n\n<!-- projectgraph:data:start -->\n```json\n{"schemaVersion":1}\n```\n<!-- projectgraph:data:end -->\n\nText with </script> and $& inside.\n';
    const payload = JSON.stringify(md).replace(/</g, '\\u003c');
    expect(payload).not.toContain('</script>');
    expect(decodeEmbeddedPayload(payload)).toBe(md);
  });

  it('decodes the generation stamp and rejects junk', () => {
    expect(decodeEmbeddedMeta('null')).toBeNull();
    expect(decodeEmbeddedMeta('{"generatedAt":"2026-12-11T14:36:39Z","projectId":"featherstream","revision":16,"sourceRef":"abc"}')).toEqual({
      generatedAt: '2026-12-11T14:36:39Z',
      projectId: 'featherstream',
      revision: 16,
      sourceRef: 'abc',
    });
    expect(decodeEmbeddedMeta('not json')).toBeNull();
    expect(decodeEmbeddedMeta('[1,2]')).toBeNull();
    expect(decodeEmbeddedMeta('{"revision":"16","extra":true}')).toEqual({}); // wrong types dropped, no crash
  });

  it('tolerates a raw unencoded payload', () => {
    const md = '# Raw\n<!-- projectgraph:data:start -->\n';
    expect(decodeEmbeddedPayload(md)).toBe(md);
  });

  it('rejects malformed JSON-string payloads instead of guessing', () => {
    expect(decodeEmbeddedPayload('"unterminated')).toBeNull();
    expect(decodeEmbeddedPayload('123')).toBe('123'); // raw fallback: editor validation rejects it visibly
  });
});

describe('dropped/picked folder classification', () => {
  it('finds .projectgraph/PROJECT.md inside a picked project folder', () => {
    const files = [
      { name: 'README.md', relativePath: 'myapp/README.md' },
      { name: 'PROJECT.md', relativePath: 'myapp/.projectgraph/PROJECT.md' },
      { name: 'index.ts', relativePath: 'myapp/src/index.ts' },
    ];
    expect(classifyDroppedFiles(files).projectIndex).toBe(1);
    expect(pickDroppedFile(files)).toEqual({ kind: 'project', index: 1 });
  });

  it('finds PROJECT.md when the .projectgraph folder itself is picked', () => {
    const files = [{ name: 'PROJECT.md', relativePath: '.projectgraph/PROJECT.md' }];
    expect(pickDroppedFile(files)).toEqual({ kind: 'project', index: 0 });
  });

  it('prefers the real .projectgraph/PROJECT.md over a stray PROJECT.md', () => {
    const files = [
      { name: 'PROJECT.md', relativePath: 'docs/PROJECT.md' },
      { name: 'PROJECT.md', relativePath: 'app/.projectgraph/PROJECT.md' },
    ];
    expect(classifyDroppedFiles(files).projectIndex).toBe(1);
  });

  it('routes a dropped proposal to proposal review, newest timestamped wins', () => {
    const files = [
      { name: 'PROJECT.proposed-20261101T000000Z.md', relativePath: 'app/.projectgraph/proposals/PROJECT.proposed-20261101T000000Z.md' },
      { name: 'PROJECT.proposed-20261201T000000Z.md', relativePath: 'app/.projectgraph/proposals/PROJECT.proposed-20261201T000000Z.md' },
    ];
    expect(pickDroppedFile(files)).toEqual({ kind: 'proposal', index: 1 });
  });

  it('an authoritative project beats a proposal when both are dropped', () => {
    const files = [
      { name: 'PROJECT.proposed.md', relativePath: 'app/.projectgraph/proposals/PROJECT.proposed.md' },
      { name: 'PROJECT.md', relativePath: 'app/.projectgraph/PROJECT.md' },
    ];
    expect(pickDroppedFile(files)).toEqual({ kind: 'project', index: 1 });
  });

  it('folder with neither returns null (editor explains instead of guessing)', () => {
    expect(pickDroppedFile([{ name: 'a.txt', relativePath: 'x/a.txt' }])).toBeNull();
    expect(isProjectPath('a/b/PROJECT.md')).toBe(true);
    expect(isProjectPath('a/b/project.md')).toBe(true);
    expect(isProposalPath('a/proposals/PROJECT.proposed.md')).toBe(true);
    expect(isProposalPath('a/PROJECT.md')).toBe(false);
  });
});

describe('bulk scope approval (ADR-028)', () => {
  it('approves every proposed leaf in the draft and leaves groups/deferred untouched', () => {
    const p = project({
      nodes: [
        group('auth'),
        leaf('login', { scope: 'proposed' }),
        leaf('logout', { scope: 'proposed' }),
        leaf('session'), // approved already
        leaf('legacy', { scope: 'deferred' }),
      ],
    });
    expect(proposedLeaves(p).map((n) => n.id)).toEqual(['login', 'logout']);
    const r = approveProposedLeaves(p);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const scope = Object.fromEntries(r.value.nodes.map((n) => [n.id, n.scope]));
    expect(scope).toMatchObject({ auth: 'approved', login: 'approved', logout: 'approved', session: 'approved', legacy: 'deferred' });
    // definitions unchanged: no contentVersion bump from scope alone
    expect(r.value.nodes.find((n) => n.id === 'login')?.contentVersion).toBe(1);
  });
});

describe('copy node for chat (ADR-028)', () => {
  it('formats a self-contained brief with relations and an instruction slot', () => {
    const p = project({
      nodes: [group('settings'), leaf('login', { scope: 'proposed', workflow: 'needs_review', sourcePaths: ['src/auth/login.ts'] }), leaf('session')],
      edges: [
        { id: 'e1', type: 'contains', source: 'settings', target: 'login' },
        { id: 'e2', type: 'depends_on', source: 'login', target: 'session' },
      ],
    });
    const text = formatNodeForChat(p, 'login');
    expect(text).toContain('"Login" (login)');
    expect(text).toContain('Scope: proposed (awaiting human approval)');
    expect(text).toContain('- c1: login works');
    expect(text).toContain('src/auth/login.ts');
    expect(text).toContain('Contained in: Settings (settings)');
    expect(text).toContain('Depends on (must be verified first): Session (session)');
    expect(text).toContain('Instruction for the agent:');
    expect(text).toContain('do not recreate');
  });

  it('proposal queue orders multiple proposals by path', () => {
    const files = [
      { name: 'PROJECT.proposed-b.md', relativePath: 'p/PROJECT.proposed-b.md' },
      { name: 'PROJECT.md', relativePath: 'p/PROJECT.md' },
      { name: 'PROJECT.proposed-a.md', relativePath: 'p/PROJECT.proposed-a.md' },
    ];
    expect(proposalQueueIndices(files)).toEqual([2, 0]);
  });
});

describe('ask-the-agent request + per-group approve (ADR-033)', () => {
  it('formatAgentRequest carries the instruction, brief, and graph-first rule', () => {
    const p = project({ nodes: [leaf('login', { scope: 'proposed' })] });
    const text = formatAgentRequest(p, 'login', 'Wire this to Backup; do not recreate a dashboard.');
    expect(text).toContain('# Agent request — "Login" (login)');
    expect(text).toContain('Wire this to Backup; do not recreate a dashboard.');
    expect(text).toContain('Change the GRAPH FIRST');
    expect(text).toContain('Do not implement code changes');
    expect(text).toContain('agent-requests/done/');
  });

  it('approveProposedDescendants approves only proposed leaves under the group (nested)', () => {
    const p = project({
      nodes: [
        group('auth'),
        group('secure'),
        leaf('login', { scope: 'proposed' }),
        leaf('other', { scope: 'proposed' }),
      ],
      edges: [
        { id: 'e1', type: 'contains', source: 'auth', target: 'secure' },
        { id: 'e2', type: 'contains', source: 'secure', target: 'login' },
      ],
    });
    const r = approveProposedDescendants(p, 'auth');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.nodes.find((n) => n.id === 'login')?.scope).toBe('approved');
    expect(r.value.nodes.find((n) => n.id === 'other')?.scope).toBe('proposed');
  });
});

describe('proposal watcher diff + group preview layout (ADR-030)', () => {
  it('diffNewKeys returns only unseen proposal keys, deduped', () => {
    const known = new Set([proposalKey('PROJECT.proposed-a.md', 10, 1)]);
    const scanned = [proposalKey('PROJECT.proposed-a.md', 10, 1), proposalKey('PROJECT.proposed-b.md', 20, 2), proposalKey('PROJECT.proposed-b.md', 20, 2)];
    expect(diffNewKeys(known, scanned)).toEqual([proposalKey('PROJECT.proposed-b.md', 20, 2)]);
  });

  it('layoutPreviewTiles grids deterministically and previewLinks keeps only in-group depends/related', () => {
    const layout = layoutPreviewTiles([
      { id: 'login', title: 'Login', kind: 'feature', display: 'planned', detail: '1 criteria' },
      { id: 'logout', title: 'Logout', kind: 'feature', display: 'blocked', detail: '1 criteria' },
      { id: 'backup', title: 'Backup', kind: 'task', display: 'proposed', detail: '0 criteria' },
    ]);
    expect(layout.tiles.map((t) => [t.x, t.y])).toEqual([
      [0, 0],
      [180, 0],
      [0, 54],
    ]);
    const links = previewLinks(layout.tiles, [
      { id: 'e1', type: 'depends_on', source: 'logout', target: 'login' },
      { id: 'e2', type: 'contains', source: 'settings', target: 'login' },
      { id: 'e3', type: 'related', source: 'login', target: 'outside' },
    ]);
    expect(links).toEqual([{ id: 'e1', type: 'depends_on', x1: 180 + 86, y1: 46, x2: 86, y2: 0 }]);
  });
});

describe('agent activity parsing (ADR-034)', () => {
  it('parses the documented line format incl. touched list and drift', () => {
    const a = parseAgentActivity([
      '# Agent activity',
      'Updated: 2026-12-11T15:30:00Z',
      'Status: implementing',
      'Node: auth-login',
      'Step: Wiring token refresh',
      'Touched: src/auth/login.ts, `tests/auth.test.ts`',
      'Drift: none',
      'Next: Add failure-path test',
    ].join('\n'));
    expect(a).toMatchObject({
      updated: '2026-12-11T15:30:00Z',
      status: 'implementing',
      nodeId: 'auth-login',
      step: 'Wiring token refresh',
      drift: 'none',
      next: 'Add failure-path test',
    });
    expect(a.touched).toEqual(['src/auth/login.ts', 'tests/auth.test.ts']);
    expect(hasActivity(a)).toBe(true);
  });

  it('ignores prose, handles lists/bold, and reports empty for junk', () => {
    expect(hasActivity(parseAgentActivity('no keys here\n- just a bullet'))).toBe(false);
    const a = parseAgentActivity('- **Touched:** [src/a.ts, src/b.ts]\n- **Node:** login (feature)');
    expect(a.touched).toEqual(['src/a.ts', 'src/b.ts']);
    expect(a.nodeId).toBe('login');
  });
});

describe('screen preview spec parsing (ADR-035)', () => {
  it('parses a pg-preview fence, clamps geometry, and drops invalid nodeIds', () => {
    const desc = [
      'Home screen.',
      '',
      '```pg-preview',
      JSON.stringify({
        title: 'Studio home',
        width: 99999,
        height: 600,
        activeId: 'tab-stream',
        elements: [
          { id: 'tab-stream', label: 'Stream', kind: 'tab', x: -5, y: 64, w: 150, h: 36, nodeId: 'stream-ui' },
          { id: 'tab-stream', label: 'Duplicate', kind: 'tab', x: 0, y: 0, w: 10, h: 10 },
          { id: 'bad', label: 'Bad node', kind: 'button', x: 10, y: 120, w: 100, h: 40, nodeId: 'NOT VALID!' },
          { id: 'weird', label: 'Mystery', kind: 'hologram', x: 10, y: 180, w: 100, h: 40 },
        ],
      }),
      '```',
    ].join('\n');
    const spec = parseScreenPreview(desc);
    expect(spec?.title).toBe('Studio home');
    expect(spec?.width).toBe(1200); // clamped
    expect(spec?.activeId).toBe('tab-stream');
    expect(spec?.elements.map((e) => e.id)).toEqual(['tab-stream', 'bad', 'weird']);
    expect(spec?.elements[0]).toMatchObject({ x: 0, kind: 'tab', nodeId: 'stream-ui' });
    expect(spec?.elements[1].nodeId).toBeUndefined();
    expect(spec?.elements[2].kind).toBe('panel'); // unknown kind falls back
  });

  it('returns null without a fence or with broken JSON (never renders author markup)', () => {
    expect(parseScreenPreview('plain description')).toBeNull();
    expect(parseScreenPreview('```pg-preview\n{broken\n```')).toBeNull();
    expect(parseScreenPreview('<svg onload="alert(1)"></svg>')).toBeNull();
  });
});

describe('brainstorm options helpers (ADR-036)', () => {
  it('finds Option groups, derives picked state, appends decision notes', () => {
    const p = project({
      nodes: [group('foundation'), group('option-a', { title: 'Option A — File bridge' }), group('option-b', { title: 'Option B — Server' }), leaf('a1', { scope: 'approved' }), leaf('b1', { scope: 'proposed' })],
      edges: [
        { id: 'e1', type: 'contains', source: 'option-a', target: 'a1' },
        { id: 'e2', type: 'contains', source: 'option-b', target: 'b1' },
      ],
    });
    const opts = optionGroupsOf(p);
    expect(opts.map((o) => o.group.id)).toEqual(['option-a', 'option-b']);
    expect(isOptionApproved(opts[0])).toBe(true);
    expect(isOptionApproved(opts[1])).toBe(false);
    expect(appendDecisionNote('Choose one.', '- Option A: liked it')).toBe('Choose one.\n- Option A: liked it');
    expect(appendDecisionNote('', '- Option A: liked it')).toBe('- Option A: liked it');
  });
});

describe('brainstorm note request (ADR-039)', () => {
  it('formats a no-node brainstorm prompt with graph-first option instructions', () => {
    const text = formatBrainstormRequest(null, 'I want a profile page. Start with Settings first.');
    expect(text).toContain('# Brainstorm request');
    expect(text).toContain('I want a profile page. Start with Settings first.');
    expect(text).toContain('settle this request as 2+ options');
    expect(text).toContain('User\'s prompt:');
    const withProject = formatBrainstormRequest({ id: 'p', title: 'P', revision: 3, sourceRef: 'abc' }, 'Hi', { id: 'login', title: 'Login' });
    expect(withProject).toContain('revision 3');
    expect(withProject).toContain('Login (login)');
  });
});

describe('remembered name (prefill only, never graph data)', () => {
  it('remembers the last trimmed name and ignores blanks', () => {
    rememberName('  Ada Lovelace  ');
    expect(getRememberedName()).toBe('Ada Lovelace');
    rememberName('   ');
    expect(getRememberedName()).toBe('Ada Lovelace');
  });
});
