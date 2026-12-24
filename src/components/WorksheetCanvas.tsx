import React from 'react';
import type { HostTier, PaperConfig, ThemeId, ThemeOption } from '../types/print';
import { VectorShapePrimitives } from '../data/shapeLibrary';
import type {
  AnswerKeyPageData,
  PracticeSheetData,
  ShapeKeySlot,
} from '../utils/worksheetEngine';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Clean black-and-white outlines with colored key row only',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#F2C138]'],
  },
  {
    id: 'classroom-bright',
    name: 'Classroom Bright',
    description: 'Cobalt header accent with soft sky color-key tray',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1D4ED8]', 'bg-[#DBEAFE]'],
  },
  {
    id: 'warm-pastel',
    name: 'Warm Pastel',
    description: 'Soft ivory paper with sage accents and calm charcoal ink',
    isPro: true,
    swatchClasses: ['bg-[#FDF9F3]', 'bg-[#3F6A5E]', 'bg-[#E9DFCF]'],
  },
  {
    id: 'classic-academy',
    name: 'Classic Academy',
    description: 'Navy hairline rules, warm gold divider & classic serif type',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1B365D]', 'bg-[#A6864B]'],
  },
];

interface ThemeVectorPalette {
  pageFill: string;
  headingFill: string;
  subtitleFill: string;
  mutedFill: string;
  cardFill: string;
  keyCardFill: string;
  cardStroke: string;
  shapeStroke: string;
  shapeBlankFill: string;
  dividerStroke: string;
  keyTrayFill: string | null;
  keyTrayStroke: string | null;
  headerBandFill: string | null;
  headerBandTitleFill: string | null;
  headerBandSubFill: string | null;
  topRuleStroke: string | null;
  accentFill: string;
  titleFont: string;
  bodyFont: string;
  metaFont: string;
  centeredHeader: boolean;
}

const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    headingFill: '#111111',
    subtitleFill: '#475569',
    mutedFill: '#64748B',
    cardFill: '#FFFFFF',
    keyCardFill: '#FFFFFF',
    cardStroke: '#111111',
    shapeStroke: '#111111',
    shapeBlankFill: '#FFFFFF',
    dividerStroke: '#CBD5E1',
    keyTrayFill: null,
    keyTrayStroke: null,
    headerBandFill: null,
    headerBandTitleFill: null,
    headerBandSubFill: null,
    topRuleStroke: null,
    accentFill: '#111111',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    centeredHeader: true,
  },
  'classroom-bright': {
    pageFill: '#FFFFFF',
    headingFill: '#0F172A',
    subtitleFill: '#334155',
    mutedFill: '#64748B',
    cardFill: '#FFFFFF',
    keyCardFill: '#FFFFFF',
    cardStroke: '#1E293B',
    shapeStroke: '#0F172A',
    shapeBlankFill: '#FFFFFF',
    dividerStroke: '#BFDBFE',
    keyTrayFill: '#F0F7FF',
    keyTrayStroke: '#BFDBFE',
    headerBandFill: '#1D4ED8',
    headerBandTitleFill: '#FFFFFF',
    headerBandSubFill: '#DBEAFE',
    topRuleStroke: null,
    accentFill: '#1D4ED8',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    centeredHeader: false,
  },
  'warm-pastel': {
    pageFill: '#FDF9F3',
    headingFill: '#2F2A26',
    subtitleFill: '#5C534B',
    mutedFill: '#7D7268',
    cardFill: '#FFFFFF',
    keyCardFill: '#FFFFFF',
    cardStroke: '#3F6A5E',
    shapeStroke: '#2F2A26',
    shapeBlankFill: '#FFFFFF',
    dividerStroke: '#D8CEBF',
    keyTrayFill: '#F4EDE2',
    keyTrayStroke: '#E2D7C5',
    headerBandFill: null,
    headerBandTitleFill: null,
    headerBandSubFill: null,
    topRuleStroke: '#3F6A5E',
    accentFill: '#3F6A5E',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
    centeredHeader: true,
  },
  'classic-academy': {
    pageFill: '#FFFFFF',
    headingFill: '#1B365D',
    subtitleFill: '#475B75',
    mutedFill: '#64748B',
    cardFill: '#FFFFFF',
    keyCardFill: '#FFFFFF',
    cardStroke: '#1B365D',
    shapeStroke: '#1B365D',
    shapeBlankFill: '#FFFFFF',
    dividerStroke: '#A6864B',
    keyTrayFill: '#F8FAFC',
    keyTrayStroke: '#CBD5E1',
    headerBandFill: null,
    headerBandTitleFill: null,
    headerBandSubFill: null,
    topRuleStroke: '#1B365D',
    accentFill: '#1B365D',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Times", Georgia, serif',
    metaFont: '"Times", Georgia, serif',
    centeredHeader: true,
  },
};

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

