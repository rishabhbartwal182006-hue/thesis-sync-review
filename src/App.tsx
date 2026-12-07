import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  FileText,
  Loader2,
  MoveHorizontal,
  Send,
  Upload,
  Eye,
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
  const viewport = page.getViewport({ scale: 1.5 });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas.toDataURL('image/jpeg', 0.9);
}

export function App() {
  const [meta, setMeta] = useState<PdfMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentPdf, setCurrentPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [previousPdf, setPreviousPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);

  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [afterImg, setAfterImg] = useState<string | null>(null);
  const [beforeImg, setBeforeImg] = useState<string | null>(null);
  const [renderingPage, setRenderingPage] = useState(false);

  const [compareSlider, setCompareSlider] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const [comments, setComments] = useState<PageComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [copied, setCopied] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [summaryInput, setSummaryInput] = useState('');
  const [showUploadBox, setShowUploadBox] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
        setPageNumber((p) => Math.min(Math.max(1, p), curDoc.numPages));
      } else {
        setCurrentPdf(null);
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
      // ignore if server not reachable
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLivePdfs();
  }, []);

  // Render active page on demand (fast for 100+ page PDFs)
  useEffect(() => {
    let cancelled = false;
    async function render() {
      if (!currentPdf) return;
      setRenderingPage(true);
      try {
        const curUrl = await renderPdfPageToDataUrl(currentPdf, pageNumber);
        let prevUrl: string | null = null;
        if (previousPdf && pageNumber <= previousPdf.numPages) {
          prevUrl = await renderPdfPageToDataUrl(previousPdf, pageNumber);
        }
        if (!cancelled) {
          setAfterImg(curUrl);
          setBeforeImg(prevUrl);
        }
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    }
    render();
    return () => {
      cancelled = true;
    };
  }, [currentPdf, previousPdf, pageNumber]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowLeft') setPageNumber((p) => Math.max(1, p - 1));
      if (e.key === 'ArrowRight') setPageNumber((p) => Math.min(totalPages || 1, p + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPages]);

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
        pageNumber,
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

  const updateSlider = (clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
    setSliderPos(pct);
  };

  const pageComments = comments.filter((c) => c.pageNumber === pageNumber);

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Simple Header */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <FileText className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">
              Priya&apos;s Thesis PDF — Live Review
            </h1>
            <p className="text-[11px] text-slate-400">
              {meta?.hasCurrent
                ? `Current: ${meta.currentLabel}${
                    meta.updatedAt
                      ? ` • Updated ${new Date(meta.updatedAt).toLocaleString()}`
                      : ''
                  }`
                : 'Waiting for PDF upload'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {beforeImg && (
            <button
              type="button"
              onClick={() => setCompareSlider((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                compareSlider
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              {compareSlider ? <MoveHorizontal className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {compareSlider ? 'Before / After Slider ON' : 'Compare Before / After'}
            </button>
          )}

          {totalPages > 0 && (
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs">
              <button
                type="button"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="p-1 rounded hover:bg-slate-800 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1 font-medium">
                Page{' '}
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={pageNumber}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) setPageNumber(Math.min(Math.max(1, val), totalPages));
                  }}
                  className="w-12 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white"
                />{' '}
                of {totalPages}
              </span>
              <button
                type="button"
                disabled={pageNumber >= totalPages}
                onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded hover:bg-slate-800 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowUploadBox((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200"
          >
            <Upload className="w-3.5 h-3.5" />
            Update PDF
          </button>
        </div>
      </header>

      {/* Optional Upload Bar (for Rishabh) */}
      {showUploadBox && (
        <div className="shrink-0 bg-slate-900/90 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center gap-3 text-xs">
          <input
            type="text"
            value={summaryInput}
            onChange={(e) => setSummaryInput(e.target.value)}
            placeholder="What did you change? (optional note for Priya)"
            className="flex-1 min-w-[220px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500"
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
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold"
          >
            {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {uploading ? 'Uploading...' : 'Choose PDF & Update Live'}
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* PDF Page Viewer */}
        <main className="flex-1 overflow-auto p-4 md:p-6 flex items-start justify-center bg-slate-950">
          {loading ? (
            <div className="my-auto flex flex-col items-center gap-2 text-slate-400">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
              <p className="text-xs">Loading live PDF...</p>
            </div>
          ) : !currentPdf ? (
            <div className="my-auto max-w-md text-center space-y-3 bg-slate-900 border border-slate-800 rounded-2xl p-6">
              <FileText className="w-10 h-10 mx-auto text-indigo-400" />
              <h2 className="text-base font-bold text-white">No PDF uploaded yet</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click <strong>Update PDF</strong> above to upload Priya&apos;s PDF directly to this live server. Nothing is pushed to GitHub — Priya will see it live here right away.
              </p>
              <button
                type="button"
                onClick={() => setShowUploadBox(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload PDF Now
              </button>
            </div>
          ) : (
            <div className="w-full max-w-3xl space-y-3">
              {meta?.summary && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200">
                  <strong>Latest Update ({meta.currentLabel}):</strong> {meta.summary}
                </div>
              )}

              <div
                ref={stageRef}
                onPointerMove={(e) => {
                  if (draggingRef.current && compareSlider) updateSlider(e.clientX);
                }}
                onPointerUp={() => {
                  draggingRef.current = false;
                }}
                onPointerLeave={() => {
                  draggingRef.current = false;
                }}
                className="relative rounded-xl overflow-hidden border border-slate-800 bg-white shadow-2xl select-none"
              >
                {renderingPage && !afterImg ? (
                  <div className="h-[700px] flex items-center justify-center bg-slate-900">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                  </div>
                ) : (
                  afterImg && (
                    <img
                      src={afterImg}
                      alt={`Page ${pageNumber}`}
                      className="w-full h-auto block pointer-events-none"
                      draggable={false}
                    />
                  )
                )}

                {compareSlider && beforeImg && (
                  <>
                    <div
                      style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                      className="absolute inset-0 pointer-events-none"
                    >
                      <img
                        src={beforeImg}
                        alt={`Previous Page ${pageNumber}`}
                        className="w-full h-full object-contain block"
                        draggable={false}
                      />
                    </div>

                    <div className="absolute top-3 left-3 px-2 py-1 rounded bg-slate-950/80 text-rose-300 text-[11px] font-bold pointer-events-none">
                      BEFORE ({meta?.previousLabel || 'Prev'})
                    </div>
                    <div className="absolute top-3 right-3 px-2 py-1 rounded bg-slate-950/80 text-emerald-300 text-[11px] font-bold pointer-events-none">
                      AFTER ({meta?.currentLabel || 'New'})
                    </div>

                    <div
                      style={{ left: `${sliderPos}%` }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        draggingRef.current = true;
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      }}
                      className="absolute top-0 bottom-0 -translate-x-1/2 z-20 w-8 flex items-center justify-center cursor-ew-resize"
                    >
                      <div className="w-0.5 h-full bg-indigo-500" />
                      <div className="absolute w-8 h-8 rounded-full bg-indigo-600 border-2 border-white shadow-lg flex items-center justify-center text-white">
                        <MoveHorizontal className="w-4 h-4" />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </main>

        {/* Simple Comments Sidebar */}
        <aside className="w-full lg:w-80 shrink-0 bg-slate-900 border-l border-slate-800 flex flex-col h-full">
          <div className="p-3.5 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-white">
              Notes for Page {pageNumber} ({pageComments.length})
            </span>
            <button
              type="button"
              onClick={handleCopyComments}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] text-indigo-300 font-medium"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied!' : `Copy All (${comments.length})`}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {pageComments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                No notes on Page {pageNumber} yet.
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
              placeholder={`Note for Page ${pageNumber}...`}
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
        </aside>
      </div>
    </div>
  );
}

export default App;
