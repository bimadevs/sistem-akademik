import { createReadStream, existsSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { FastifyInstance } from 'fastify';

import { createRateLimiter } from './auth.ts';
import { HttpError } from './http.ts';

type LocalApk = {
  kind: 'local';
  filePath: string;
  fileName: string;
  version?: string;
  sizeBytes: number;
  sha256?: string;
};

type GitHubApk = {
  kind: 'github';
  assetApiUrl: string;
  fileName: string;
  version?: string;
  sizeBytes: number;
  sha256?: string;
};

type ApkSource = LocalApk | GitHubApk;

const GITHUB_CACHE_TTL_MS = 5 * 60 * 1000;
const GITHUB_ERROR_CACHE_TTL_MS = 60 * 1000;
const DEFAULT_GITHUB_REPO = 'bimadevs/sistem-akademik';

function sanitizeFileName(name: string) {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  return safe.toLowerCase().endsWith('.apk') ? safe : 'Akademik-UBD.apk';
}

function extractVersion(name: string) {
  const match = name.match(/(v\d+\.\d+\.\d+)/i);
  return match?.[1];
}

function parseVersionTuple(name: string): [number, number, number] | null {
  const match = name.match(/v?(\d+)\.(\d+)\.(\d+)/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareApkNames(a: { name: string; mtimeMs: number }, b: { name: string; mtimeMs: number }) {
  const va = parseVersionTuple(a.name);
  const vb = parseVersionTuple(b.name);
  if (va && vb) {
    for (let i = 0; i < 3; i += 1) {
      if (va[i] !== vb[i]) return vb[i] - va[i];
    }
  } else if (va && !vb) {
    return -1;
  } else if (!va && vb) {
    return 1;
  }
  return b.mtimeMs - a.mtimeMs;
}

async function resolveLocalApk(dir?: string): Promise<LocalApk | null> {
  if (!dir || !existsSync(dir)) return null;
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const apks: { name: string; filePath: string; sizeBytes: number; mtimeMs: number }[] = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith('.') || !entry.name.toLowerCase().endsWith('.apk')) continue;
    const filePath = join(dir, entry.name);
    const info = await stat(filePath).catch(() => null);
    if (!info || info.size <= 0) continue;
    apks.push({ name: entry.name, filePath, sizeBytes: info.size, mtimeMs: info.mtimeMs });
  }
  if (!apks.length) return null;
  apks.sort(compareApkNames);
  const latest = apks[0];
  let sha256: string | undefined;
  const checksumPath = `${latest.filePath}.sha256`;
  if (existsSync(checksumPath)) {
    const raw = await readFile(checksumPath, 'utf8').catch(() => '');
    const match = raw.trim().match(/^([a-fA-F0-9]{64})/);
    if (match) sha256 = match[1].toLowerCase();
  }
  return {
    kind: 'local',
    filePath: latest.filePath,
    fileName: sanitizeFileName(latest.name),
    version: extractVersion(latest.name),
    sizeBytes: latest.sizeBytes,
    sha256,
  };
}

export type DownloadsOptions = {
  apkDownloadDir?: string;
  githubApkRepo?: string;
  githubApkToken?: string;
};

export function registerDownloads(app: FastifyInstance, options: DownloadsOptions = {}) {
  const apkDir = options.apkDownloadDir ?? process.env.APK_DOWNLOAD_DIR;
  const rawRepo = options.githubApkRepo ?? process.env.GITHUB_APK_REPO;
  const githubRepo = rawRepo === undefined ? DEFAULT_GITHUB_REPO : rawRepo.trim();
  const githubEnabled = !!githubRepo && githubRepo.toLowerCase() !== 'none';
  const githubToken = options.githubApkToken ?? process.env.GITHUB_APK_TOKEN?.trim();
  const { limit } = createRateLimiter(app);

  let githubCache: { value: GitHubApk | null; expiresAt: number } | null = null;

  async function resolveGitHubApk(): Promise<GitHubApk | null> {
    if (!githubEnabled) return null;
    if (githubCache && githubCache.expiresAt > Date.now()) {
      return githubCache.value;
    }
    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'sistem-akademik-api',
        ...(githubToken && { Authorization: `Bearer ${githubToken}` }),
      };
      const response = await fetch(`https://api.github.com/repos/${githubRepo}/releases/latest`, {
        headers,
        signal: AbortSignal.timeout(8_000),
      });
      if (!response.ok) {
        githubCache = { value: null, expiresAt: Date.now() + GITHUB_ERROR_CACHE_TTL_MS };
        return null;
      }
      const release = (await response.json()) as {
        tag_name?: string;
        assets?: { name: string; url: string; size: number }[];
      };
      const apkAsset = release.assets?.find((asset) => asset.name.toLowerCase().endsWith('.apk'));
      if (!apkAsset) {
        githubCache = { value: null, expiresAt: Date.now() + GITHUB_ERROR_CACHE_TTL_MS };
        return null;
      }
      let sha256: string | undefined;
      const checksumAsset = release.assets?.find(
        (asset) => asset.name.toLowerCase() === `${apkAsset.name.toLowerCase()}.sha256`,
      );
      if (checksumAsset) {
        const sumRes = await fetch(checksumAsset.url, {
          headers: { ...headers, Accept: 'application/octet-stream' },
          signal: AbortSignal.timeout(5_000),
        }).catch(() => null);
        if (sumRes?.ok) {
          const text = await sumRes.text().catch(() => '');
          const match = text.trim().match(/^([a-fA-F0-9]{64})/);
          if (match) sha256 = match[1].toLowerCase();
        }
      }
      const value: GitHubApk = {
        kind: 'github',
        assetApiUrl: apkAsset.url,
        fileName: sanitizeFileName(apkAsset.name),
        version: release.tag_name || extractVersion(apkAsset.name),
        sizeBytes: apkAsset.size,
        sha256,
      };
      githubCache = { value, expiresAt: Date.now() + GITHUB_CACHE_TTL_MS };
      return value;
    } catch {
      githubCache = { value: null, expiresAt: Date.now() + GITHUB_ERROR_CACHE_TTL_MS };
      return null;
    }
  }

  async function resolveApk(): Promise<ApkSource | null> {
    const local = await resolveLocalApk(apkDir);
    if (local) return local;
    return resolveGitHubApk();
  }

  app.get('/downloads/android-apk/meta', async (request, reply) => {
    limit(reply, `apk-meta:ip:${request.ip}`, 120);
    const source = await resolveApk();
    if (!source) return { available: false };
    return {
      available: true,
      version: source.version,
      fileName: source.fileName,
      sizeBytes: source.sizeBytes,
      ...(source.sha256 && { sha256: source.sha256 }),
      downloadUrl: '/api/v1/downloads/android-apk',
    };
  });

  app.get('/downloads/android-apk', async (request, reply) => {
    limit(reply, `apk-dl:ip:${request.ip}`, 30);
    const source = await resolveApk();
    if (!source) {
      throw new HttpError(404, 'APK_UNAVAILABLE', 'Berkas APK Android belum tersedia saat ini.');
    }
    reply
      .header('Content-Type', 'application/vnd.android.package-archive')
      .header('Content-Disposition', `attachment; filename="${source.fileName}"`)
      .header('X-Content-Type-Options', 'nosniff');
    if (source.sizeBytes > 0) {
      reply.header('Content-Length', source.sizeBytes);
    }

    if (source.kind === 'local') {
      return reply.send(createReadStream(source.filePath));
    }

    const upstream = await fetch(source.assetApiUrl, {
      headers: {
        Accept: 'application/octet-stream',
        'User-Agent': 'sistem-akademik-api',
        ...(githubToken && { Authorization: `Bearer ${githubToken}` }),
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(120_000),
    }).catch(() => null);

    if (!upstream?.ok || !upstream.body) {
      githubCache = null;
      throw new HttpError(503, 'APK_UNAVAILABLE', 'Gagal mengambil berkas APK dari penyimpanan rilis.');
    }
    return reply.send(Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]));
  });
}
