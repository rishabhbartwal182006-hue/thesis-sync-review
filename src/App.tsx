import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GitBranch,
  Plus,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Upload,
  UserCheck,
  Wand2,
} from 'lucide-react';
import { ComparisonStage } from './components/ComparisonStage';
import { ReviewSidebar } from './components/ReviewSidebar';
import { UploadVersionModal } from './components/UploadVersionModal';
import { INITIAL_WORKSPACE } from './data/seedThesis';
import type {
  CommentCategory,
  CompareMode,
  DocumentVersion,
  PageStatus,
  ReviewComment,
  UserRole,
  WorkspaceState,
} from './types';

const STORAGE_KEY = 'thesis_sync_workspace_v1';

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as WorkspaceState;
    } catch {
      // ignore storage errors
    }
    return INITIAL_WORKSPACE;
  });

  const [activeDocId, setActiveDocId] = useState<string>(workspace.documents[0].id);
  const activeDoc = useMemo(
    () => workspace.documents.find((d) => d.id === activeDocId) || workspace.documents[0],
    [workspace.documents, activeDocId]
  );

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

  // Sync version selectors when switching documents
  useEffect(() => {
    const vers = activeDoc.versions;
    setAfterVersionId(vers[vers.length - 1]?.id || '');
    setBeforeVersionId(vers.length > 1 ? vers[vers.length - 2].id : '');
    setCurrentPage(1);
    setPendingPin(null);
    setSelectedCommentId(null);
  }, [activeDoc.id, activeDoc.versions.length]);

  // Persist to localStorage + optional local server
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // ignore quota exceeded for huge PDFs in localStorage
    }
    if (serverOnline) {
      fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workspace),
      }).catch(() => {});
    }
  }, [workspace, serverOnline]);

  // Check if local companion server is running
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
        if (data && data.documents?.length) {
          setWorkspace(data);
        }
      })
      .catch(() => setServerOnline(false));
  }, []);

  const afterVersion = useMemo(
    () =>
      activeDoc.versions.find((v) => v.id === afterVersionId) ||
      activeDoc.versions[activeDoc.versions.length - 1],
    [activeDoc.versions, afterVersionId]
  );

  const beforeVersion = useMemo(
    () => activeDoc.versions.find((v) => v.id === beforeVersionId),
    [activeDoc.versions, beforeVersionId]
  );

  const totalPages = afterVersion?.pages.length || 1;
  const clampedPage = Math.min(Math.max(1, currentPage), totalPages);
  const afterPage = afterVersion?.pages[clampedPage - 1];
  const beforePage = beforeVersion?.pages[clampedPage - 1];

  // Keyboard navigation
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

  const allDocComments = useMemo(
    () => workspace.comments.filter((c) => c.docId === activeDoc.id),
    [workspace.comments, activeDoc.id]
  );

  const pageComments = useMemo(
    () => allDocComments.filter((c) => c.pageNumber === clampedPage),
    [allDocComments, clampedPage]
  );

  const approvedCount = Object.values(activeDoc.pageStatuses).filter(
    (s) => s === 'approved'
  ).length;
  const approvalPct = Math.round((approvedCount / Math.max(1, totalPages)) * 100);

  const handleUpdatePageStatus = (status: PageStatus) => {
    setWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === activeDoc.id
          ? {
              ...d,
              pageStatuses: { ...d.pageStatuses, [clampedPage]: status },
            }
          : d
      ),
    }));
  };

  const handleAddComment = (payload: {
    text: string;
    category: CommentCategory;
    x?: number;
    y?: number;
  }) => {
    const newComment: ReviewComment = {
      id: `cmt-${Date.now()}`,
      docId: activeDoc.id,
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
    setWorkspace((prev) => ({
      ...prev,
      comments: [...prev.comments, newComment],
    }));
    setSelectedCommentId(newComment.id);
    setPinMode(false);
  };

  const handleResolveComment = (commentId: string, reply: string) => {
    setWorkspace((prev) => ({
      ...prev,
      comments: prev.comments.map((c) =>
        c.id === commentId
          ? {
              ...c,
              status: 'resolved',
              resolvedInVersion: afterVersion.versionLabel,
              editorReply: reply,
            }
          : c
      ),
    }));
  };

  const handleDeleteComment = (commentId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      comments: prev.comments.filter((c) => c.id !== commentId),
    }));
  };

  const handleVersionCreated = (newVer: DocumentVersion) => {
    setWorkspace((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === activeDoc.id ? { ...d, versions: [...d.versions, newVer] } : d
      ),
    }));
    setBeforeVersionId(afterVersion.id);
    setAfterVersionId(newVer.id);
    setCompareMode('slider');
    setCurrentPage(1);
  };

  const handleExportReview = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ThesisSync_Review_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePushToGitHub = async () => {
    if (!serverOnline) return;
    setPushStatus('Pushing...');
    try {
      const res = await fetch('/api/git-push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Update thesis review (${activeDoc.title} ${afterVersion.versionLabel})`,
        }),
      });
      const data = await res.json();
      setPushStatus(data.ok ? 'Pushed to GitHub!' : data.error || 'Push failed');
    } catch {
      setPushStatus('Push failed');
    }
    setTimeout(() => setPushStatus(null), 3500);
  };

  const nextVersionLabel = `v1.${activeDoc.versions.length}`;

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Navbar */}
      <header className="shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-tight">
                {workspace.projectTitle}
              </h1>
              <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium">
                {workspace.studentName}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {workspace.university} • Advisor: {workspace.advisorName}
            </p>
          </div>
        </div>

        {/* Document Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {workspace.documents.map((doc) => {
            const active = doc.id === activeDoc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setActiveDocId(doc.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {doc.format === 'pdf' ? (
                  <FileText className="w-3.5 h-3.5" />
                ) : (
                  <Presentation className="w-3.5 h-3.5" />
                )}
                <span className="hidden md:inline">{doc.title}</span>
                <span className="md:hidden">{doc.format.toUpperCase()}</span>
              </button>
            );
          })}
        </div>

        {/* Role & Actions */}
        <div className="flex items-center gap-2">
          {/* Progress Pill */}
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

          {/* Role Toggle */}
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

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Upload PDF / PPTX</span>
          </button>

          {serverOnline && (
            <button
              type="button"
              onClick={handlePushToGitHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300"
              title="Commit & push latest changes to GitHub"
            >
              <GitBranch className="w-3.5 h-3.5" />
              {pushStatus || 'Push to GitHub'}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportReview}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white"
            title="Export Review & Comments JSON"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirm('Reset demo workspace back to initial seed data?')) {
                localStorage.removeItem(STORAGE_KEY);
                setWorkspace(INITIAL_WORKSPACE);
              }
            }}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-white"
            title="Reset to sample thesis data"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Version Comparison Sub-bar */}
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
              {activeDoc.versions.map((v) => (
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
              {activeDoc.versions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.versionLabel} — {v.author}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Page Navigation */}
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
            {activeDoc.format === 'pptx' ? 'Slide' : 'Page'} {clampedPage} of {totalPages}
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
        {/* Left Thumbnail Strip */}
        <aside className="hidden md:flex w-48 shrink-0 bg-slate-900/70 border-r border-slate-800 flex-col overflow-y-auto p-2.5 gap-2.5">
          <div className="flex items-center justify-between px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>{activeDoc.format === 'pptx' ? 'Slides' : 'Pages'}</span>
            <span>{totalPages}</span>
          </div>
          {afterVersion?.pages.map((page) => {
            const active = page.pageNumber === clampedPage;
            const status = activeDoc.pageStatuses[page.pageNumber] || 'pending';
            const cCount = allDocComments.filter(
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
                <div className="relative rounded-lg overflow-hidden bg-white aspect-[4/3] mb-1.5">
                  <img
                    src={page.imageUrl}
                    alt={page.title}
                    className="w-full h-full object-cover object-top"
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
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <span className="text-[11px] font-semibold text-slate-200 truncate">
                    {page.pageNumber}. {page.title}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Center Stage */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {afterPage ? (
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
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              No pages available. Upload a PDF or PPTX to begin.
            </div>
          )}
        </main>

        {/* Right Review Sidebar */}
        <ReviewSidebar
          docTitle={activeDoc.title}
          currentPage={clampedPage}
          pageStatus={activeDoc.pageStatuses[clampedPage] || 'pending'}
          onUpdatePageStatus={handleUpdatePageStatus}
          comments={pageComments}
          allDocComments={allDocComments}
          versions={activeDoc.versions}
          afterVersionId={afterVersion.id}
          role={role}
          pendingPin={pendingPin}
          onClearPendingPin={() => setPendingPin(null)}
          onAddComment={handleAddComment}
          onResolveComment={handleResolveComment}
          onDeleteComment={handleDeleteComment}
          selectedCommentId={selectedCommentId}
          onSelectComment={(c) => {
            setCurrentPage(c.pageNumber);
            setSelectedCommentId(c.id);
          }}
        />
      </div>

      {/* Upload Modal */}
      <UploadVersionModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        docTitle={activeDoc.title}
        docFormat={activeDoc.format}
        nextVersionLabel={nextVersionLabel}
        onVersionCreated={handleVersionCreated}
      />
    </div>
  );
}

export default App;
