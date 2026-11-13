import { STATUS_LABEL, type DisplayStatus, type NodeStatus } from '../domain/status';
import type { Project, Scope } from '../domain/types';
import { StatusBadge } from './common';

export interface Filters {
  search: string;
  scope: Scope | 'all';
  status: DisplayStatus | 'all';
}

export function visibleNodeIds(p: Project, statuses: Map<string, NodeStatus>, f: Filters): Set<string> {
  const q = f.search.trim().toLowerCase();
  const out = new Set<string>();
  for (const n of p.nodes) {
    if (q && !n.title.toLowerCase().includes(q) && !n.id.toLowerCase().includes(q)) continue;
    if (f.scope !== 'all' && n.scope !== f.scope) continue;
    if (f.status !== 'all' && statuses.get(n.id)?.display !== f.status) continue;
    out.add(n.id);
  }
  return out;
}

export function FilterBar({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  return (
    <div className="filters" role="search">
      <label>
        <span className="sr-only">Search title or ID</span>
        <input type="search" placeholder="Search title or ID" value={filters.search} onChange={(e) => onChange({ ...filters, search: e.target.value })} />
      </label>
      <label>
        <span className="sr-only">Scope filter</span>
        <select value={filters.scope} onChange={(e) => onChange({ ...filters, scope: e.target.value as Filters['scope'] })}>
          <option value="all">All scopes</option>
          <option value="approved">Approved</option>
          <option value="proposed">Proposed</option>
          <option value="deferred">Deferred</option>
        </select>
      </label>
      <label>
        <span className="sr-only">Status filter</span>
        <select value={filters.status} onChange={(e) => onChange({ ...filters, status: e.target.value as Filters['status'] })}>
          <option value="all">All statuses</option>
          {(Object.keys(STATUS_LABEL) as DisplayStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
      </label>
    </div>
  );
}

export function ListView(props: {
  project: Project;
  statuses: Map<string, NodeStatus>;
  visible: Set<string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { project, statuses, visible } = props;
  const parent = new Map(project.edges.filter((e) => e.type === 'contains').map((e) => [e.target, e.source]));
  const rows = project.nodes.filter((n) => visible.has(n.id));
  return (
    <div className="list-wrap">
      <table className="node-list" aria-label="Nodes">
        <thead>
          <tr>
            <th scope="col">Node</th>
            <th scope="col">Kind</th>
            <th scope="col">Scope</th>
            <th scope="col">Status</th>
            <th scope="col">Group</th>
            <th scope="col">Discovery</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((n) => {
            const st = statuses.get(n.id);
            return (
              <tr key={n.id} className={n.id === props.selectedId ? 'selected' : ''}>
                <td>
                  <button type="button" className="link" aria-current={n.id === props.selectedId} onClick={() => props.onSelect(n.id)}>
                    {n.title}
                  </button>{' '}
                  <code className="muted">{n.id}</code>
                </td>
                <td>{n.kind}</td>
                <td>{n.kind === 'group' ? '—' : n.scope}</td>
                <td>{st && <StatusBadge status={st.display} />}{st?.counts && <span className="muted"> {st.counts.approvedVerified}/{st.counts.approvedTotal}</span>}</td>
                <td>{parent.get(n.id) ?? '—'}</td>
                <td>{[n.implementation, n.discovery, n.confidence].filter(Boolean).join(' · ') || '—'}</td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr><td colSpan={6} className="muted">No nodes match.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
