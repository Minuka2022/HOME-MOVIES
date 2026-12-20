const {app,BrowserWindow,session,dialog}=require('electron')
const path=require('node:path')
const url=new URL(process.env.MOVIES_URL||'http://127.0.0.1:8080/')
if(!['http:','https:'].includes(url.protocol))throw Error('Expected HTTP or HTTPS')
app.whenReady().then(()=>{
 const ses=session.defaultSession
 ses.setPermissionRequestHandler((wc,permission,reply)=>reply(permission==='fullscreen'))
 ses.setPermissionCheckHandler((wc,permission)=>permission==='fullscreen')
 ses.on('will-download',event=>event.preventDefault())
 // Only the app and playback hosts may load executable scripts or frames.
 ses.webRequest.onBeforeRequest((req,done)=>{
  const u=new URL(req.url)
  const active=['script','subFrame','object'].includes(req.resourceType)
  const trusted=u.origin===url.origin || u.protocol==='blob:' || (u.protocol==='https:' && /(^|\.)(vidsrc\.mov|vidsrc\.sh|stellarconductornexus\.com|cdn\.jsdelivr\.net|www\.gstatic\.com)$/.test(u.hostname))
  done({cancel:active&&!trusted})
 })
 const win=new BrowserWindow({width:1280,height:820,autoHideMenuBar:true,backgroundColor:'#0a0b0d',
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,disableDialogs:true,preload:path.join(__dirname,'preload.cjs')}})
 const wc=win.webContents
 wc.setWindowOpenHandler(()=>({action:'deny'}))
 wc.on('will-navigate',event=>event.preventDefault())
 wc.on('will-redirect',(event,target,inPlace,main)=>{if(main)event.preventDefault()})
 wc.on('will-attach-webview',event=>event.preventDefault())
 win.loadURL(url.origin).catch(()=>dialog.showErrorBox('Movies','Start the Movies server and check MOVIES_URL.'))
})
app.on('window-all-closed',()=>app.quit())
