const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('buddy', {
  quit: () => ipcRenderer.send('quit-app'),
  hide: () => ipcRenderer.send('hide-app'),
  dragBy: (dx, dy) => ipcRenderer.send('drag-by', dx, dy),
  setCompact: (on) => ipcRenderer.send('set-compact', on)
});
