import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  History,
  MapPin,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CommentCategory,
  DocumentVersion,
  PageStatus,
  ReviewComment,
  UserRole,
} from '../types';

interface ReviewSidebarProps {
  docTitle: string;
  currentPage: number;
  pageStatus: PageStatus;
  onUpdatePageStatus: (status: PageStatus) => void;
  comments: ReviewComment[];
  allDocComments: ReviewComment[];
  versions: DocumentVersion[];
  afterVersionId: string;
  role: UserRole;
  pendingPin: { x: number; y: number } | null;
  onClearPendingPin: () => void;
  onAddComment: (payload: {
    text: string;
    category: CommentCategory;
    x?: number;
    y?: number;
  }) => void;
  onResolveComment: (commentId: string, reply: string) => void;
  onDeleteComment: (commentId: string) => void;
  selectedCommentId: string | null;
  onSelectComment: (comment: ReviewComment) => void;
}

const CATEGORY_META: Record<
  CommentCategory,
  { label: string; badge: string }
> = {
  correction: {
    label: 'Correction',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  formatting: {
    label: 'Formatting',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  content: {
    label: 'Content',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  design: {
    label: 'Design / Layout',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  },
  approved: {
    label: 'Approved',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};

export const ReviewSidebar: React.FC<ReviewSidebarProps> = ({
  docTitle,
  currentPage,
  pageStatus,
  onUpdatePageStatus,
  comments,
  allDocComments,
  versions,
  afterVersionId,
  role,
  pendingPin,
  onClearPendingPin,
  onAddComment,
  onResolveComment,
  onDeleteComment,
  selectedCommentId,
  onSelectComment,
}) => {
  const [tab, setTab] = useState<'page' | 'all' | 'history'>('page');
  const [text, setText] = useState('');
  const [category, setCategory] = useState<CommentCategory>('correction');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const openCount = allDocComments.filter((c) => c.status !== 'resolved').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddComment({
      text: text.trim(),
      category,
      x: pendingPin?.x,
      y: pendingPin?.y,
    });
    setText('');
    onClearPendingPin();
  };

  const handleCopyAiPrompt = async () => {
    const openComments = allDocComments.filter((c) => c.status !== 'resolved');
    const lines = [
      `Please apply the following review changes requested by Priya for "${docTitle}":`,
      '',
      ...openComments.map(
        (c, i) =>
          `${i + 1}. [Page/Slide ${c.pageNumber}] (${CATEGORY_META[c.category].label}) — ${c.text}`
      ),
    ];
    const prompt =
      openComments.length > 0
        ? lines.join('\n')
        : `All review comments for "${docTitle}" are resolved!`;
    await navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2200);
  };

  const displayedComments = tab === 'page' ? comments : allDocComments;

  return (
    <aside className="w-full lg:w-96 shrink-0 bg-slate-900 border-l border-slate-800 flex flex-col h-full">
      {/* Page Approval Header */}
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Page {currentPage} Review Status
          </span>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
              pageStatus === 'approved'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : pageStatus === 'changes-requested'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            {pageStatus === 'approved'
              ? 'Approved'
              : pageStatus === 'changes-requested'
              ? 'Changes Requested'
              : 'Pending Review'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onUpdatePageStatus('approved')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
              pageStatus === 'approved'
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-emerald-600/20 hover:text-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Approve Page
          </button>
          <button
            type="button"
            onClick={() => onUpdatePageStatus('changes-requested')}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
              pageStatus === 'changes-requested'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-amber-500/20 hover:text-amber-200'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Needs Changes
          </button>
        </div>

        <button
          type="button"
          onClick={handleCopyAiPrompt}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-200 border border-indigo-500/30 transition-colors"
        >
          {copiedPrompt ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Copied Feedback Checklist for AI!
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              Copy Open Feedback for AI ({openCount})
            </>
          )}
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800 text-xs font-medium bg-slate-900/60">
        <button
          type="button"
          onClick={() => setTab('page')}
          className={`py-2.5 border-b-2 transition-colors ${
            tab === 'page'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          This Page ({comments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('all')}
          className={`py-2.5 border-b-2 transition-colors ${
            tab === 'all'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          All ({allDocComments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`py-2.5 border-b-2 transition-colors flex items-center justify-center gap-1 ${
            tab === 'history'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          Versions
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tab === 'history' ? (
          <div className="space-y-3">
            {[...versions].reverse().map((v) => {
              const isCurrent = v.id === afterVersionId;
              return (
                <div
                  key={v.id}
                  className={`p-3.5 rounded-xl border ${
                    isCurrent
                      ? 'bg-indigo-500/10 border-indigo-500/40'
                      : 'bg-slate-800/50 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{v.versionLabel}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(v.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-300 mt-0.5 font-medium">{v.author}</p>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{v.summary}</p>
                  <p className="text-[11px] text-slate-500 mt-2 truncate">{v.fileName}</p>
                </div>
              );
            })}
          </div>
        ) : displayedComments.length === 0 ? (
          <div className="text-center py-10 px-4 text-slate-500 text-xs space-y-2">
            <MessageSquarePlus className="w-8 h-8 mx-auto text-slate-600" />
            <p>
              No comments on {tab === 'page' ? `Page ${currentPage}` : 'this document'} yet.
            </p>
            <p className="text-slate-600">
              Use "Pin Comment" on the page or write a note below.
            </p>
          </div>
        ) : (
          displayedComments.map((c, idx) => {
            const isSelected = c.id === selectedCommentId;
            return (
              <div
                key={c.id}
                onClick={() => onSelectComment(c)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all space-y-2 ${
                  isSelected
                    ? 'bg-indigo-500/10 border-indigo-500/50'
                    : 'bg-slate-800/50 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-white">{c.author}</span>
                    {tab === 'all' && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400">
                        p.{c.pageNumber}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      CATEGORY_META[c.category].badge
                    }`}
                  >
                    {CATEGORY_META[c.category].label}
                  </span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">{c.text}</p>

                {c.status === 'resolved' ? (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="w-3 h-3 text-emerald-400" />
                      Resolved {c.resolvedInVersion ? `in ${c.resolvedInVersion}` : ''}
                    </div>
                    {c.editorReply && <p className="text-emerald-100/90">{c.editorReply}</p>}
                  </div>
                ) : (
                  role === 'editor' && (
                    <div
                      className="pt-1 space-y-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        placeholder="Add fix note (e.g. Fixed in v1.2)..."
                        value={replyDrafts[c.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((d) => ({ ...d, [c.id]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResolveComment(
                              c.id,
                              replyDrafts[c.id]?.trim() || 'Updated as requested.'
                            );
                            setReplyDrafts((d) => ({ ...d, [c.id]: '' }));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                        >
                          <Check className="w-3 h-3" />
                          Mark Fixed
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteComment(c.id)}
                          className="p-1 text-slate-500 hover:text-rose-400"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                )}

                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(c.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {typeof c.x === 'number' && (
                    <span className="inline-flex items-center gap-0.5 text-amber-400/80">
                      <MapPin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Comment Form */}
      {tab !== 'history' && (
        <form
          onSubmit={handleSubmit}
          className="p-3.5 border-t border-slate-800 bg-slate-900/95 space-y-2.5"
        >
          {pendingPin && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-200">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                Pin placed at ({pendingPin.x}%, {pendingPin.y}%)
              </span>
              <button
                type="button"
                onClick={onClearPendingPin}
                className="text-amber-300 hover:text-white underline"
              >
                Clear
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            {(['correction', 'formatting', 'content', 'design'] as CommentCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors ${
                    category === cat
                      ? CATEGORY_META[cat].badge
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {CATEGORY_META[cat].label}
                </button>
              )
            )}
          </div>

          <div className="flex gap-2">
            <textarea
              rows={2}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Tell ${role === 'reviewer' ? 'Rishabh' : 'Priya'} what to change on Page ${currentPage}...`}
              className="flex-1 resize-none rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
              title="Post comment"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}
    </aside>
  );
};
