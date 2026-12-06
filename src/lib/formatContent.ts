/**
 * Build-time & Client Allowlist HTML Sanitizer + Editorial Article Formatter
 * Shared canonical logic between public Astro frontend and admin dashboard preview.
 */

const DANGEROUS_CONTAINER_TAGS = [
  'script',
  'style',
  'svg',
  'math',
  'iframe',
  'object',
  'embed',
  'form',
  'template',
  'noscript',
  'textarea',
  'title',
  'head',
  'applet',
  'canvas',
];

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'hr',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'mark',
  'code',
  'pre',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'img',
  'figure',
  'figcaption',
  'div',
  'span',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
  'sup',
  'sub',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img', 'col']);

function decodeHtmlEntitiesForValidation(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '')
    .replace(/&newline;/gi, '')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

function escapeAttr(value: string): string {
  return value
    .replace(/&(?!(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isSafeHref(rawValue: string): boolean {
  const decoded = decodeHtmlEntitiesForValidation(rawValue)
    .replace(/[\u0000-\u0020\u007F-\u009F]/g, '')
    .trim();
  if (!decoded) return false;
  return /^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(decoded);
}

function isSafeImgSrc(rawValue: string): boolean {
  const decoded = decodeHtmlEntitiesForValidation(rawValue)
    .replace(/[\u0000-\u0020\u007F-\u009F]/g, '')
    .trim();
  if (!decoded) return false;
  return /^(?:https?:\/\/|\/(?!\/))/i.test(decoded);
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  if (!rawAttrs || !rawAttrs.trim()) return '';

  const attrMap = new Map<string, string>();
  const attrRegex = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const attrName = match[1].toLowerCase();
    const attrVal = (match[2] ?? match[3] ?? match[4] ?? '').trim();

    // Explicitly block all event handlers and inline styles
    if (attrName.startsWith('on') || attrName === 'style' || attrName === 'srcdoc') {
      continue;
    }

    if (attrName === 'class') {
      const safeClasses = attrVal
        .split(/\s+/)
        .filter((token) => /^[a-zA-Z0-9_-]{1,64}$/.test(token))
        .join(' ');
      if (safeClasses) attrMap.set('class', safeClasses);
      continue;
    }

    if (attrName === 'id') {
      if (/^[a-zA-Z0-9_-]{1,80}$/.test(attrVal)) {
        attrMap.set('id', attrVal);
      }
      continue;
    }

    if (tag === 'a') {
      if (attrName === 'href' && isSafeHref(attrVal)) {
        attrMap.set('href', attrVal);
      } else if (attrName === 'target' && attrVal === '_blank') {
        attrMap.set('target', '_blank');
      } else if (attrName === 'rel') {
        const safeRel = attrVal
          .split(/\s+/)
          .filter((t) => /^(?:noopener|noreferrer|nofollow|ugc|sponsored)$/i.test(t))
          .join(' ');
        if (safeRel) attrMap.set('rel', safeRel);
      } else if (attrName === 'title' && attrVal) {
        attrMap.set('title', attrVal);
      }
      continue;
    }

    if (tag === 'img') {
      if (attrName === 'src' && isSafeImgSrc(attrVal)) {
        attrMap.set('src', attrVal);
      } else if (attrName === 'alt') {
        attrMap.set('alt', attrVal);
      } else if (attrName === 'title' && attrVal) {
        attrMap.set('title', attrVal);
      } else if ((attrName === 'width' || attrName === 'height') && /^\d{1,5}$/.test(attrVal)) {
        attrMap.set(attrName, attrVal);
      } else if (attrName === 'loading' && (attrVal === 'lazy' || attrVal === 'eager')) {
        attrMap.set('loading', attrVal);
      } else if (attrName === 'decoding' && (attrVal === 'async' || attrVal === 'sync' || attrVal === 'auto')) {
        attrMap.set('decoding', attrVal);
      }
      continue;
    }

    if (tag === 'th' || tag === 'td') {
      if ((attrName === 'colspan' || attrName === 'rowspan') && /^\d{1,2}$/.test(attrVal)) {
        attrMap.set(attrName, attrVal);
      } else if (attrName === 'scope' && /^(?:col|row|colgroup|rowgroup)$/i.test(attrVal)) {
        attrMap.set('scope', attrVal.toLowerCase());
      }
      continue;
    }

    if (tag === 'col' && attrName === 'span' && /^\d{1,2}$/.test(attrVal)) {
      attrMap.set('span', attrVal);
      continue;
    }

    if (tag === 'ol' && attrName === 'start' && /^\d{1,4}$/.test(attrVal)) {
      attrMap.set('start', attrVal);
    }
  }

  if (tag === 'a' && attrMap.get('target') === '_blank') {
    const existingRel = new Set((attrMap.get('rel') || '').split(/\s+/).filter(Boolean));
    existingRel.add('noopener');
    existingRel.add('noreferrer');
    attrMap.set('rel', Array.from(existingRel).join(' '));
  }

  if (tag === 'img' && !attrMap.has('src')) {
    return '__DROP_TAG__';
  }

  const serialized: string[] = [];
  for (const [k, v] of attrMap.entries()) {
    serialized.push(`${k}="${escapeAttr(v)}"`);
  }
  return serialized.length > 0 ? ` ${serialized.join(' ')}` : '';
}

/**
 * Strict allowlist HTML sanitizer.
 * Blocks dangerous containers (script, svg, math, style, iframe, etc.), strips inline styles
 * and event handlers, and validates href/src protocols after entity decoding.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';

  let cleaned = html.replace(/<!--[\s\S]*?-->/g, '');

  // Iteratively strip dangerous container tags and their inner payload to defeat nested smuggling.
  let previous = '';
  const containerPattern = new RegExp(
    `<(${DANGEROUS_CONTAINER_TAGS.join('|')})\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>`,
    'gi'
  );
  const strayDangerousPattern = new RegExp(
    `<\\/?(?:${DANGEROUS_CONTAINER_TAGS.join('|')}|base|meta|link|input|button|select|option)\\b[^>]*>`,
    'gi'
  );

  let guard = 0;
  while (cleaned !== previous && guard < 5) {
    previous = cleaned;
    cleaned = cleaned.replace(containerPattern, '').replace(strayDangerousPattern, '');
    guard++;
  }

  return cleaned.replace(/<(\/?)\s*([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g, (_full, closingSlash: string, rawTag: string, rawAttrs: string) => {
    let tag = rawTag.toLowerCase();
    // Normalize any accidental <h1> inside article body to <h2> to preserve single page H1.
    if (tag === 'h1') tag = 'h2';

    if (!ALLOWED_TAGS.has(tag)) {
      return '';
    }

    if (closingSlash) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }

    const sanitizedAttrs = sanitizeAttributes(tag, rawAttrs.replace(/\/\s*$/, ''));
    if (sanitizedAttrs === '__DROP_TAG__') {
      return '';
    }

    return `<${tag}${sanitizedAttrs}>`;
  });
}

/**
 * Strips HTML tags and normalizes whitespace into plain readable text.
 */
export function stripHtmlToPlainText(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function countWords(raw: string): number {
  const plain = stripHtmlToPlainText(raw);
  return plain ? plain.split(' ').filter(Boolean).length : 0;
}

export function calculateReadingTimeMinutes(raw: string, wordsPerMinute = 200): number {
  const words = countWords(raw);
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export function hasEnglishTranslation(article?: {
  title_en?: string | null;
  content_en?: string | null;
} | null): boolean {
  if (!article) return false;
  return Boolean(article.title_en?.trim() && countWords(article.content_en || '') >= 5);
}

/**
 * Formats inline markdown and typographic emphasis (bold, italic, trik/tips highlight).
 */
export function formatInlineTypography(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')
    .replace(/(?<!_)_([^_]+)_(?!_)/g, '<em>$1</em>')
    .replace(/\b(Trik (?:pertama|kedua|ketiga|keempat|kelima|keenam|ketujuh|terakhir)[^:]*:)/gi, '<strong>$1</strong>');
}

/**
 * Automatically converts raw plain-text / unformatted drafts into semantic HTML.
 */
export function formatPlainTextToHtml(raw: string): string {
  if (!raw) return '';

  const rawBlocks = raw.split(/\r?\n\s*\r?\n/);
  const formattedBlocks: string[] = [];

  for (let block of rawBlocks) {
    block = block.trim();
    if (!block) continue;

    const mdHeading = block.match(/^(#{1,6})\s+(.+)$/);
    if (mdHeading) {
      const level = Math.min(mdHeading[1].length + 1, 4);
      formattedBlocks.push(`<h${level}>${formatInlineTypography(mdHeading[2])}</h${level}>`);
      continue;
    }

    const numHeading = block.match(/^(\d+)[\.\)]\s+([A-Z\xC0-\u024F][^\n.!?]{2,80})$/);
    if (numHeading) {
      formattedBlocks.push(`<h2>${formatInlineTypography(block)}</h2>`);
      continue;
    }

    if (/^Referensi:\s*/i.test(block)) {
      formattedBlocks.push(
        `<blockquote class="article-reference"><p><strong>Referensi:</strong> ${formatInlineTypography(block.replace(/^Referensi:\s*/i, ''))}</p></blockquote>`
      );
      continue;
    }

    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    const firstLineHeading = lines[0].match(/^(\d+)[\.\)]\s+([A-Z\xC0-\u024F][^\n.!?]{2,80})$/);
    if (firstLineHeading && lines.length > 1) {
      formattedBlocks.push(`<h2>${formatInlineTypography(lines[0])}</h2>`);
      lines.shift();
    }

    const isExplicitList = lines.every((l) => /^[-*•\d+\.]\s+/.test(l));
    const isItemList =
      lines.length > 1 &&
      lines.some((l) =>
        /^(Jika\s|Rak\s|Ruang\s|Penyimpanan\s|Pilihlah\s|Gunakan\s|Tambahkan\s|Pertimbangkan\s|Ketinggian\s)/i.test(l)
      );

    if (isExplicitList || isItemList) {
      const listItems: string[] = [];
      const normalParas: string[] = [];

      for (const line of lines) {
        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        const numberedMatch = line.match(/^(\d+)[\.\)]\s+(.+)$/);
        const itemLineMatch = line.match(
          /^((?:Jika[^:]+|Pertimbangkan[^:]+|Rak[^:]*|Ruang[^:]*|Penyimpanan[^:]*|Pilihlah[^:]*|Gunakan[^:]*|Tambahkan[^:]*|Ketinggian[^:]*):?)\s*(.*)$/i
        );

        if (bulletMatch) {
          listItems.push(`  <li>${formatInlineTypography(bulletMatch[1])}</li>`);
        } else if (numberedMatch && !isExplicitList && !itemLineMatch) {
          listItems.push(`  <li>${formatInlineTypography(numberedMatch[2])}</li>`);
        } else if (isItemList && (bulletMatch || itemLineMatch)) {
          if (itemLineMatch && itemLineMatch[2]) {
            const prefix = itemLineMatch[1].endsWith(':') ? itemLineMatch[1] : `${itemLineMatch[1]}:`;
            listItems.push(`  <li><strong>${prefix}</strong> ${formatInlineTypography(itemLineMatch[2])}</li>`);
          } else {
            listItems.push(`  <li>${formatInlineTypography(line)}</li>`);
          }
        } else {
          if (listItems.length > 0) {
            formattedBlocks.push(`<ul>\n${listItems.join('\n')}\n</ul>`);
            listItems.length = 0;
          }
          normalParas.push(`<p>${formatInlineTypography(line)}</p>`);
        }
      }

      if (listItems.length > 0) {
        formattedBlocks.push(`<ul>\n${listItems.join('\n')}\n</ul>`);
      }
      if (normalParas.length > 0) {
        formattedBlocks.push(normalParas.join('\n\n'));
      }
      continue;
    }

    const pText = lines.join(' ');
    formattedBlocks.push(`<p>${formatInlineTypography(pText)}</p>`);
  }

  return formattedBlocks.join('\n\n');
}

export function formatArticleContent(raw: string): string {
  if (!raw) return '';
  const hasHtmlBlocks = /<\/?(?:p|div|h[1-6]|ul|ol|li|blockquote|table|section|article|figure)\b/i.test(raw);
  if (hasHtmlBlocks) {
    return raw;
  }
  return formatPlainTextToHtml(raw);
}

export function formatAndSanitizeArticleContent(raw: string): string {
  const formatted = formatArticleContent(raw);
  return sanitizeHtml(formatted);
}

export interface ArticleHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface PreparedArticleContent {
  html: string;
  headings: ArticleHeading[];
  wordCount: number;
  h2Count: number;
  hasTable: boolean;
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
}

/**
 * Sanitizes article HTML with allowlist rules, assigns unique anchor IDs to h2/h3 headings
 * for TOC navigation, wraps tables for horizontal mobile scrolling, adds lazy loading to inline
 * images, and computes real prose word count.
 */
export function prepareEditorialArticleHtml(raw: string, lang: 'id' | 'en' = 'id'): PreparedArticleContent {
  const sanitized = formatAndSanitizeArticleContent(raw);
  const headings: ArticleHeading[] = [];
  const usedIds = new Set<string>();

  const withHeadingIds = sanitized.replace(
    /<h([23])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelStr: string, attrs = '', innerHtml: string) => {
      const level = Number(levelStr) as 2 | 3;
      const plainText = stripHtmlToPlainText(innerHtml);
      if (!plainText) return fullMatch;

      const existingIdMatch = attrs.match(/\sid\s*=\s*["']([^"']+)["']/i);
      let id = existingIdMatch ? existingIdMatch[1].trim() : slugifyHeading(plainText) || `bagian-${headings.length + 1}`;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${id.replace(/-\d+$/, '')}-${suffix++}`;
      }
      usedIds.add(id);

      headings.push({ id, text: plainText, level });

      if (existingIdMatch) return fullMatch;
      return `<h${level}${attrs} id="${id}">${innerHtml}</h${level}>`;
    }
  );

  // Wrap tables so wide GEO comparison matrices scroll smoothly on phones without page overflow.
  const withScrollTables = withHeadingIds.replace(
    /<table(\s[^>]*)?>([\s\S]*?)<\/table>/gi,
    '<div class="bd-table-scroll"><table$1>$2</table></div>'
  );

  // Ensure inline body images default to lazy loading and async decoding.
  const withOptimizedImages = withScrollTables.replace(/<img\b([^>]*)>/gi, (_full, attrs: string) => {
    let nextAttrs = attrs;
    if (!/\bloading\s*=/i.test(nextAttrs)) nextAttrs += ' loading="lazy"';
    if (!/\bdecoding\s*=/i.test(nextAttrs)) nextAttrs += ' decoding="async"';
    return `<img${nextAttrs}>`;
  });

  // Localize internal /contact links when rendering English article view.
  const html =
    lang === 'en'
      ? withOptimizedImages.replace(/href="\/contact\/?"/gi, 'href="/en/contact/"')
      : withOptimizedImages.replace(/href="\/contact"/gi, 'href="/contact/"');

  const wordCount = countWords(html);
  const h2Count = headings.filter((h) => h.level === 2).length;
  const hasTable = /<table\b/i.test(html);

  return { html, headings, wordCount, h2Count, hasTable };
}
