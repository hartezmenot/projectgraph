// Screen preview specs (ADR-035): a lite, interactive mock of a screen stored as a
// ```pg-preview JSON fence inside a node's description. The editor renders it as a
// sanitized SVG built only from validated numbers/labels/nodeIds — never raw author
// markup — and clicking an element picks its mapped graph node. Keeping the spec in
// the description means mockups travel through proposal review and apply like any
// other graph change; positions/colors are derived at render time, not authored.
import type { GraphNode } from '../domain/types';

export type PreviewKind = 'tab' | 'button' | 'panel' | 'text' | 'input' | 'card';
const KINDS: PreviewKind[] = ['tab', 'button', 'panel', 'text', 'input', 'card'];

export interface PreviewElement {
  id: string;
  label: string;
  kind: PreviewKind;
  x: number;
  y: number;
  w: number;
  h: number;
  nodeId?: string;
}

export interface ScreenPreviewSpec {
  title: string;
  width: number;
  height: number;
  activeId?: string;
  elements: PreviewElement[];
}

const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function parseScreenPreview(description: string): ScreenPreviewSpec | null {
  const fence = description.match(/```pg-preview\r?\n([\s\S]*?)```/);
  if (!fence) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(fence[1]);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const width = clamp(num(o.width, 960), 320, 1200);
  const height = clamp(num(o.height, 600), 240, 900);
  const rawEls = Array.isArray(o.elements) ? o.elements : [];
  const seen = new Set<string>();
  const elements: PreviewElement[] = [];
  for (let i = 0; i < rawEls.length && elements.length < 40; i++) {
    const e = rawEls[i] as Record<string, unknown> | null;
    if (!e || typeof e !== 'object') continue;
    const id = typeof e.id === 'string' && e.id.trim() ? e.id.trim().slice(0, 40) : `el-${i + 1}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const kind = KINDS.includes(e.kind as PreviewKind) ? (e.kind as PreviewKind) : 'panel';
    const w = clamp(num(e.w, 160), 24, width);
    const h = clamp(num(e.h, kind === 'tab' ? 36 : 44), 16, height);
    const nodeId =
      typeof e.nodeId === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(e.nodeId) ? e.nodeId : undefined;
    elements.push({
      id,
      label: (typeof e.label === 'string' && e.label.trim() ? e.label.trim() : id).slice(0, 40),
      kind,
      x: clamp(num(e.x, 0), 0, width - 8),
      y: clamp(num(e.y, 0), 0, height - 8),
      w,
      h,
      ...(nodeId ? { nodeId } : {}),
    });
  }
  if (elements.length === 0) return null;
  return {
    title: (typeof o.title === 'string' && o.title.trim() ? o.title.trim() : 'Screen preview').slice(0, 80),
    width,
    height,
    ...(typeof o.activeId === 'string' && elements.some((e) => e.id === o.activeId) ? { activeId: o.activeId } : {}),
    elements,
  };
}

export interface NodePreview {
  nodeId: string;
  nodeTitle: string;
  spec: ScreenPreviewSpec;
}

export function previewsInProject(nodes: readonly GraphNode[]): NodePreview[] {
  const out: NodePreview[] = [];
  for (const n of nodes) {
    const spec = parseScreenPreview(n.description);
    if (spec) out.push({ nodeId: n.id, nodeTitle: n.title, spec });
  }
  return out;
}
