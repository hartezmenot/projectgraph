// Pure layout for the lite group preview SVG (ADR-030): direct children of a group
// as status-coloured tiles in a grid, with depends_on/related links between tiles
// that have them. Deliberately schematic — the canvas remains the spatial view;
// this answers "what is inside this group and how do its pieces relate" at a glance.
import type { DisplayStatus } from '../domain/status';

export interface PreviewTileInput {
  id: string;
  title: string;
  kind: string;
  display: DisplayStatus;
  detail: string;
}

export interface PositionedTile extends PreviewTileInput {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PreviewLayout {
  tiles: PositionedTile[];
  width: number;
  height: number;
}

export const TILE_WIDTH = 172;
export const TILE_HEIGHT = 46;
const GAP = 8;

export const STATUS_TILE_COLORS: Record<DisplayStatus, { stroke: string; fill: string }> = {
  verified: { stroke: '#15803d', fill: '#dcfce7' },
  failed: { stroke: '#b91c1c', fill: '#fee2e2' },
  blocked: { stroke: '#b45309', fill: '#fef3c7' },
  needs_review: { stroke: '#b45309', fill: '#fef3c7' },
  in_progress: { stroke: '#2563eb', fill: '#dbeafe' },
  planned: { stroke: '#64748b', fill: '#f1f5f9' },
  proposed: { stroke: '#7e22ce', fill: '#f3e8ff' },
  deferred: { stroke: '#6b7280', fill: '#f1f5f9' },
  empty: { stroke: '#64748b', fill: '#f8fafc' },
};

export function layoutPreviewTiles(inputs: readonly PreviewTileInput[], width = 360): PreviewLayout {
  const cols = Math.max(1, Math.floor((width + GAP) / (TILE_WIDTH + GAP)));
  const tiles = inputs.map((t, i) => ({
    ...t,
    x: (i % cols) * (TILE_WIDTH + GAP),
    y: Math.floor(i / cols) * (TILE_HEIGHT + GAP),
    width: TILE_WIDTH,
    height: TILE_HEIGHT,
  }));
  const rows = Math.max(1, Math.ceil(tiles.length / cols));
  return { tiles, width, height: rows * (TILE_HEIGHT + GAP) - GAP };
}

export interface PreviewLink {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: 'depends_on' | 'related';
}

/** Links between displayed tiles only (contains is implied by being inside the group). */
export function previewLinks(
  tiles: readonly PositionedTile[],
  edges: readonly { id: string; type: string; source: string; target: string }[],
): PreviewLink[] {
  const byId = new Map(tiles.map((t) => [t.id, t]));
  const out: PreviewLink[] = [];
  for (const e of edges) {
    if (e.type !== 'depends_on' && e.type !== 'related') continue;
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) continue;
    out.push({ id: e.id, type: e.type as 'depends_on' | 'related', x1: a.x + a.width / 2, y1: a.y + a.height, x2: b.x + b.width / 2, y2: b.y });
  }
  return out;
}

export function truncateLabel(text: string, max = 22): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
