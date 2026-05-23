const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pcSimulator', {
  getHardwareSummary: () => ipcRenderer.invoke('hardware:summary'),
  getLiveUsage: () => ipcRenderer.invoke('hardware:live-usage'),
  listComponents: () => ipcRenderer.invoke('catalog:list-components')
});
