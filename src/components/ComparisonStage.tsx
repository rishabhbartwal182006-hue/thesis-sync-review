import React, { useRef, useState } from 'react';
import { diffWords } from 'diff';
import {
  Columns2,
  Eye,
  FileDiff,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CompareMode, PageContent, ReviewComment } from '../types';

interface ComparisonStageProps {
  beforePage?: PageContent;
  afterPage: PageContent;
  beforeLabel: string;
  afterLabel: string;
  compareMode: CompareMode;
  onCompareModeChange: (mode: CompareMode) => void;
  pins: ReviewComment[];
  pinMode: boolean;
  onTogglePinMode: () => void;
  onPlacePin: (x: number, y: number) => void;
  selectedCommentId: string | null;
  onSelectComment: (id: string) => void;
}

export const ComparisonStage: React.FC<ComparisonStageProps> = ({
  beforePage,
  afterPage,
  beforeLabel,
  afterLabel,
  compareMode,
  onCompareModeChange,
  pins,
  pinMode,
  onTogglePinMode,
  onPlacePin,
  selectedCommentId,
  onSelectComment,
}) => {
  const [sliderPos, setSliderPos] = useState(50);
  const [overlayOpacity, setOverlayOpacity] = useState(55);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const hasBefore = Boolean(beforePage);
  const activeMode: CompareMode = !hasBefore && compareMode !== 'single' ? 'single' : compareMode;

  const updateSliderFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(pct);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pinMode) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    onPlacePin(x, y);
  };

  const renderPins = () =>
    pins
      .filter((p) => typeof p.x === 'number' && typeof p.y === 'number')
      .map((pin, idx) => {
        const isSelected = pin.id === selectedCommentId;
        const colorClass =
          pin.status === 'resolved'
            ? 'bg-emerald-500 border-emerald-200 text-white'
            : pin.category === 'approved'
            ? 'bg-sky-500 border-sky-200 text-white'
            : 'bg-amber-500 border-amber-100 text-slate-950';

        return (
          <button
            key={pin.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectComment(pin.id);
            }}
            title={`${pin.author}: ${pin.text}`}
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-30 w-7 h-7 rounded-full border-2 font-bold text-xs flex items-center justify-center shadow-lg transition-transform ${colorClass} ${
              isSelected ? 'scale-125 ring-4 ring-indigo-400/50' : 'hover:scale-110'
            }`}
          >
            {idx + 1}
          </button>
        );
      });

  const renderTextDiff = () => {
    const oldText = beforePage?.text || '';
    const newText = afterPage.text || '';
    const parts = diffWords(oldText, newText);

    return (
      <div className="w-full max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">
              Word-by-Word Text Diff — Page {afterPage.pageNumber}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Comparing <span className="text-rose-300 font-medium">{beforeLabel}</span> →{' '}
              <span className="text-emerald-300 font-medium">{afterLabel}</span>
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
              <span className="w-2 h-2 rounded-full bg-rose-400" /> Removed
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Added / Fixed
            </span>
          </div>
        </div>

        {afterPage.aiChangesSummary && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm">
            <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-indigo-400" />
            <div>
              <span className="font-semibold">AI Change Note: </span>
              {afterPage.aiChangesSummary}
            </div>
          </div>
        )}

        <div className="leading-relaxed text-[15px] bg-slate-950/70 p-5 rounded-xl border border-slate-800/80 whitespace-pre-wrap font-normal">
          {parts.map((part, i) => {
            if (part.added) {
              return (
                <ins
                  key={i}
                  className="bg-emerald-500/25 text-emerald-200 px-1 py-0.5 rounded no-underline font-medium"
                >
                  {part.value}
                </ins>
              );
            }
            if (part.removed) {
              return (
                <del
                  key={i}
                  className="bg-rose-500/20 text-rose-300 px-1 py-0.5 rounded line-through opacity-85"
                >
                  {part.value}
                </del>
              );
            }
            return (
              <span key={i} className="text-slate-300">
                {part.value}
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isFullscreen ? 'fixed inset-0 z-50 bg-slate-950 p-4' : ''
      }`}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/90 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'slider' as CompareMode, label: 'Before / After Slider', icon: MoveHorizontal, needsBefore: true },
            { id: 'side-by-side' as CompareMode, label: 'Side by Side', icon: Columns2, needsBefore: true },
            { id: 'overlay' as CompareMode, label: 'Overlay', icon: Layers, needsBefore: true },
            { id: 'text-diff' as CompareMode, label: 'Text Diff', icon: FileDiff, needsBefore: true },
            { id: 'single' as CompareMode, label: 'Clean View', icon: Eye, needsBefore: false },
          ].map((item) => {
            const Icon = item.icon;
            const disabled = item.needsBefore && !hasBefore;
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onCompareModeChange(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : disabled
                    ? 'text-slate-600 cursor-not-allowed'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                title={disabled ? 'Select a previous version to compare' : item.label}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeMode === 'overlay' && hasBefore && (
            <div className="flex items-center gap-2 mr-2 bg-slate-800/80 px-2.5 py-1 rounded-lg">
              <span className="text-[11px] text-slate-400">After Opacity</span>
              <input
                type="range"
                min={0}
                max={100}
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                className="w-20 accent-indigo-500"
              />
              <span className="text-[11px] text-slate-200 w-8 text-right">{overlayOpacity}%</span>
            </div>
          )}

          <button
            type="button"
            onClick={onTogglePinMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              pinMode
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {pinMode ? 'Click on Page to Pin' : 'Pin Comment'}
          </button>

          <div className="flex items-center bg-slate-800/80 rounded-lg border border-slate-700">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(60, z - 15))}
              className="p-1.5 text-slate-300 hover:text-white"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs text-slate-300 px-1.5 min-w-[44px] text-center">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(180, z + 15))}
              className="p-1.5 text-slate-300 hover:text-white"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="p-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* AI Change Banner */}
      {afterPage.aiChangesSummary && activeMode !== 'text-diff' && (
        <div className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs text-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>
            <strong className="font-semibold">What changed in {afterLabel}:</strong>{' '}
            {afterPage.aiChangesSummary}
          </span>
        </div>
      )}

      {/* Stage Area */}
      <div className="flex-1 overflow-auto p-4 md:p-6 flex items-start justify-center bg-slate-950/60">
        {activeMode === 'text-diff' && renderTextDiff()}

        {activeMode === 'side-by-side' && beforePage && (
          <div
            className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full max-w-6xl mx-auto"
            style={{ width: `${zoom}%` }}
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                <span className="font-semibold text-rose-300">BEFORE ({beforeLabel})</span>
                <span className="text-slate-400">Page {beforePage.pageNumber}</span>
              </div>
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-white shadow-xl">
                <img
                  src={beforePage.imageUrl}
                  alt={`Before ${beforePage.title}`}
                  className="w-full h-auto block select-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/30 text-xs">
                <span className="font-semibold text-emerald-300">AFTER ({afterLabel})</span>
                <span className="text-slate-400">Page {afterPage.pageNumber}</span>
              </div>
              <div
                ref={containerRef}
                onClick={handleStageClick}
                className={`relative rounded-xl overflow-hidden border border-emerald-500/40 bg-white shadow-xl ${
                  pinMode ? 'cursor-crosshair' : ''
                }`}
              >
                <img
                  src={afterPage.imageUrl}
                  alt={`After ${afterPage.title}`}
                  className="w-full h-auto block select-none"
                />
                {renderPins()}
              </div>
            </div>
          </div>
        )}

        {(activeMode === 'slider' || activeMode === 'overlay' || activeMode === 'single') && (
          <div
            ref={containerRef}
            onClick={handleStageClick}
            onPointerMove={(e) => {
              if (draggingRef.current && activeMode === 'slider') {
                updateSliderFromClientX(e.clientX);
              }
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerLeave={() => {
              draggingRef.current = false;
            }}
            style={{ width: `${Math.min(100, zoom * 0.78)}%`, maxWidth: `${zoom * 8.5}px` }}
            className={`relative rounded-xl overflow-hidden border border-slate-700/80 bg-white shadow-2xl select-none ${
              pinMode ? 'cursor-crosshair' : ''
            }`}
          >
            {/* Base Layer: AFTER (or BEFORE in overlay) */}
            <img
              src={activeMode === 'overlay' && beforePage ? beforePage.imageUrl : afterPage.imageUrl}
              alt={afterPage.title}
              className="w-full h-auto block pointer-events-none"
              draggable={false}
            />

            {/* Overlay Mode: AFTER on top with opacity */}
            {activeMode === 'overlay' && beforePage && (
              <img
                src={afterPage.imageUrl}
                alt={afterPage.title}
                style={{ opacity: overlayOpacity / 100 }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                draggable={false}
              />
            )}

            {/* Photo-Style Split Slider Mode: BEFORE clipped to left of sliderPos */}
            {activeMode === 'slider' && beforePage && (
              <>
                <div
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                  className="absolute inset-0 pointer-events-none"
                >
                  <img
                    src={beforePage.imageUrl}
                    alt={`Before ${beforePage.title}`}
                    className="w-full h-full object-contain block"
                    draggable={false}
                  />
                </div>

                {/* Labels */}
                <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-md bg-slate-950/80 text-rose-300 text-[11px] font-bold tracking-wide backdrop-blur-sm pointer-events-none border border-rose-500/30">
                  BEFORE • {beforeLabel}
                </div>
                <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-slate-950/80 text-emerald-300 text-[11px] font-bold tracking-wide backdrop-blur-sm pointer-events-none border border-emerald-500/30">
                  AFTER • {afterLabel}
                </div>

                {/* Vertical Divider & Drag Handle */}
                <div
                  style={{ left: `${sliderPos}%` }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingRef.current = true;
                    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  }}
                  className="absolute top-0 bottom-0 -translate-x-1/2 z-20 w-8 flex items-center justify-center cursor-ew-resize group"
                >
                  <div className="w-0.5 h-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
                  <div className="absolute w-9 h-9 rounded-full bg-indigo-600 border-2 border-white shadow-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                    <MoveHorizontal className="w-4 h-4" />
                  </div>
                </div>
              </>
            )}

            {/* Pinpoint Review Markers */}
            {renderPins()}
          </div>
        )}
      </div>
    </div>
  );
};
