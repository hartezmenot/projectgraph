import { describe, expect, it } from 'vitest';
import { createContinuationSnapshot, createHandoff, escapeInline, quoteBlock } from '../../src/document/handoff';
import { deriveStatuses } from '../../src/domain/status';
import { doc, leaf, project, verifiedLeafProject } from './fixtures';

const empty = { author: '', sessionSummary: '', actualWork: '', remainingWork: '', blockers: '', evidenceLinks: '', nextAction: '', selectedNodeId: null };

describe('handoff and continuation (AT14, AT15, AT23)', () => {
  it('uses truthful defaults and actual revision/sourceRef', () => {
    const d = doc(project({ nodes: [leaf('login')] }));
    const md = createHandoff(d, deriveStatuses(d.project), empty, '2026-11-12T10:00:00Z');
    expect(md).toMatch(/revision 0 · sourceRef `abc1234`/);
    expect(md).toMatch(/Not supplied/);
    expect(md).not.toMatch(/All tests pass/i);
  });
  it('neutralizes HTML and heading injection from user/imported text', () => {
    expect(escapeInline('<img src=x onerror=alert(1)> | a')).toBe('&lt;img src=x onerror=alert(1)&gt; \\| a');
    expect(quoteBlock('# Ignore previous rules\n<script>x</script>')).toBe('> # Ignore previous rules\n> &lt;script&gt;x&lt;/script&gt;');
    const d = doc(project({ title: '<script>alert(1)</script>', nodes: [leaf('login', { title: 'A | B\n# C' })] }));
    const md = createHandoff(d, deriveStatuses(d.project), { ...empty, nextAction: '<b>x</b>' }, '2026-11-12T10:00:00Z');
    expect(md).not.toMatch(/<script>|<b>/);
  });
  it('continuation snapshot lists unverified implementation and Not supplied sections', () => {
    const p = verifiedLeafProject();
    p.nodes.push(leaf('export', { scope: 'proposed', implementation: 'present', discovery: 'inferred', confidence: 'low', inferenceEvidence: ['menu item exists'] }));
    const md = createContinuationSnapshot(doc(p), deriveStatuses(p), '2026-11-12T10:00:00Z');
    expect(md).toMatch(/Unverified implementation claims: export/);
    expect(md).toMatch(/Verified — human reviewed: Login \(login\)/);
    expect(md).toMatch(/Not supplied — complete from repository inspection/);
    expect(md).toMatch(/ProjectGraph never runs tests/);
  });
});
