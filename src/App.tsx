import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { THEME_OPTIONS, WorksheetCanvas } from './components/WorksheetCanvas';
import { ShapeKeyEditor } from './components/ShapeKeyEditor';
import { SHAPE_MAP, type ShapeId } from './data/shapeLibrary';
import type { HostContext, HostTier, PaperSize, ThemeId, ToastNotice } from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  DEFAULT_SLOTS,
  DIFFICULTY_PRESETS,
  SHAPE_PACKS,
  buildWorksheetPacket,
  cloneSlots,
  getShapePackSlots,
  sanitizeSlots,
  type DifficultyPresetId,
  type ShapeKeySlot,
  type ShapePackId,
} from './utils/worksheetEngine';

interface WorksheetFormState extends Record<string, unknown> {
  title: string;
  instructions: string;
  showNameDate: boolean;
  columns: number;
  rows: number;
  sheetCount: number;
  includeAnswerKey: boolean;
  seed: number;
  slots: ShapeKeySlot[];
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'color-code-worksheet-generator';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const DEFAULT_FORM_STATE: WorksheetFormState = {
  title: 'Color Code Match',
  instructions: 'Look at the color key above and color each matching shape below.',
  showNameDate: true,
  columns: 4,
  rows: 4,
  sheetCount: 1,
  includeAnswerKey: false,
  seed: 1042,
  slots: cloneSlots(DEFAULT_SLOTS),
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));

function clampInt(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(raw)));
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: WorksheetFormState
): WorksheetFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 60) : defaults.title;
  const instructions =
    typeof raw.instructions === 'string'
      ? raw.instructions.slice(0, 100)
      : defaults.instructions;
  const showNameDate =
    typeof raw.showNameDate === 'boolean' ? raw.showNameDate : defaults.showNameDate;
  const columns = clampInt(raw.columns, 3, 5, defaults.columns);
  const rows = clampInt(raw.rows, 3, 6, defaults.rows);
  const sheetCount = clampInt(raw.sheetCount, 1, 5, defaults.sheetCount);
  const includeAnswerKey =
    typeof raw.includeAnswerKey === 'boolean'
      ? raw.includeAnswerKey
      : defaults.includeAnswerKey;
  const seed = clampInt(raw.seed, 1, 999999, defaults.seed);
  const slots = sanitizeSlots(raw.slots);
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    title,
    instructions,
    showNameDate,
    columns,
    rows,
    sheetCount,
    includeAnswerKey,
    seed,
    slots,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

function detectActivePack(slots: ShapeKeySlot[], columns: number): ShapePackId | null {
  for (const pack of SHAPE_PACKS) {
    let matches = true;
    for (let i = 0; i < columns; i++) {
      if (slots[i]?.shapeId !== pack.slots[i]?.shapeId) {
        matches = false;
        break;
      }
    }
    if (matches) {
      return pack.id;
    }
  }
  return null;
}

