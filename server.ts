import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import {
  PORTFOLIO_CATEGORIES,
  type ContactInquiry,
  type PortfolioCategory,
  type PortfolioItem,
  type ShowreelConfig,
  type ShowreelMode,
  type StudioSettings,
} from './src/types.ts';

interface AdminCredential {
  salt: string;
  hash: string;
}

interface StudioDatabase {
  adminCredential: AdminCredential | null;
  portfolio: PortfolioItem[];
  showreel: ShowreelConfig;
  settings: StudioSettings;
  inquiries: ContactInquiry[];
}

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'studio.json');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

const ALLOWED_IMAGE_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const ALLOWED_VIDEO_MIME_EXT: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const INITIAL_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'sample-graphic-design',
    title: 'Atelier Lumière — Editorial Stationery & Foil Identity',
    category: 'Graphic Design',
    description:
      'Sample showcase demonstrating tactile stationery layouts, custom typography pairings, and luxury print direction. Replace with your own graphic design work.',
    imageUrl: '/src/assets/images/service_graphic_branding_1796208590927.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'sample-photography',
    title: 'Chronograph Study — Low-Key Studio Still Life',
    category: 'Photography',
    description:
      'Sample showcase illustrating controlled softbox rim lighting and high-contrast tonal depth for luxury product photography.',
    imageUrl: '/src/assets/images/service_photography_editorial_1796208591455.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-12T09:00:00.000Z',
  },
  {
    id: 'sample-cinematography',
    title: 'Anamorphic Night Rig — Narrative Production Unit',
    category: 'Cinematography',
    description:
      'Sample showcase highlighting dramatic tungsten rim lighting, cinema framing, and atmospheric depth on set.',
    imageUrl: '/src/assets/images/hero_sanju_cinema_1796208591604.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'sample-wedding',
    title: 'Heritage Courtyard Vows — Golden Hour Portrait',
    category: 'Wedding',
    description:
      'Sample showcase inspired by timeless Bengali heritage wedding celebrations captured in warm natural dusk light.',
    imageUrl: '/src/assets/images/service_wedding_cinema_1796208591681.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-18T09:00:00.000Z',
  },
  {
    id: 'sample-video-editing',
    title: 'Golden Horizon — DaVinci Resolve Color & Cut',
    category: 'Video Editing',
    description:
      'Sample showcase depicting precision timeline pacing, film-emulation LUTs, and calibrated color grading workflows.',
    imageUrl: '/src/assets/images/service_video_editing_1796208591769.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-20T09:00:00.000Z',
  },
  {
    id: 'sample-commercial',
    title: 'Aura Arcana — Fragrance Campaign Production',
    category: 'Commercial Projects',
    description:
      'Sample showcase demonstrating high-impact commercial set lighting and sculpted specular highlights for brand campaigns.',
    imageUrl: '/src/assets/images/service_commercial_ad_1796208593665.jpg',
    year: '2026',
    client: 'Sample Showcase',
    isSample: true,
    createdAt: '2026-01-22T09:00:00.000Z',
  },
];

