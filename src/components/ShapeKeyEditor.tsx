import { useState } from 'react';
import { Check, Shuffle } from 'lucide-react';
import {
  CRAYON_SWATCHES,
  SHAPE_CATALOG,
  SHAPE_MAP,
  ShapeThumbnail,
  type ShapeId,
} from '../data/shapeLibrary';
import {
  SHAPE_PACKS,
  type ShapeKeySlot,
  type ShapePackId,
} from '../utils/worksheetEngine';

interface ShapeKeyEditorProps {
  columns: number;
  slots: ShapeKeySlot[];
  activePackId: ShapePackId | null;
  onSelectPack: (packId: ShapePackId) => void;
  onUpdateSlotShape: (slotIndex: number, shapeId: ShapeId) => void;
  onUpdateSlotColor: (slotIndex: number, zoneIndex: number, hex: string) => void;
  onShuffle: () => void;
}

export function ShapeKeyEditor({
  columns,
  slots,
  activePackId,
  onSelectPack,
  onUpdateSlotShape,
  onUpdateSlotColor,
  onShuffle,
}: ShapeKeyEditorProps) {
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);

  const safeSelectedIndex = Math.min(selectedSlotIndex, columns - 1);
  const activeSlots = slots.slice(0, columns);
  const currentSlot = activeSlots[safeSelectedIndex] ?? activeSlots[0];
  const currentDef = SHAPE_MAP[currentSlot.shapeId];

  return (
    <section aria-labelledby="section-shapes" className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="section-shapes" className="text-xs font-semibold text-slate-900">
          3. Shape &amp; Color Key
        </h2>
        <button
          type="button"
          onClick={onShuffle}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Shuffle Grids</span>
        </button>
      </div>

      {/* Shape Pack Presets */}
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-slate-700 block">Shape Packs</span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Shape pack presets">
          {SHAPE_PACKS.map((pack) => {
            const isSelected = activePackId === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectPack(pack.id)}
                className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-semibold block truncate">{pack.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Slot Selector Strip */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-700">Edit Key Slot</span>
          <span className="text-[11px] text-slate-500 font-tabular">
            Slot {safeSelectedIndex + 1} · {currentDef.label}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Color key slots"
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {activeSlots.map((slot, idx) => {
            const isSelected = idx === safeSelectedIndex;
            const def = SHAPE_MAP[slot.shapeId];
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Key slot ${idx + 1}: ${def.label}`}
                onClick={() => setSelectedSlotIndex(idx)}
                className={`py-2 px-1 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <ShapeThumbnail shapeId={slot.shapeId} colors={slot.colors} size={28} />
                <span
                  className={`text-[10px] font-semibold font-tabular leading-none ${
                    isSelected ? 'text-slate-900' : 'text-slate-500'
                  }`}
                >
                  #{idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {/* Inline Active Slot Editor */}
        <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
          {/* Shape Catalog Grid */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-slate-600 block">
              Shape for Slot #{safeSelectedIndex + 1}
            </span>
            <div
              role="radiogroup"
              aria-label={`Select shape for slot ${safeSelectedIndex + 1}`}
              className="grid grid-cols-5 gap-1.5"
            >
              {SHAPE_CATALOG.map((shape) => {
                const isSelected = currentSlot.shapeId === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    title={shape.label}
                    aria-label={shape.label}
                    onClick={() => onUpdateSlotShape(safeSelectedIndex, shape.id)}
                    className={`h-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                      isSelected
                        ? 'border-slate-900 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.1)] ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <ShapeThumbnail
                      shapeId={shape.id}
                      colors={isSelected ? currentSlot.colors : shape.defaultColors}
                      size={24}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zone Color Swatches */}
          <div className="space-y-2.5 pt-1 border-t border-slate-200/80">
            {currentDef.zoneLabels.map((zoneLabel, zoneIdx) => {
              const activeHex = currentSlot.colors[zoneIdx] ?? CRAYON_SWATCHES[0].hex;
              const activeSwatchName =
                CRAYON_SWATCHES.find(
                  (swatch) => swatch.hex.toLowerCase() === activeHex.toLowerCase()
                )?.name ?? activeHex;

              return (
                <div key={`${currentDef.id}-zone-${zoneIdx}`} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-slate-600">{zoneLabel}</span>
                    <span className="text-slate-500">{activeSwatchName}</span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label={`${zoneLabel} color for slot ${safeSelectedIndex + 1}`}
                    className="grid grid-cols-6 gap-1.5"
                  >
                    {CRAYON_SWATCHES.map((swatch) => {
                      const isColorSelected =
                        swatch.hex.toLowerCase() === activeHex.toLowerCase();
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          role="radio"
                          aria-checked={isColorSelected}
                          aria-label={swatch.name}
                          title={swatch.name}
                          onClick={() =>
                            onUpdateSlotColor(safeSelectedIndex, zoneIdx, swatch.hex)
                          }
                          style={{ backgroundColor: swatch.hex }}
                          className={`h-7 rounded-lg border transition-transform flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 ${
                            isColorSelected
                              ? 'border-slate-900 ring-2 ring-slate-900/25 scale-[1.03]'
                              : 'border-slate-900/15 hover:scale-[1.04]'
                          }`}
                        >
                          {isColorSelected ? (
                            <Check
                              className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_1px_rgba(15,23,42,0.6)]"
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
