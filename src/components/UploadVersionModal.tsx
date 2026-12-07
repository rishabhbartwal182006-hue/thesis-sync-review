import React, { useState } from 'react';
import { FileText, Loader2, Presentation, Upload, X } from 'lucide-react';
import type { DocFormat, DocumentVersion } from '../types';
import { processPdfFile } from '../utils/pdfProcessor';
import { processPptxFile } from '../utils/pptxProcessor';

interface UploadVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  docTitle: string;
  docFormat: DocFormat;
  nextVersionLabel: string;
  onVersionCreated: (version: DocumentVersion) => void;
}

export const UploadVersionModal: React.FC<UploadVersionModalProps> = ({
  isOpen,
  onClose,
  docTitle,
  docFormat,
  nextVersionLabel,
  onVersionCreated,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [versionLabel, setVersionLabel] = useState(nextVersionLabel);
  const [summary, setSummary] = useState('');
  const [author, setAuthor] = useState('Rishabh + AI Assistant');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError(null);
    setProcessing(true);

    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let pages;
      if (ext === 'pdf') {
        pages = await processPdfFile(file, (current, total) => setProgress({ current, total }));
      } else if (ext === 'pptx') {
        pages = await processPptxFile(file, (current, total) => setProgress({ current, total }));
      } else {
        throw new Error('Please upload a .pdf or .pptx file.');
      }

      const newVersion: DocumentVersion = {
        id: `ver-${Date.now()}`,
        versionLabel: versionLabel.trim() || nextVersionLabel,
        createdAt: new Date().toISOString(),
        author: author.trim() || 'Rishabh + AI Assistant',
        summary: summary.trim() || `Uploaded ${file.name} (${pages.length} pages/slides)`,
        fileName: file.name,
        pages,
      };

      onVersionCreated(newVersion);
      setFile(null);
      setSummary('');
      setProgress(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process file.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            {docFormat === 'pdf' ? (
              <FileText className="w-5 h-5 text-rose-400" />
            ) : (
              <Presentation className="w-5 h-5 text-amber-400" />
            )}
            <div>
              <h2 className="text-sm font-bold text-white">Upload New Version</h2>
              <p className="text-xs text-slate-400">{docTitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <label className="block border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-950/50">
            <input
              type="file"
              accept=".pdf,.pptx"
              className="hidden"
              onChange={(e) => {
                const picked = e.target.files?.[0] || null;
                setFile(picked);
                setError(null);
              }}
            />
            <Upload className="w-8 h-8 mx-auto text-indigo-400 mb-2" />
            {file ? (
              <div>
                <p className="text-sm font-semibold text-white">{file.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to render & compare
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-200">
                  Click to choose a <span className="text-indigo-400">.PDF</span> or{' '}
                  <span className="text-amber-400">.PPTX</span> file
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  All pages/slides are rendered locally for Before/After comparison
                </p>
              </div>
            )}
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Version Label
              </label>
              <input
                type="text"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Updated By
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Summary of Changes (for Priya to see)
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Fixed Certificate-II dates, added net income chart on Slide 3..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {progress && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-indigo-300">
                <span>Rendering pages/slides...</span>
                <span>
                  {progress.current} / {progress.total}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!file || processing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white"
            >
              {processing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {processing ? 'Processing...' : 'Publish Version'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
