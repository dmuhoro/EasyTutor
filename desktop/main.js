/**
 * EasyTutor desktop shell — Electron main process.
 *
 * This file is a window manager only: it loads the existing web export
 * (`dist/`, produced by `npm run build`) and never touches learner data,
 * Supabase, or the governed database layer (Constitution Article III /
 * ADR-006). No raw Node.js is exposed to the renderer: `nodeIntegration`
 * is off, `sandbox` is on, and `desktop/preload.js` exposes only a minimal
 * read-only bridge.
 *
 * OAuth / auth-redirect handling is deliberately NOT implemented here — see
 * W3 in `sprints/sprint_125_desktop_shell.md`. Unknown redirect origins
 * fail closed via the navigation guards below.
 */

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, net, protocol, shell } = require('electron');

const DEV_SERVER_URL = process.env.ELECTRON_START_URL || 'http://localhost:8081';

// The web export is an SPA with absolute asset URLs (`/_expo/...`,
// `/favicon.ico`). Loading it from `file://` would resolve those to the
// filesystem root and render a blank window, so the packaged app serves
// `dist/` through a privileged internal scheme instead. `standard: true`
// gives it a real origin (stable localStorage/IndexedDB across restarts)
// and `secure: true` keeps it a secure context (service worker allowed).
const APP_SCHEME = 'app';
const APP_HOST = 'easytutor';
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

function distRoot() {
  return path.resolve(__dirname, '..', 'dist');
}

/**
 * Resolve a URL pathname to a file inside `dist/`, or null when the path is
 * malformed or escapes the bundle root.
 *
 * Fail closed: `decodeURIComponent` throws on malformed percent-encoding
 * (e.g. `/%E0%A4%A`), which would otherwise reject inside `protocol.handle`
 * and surface as an unhandled 500-style failure. Any decode error is treated
 * as a denied request, exactly like traversal.
 */
function resolveDistFile(pathname) {
  const root = distRoot();
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const relative = decoded.replace(/^\/+/, '');
  const candidate = path.resolve(root, relative);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return null;
  }
  return candidate;
}

function registerAppProtocol() {
  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
    if (url.host !== APP_HOST) {
      return new Response('Not found', { status: 404 });
    }

    const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = resolveDistFile(pathname);
    if (!filePath) {
      return new Response('Forbidden', { status: 403 });
    }

    try {
      return await net.fetch(pathToFileURL(filePath).toString());
    } catch {
      // Client-side routed deep links are served by the SPA entry point.
      if (!path.extname(pathname)) {
        return net.fetch(pathToFileURL(path.join(distRoot(), 'index.html')).toString());
      }
      return new Response('Not found', { status: 404 });
    }
  });
}

/** Origins the window is allowed to navigate to. Everything else is denied. */
function allowedOrigins() {
  if (app.isPackaged) {
    // Packaged app serves its own bundle through the internal scheme.
    return [APP_ORIGIN];
  }
  try {
    return [new URL(DEV_SERVER_URL).origin];
  } catch {
    // Fail closed: an unparseable dev URL allows no navigation at all.
    return [];
  }
}

function isInternalAppUrl(parsed) {
  return parsed.protocol === `${APP_SCHEME}:` && parsed.host === APP_HOST;
}

function isNavigationAllowed(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    if (app.isPackaged) {
      return isInternalAppUrl(parsed);
    }
    return allowedOrigins().includes(parsed.origin) && ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function resolveStartUrl() {
  if (!app.isPackaged) {
    return DEV_SERVER_URL;
  }
  return `${APP_ORIGIN}/`;
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0d0f12',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Fail closed on popups: never open a second app window. External https
  // links (help docs, OAuth providers until W3 lands) open in the system
  // browser; everything else is denied.
  window.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {
      // Unparseable URL: deny below.
    }
    return { action: 'deny' };
  });

  // Fail closed on navigation: only the app origin (dev server origin in
  // development, `app://easytutor` when packaged) may navigate in-window.
  // Unknown origins are denied; https origins are offered to the system
  // browser instead. `will-redirect` is guarded identically so a server-side
  // or meta-refresh redirect cannot escape the guard that `will-navigate`
  // would have applied to the first request.
  const guardNavigation = (event, url) => {
    if (isNavigationAllowed(url)) return;
    event.preventDefault();
    try {
      if (new URL(url).protocol === 'https:') {
        void shell.openExternal(url);
      }
    } catch {
      // Denied and not openable externally; nothing further to do.
    }
  };

  window.webContents.on('will-navigate', guardNavigation);
  window.webContents.on('will-redirect', guardNavigation);

  void window.loadURL(resolveStartUrl());
  return window;
}

void app.whenReady().then(() => {
  registerAppProtocol();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
