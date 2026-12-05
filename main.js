const { app, BrowserWindow, ipcMain, globalShortcut, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const SIZES = {
  full: { w: 260, h: 346 },
  compact: { w: 220, h: 240 }
};

let win = null;
let saveTimer = null;

const posFile = () => path.join(app.getPath('userData'), 'buddy-position.json');

function readPos() {
  try {
    const p = JSON.parse(fs.readFileSync(posFile(), 'utf8'));
    const onScreen = screen.getAllDisplays().some((d) => {
      const b = d.workArea;
      return p.x >= b.x - 100 && p.x < b.x + b.width - 40 &&
             p.y >= b.y && p.y < b.y + b.height - 40;
    });
    return onScreen ? p : null;
  } catch {
    return null;
  }
}

function writePos() {
  if (!win) return;
  const [x, y] = win.getPosition();
  try {
    fs.writeFileSync(posFile(), JSON.stringify({ x, y }));
  } catch {
    // position just won't be remembered
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writePos, 400);
}

function createWindow() {
  const pos = readPos();
  win = new BrowserWindow({
    width: SIZES.full.w,
    height: SIZES.full.h,
    ...(pos ? { x: pos.x, y: pos.y } : {}),
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('closed', () => {
    win = null;
  });
}

const gotLock = app.requestSingleInstanceLock();

if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      win.show();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    globalShortcut.register('CommandOrControl+Shift+B', () => {
      if (!win) return;
      if (win.isVisible()) win.hide();
      else win.show();
    });
  });
}

app.on('window-all-closed', () => app.quit());

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  writePos();
});

ipcMain.on('quit-app', () => app.quit());

ipcMain.on('hide-app', () => {
  if (win) win.hide();
});

ipcMain.on('drag-by', (_event, dx, dy) => {
  if (!win) return;
  const [x, y] = win.getPosition();
  win.setPosition(Math.round(x + dx), Math.round(y + dy));
  scheduleSave();
});

// Switch between the full panel and the buddy-only mode, keeping the window centered
ipcMain.on('set-compact', (_event, on) => {
  if (!win) return;
  const b = win.getBounds();
  const s = on ? SIZES.compact : SIZES.full;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  win.setResizable(true);
  win.setBounds({
    x: Math.round(cx - s.w / 2),
    y: Math.round(cy - s.h / 2),
    width: s.w,
    height: s.h
  });
  win.setResizable(false);
  scheduleSave();
});
