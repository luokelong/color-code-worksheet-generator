import { SHAPE_MAP, VALID_SHAPE_IDS, type ShapeId } from '../data/shapeLibrary';

export interface ShapeKeySlot {
  shapeId: ShapeId;
  colors: [string, string, string];
}

export type DifficultyPresetId = 'easy' | 'classic' | 'challenge' | 'custom';
export type ShapePackId = 'classic-mix' | 'color-code-split' | 'solid-basics' | 'multi-zone';

export interface DifficultyPreset {
  id: Exclude<DifficultyPresetId, 'custom'>;
  label: string;
  detail: string;
  columns: number;
  rows: number;
  packId: ShapePackId;
}

export const DIFFICULTY_PRESETS: DifficultyPreset[] = [
  {
    id: 'easy',
    label: 'Easy',
    detail: '3×4 · Solid',
    columns: 3,
    rows: 4,
    packId: 'solid-basics',
  },
  {
    id: 'classic',
    label: 'Classic',
    detail: '4×4 · Mixed',
    columns: 4,
    rows: 4,
    packId: 'classic-mix',
  },
  {
    id: 'challenge',
    label: 'Challenge',
    detail: '5×5 · Split',
    columns: 5,
    rows: 5,
    packId: 'color-code-split',
  },
];

export interface ShapePackPreset {
  id: ShapePackId;
  label: string;
  description: string;
  slots: ShapeKeySlot[];
}

export const SHAPE_PACKS: ShapePackPreset[] = [
  {
    id: 'classic-mix',
    label: 'Classic Mix',
    description: 'Half Circle, Diamond, Plus Cross, Trapezoid & Star',
    slots: [
      { shapeId: 'split-circle-v', colors: ['#F2C138', '#8856A7', '#5EB1DC'] },
      { shapeId: 'diamond', colors: ['#78B844', '#F2C138', '#5EB1DC'] },
      { shapeId: 'plus', colors: ['#5EB1DC', '#F28B30', '#8856A7'] },
      { shapeId: 'trapezoid', colors: ['#E34C8D', '#78B844', '#3B7DDD'] },
      { shapeId: 'star', colors: ['#F28B30', '#E54D4D', '#3B7DDD'] },
    ],
  },
  {
    id: 'color-code-split',
    label: 'Color Code Split',
    description: '3-Part Circle, L-Block, Diamond, 3-Stripe Bar & Half Circle',
    slots: [
      { shapeId: 'pie-3', colors: ['#5EB1DC', '#F2C138', '#E34C8D'] },
      { shapeId: 'l-shape', colors: ['#9B7EDE', '#F28B30', '#5EB1DC'] },
      { shapeId: 'diamond', colors: ['#78B844', '#F2C138', '#5EB1DC'] },
      { shapeId: 'stripes-3-h', colors: ['#5EB1DC', '#F28B30', '#5EB1DC'] },
      { shapeId: 'split-circle-v', colors: ['#F2C138', '#8856A7', '#5EB1DC'] },
    ],
  },
  {
    id: 'solid-basics',
    label: 'Early Learner',
    description: 'Simple single-color shapes for younger kids',
    slots: [
      { shapeId: 'diamond', colors: ['#78B844', '#F2C138', '#5EB1DC'] },
      { shapeId: 'plus', colors: ['#5EB1DC', '#F28B30', '#8856A7'] },
      { shapeId: 'trapezoid', colors: ['#E34C8D', '#78B844', '#3B7DDD'] },
      { shapeId: 'triangle', colors: ['#F28B30', '#5EB1DC', '#78B844'] },
      { shapeId: 'hexagon', colors: ['#2FA89B', '#F2C138', '#E54D4D'] },
    ],
  },
  {
    id: 'multi-zone',
    label: 'Multi-Zone Focus',
    description: '2-zone and 3-zone shapes for visual discrimination',
    slots: [
      { shapeId: 'pie-3', colors: ['#5EB1DC', '#F2C138', '#E34C8D'] },
      { shapeId: 'split-square-diag', colors: ['#3B7DDD', '#F2C138', '#E34C8D'] },
      { shapeId: 'stripes-3-h', colors: ['#5EB1DC', '#F28B30', '#5EB1DC'] },
      { shapeId: 'bullseye', colors: ['#2FA89B', '#F2C138', '#E54D4D'] },
      { shapeId: 'tri-columns', colors: ['#78B844', '#F2C138', '#3B7DDD'] },
    ],
  },
];

export const DEFAULT_SLOTS: ShapeKeySlot[] = cloneSlots(SHAPE_PACKS[0].slots);

export function cloneSlots(slots: ShapeKeySlot[]): ShapeKeySlot[] {
  return slots.map((slot) => ({
    shapeId: slot.shapeId,
    colors: [slot.colors[0], slot.colors[1], slot.colors[2]],
  }));
}

