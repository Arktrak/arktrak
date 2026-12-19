// Test only: windows are created hidden and rendered offscreen, so nothing appears or takes focus.
// Everything else that would reach the user's screen or recycle bin is replaced and written to stderr instead.
const Module=require('module'),fs=require('fs'),path=require('path'),load=Module._load;let cached;
const tell=(k,x)=>console.error('TEST '+k+' '+JSON.stringify(x===undefined?null:x));
// Without this, an error in the main process would open a dialog on the user's screen.
process.on('uncaughtException',e=>tell('MAIN-ERROR',String(e&&e.stack||e)));
const box=path.join(process.env.ARKTRAK_HOME,'..');
const shell={openExternal:async u=>tell('OPEN',u),openPath:async p=>(tell('FOLDER',p),''),trashItem:async p=>{tell('TRASH',p);fs.mkdirSync(path.join(box,'trash'),{recursive:true});fs.renameSync(p,path.join(box,'trash',path.basename(p)))}};
// The file picker "chooses" the path written in pick.txt.
const dialog={showOpenDialog:async()=>{const f=path.join(box,'pick.txt');return fs.existsSync(f)?{canceled:false,filePaths:[fs.readFileSync(f,'utf8')]}:{canceled:true,filePaths:[]}}};
const over=(o,x)=>new Proxy(o,{get:(t,k)=>{if(k in x)return x[k];const v=t[k];return typeof v==='function'?v.bind(t):v}});
Module._load=function(id,...r){const e=load.call(this,id,...r);if(id!=='electron'||!e||!e.BrowserWindow)return e;
 if(!cached){class Hidden extends e.BrowserWindow{constructor(o={}){super({...o,show:false,focusable:false,skipTaskbar:true,webPreferences:{...o.webPreferences,offscreen:true,backgroundThrottling:false}});tell('WINDOW');this.webContents.on('console-message',e=>{if(e.message==='TEST-RESCUE')this.webContents.emit('before-input-event',{preventDefault(){}},{type:'keyDown',control:true,shift:true,code:'Digit0'});if(e.message==='TEST-CLOSE')this.close()});setTimeout(()=>{if(!this.isDestroyed())console.error('HIDDEN visible='+this.isVisible()+' focused='+this.isFocused())},1500)}show(){tell('SHOW')}focus(){}restore(){}}
  const sh=over(e.shell,shell),dl=over(e.dialog,dialog);
  cached=new Proxy(e,{get:(t,k)=>k==='BrowserWindow'?Hidden:k==='shell'?sh:k==='dialog'?dl:t[k]})}
 return cached};
