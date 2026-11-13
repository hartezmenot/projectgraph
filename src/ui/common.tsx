import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { Issue } from '../document/envelope';
import { STATUS_ICON, STATUS_LABEL, type DisplayStatus } from '../domain/status';

export function Modal(props: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('input, select, textarea, button, [tabindex]:not([tabindex="-1"])');
    first?.focus();
    return () => opener?.focus?.();
  }, []);
  return (
    <div className="modal-backdrop" role="presentation">
      <div
        ref={ref}
        className={`modal${props.wide ? ' wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            props.onClose();
          }
        }}
      >
        <div className="modal-head">
          <h2 id={titleId}>{props.title}</h2>
          <button type="button" className="ghost" onClick={props.onClose} aria-label="Close dialog">✕</button>
        </div>
        <div className="modal-body">{props.children}</div>
        {props.footer && <div className="modal-foot">{props.footer}</div>}
      </div>
    </div>
  );
}

export function IssueList({ issues, title }: { issues: Issue[]; title?: string }) {
  if (!issues.length) return null;
  return (
    <div className="issues" role="alert">
      {title && <strong>{title}</strong>}
      <ul>
        {issues.map((i, k) => (
          <li key={k}>
            {i.path && <code>{i.path}</code>} {i.line !== undefined && <span className="muted">line {i.line}: </span>}
            {i.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StatusBadge({ status }: { status: DisplayStatus }) {
  return (
    <span className={`badge status-${status}`}>
      <span aria-hidden="true">{STATUS_ICON[status]}</span> {STATUS_LABEL[status]}
    </span>
  );
}

export function Field(props: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{props.label}</span>
      {props.children}
      {props.hint && <span className="field-hint">{props.hint}</span>}
    </label>
  );
}

export const ISSUE_TITLES: Record<string, string> = {
  size: 'Unsupported size',
  encoding: 'Invalid encoding',
  envelope: 'Invalid envelope',
  json: 'Invalid JSON',
  schema: 'Unsupported schema or shape',
  semantic: 'Invalid project data',
  limit: 'Limit exceeded',
};

export function issueHeadline(issues: Issue[]): string {
  const first = issues[0];
  return first ? ISSUE_TITLES[first.code] ?? 'Invalid document' : 'Invalid document';
}
