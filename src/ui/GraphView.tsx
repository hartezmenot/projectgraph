import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyNodeChanges,
  Background,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type NodeProps,
  type Viewport as RFViewport,
} from '@xyflow/react';
import { discoveryTag, isUncertain, STATUS_ICON, STATUS_LABEL, type NodeStatus } from '../domain/status';
import type { EdgeType, GraphNode, Project, Viewport } from '../domain/types';

type PgData = { gn: GraphNode; st: NodeStatus | undefined };
type PgNode = Node<PgData, 'pg'>;

const PgNodeView = memo(function PgNodeView({ data, selected }: NodeProps<PgNode>) {
  const { gn, st } = data;
  const display = st?.display ?? 'planned';
  const tag = discoveryTag(gn);
  const counts = st?.counts;
  return (
    <div
      className={`pg-node status-${display} kind-${gn.kind}${gn.scope === 'proposed' && gn.kind !== 'group' ? ' scope-proposed' : ''}${isUncertain(gn) ? ' uncertain' : ''}${selected ? ' selected' : ''}`}
      data-testid={`node-${gn.id}`}
      title={(st?.reasons ?? []).join('\n')}
    >
      <Handle type="target" position={Position.Top} aria-label={`Connect into ${gn.title}`} />
      <div className="pg-node-kind">{gn.kind}{gn.kind !== 'group' ? ` · ${gn.scope}` : ''}</div>
      <div className="pg-node-title">{gn.title}</div>
      <div className="pg-node-status">
        <span aria-hidden="true">{STATUS_ICON[display]}</span> {STATUS_LABEL[display]}
      </div>
      {counts && (
        <div className="pg-node-counts">
          {counts.approvedVerified}/{counts.approvedTotal} approved verified · {counts.proposed} proposed · {counts.deferred} deferred
        </div>
      )}
      {gn.implementation && gn.kind !== 'group' && (
        <div className="pg-node-tag">Implementation: {gn.implementation}{display !== 'verified' ? ' (unverified)' : ''}</div>
      )}
      {tag && <div className="pg-node-tag">{tag}</div>}
      {selected && st && st.reasons.length > 0 && <div className="pg-node-reason">{st.reasons[0]}</div>}
      <Handle type="source" position={Position.Bottom} aria-label={`Connect from ${gn.title}`} />
    </div>
  );
});

const nodeTypes = { pg: PgNodeView };

const EDGE_STYLE: Record<EdgeType, { stroke: string; dash?: string; label: string; arrow: boolean }> = {
  contains: { stroke: '#64748b', label: 'contains', arrow: true },
  depends_on: { stroke: '#b45309', dash: '6 4', label: 'depends on', arrow: true },
  related: { stroke: '#7c3aed', dash: '2 4', label: 'related', arrow: false },
};

