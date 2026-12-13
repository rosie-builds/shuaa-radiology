const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shuaa', {
  call(name, ...args) {
    return ipcRenderer.invoke('api', { name, args });
  },
});