const INITIAL_SHOWREEL: ShowreelConfig = {
  mode: 'sample',
  title: 'SANJU VISUALS — Director & Cinematography Reel',
  description:
    'A curated visual reel space ready for your YouTube showreel link or a direct MP4 video upload from your phone.',
  youtubeUrl: '',
  videoUrl: '',
  posterUrl: '/src/assets/images/hero_sanju_cinema_1796208591604.jpg',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const INITIAL_DB: StudioDatabase = {
  adminCredential: null,
  portfolio: INITIAL_PORTFOLIO,
  showreel: INITIAL_SHOWREEL,
  settings: {
    instagramHandle: '',
  },
  inquiries: [],
};

let writeChain: Promise<void> = Promise.resolve();

async function ensureDirectories(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readDb(): Promise<StudioDatabase> {
  await ensureDirectories();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
    return {
      adminCredential: parsed.adminCredential ?? null,
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : INITIAL_PORTFOLIO,
      showreel: parsed.showreel ? { ...INITIAL_SHOWREEL, ...parsed.showreel } : INITIAL_SHOWREEL,
      settings: parsed.settings ? { instagramHandle: parsed.settings.instagramHandle ?? '' } : { instagramHandle: '' },
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    await writeDb(INITIAL_DB);
    return structuredClone(INITIAL_DB);
  }
}

async function writeDb(nextDb: StudioDatabase): Promise<void> {
  await ensureDirectories();
  const tempPath = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(nextDb, null, 2), 'utf8');
  await fs.rename(tempPath, DB_FILE);
}

function mutateDb<T>(mutator: (db: StudioDatabase) => Promise<T> | T): Promise<T> {
  const result = writeChain.then(async () => {
    const db = await readDb();
    const output = await mutator(db);
    await writeDb(db);
    return output;
  });
  writeChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

function hashPasscode(passcode: string, salt?: string): AdminCredential {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPasscodeHash(passcode: string, stored: AdminCredential): boolean {
  const candidate = crypto.scryptSync(passcode, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const candidateDigest = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const configuredDigest = crypto.createHash('sha256').update(configured, 'utf8').digest();
  return crypto.timingSafeEqual(candidateDigest, configuredDigest);
}

function issueToken(): string {
  const payload = JSON.stringify({
    role: 'studio-admin',
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const encodedPayload = Buffer.from(payload, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'studio-admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim() || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token || !verifyToken(token)) {
    res.status(401).json({ error: 'Studio Manager sign-in required.' });
    return;
  }
  next();
}

function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidateId = '';
    if (host === 'youtu.be') {
      candidateId = parsed.pathname.slice(1).split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        candidateId = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
        candidateId = parsed.pathname.split('/')[2] ?? '';
      }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(candidateId) ? candidateId : null;
  } catch {
    return null;
  }
}

async function safelyRemoveUploadedFileIfUnused(mediaUrl: string, db: StudioDatabase): Promise<void> {
  if (!mediaUrl.startsWith('/uploads/')) return;
  const stillReferenced =
    db.portfolio.some((item) => item.imageUrl === mediaUrl) ||
    db.showreel.videoUrl === mediaUrl ||
    db.showreel.posterUrl === mediaUrl;
  if (stillReferenced) return;

  const filename = path.basename(mediaUrl);
  if (!filename) return;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return;
  try {
    await fs.unlink(resolved);
  } catch {
    // Ignore missing files during cleanup
  }
}

function cleanText(input: unknown, maxLength: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLength);
}

function isValidPortfolioCategory(value: unknown): value is PortfolioCategory {
  return typeof value === 'string' && (PORTFOLIO_CATEGORIES as string[]).includes(value);
}

const contactRateLimit = new Map<string, { count: number; resetAt: number }>();

function checkContactRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = contactRateLimit.get(ip);
  if (!existing || existing.resetAt <= now) {
    contactRateLimit.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (existing.count >= 12) return false;
  existing.count += 1;
  return true;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 30 * 1024 * 1024,
    files: 1,
  },
});

async function sendContactEmailIfConfigured(inquiry: ContactInquiry): Promise<{ sent: boolean; note: string }> {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT) || 587;
  const recipient = process.env.CONTACT_TO_EMAIL?.trim() || 'spgraphiczone23@gmail.com';

  if (!host || !user || !pass) {
    return {
      sent: false,
      note: 'Saved to your Studio Manager Inbox. Configure SMTP settings in environment secrets if you also want automatic email alerts.',
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `"SANJU VISUALS Website" <${user}>`,
    to: recipient,
    replyTo: inquiry.email,
    subject: `New Project Inquiry (${inquiry.service}) — ${inquiry.name}`,
    text: [
      `New inquiry received from SANJU VISUALS website`,
      ``,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      `Phone: ${inquiry.phone}`,
      `Service Required: ${inquiry.service}`,
      `Submitted: ${inquiry.createdAt}`,
      ``,
      `Message:`,
      inquiry.message,
    ].join('\n'),
  });

  return {
    sent: true,
    note: `Saved to Studio Manager Inbox and emailed to ${recipient}.`,
  };
}

