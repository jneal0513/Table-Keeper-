const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { startServer } = require('./server');

let win = null;
app.whenReady().then(async () => {
  // Portable builds keep game data next to the EXE so it travels with it.
  const dir = process.env.PORTABLE_EXECUTABLE_DIR || app.getPath('userData');
  const srv = await startServer({
    htmlPath: path.join(__dirname, 'app.html'),
    dataFile: path.join(dir, 'tablekeeper-data.json'),
    dataDir: dir,
    port: Number(process.env.TK_PORT) || 3737,
  });
  srvRef = srv;
  win = new BrowserWindow({
    width: 1280, height: 860, title: 'Table Keeper', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }, // keeps music and timers steady when the window is behind other apps
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  // The secret key in this address is what makes this window the host. Players never receive it.
  win.loadURL('http://127.0.0.1:' + srv.port + '/?hostkey=' + srv.hostKey);
});
let srvRef = null;
app.on('before-quit', () => { try { srvRef && srvRef.tunnel.stop(); } catch (e) {} });
app.on('window-all-closed', () => app.quit());