export interface WorksheetCanvasProps {
  title: string;
  instructions: string;
  showNameDate: boolean;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  columns: number;
  rows: number;
  slots: ShapeKeySlot[];
  practiceSheets: PracticeSheetData[];
  answerKeyPages: AnswerKeyPageData[];
  totalPages: number;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

interface ShapeCardRenderArgs {
  x: number;
  y: number;
  w: number;
  h: number;
  rx: number;
  slot: ShapeKeySlot;
  colored: boolean;
  cardFill: string;
  cardStroke: string;
  cardStrokeWidth: number;
  shapeStroke: string;
  shapeStrokeTargetPt: number;
  shapeBlankFill: string;
}

function renderShapeCard({
  x,
  y,
  w,
  h,
  rx,
  slot,
  colored,
  cardFill,
  cardStroke,
  cardStrokeWidth,
  shapeStroke,
  shapeStrokeTargetPt,
  shapeBlankFill,
}: ShapeCardRenderArgs) {
  const shapeSize = Math.min(w * 0.78, h * 0.8);
  const scale = shapeSize / 100;
  const shapeX = x + (w - shapeSize) / 2;
  const shapeY = y + (h - shapeSize) / 2;
  const localStrokeWidth = Math.max(1.8, Math.min(6, shapeStrokeTargetPt / Math.max(scale, 0.15)));

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        ry={rx}
        fill={cardFill}
        stroke={cardStroke}
        strokeWidth={cardStrokeWidth}
      />
      <g transform={`translate(${shapeX.toFixed(2)} ${shapeY.toFixed(2)}) scale(${scale.toFixed(4)})`}>
        <VectorShapePrimitives
          shapeId={slot.shapeId}
          colors={slot.colors}
          colored={colored}
          strokeColor={shapeStroke}
          strokeWidth={localStrokeWidth}
          blankFill={shapeBlankFill}
        />
      </g>
    </g>
  );
}

