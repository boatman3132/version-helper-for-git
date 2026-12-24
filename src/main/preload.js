'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');
contextBridge.exposeInMainWorld('api', {
  call: (method, args) => ipcRenderer.invoke('call', method, args),
  cancel: () => ipcRenderer.invoke('cancel'),
  search: (args) => ipcRenderer.invoke('search', args),
  update: (action, args) => ipcRenderer.invoke('update', action, args),
  pathOf: (file) => webUtils.getPathForFile(file),
  on: (name, fn) => { if (['progress', 'open-folder', 'focus', 'menu-open', 'menu-settings', 'menu-find', 'search', 'update'].includes(name)) ipcRenderer.on(name, (_e, v) => fn(v)); },
  platform: process.platform,
});
