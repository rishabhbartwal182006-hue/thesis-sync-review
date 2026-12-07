export type DocFormat = 'pdf' | 'pptx';

export type UserRole = 'reviewer' | 'editor';

export type CompareMode = 'slider' | 'side-by-side' | 'overlay' | 'text-diff' | 'single';

export type CommentCategory = 'correction' | 'formatting' | 'content' | 'design' | 'approved';

export type CommentStatus = 'open' | 'in-progress' | 'resolved';

export type PageStatus = 'pending' | 'approved' | 'changes-requested';

export interface PageContent {
  pageNumber: number;
  title: string;
  imageUrl: string; // Data URL, SVG data URL, or static path
  text: string;
  aiChangesSummary?: string;
}

export interface DocumentVersion {
  id: string;
  versionLabel: string; // e.g., "v1.0", "v1.1"
  createdAt: string;
  author: string;
  summary: string;
  fileName: string;
  pages: PageContent[];
}

export interface ReviewComment {
  id: string;
  docId: string;
  versionId: string;
  pageNumber: number;
  x?: number; // Percentage 0-100 for pinpoint marker
  y?: number; // Percentage 0-100 for pinpoint marker
  author: string;
  role: UserRole;
  category: CommentCategory;
  status: CommentStatus;
  text: string;
  quotedText?: string;
  resolvedInVersion?: string;
  editorReply?: string;
  createdAt: string;
}

export interface ThesisDocument {
  id: string;
  title: string;
  subtitle: string;
  format: DocFormat;
  versions: DocumentVersion[];
  pageStatuses: Record<number, PageStatus>;
}

export interface WorkspaceState {
  projectTitle: string;
  studentName: string;
  university: string;
  advisorName: string;
  documents: ThesisDocument[];
  comments: ReviewComment[];
}
