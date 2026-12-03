const { app, BrowserWindow } = require('electron');
const path = require('node:path');

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    title: 'Itacan · Design laboratory', width: 1280, height: 900,
    autoHideMenuBar: true, webPreferences: {sandbox: true, contextIsolation: true, nodeIntegration: false}
  });
  window.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  window.webContents.on('will-navigate', event => event.preventDefault());
  await window.loadFile(path.join(__dirname, 'index.html'));
}).catch(error => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());
