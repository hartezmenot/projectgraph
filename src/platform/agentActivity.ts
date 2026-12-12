// Pure parser for the agent activity file (ADR-034). The coding agent rewrites
// proposals/agent-activity.md as it works — current node, step, touched files,
// drift notes — and a folder-opened editor polls it to show a live side panel.
// Tolerant line format: `Key: value` lines anywhere in the file; unknown keys kept
// in `extra`. Missing fields stay undefined rather than guessing.
export interface AgentActivity {
  updated?: string;
  status?: string;
  nodeId?: string;
  step?: string;
  touched: string[];
  drift?: string;
  next?: string;
  extra: Record<string, string>;
}

const KNOWN = new Set(['updated', 'status', 'node', 'step', 'touched', 'drift', 'next']);

export function parseAgentActivity(text: string): AgentActivity {
  const out: AgentActivity = { touched: [], extra: {} };
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim().replace(/^[-*]\s*/, '').replace(/^\*\*/, '').replace(/\*\*$/, '').trim();
    const m = line.match(/^([A-Za-z][\w -]*):\s*(.*)$/);
    if (!m) continue;
    const key = m[1].trim().toLowerCase().replace(/\s+/g, '');
    const value = m[2].trim().replace(/^\*\*/, '').replace(/\*\*$/, '').trim();
    if (!value) continue;
    if (key === 'updated') out.updated = value;
    else if (key === 'status') out.status = value;
    else if (key === 'node' || key === 'nodeid' || key === 'currentnode') out.nodeId = value.split(/\s+/)[0];
    else if (key === 'step') out.step = value;
    else if (key === 'touched' || key === 'touchedfiles' || key === 'files') {
      const parts = value
        .replace(/^\[/, '')
        .replace(/\]$/, '')
        .split(',')
        .map((s) => s.trim().replace(/^`|`$/g, ''))
        .filter(Boolean);
      out.touched = [...new Set([...out.touched, ...parts])];
    } else if (key === 'drift') out.drift = value;
    else if (key === 'next') out.next = value;
    else if (!KNOWN.has(key)) out.extra[key] = value;
  }
  return out;
}

/** True when an activity record carries anything worth showing. */
export function hasActivity(a: AgentActivity | null | undefined): boolean {
  return !!a && !!(a.step || a.nodeId || a.status || a.touched.length > 0);
}
