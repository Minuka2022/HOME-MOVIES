const {contextBridge}=require('electron')
if(process.isMainFrame)contextBridge.exposeInMainWorld('moviesDesktop',true)
