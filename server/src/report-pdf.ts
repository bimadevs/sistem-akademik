import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { chromium, type Browser } from 'playwright-core';

import { buildReportHtml, type ReportDocument } from '../../shared/report-html.ts';

const SNAPSHOT_TTL_MS = 10 * 60 * 1000;
const MAX_SNAPSHOTS = 24;
const MAX_CONCURRENT_RENDERS = 2;
const BROWSER_IDLE_CLOSE_MS = 2 * 60 * 1000;

type SnapshotEntry = {
  staffId: string;
  facultyId: string | null;
  report: ReportDocument;
  expiresAt: number;
};

export type ReportPdfService = {
  saveSnapshot: (staffId: string, facultyId: string | null, report: ReportDocument) => string;
  getSnapshot: (staffId: string, snapshotId: string, facultyId: string | null) => ReportDocument | undefined;
  renderPdf: (report: ReportDocument) => Promise<Buffer>;
};

function findChromiumExecutable(explicit?: string) {
  const candidates = [
    explicit,
    process.env.CHROMIUM_EXECUTABLE_PATH,
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
  ].filter((value): value is string => !!value);
  return candidates.find((candidate) => existsSync(candidate));
}

async function loadEmblemBase64(explicit?: string) {
  const candidates = [
    explicit,
    process.env.REPORT_EMBLEM_PATH,
    resolve(import.meta.dirname, '../../assets/images/ubd-emblem.png'),
    '/app/assets/ubd-emblem.png',
  ].filter((value): value is string => !!value);
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      const bytes = await readFile(candidate);
      return bytes.toString('base64');
    }
  }
  throw new Error('Logo UBD untuk PDF server tidak ditemukan.');
}

function normalizeReport(report: ReportDocument): ReportDocument {
  const generatedAt = report.generatedAt as unknown;
  return {
    ...report,
    generatedAt: generatedAt instanceof Date ? generatedAt.toISOString() : String(generatedAt),
  };
}

export function createReportPdfService(
  app: FastifyInstance,
  options: { chromiumExecutablePath?: string; emblemPath?: string } = {},
): ReportPdfService {
  const snapshots = new Map<string, SnapshotEntry>();
  let emblemPromise: Promise<string> | null = null;
  let browserPromise: Promise<Browser> | null = null;
  let idleTimer: NodeJS.Timeout | undefined;
  let activeRenders = 0;
  const waiters: (() => void)[] = [];

  function pruneSnapshots(now = Date.now()) {
    for (const [key, entry] of snapshots) {
      if (entry.expiresAt <= now) snapshots.delete(key);
    }
  }

  function scheduleIdleClose() {
    clearTimeout(idleTimer);
    if (activeRenders > 0 || !browserPromise) return;
    idleTimer = setTimeout(() => {
      if (activeRenders === 0) void closeBrowser();
    }, BROWSER_IDLE_CLOSE_MS).unref();
  }

  async function closeBrowser() {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    const current = browserPromise;
    browserPromise = null;
    if (!current) return;
    try {
      const browser = await current;
      await browser.close();
    } catch {
      // Browser may already have exited.
    }
  }

  async function getBrowser() {
    if (browserPromise) {
      const existing = await browserPromise;
      if (existing.isConnected()) return existing;
      browserPromise = null;
    }
    const executablePath = findChromiumExecutable(options.chromiumExecutablePath);
    if (!executablePath) {
      throw new Error('Binary Chromium/Chrome tidak ditemukan untuk membuat PDF.');
    }
    const launched = chromium.launch({
      executablePath,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    });
    browserPromise = launched.catch((error) => {
      if (browserPromise === launched) browserPromise = null;
      throw error;
    });
    return browserPromise;
  }

  async function acquireSlot() {
    if (activeRenders < MAX_CONCURRENT_RENDERS) {
      activeRenders += 1;
      clearTimeout(idleTimer);
      return;
    }
    await new Promise<void>((resolveWaiter) => waiters.push(resolveWaiter));
    activeRenders += 1;
    clearTimeout(idleTimer);
  }

  function releaseSlot() {
    activeRenders = Math.max(0, activeRenders - 1);
    const next = waiters.shift();
    if (next) {
      next();
    } else {
      scheduleIdleClose();
    }
  }

  const cleanupTimer = setInterval(() => pruneSnapshots(), SNAPSHOT_TTL_MS).unref();
  app.addHook('onClose', async () => {
    clearInterval(cleanupTimer);
    await closeBrowser();
  });

  return {
    saveSnapshot(staffId, facultyId, rawReport) {
      pruneSnapshots();
      while (snapshots.size >= MAX_SNAPSHOTS) {
        const oldestKey = snapshots.keys().next().value;
        if (!oldestKey) break;
        snapshots.delete(oldestKey);
      }
      const snapshotId = randomUUID();
      snapshots.set(snapshotId, {
        staffId,
        facultyId,
        report: normalizeReport(rawReport),
        expiresAt: Date.now() + SNAPSHOT_TTL_MS,
      });
      return snapshotId;
    },

    getSnapshot(staffId, snapshotId, facultyId) {
      pruneSnapshots();
      const entry = snapshots.get(snapshotId);
      if (!entry) return undefined;
      if (entry.staffId !== staffId || entry.facultyId !== facultyId) return undefined;
      return entry.report;
    },

    async renderPdf(rawReport) {
      const report = normalizeReport(rawReport);
      emblemPromise ??= loadEmblemBase64(options.emblemPath);
      const logoBase64 = await emblemPromise;
      const html = buildReportHtml(report, logoBase64);

      await acquireSlot();
      let context: Awaited<ReturnType<Browser['newContext']>> | undefined;
      try {
        const browser = await getBrowser();
        context = await browser.newContext({ javaScriptEnabled: false });
        const page = await context.newPage();
        await page.setContent(html, { waitUntil: 'load', timeout: 30_000 });
        const pdf = await page.pdf({
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true,
        });
        return Buffer.from(pdf);
      } finally {
        await context?.close().catch(() => undefined);
        releaseSlot();
      }
    },
  };
}
