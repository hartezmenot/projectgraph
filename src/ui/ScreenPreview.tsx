import type { DisplayStatus } from '../domain/status';
import { STATUS_TILE_COLORS } from '../platform/groupPreview';
import { truncateLabel } from '../platform/groupPreview';
import type { PreviewElement, ScreenPreviewSpec } from '../platform/screenPreview';

// Renders a screen preview spec as a lite interactive SVG (ADR-035). Built only from
// validated spec numbers/labels — author markup never reaches the DOM. Clicking an
// element mapped to a node picks that node (selection + Ask-the-agent context).
export function ScreenPreviewSvg(props: {
  spec: ScreenPreviewSpec;
  statusOf?: (nodeId: string) => DisplayStatus | undefined;
  nodeTitleOf?: (nodeId: string) => string | undefined;
  pickedId?: string;
  onPick?: (el: PreviewElement) => void;
}) {
  const { spec } = props;
  return (
    <svg viewBox={`0 0 ${spec.width} ${spec.height}`} width="100%" role="img" aria-label={`Screen preview: ${spec.title}`}>
      <rect x="1" y="1" width={spec.width - 2} height={spec.height - 2} rx="12" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      <rect x="1" y="1" width={spec.width - 2} height="44" rx="12" fill="#0f172a" />
      <rect x="1" y="28" width={spec.width - 2} height="17" fill="#0f172a" />
      <text x="18" y="29" fontSize="16" fontWeight="700" fill="#ffffff">
        {truncateLabel(spec.title, 60)}
      </text>
      {spec.elements.map((el) => {
        const status = el.nodeId ? props.statusOf?.(el.nodeId) : undefined;
        const dot = status ? STATUS_TILE_COLORS[status] : undefined;
        const active = spec.activeId === el.id;
        const picked = props.pickedId === el.id;
        const clickable = !!el.nodeId && !!props.onPick;
        const drawer = (() => {
          switch (el.kind) {
            case 'tab':
              return (
                <>
                  <rect x={el.x} y={el.y} width={el.w} height={el.h} rx={el.h / 2} fill={active ? '#2563eb' : '#e2e8f0'} />
                  <text x={el.x + el.w / 2} y={el.y + el.h / 2 + 5} fontSize="13" fontWeight="600" textAnchor="middle" fill={active ? '#ffffff' : '#334155'}>
                    {truncateLabel(el.label)}
                  </text>
                </>
              );
            case 'button':
              return (
                <>
                  <rect x={el.x} y={el.y} width={el.w} height={el.h} rx="8" fill="#2563eb" />
                  <text x={el.x + el.w / 2} y={el.y + el.h / 2 + 5} fontSize="13" fontWeight="600" textAnchor="middle" fill="#ffffff">
                    {truncateLabel(el.label)}
                  </text>
                </>
              );
            case 'input':
              return (
                <>
                  <rect x={el.x} y={el.y} width={el.w} height={el.h} rx="6" fill="#ffffff" stroke="#94a3b8" />
                  <text x={el.x + 10} y={el.y + el.h / 2 + 4} fontSize="12" fill="#64748b">
                    {truncateLabel(el.label)}
                  </text>
                </>
              );
            case 'text':
              return (
                <text x={el.x} y={el.y + el.h / 2 + 5} fontSize="13" fill="#0f172a">
                  {truncateLabel(el.label)}
                </text>
              );
            default:
              return (
                <>
                  <rect x={el.x} y={el.y} width={el.w} height={el.h} rx="8" fill="#ffffff" stroke="#cbd5e1" />
                  <text x={el.x + 12} y={el.y + 22} fontSize="13" fontWeight="600" fill="#0f172a">
                    {truncateLabel(el.label)}
                  </text>
                  <rect x={el.x + 12} y={el.y + 34} width={Math.max(24, el.w * 0.62)} height="7" rx="3" fill="#e2e8f0" />
                  <rect x={el.x + 12} y={el.y + 48} width={Math.max(24, el.w * 0.42)} height="7" rx="3" fill="#e2e8f0" />
                </>
              );
          }
        })();
        return (
          <g
            key={el.id}
            data-element-id={el.id}
            onClick={clickable ? () => props.onPick?.(el) : undefined}
            style={clickable ? { cursor: 'pointer' } : undefined}
          >
            <title>{el.nodeId ? `${el.label} → ${props.nodeTitleOf?.(el.nodeId) ?? el.nodeId} (${el.nodeId})` : el.label}</title>
            {drawer}
            {picked && <rect x={el.x - 3} y={el.y - 3} width={el.w + 6} height={el.h + 6} rx="8" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6 4" pointerEvents="none" />}
            {dot && <circle cx={el.x + el.w - 10} cy={el.y + 10} r="4.5" fill={dot.fill} stroke={dot.stroke} strokeWidth="1.5" pointerEvents="none" />}
          </g>
        );
      })}
    </svg>
  );
}
