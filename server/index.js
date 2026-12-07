import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const WORKSPACE_FILE = path.join(DATA_DIR, 'workspace.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'local-companion' });
});

app.get('/api/workspace', (_req, res) => {
  if (!fs.existsSync(WORKSPACE_FILE)) {
    return res.status(404).json({ error: 'No saved workspace yet' });
  }
  try {
    const raw = fs.readFileSync(WORKSPACE_FILE, 'utf-8');
    res.json(JSON.parse(raw));
  } catch (err) {
    res.status(500).json({ error: 'Failed to read workspace' });
  }
});

app.post('/api/workspace', (req, res) => {
  try {
    fs.writeFileSync(WORKSPACE_FILE, JSON.stringify(req.body, null, 2), 'utf-8');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save workspace' });
  }
});

function runGit(args) {
  return new Promise((resolve, reject) => {
    execFile('git', args, { cwd: ROOT_DIR }, (err, stdout, stderr) => {
      if (err) return reject(new Error(stderr || err.message));
      resolve(stdout.trim());
    });
  });
}

app.post('/api/git-push', async (req, res) => {
  const message =
    typeof req.body?.message === 'string' && req.body.message.trim()
      ? req.body.message.trim().slice(0, 120)
      : 'Update thesis review workspace';

  try {
    await runGit(['add', '-A']);
    try {
      await runGit(['commit', '-m', message]);
    } catch (commitErr) {
      if (!String(commitErr.message).includes('nothing to commit')) {
        throw commitErr;
      }
    }
    await runGit(['push']);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Git push failed' });
  }
});

const PORT = process.env.PORT || 3001;

// Serve built Vite frontend in production (Render / Node hosting)
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ThesisSync server running on port ${PORT}`);
});
