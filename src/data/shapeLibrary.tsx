import React from 'react';

export type ShapeId =
  | 'split-circle-v'
  | 'diamond'
  | 'plus'
  | 'trapezoid'
  | 'pie-3'
  | 'l-shape'
  | 'stripes-3-h'
  | 'triangle'
  | 'hexagon'
  | 'star'
  | 'split-square-diag'
  | 'split-diamond-h'
  | 'bullseye'
  | 'tri-columns'
  | 'house-split';

export type ShapeComplexity = 'solid' | 'split-2' | 'split-3';

export interface ColorSwatch {
  id: string;
  name: string;
  hex: string;
}

export const CRAYON_SWATCHES: ColorSwatch[] = [
  { id: 'yellow', name: 'Sunny Yellow', hex: '#F2C138' },
  { id: 'orange', name: 'Tangerine', hex: '#F28B30' },
  { id: 'red', name: 'Cherry Red', hex: '#E54D4D' },
  { id: 'pink', name: 'Berry Pink', hex: '#E34C8D' },
  { id: 'purple', name: 'Grape Purple', hex: '#8856A7' },
  { id: 'lavender', name: 'Soft Violet', hex: '#9B7EDE' },
  { id: 'sky', name: 'Sky Blue', hex: '#5EB1DC' },
  { id: 'cobalt', name: 'Cobalt Blue', hex: '#3B7DDD' },
  { id: 'teal', name: 'Ocean Teal', hex: '#2FA89B' },
  { id: 'lime', name: 'Leaf Green', hex: '#78B844' },
  { id: 'mint', name: 'Meadow Green', hex: '#42A869' },
  { id: 'brown', name: 'Warm Cocoa', hex: '#A66E4E' },
];

export interface ShapeDefinition {
  id: ShapeId;
  label: string;
  complexity: ShapeComplexity;
  zoneCount: 1 | 2 | 3;
  defaultColors: [string, string, string];
  zoneLabels: string[];
}

export const SHAPE_CATALOG: ShapeDefinition[] = [
  {
    id: 'split-circle-v',
    label: 'Half Circle',
    complexity: 'split-2',
    zoneCount: 2,
    defaultColors: ['#F2C138', '#8856A7', '#5EB1DC'],
    zoneLabels: ['Left Half', 'Right Half'],
  },
  {
    id: 'diamond',
    label: 'Diamond',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#78B844', '#F2C138', '#5EB1DC'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'plus',
    label: 'Plus Cross',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#5EB1DC', '#F28B30', '#8856A7'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'trapezoid',
    label: 'Trapezoid',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#E34C8D', '#78B844', '#3B7DDD'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'pie-3',
    label: '3-Part Circle',
    complexity: 'split-3',
    zoneCount: 3,
    defaultColors: ['#5EB1DC', '#F2C138', '#E34C8D'],
    zoneLabels: ['Top', 'Bottom Left', 'Bottom Right'],
  },
  {
    id: 'l-shape',
    label: 'L-Block',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#9B7EDE', '#F28B30', '#5EB1DC'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'stripes-3-h',
    label: '3-Stripe Bar',
    complexity: 'split-3',
    zoneCount: 3,
    defaultColors: ['#5EB1DC', '#F28B30', '#5EB1DC'],
    zoneLabels: ['Top Band', 'Middle Band', 'Bottom Band'],
  },
  {
    id: 'triangle',
    label: 'Triangle',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#F28B30', '#5EB1DC', '#78B844'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'hexagon',
    label: 'Hexagon',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#2FA89B', '#F2C138', '#E54D4D'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'star',
    label: '5-Point Star',
    complexity: 'solid',
    zoneCount: 1,
    defaultColors: ['#F2C138', '#E54D4D', '#3B7DDD'],
    zoneLabels: ['Fill'],
  },
  {
    id: 'split-square-diag',
    label: 'Diagonal Square',
    complexity: 'split-2',
    zoneCount: 2,
    defaultColors: ['#3B7DDD', '#F2C138', '#E34C8D'],
    zoneLabels: ['Top Left', 'Bottom Right'],
  },
  {
    id: 'split-diamond-h',
    label: 'Split Diamond',
    complexity: 'split-2',
    zoneCount: 2,
    defaultColors: ['#E54D4D', '#5EB1DC', '#78B844'],
    zoneLabels: ['Top Half', 'Bottom Half'],
  },
  {
    id: 'bullseye',
    label: 'Bullseye Circle',
    complexity: 'split-2',
    zoneCount: 2,
    defaultColors: ['#2FA89B', '#F2C138', '#E54D4D'],
    zoneLabels: ['Outer Ring', 'Center'],
  },
  {
    id: 'house-split',
    label: 'House Shape',
    complexity: 'split-2',
    zoneCount: 2,
    defaultColors: ['#E54D4D', '#F2C138', '#5EB1DC'],
    zoneLabels: ['Roof', 'Base'],
  },
  {
    id: 'tri-columns',
    label: '3-Stripe Square',
    complexity: 'split-3',
    zoneCount: 3,
    defaultColors: ['#78B844', '#F2C138', '#3B7DDD'],
    zoneLabels: ['Left Band', 'Center Band', 'Right Band'],
  },
];