async function startServer(): Promise<void> {
  await ensureDirectories();
  await readDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      dotfiles: 'deny',
      index: false,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    }),
  );

  app.get('/api/studio', async (_req: Request, res: Response) => {
    try {
      const db = await readDb();
      res.json({
        portfolio: db.portfolio,
        showreel: db.showreel,
        settings: db.settings,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load studio data.' });
    }
  });

  app.get('/api/auth/status', async (req: Request, res: Response) => {
    try {
      const db = await readDb();
      const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
      const usesEnvPasscode = Boolean(envPasscode);
      const needsSetup = !usesEnvPasscode && !db.adminCredential;
      const token = extractBearerToken(req);
      const authenticated = Boolean(token && verifyToken(token));
      res.json({ needsSetup, usesEnvPasscode, authenticated });
    } catch {
      res.status(500).json({ error: 'Unable to verify Studio Manager status.' });
    }
  });

  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        res.status(409).json({ error: 'Studio passcode is already configured via environment secrets.' });
        return;
      }
      const passcode = cleanText((req.body as { passcode?: unknown })?.passcode, 128);
      if (passcode.length < 6) {
        res.status(400).json({ error: 'Please choose a passcode of at least 6 characters.' });
        return;
      }

      const claimed = await mutateDb((db) => {
        if (db.adminCredential) return false;
        db.adminCredential = hashPasscode(passcode);
        return true;
      });

      if (!claimed) {
        res.status(409).json({ error: 'Studio passcode has already been claimed. Please sign in.' });
        return;
      }

      res.status(201).json({ token: issueToken() });
    } catch {
      res.status(500).json({ error: 'Could not save Studio passcode.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const passcode = cleanText((req.body as { passcode?: unknown })?.passcode, 128);
      if (!passcode) {
        res.status(400).json({ error: 'Please enter your Studio passcode.' });
        return;
      }

      const envPasscode = process.env.STUDIO_ADMIN_PASSCODE?.trim();
      if (envPasscode) {
        if (!verifyEnvPasscode(passcode, envPasscode)) {
          res.status(401).json({ error: 'Incorrect passcode.' });
          return;
        }
        res.json({ token: issueToken() });
        return;
      }

      const db = await readDb();
      if (!db.adminCredential) {
        res.status(409).json({ error: 'No Studio passcode has been created yet.' });
        return;
      }

      if (!verifyPasscodeHash(passcode, db.adminCredential)) {
        res.status(401).json({ error: 'Incorrect passcode.' });
        return;
      }

      res.json({ token: issueToken() });
    } catch {
      res.status(500).json({ error: 'Sign-in failed.' });
    }
  });

  app.post('/api/upload', requireAdmin, upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file selected for upload.' });
        return;
      }

      const mime = req.file.mimetype.toLowerCase();
      const imageExt = ALLOWED_IMAGE_MIME_EXT[mime];
      const videoExt = ALLOWED_VIDEO_MIME_EXT[mime];
      const ext = imageExt ?? videoExt;

      if (!ext) {
        res.status(400).json({
          error: 'Unsupported file format. Upload JPG, PNG, WebP, AVIF images or MP4, WebM, MOV videos.',
        });
        return;
      }

      const kind = imageExt ? 'image' : 'video';
      const safeName = `${kind}_${Date.now()}_${crypto.randomUUID()}${ext}`;
      const destination = path.resolve(UPLOADS_DIR, safeName);
      if (!destination.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.writeFile(destination, req.file.buffer);
      res.status(201).json({ url: `/uploads/${safeName}`, kind });
    } catch {
      res.status(500).json({ error: 'File upload failed.' });
    }
  });

  app.post('/api/portfolio', requireAdmin, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const title = cleanText(body.title, 120);
      const description = cleanText(body.description, 450);
      const imageUrl = cleanText(body.imageUrl, 600);
      const year = cleanText(body.year, 12) || String(new Date().getFullYear());
      const client = cleanText(body.client, 80);

      if (!title || !isValidPortfolioCategory(body.category) || !isSafeMediaUrl(imageUrl)) {
        res.status(400).json({ error: 'Please provide a valid title, category, and uploaded image.' });
        return;
      }

      const newItem: PortfolioItem = {
        id: `proj_${crypto.randomUUID()}`,
        title,
        category: body.category,
        description: description || 'Original visual work by SANJU VISUALS.',
        imageUrl,
        year,
        client: client || undefined,
        isSample: false,
        createdAt: new Date().toISOString(),
      };

      await mutateDb((db) => {
        db.portfolio.unshift(newItem);
      });

      res.status(201).json({ item: newItem });
    } catch {
      res.status(500).json({ error: 'Unable to save portfolio project.' });
    }
  });

  app.put('/api/portfolio/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = cleanText(req.params.id, 80);
      const body = req.body as Record<string, unknown>;
      const title = cleanText(body.title, 120);
      const description = cleanText(body.description, 450);
      const imageUrl = cleanText(body.imageUrl, 600);
      const year = cleanText(body.year, 12) || String(new Date().getFullYear());
      const client = cleanText(body.client, 80);

      const rawCategory = body.category;
      if (!id || !title || !isValidPortfolioCategory(rawCategory) || !isSafeMediaUrl(imageUrl)) {
        res.status(400).json({ error: 'Please provide a valid title, category, and image.' });
        return;
      }
      const category: PortfolioCategory = rawCategory;

      const updated = await mutateDb(async (db) => {
        const index = db.portfolio.findIndex((item) => item.id === id);
        if (index === -1) return null;
        const previous = db.portfolio[index];
        const nextItem: PortfolioItem = {
          ...previous,
          title,
          category,
          description: description || previous.description,
          imageUrl,
          year,
          client: client || undefined,
          isSample: false,
        };
        db.portfolio[index] = nextItem;
        if (previous.imageUrl !== imageUrl) {
          await safelyRemoveUploadedFileIfUnused(previous.imageUrl, db);
        }
        return nextItem;
      });

      if (!updated) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      res.json({ item: updated });
    } catch {
      res.status(500).json({ error: 'Unable to update portfolio project.' });
    }
  });

  app.delete('/api/portfolio/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = cleanText(req.params.id, 80);
      if (!id) {
        res.status(400).json({ error: 'Missing project ID.' });
        return;
      }

      const removed = await mutateDb(async (db) => {
        const index = db.portfolio.findIndex((item) => item.id === id);
        if (index === -1) return false;
        const [deleted] = db.portfolio.splice(index, 1);
        await safelyRemoveUploadedFileIfUnused(deleted.imageUrl, db);
        return true;
      });

      if (!removed) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to remove portfolio project.' });
    }
  });

  app.put('/api/showreel', requireAdmin, async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const mode = cleanText(body.mode, 20) as ShowreelMode;
      const title = cleanText(body.title, 140) || INITIAL_SHOWREEL.title;
      const description = cleanText(body.description, 450) || INITIAL_SHOWREEL.description;
      const youtubeUrl = cleanText(body.youtubeUrl, 400);
      const videoUrl = cleanText(body.videoUrl, 600);
      const posterUrl = cleanText(body.posterUrl, 600) || INITIAL_SHOWREEL.posterUrl;

      if (mode !== 'sample' && mode !== 'youtube' && mode !== 'video') {
        res.status(400).json({ error: 'Invalid showreel mode.' });
        return;
      }

      if (mode === 'youtube' && !parseYouTubeVideoId(youtubeUrl)) {
        res.status(400).json({ error: 'Please paste a valid YouTube video URL (youtube.com or youtu.be).' });
        return;
      }

      if (mode === 'video' && !isSafeMediaUrl(videoUrl)) {
        res.status(400).json({ error: 'Please upload a video file or provide a valid https:// video URL.' });
        return;
      }

      if (!isSafeMediaUrl(posterUrl)) {
        res.status(400).json({ error: 'Invalid poster image URL.' });
        return;
      }

      const updatedShowreel = await mutateDb(async (db) => {
        const prevVideo = db.showreel.videoUrl;
        const nextShowreel: ShowreelConfig = {
          mode,
          title,
          description,
          youtubeUrl: mode === 'youtube' ? youtubeUrl : '',
          videoUrl: mode === 'video' ? videoUrl : '',
          posterUrl,
          updatedAt: new Date().toISOString(),
        };
        db.showreel = nextShowreel;
        if (prevVideo && prevVideo !== nextShowreel.videoUrl) {
          await safelyRemoveUploadedFileIfUnused(prevVideo, db);
        }
        return nextShowreel;
      });

      res.json({ showreel: updatedShowreel });
    } catch {
      res.status(500).json({ error: 'Unable to update showreel.' });
    }
  });

  app.put('/api/settings', requireAdmin, async (req: Request, res: Response) => {
    try {
      const rawHandle = cleanText((req.body as { instagramHandle?: unknown })?.instagramHandle, 60);
      const sanitized = rawHandle.replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
      const settings = await mutateDb((db) => {
        db.settings.instagramHandle = sanitized;
        return db.settings;
      });
      res.json({ settings });
    } catch {
      res.status(500).json({ error: 'Unable to update studio settings.' });
    }
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    try {
      const ip = req.ip || 'unknown';
      if (!checkContactRateLimit(ip)) {
        res.status(429).json({ error: 'Too many inquiries submitted recently. Please try WhatsApp or try again shortly.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const name = cleanText(body.name, 100);
      const email = cleanText(body.email, 140);
      const phone = cleanText(body.phone, 30);
      const service = cleanText(body.service, 80);
      const message = cleanText(body.message, 2000);

      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your name.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (phone.length < 6) {
        res.status(400).json({ error: 'Please enter a valid phone or WhatsApp number.' });
        return;
      }
      if (!service) {
        res.status(400).json({ error: 'Please select a service.' });
        return;
      }
      if (message.length < 10) {
        res.status(400).json({ error: 'Please share a few details about your project (at least 10 characters).' });
        return;
      }

      const inquiry: ContactInquiry = {
        id: `inq_${crypto.randomUUID()}`,
        name,
        email,
        phone,
        service,
        message,
        createdAt: new Date().toISOString(),
        emailSent: false,
      };

      let emailStatus = {
        sent: false,
        note: 'Saved to Studio Manager Inbox.',
      };

      try {
        emailStatus = await sendContactEmailIfConfigured(inquiry);
        inquiry.emailSent = emailStatus.sent;
      } catch {
        emailStatus = {
          sent: false,
          note: 'Saved to Studio Manager Inbox. Automatic email forwarding could not connect—please check SMTP settings or reply from Studio Manager.',
        };
      }

      await mutateDb((db) => {
        db.inquiries.unshift(inquiry);
        if (db.inquiries.length > 250) {
          db.inquiries = db.inquiries.slice(0, 250);
        }
      });

      res.status(201).json({
        ok: true,
        id: inquiry.id,
        savedToInbox: true,
        emailSent: emailStatus.sent,
        note: emailStatus.note,
      });
    } catch {
      res.status(500).json({ error: 'Could not submit inquiry. Please contact us directly via WhatsApp.' });
    }
  });

  app.get('/api/inquiries', requireAdmin, async (_req: Request, res: Response) => {
    try {
      const db = await readDb();
      res.json({ inquiries: db.inquiries });
    } catch {
      res.status(500).json({ error: 'Unable to load inquiries.' });
    }
  });

  app.delete('/api/inquiries/:id', requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = cleanText(req.params.id, 80);
      await mutateDb((db) => {
        db.inquiries = db.inquiries.filter((inq) => inq.id !== id);
      });
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete inquiry.' });
    }
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'File is larger than 30 MB. Please compress or use a YouTube link for long videos.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SANJU VISUALS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