export function getShapePackSlots(packId: ShapePackId): ShapeKeySlot[] {
  const found = SHAPE_PACKS.find((pack) => pack.id === packId) ?? SHAPE_PACKS[0];
  return cloneSlots(found.slots);
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function sanitizeSlots(raw: unknown): ShapeKeySlot[] {
  if (!Array.isArray(raw)) {
    return cloneSlots(DEFAULT_SLOTS);
  }
  const sanitized: ShapeKeySlot[] = [];
  for (let i = 0; i < 5; i++) {
    const fallback = DEFAULT_SLOTS[i];
    const item = raw[i];
    if (!item || typeof item !== 'object') {
      sanitized.push({
        shapeId: fallback.shapeId,
        colors: [...fallback.colors] as [string, string, string],
      });
      continue;
    }
    const rec = item as Record<string, unknown>;
    const shapeId: ShapeId =
      typeof rec.shapeId === 'string' && VALID_SHAPE_IDS.has(rec.shapeId as ShapeId)
        ? (rec.shapeId as ShapeId)
        : fallback.shapeId;
    const def = SHAPE_MAP[shapeId];
    const rawColors = Array.isArray(rec.colors) ? rec.colors : [];
    const colors: [string, string, string] = [
      typeof rawColors[0] === 'string' && HEX_COLOR_RE.test(rawColors[0])
        ? rawColors[0]
        : def.defaultColors[0],
      typeof rawColors[1] === 'string' && HEX_COLOR_RE.test(rawColors[1])
        ? rawColors[1]
        : def.defaultColors[1],
      typeof rawColors[2] === 'string' && HEX_COLOR_RE.test(rawColors[2])
        ? rawColors[2]
        : def.defaultColors[2],
    ];
    sanitized.push({ shapeId, colors });
  }
  return sanitized;
}

/**
 * Deterministic mulberry32 PRNG so each sheet number & seed produces a stable, reproducible puzzle.
 */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates a balanced cognitive practice grid (rows x columns) where:
 * 1. Every row contains each active key shape index (0 .. columns-1) exactly once.
 * 2. Row 0 never matches the top key row (0, 1, 2, ...) in any column (derangement).
 * 3. No shape repeats in the same column in consecutive rows, and we minimize exact duplicate rows.
 */
export function generateBalancedGrid(
  columns: number,
  rows: number,
  seed: number,
  pageIndex: number
): number[][] {
  const safeCols = Math.max(3, Math.min(5, Math.round(columns)));
  const safeRows = Math.max(3, Math.min(6, Math.round(rows)));
  const mixedSeed =
    ((seed * 2654435761) ^ ((pageIndex + 1) * 2246822519) ^ (safeCols * 31 + safeRows * 97)) >>> 0;
  const rand = createRng(mixedSeed);

  const keyRow = Array.from({ length: safeCols }, (_, idx) => idx);
  const grid: number[][] = [];
  const usedSignatures = new Set<string>();
  usedSignatures.add(keyRow.join(','));

  for (let r = 0; r < safeRows; r++) {
    const prevRow = r === 0 ? keyRow : grid[r - 1];
    let chosen: number[] | null = null;

    // Try randomized shuffles that satisfy no vertical repeat & no duplicate row signature
    for (let attempt = 0; attempt < 80; attempt++) {
      const candidate = shuffleInPlace([...keyRow], rand);
      const hasVerticalCollision = candidate.some((val, colIdx) => val === prevRow[colIdx]);
      if (hasVerticalCollision) continue;

      const sig = candidate.join(',');
      if (!usedSignatures.has(sig) || attempt > 45) {
        chosen = candidate;
        break;
      }
    }

    // Deterministic derangement fallback (cyclic shift) if random retries exhausted
    if (!chosen) {
      const shift = 1 + (Math.floor(rand() * (safeCols - 1)) % (safeCols - 1));
      chosen = prevRow.map((_, idx) => prevRow[(idx + shift) % safeCols]);
    }

    usedSignatures.add(chosen.join(','));
    grid.push(chosen);
  }

  return grid;
}

export interface PracticeSheetData {
  sheetNumber: number;
  grid: number[][];
}

export interface AnswerKeyPageData {
  answerPageNumber: number;
  totalAnswerPages: number;
  sheets: PracticeSheetData[];
}

export function buildWorksheetPacket(
  columns: number,
  rows: number,
  sheetCount: number,
  seed: number,
  includeAnswerKey: boolean
): {
  practiceSheets: PracticeSheetData[];
  answerKeyPages: AnswerKeyPageData[];
  totalPages: number;
} {
  const safeCount = Math.max(1, Math.min(5, Math.round(sheetCount)));
  const practiceSheets: PracticeSheetData[] = Array.from({ length: safeCount }, (_, idx) => ({
    sheetNumber: idx + 1,
    grid: generateBalancedGrid(columns, rows, seed, idx),
  }));

  const answerKeyPages: AnswerKeyPageData[] = [];
  if (includeAnswerKey) {
    // 1 sheet => 1 full-size answer key; 2-4 sheets => 1 compact 2x2 answer key; 5 sheets => 2 compact answer keys (4 + 1)
    const perPage = safeCount === 1 ? 1 : 4;
    const totalAnswerPages = Math.ceil(safeCount / perPage);
    for (let p = 0; p < totalAnswerPages; p++) {
      answerKeyPages.push({
        answerPageNumber: p + 1,
        totalAnswerPages,
        sheets: practiceSheets.slice(p * perPage, (p + 1) * perPage),
      });
    }
  }

  return {
    practiceSheets,
    answerKeyPages,
    totalPages: practiceSheets.length + answerKeyPages.length,
  };
}
