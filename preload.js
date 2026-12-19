'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (name) => (...args) => ipcRenderer.invoke(name, ...args);
const on = (name) => (fn) => ipcRenderer.on(name, (e, data) => fn(data));

contextBridge.exposeInMainWorld('arktrak', {
  load: call('board:load'),
  save: call('board:save'),
  saveNow: (data) => ipcRenderer.sendSync('board:saveNow', data),
  onChange: on('board:changed'),
  icon: call('icon:get'),
  info: call('app:info'),
  toured: call('app:toured'),
  lang: call('app:lang'),
  shortcut: call('app:shortcut'),
  folder: call('app:folder'),
  reload: call('app:reload'),
  preview: call('app:preview'),
  onApp: on('app:changed'),
  boards: {
    list: call('boards:list'), open: call('boards:open'), create: call('boards:create'), add: call('boards:add'),
    meta: call('boards:meta'), remove: call('boards:remove')
  },
  themes: { list: call('themes:list'), trust: call('themes:trust'), source: call('themes:source'), add: call('themes:add'), remove: call('themes:remove'), onChange: on('themes:changed') },
  ask: { current: call('ask:current'), answer: call('ask:answer') }
});
