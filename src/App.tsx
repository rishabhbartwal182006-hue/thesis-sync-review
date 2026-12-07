import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Check,
  Copy,
  Eye,
  FileText,
  Loader2,
  MessageSquare,
  MoveHorizontal,
  Send,
  Upload,
  X,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfMeta {
  hasCurrent: boolean;
  hasPrevious: boolean;
  currentLabel: string;
  previousLabel: string;
  summary: string;
  updatedAt: string | null;
}

interface PageComment {
  id: string;
  pageNumber: number;
  text: string;
  createdAt: string;
}

async function renderPdfPageToDataUrl(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number
): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1.4 });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.88);
}

interface PdfPageCardProps {
  pageNumber: number;
  currentPdf: pdfjsLib.PDFDocumentProxy;
  previousPdf: pdfjsLib.PDFDocumentProxy | null;
  compareSlider: boolean;
  previousLabel: string;
  currentLabel: string;
  onBecomeActive: (pageNumber: number) => void;
  registerRef: (pageNumber: number, el: HTMLDivElement | null) => void;
}

const PdfPageCard: React.FC<PdfPageCardProps> = ({
  pageNumber,
  currentPdf,
  previousPdf,
  compareSlider,
  previousLabel,
  currentLabel,
  onBecomeActive,
  registerRef,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [afterImg, setAfterImg] = useState<string | null>(null);
  const [beforeImg, setBeforeImg] = useState<string | null>(null);
  const [sliderPos, setSliderPos] = useState(50);
  const draggingRef = useRef(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const renderObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          if (!afterImg) {
            renderPdfPageToDataUrl(currentPdf, pageNumber)
              .then(setAfterImg)
              .catch(() => {});
          }
          if (previousPdf && pageNumber <= previousPdf.numPages && !beforeImg) {
            renderPdfPageToDataUrl(previousPdf, pageNumber)
              .then(setBeforeImg)
              .catch(() => {});
          }
        }
      },
      { rootMargin: '700px 0px' }
    );

    const activeObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onBecomeActive(pageNumber);
        }
      },
      { threshold: 0.35 }
    );

    renderObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      renderObserver.disconnect();
      activeObserver.disconnect();
    };
  }, [currentPdf, previousPdf, pageNumber, afterImg, beforeImg, onBecomeActive]);

  useEffect(() => {
    setAfterImg(null);
    setBeforeImg(null);
  }, [currentPdf, previousPdf]);

  const updateSlider = (clientX: number) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(pct);
  };

  return (
    <div
      ref={(el) => {
        cardRef.current = el;
        registerRef(pageNumber, el);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current && compareSlider) updateSlider(e.clientX);
      }}
      onPointerUp={() => {
        draggingRef.current = false;
      }}
      onPointerLeave={() => {
        draggingRef.current = false;
      }}
      className="relative w-full rounded-xl overflow-hidden border border-slate-800 bg-white shadow-2xl select-none"
    >
      <div className="absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded bg-slate-950/75 text-slate-200 text-[10px] sm:text-[11px] font-medium pointer-events-none">
        Page {pageNumber}
      </div>

      {!afterImg ? (
        <div className="h-[460px] sm:h-[760px] flex items-center justify-center bg-slate-900 text-slate-500 text-xs gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
          Loading Page {pageNumber}...
        </div>
      ) : (
        <img
          src={afterImg}
          alt={`Page ${pageNumber}`}
          className="w-full h-auto block pointer-events-none"
          draggable={false}
        />
      )}

      {compareSlider && beforeImg && afterImg && (
        <>
          <div
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            className="absolute inset-0 pointer-events-none"
          >
            <img
              src={beforeImg}
              alt={`Before Page ${pageNumber}`}
              className="w-full h-full object-contain block"
              draggable={false}
            />
          </div>

          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 text-rose-300 text-[10px] sm:text-[11px] font-bold pointer-events-none">
            BEFORE ({previousLabel || 'Prev'})
          </div>
          <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-950/80 text-emerald-300 text-[10px] sm:text-[11px] font-bold pointer-events-none">
            AFTER ({currentLabel || 'New'})
          </div>

          <div
            style={{ left: `${sliderPos}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) {
                e.stopPropagation();
                updateSlider(e.clientX);
              }
            }}
            onPointerUp={(e) => {
              draggingRef.current = false;
              try {
                (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            onTouchStart={(e) => {
              e.stopPropagation();
              draggingRef.current = true;
            }}
            onTouchMove={(e) => {
              if (e.touches[0]) {
                e.stopPropagation();
                updateSlider(e.touches[0].clientX);
              }
            }}
            onTouchEnd={() => {
              draggingRef.current = false;
            }}
            className="touch-none absolute top-0 bottom-0 -translate-x-1/2 z-20 w-12 flex items-center justify-center cursor-ew-resize"
          >
            <div className="w-0.5 h-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.9)]" />
            <div className="absolute w-9 h-9 rounded-full bg-indigo-600 border-2 border-white shadow-lg flex items-center justify-center text-white">
              <MoveHorizontal className="w-4 h-4" />
            </div>
          </div>

          <div className="absolute bottom-2 left-2 right-20 z-20 flex items-center gap-2 bg-slate-950/80 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-slate-700/70">
            <span className="text-[10px] font-bold text-rose-300 shrink-0">Before</span>
            <input
              type="range"
              min={2}
              max={98}
              value={Math.round(sliderPos)}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="w-full h-1.5 accent-indigo-500 cursor-pointer"
            />
            <span className="text-[10px] font-bold text-emerald-300 shrink-0">After</span>
          </div>
        </>
      )}
    </div>
  );
};

export function App() {
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPdf, setCurrentPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [previousPdf, setPreviousPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);

  const [activePage, setActivePage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [compareSlider, setCompareSlider] = useState(false);

  const [comments, setComments] = useState<PageComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [copied, setCopied] = useState(false);
  const [mobileNotesOpen, setMobileNotesOpen] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [summaryInput, setSummaryInput] = useState('');
  const [showUploadBox, setShowUploadBox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const loadLivePdfs = async () => {
    try {
      setLoading(true);
      const metaRes = await fetch(`/api/pdf/meta?t=${Date.now()}`);
      if (!metaRes.ok) {
        setLoading(false);
        return;
      }
      const metaData = (await metaRes.json()) as PdfMeta;
      setMeta(metaData);

      if (metaData.hasCurrent) {
        const curBuf = await (await fetch(`/api/pdf/current?t=${Date.now()}`)).arrayBuffer();
        const curDoc = await pdfjsLib.getDocument({ data: curBuf }).promise;
        setCurrentPdf(curDoc);
        setTotalPages(curDoc.numPages);
      } else {
        setCurrentPdf(null);
        setTotalPages(0);
      }

      if (metaData.hasPrevious) {
        const prevBuf = await (await fetch(`/api/pdf/previous?t=${Date.now()}`)).arrayBuffer();
        const prevDoc = await pdfjsLib.getDocument({ data: prevBuf }).promise;
        setPreviousPdf(prevDoc);
      } else {
        setPreviousPdf(null);
      }

      const cRes = await fetch(`/api/comments?t=${Date.now()}`);
      if (cRes.ok) {
        setComments(await cRes.json());
      }
    } catch {
      // ignore if server offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLivePdfs();
  }, []);

  const jumpToPage = (target: number) => {
    const clamped = Math.min(Math.max(1, target), totalPages || 1);
    setActivePage(clamped);
    pageRefs.current[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleUploadPdf = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('pdf', file);
      form.append('summary', summaryInput);
      const res = await fetch('/api/upload-pdf', { method: 'POST', body: form });
      if (res.ok) {
        setSummaryInput('');
        setShowUploadBox(false);
        await loadLivePdfs();
      }
    } finally {
      setUploading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const next: PageComment[] = [
      ...comments,
      {
        id: `c-${Date.now()}`,
        pageNumber: activePage,
        text: commentText.trim(),
        createdAt: new Date().toISOString(),
      },
    ];
    setComments(next);
    setCommentText('');
    await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).catch(() => {});
  };

  const handleCopyComments = async () => {
    const text =
      comments.length === 0
        ? 'No comments yet.'
        : comments.map((c, i) => `${i + 1}. [Page ${c.pageNumber}] ${c.text}`).join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pageComments = comments.filter((c) => c.pageNumber === activePage);

  const NotesPanel = (
    <div className="flex flex-col h-full bg-slate-900">
      <div className="p-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">
          Notes for Page {activePage} ({pageComments.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyComments}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-indigo-300 font-medium"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied!' : `Copy (${comments.length})`}
          </button>
          <button
            type="button"
            onClick={() => setMobileNotesOpen(false)}
            className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {pageComments.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">
            No notes on Page {activePage} yet.
          </p>
        ) : (
          pageComments.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-200 space-y-1"
            >
              <p>{c.text}</p>
              <p className="text-[10px] text-slate-500">
                {new Date(c.createdAt).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleAddComment} className="p-3 border-t border-slate-800 flex gap-2">
        <input
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder={`Note for Page ${activePage}...`}
          className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={!commentText.trim()}
          className="px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );

  return (
    <div className="h-[100dvh] flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Header */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-900 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-indigo-600 flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-white truncate">
              Priya&apos;s Thesis PDF
            </h1>
            <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
              {meta?.hasCurrent
                ? `${meta.currentLabel}${
                    meta.updatedAt
                      ? ` • ${new Date(meta.updatedAt).toLocaleDateString()}`
                      : ''
                  }`
                : 'Waiting for PDF'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {previousPdf && (
            <button
              type="button"
              onClick={() => setCompareSlider((s) => !s)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-colors ${
                compareSlider
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {compareSlider ? <MoveHorizontal className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {compareSlider ? 'Before / After ON' : 'Compare Before / After'}
              </span>
              <span className="sm:hidden">{compareSlider ? 'Slider ON' : 'Compare'}</span>
            </button>
          )}

          {totalPages > 0 && (
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-[11px] sm:text-xs">
              <span className="text-slate-400 hidden sm:inline">Page</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={activePage}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) jumpToPage(val);
                }}
                className="w-10 sm:w-12 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-center text-white"
              />
              <span className="text-slate-400">/ {totalPages}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileNotesOpen(true)}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200"
          >
            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
            Notes ({pageComments.length})
          </button>

          <button
            type="button"
            onClick={() => setShowUploadBox((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] sm:text-xs font-semibold text-slate-200"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Update PDF</span>
          </button>
        </div>
      </header>

      {/* Upload Bar */}
      {showUploadBox && (
        <div className="shrink-0 bg-slate-900/90 border-b border-slate-800 px-3 sm:px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={summaryInput}
            onChange={(e) => setSummaryInput(e.target.value)}
            placeholder="What changed? (optional)"
            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUploadPdf(f);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold"
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? 'Uploading...' : 'Choose PDF'}
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-h-0 flex flex-row overflow-hidden relative">
        {/* Continuous Smooth Vertical PDF Scroll */}
        <main className="flex-1 min-w-0 h-full overflow-y-auto scroll-smooth p-2.5 sm:p-6 bg-slate-950">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
              <p className="text-xs">Loading live PDF...</p>
            </div>
          ) : !currentPdf ? (
            <div className="h-full flex items-center justify-center p-4">
              <div className="max-w-md text-center space-y-3 bg-slate-900 border border-slate-800 rounded-2xl p-6">
                <FileText className="w-10 h-10 mx-auto text-indigo-400" />
                <h2 className="text-base font-bold text-white">No PDF uploaded yet</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Click the upload button above to upload Priya&apos;s PDF directly to this live server.
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-3xl mx-auto space-y-4 sm:space-y-5 pb-10">
              {meta?.summary && (
                <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] sm:text-xs text-emerald-200">
                  <strong>Latest Update ({meta.currentLabel}):</strong> {meta.summary}
                </div>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <PdfPageCard
                  key={num}
                  pageNumber={num}
                  currentPdf={currentPdf}
                  previousPdf={previousPdf}
                  compareSlider={compareSlider}
                  previousLabel={meta?.previousLabel || 'Prev'}
                  currentLabel={meta?.currentLabel || 'New'}
                  onBecomeActive={setActivePage}
                  registerRef={(p, el) => {
                    pageRefs.current[p] = el;
                  }}
                />
              ))}
            </div>
          )}
        </main>

        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-80 shrink-0 border-l border-slate-800 h-full">
          {NotesPanel}
        </aside>

        {/* Mobile Slide-Up Notes Drawer */}
        {mobileNotesOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end">
            <div className="w-full h-[65dvh] rounded-t-2xl overflow-hidden border-t border-slate-700 shadow-2xl">
              {NotesPanel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
