#!/usr/bin/env node
/**
 * PWA Post-Build Script
 * Runs after `expo export` to add Apple PWA meta tags and copy assets
 */

const fs = require('fs');
const path = require('path');

const DIST_DIR = path.join(__dirname, '..', 'dist');
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Copy public assets to dist
function copyPublicAssets() {
  const copyRecursive = (src, dest) => {
    if (!fs.existsSync(src)) return;

    if (fs.statSync(src).isDirectory()) {
      if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
      fs.readdirSync(src).forEach(file => {
        copyRecursive(path.join(src, file), path.join(dest, file));
      });
    } else {
      fs.copyFileSync(src, dest);
    }
  };

  copyRecursive(PUBLIC_DIR, DIST_DIR);
  console.log('✓ Copied public assets to dist');
}

// Update index.html with PWA meta tags
function updateIndexHtml() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error('✗ index.html not found in dist');
    return;
  }

  let html = fs.readFileSync(indexPath, 'utf8');

  // Check if already has Apple meta tags
  if (html.includes('apple-mobile-web-app-capable')) {
    console.log('✓ PWA meta tags already present');
    return;
  }

  // Find the closing </head> tag and insert PWA meta tags before it
  const pwaMetaTags = `
  <!-- PWA Manifest -->
  <link rel="manifest" href="/manifest.json" />

  <!-- Apple PWA Meta Tags -->
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="CompScope" />
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />
  <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192x192.png" />
  <link rel="apple-touch-icon" sizes="512x512" href="/icons/icon-512x512.png" />

  <!-- Microsoft Tiles -->
  <meta name="msapplication-TileColor" content="#000000" />
  <meta name="msapplication-TileImage" content="/icons/icon-192x192.png" />
`;

  html = html.replace('</head>', pwaMetaTags + '</head>');

  // Update viewport for PWA
  html = html.replace(
    /content="width=device-width[^"]*"/,
    'content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"'
  );

  // Add responsive CSS for safe area handling if not present
  if (!html.includes('-webkit-fill-available')) {
    const responsiveCSS = `
  <style id="pwa-responsive">
    html {
      height: 100%;
      height: -webkit-fill-available;
    }
    body {
      min-height: 100vh;
      min-height: -webkit-fill-available;
    }
    #root {
      min-height: 100vh;
      min-height: -webkit-fill-available;
    }
  </style>`;
    html = html.replace('</head>', responsiveCSS + '\n</head>');
  }

  // Fix theme-color to black
  html = html.replace(/content="#32CD32"/g, 'content="#000000"');

  fs.writeFileSync(indexPath, html);
  console.log('✓ Updated index.html with PWA meta tags');
}

// Main
console.log('Running PWA post-build script...');
copyPublicAssets();
updateIndexHtml();
console.log('PWA setup complete!');
