import { PurgeCSS } from 'purgecss';
import fs from 'node:fs';
import path from 'node:path';
import { transformSync } from 'esbuild';
import { gzipSync } from 'node:zlib';

export async function optimizeCSS() {
  console.log('🧹 [CSS Purge] Starting unused CSS elimination...');

  const content = [
    'src/**/*.astro',
    'src/**/*.tsx',
    'src/**/*.ts',
    'src/**/*.jsx',
    'src/**/*.js',
    'src/**/*.html',
    'public/**/*.js',
    'public/**/*.html',
  ];

  const safelist = {
    standard: [
      'active', 'show', 'showing', 'hide', 'hidden', 'fade', 'collapse', 'collapsing', 'collapsed',
      'is-active', 'is-open', 'is-closed', 'is-scrolled', 'is-initialized',
      'is-visible', 'is-in-view', 'is-dragging', 'is-hovering', 'is-text', 'is-on-dark',
      'preloader-hidden', 'announce-open', 'apple-reveal', 'modal-open',
    ],
    deep: [
      /^swiper/, /^leaflet/, /^modal/, /^dropdown/, /^offcanvas/, /^tooltip/
    ],
    greedy: [/level-/, /faq-/, /filter-/, /card-/, /bina-/]
  };

  // 1. Optimize Bootstrap CSS
  const bootstrapOrigPath = path.resolve('public/assets/css/bootstrap.orig.css');
  const bootstrapDestPath = path.resolve('public/assets/css/bootstrap.min.css');
  if (fs.existsSync(bootstrapOrigPath)) {
    const rawBootstrap = fs.readFileSync(bootstrapOrigPath, 'utf-8');
    const origSize = rawBootstrap.length;
    const origGzip = gzipSync(rawBootstrap).length;

    const purgeResult = await new PurgeCSS().purge({
      content,
      css: [{ raw: rawBootstrap }],
      variables: true,
      keyframes: true,
      fontFace: true,
      safelist,
    });

    const minified = transformSync(purgeResult[0].css, { loader: 'css', minify: true });
    fs.writeFileSync(bootstrapDestPath, minified.code);

    const newSize = minified.code.length;
    const newGzip = gzipSync(minified.code).length;

    console.log(`✅ [CSS Purge] bootstrap.min.css: ${Math.round(origSize / 1024)} KB -> ${Math.round(newSize / 1024)} KB (Gzip: ${Math.round(origGzip / 1024 * 10) / 10} KB -> ${Math.round(newGzip / 1024 * 10) / 10} KB, saved ${Math.round((origGzip - newGzip) / 1024 * 10) / 10} KB transfer)`);

    // Sync dist if exists
    const distBootstrap = path.resolve('dist/assets/css/bootstrap.min.css');
    if (fs.existsSync(path.dirname(distBootstrap))) {
      fs.writeFileSync(distBootstrap, minified.code);
    }
  }

  // 2. Optimize Style CSS
  const styleSourcePath = path.resolve('public/assets/css/style.css');
  const styleDestPath = path.resolve('public/assets/css/style.min.css');
  if (fs.existsSync(styleSourcePath)) {
    const rawStyle = fs.readFileSync(styleSourcePath, 'utf-8');
    const origStyleMin = fs.existsSync(styleDestPath) ? fs.readFileSync(styleDestPath, 'utf-8') : rawStyle;
    const origSize = origStyleMin.length;
    const origGzip = gzipSync(origStyleMin).length;

    const purgeResult = await new PurgeCSS().purge({
      content,
      css: [{ raw: rawStyle }],
      variables: true,
      keyframes: true,
      fontFace: true,
      safelist,
    });

    const minified = transformSync(purgeResult[0].css, { loader: 'css', minify: true });
    fs.writeFileSync(styleDestPath, minified.code);

    const newSize = minified.code.length;
    const newGzip = gzipSync(minified.code).length;

    console.log(`✅ [CSS Purge] style.min.css: ${Math.round(origSize / 1024)} KB -> ${Math.round(newSize / 1024)} KB (Gzip: ${Math.round(origGzip / 1024 * 10) / 10} KB -> ${Math.round(newGzip / 1024 * 10) / 10} KB, saved ${Math.round((origGzip - newGzip) / 1024 * 10) / 10} KB transfer)`);

    // Sync dist if exists
    const distStyle = path.resolve('dist/assets/css/style.min.css');
    if (fs.existsSync(path.dirname(distStyle))) {
      fs.writeFileSync(distStyle, minified.code);
    }
  }

  console.log('⚡ [CSS Purge] Optimization complete!');
}

// Run directly if called as a script
if (process.argv[1] && process.argv[1].endsWith('optimize-css.mjs')) {
  optimizeCSS().catch((err) => {
    console.error('❌ [CSS Purge] Failed:', err);
    process.exit(1);
  });
}