export const SHAPE_MAP: Record<ShapeId, ShapeDefinition> = SHAPE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ShapeId, ShapeDefinition>
);

export const VALID_SHAPE_IDS = new Set<ShapeId>(SHAPE_CATALOG.map((item) => item.id));

/**
 * Generates an exact closed circular sector path using cubic Bezier curves
 * (splitting into <= 60° arcs) so svg2pdf.js renders crisp circular wedges with zero arc-flag issues.
 */
function buildCircleSectorPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const totalDeg = endDeg - startDeg;
  const steps = Math.max(1, Math.ceil(Math.abs(totalDeg) / 60));
  const stepRad = ((totalDeg / steps) * Math.PI) / 180;
  const startRad = (startDeg * Math.PI) / 180;
  const alpha = (4 / 3) * Math.tan(stepRad / 4);

  const fmt = (n: number) => Number(n.toFixed(2));
  const x0 = cx + r * Math.cos(startRad);
  const y0 = cy + r * Math.sin(startRad);

  const parts: string[] = [`M ${fmt(cx)} ${fmt(cy)}`, `L ${fmt(x0)} ${fmt(y0)}`];

  for (let i = 0; i < steps; i++) {
    const a1 = startRad + i * stepRad;
    const a2 = a1 + stepRad;
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const cos2 = Math.cos(a2);
    const sin2 = Math.sin(a2);

    const p1x = cx + r * (cos1 - alpha * sin1);
    const p1y = cy + r * (sin1 + alpha * cos1);
    const p2x = cx + r * (cos2 + alpha * sin2);
    const p2y = cy + r * (sin2 - alpha * cos2);
    const ex = cx + r * cos2;
    const ey = cy + r * sin2;

    parts.push(
      `C ${fmt(p1x)} ${fmt(p1y)} ${fmt(p2x)} ${fmt(p2y)} ${fmt(ex)} ${fmt(ey)}`
    );
  }

  parts.push('Z');
  return parts.join(' ');
}

const PIE_3_TOP = buildCircleSectorPath(50, 50, 39, 210, 330);
const PIE_3_LEFT = buildCircleSectorPath(50, 50, 39, 90, 210);
const PIE_3_RIGHT = buildCircleSectorPath(50, 50, 39, -30, 90);

const HALF_CIRCLE_LEFT =
  'M 50 11 C 28.46 11 11 28.46 11 50 C 11 71.54 28.46 89 50 89 Z';
const HALF_CIRCLE_RIGHT =
  'M 50 11 C 71.54 11 89 28.46 89 50 C 89 71.54 71.54 89 50 89 Z';

export interface VectorShapeProps {
  shapeId: ShapeId;
  colors: [string, string, string];
  colored: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  blankFill?: string;
}

/**
 * Pure SVG primitives rendered inside a 0..100 local coordinate system.
 * Uses strictly explicit inline attributes (no Tailwind classes, clipPaths, or filters).
 */