function detectDifficultyPreset(
  columns: number,
  rows: number,
  packId: ShapePackId | null
): DifficultyPresetId {
  for (const preset of DIFFICULTY_PRESETS) {
    if (preset.columns === columns && preset.rows === rows && preset.packId === packId) {
      return preset.id;
    }
  }
  return 'custom';
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    title,
    instructions,
    showNameDate,
    columns,
    rows,
    sheetCount,
    includeAnswerKey,
    seed,
    slots,
    paperSize,
    themeId,
  } = formState;

  const updateFormField = useCallback(
    <K extends keyof WorksheetFormState>(field: K, value: WorksheetFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const packet = useMemo(
    () => buildWorksheetPacket(columns, rows, sheetCount, seed, includeAnswerKey),
    [columns, rows, sheetCount, seed, includeAnswerKey]
  );
  const totalPages = packet.totalPages;

  const activePackId = useMemo(
    () => detectActivePack(slots, columns),
    [slots, columns]
  );
  const activeDifficulty = useMemo(
    () => detectDifficultyPreset(columns, rows, activePackId),
    [columns, rows, activePackId]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = totalPages;
  }, [totalPages]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState({
      ...DEFAULT_FORM_STATE,
      slots: cloneSlots(DEFAULT_SLOTS),
    });
    showToast({
      tone: 'info',
      title: 'Worksheet reset',
      detail: 'Restored default 4×4 Classic Mix layout, US Letter size, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleApplyDifficulty = useCallback(
    (presetId: Exclude<DifficultyPresetId, 'custom'>) => {
      const preset =
        DIFFICULTY_PRESETS.find((item) => item.id === presetId) ?? DIFFICULTY_PRESETS[1];
      setFormState((prev) => ({
        ...prev,
        columns: preset.columns,
        rows: preset.rows,
        slots: getShapePackSlots(preset.packId),
      }));
    },
    [setFormState]
  );

  const handleSelectPack = useCallback(
    (packId: ShapePackId) => {
      setFormState((prev) => ({
        ...prev,
        slots: getShapePackSlots(packId),
      }));
    },
    [setFormState]
  );

  const handleUpdateSlotShape = useCallback(
    (slotIndex: number, shapeId: ShapeId) => {
      const def = SHAPE_MAP[shapeId];
      setFormState((prev) => {
        const nextSlots = cloneSlots(prev.slots);
        if (!nextSlots[slotIndex]) {
          return prev;
        }
        nextSlots[slotIndex] = {
          shapeId,
          colors: [...def.defaultColors] as [string, string, string],
        };
        return { ...prev, slots: nextSlots };
      });
    },
    [setFormState]
  );

  const handleUpdateSlotColor = useCallback(
    (slotIndex: number, zoneIndex: number, hex: string) => {
      setFormState((prev) => {
        const nextSlots = cloneSlots(prev.slots);
        const target = nextSlots[slotIndex];
        if (!target || zoneIndex < 0 || zoneIndex > 2) {
          return prev;
        }
        target.colors[zoneIndex] = hex;
        return { ...prev, slots: nextSlots };
      });
    },
    [setFormState]
  );

  const handleShuffle = useCallback(() => {
    setFormState((prev) => {
      const nextSeed = ((prev.seed * 73 + 137) % 900000) + 1;
      return { ...prev, seed: nextSeed === prev.seed ? nextSeed + 1 : nextSeed };
    });
  }, [setFormState]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount: totalPages,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, totalPages);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const answerKeySummary =
    sheetCount === 1
      ? 'Adds 1 full-size completed answer sheet'
      : sheetCount <= 4
        ? 'Adds 1 compact multi-sheet answer key'
        : 'Adds 2 compact multi-sheet answer keys';

  const controls = (
    <>
      {/* 1. Sheet Content */}
      <section aria-labelledby="section-content" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-content" className="text-xs font-semibold text-slate-900">
            1. Sheet Content
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-title" className="text-xs font-medium text-slate-700">
              Worksheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/60
            </span>
          </div>
          <input
            id="sheet-title"
            type="text"
            value={title}
            maxLength={60}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Color Code Match"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sheet-instructions" className="text-xs font-medium text-slate-700">
              Instructions
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {instructions.length}/100
            </span>
          </div>
          <input
            id="sheet-instructions"
            type="text"
            value={instructions}
            maxLength={100}
            onChange={(e) => updateFormField('instructions', e.target.value)}
            placeholder="Look at the color key above and color each matching shape below."
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
          <span className="text-xs font-medium text-slate-700">
            Show Name &amp; Date header line
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showNameDate}
            onClick={() => updateFormField('showNameDate', !showNameDate)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
              showNameDate ? 'bg-slate-900' : 'bg-slate-200'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                showNameDate ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </label>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Grid & Pages */}
      <section aria-labelledby="section-grid" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-grid" className="text-xs font-semibold text-slate-900">
            2. Grid &amp; Pages
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular">
            {totalPages} {totalPages === 1 ? 'page' : 'pages'} total
          </span>
        </div>

        {/* Difficulty Presets */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Difficulty Preset</span>
          <div className="grid grid-cols-3 gap-2" role="group" aria-label="Difficulty presets">
            {DIFFICULTY_PRESETS.map((preset) => {
              const isSelected = activeDifficulty === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleApplyDifficulty(preset.id)}
                  className={`px-2 py-2 rounded-xl border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold block leading-tight">
                    {preset.label}
                  </span>
                  <span
                    className={`text-[10px] font-tabular block mt-0.5 leading-tight ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.detail}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Columns & Rows */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">Key Shapes</span>
            <div
              role="group"
              aria-label="Number of key shapes"
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
            >
              {[3, 4, 5].map((count) => {
                const isSelected = columns === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateFormField('columns', count)}
                    className={`py-1.5 rounded-lg text-xs font-semibold font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 block">Practice Rows</span>
            <div
              role="group"
              aria-label="Number of practice rows"
              className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
            >
              {[3, 4, 5, 6].map((count) => {
                const isSelected = rows === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => updateFormField('rows', count)}
                    className={`py-1.5 rounded-lg text-xs font-semibold font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unique Pages (1-5) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Unique Practice Sheets</span>
            <span className="text-[11px] text-slate-500 font-tabular">
              {columns * rows} shapes / sheet
            </span>
          </div>
          <div
            role="group"
            aria-label="Number of unique practice sheets"
            className="grid grid-cols-5 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {[1, 2, 3, 4, 5].map((count) => {
              const isSelected = sheetCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('sheetCount', count)}
                  className={`py-1.5 rounded-lg text-xs font-semibold font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        {/* Include Answer Key Toggle */}
        <div className="flex items-start justify-between gap-3 pt-0.5">
          <div className="min-w-0">
            <span className="text-xs font-medium text-slate-700 block">
              Include Answer Key
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {answerKeySummary}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeAnswerKey}
            aria-label="Include Answer Key"
            onClick={() => updateFormField('includeAnswerKey', !includeAnswerKey)}
            className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 ${
              includeAnswerKey ? 'bg-slate-900' : 'bg-slate-200'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                includeAnswerKey ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Shape & Color Key */}
      <ShapeKeyEditor
        columns={columns}
        slots={slots}
        activePackId={activePackId}
        onSelectPack={handleSelectPack}
        onUpdateSlotShape={handleUpdateSlotShape}
        onUpdateSlotColor={handleUpdateSlotColor}
        onShuffle={handleShuffle}
      />

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Classroom Tips
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) matte paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print in Color at 100% Scale
          </strong>
          Use color mode so the top Color Key prints clearly, and disable &ldquo;Fit to
          Page&rdquo; so every shape outline stays crisp and evenly spaced.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Match Crayons Before Printing
          </strong>
          Customize each slot&apos;s color swatches to match the exact crayons, colored
          pencils, or dot markers your learners have on hand.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Reuse with Dry-Erase Pockets
          </strong>
          Slip printed sheets into clear dry-erase sleeves or laminate them so students
          can practice repeatedly with colored dry-erase markers.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Color Code Worksheet Generator"
      toolSubtitle="Customize shapes, color keys, grid size, pages & themes"
      paper={paper}
      pageCount={totalPages}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <WorksheetCanvas
          title={title}
          instructions={instructions}
          showNameDate={showNameDate}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          columns={columns}
          rows={rows}
          slots={slots}
          practiceSheets={packet.practiceSheets}
          answerKeyPages={packet.answerKeyPages}
          totalPages={totalPages}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
