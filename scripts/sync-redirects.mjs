import fs from 'node:fs';
import path from 'node:path';

/**
 * Exports Supabase `redirects` records AND untranslated `/en/blog/[slug]` fallbacks
 * into `dist/_redirects` as native Cloudflare Pages HTTP 301/302 rules at build time.
 */

function loadEnv() {
  if (!fs.existsSync('.env')) return;
  const lines = fs.readFileSync('.env', 'utf-8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const supabaseUrl = (process.env.PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const supabaseKey = process.env.PUBLIC_SUPABASE_ANON_KEY || '';
const distRedirectsPath = path.resolve('dist/_redirects');
const publicRedirectsPath = path.resolve('public/_redirects');

function normalizeSource(rawPath) {
  const clean = String(rawPath || '').trim();
  if (!clean || !clean.startsWith('/')) return '';
  return clean.replace(/\/+$/, '') || '/';
}

function normalizeTarget(rawPath) {
  const clean = String(rawPath || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.includes('#')) return clean;
  if (/\.[a-z0-9]{2,5}($|\?)/i.test(clean)) return clean;
  return clean.endsWith('/') ? clean : `${clean}/`;
}

async function fetchJson(endpoint) {
  const res = await fetch(endpoint, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Accept: 'application/json',
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function syncRedirects() {
  if (!fs.existsSync(path.resolve('dist'))) {
    console.warn('[Redirects Sync] dist/ directory not found. Skipping.');
    return;
  }

  const baseContent = fs.existsSync(publicRedirectsPath)
    ? fs.readFileSync(publicRedirectsPath, 'utf-8').trimEnd()
    : '';

  const existingSources = new Set();
  for (const line of baseContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const firstToken = trimmed.split(/\s+/)[0];
    if (firstToken) existingSources.add(firstToken);
  }

  const dynamicLines = [];

  if (!supabaseUrl || !supabaseKey) {
    console.warn('[Redirects Sync] Supabase credentials missing; keeping base _redirects.');
    fs.writeFileSync(distRedirectsPath, `${baseContent}\n`, 'utf-8');
    return;
  }

  // 1. Export native HTTP 301 redirects recorded by Admin Dashboard
  try {
    const records = await fetchJson(
      `${supabaseUrl}/rest/v1/redirects?select=source_path,target_path,status_code&order=updated_at.desc`
    );

    if (Array.isArray(records) && records.length > 0) {
      dynamicLines.push('', '# Dynamic 301 Redirects synced from Supabase `redirects` table');
      for (const row of records) {
        const src = normalizeSource(row.source_path);
        const target = normalizeTarget(row.target_path);
        const code = Number(row.status_code) === 302 ? 302 : 301;
        if (!src || !target || src === target.replace(/\/+$/, '')) continue;

        for (const variant of [src, `${src}/`]) {
          if (!existingSources.has(variant)) {
            dynamicLines.push(`${variant}  ${target}  ${code}`);
            existingSources.add(variant);
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Redirects Sync] Could not fetch Supabase redirects table:', err.message);
  }

  // 2. Graceful 302 fallback for /en/blog/[slug] articles without an English translation yet
  try {
    const articles = await fetchJson(
      `${supabaseUrl}/rest/v1/articles?select=slug,status,title_en,content_en&or=(status.eq.published,status.is.null)`
    );

    if (Array.isArray(articles)) {
      const untranslated = articles.filter((a) => {
        const hasTitleEn = Boolean(a.title_en && String(a.title_en).trim());
        const hasBodyEn = Boolean(
          a.content_en && String(a.content_en).replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length >= 5
        );
        return Boolean(a.slug) && !(hasTitleEn && hasBodyEn);
      });

      if (untranslated.length > 0) {
        dynamicLines.push('', '# Untranslated /en/blog/ fallbacks (avoid language-mismatch indexing)');
        for (const art of untranslated) {
          const enBase = `/en/blog/${art.slug}`;
          const idTarget = `/blog/${art.slug}/`;
          for (const variant of [enBase, `${enBase}/`]) {
            if (!existingSources.has(variant)) {
              dynamicLines.push(`${variant}  ${idTarget}  302`);
              existingSources.add(variant);
            }
          }
        }
      }
    }
  } catch (err) {
    // Graceful fallback if optional title_en/content_en columns are not yet migrated in Supabase
    try {
      const fallbackArticles = await fetchJson(
        `${supabaseUrl}/rest/v1/articles?select=slug,status&or=(status.eq.published,status.is.null)`
      );
      if (Array.isArray(fallbackArticles) && fallbackArticles.length > 0) {
        dynamicLines.push('', '# Untranslated /en/blog/ fallbacks (pending bilingual SQL migration)');
        for (const art of fallbackArticles) {
          if (!art.slug) continue;
          const enBase = `/en/blog/${art.slug}`;
          const idTarget = `/blog/${art.slug}/`;
          for (const variant of [enBase, `${enBase}/`]) {
            if (!existingSources.has(variant)) {
              dynamicLines.push(`${variant}  ${idTarget}  302`);
              existingSources.add(variant);
            }
          }
        }
      }
    } catch (innerErr) {
      console.warn('[Redirects Sync] Skipped untranslated /en/blog fallback check:', innerErr.message);
    }
  }

  const finalContent = `${baseContent}${dynamicLines.length ? '\n' + dynamicLines.join('\n') : ''}\n`;
  fs.writeFileSync(distRedirectsPath, finalContent, 'utf-8');
  console.log(`[Redirects Sync] Wrote ${dynamicLines.filter((l) => l && !l.startsWith('#')).length} dynamic redirect rule(s) to dist/_redirects.`);
}

await syncRedirects();
