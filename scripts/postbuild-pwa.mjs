import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run expo export --platform web first.');
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

// Optional base path rewrite for GitHub Pages project sites (e.g., /salary-planner-app)
const basePath = (process.env.WEB_BASE_PATH || '').replace(/\/+$/, '');

if (basePath) {
  // Rewrite root-relative Expo asset URLs in HTML to include basePath
  html = html.replace(/(href|src)="\/(?!\/)/g, `$1="${basePath}/`);

  // Rewrite root-relative /assets/... URLs inside exported JS bundles so icon fonts load under basePath
  const jsDir = path.join(distDir, '_expo', 'static', 'js', 'web');
  if (fs.existsSync(jsDir)) {
    for (const file of fs.readdirSync(jsDir)) {
      if (file.endsWith('.js')) {
        const fp = path.join(jsDir, file);
        let code = fs.readFileSync(fp, 'utf8');
        code = code.replace(/"\/assets\//g, `"${basePath}/assets/`);
        code = code.replace(/'\/assets\//g, `'${basePath}/assets/`);
        fs.writeFileSync(fp, code, 'utf8');
      }
    }
  }
}

const pwaHead = `
    <meta name="description" content="حاسبة تلقائية لتقسيم الراتب الشهري وتخطيط الادخار وصندوق الطوارئ" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="مخطط الراتب" />
    <link rel="apple-touch-icon" sizes="180x180" href="${basePath}/apple-touch-icon.png" />
    <link rel="manifest" href="${basePath}/manifest.json" />
    <style id="pwa-polish">
      html, body {
        margin: 0;
        padding: 0;
        background-color: #0D3B38;
        -webkit-tap-highlight-color: transparent;
      }
      @media (min-width: 600px) {
        body {
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(160deg, #0D3B38 0%, #092422 100%);
        }
        #root {
          max-width: 460px;
          width: 100%;
          height: 100vh;
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
          overflow: hidden;
        }
      }
    </style>`;

const swScript = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${basePath}/sw.js').catch(function () {});
        });
      }
    </script>`;

html = html.replace('<html lang="en">', '<html lang="ar">');
html = html.replace(
  'name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no"',
  'name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, shrink-to-fit=no"'
);
html = html.replace('</head>', `${pwaHead}\n  </head>`);
html = html.replace('</body>', `${swScript}\n  </body>`);

fs.writeFileSync(indexPath, html, 'utf8');

// Copy manifest/sw icons check
if (basePath) {
  const swPath = path.join(distDir, 'sw.js');
  if (fs.existsSync(swPath)) {
    let sw = fs.readFileSync(swPath, 'utf8');
    sw = sw.replace(
      "['./', './index.html', './manifest.json', './icon-192.png', './apple-touch-icon.png']",
      `['${basePath}/', '${basePath}/index.html', '${basePath}/manifest.json', '${basePath}/icon-192.png', '${basePath}/apple-touch-icon.png']`
    );
    fs.writeFileSync(swPath, sw, 'utf8');
  }
}

// Create .nojekyll for GitHub Pages so _expo/ folder is served properly!
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

console.log(`PWA post-build complete (basePath="${basePath || '/'}")`);
