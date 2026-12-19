// Guardians of Arcana — desktop shell.
// The game is plain web files. This main process serves them over a private
// app:// scheme and opens them in a native window with hardware acceleration.
const { app, BrowserWindow, protocol, Menu, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const APP_ROOT = path.join(__dirname, "app");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

app.setName("Guardians of Arcana");
if (process.platform === "win32") app.setAppUserModelId("com.guardiansofarcana.app");

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
  },
]);

function serve(req) {
  let rel;
  try {
    rel = decodeURIComponent(new URL(req.url).pathname);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!rel || rel === "/") rel = "/index.html";
  const safe = rel.replace(/\.\.+/g, "").replace(/\\/g, "/");
  let file = path.join(APP_ROOT, safe);
  if (!file.startsWith(APP_ROOT)) return new Response("Not found", { status: 404 });
  let ok = false;
  try {
    ok = fs.statSync(file).isFile();
  } catch {
    ok = false;
  }
  if (!ok) {
    if (path.extname(safe)) return new Response("Not found", { status: 404 });
    file = path.join(APP_ROOT, "index.html");
  }
  let data;
  try {
    data = fs.readFileSync(file);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const ext = path.extname(file).toLowerCase();
  return new Response(data, { headers: { "content-type": TYPES[ext] || "application/octet-stream" } });
}

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    title: "Guardians of Arcana",
    backgroundColor: "#05090b",
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  win.once("ready-to-show", () => win.show());
  win.loadURL("app://game/index.html?desktop=1");
  win.on("closed", () => {
    win = null;
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  // F11 toggles fullscreen. The game keeps its own keys (Esc pauses).
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle("app", serve);
    createWindow();
  });

  app.on("window-all-closed", () => app.quit());
}