export function VectorShapePrimitives({
  shapeId,
  colors,
  colored,
  strokeColor = '#111111',
  strokeWidth = 3.2,
  blankFill = '#FFFFFF',
}: VectorShapeProps) {
  const f0 = colored ? colors[0] : blankFill;
  const f1 = colored ? colors[1] : blankFill;
  const f2 = colored ? colors[2] : blankFill;

  const common = {
    stroke: strokeColor,
    strokeWidth,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };

  switch (shapeId) {
    case 'split-circle-v':
      return (
        <g>
          <path d={HALF_CIRCLE_LEFT} fill={f0} {...common} />
          <path d={HALF_CIRCLE_RIGHT} fill={f1} {...common} />
        </g>
      );

    case 'diamond':
      return <polygon points="50,10 90,50 50,90 10,50" fill={f0} {...common} />;

    case 'plus':
      return (
        <polygon
          points="35,12 65,12 65,35 88,35 88,65 65,65 65,88 35,88 35,65 12,65 12,35 35,35"
          fill={f0}
          {...common}
        />
      );

    case 'trapezoid':
      return <polygon points="27,18 73,18 90,82 10,82" fill={f0} {...common} />;

    case 'pie-3':
      return (
        <g>
          <path d={PIE_3_TOP} fill={f0} {...common} />
          <path d={PIE_3_LEFT} fill={f1} {...common} />
          <path d={PIE_3_RIGHT} fill={f2} {...common} />
        </g>
      );

    case 'l-shape':
      return (
        <polygon
          points="18,14 48,14 48,56 84,56 84,86 18,86"
          fill={f0}
          {...common}
        />
      );

    case 'stripes-3-h':
      return (
        <g>
          <rect x={11} y={16} width={78} height={22.67} fill={f0} {...common} />
          <rect x={11} y={38.67} width={78} height={22.67} fill={f1} {...common} />
          <rect x={11} y={61.34} width={78} height={22.66} fill={f2} {...common} />
        </g>
      );

    case 'triangle':
      return <polygon points="50,12 90,84 10,84" fill={f0} {...common} />;

    case 'hexagon':
      return (
        <polygon
          points="30,15 70,15 90,50 70,85 30,85 10,50"
          fill={f0}
          {...common}
        />
      );

    case 'star':
      return (
        <polygon
          points="50,11 60.5,37.5 89,37.5 66,54.5 74.5,82 50,65.5 25.5,82 34,54.5 11,37.5 39.5,37.5"
          fill={f0}
          {...common}
        />
      );

    case 'split-square-diag':
      return (
        <g>
          <polygon points="15,15 85,15 15,85" fill={f0} {...common} />
          <polygon points="85,15 85,85 15,85" fill={f1} {...common} />
        </g>
      );

    case 'split-diamond-h':
      return (
        <g>
          <polygon points="50,10 90,50 10,50" fill={f0} {...common} />
          <polygon points="10,50 90,50 50,90" fill={f1} {...common} />
        </g>
      );

    case 'bullseye':
      return (
        <g>
          <circle cx={50} cy={50} r={39} fill={f0} {...common} />
          <circle cx={50} cy={50} r={19.5} fill={f1} {...common} />
        </g>
      );

    case 'house-split':
      return (
        <g>
          <polygon points="50,12 88,46 12,46" fill={f0} {...common} />
          <rect x={20} y={46} width={60} height={40} fill={f1} {...common} />
        </g>
      );

    case 'tri-columns':
      return (
        <g>
          <rect x={14} y={16} width={24} height={68} fill={f0} {...common} />
          <rect x={38} y={16} width={24} height={68} fill={f1} {...common} />
          <rect x={62} y={16} width={24} height={68} fill={f2} {...common} />
        </g>
      );
  }
}

export function ShapeThumbnail({
  shapeId,
  colors,
  colored = true,
  size = 28,
}: {
  shapeId: ShapeId;
  colors: [string, string, string];
  colored?: boolean;
  size?: number;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="shrink-0 block"
    >
      <VectorShapePrimitives
        shapeId={shapeId}
        colors={colors}
        colored={colored}
        strokeColor="#1E293B"
        strokeWidth={4.2}
      />
    </svg>
  );
}
