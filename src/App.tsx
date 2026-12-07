import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  GitBranch,
  Loader2,
  Presentation,
  Upload,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { ComparisonStage } from './components/ComparisonStage';
import { ReviewSidebar } from './components/ReviewSidebar';
import { UploadVersionModal } from './components/UploadVersionModal';
import type {
  CommentCategory,
  CompareMode,
  DocumentVersion,
  PageStatus,
  ReviewComment,
  UserRole,
} from './types';
import { processPptxArrayBuffer } from './utils/pptxProcessor';

const COMMENTS_STORAGE_KEY = 'priya_ppt_comments_v1';
const STATUS_STORAGE_KEY = 'priya_ppt_statuses_v1';

interface ManifestVersion {
  id: string;
  versionLabel: string;
  createdAt: string;
  author: string;
  summary: string;
  fileName: string;
  url: string;
}

interface PptManifest {
  projectTitle: string;
  studentName: string;
  university: string;
  advisorName: string;
  versions: ManifestVersion[];
}

export function App() {
  const [manifestMeta, setManifestMeta] = useState<Omit<PptManifest, 'versions'>>({
    projectTitle: 'Priya — RAWE & AIA Defense Presentation (PPTX)',
    studentName: 'Priya (Roll No: R231021046)',
    university: 'Shri Guru Ram Rai University, Dehradun',
    advisorName: 'Dr. Suneeta Singh',
  });
  const [versions, setVersions] = useState<(DocumentVersion & { url?: string })[]>([]);
  const [loadingPpt, setLoadingPpt] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [beforeVersionId, setBeforeVersionId] = useState<string>('');
  const [afterVersionId, setAfterVersionId] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [compareMode, setCompareMode] = useState<CompareMode>('slider');
  const [role, setRole] = useState<UserRole>('reviewer');
  const [pinMode, setPinMode] = useState(false);
  const [pendingPin, setPendingPin] = useState<{ x: number; y: number } | null>(null);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [serverOnline, setServerOnline] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);

  const [comments, setComments] = useState<ReviewComment[]>(() => {
    try {
      const saved = localStorage.getItem(COMMENTS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as ReviewComment[];
    } catch {
      // ignore
    }
    return [];
  });

  const [pageStatuses, setPageStatuses] = useState<Record<number, PageStatus>>(() => {
    try {
      const saved = localStorage.getItem(STATUS_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Record<number, PageStatus>;
    } catch {
      // ignore
    }
    return {};
  });

  // Load real PPTX files from /ppt/manifest.json
  useEffect(() => {
    let cancelled = false;
    async function loadFromManifest() {
      try {
        setLoadingPpt(true);
        const res = await fetch(`./ppt/manifest.json?t=${Date.now()}`);
        if (!res.ok) throw new Error('Could not load ppt/manifest.json');
        const data = (await res.json()) as PptManifest;
        if (cancelled) return;

        setManifestMeta({
          projectTitle: data.projectTitle,
          studentName: data.studentName,
          university: data.university,
          advisorName: data.advisorName,
        });

        const loadedVersions: (DocumentVersion & { url?: string })[] = [];
        for (let i = 0; i < data.versions.length; i++) {
          const mv = data.versions[i];
          const pptRes = await fetch(`${mv.url}?t=${Date.now()}`);
          if (!pptRes.ok) throw new Error(`Failed to fetch ${mv.fileName}`);
          const buf = await pptRes.arrayBuffer();
          const theme = i === 0 ? 'original' : 'polished';
          const pages = await processPptxArrayBuffer(buf, theme);
          loadedVersions.push({
            id: mv.id,
            versionLabel: mv.versionLabel,
            createdAt: mv.createdAt,
            author: mv.author,
            summary: mv.summary,
            fileName: mv.fileName,
            url: mv.url,
            pages,
          });
        }

        if (cancelled) return;
        setVersions(loadedVersions);
        if (loadedVersions.length > 0) {
          setAfterVersionId(loadedVersions[loadedVersions.length - 1].id);
          setBeforeVersionId(
            loadedVersions.length > 1 ? loadedVersions[loadedVersions.length - 2].id : ''
          );
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load PPTX');
        }
      } finally {
        if (!cancelled) setLoadingPpt(false);
      }
    }

    loadFromManifest();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist comments & page statuses locally and to server if online
  useEffect(() => {
    try {
      localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(comments));
      localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(pageStatuses));
    } catch {
      // ignore
    }
    if (serverOnline) {
      fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comments, pageStatuses }),
      }).catch(() => {});
    }
  }, [comments, pageStatuses, serverOnline]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (res.ok) {
          setServerOnline(true);
          return fetch('/api/workspace').then((r) => (r.ok ? r.json() : null));
        }
        return null;
      })
      .then((data) => {
        if (data?.comments) setComments(data.comments);
        if (data?.pageStatuses) setPageStatuses(data.pageStatuses);
      })
      .catch(() => setServerOnline(false));
  }, []);

  const afterVersion = useMemo(
    () => versions.find((v) => v.id === afterVersionId) || versions[versions.length - 1],
    [versions, afterVersionId]
  );

  const beforeVersion = useMemo(
    () => versions.find((v) => v.id === beforeVersionId),
    [versions, beforeVersionId]
  );

  const totalPages = afterVersion?.pages.length || 1;
  const clampedPage = Math.min(Math.max(1, currentPage), totalPages);
  const afterPage = afterVersion?.pages[clampedPage - 1];
  const beforePage = beforeVersion?.pages[clampedPage - 1];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') setCurrentPage((p) => Math.max(1, p - 1));
      if (e.key === 'ArrowRight') setCurrentPage((p) => Math.min(totalPages, p + 1));
      if (e.key === 'Escape') {
        setPinMode(false);
        setPendingPin(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPages]);

  const pageComments = useMemo(
    () => comments.filter((c) => c.pageNumber === clampedPage),
    [comments, clampedPage]
  );

  const approvedCount = Object.values(pageStatuses).filter((s) => s === 'approved').length;
  const approvalPct = Math.round((approvedCount / Math.max(1, totalPages)) * 100);

  const handleAddComment = (payload: {
    text: string;
    category: CommentCategory;
    x?: number;
    y?: number;
  }) => {
    if (!afterVersion) return;
    const newComment: ReviewComment = {
      id: `cmt-${Date.now()}`,
      docId: 'priya-ppt',
      versionId: afterVersion.id,
      pageNumber: clampedPage,
      x: payload.x,
      y: payload.y,
      author: role === 'reviewer' ? 'Priya' : 'Rishabh',
      role,
      category: payload.category,
      status: 'open',
      text: payload.text,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [...prev, newComment]);
    setSelectedCommentId(newComment.id);
    setPinMode(false);
  };

  const handleResolveComment = (commentId: string, reply: string) => {
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              status: 'resolved',
              resolvedInVersion: afterVersion?.versionLabel,
              editorReply: reply,
            }
          : c
      )
    );
  };

  const handleVersionCreated = (newVer: DocumentVersion) => {
    setVersions((prev) => [...prev, newVer]);
    if (afterVersion) setBeforeVersionId(afterVersion.id);
    setAfterVersionId(newVer.id);
    setCompareMode('slider');
    setCurrentPage(1);
  };

  const handlePushToGitHub = async () => {
    if (!serverOnline) return;
    setPushStatus('Pushing...');
    try {
      const res = await fetch('/api/git-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Update Priya PPT review (${afterVersion?.versionLabel || 'latest'})`,
        }),
      });
      const data = await res.json();
      setPushStatus(data.ok ? 'Pushed!' : data.error || 'Push failed');
    } catch {
      setPushStatus('Push failed');
    }
    setTimeout(() => setPushStatus(null), 3500);
  };

  if (loadingPpt) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <p className="text-sm font-medium">Loading Priya&apos;s Presentation (.pptx)...</p>
      </div>
    );
  }

  if (loadError || !afterVersion) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-950 text-rose-300 gap-2 p-6 text-center">
        <p className="text-base font-bold">Could not load presentation</p>
        <p className="text-xs text-slate-400">{loadError || 'No versions found in ppt/manifest.json'}</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <Presentation className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-tight">
                {manifestMeta.projectTitle}
              </h1>
              <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium">
                {manifestMeta.studentName}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {manifestMeta.university} • Advisor: {manifestMeta.advisorName}
            </p>
          </div>
        </div>

        {/* Role & Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
            <span className="text-slate-400">Approved:</span>
            <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${approvalPct}%` }}
              />
            </div>
            <span className="font-semibold text-emerald-400">{approvalPct}%</span>
          </div>

          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setRole('reviewer')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                role === 'reviewer'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Priya (Reviewer)
            </button>
            <button
              type="button"
              onClick={() => setRole('editor')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors ${
                role === 'editor'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              Rishabh + AI
            </button>
          </div>

          {afterVersion.url && (
            <a
              href={afterVersion.url}
              download={afterVersion.fileName}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              title={`Download ${afterVersion.fileName}`}
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Download PPTX</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload New PPTX</span>
          </button>

          {serverOnline && (
            <button
              type="button"
              onClick={handlePushToGitHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300"
            >
              <GitBranch className="w-3.5 h-3.5" />
              {pushStatus || 'Push to GitHub'}
            </button>
          )}
        </div>
      </header>

      {/* Version Comparison Bar */}
      <div className="shrink-0 bg-slate-900/60 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-rose-300 font-semibold">Before:</span>
            <select
              value={beforeVersionId}
              onChange={(e) => setBeforeVersionId(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="">None (Single View)</option>
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionLabel} — {v.author}
                </option>
              ))}
            </select>
          </div>

          <span className="text-slate-600">→</span>

          <div className="flex items-center gap-2">
            <span className="text-emerald-300 font-semibold">After:</span>
            <select
              value={afterVersion.id}
              onChange={(e) => setAfterVersionId(e.target.value)}
              className="bg-slate-950 border border-emerald-500/40 rounded-lg px-2.5 py-1 text-slate-100 focus:outline-none focus:border-emerald-500"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionLabel} — {v.author}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={clampedPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-slate-300 font-medium min-w-[92px] text-center">
            Slide {clampedPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={clampedPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Slide Thumbnails */}
        <aside className="hidden md:flex w-48 shrink-0 bg-slate-900/70 border-r border-slate-800 flex-col overflow-y-auto p-2.5 gap-2.5">
          <div className="flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Slides</span>
            <span>{totalPages}</span>
          </div>
          {afterVersion.pages.map((page) => {
            const active = page.pageNumber === clampedPage;
            const status = pageStatuses[page.pageNumber] || 'pending';
            const cCount = comments.filter(
              (c) => c.pageNumber === page.pageNumber && c.status !== 'resolved'
            ).length;

            return (
              <button
                key={page.pageNumber}
                type="button"
                onClick={() => setCurrentPage(page.pageNumber)}
                className={`group text-left rounded-xl p-1.5 border transition-all ${
                  active
                    ? 'bg-indigo-600/20 border-indigo-500 shadow-md'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="relative rounded-lg overflow-hidden bg-slate-900 aspect-[16/9] mb-1.5">
                  <img
                    src={page.imageUrl}
                    alt={page.title}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-1 left-1 w-2.5 h-2.5 rounded-full border border-white ${
                      status === 'approved'
                        ? 'bg-emerald-500'
                        : status === 'changes-requested'
                        ? 'bg-amber-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  {cCount > 0 && (
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold">
                      {cCount}
                    </span>
                  )}
                </div>
                <span className="block text-[11px] font-semibold text-slate-200 truncate px-0.5">
                  {page.pageNumber}. {page.title}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Center Comparison Stage */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {afterPage && (
            <ComparisonStage
              beforePage={beforePage}
              afterPage={afterPage}
              beforeLabel={beforeVersion?.versionLabel || ''}
              afterLabel={afterVersion.versionLabel}
              compareMode={compareMode}
              onCompareModeChange={setCompareMode}
              pins={pageComments}
              pinMode={pinMode}
              onTogglePinMode={() => setPinMode((p) => !p)}
              onPlacePin={(x, y) => setPendingPin({ x, y })}
              selectedCommentId={selectedCommentId}
              onSelectComment={(id) => setSelectedCommentId(id)}
            />
          )}
        </main>

        {/* Right Review Sidebar */}
        <ReviewSidebar
          docTitle={manifestMeta.projectTitle}
          currentPage={clampedPage}
          pageStatus={pageStatuses[clampedPage] || 'pending'}
          onUpdatePageStatus={(status) =>
            setPageStatuses((prev) => ({ ...prev, [clampedPage]: status }))
          }
          comments={pageComments}
          allDocComments={comments}
          versions={versions}
          afterVersionId={afterVersion.id}
          role={role}
          pendingPin={pendingPin}
          onClearPendingPin={() => setPendingPin(null)}
          onAddComment={handleAddComment}
          onResolveComment={handleResolveComment}
          onDeleteComment={(id) =>
            setComments((prev) => prev.filter((c) => c.id !== id))
          }
          selectedCommentId={selectedCommentId}
          onSelectComment={(c) => {
            setCurrentPage(c.pageNumber);
            setSelectedCommentId(c.id);
          }}
        />
      </div>

      <UploadVersionModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        docTitle={manifestMeta.projectTitle}
        docFormat="pptx"
        nextVersionLabel={`v1.${versions.length}`}
        onVersionCreated={handleVersionCreated}
      />
    </div>
  );
}

export default App;
