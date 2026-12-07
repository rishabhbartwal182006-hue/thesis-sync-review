import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const CURRENT_PDF = path.join(DATA_DIR, 'current.pdf');
const PREVIOUS_PDF = path.join(DATA_DIR, 'previous.pdf');
const META_FILE = path.join(DATA_DIR, 'meta.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

function readMeta() {
  if (!fs.existsSync(META_FILE)) {
    return {
      hasCurrent: fs.existsSync(CURRENT_PDF),
      hasPrevious: fs.existsSync(PREVIOUS_PDF),
      currentLabel: 'v1.0',
      previousLabel: '',
      summary: '',
      updatedAt: null,
      versionCount: 0,
    };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(META_FILE, 'utf-8'));
    return {
      ...parsed,
      hasCurrent: fs.existsSync(CURRENT_PDF),
      hasPrevious: fs.existsSync(PREVIOUS_PDF),
    };
  } catch {
    return {
      hasCurrent: fs.existsSync(CURRENT_PDF),
      hasPrevious: fs.existsSync(PREVIOUS_PDF),
      currentLabel: 'v1.0',
      previousLabel: '',
      summary: '',
      updatedAt: null,
      versionCount: 0,
    };
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/pdf/meta', (_req, res) => {
  res.json(readMeta());
});

app.get('/api/pdf/current', (_req, res) => {
  if (!fs.existsSync(CURRENT_PDF)) {
    return res.status(404).json({ error: 'No PDF uploaded yet' });
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(CURRENT_PDF);
});

app.get('/api/pdf/previous', (_req, res) => {
  if (!fs.existsSync(PREVIOUS_PDF)) {
    return res.status(404).json({ error: 'No previous PDF version' });
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(PREVIOUS_PDF);
});

app.post('/api/upload-pdf', upload.single('pdf'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file received' });
  }

  const prevMeta = readMeta();
  // Rotate current.pdf -> previous.pdf so Priya can compare Before vs After
  if (fs.existsSync(CURRENT_PDF)) {
    fs.copyFileSync(CURRENT_PDF, PREVIOUS_PDF);
  }
  fs.writeFileSync(CURRENT_PDF, req.file.buffer);

  const nextCount = (prevMeta.versionCount || 0) + 1;
  const newMeta = {
    hasCurrent: true,
    hasPrevious: fs.existsSync(PREVIOUS_PDF),
    currentLabel: `v1.${nextCount - 1}`,
    previousLabel: prevMeta.hasCurrent ? prevMeta.currentLabel : '',
    summary: typeof req.body?.summary === 'string' ? req.body.summary.trim() : '',
    updatedAt: new Date().toISOString(),
    versionCount: nextCount,
  };

  fs.writeFileSync(META_FILE, JSON.stringify(newMeta, null, 2), 'utf-8');
  res.json({ ok: true, meta: newMeta });
});

app.get('/api/comments', (_req, res) => {
  if (!fs.existsSync(COMMENTS_FILE)) {
    return res.json([]);
  }
  try {
    res.json(JSON.parse(fs.readFileSync(COMMENTS_FILE, 'utf-8')));
  } catch {
    res.json([]);
  }
});

app.post('/api/comments', (req, res) => {
  try {
    const comments = Array.isArray(req.body) ? req.body : [];
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(comments, null, 2), 'utf-8');
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to save comments' });
  }
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`ThesisSync PDF server running on port ${PORT}`);
});
