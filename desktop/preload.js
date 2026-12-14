/**
 * EasyTutor desktop preload bridge.
 *
 * Runs in the isolated preload context (`sandbox: true`,
 * `contextIsolation: true`). Exposes a minimal read-only surface via
 * `contextBridge` — no Node.js, no Electron internals, no secrets.
 */

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('easytutorDesktop', {
  /** True when running inside the packaged/installed desktop app. */
  isDesktop: true,
  /** Renderer platform tag the web app can branch on if it must. */
  platform: process.platform,
});