export function WorksheetCanvas({
  title,
  instructions,
  showNameDate,
  paper,
  themeId,
  hostTier = 'free',
  columns,
  rows,
  slots,
  practiceSheets,
  answerKeyPages,
  totalPages,
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: WorksheetCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const activeSlots = slots.slice(0, columns);
  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;
  const footerY = innerY + innerH - 6;

  const displayTitle = clampText(title || 'Color Code Match', 56);
  const displayInstructions = clampText(
    instructions || 'Look at the color key above and color each matching shape below.',
    96
  );

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Renders the clean worksheet header for full-page Practice Sheets and Full-Page Answer Keys
  const renderSheetHeader = (options: {
    pageTitle: string;
    pageSubtitle: string;
    showStudentFields: boolean;
    sheetBadge?: string;
  }) => {
    const { pageTitle, pageSubtitle, showStudentFields, sheetBadge } = options;

    if (palette.headerBandFill) {
      // Classroom Bright Pro Header
      const bandTop = showStudentFields ? innerY + 26 : innerY;
      const bandH = 62;
      return {
        headerBottomY: bandTop + bandH + 14,
        node: (
          <g>
            {showStudentFields ? (
              <g>
                <text
                  x={innerX}
                  y={innerY + 13}
                  fill={palette.subtitleFill}
                  fontFamily={palette.bodyFont}
                  fontSize={10}
                  fontWeight={600}
                  dominantBaseline="alphabetic"
                >
                  Name:
                </text>
                <line
                  x1={innerX + 36}
                  y1={innerY + 14}
                  x2={innerX + innerW * 0.62}
                  y2={innerY + 14}
                  stroke="#94A3B8"
                  strokeWidth={0.9}
                />
                <text
                  x={innerX + innerW * 0.68}
                  y={innerY + 13}
                  fill={palette.subtitleFill}
                  fontFamily={palette.bodyFont}
                  fontSize={10}
                  fontWeight={600}
                  dominantBaseline="alphabetic"
                >
                  Date:
                </text>
                <line
                  x1={innerX + innerW * 0.68 + 30}
                  y1={innerY + 14}
                  x2={innerX + innerW}
                  y2={innerY + 14}
                  stroke="#94A3B8"
                  strokeWidth={0.9}
                />
              </g>
            ) : null}

            <rect
              x={innerX}
              y={bandTop}
              width={innerW}
              height={bandH}
              rx={10}
              ry={10}
              fill={palette.headerBandFill}
            />
            <text
              x={innerX + 18}
              y={bandTop + 28}
              fill={palette.headerBandTitleFill ?? '#FFFFFF'}
              fontFamily={palette.titleFont}
              fontSize={19}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              {pageTitle}
            </text>
            <text
              x={innerX + 18}
              y={bandTop + 47}
              fill={palette.headerBandSubFill ?? '#DBEAFE'}
              fontFamily={palette.bodyFont}
              fontSize={10}
              fontWeight={400}
              dominantBaseline="alphabetic"
            >
              {pageSubtitle}
            </text>
            {sheetBadge ? (
              <text
                x={innerX + innerW - 16}
                y={bandTop + 26}
                fill="#DBEAFE"
                fontFamily={palette.metaFont}
                fontSize={9.5}
                fontWeight={700}
                textAnchor="end"
                dominantBaseline="alphabetic"
              >
                {sheetBadge}
              </text>
            ) : null}
          </g>
        ),
      };
    }

    // Minimalist Centered Header (Ink Saver, Warm Pastel, Classic Academy)
    let cursorY = innerY;
    const elements: React.ReactNode[] = [];

    if (showStudentFields) {
      elements.push(
        <g key="student-fields">
          <text
            x={innerX}
            y={cursorY + 13}
            fill={palette.subtitleFill}
            fontFamily={palette.bodyFont}
            fontSize={10}
            fontWeight={600}
            dominantBaseline="alphabetic"
          >
            Name:
          </text>
          <line
            x1={innerX + 36}
            y1={cursorY + 14}
            x2={innerX + innerW * 0.62}
            y2={cursorY + 14}
            stroke={palette.dividerStroke}
            strokeWidth={0.9}
          />
          <text
            x={innerX + innerW * 0.68}
            y={cursorY + 13}
            fill={palette.subtitleFill}
            fontFamily={palette.bodyFont}
            fontSize={10}
            fontWeight={600}
            dominantBaseline="alphabetic"
          >
            Date:
          </text>
          <line
            x1={innerX + innerW * 0.68 + 30}
            y1={cursorY + 14}
            x2={innerX + innerW}
            y2={cursorY + 14}
            stroke={palette.dividerStroke}
            strokeWidth={0.9}
          />
        </g>
      );
      cursorY += 28;
    }

    if (palette.topRuleStroke) {
      elements.push(
        <line
          key="top-rule"
          x1={innerX}
          y1={cursorY + 2}
          x2={innerX + innerW}
          y2={cursorY + 2}
          stroke={palette.topRuleStroke}
          strokeWidth={themeId === 'classic-academy' ? 1.4 : 1.8}
        />
      );
      if (themeId === 'classic-academy') {
        elements.push(
          <line
            key="top-rule-inner"
            x1={innerX}
            y1={cursorY + 5}
            x2={innerX + innerW}
            y2={cursorY + 5}
            stroke={palette.dividerStroke}
            strokeWidth={0.6}
          />
        );
      }
      cursorY += 12;
    }

    elements.push(
      <text
        key="title"
        x={centerX}
        y={cursorY + 22}
        fill={palette.headingFill}
        fontFamily={palette.titleFont}
        fontSize={themeId === 'classic-academy' ? 21 : 20}
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="alphabetic"
      >
        {pageTitle}
      </text>
    );

    elements.push(
      <text
        key="instructions"
        x={centerX}
        y={cursorY + 41}
        fill={palette.subtitleFill}
        fontFamily={palette.bodyFont}
        fontSize={10.5}
        fontWeight={400}
        textAnchor="middle"
        dominantBaseline="alphabetic"
      >
        {pageSubtitle}
      </text>
    );

    if (sheetBadge) {
      elements.push(
        <text
          key="badge"
          x={innerX + innerW}
          y={cursorY + 18}
          fill={palette.mutedFill}
          fontFamily={palette.metaFont}
          fontSize={8.5}
          fontWeight={600}
          textAnchor="end"
          dominantBaseline="alphabetic"
        >
          {sheetBadge}
        </text>
      );
    }

    return {
      headerBottomY: cursorY + 56,
      node: <g>{elements}</g>,
    };
  };

  // Renders a full-page Key Row + Practice Grid (colored=false for practice, colored=true for full-size Answer Key)
  const renderFullGridBody = (
    grid: number[][],
    bodyTopY: number,
    isAnswerFilled: boolean
  ) => {
    const bodyBottomY = footerY - 22;
    const availH = Math.max(240, bodyBottomY - bodyTopY);

    const hasKeyTray = Boolean(palette.keyTrayFill);
    const trayPadX = hasKeyTray ? 10 : 0;
    const trayPadTop = hasKeyTray ? 18 : 13;
    const trayPadBottom = hasKeyTray ? 10 : 0;

    const gridW = innerW - trayPadX * 2;
    const colGap = columns >= 5 ? 9 : 12;
    const rowGap = rows >= 6 ? 8 : 10;
    const sectionGap = hasKeyTray ? 18 : 22;

    const cardW = (gridW - (columns - 1) * colGap) / columns;
    const totalVerticalOverhead =
      trayPadTop + trayPadBottom + sectionGap + (rows - 1) * rowGap;
    const maxCardH = (availH - totalVerticalOverhead) / (1 + rows);
    const cardH = Math.max(46, Math.min(maxCardH, cardW * 0.78));

    const totalBlockH =
      trayPadTop + cardH + trayPadBottom + sectionGap + rows * cardH + (rows - 1) * rowGap;
    const startY = bodyTopY + Math.max(0, (availH - totalBlockH) * 0.32);

    const keyCardsX = innerX + trayPadX;
    const keyCardsY = startY + trayPadTop;
    const keyTrayH = trayPadTop + cardH + trayPadBottom;
    const practiceStartY = startY + keyTrayH + sectionGap;
    const dividerY = startY + keyTrayH + sectionGap / 2;

    const cardRadius = Math.max(5, Math.min(8, cardH * 0.09));
    const cardStrokeW = columns >= 5 || rows >= 6 ? 1.45 : 1.65;
    const shapeStrokeTargetPt = columns >= 5 || rows >= 6 ? 1.55 : 1.85;

    return (
      <g>
        {/* Optional Subtle Key Row Tray (Pro Themes) */}
        {hasKeyTray ? (
          <rect
            x={innerX}
            y={startY}
            width={innerW}
            height={keyTrayH}
            rx={10}
            ry={10}
            fill={palette.keyTrayFill ?? 'none'}
            stroke={palette.keyTrayStroke ?? 'none'}
            strokeWidth={0.9}
          />
        ) : null}

        {/* Quiet Key Row Label */}
        <text
          x={keyCardsX + 2}
          y={keyCardsY - 5}
          fill={palette.mutedFill}
          fontFamily={palette.metaFont}
          fontSize={8}
          fontWeight={700}
          letterSpacing={0.8}
          dominantBaseline="alphabetic"
        >
          COLOR KEY
        </text>

        {/* Top Model Key Cards (Always Colored) */}
        {activeSlots.map((slot, colIdx) => {
          const cx = keyCardsX + colIdx * (cardW + colGap);
          return (
            <g key={`key-${colIdx}`}>
              {renderShapeCard({
                x: cx,
                y: keyCardsY,
                w: cardW,
                h: cardH,
                rx: cardRadius,
                slot,
                colored: true,
                cardFill: palette.keyCardFill,
                cardStroke: palette.cardStroke,
                cardStrokeWidth: cardStrokeW,
                shapeStroke: palette.shapeStroke,
                shapeStrokeTargetPt,
                shapeBlankFill: palette.shapeBlankFill,
              })}
            </g>
          );
        })}

        {/* Minimalist Divider between Key & Practice Grid */}
        {!hasKeyTray || themeId === 'classic-academy' ? (
          <line
            x1={innerX + 18}
            y1={dividerY}
            x2={innerX + innerW - 18}
            y2={dividerY}
            stroke={palette.dividerStroke}
            strokeWidth={themeId === 'classic-academy' ? 0.9 : 0.8}
            strokeDasharray={themeId === 'ink-saver' ? '4 4' : undefined}
          />
        ) : null}

        {/* Practice Grid Rows */}
        {grid.map((rowIndices, rowIdx) => {
          const ry = practiceStartY + rowIdx * (cardH + rowGap);
          return (
            <g key={`row-${rowIdx}`}>
              {rowIndices.map((slotIndex, colIdx) => {
                const slot = activeSlots[slotIndex] ?? activeSlots[0];
                const cx = keyCardsX + colIdx * (cardW + colGap);
                return (
                  <g key={`cell-${rowIdx}-${colIdx}`}>
                    {renderShapeCard({
                      x: cx,
                      y: ry,
                      w: cardW,
                      h: cardH,
                      rx: cardRadius,
                      slot,
                      colored: isAnswerFilled,
                      cardFill: palette.cardFill,
                      cardStroke: palette.cardStroke,
                      cardStrokeWidth: cardStrokeW,
                      shapeStroke: palette.shapeStroke,
                      shapeStrokeTargetPt,
                      shapeBlankFill: palette.shapeBlankFill,
                    })}
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  };

  // Renders compact 2-up or 2x2 Answer Key grids when sheetCount is 2..5
  const renderCompactAnswerKeyBody = (
    sheets: PracticeSheetData[],
    bodyTopY: number
  ) => {
    const bodyBottomY = footerY - 22;
    const availH = Math.max(260, bodyBottomY - bodyTopY);
    const panelCols = sheets.length <= 1 ? 1 : 2;
    const panelRows = sheets.length <= 2 ? 1 : 2;
    const panelGapX = 18;
    const panelGapY = 18;
    const panelW = (innerW - (panelCols - 1) * panelGapX) / panelCols;
    const panelH = Math.min(
      (availH - (panelRows - 1) * panelGapY) / panelRows,
      panelRows === 1 ? Math.min(availH, 420) : availH
    );

    const totalPanelsH = panelRows * panelH + (panelRows - 1) * panelGapY;
    const panelsStartY = bodyTopY + Math.max(0, (availH - totalPanelsH) * 0.25);

    return (
      <g>
        {sheets.map((sheet, idx) => {
          const pCol = idx % panelCols;
          const pRow = Math.floor(idx / panelCols);
          const px = innerX + pCol * (panelW + panelGapX);
          const py = panelsStartY + pRow * (panelH + panelGapY);

          const padX = 10;
          const labelH = 18;
          const padBottom = 10;
          const subW = panelW - padX * 2;
          const subAvailH = panelH - labelH - padBottom;

          const cGap = 4;
          const rGap = 4;
          const cellW = (subW - (columns - 1) * cGap) / columns;
          const cellH = Math.min(
            (subAvailH - (rows - 1) * rGap) / rows,
            cellW * 0.82
          );
          const gridTotalH = rows * cellH + (rows - 1) * rGap;
          const gridY = py + labelH + Math.max(0, (subAvailH - gridTotalH) / 2);

          return (
            <g key={`mini-sheet-${sheet.sheetNumber}`}>
              <rect
                x={px}
                y={py}
                width={panelW}
                height={panelH}
                rx={8}
                ry={8}
                fill={palette.keyTrayFill ?? '#FAFAFA'}
                stroke={palette.dividerStroke}
                strokeWidth={0.9}
              />
              <text
                x={px + padX}
                y={py + 13}
                fill={palette.headingFill}
                fontFamily={palette.metaFont}
                fontSize={9}
                fontWeight={700}
                dominantBaseline="alphabetic"
              >
                {`Sheet ${sheet.sheetNumber} Solution`}
              </text>

              {sheet.grid.map((rowIndices, rIdx) => {
                const ry = gridY + rIdx * (cellH + rGap);
                return (
                  <g key={`mini-r-${rIdx}`}>
                    {rowIndices.map((slotIndex, cIdx) => {
                      const slot = activeSlots[slotIndex] ?? activeSlots[0];
                      const cx = px + padX + cIdx * (cellW + cGap);
                      return (
                        <g key={`mini-c-${rIdx}-${cIdx}`}>
                          {renderShapeCard({
                            x: cx,
                            y: ry,
                            w: cellW,
                            h: cellH,
                            rx: 3.5,
                            slot,
                            colored: true,
                            cardFill: palette.cardFill,
                            cardStroke: palette.cardStroke,
                            cardStrokeWidth: 0.9,
                            shapeStroke: palette.shapeStroke,
                            shapeStrokeTargetPt: 1.0,
                            shapeBlankFill: palette.shapeBlankFill,
                          })}
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  };

  // Renders consistent footer metadata + conditional Free-only centered watermark
  const renderFooter = (leftLabel: string, pageNumber: number) => (
    <g>
      {themeId === 'classic-academy' ? (
        <line
          x1={innerX}
          y1={footerY - 13}
          x2={innerX + innerW}
          y2={footerY - 13}
          stroke={palette.dividerStroke}
          strokeWidth={0.6}
        />
      ) : null}

      <text
        x={innerX}
        y={footerY}
        fill={palette.mutedFill}
        fontFamily={palette.metaFont}
        fontSize={8}
        dominantBaseline="alphabetic"
      >
        {leftLabel}
      </text>

      {showFreeWatermark ? (
        <text
          x={centerX}
          y={footerY}
          fill="#949494"
          fontFamily={palette.bodyFont}
          fontSize={8}
          fontWeight={400}
          letterSpacing={0.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          PrintReadyTool.com
        </text>
      ) : null}

      <text
        x={innerX + innerW}
        y={footerY}
        fill={palette.headingFill}
        fontFamily={palette.metaFont}
        fontSize={8}
        fontWeight={700}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {`Page ${pageNumber} of ${totalPages}`}
      </text>
    </g>
  );

  return (
    <>
      {/* Practice Pages */}
      {practiceSheets.map((sheet, idx) => {
        const pageNumber = idx + 1;
        const sheetBadge =
          practiceSheets.length > 1
            ? `Sheet ${sheet.sheetNumber} of ${practiceSheets.length}`
            : undefined;
        const header = renderSheetHeader({
          pageTitle: displayTitle,
          pageSubtitle: displayInstructions,
          showStudentFields: showNameDate,
          sheetBadge,
        });

        return (
          <div
            key={`${paper.id}-practice-${sheet.sheetNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(idx, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${displayTitle} - Sheet ${sheet.sheetNumber} of ${practiceSheets.length}`}
            >
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />
              {header.node}
              {renderFullGridBody(sheet.grid, header.headerBottomY, false)}
              {renderFooter(
                `${columns}×${rows} Color Code · ${paper.shortLabel}`,
                pageNumber
              )}
            </svg>
          </div>
        );
      })}

      {/* Optional Answer Key Pages */}
      {answerKeyPages.map((ansPage, aIdx) => {
        const pageIndex = practiceSheets.length + aIdx;
        const pageNumber = pageIndex + 1;
        const isSingleFullAnswer = practiceSheets.length === 1 && ansPage.sheets.length === 1;
        const ansTitle = `${displayTitle} — Answer Key`;
        const ansSub = isSingleFullAnswer
          ? 'Completed color solution matching the top color code key.'
          : `Completed solutions for Sheets ${ansPage.sheets[0].sheetNumber}–${ansPage.sheets[ansPage.sheets.length - 1].sheetNumber}.`;

        const header = renderSheetHeader({
          pageTitle: clampText(ansTitle, 56),
          pageSubtitle: clampText(ansSub, 96),
          showStudentFields: false,
          sheetBadge:
            ansPage.totalAnswerPages > 1
              ? `Answer Key ${ansPage.answerPageNumber}/${ansPage.totalAnswerPages}`
              : 'Answer Key',
        });

        return (
          <div
            key={`${paper.id}-answer-${ansPage.answerPageNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={`${displayTitle} Answer Key - Page ${pageNumber} of ${totalPages}`}
            >
              <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />
              {header.node}
              {isSingleFullAnswer
                ? renderFullGridBody(ansPage.sheets[0].grid, header.headerBottomY, true)
                : renderCompactAnswerKeyBody(ansPage.sheets, header.headerBottomY)}
              {renderFooter(`Answer Key · ${paper.shortLabel}`, pageNumber)}
            </svg>
          </div>
        );
      })}
    </>
  );
}