export interface GraphViewProps {
  project: Project;
  statuses: Map<string, NodeStatus>;
  visibleIds: Set<string>;
  selectedId: string | null;
  connectType: EdgeType;
  onSelect: (id: string | null) => void;
  onMove: (moves: { id: string; x: number; y: number }[]) => void;
  onViewport: (v: Viewport) => void;
  onConnect: (type: EdgeType, source: string, target: string) => void;
  onNodeDoubleClick?: (id: string) => void;
  onEdgeSelect: (edgeId: string | null) => void;
  selectedEdgeId: string | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function toDomainViewport(v: RFViewport): Viewport {
  return { x: round2(v.x), y: round2(v.y), zoom: Math.min(4, Math.max(0.1, round2(v.zoom))) };
}

export function GraphView(props: GraphViewProps) {
  const { project, statuses, visibleIds, selectedId } = props;
  const [rfNodes, setRfNodes] = useState<PgNode[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const rf = useReactFlow();

  // Auto-fit once per loaded document when the saved viewport shows none of the
  // nodes (adopted graphs often carry stale/agent-written viewports) — an empty
  // canvas reads as a broken app even though the data loaded fine (ADR-031).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || visibleIds.size === 0) return;
    const vp = project.viewport;
    const w = el.clientWidth || 1024;
    const h = el.clientHeight || 768;
    const minX = -vp.x / vp.zoom - 280;
    const maxX = (-vp.x + w) / vp.zoom;
    const minY = -vp.y / vp.zoom - 160;
    const maxY = (-vp.y + h) / vp.zoom;
    const visibleNodes = project.nodes.filter((n) => visibleIds.has(n.id));
    const anyVisible = visibleNodes.some((n) => n.position.x >= minX && n.position.x <= maxX && n.position.y >= minY && n.position.y <= maxY);
    if (anyVisible || visibleNodes.length === 0) return;
    // Compute the fit from positions directly (no measured-node timing races) and
    // set it only in the React Flow instance — the saved viewport stays untouched
    // until the user actually pans/zooms, so a fresh import is not marked dirty.
    const minNodeX = Math.min(...visibleNodes.map((n) => n.position.x));
    const maxNodeX = Math.max(...visibleNodes.map((n) => n.position.x + (n.kind === 'group' ? 240 : 210)));
    const minNodeY = Math.min(...visibleNodes.map((n) => n.position.y));
    const maxNodeY = Math.max(...visibleNodes.map((n) => n.position.y + 110));
    const boundsW = Math.max(1, maxNodeX - minNodeX);
    const boundsH = Math.max(1, maxNodeY - minNodeY);
    const zoom = Math.min(1, Math.max(0.1, Math.min((w - 40) / boundsW, (h - 40) / boundsH)));
    const fitted = { x: (w - boundsW * zoom) / 2 - minNodeX * zoom, y: (h - boundsH * zoom) / 2 - minNodeY * zoom, zoom };
    const raf = requestAnimationFrame(() => void rf.setViewport(fitted, { duration: 0 }));
    return () => cancelAnimationFrame(raf);
    // Mount-only by design: this GraphView remounts per loaded document (provider key).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRfNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return project.nodes.map((gn) => {
        const p = prevById.get(gn.id);
        const dragging = !!p?.dragging;
        return {
          id: gn.id,
          type: 'pg' as const,
          position: dragging && p ? p.position : { x: gn.position.x, y: gn.position.y },
          data: { gn, st: statuses.get(gn.id) },
          selected: gn.id === selectedId,
          hidden: !visibleIds.has(gn.id),
          measured: p?.measured,
          dragging,
          ariaLabel: `${gn.kind} ${gn.title}, ${STATUS_LABEL[statuses.get(gn.id)?.display ?? 'planned']}`,
        };
      });
    });
  }, [project.nodes, statuses, selectedId, visibleIds]);

  const edges: Edge[] = useMemo(
    () =>
      project.edges.map((e) => {
        const st = EDGE_STYLE[e.type];
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: st.label,
          hidden: !visibleIds.has(e.source) || !visibleIds.has(e.target),
          selected: e.id === props.selectedEdgeId,
          style: { stroke: st.stroke, strokeDasharray: st.dash, strokeWidth: e.id === props.selectedEdgeId ? 3 : 1.5 },
          markerEnd: st.arrow ? { type: MarkerType.ArrowClosed, color: st.stroke } : undefined,
          ariaLabel: `${e.source} ${st.label} ${e.target}`,
        };
      }),
    [project.edges, visibleIds, props.selectedEdgeId],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<PgNode>[]) => {
      setRfNodes((nds) => applyNodeChanges(changes, nds));
      for (const c of changes) {
        if (c.type === 'select' && c.selected) props.onSelect(c.id);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.onSelect],
  );

  const onConnect = useCallback(
    (c: Connection) => {
      if (c.source && c.target) props.onConnect(props.connectType, c.source, c.target);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.connectType, props.onConnect],
  );

  return (
    <div className="graph-wrap" data-testid="graph" ref={wrapRef}>
      <ReactFlow<PgNode, Edge>
        nodes={rfNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={(_e, _n, nodes) => props.onMove(nodes.map((n) => ({ id: n.id, x: n.position.x, y: n.position.y })))}
        onConnect={onConnect}
        onNodeDoubleClick={(_e, node) => props.onNodeDoubleClick?.(node.id)}
        onEdgeClick={(_e, edge) => props.onEdgeSelect(edge.id)}
        onPaneClick={() => {
          props.onSelect(null);
          props.onEdgeSelect(null);
        }}
        defaultViewport={project.viewport}
        onMoveEnd={(event, vp) => {
          if (event) props.onViewport(toDomainViewport(vp));
        }}
        minZoom={0.1}
        maxZoom={4}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode={null}
        proOptions={{ hideAttribution: true }}
        nodesConnectable
        elementsSelectable
      >
        <Background gap={20} size={1} />
      </ReactFlow>
    </div>
  );
}

/** Toolbar actions that need the React Flow instance. Render inside ReactFlowProvider. */
export function useGraphControls(visibleIds: Set<string>, onViewport: (v: Viewport) => void, nodes: readonly GraphNode[] = []) {
  const rf = useReactFlow();
  const after = (p: unknown) => Promise.resolve(p).then(() => onViewport(toDomainViewport(rf.getViewport())));
  return {
    zoomIn: () => after(rf.zoomIn({ duration: 0 })),
    zoomOut: () => after(rf.zoomOut({ duration: 0 })),
    fit: () => after(rf.fitView({ nodes: [...visibleIds].map((id) => ({ id })), padding: 0.2, duration: 0 })),
    setViewport: (v: Viewport) => after(rf.setViewport(v, { duration: 0 })),
    /** Centre one node in the canvas (visual only — does not dirty the draft). */
    focusNode: (id: string) => {
      const n = nodes.find((x) => x.id === id);
      if (!n) return;
      const zoom = Math.min(1.2, Math.max(rf.getZoom(), 0.85));
      void rf.setCenter(n.position.x + 105, n.position.y + 55, { zoom, duration: 0 });
    },
  };
}
