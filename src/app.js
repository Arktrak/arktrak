{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const{LANGS,RTL,make,K,fold}=window.ARK_I18N;
// _ translates interface text. Dates follow the language too.
let _=make(),LANG='en',LOC='en';const DF={};
function setLang(l,dict){
 _=make(dict);LANG=l;const nav=navigator.language||'';LOC=(nav.split('-')[0]===l?nav:l==='en'?'en-US':l)+'-u-ca-gregory-nu-latn';
 for(const k in DF)delete DF[k];const h=document.documentElement;h.lang=l;h.dir=RTL.includes(l)?'rtl':'ltr';
 document.querySelectorAll('[data-t]').forEach(e=>{const x=_(e.dataset.t);if(e.hasAttribute('title'))e.title=x;e.setAttribute('aria-label',x)});
}
const dt=(d,o)=>{const k=JSON.stringify(o);return(DF[k]||(DF[k]=new Intl.DateTimeFormat(LOC,o))).format(d)};
const rel=(n,u)=>(DF.rel||(DF.rel=new Intl.RelativeTimeFormat(LOC,{numeric:'auto',style:'short'}))).format(n,u);
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const day0=()=>{const n=new Date();return new Date(n.getFullYear(),n.getMonth(),n.getDate())};let TODAY=day0();
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fd=s=>dt(pd(s),{day:'numeric',month:'short'});
const left=s=>Math.round((pd(s)-TODAY)/864e5);
const soon=s=>s&&left(s)<=2;
const RM=matchMedia('(prefers-reduced-motion: reduce)');

const norm=t=>({...t,d:t.description||'',v:t.vars||{}});
const THEMES=window.ARK_DESIGNS.map(norm);
let CUST=[];
const ALL=()=>THEMES.concat(CUST.filter(c=>c.custom));
const LV={auto:[K('Automatic'),K('Your AI writes, you watch. With Autopilot on, it keeps the board up to date as it works, without asking.')],sug:[K('Semi-automatic'),K('You can edit too. What your AI adds arrives as a suggestion for you to accept.')],off:[K('Manual'),K('Your AI does not write. You edit everything yourself.')]};
const ICP={video:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/>',
audio:'<path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2"/>',
music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
code:'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
repo:'<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-6 3-12 7"/>',
ai:'<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/>',
cube:'<path d="M12 2.5l8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3z"/><path d="M3.5 7.3L12 12l8.5-4.7M12 12v9.5"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
chart:'<path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M20 16V5"/>',
doc:'<path d="M6 2.5h8l4.5 4.5v14.5H6z"/><path d="M14 2.5V7h4.5M9 12h6M9 16h6"/>',
note:'<path d="M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z"/><path d="M5 17a2 2 0 0 1 2-2h12M9 7h6"/>',
image:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-6-6-9 9"/>'};
const APPS={__proto__:null,yt:['YouTube','video'],voice:[K('Voice-over'),'audio'],music:[K('Music'),'music'],img:[K('Image'),'image'],gh:['GitHub','repo'],claude:['Claude','ai'],codex:['Codex','code'],cal:[K('Calendar'),'cal'],doc:[K('Document'),'doc'],obs:['Obsidian','note']};
const appOf=(it,b)=>{if(it&&it.app)return it.app;return b&&b.app||''};
const DOMS={__proto__:null,yt:'youtube.com',gh:'github.com',claude:'claude.ai',codex:'openai.com',obs:'obsidian.md'};
const ICON={},WANT=new Set();let icT;
const appName=a=>APPS[a]?_(APPS[a][0]):a;
function icFor(it,b){
 const a=appOf(it,b);if(!a||a==='none')return '';
 const dom=(it&&it.dom)||(!it||!it.app?(b&&b.dom):'')||DOMS[a]||'';
 if(dom&&ICON[dom])return `<img class="aic" src="${esc(ICON[dom])}" alt="${esc(appName(a))}" title="${esc(appName(a))}">`;
 if(dom&&BR&&BR.icon&&S.icons!==false&&!WANT.has(dom)){WANT.add(dom);BR.icon(dom).then(u=>{if(u){ICON[dom]=u;clearTimeout(icT);icT=setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest('[contenteditable],input,select'))later(render)},80)}}).catch(()=>{})}
 if(APPS[a])return ic(a);
 return `<span class="aic al" title="${esc(a)}" aria-label="${esc(a)}">${esc(String(a).charAt(0).toUpperCase())}</span>`;
}
const ic=a=>{const ap=APPS[a];return ap?`<svg class="aic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${esc(appName(a))}"><title>${esc(appName(a))}</title>${ICP[ap[1]]}</svg>`:''};
const logoSvg=sz=>`<svg width="${sz}" height="${sz}" viewBox="530 515 871 871" aria-hidden="true"><path d="M856.5 624C876 579 918 551 965.5 551C1013 551 1055 579 1074.5 624L1363 1292A40.5 40.5 0 0 1 1289 1325L1198 1112C1181 1072 1141 1046 1097 1046H1081C1040 1046 1006 1080 1006 1122V1310A40.5 40.5 0 0 1 925 1310V1122C925 1080 891 1046 850 1046H834C790 1046 750 1072 733 1112L642 1325A40.5 40.5 0 0 1 568 1292Z M928 660L823 906C810 936 832 966 861 966H1070C1099 966 1121 936 1108 906L1003 660C996 643 982 633 965.5 633C949 633 935 643 928 660Z" fill="var(--ink)" fill-rule="evenodd"/></svg>`;
const VIEWS=[['tree',K('Tree')],['dash',K('Dashboard')],['table',K('Table')],['cal',K('Calendar')]];
// Tabs: the user picks which ones to see and in what order (S.tabs), and which to take out (S.tabsOff).
const tabList=()=>{const o=S.tabs||[],at=k=>{const n=o.indexOf(k);return n<0?1e3:n};return VIEWS.map(([k,n])=>[k,_(n)]).concat(API.views).map((v,n)=>[v,n]).sort((a,b)=>at(a[0][0])-at(b[0][0])||a[1]-b[1]).map(x=>x[0])};
const tabsOn=()=>{const l=tabList(),on=l.filter(v=>!(S.tabsOff||[]).includes(v[0]));return on.length?on:l.slice(0,1)};
function moveTab(id,to){const l=tabList().map(v=>v[0]).filter(k=>k!==id);l.splice(to,0,id);S.tabs=l;save();renderTop()}

// Redrawing while the mouse button is down would swallow the click: the button under it is another one by then.
let downAt=0;const pressed=()=>Date.now()-downAt<800,later=f=>pressed()?addEventListener('pointerup',()=>setTimeout(f),{once:true}):f();
addEventListener('pointerdown',()=>{downAt=Date.now()},true);for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{downAt=0},true);
let uid=100;const nid=()=>'i'+Date.now().toString(36)+(++uid).toString(36)+Math.random().toString(36).slice(2,6);
const I=(t,x,d,o)=>Object.assign({id:nid(),t,x,d:d||'',done:false,by:'Claude',at:Date.now()-Math.floor(Math.random()*864e5*3)},o||{});
const N=(x,d,o)=>I('note',x,d,o),T=(x,d,o)=>I('todo',x,d,o),D=(x,o)=>I('todo',x,'',Object.assign({done:true},o||{}));
// Sample content, only for the design preview in Settings.
function seed(){
 const day=n=>{const d=new Date(TODAY);d.setDate(d.getDate()+n);return ymd(d)};
 return [
  {id:'yt',title:'YouTube',cat:_('Content'),sub:_('Channel by channel'),br:[
   {id:'sw',title:'ShatterWell',app:'yt',items:[N(_('4 videos ready')),T(_('Write 3 scripts'),day(1),{id:'scr'}),T(_('Try a thumbnail')),D(_('New banner'))],kids:[
    {id:'res',title:_('Research'),from:'scr',items:[T(_('Collect sources'),day(0)),T(_('Pick topics'))]}]},
   {id:'trv',title:_('Travel Diary'),app:'yt',items:[N(_('Last video out'),day(0),{id:'last'}),T(_('Record voice'),day(0),{link:'last'}),T(_('Pick music')),D(_('New banner'))]},
   {id:'kit',title:_('Kitchen'),app:'yt',items:[T(_('Edit the video'),day(4)),T(_('Try a thumbnail'))]}]},
  {id:'sch',title:_('School'),cat:_('Education'),sub:'',br:[
   {id:'mat',title:_('Math'),items:[N(_('Exam'),day(9)),T(_('Problem set'),day(3))]},
   {id:'his',title:_('History'),items:[T(_('Draft the talk'),day(6))]}]}
 ];
}

let S;
const KEY='arktrak-1';
function blank(){return{pages:[],page:null,view:'tree',theme:'framework',level:'auto',pilot:false,simple:true,done:false,side:true,log:[],sugg:[],icons:true,rem:{},cal:null}}
const PV='pv'in document.documentElement.dataset&&parent!==window;
const BR=PV?null:window.arktrak||null;let svT,INIT=null,svN=0,dirty=false,unsaved=false;
let BAD=''; // the board file that could not be read; nothing is saved until it can be
// The board as last shared with the file: SY tells which setting the user has just changed, BASE which content.
const UIK=['theme','level','pilot','simple','done','side','icons','tabs','tabsOff'];let SY={},BASE='';
const sync=o=>{UIK.forEach(k=>SY[k]=JSON.stringify(o[k]));BASE=JSON.stringify([o.pages,o.sugg,o.rem,o.log[0]?.at||0])};
// The user and an AI changed the board at the same moment. The AI's board (d) is the newer one, so what the user did
// since base is done again on it. Returns how much of it was no longer possible, e.g. in a branch that is gone.
function redo(base,mine,d){
 const SUB=['br','items','kids'],idx=l=>{const m=new Map(),go=(l,par,key)=>(l||[]).forEach(o=>{m.set(o.id,{o,l,par,key});SUB.forEach(k=>go(o[k],o.id,k))});go(l,'','pages');return m};
 const [pages,sugg,rem,at]=base,B=idx(pages),M=idx(mine.pages),T=idx(d.pages),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let left=0;
 for(const id of B.keys())if(!M.has(id)&&T.has(id)){const t=T.get(id);if([...idx([t.o]).keys()].some(k=>!B.has(k))){left++;continue}t.l.splice(t.l.indexOf(t.o),1)} // not when the AI has just put something new in it
 for(const [id,m] of M){
  const t=T.get(id);
  if(!B.has(id)){
   if(t||m.par&&!B.has(m.par))continue; // a new branch brings its items along
   const par=m.par?T.get(m.par)?.o:d;if(!par){left++;continue}
   const l=par[m.key]||(par[m.key]=[]),n=m.l.indexOf(m.o),i=n?l.findIndex(x=>x.id===m.l[n-1].id):-1;l.splice(i<0&&n?l.length:i+1,0,m.o);continue}
  const b=B.get(id).o,ch=Object.keys({...b,...m.o}).filter(k=>!SUB.includes(k)&&!same(b[k],m.o[k]));if(!ch.length)continue;
  if(t)ch.forEach(k=>m.o[k]===undefined?delete t.o[k]:t.o[k]=m.o[k]);else left++}
 d.pages.forEach(p=>walk(p.br,b=>{if(b.kids&&!b.kids.length)delete b.kids}));
 const was=new Set(sugg.map(s=>s.id)),now=new Set(mine.sugg.map(s=>s.id)),there=new Set(d.sugg.map(s=>s.id));
 d.sugg=d.sugg.filter(s=>!was.has(s.id)||now.has(s.id)).concat(mine.sugg.filter(s=>!was.has(s.id)&&!there.has(s.id)));
 for(const k of Object.keys({...rem,...mine.rem}))if(!!rem[k]!==!!mine.rem[k])d.rem[k]=mine.rem[k];
 d.log=mine.log.filter(l=>l.at>at&&!d.log.some(x=>x.at===l.at&&x.x===l.x)).concat(d.log).sort((a,b)=>b.at-a.at).slice(0,200);
 return left;
}
function push(n){const o=JSON.parse(JSON.stringify(S));return BR.save(o).then(r=>{if(r&&r.rev&&!r.stale){sync(o);S.rev=r.rev;S._f=r.file}if(n===svN)dirty=false;unsaved=false}).catch(e=>{console.warn(e);if(!unsaved)toast(_('Your change could not be saved. Arktrak keeps trying.'));unsaved=true;if(n===svN){clearTimeout(svT);svT=setTimeout(()=>push(svN),5000)}})}
function save(){if(PV||BAD)return;if(BR){const n=++svN;dirty=true;clearTimeout(svT);svT=setTimeout(()=>push(n),150);return}try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
// Write a waiting edit now, e.g. before switching boards.
function flush(){if(!BR||!dirty)return;clearTimeout(svT);return push(svN)}
addEventListener('beforeunload',()=>{if(BR&&dirty&&!BAD){clearTimeout(svT);BR.saveNow(JSON.parse(JSON.stringify(S)))}});
const RO=()=>S.level==='auto',SIMPLE=()=>S.simple!==false;
let cams={};
let undo=[];
function snap(){undo.push(JSON.stringify([S.pages,S.sugg]));if(undo.length>25)undo.shift()}
function back(){const p=undo.pop();if(!p)return;[S.pages,S.sugg]=JSON.parse(p);save();render();if(trail.length)show(trail.pop());toast(_('Undone'))}

const page=()=>S.pages.find(p=>p.id===S.page)||S.pages[0];
const theme=()=>{const t=CUST.find(t=>t.id===S.theme)||THEMES.find(t=>t.id===S.theme)||THEMES[0];return t.full||(t.full=Object.assign({},t,{v:Object.assign({},THEMES[0].v,t.v)}))};
async function loadThemes(){if(!BR)return;try{CUST=await BR.themes.list()}catch(e){CUST=[]}}
/* custom design files */
let jsOn='',asked='';
function applyFiles(t){
 if(PV){if($('#dcss'))$('#dcss').remove();if(t.cssText){const c=document.createElement('style');c.id='dcss';c.textContent=t.cssText;document.head.append(c)}
  if(t.jsText&&!jsOn){jsOn='1';setTimeout(()=>{const x=document.createElement('script');x.textContent=t.jsText;document.body.append(x);render()})}return}
 let l=$('#dcss');if((l?l.getAttribute('href'):'')!==(t.css||'')){if(l)l.remove();if(t.css){l=document.createElement('link');l.id='dcss';l.rel='stylesheet';l.href=t.css;l.onload=()=>{if(S.view==='tree')wires()};document.head.append(l)}}
 const js=t.js&&t.trusted?t.js:'';
 if(t.js&&!t.trusted&&asked!==t.id&&!$('#scrim').classList.contains('on')){asked=t.id;setTimeout(()=>toast(_('This design contains code that waits for your approval: Settings › Design.')),600)}
 if(js===jsOn)return;
 if(jsOn){if(BR)Promise.resolve(flush()).then(()=>BR.reload());return} // code cannot be unloaded, start clean
 jsOn=js;asked='';const x=document.createElement('script');x.src=js;x.onload=()=>render();x.onerror=()=>toast(_('The design’s code could not be loaded'));document.body.append(x);
}
const API={on:{},views:[]};
let lostV=''; // the open view belongs to a design whose code is still loading
const emit=(n,...a)=>(API.on[n]||[]).forEach(f=>{try{f(...a)}catch(e){console.error(e)}});
window.Arktrak={get board(){return S},get page(){return page()},on(n,f){(API.on[n]=API.on[n]||[]).push(f)},addView(id,name,fn){API.views=API.views.filter(v=>v[0]!==id).concat([[id,name,fn]]);if(lostV===id){S.view=id;lostV=''}render()},show(id){setView(id)},info:k=>show(k),openItem:id=>openItem(id),focus:id=>focusB(id),t:(x,v)=>_(x,v),due:d=>rel(left(d),'day'),get lang(){return LANG}};
function walk(brs,f,par){for(const b of brs){f(b,par);if(b.kids)walk(b.kids,f,b)}}
function findB(p,id){let r=null;walk(p.br,b=>{if(b.id===id)r=b});return r}
function findI(id){for(const p of S.pages){let r=null;walk(p.br,b=>{const it=b.items.find(i=>i.id===id);if(it)r={p,b,it}});if(r)return r}return null}
function allItems(){const out=[];for(const p of S.pages)walk(p.br,b=>b.items.forEach(it=>out.push({p,b,it})));return out}
function cnt(p){let o=0;walk(p.br,b=>b.items.forEach(i=>{if(i.t==='todo'&&!i.done)o++}));return o}

/* theme */
function applyTheme(){
 const t=theme(),r=document.documentElement.style;
 const base={rt:'var(--ink)',rm:'var(--i3)'};
 for(const [k,v] of Object.entries(Object.assign({},base,t.v)))r.setProperty('--'+k,v);
 document.body.className=[t.anim==='cur'?'cur':'',t.thick?'thick':'',t.ticks?'ticks':'',t.dash?'dash':'',S.icons===false?'noic':'',S.pages.length?'':'empty',SIMPLE()?'simple':'',RO()?'ro':'',S.side===false?'noside':'',document.body.classList.contains('nav')?'nav':''].join(' ');
 document.body.dataset.design=t.id;document.body.dataset.view=S.view;
 const m=motion(t),b=document.body.dataset;b.enter=m.enter;b.hover=m.hover;b.wires=m.wires;b.ambient=m.ambient;r.setProperty('--mt',(.5/m.speed).toFixed(3)+'s');r.setProperty('--ms',(.05/m.speed).toFixed(3)+'s');r.setProperty('--ma',(1/m.speed).toFixed(3));
 applyFiles(t);
}
// theme.json "motion": ready-made animation, no code needed.
function motion(t){const m=t.motion||{};return{enter:m.enter||'',hover:m.hover||'',wires:m.wires||{cur:'flow',ion:'dots'}[t.anim]||'',ambient:m.ambient||'',speed:Math.min(5,Math.max(.2,+m.speed||1))}}
// Entrances play when the page, view or design changes, not on every small update.
let enK='',enT;
function entrance(){
 const k=[S.theme,S.page,S.view].join('|'),m=$('#main'),b=document.body.dataset;if(k===enK)return;enK=k;if(!b.enter&&b.wires!=='draw')return;
 m.querySelectorAll('.root,.cw,.sec,.fig,.cal').forEach((e,i)=>e.style.setProperty('--i',Math.min(i,30)));
 m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');clearTimeout(enT);enT=setTimeout(()=>m.classList.remove('enter'),9000);
}

/* top + side */
function renderTop(){
 $('#logo').innerHTML=logoSvg(22)+'Arktrak';
 $('#tabs').innerHTML=tabsOn().map(([k,n])=>`<button class="tab ${S.view===k?'on':''}" draggable="true" data-view="${esc(k)}">${esc(n)}</button>`).join('');
 $('#tabs').hidden=!S.pages.length;
 const no=!S.pages.length,dn=no?0:allItems().filter(r=>r.p===page()&&r.it.done).length,dl=S.done?_('Hide finished'):_('Show finished');
 $('#seg').hidden=no;$('#seg').innerHTML=[[1,_('Simple')],[0,_('Detailed')]].map(([v,n])=>`<button class="${SIMPLE()===!!v?'on':''}" data-simple="${v}" aria-pressed="${SIMPLE()===!!v}">${n}</button>`).join('');
 const db=$('#doneB');db.hidden=no;db.title=S.done?_('Finished items are shown. Click to hide them.'):_('Finished items are hidden. Click to show them.');db.classList.toggle('on',!!S.done);
 db.innerHTML=`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.2l2.4 2.4 4.7-5"/></svg><span>${dl}${dn?` (${dn})`:''}</span>`;
 $('#lvl').innerHTML=`<span class="dot ${S.level==='off'?'off':''}"></span>${_(LV[S.level][0])}`;
 const pl=$('#pilot');pl.querySelector('span').textContent=_('Autopilot');pl.hidden=S.level!=='auto';pl.setAttribute('aria-checked',!!S.pilot);pl.querySelector('.tog').classList.toggle('on',!!S.pilot);
 pl.title=S.pilot?_('On: your AI adds and updates your tasks as it works, without asking.'):_('Off: your AI writes only when you tell it to.');
}
function outline(brs,k){return brs.map(b=>`<button class="${k?'k':''}" data-focus="${b.id}">${esc(b.title)}</button>`+(b.kids?outline(b.kids,1):'')).join('')}
function renderSide(){
 const cats=[...new Set(S.pages.map(p=>p.cat))];
 $('#side').innerHTML=cats.map(c=>`<div class="sh">${esc(c)}</div>`+S.pages.filter(p=>p.cat===c).map(p=>`<button class="pg ${p.id===S.page?'on':''}" data-page="${p.id}">${esc(p.title)}<span class="c">${cnt(p)}</span></button>`+(p.id===S.page?`<div class="ol">${outline(p.br)}</div>`:'')).join('')).join('')+
 `<div class="sbot" ${BAD?'hidden':''}>${RO()||!S.pages.length?'':`<button class="pg" data-newpage="1">+ ${_('Add page')}</button>`}<button class="pg" data-arch="1">${_('Finished items')}</button></div>`;
}

/* tree */
function head(t,b){const h=theme().head;return h==='sl'?'/'+esc(LANG==='tr'?b:String(b).toLowerCase()):esc(b)}
function rect(it){
 const cl=['r',it.done?'done':'',!it.done&&soon(it.d)?'soon':''].join(' ');
 return `<div class="${cl}" tabindex="0" data-item="${it.id}" data-open="${it.id}">${RO()?'<span class="ck" aria-hidden="true"></span>':`<button class="ck" data-ck="${it.id}" aria-label="${it.done?_('Reopen'):_('Mark done')}: ${esc(it.x)}"></button>`}<span class="tx">${icFor(it,findI(it.id)?.b)}${esc(it.x)}</span>${it.d?`<time>${fd(it.d)}</time>`:''}</div>`;
}
function sugHtml(b){return S.sugg.filter(s=>s.k==='done'?b.items.some(i=>i.id===s.ref):s.b===b.id).map(s=>`<div class="r sug" data-item="${s.id}"><span class="by">${esc(s.k==='done'?_('{who} suggests: mark as done',{who:s.by}):_('{who} suggests',{who:s.by}))}</span><span class="tx">${esc(s.x)}</span>${s.d?`<time>${fd(s.d)}</time>`:''}<span style="display:flex;gap:6px;width:100%;margin-top:6px"><button class="mini pri" data-acc="${s.id}">${_('Accept')}</button><button class="mini" data-rej="${s.id}">${_('Reject')}</button></span></div>`).join('')}
const addB=id=>`<button class="add" data-add="${id}">+ ${_('Add item')}</button>`;
function col(b,par,from){
 const nt=b.items.filter(i=>i.t==='note'),td=b.items.filter(i=>i.t==='todo'&&!i.done),dn=S.done?b.items.filter(i=>i.t==='todo'&&i.done):[],sg=sugHtml(b),ro=RO();
 // The branch of a lower item stands further left, so the lines do not cross.
 const seen=[...nt,...td,...dn].map(i=>i.id),rank=k=>{const i=seen.indexOf(k.from);return i<0?1e9:i},kids=(b.kids||[]).slice().sort((x,y)=>rank(y)-rank(x)),src=new Set(kids.map(rank)).size;
 return `<div class="col" data-col="${b.id}" data-p="${par}" data-from="${from||''}">
 <div class="cw"><div class="bh" ${ro?'tabindex="0"':''} data-info="b:${b.id}">${b.tag&&!SIMPLE()?`<small>${esc(b.tag)}</small>`:''}<h3>${icFor(null,b)}<span ${ro?'':`contenteditable="plaintext-only" spellcheck="false" title="${_('Click to rename')}" data-rn="${b.id}"`}>${head(theme(),b.title)}</span>${ro?'':`<button class="bi" data-info="b:${b.id}" aria-label="${esc(b.title)}: ${_('Details')}" title="${_('Details')}">⋯</button>`}</h3></div>
 <div class="cb" data-cb="${b.id}">
 ${nt.length?`<div class="g"><div class="gl">${_('Notes')}</div>${nt.map(n=>`<button class="n ${soon(n.d)?'soon':''}" data-item="${n.id}" data-open="${n.id}">${icFor(n,b)}${esc(n.x)}${n.d?`<time>${fd(n.d)}</time>`:''}</button>`).join('')}</div>`:''}
 ${td.length||sg||!ro?`<div class="g"><div class="gl">${_('To do')}</div>${td.map(rect).join('')}${sg}${ro?'':`<div data-addslot="${b.id}">${addB(b.id)}</div>`}</div>`:''}
 ${dn.length?`<div class="g"><div class="gl">${_('Done')}</div>${dn.map(rect).join('')}</div>`:''}
 </div></div>
 ${kids.length?`<div class="row sub" style="--src:${src-1}">${kids.map(k=>col(k,b.id,rank(k)<1e9?k.from:'')).join('')}</div>`:''}
 </div>`;
}
// Remember what is nearest the middle of the screen, then put it back in the same place.
function hold(){
 const vp=$('#vp'),cv=$('#cv'),c=cams[S.page];if(!vp||!cv||!c||vp.dataset.page!==S.page)return null;
 const mx=vp.clientWidth/2,my=vp.clientHeight/2;
 return[...cv.querySelectorAll('#rootN,.bh,[data-item]')].map(e=>{const q=pos(e,cv),x=c.x+(q.x+q.w/2)*c.s,y=c.y+q.y*c.s;return{k:e.id?'#rootN':e.dataset.item?`[data-item="${e.dataset.item}"]`:`[data-col="${e.closest('.col').dataset.col}"]>.cw>.bh`,x,y,d:Math.hypot(x-mx,y-my)}}).sort((a,b)=>a.d-b.d);
}
function putBack(h){
 const cv=$('#cv'),c=cams[S.page];if(!h||!c)return;
 for(const a of h){const e=cv.querySelector(a.k);if(!e)continue;const q=pos(e,cv);c.x=a.x-(q.x+q.w/2)*c.s;c.y=a.y-q.y*c.s;return}
}
function renderTree(was){
 const p=page(),t=theme();
 $('#main').innerHTML=`<div class="vp ${t.grid?'grid':''}" id="vp" data-page="${p.id}"><div class="cv" id="cv"><svg id="wires" aria-hidden="true"></svg>
 <div class="root ${t.rootBox?'box':''}" id="rootN" tabindex="0" data-info="p:${p.id}"><h1>${esc(p.title)}</h1>${p.sub?`<p>${esc(p.sub)}</p>`:''}</div>
 <div class="row">${p.br.map(b=>col(b,'root')).join('')||`<p class="lead none">${_('Nothing here yet. Tell your AI what belongs on this page.')}</p>`}</div></div></div>
 ${RO()?'':`<div class="tbar"><button class="btn" id="addBr">+ ${_('Add branch')}</button>${undo.length?'<button class="btn" id="undoB">'+_('Undo')+'</button>':''}</div>`}
 <div class="zoom"><button class="btn ic" data-z="-1" aria-label="${_('Zoom out')}">−</button><button class="btn" data-z="0" id="zl" title="${_('Fit. Wheel zooms, hold the wheel and drag to move.')}">100%</button><button class="btn ic" data-z="1" aria-label="${_('Zoom in')}">+</button></div>`;
 bindPan();
 if(cams[p.id]){putBack(was);setCam();wires()}else requestAnimationFrame(()=>{wires();if(!cams[S.page])fit();else setCam()});
 document.fonts?.ready.then(()=>{if(S.view==='tree')wires()});
}
function pos(el,cv){let x=0,y=0,e=el;while(e&&e!==cv){x+=e.offsetLeft;y+=e.offsetTop;e=e.offsetParent}return{x,y,w:el.offsetWidth,h:el.offsetHeight}}
// A line through points, corners rounded by r.
function poly(p,r){return p.slice(1).reduce((d,q,i)=>{const a=p[i],n=p[i+2];if(!n||!r)return d+`L${q[0]} ${q[1]}`;const e=o=>{const l=Math.hypot(o[0]-q[0],o[1]-q[1])||1,k=Math.min(r,l/2)/l;return`${q[0]+(o[0]-q[0])*k} ${q[1]+(o[1]-q[1])*k}`};return d+`L${e(a)}Q${q[0]} ${q[1]} ${e(n)}`},`M${p[0][0]} ${p[0][1]}`)}
function wires(){
 const cv=$('#cv'),svg=$('#wires');if(!cv||!svg)return;
 const t=theme(),W=cv.offsetWidth,H=cv.offsetHeight;
 svg.setAttribute('width',W);svg.setAttribute('height',H);svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const groups={};
 cv.querySelectorAll('.col').forEach(c=>{(groups[c.dataset.p]=groups[c.dataset.p]||[]).push(c)});
 let paths=[],nodes=[],dots=[];
 for(const [pid,kids] of Object.entries(groups)){
  const pe=pid==='root'?$('#rootN'):cv.querySelector(`[data-cb="${pid}"]`);if(!pe)continue;
  const P=pos(pe,cv),px=P.x+P.w/2,py=P.y+P.h+(pid==='root'?0:4);
  const tops=kids.map(k=>{const h=k.querySelector('.bh');const q=pos(h,cv);return{x:q.x+q.w/2,y:q.y-8,f:k.dataset.from||''}});
  // One bus line per source; the lowest source takes the highest one.
  const srcs=[...new Set(tops.map(q=>q.f))],its=srcs.filter(Boolean),top=Math.min(...tops.map(q=>q.y)),bus=f=>py+(top-py)*(srcs.indexOf(f)+1)/(srcs.length+1);
  for(const c of tops){
   if(Math.abs(c.x-px)<2)c.x=px; // rounding, not a bend
   let d;const r=12,dx=c.x-px,my=bus(c.f),ie=c.f&&pe.querySelector(`[data-item="${c.f}"]`);
   if(ie){const a=pos(ie,cv),lx=P.x+P.w+10+its.indexOf(c.f)*Math.min(8,22/its.length),sy=a.y+a.h/2;d=poly([[a.x+a.w,sy],[lx,sy],[lx,my],[c.x,my],[c.x,c.y]],t.conn==='elbow'?0:10);dots.push([a.x+a.w,sy])}
   else if(t.conn==='curve')d=`M${px} ${py}C${px} ${my+8} ${c.x} ${my-8} ${c.x} ${c.y}`;
   else if(t.conn==='diag')d=`M${px} ${py}L${c.x} ${c.y}`;
   else if(t.conn==='round'&&Math.abs(dx)>2*r){const s=Math.sign(dx);d=`M${px} ${py}V${my-r}Q${px} ${my} ${px+s*r} ${my}H${c.x-s*r}Q${c.x} ${my} ${c.x} ${my+r}V${c.y}`}
   else d=`M${px} ${py}V${my}H${c.x}V${c.y}`;
   paths.push(d);nodes.push([c.x,c.y]);
  }
 }
 const links=[];
 cv.querySelectorAll('[data-open]').forEach(el=>{const f=findI(el.dataset.open);if(f&&f.it.link){const o=cv.querySelector(`[data-item="${f.it.link}"]`);if(o){const a=pos(el,cv),b=pos(o,cv);const x1=a.x+a.w,y1=a.y+a.h/2,x2=b.x+b.w,y2=b.y+b.h/2;links.push(`M${x1} ${y1}C${x1+34} ${y1} ${x2+34} ${y2} ${x2} ${y2}`)}}});
 const mk=t.arrow?'marker-end="url(#ah)"':'';
 const dash=t.dash?'stroke-dasharray="4 4"':'';
 const anim=!RM.matches,mo=motion(t).wires;
 let h=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ln)"/></marker></defs>`;
 h+=paths.map(d=>`<path class="w" ${mo==='draw'&&!t.dash?'pathLength="1"':''} d="${d}" fill="none" style="stroke:var(--ln)" stroke-width="${parseFloat(t.v.lw)}" ${dash} ${mk}/>`).join('');
 if(mo==='flow'&&anim)h+=paths.map(d=>`<path class="flow" d="${d}" fill="none" style="stroke:var(--acc)" stroke-width="2" stroke-linecap="round"/>`).join('');
 if(mo==='dots'&&anim){h+=paths.map((d,i)=>`<circle r="2.4" style="fill:var(--acc)"><animateMotion dur="2.6s" begin="${(i*.37).toFixed(2)}s" repeatCount="indefinite" path="${d}"/></circle>`).join('');h+=nodes.map(([x,y])=>`<circle class="node" cx="${x}" cy="${y}" r="3" style="fill:var(--acc)"/>`).join('')}
 h+=dots.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" style="fill:var(--ln)"/>`).join('');
 h+=links.map(d=>`<path d="${d}" fill="none" style="stroke:var(--acc)" stroke-width="1" stroke-dasharray="3 3"/>`).join('');
 svg.innerHTML=h;
}
let cam={x:0,y:0,s:1};
function setCam(){const cv=$('#cv');if(!cv)return;cam=cams[S.page]||cam;cv.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;const z=$('#zl');if(z)z.textContent=Math.max(1,Math.round(cam.s*100))+'%'}
function fit(){const vp=$('#vp'),cv=$('#cv'),r=$('#rootN');if(!vp||!cv)return;const W=vp.clientWidth,cw=cv.offsetWidth;let s=Math.min(1,(W-16)/cw);s=Math.max(s,W<700?.56:.42);const rc=pos(r,cv);const x=cw*s<=W?(W-cw*s)/2:W/2-(rc.x+rc.w/2)*s;cams[S.page]={x,y:8,s,auto:true};setCam()}
const ZMIN=.01,ZMAX=2,STEPS=[1,2,3,5,7,10,15,20,25,33,50,67,75,90,100,110,125,150,175,200];
// Passing 100% always stops on exactly 100%.
function zoomTo(cx,cy,s){const rc=$('#vp').getBoundingClientRect(),px=cx-rc.left,py=cy-rc.top,c=cams[S.page];c.auto=false;let ns=Math.min(ZMAX,Math.max(ZMIN,s));if((c.s<.999&&ns>1)||(c.s>1.001&&ns<1))ns=1;c.x=px-(px-c.x)*(ns/c.s);c.y=py-(py-c.y)*(ns/c.s);c.s=ns;setCam()}
const zoomAt=(cx,cy,f)=>zoomTo(cx,cy,cams[S.page].s*f);
function zoomStep(d){if(!cams[S.page])fit(); // a page just opened is fitted in the next frame
 const p=cams[S.page].s*100,r=$('#vp').getBoundingClientRect(),n=d>0?STEPS.find(v=>v>p+.5):STEPS.findLast(v=>v<p-.5);if(n)zoomTo(r.left+r.width/2,r.top+r.height/2,n/100)}
function focusB(id){
 if(S.view!=='tree'){S.view='tree';render()}
 requestAnimationFrame(()=>{const cv=$('#cv'),vp=$('#vp'),el=cv&&cv.querySelector(`[data-col="${id}"]`);if(!el)return;const p=pos(el,cv),W=vp.clientWidth,s=W<700?.85:1;cams[S.page]={s,x:W/2-(p.x+p.w/2)*s,y:24-p.y*s};cv.classList.add('ease');setCam();setTimeout(()=>cv.classList.remove('ease'),400);el.querySelector('.bh').classList.add('flash');setTimeout(()=>el.querySelector('.bh')?.classList.remove('flash'),2000)});
 document.body.classList.remove('nav');
}
function bindPan(){
 const vp=$('#vp');const pts=new Map();let last=null;
 vp.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()});
 vp.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'?e.target.closest('button,[contenteditable],input,.r,.n'):e.button!==1)return;vp.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});vp.classList.add('drag');last=null});
 vp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const c=cams[S.page];if(!c)return;const pr=pts.get(e.pointerId);
  c.auto=false;if(pts.size===1){c.x+=e.clientX-pr.x;c.y+=e.clientY-pr.y;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});setCam()}
  else{pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=[...pts.values()];const dist=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;if(last){zoomAt(mx,my,dist/last.d);c.x+=mx-last.mx;c.y+=my-last.my;setCam()}last={d:dist,mx,my}}});
 // The browser scrolls to what it focuses or finds; here the camera moves instead.
 vp.addEventListener('scroll',()=>{const c=cams[S.page],x=vp.scrollLeft,y=vp.scrollTop;if(!x&&!y)return;vp.scrollLeft=vp.scrollTop=0;if(c){c.x-=x;c.y-=y;c.auto=false;setCam()}});
 vp.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))requestAnimationFrame(()=>{const c=cams[S.page],r=e.target.getBoundingClientRect(),v=vp.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!c||!r.width||x>v.left&&x<v.right&&y>v.top&&y<v.bottom)return;c.x+=v.left+v.width/2-x;c.y+=v.top+v.height/2-y;c.auto=false;setCam()})});
 const up=e=>{pts.delete(e.pointerId);last=null;if(!pts.size)vp.classList.remove('drag')};
 vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
 vp.addEventListener('wheel',e=>{e.preventDefault();const c=cams[S.page];if(!c)return;if(e.shiftKey){c.x-=e.deltaX||e.deltaY;setCam();return}const dy=e.deltaY*(e.deltaMode===1?33:1);zoomAt(e.clientX,e.clientY,Math.exp(-dy*(Math.abs(dy)<50?.008:.0014)))},{passive:false});
}

/* dashboard */
const bx=new Set(); // branches whose tasks are open
const CHEV='<svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const tm=(d,done)=>`<time class="${!done&&soon(d)?'soon':''}">${fd(d)}</time>`;
function renderDash(){
 const p=page();let open=0,week=0,done=0;const brs=[],up=[],dep=new Map();
 walk(p.br,(b,par)=>{let o=0,d=0,nx='';dep.set(b,par?dep.get(par)+1:0);b.items.forEach(i=>{if(i.t==='todo'){if(i.done){d++;done++}else{o++;open++;if(i.d&&left(i.d)<=7&&left(i.d)>=0)week++}}if(i.d&&!i.done){up.push({p,b,it:i});if(!nx||i.d<nx)nx=i.d}});brs.push({b,o,d,nx})});
 up.sort(byDate);
 const ai=aiLog(),today=ai.filter(l=>Date.now()-l.at<864e5).length,none=x=>`<p class="lead">${x}</p>`;
 const brRow=({b,o,d,nx})=>{const pc=o+d?Math.round(d/(o+d)*100):0,on=bx.has(b.id),its=b.items.filter(i=>S.done||!i.done).map(it=>({p,b,it})).sort((x,y)=>x.it.done-y.it.done||byDate(x,y));
  return`<div class="brw ${on?'on':''}"><button class="tri" style="--d:${dep.get(b)}" data-bx="${b.id}" aria-expanded="${on}" aria-label="${_('Open tasks')}: ${esc(b.title)}">${CHEV}</button><button class="br" data-info="b:${b.id}"><span class="bt" style="--d:${dep.get(b)}">${icFor(null,b)}<span>${esc(b.title)}</span></span><span class="bar" title="${_('{n}% done',{n:pc})}"><i style="width:${pc}%"></i></span><span class="m">${_('{n} open',{n:o})}</span><span class="m">${nx?tm(nx):'—'}</span></button><div class="brx" style="--d:${dep.get(b)}" ${on?'':'hidden'}>${its.map(itLi).join('')||none(_('No items.'))}</div></div>`};
 $('#main').innerHTML=`<div class="pane"><h2>${esc(p.title)}</h2><p class="lead">${esc(p.sub)}</p>
 <div class="figs">${[['open',open,_('open tasks')],['week',week,_('due within 7 days')],['done',done,_('done')],['ai',today,_('AI changes, last 24 hours')]].map(([k,n,x])=>`<button class="fig ${k==='week'?'a':''}" data-info="f:${k}"><b>${n}</b><span>${x}</span></button>`).join('')}</div>
 <div class="two"><div><div class="sec"><h4>${_('Branches')}</h4>${brs.map(brRow).join('')||none(_('Nothing here yet. Tell your AI what belongs on this page.'))}</div>
 <div class="sec"><h4>${_('All pages')}</h4>${S.pages.map(pgLi).join('')}</div></div>
 <div><div class="sec"><h4>${_('Coming up')}</h4>${up.slice(0,8).map(r=>`<button class="li" data-open="${r.it.id}"><span class="m">${tm(r.it.d)}</span><span class="x">${icFor(r.it,r.b)}${esc(r.it.x)}</span><span class="m">${esc(r.b.title)}</span></button>`).join('')||none(_('No dated items.'))}</div>
 <div class="sec"><h4>${_('AI activity')}</h4>${ai.slice(0,8).map(logLi).join('')||none(_('No changes yet.'))}</div></div></div></div>`;
}
const aiLog=()=>S.log.filter(l=>l.by!=='You'); // what the user did by hand is in the log too
const ago=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?rel(0,'second'):m<60?rel(-m,'minute'):m<1440?rel(-Math.round(m/60),'hour'):rel(-Math.round(m/1440),'day')};
const logTx=l=>l.k?_(l.k,l.v):l.x,who=b=>b==='You'?_('You'):b;
/* table */
let tf='all',tq='';
const kind=it=>it.t==='note'?_('Note'):it.done?_('Done'):_('To do');
function renderTable(){
 const rows=allItems().filter(r=>tf!=='all'||S.done||!r.it.done).filter(r=>r.p.id===S.page||tf==='done').filter(r=>tf==='all'||(tf==='note'&&r.it.t==='note')||(tf==='todo'&&r.it.t==='todo'&&!r.it.done)||(tf==='done'&&r.it.done)).filter(r=>!tq||fold(r.it.x+' '+r.b.title+' '+r.p.title).includes(fold(tq)));
 const F=[['all',_('All')],['note',_('Notes')],['todo',_('To do')],['done',_('Done, all pages')]];
 $('#main').innerHTML=`<div class="pane"><h2>${tf==='done'?_('Finished items'):esc(page().title)}</h2><p class="lead">${_('{n} in total',{n:rows.length})}</p>
 <div class="chips">${F.map(([k,n])=>`<button class="chip ${tf===k?'on':''}" data-tf="${k}">${n}</button>`).join('')}<input class="srch" id="tq" type="search" placeholder="${_('Search')}" aria-label="${_('Search')}" value="${esc(tq)}"></div>
 <div class="scroll"><table class="stack" id="tbl"><thead><tr>${[_('Item'),_('Branch'),_('Type'),_('Date'),_('Added by')].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr tabindex="0" data-open="${r.it.id}" style="cursor:pointer"><td class="${r.it.done?'dn':''}">${icFor(r.it,r.b)}${esc(r.it.x)}</td><td>${esc(r.b.title)}${tf==='done'?' · '+esc(r.p.title):''}</td><td>${kind(r.it)}</td><td>${r.it.d?`<time class="${!r.it.done&&soon(r.it.d)?'soon':''}">${fd(r.it.d)}</time>`:''}</td><td>${esc(who(r.it.by))}</td></tr>`).join('')}</tbody></table></div></div>`;
 const q=$('#tq');q.addEventListener('input',()=>{tq=q.value;const p=q.selectionStart;renderTable();const n=$('#tq');n.focus();n.setSelectionRange(p,p)});
}

/* calendar */
const weekStart=()=>{try{const l=new Intl.Locale(LOC);return((l.getWeekInfo?l.getWeekInfo():l.weekInfo).firstDay)%7}catch(e){return 1}};
function renderCal(){
 const base=S.cal?pd(S.cal):new Date(TODAY.getFullYear(),TODAY.getMonth(),1);
 const y=base.getFullYear(),m=base.getMonth();const first=new Date(y,m,1);const off=(first.getDay()-weekStart()+7)%7;const start=new Date(y,m,1-off);
 const items=allItems().filter(r=>r.it.d&&(S.done||!r.it.done));
 const cells=[];for(let i=0;i<42;i++){const d=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i);const k=ymd(d);const ev=items.filter(r=>r.it.d===k);cells.push(`<div class="d ${d.getMonth()!==m?'o':''} ${k===ymd(TODAY)?'t':''}" data-info="d:${k}"><span class="num">${d.getDate()}</span>${ev.map(r=>`<button class="ev ${r.it.done?'dn':''}" data-open="${r.it.id}" title="${esc(r.it.x)}">${icFor(r.it,r.b)}${esc(r.it.x)}</button>`).join('')}</div>`)}
 const rem=items.filter(r=>!r.it.done&&left(r.it.d)>=0).sort((a,b)=>a.it.d<b.it.d?-1:1);
 $('#main').innerHTML=`<div class="pane"><h2>${_('Calendar')}</h2><p class="lead">${_('Dated items from every page.')}</p>
 <div class="two"><div><div class="calh"><button class="btn ic" data-mo="-1" aria-label="${_('Previous month')}">‹</button><h3>${dt(first,{month:'long',year:'numeric'})}</h3><button class="btn ic" data-mo="1" aria-label="${_('Next month')}">›</button><button class="btn" data-mo="0">${_('Today')}</button></div>
 <div class="cal">${[0,1,2,3,4,5,6].map(n=>`<div class="wd">${dt(new Date(start.getFullYear(),start.getMonth(),start.getDate()+n),{weekday:'short'})}</div>`).join('')}${cells.join('')}</div></div>
 <div class="sec"><h4>${_('Coming up')}</h4>${rem.slice(0,30).map(r=>{const l=left(r.it.d);return `<div class="li"><span class="m"><time class="${l<=2?'soon':''}">${rel(l,'day')}</time></span><button class="n x" style="padding:0" data-open="${r.it.id}">${icFor(r.it,r.b)}${esc(r.it.x)}<br><span class="m">${esc(r.p.title)} › ${esc(r.b.title)}</span></button>${RO()?(S.rem[r.it.id]?`<span class="m">${_('Reminder on')}</span>`:''):`<button class="bell ${S.rem[r.it.id]?'on':''}" data-bell="${r.it.id}" aria-label="${_('Reminder')}">${S.rem[r.it.id]?_('Reminder on'):_('Remind me')}</button>`}</div>`}).join('')||`<p class="lead">${_('No dated items.')}</p>`}</div></div></div>`;
}

/* drawer: whatever is clicked explains itself. Keys: i:item b:branch p:page f:figure l:log time d:day */
let trail=[];
const findB2=id=>{for(const p of S.pages){let r=null;walk(p.br,(b,par)=>{if(b.id===id)r={p,b,par}});if(r)return r}return null};
const dRow=(k,v)=>v||v===0?`<div class="li"><span class="m">${k}</span><span class="x" style="text-align:right">${v}</span></div>`:'';
const dSec=(h,l)=>l.length?`<div class="sec ds"><h4>${h}</h4>${l.join('')}</div>`:'';
const itLi=r=>`<button class="li" data-open="${r.it.id}"><span class="x ${r.it.done?'dn':''}">${icFor(r.it,r.b)}${esc(r.it.x)}</span><span class="m">${r.it.d?tm(r.it.d,r.it.done):r.it.t==='todo'&&!r.it.done?'':kind(r.it)}</span></button>`;
const brLi=b=>`<button class="li" data-info="b:${b.id}"><span class="x">${icFor(null,b)}${esc(b.title)}</span><span class="m">${_('{n} open',{n:b.items.filter(i=>i.t==='todo'&&!i.done).length})}</span></button>`;
const pgLi=p=>`<button class="li" data-info="p:${p.id}"><span class="x">${esc(p.title)}</span><span class="m">${_('{n} open',{n:cnt(p)})}</span></button>`;
const logLi=l=>`<button class="li" data-info="l:${l.at}"><span class="x"><span class="who">${esc(who(l.by))}</span> ${esc(logTx(l))}</span><span class="m">${ago(l.at)}</span></button>`;
const dHead=(path,h,note)=>`<p class="lead">${path}</p><h3>${h}</h3>${note?`<p class="lead nt">${note}</p>`:''}`;
const when=t=>dt(new Date(t),{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
const byDate=(a,b)=>(a.it.d||'9').localeCompare(b.it.d||'9');
const INFO={
 i(id){
  const f=findI(id);if(!f)return'';const{p,b,it}=f,a=appOf(it,b);
  const path=`${esc(p.title)} › ${esc(b.title)}`,links=allItems().filter(r=>r.it.link===id||it.link===r.it.id);
  const more=dSec(_('Branches from this item'),(b.kids||[]).filter(k=>k.from===id).map(brLi))+dSec(_('Linked items'),links.map(itLi))+dSec(_('In branch'),[brLi(b)])+`<div class="acts"><button class="btn" data-focus="${b.id}">${_('Show in tree')}</button></div>`;
  if(RO())return dHead(path,esc(it.x))+dRow(_('Status'),kind(it))+dRow(_('Date'),it.d&&fd(it.d)+(it.done?'':' · '+rel(left(it.d),'day')))+dRow(_('App'),a&&a!=='none'&&icFor(it,b)+esc(appName(a)))+dRow(_('Added by'),esc(who(it.by)))+dRow(_('Added'),it.at&&when(it.at))+dRow(_('Reminder'),S.rem&&S.rem[id]?_('On'):'')+more;
  return dHead(path,esc(it.x))+`<label class="fld">${_('Text')}<input id="dx" value="${esc(it.x)}"></label>
 <label class="fld">${_('Date')}<input id="dd" type="date" max="9999-12-31" value="${esc(it.d)}"></label>
 <label class="fld">${_('App')}<input id="dap" list="dapl" value="${esc(a==='none'?'':appName(a))}" placeholder="YouTube"><datalist id="dapl">${Object.values(APPS).map(([n])=>`<option value="${esc(_(n))}">`).join('')}</datalist></label>
 <label class="fld">${_('Its website, for the real logo')}<input id="ddom" value="${esc(it.dom||'')}" placeholder="youtube.com"></label>
 <label class="fld">${_('Type')}<select id="dt"><option value="todo" ${it.t==='todo'?'selected':''}>${_('To do')}</option><option value="note" ${it.t==='note'?'selected':''}>${_('Note')}</option></select></label>
 <div class="acts"><button class="btn" data-dsave="${id}">${_('Save')}</button>${it.t==='todo'?`<button class="btn" data-ck="${id}">${it.done?_('Reopen'):_('Mark done')}</button>`:''}<button class="btn" data-del="${id}">${_('Delete')}</button></div>
 <div class="hist">${_('Added by')}: ${esc(who(it.by))} · ${when(it.at)}</div>`+more;
 },
 b(id){
  const f=findB2(id);if(!f)return'';const{p,b,par}=f,R=b.items.map(it=>({p,b,it})),op=R.filter(r=>r.it.t==='todo'&&!r.it.done),dn=R.filter(r=>r.it.done),nx=R.filter(r=>r.it.d&&!r.it.done).sort(byDate)[0],src=b.from&&findI(b.from);
  return dHead(esc(p.title)+(par?' › '+esc(par.title):''),esc(b.title),esc(b.tag||''))+dRow(_('Progress'),op.length+dn.length?_('{n} of {m} done',{n:dn.length,m:op.length+dn.length}):'')+dRow(_('Next date'),nx&&`${fd(nx.it.d)} · ${esc(nx.it.x)}`)+dRow(_('App'),b.app&&b.app!=='none'&&icFor(null,b)+esc(appName(b.app)))+
   dSec(_('Grows from'),src?[itLi(src)]:[])+dSec(_('Notes'),R.filter(r=>r.it.t==='note').map(itLi))+dSec(_('To do'),op.sort(byDate).map(itLi))+dSec(_('Sub-branches'),(b.kids||[]).map(brLi))+dSec(_('Done'),dn.map(itLi))+`<div class="acts"><button class="btn" data-focus="${id}">${_('Show in tree')}</button>${RO()?'':`<button class="btn" data-bdrop="${id}">${_('Delete branch')}</button>`}</div>`;
 },
 p(id){
  const p=S.pages.find(x=>x.id===id);if(!p)return'';const all=allItems().filter(r=>r.p===p);
  return dHead(esc(p.cat),esc(p.title),esc(p.sub||''))+(RO()?'':`<label class="fld">${_('Title')}<input id="pt" value="${esc(p.title)}"></label><label class="fld">${_('Subtitle')}<input id="ps" value="${esc(p.sub||'')}"></label><label class="fld">${_('Sidebar heading')}<input id="pc" list="pcl" value="${esc(p.cat)}"><datalist id="pcl">${[...new Set(S.pages.map(x=>x.cat))].map(c=>`<option value="${esc(c)}">`).join('')}</datalist></label><div class="acts"><button class="btn" data-psave="${id}">${_('Save')}</button><button class="btn" data-pdel="${id}">${_('Delete page')}</button></div>`)+dRow(_('Open tasks'),cnt(p))+dRow(_('Done'),all.filter(r=>r.it.done).length)+dSec(_('Branches'),p.br.map(brLi))+dSec(_('Coming up'),all.filter(r=>r.it.d&&!r.it.done).sort(byDate).slice(0,6).map(itLi))+dSec(_('Latest changes'),S.log.filter(l=>l.pg===id).slice(0,6).map(logLi))+(id===S.page?'':`<div class="acts"><button class="btn" data-page="${id}">${_('Open page')}</button></div>`);
 },
 f(k){
  if(k==='ai')return dHead(_('All pages'),_('AI changes'),_('Written to the board in the last 24 hours.'))+(aiLog().filter(l=>Date.now()-l.at<864e5).map(logLi).join('')||`<p class="lead">${_('No changes yet.')}</p>`);
  const p=page(),td=r=>r.it.t==='todo'&&!r.it.done,T={open:[_('Open tasks'),_('Unfinished work on this page.'),td],week:[_('This week'),_('Open tasks due in the next 7 days.'),r=>td(r)&&r.it.d&&left(r.it.d)>=0&&left(r.it.d)<=7],done:[_('Done'),_('Finished work on this page.'),r=>r.it.done]}[k];
  if(!T)return'';const g=new Map();allItems().filter(r=>r.p===p&&T[2](r)).sort(byDate).forEach(r=>g.set(r.b,(g.get(r.b)||[]).concat(r)));
  return dHead(esc(p.title),T[0],T[1])+([...g].map(([b,l])=>dSec(esc(b.title),l.map(itLi))).join('')||`<p class="lead">${_('No items.')}</p>`);
 },
 l(at){
  const l=S.log.find(x=>String(x.at)===at);if(!l)return'';const p=S.pages.find(x=>x.id===l.pg),q=l.v?l.v.x:(String(l.x).match(/"(.+?)"/)||[])[1],it=l.id&&findI(l.id)||q&&allItems().find(r=>r.it.x===q&&(!p||r.p===p));
  let br=it?it.b:null;if(!br&&q&&p)walk(p.br,b=>{if(b.title===q)br=b});
  return dHead(l.by==='You'?_('Latest changes'):_('AI activity'),esc(logTx(l)))+dRow(_('By'),esc(who(l.by)))+dRow(_('Time'),when(l.at))+dSec(_('Item'),it?[itLi(it)]:[])+dSec(_('Branch'),br?[brLi(br)]:[])+dSec(_('Page'),p?[pgLi(p)]:[]);
 },
 d(k){
  const l=allItems().filter(r=>r.it.d===k);return dHead(_('Calendar'),dt(pd(k),{day:'numeric',month:'long',weekday:'long'}),l.length?'':_('Nothing on this day.'))+l.map(itLi).join('');
 }
};
function show(key){
 const h=key&&INFO[key[0]]&&INFO[key[0]](key.slice(2));if(!h){closeD();return}
 if(trail.at(-1)!==key)trail.push(key);
 const el=$('#drawer'),y=el.dataset.k===key?el.scrollTop:0;el.dataset.k=key;
 el.innerHTML=`<div class="dh">${trail.length>1?'<button class="btn ic ghost" data-dback="1" aria-label="'+_('Back')+'" title="'+_('Back')+'"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>':''}<span class="sp"></span><button class="btn ic ghost" data-close="1" aria-label="${_('Close')}">×</button></div>`+h;
 el.style.top=$('#top').offsetHeight+'px';el.classList.add('on');el.scrollTop=y;
}
const openItem=id=>show('i:'+id);
const closeD=()=>{trail=[];$('#drawer').classList.remove('on')};

/* settings */
let mtab='look',pvI=0,bEdit=null,BL=[],AGENTS={},CONNECT='',ROOT='',TOURED=true,LNK=null;
const say=()=>_('Connect to Arktrak: read the file {file} and follow the steps in it.',{file:CONNECT||'CONNECT.md'});
const copy=x=>navigator.clipboard.writeText(x).then(()=>(toast(_('Copied')),true),()=>(toast(_('Could not copy. Select the text yourself.')),false));
const CPI='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/></svg>';
// Always opens on the first tab.
function openSet(t){mtab=t||'look';closeD();$('#pop').hidden=true;bEdit=null;pvI=Math.max(0,ALL().findIndex(t=>t.id===theme().id));$('#scrim').classList.add('on');renderSet()}
const closeSet=()=>{$('#scrim').classList.remove('on');$('#mbody').innerHTML=''};
function renderSet(){
 const tabs=[['look',_('Design')],['tabs',_('Tabs')],...(BR?[['boards',_('Boards')],['lang',_('Language')]]:[]),['help',_('Help')]];
 $('#mnav').innerHTML=tabs.map(([k,n])=>`<button class="${mtab===k?'on':''}" data-mt="${k}">${n}</button>`).join('');
 const h=`<button class="btn ic x" data-mclose="1" aria-label="${_('Close')}">×</button>`;
 if(mtab==='look'){
  $('#mbody').innerHTML=h+`<h3>${_('Design')}</h3><p class="lead">${_('Browse left and right, then pick the one you like.')}</p><div class="pvw" id="pvw"></div>
  <div class="pvc"><button class="btn ic" data-pv="-1" aria-label="${_('Previous design')}">‹</button><div class="nm" id="pvn" role="status"></div><button class="btn ghost" id="pvdel"></button><button class="btn pri" id="pvok"></button><button class="btn ic" data-pv="1" aria-label="${_('Next design')}">›</button></div>
  <hr class="hr">
  ${BR?`<div class="sw"><div><b>${_('Add your own design')}</b><span>${_('Describe it to your AI, or say “take this one and change that part”. It joins the list above.')}</span></div><div class="ctl"><button class="btn" data-thadd="1">${_('Add from file')}</button><button class="btn" data-folder="themes">${_('Open folder')}</button></div></div>`:''}
  <div class="sw"><div><b>${_('App logos')}</b><span>${_('Show each app’s logo next to branches and items.')}</span></div><button class="tog ${S.icons!==false?'on':''}" data-icons="1" aria-label="${_('App logos')}" aria-pressed="${S.icons!==false}"></button></div>`;
  pvShow(true);return}
 if(mtab==='tabs'){const l=tabList();$('#mbody').innerHTML=h+`<h3>${_('Tabs')}</h3><p class="lead">${_('Choose which tabs you see and their order. You can also drag them at the top.')}</p>${l.map(([k,n],i)=>{const on=!(S.tabsOff||[]).includes(k);return`<div class="sw"><b>${esc(n)}</b><div class="ctl"><button class="btn ic" data-tup="${esc(k)}" ${i?'':'disabled'} aria-label="${esc(n)}: ${_('Move up')}">↑</button><button class="btn ic" data-tdn="${esc(k)}" ${i<l.length-1?'':'disabled'} aria-label="${esc(n)}: ${_('Move down')}">↓</button><button class="tog ${on?'on':''}" data-ton="${esc(k)}" aria-label="${esc(n)}" aria-pressed="${on}"></button></div></div>`}).join('')}`;return}
 if(mtab==='lang'){$('#mbody').innerHTML=h+`<h3>${_('Language')}</h3><p class="lead">${_('The language of the window. Your AI writes your tasks in the language you speak with it.')}</p><div class="langs">${Object.entries(LANGS).map(([k,n])=>`<button class="opt ${k===LANG?'on':''}" lang="${k}" data-lang="${k}" aria-pressed="${k===LANG}"><b>${n}</b></button>`).join('')}</div>`;return}
 if(mtab==='boards'){$('#mbody').innerHTML=h+(bEdit?boardForm():boardGrid());return}
 const ag=Object.entries(AGENTS).sort((a,b)=>b[1]-a[1]);
 $('#mbody').innerHTML=h+`<h3>${_('Help')}</h3><p class="lead">${_('You can also change anything by telling your AI.')}</p>
 <div class="sw"><div><b>${_('Getting started')}</b><span>${_('Show the short introduction again.')}</span></div><button class="btn" data-tour="1">${_('Show')}</button></div>
 ${LNK===null?'':`<div class="sw"><div><b>${_('Desktop shortcut')}</b><span>${_('Open Arktrak from your desktop.')}</span></div><button class="btn" data-lnk="1" ${LNK?'disabled':''}>${LNK?_('Added'):_('Add')}</button></div>`}
 ${BR?`<div class="sw" style="border:0"><div><b>${_('Connect your AI')}</b><span>${ag.length?ag.map(([n,t])=>esc(n)+', '+ago(t)).join(' · '):_('Paste this text into your AI.')}</span></div></div><div class="copyl"><span>${esc(say())}</span><button class="btn ic" data-copysay="1" aria-label="${_('Copy')}" title="${_('Copy')}">${CPI}</button></div>`:''}`;
}
/* design preview: the real app in a frame, with sample data and no access to the user's board */
let PVH='';
function pvShow(fresh){
 const all=ALL(),t=all[pvI=(pvI+all.length)%all.length],w=$('#pvw');if(!w)return;
 const cur=theme().id===t.id,needs=t.js&&!t.trusted;
 $('#pvn').innerHTML=`<b>${esc(t.name)}</b><span>${pvI+1} / ${all.length}${t.d?' · '+esc(t.custom?t.d:_(t.d)):''}${needs?' '+_('This design contains code; use it only if you trust it.'):''}</span>`;
 const ok=$('#pvok');ok.disabled=cur&&!needs;ok.textContent=needs?_('Trust and use'):cur?_('In use'):_('Use this');
 const del=$('#pvdel');del.hidden=!t.custom;if(del.dataset.id!==t.id){del.dataset.id=t.id;del.dataset.sure=''}del.textContent=del.dataset.sure?_('Are you sure?'):_('Delete'); // a refresh in between keeps the question
 del.onclick=()=>{if(!del.dataset.sure){del.dataset.sure='1';del.textContent=_('Are you sure?');return}BR.themes.remove(t.id).then(async()=>{if(S.theme===t.id)S.theme='framework';await loadThemes();save();render();pvShow(true);toast(_('{x} moved to the recycle bin',{x:t.name}))}).catch(err)};
 ok.onclick=async()=>{if(needs){await BR.themes.trust(t.id);await loadThemes()}setTheme(t.id);pvShow()};
 let f=w.querySelector('iframe');
 if(fresh||!f||t.js||f.dataset.js){w.innerHTML='';f=document.createElement('iframe');f.title=_('Design preview');f.tabIndex=-1;f.setAttribute('sandbox','allow-scripts');f.dataset.js=t.js?'1':'';w.append(f);if(BR)(PVH?Promise.resolve(PVH):BR.preview()).then(h=>{PVH=h;f.srcdoc=h}).catch(err)}
 else pvSend(f,t);
 f.style.transform=`scale(${w.clientWidth/1280})`;
}
const pvSend=async(f,t)=>{const x=t.custom?await BR.themes.source(t.id):{};if(f.contentWindow)f.contentWindow.postMessage({pv:{...t,full:undefined,...x},opt:{icons:S.icons,simple:S.simple,done:S.done,tabs:S.tabs,tabsOff:S.tabsOff}},'*')};
addEventListener('message',e=>{
 if(PV){if(e.source===parent&&e.data&&e.data.pv){if(S.theme!==e.data.pv.id)cams={};CUST=[e.data.pv];Object.assign(S,e.data.opt,{theme:e.data.pv.id});render()}return}
 const f=document.querySelector('#pvw iframe');
 if(f&&e.source===f.contentWindow&&e.data==='pv-ready')pvSend(f,ALL()[pvI]);
});
/* boards: like apps on a phone */
const BCOL=['#1c1c1e','#0a84ff','#30b158','#ff453a','#ff9f0a','#8e5cf0','#e0407b','#0fa3a3'];
const BIC={board:'<path d="M12 4v5M5 14V9h14v5M12 9v5"/><rect x="3" y="14" width="4" height="5" rx="1"/><rect x="10" y="14" width="4" height="5" rx="1"/><rect x="17" y="14" width="4" height="5" rx="1"/>',home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',school:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9v6"/>',work:'<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M8.5 7.5V5h7v2.5M3 13h18"/>',star:'<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.100 1.100 6L12 17l-5.3 2.9 1.100-6L3.4 9.8l6-.8z"/>',heart:'<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.500 2c0 6-8.500 11-8.500 11z"/>',game:'<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 10.500v4M5 12.500h4M15.500 11.500h.01M18 13.500h.01"/>',travel:'<path d="M21 3L3 10.500l7 3 3 7z"/>',video:ICP.video,code:ICP.code,music:ICP.music,chart:ICP.chart,doc:ICP.doc,cube:ICP.cube,image:ICP.image,cal:ICP.cal};
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const gl=k=>svg(BIC[k]||BIC.board);
const bIcon=m=>m.img?`<span class="ai"><img src="${esc(m.img)}" alt=""></span>`:`<span class="ai" style="background:${BCOL[m.color]||BCOL[0]}">${gl(m.icon)}</span>`;
async function loadBoards(){if(!BR)return;BL=await BR.boards.list();if(mtab==='boards'&&!bEdit&&$('#scrim').classList.contains('on'))renderSet()}
const bName=b=>b.meta&&b.meta.name?b.name:_(b.name);
function boardGrid(){
 return `<h3>${_('Boards')}</h3><p class="lead">${_('Click one to switch to it.')}</p><div class="apps">${BL.map(b=>`<div class="app ${b.active?'on':''} ${b.bad?'bad':''}" ${b.bad?`title="${_('This board could not be read')}"`:''}><button data-bopen="${b.file}" ${b.active?'aria-current="true"':''}>${bIcon(b.meta)}<span class="nm">${esc(bName(b))}</span></button>${b.bad?'':`<button class="ed" data-bedit="${b.file}" aria-label="${esc(bName(b))}: ${_('Name and icon')}" title="${_('Name and icon')}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20l1-4L16.5 4.5l3 3L8 19z"/></svg></button>`}</div>`).join('')}
 <div class="app"><button data-bnew="1"><span class="ai plus">${svg('<path d="M12 5v14M5 12h14"/>')}</span><span class="nm">${_('New board')}</span></button></div>
 <div class="app"><button data-badd="1"><span class="ai plus">${svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>')}</span><span class="nm">${_('Add board file')}</span></button></div></div>
 <div class="sw"><div><b>${_('Board folder')}</b><span class="sel">${esc(ROOT)}</span></div><button class="btn" data-folder="root">${_('Open folder')}</button></div>
`;
}
function boardForm(){
 const b=bEdit,m=b.meta;
 return `<h3>${_('Name and icon')}</h3><div style="display:flex;gap:16px;align-items:center;margin-top:16px">${bIcon(m)}<label class="fld" style="flex:1;margin:0">${_('Name')}<input id="bn" maxlength="40" value="${esc(b.name)}"></label></div>
 <div class="fld">${_('Icon')}<div class="icg">${Object.keys(BIC).map(k=>`<button class="${!m.img&&(m.icon||'board')===k?'on':''}" data-bi="${k}" aria-label="${k}">${gl(k)}</button>`).join('')}<button style="width:auto;padding:0 12px" data-bimg="1">${_('Choose image')}</button></div></div>
 <div class="fld">${_('Color')}<div class="icg">${BCOL.map((c,i)=>`<button class="${(m.color||0)===i?'on':''}" data-bc="${i}" style="background:${c}" aria-label="${_('Color')} ${i+1}"></button>`).join('')}</div></div>
 <div class="acts"><button class="btn pri" data-bsave="1">${_('Save')}</button><button class="btn" data-bback="1">${_('Cancel')}</button><span class="sp"></span>${BL.filter(x=>!x.bad).length>1?`<button class="btn" data-bdel="1">${b.sure?_('Are you sure?'):_('Delete board')}</button>`:''}</div>`;
}
function keepName(){const n=$('#bn');if(n&&bEdit)bEdit.name=n.value}
function pickImg(){
 const i=document.createElement('input');i.type='file';i.accept='image/*';
 i.onchange=()=>{const f=i.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=160;const s=Math.max(160/im.width,160/im.height);c.getContext('2d').drawImage(im,(160-im.width*s)/2,(160-im.height*s)/2,im.width*s,im.height*s);URL.revokeObjectURL(u);keepName();if(bEdit){bEdit.meta.img=c.toDataURL('image/png');renderSet()}};
  im.onerror=()=>toast(_('Could not open the image'));im.src=u};
 i.click();
}
const err=e=>{console.warn(e);toast(_(String(e&&e.message||e).replace(/^Error invoking remote method '[^']*': (Error: )?/,'')))};
const edOf=f=>{const b=BL.find(x=>x.file===f);return b&&{file:f,name:bName(b),meta:{...b.meta}}};
async function setClick(d,t){
 if(d.pv){pvI+=+d.pv;pvShow()}
 else if(d.copysay){if(await copy(say())&&t.classList.contains('big'))t.textContent=_('Copied. Now paste it into your AI')}
 else if(d.tour){closeSet();tour()}
 else if(d.folder)BR.folder(d.folder);
 else if(d.thadd){const id=await BR.themes.add();if(id){await loadThemes();pvI=ALL().findIndex(t=>t.id===id);pvShow(true);toast(_('{x} added. You now have {n} designs.',{x:ALL()[pvI].name,n:ALL().length}))}}
 else if(d.lang){await BR.lang(d.lang);await appInfo()}
 else if(d.lnk){LNK=await BR.shortcut();renderSet();toast(_('Shortcut added to your desktop'))}
 else if(d.tup||d.tdn){const k=d.tup||d.tdn;moveTab(k,tabList().findIndex(v=>v[0]===k)+(d.tup?-1:1));renderSet()}
 else if(d.ton){const off=new Set(S.tabsOff||[]),k=d.ton;if(!off.delete(k)){if(tabsOn().length<2)return toast(_('At least one tab has to stay.'));off.add(k)}S.tabsOff=[...off];if(!tabsOn().some(v=>v[0]===S.view))S.view=tabsOn()[0][0];save();render();renderSet()}
 else if(d.bopen){if(BL.find(b=>b.file===d.bopen)?.bad)return toast(_('This board could not be read'));await flush();await BR.boards.open(d.bopen);closeSet()}
 else if(d.bnew){await flush();const f=await BR.boards.create(_('New board'));await loadBoards();bEdit=edOf(f);renderSet()}
 else if(d.badd){await flush();const f=await BR.boards.add();if(f){await loadBoards();toast(_('Board added as a copy. Your original file stays where it is.'))}}
 else if(d.bedit){bEdit=edOf(d.bedit);renderSet()}
 else if(d.bi){keepName();bEdit.meta.icon=d.bi;bEdit.meta.img='';renderSet()}
 else if(d.bc){keepName();bEdit.meta.color=+d.bc;renderSet()}
 else if(d.bimg)pickImg();
 else if(d.bback){bEdit=null;renderSet()}
 else if(d.bsave){keepName();await flush();await BR.boards.meta(bEdit.file,{...bEdit.meta,name:bEdit.name});bEdit=null;await loadBoards()}
 else if(d.bdel){if(!bEdit.sure){keepName();bEdit.sure=true;renderSet();return}await flush();const n=bEdit.name;await BR.boards.remove(bEdit.file);bEdit=null;await loadBoards();toast(_('{x} moved to the recycle bin',{x:n}))}
}

/* question from the user's AI */
let askQ=null;
async function checkAsk(){
 const q=await BR.ask.current();if((q&&q.id)===(askQ&&askQ.id))return;
 askQ=q;let el=$('#ask');if(el)el.remove();if(!q)return;
 el=document.createElement('div');el.id='ask';
 el.innerHTML=`<div class="askc" role="dialog" aria-modal="true" aria-label="${esc(q.q)}"><span class="by">${esc(_('{who} asks',{who:q.by}))}</span><h3>${esc(q.q)}</h3>${q.opts.map((o,i)=>`<button class="ao" data-i="${i}" ${q.multi?'aria-pressed="false"':''}><b>${esc(o.label)}</b>${o.source?` <i>(${esc(o.source)})</i>`:''}${o.detail?`<small>${esc(o.detail)}</small>`:''}</button>`).join('')}<form><input placeholder="${_('Write your own')}" aria-label="${_('Write your own')}"><button class="go">${q.multi?_('Confirm'):_('Send')}</button></form><button class="no">${_('Not now')}</button></div>`;
 const send=a=>{el.remove();BR.ask.answer({id:q.id,...a})},own=()=>{const v=el.querySelector('input').value.trim();return v?[{label:v,own:true}]:[]};
 el.querySelectorAll('.ao').forEach(b=>b.onclick=()=>{if(q.multi)b.setAttribute('aria-pressed',b.classList.toggle('on'));else send({picked:[q.opts[b.dataset.i]]})});
 el.querySelector('form').onsubmit=e=>{e.preventDefault();const p=[...el.querySelectorAll('.ao.on')].map(b=>q.opts[b.dataset.i]).concat(own());if(p.length)send({picked:p})};
 el.querySelector('.no').onclick=()=>send({closed:true});
 document.body.append(el);
}
async function appInfo(){
 const i=await BR.info(),had=Object.keys(AGENTS).join(),other=i.lang!==LANG;
 AGENTS=i.agents;CONNECT=i.connect;ROOT=i.root;TOURED=i.toured;LNK=i.shortcut;
 if(other){setLang(i.lang,i.dict);PVH=''}
 if(S&&(other||!S.pages.length&&Object.keys(AGENTS).join()!==had))render();
 if(other&&S){if(trail.length)show(trail.pop());if($('#scrim').classList.contains('on'))renderSet()}
 ArkTour.agents(Object.keys(AGENTS));if(other)ArkTour.redraw();
}
function tour(){closeD();ArkTour.open({say:()=>BR?say():'',agents:Object.keys(AGENTS),lang:()=>LANG,setLang:BR&&(async l=>{await BR.lang(l);await appInfo()}),shortcut:LNK===false&&(async()=>{LNK=await BR.shortcut();return LNK}),copy:()=>copy(say()),done:()=>{TOURED=true;if(BR)BR.toured()}})}

/* toast */
let tt;
function toast(msg,canUndo){const el=$('#toast');el.innerHTML=`<span>${esc(msg)}</span>${canUndo?'<button class="mini" id="tu">'+_('Undo')+'</button>':''}`;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),4200);const u=$('#tu');if(u)u.onclick=()=>{back();el.classList.remove('on')}}

/* mutations */
function flash(id){requestAnimationFrame(()=>{const el=document.querySelector(`[data-item="${id}"]`);if(el){el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}})}
function toggle(id){if(RO())return;const f=findI(id);if(!f)return;snap();f.it.done=!f.it.done;tidy();save();render();toast(_(f.it.done?K('Done: {x}'):K('Reopened: {x}'),{x:f.it.x}),1);flash(id)}
function addItem(bid,x,t,d,by){const p=page(),b=findB(p,bid);if(!b)return null;const it=I(t||'todo',x,d,{by:by||'You',at:Date.now()});const last=b.items.findLastIndex(i=>i.t==='todo'&&!i.done),fi=last>=0?last+1:b.items.findIndex(i=>i.t==='todo'&&i.done);if(fi<0)b.items.push(it);else b.items.splice(fi,0,it);return it}
// Suggestions about something that is gone are gone too.
function tidy(){S.sugg=S.sugg.filter(s=>{if(s.k!=='done')return findB2(s.b);const f=findI(s.ref);return f&&!f.it.done&&f.it.t==='todo'})}
function logA(by,k,x){S.log.unshift({by,k,v:{x},x:make()(k,{x}),at:Date.now(),pg:S.page});S.log=S.log.slice(0,200)}

function accept(id,ok){const i=S.sugg.findIndex(s=>s.id===id);if(i<0)return;const s=S.sugg[i];snap();S.sugg.splice(i,1);
 if(ok){if(s.k==='done'){const f=findI(s.ref);if(f){f.it.done=true;logA(s.by,K('finished “{x}”'),f.it.x)}}else{const it=addItem(s.b,s.x,s.t,s.d,s.by);if(!it){save();render();return}if(s.app)it.app=s.app;if(s.dom)it.dom=s.dom;logA(s.by,K('added “{x}”'),s.x);save();render();flash(it.id);return}}
 save();render()}

/* render */
function hello(){
 const n=Object.keys(AGENTS);
 if(BAD){$('#main').innerHTML=`<div class="hello">${logoSvg(56)}<h2>${_('This board could not be read')}</h2><p>${_('The file is damaged. Nothing in it was changed. Repair it or put a copy in its place and it opens here by itself.')}</p><p class="sel say">${esc(BAD)}</p><div class="ctl"><button class="btn big pri" data-dir="root">${_('Open folder')}</button><button class="btn big" data-set="boards">${_('Open another board')}</button></div></div>`;return}
 $('#main').innerHTML=`<div class="hello">${logoSvg(56)}<h2>${_('Nothing here yet')}</h2><p>${n.length?esc(_('Connected: {x}. Tell it what you want to keep track of.',{x:n.join(', ')})):_('Connect your AI and this board fills itself.')}</p>
 ${n.length?'':`<ol class="con">${[[_('Press Connect'),_('The connection text is copied.')],[_('Paste it into your AI'),'Codex, Claude Code, Antigravity…'],[_('Click its questions'),_('It sets up the rest.')]].map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>`}
 <div class="ctl"><button class="btn big ${n.length?'':'pri'}" data-copysay="1">${n.length?_('Connect another'):_('Connect')}</button>${RO()?'':`<button class="btn big" data-newpage="1">+ ${_('Add page')}</button>`}</div>${BR&&!n.length?`<p class="sel say">${esc(say())}</p>`:''}</div>`;
}
function render(){draw();entrance()}
// Redraw without losing the scroll position, the search box or the place of someone who uses the keyboard.
let drawn='';
function still(f){
 const o=$('#main .pane'),k=S.view+'|'+S.page,y=o&&k===drawn?o.scrollTop:0,q=document.activeElement?.id==='tq'?$('#tq').selectionStart:-1,a=document.activeElement,w=a?.closest('#main')&&a.matches(':focus-visible')&&['ck','open','info','bx','bell','add','focus'].find(x=>a.dataset[x]),at=w&&`#main [data-${w}="${CSS.escape(a.dataset[w])}"]`;f();drawn=k;
 if(at)document.querySelector(at)?.focus({preventScroll:true});
 const n=$('#main .pane');if(n&&y)n.scrollTop=y;if(q>=0&&$('#tq')){$('#tq').focus();$('#tq').setSelectionRange(q,q)}
}
function draw(){still(redraw)}
function redraw(){
 TODAY=day0();
 if(BAD){applyTheme();renderTop();renderSide();hello();return}
 if(!VIEWS.some(v=>v[0]===S.view)&&!API.views.some(v=>v[0]===S.view)){lostV=S.view;S.view='tree'}
 if(S.pages.length&&!S.pages.some(p=>p.id===S.page))S.page=S.pages[0].id; // e.g. undo took the open page away
 const was=S.pages.length?hold():null; // before the new styles move anything
 applyTheme();renderTop();renderSide();
 queueMicrotask(()=>emit('render',S,page()));
 if(!S.pages.length){hello();return}
 const cv=API.views.find(v=>v[0]===S.view);if(cv){$('#main').innerHTML='<div class="pane"></div>';try{cv[2]($('#main').firstChild,S,page())}catch(e){console.error(e)}return}
 if(S.view==='dash')renderDash();else if(S.view==='table')renderTable();else if(S.view==='cal')renderCal();else renderTree(was)
}
// Moving to another view closes what was open about the last one.
function setView(v){if(S.view!==v)closeD();lostV='';S.view=v;tf='all';save();render()}
function setTheme(id){S.theme=id;save();render()}

/* events */
// Has the user changed this field since it was shown?
const mod=s=>{const e=$(s);return e.options?!e.options[e.selectedIndex].defaultSelected:e.value!==e.defaultValue};
document.addEventListener('click',e=>{
 const t=e.target.closest('button,[data-open],[data-info]');if(!t)return;const d=t.dataset;
 if(!t.closest('#drawer')&&(d.open||d.info))trail=[];
 if(t.closest('#mbody')||d.tour||d.copysay)setClick(d,t).catch(err);
 if(d.simple!==undefined){S.simple=d.simple==='1';save();render();return}
 if(d.newpage){const p={id:nid(),title:_('New page'),cat:page()?page().cat:_('General'),sub:'',br:[]};snap();S.pages.push(p);S.page=p.id;S.view='tree';save();render();show('p:'+p.id);return}
 if(d.view){setView(d.view);return}
 if(d.bx){const on=!bx.delete(d.bx),w=t.closest('.brw');if(on)bx.add(d.bx);w.classList.toggle('on',on);t.setAttribute('aria-expanded',on);w.querySelector('.brx').hidden=!on;return} // in place: nothing else is redrawn
 if(d.page){closeD();S.page=d.page;if(S.view==='table'&&tf==='done')tf='all';save();render();document.body.classList.remove('nav');return}
 if(d.focus){closeD();const q=findB2(d.focus);if(q&&q.p.id!==S.page){S.page=q.p.id;S.view='tree';save();render()}focusB(d.focus);return}
 if(d.arch){closeD();tf='done';S.view='table';save();render();$('#main .pane').scrollTop=0;document.body.classList.remove('nav');return}
 if(d.dir){BR.folder(d.dir);return}
 if(d.set){openSet(d.set);if(d.set==='boards')loadBoards();document.body.classList.remove('nav');return}
 if(d.ck){e.stopPropagation();toggle(d.ck);if($('#drawer').classList.contains('on'))openItem(d.ck);return}
 if(d.acc){accept(d.acc,true);return}
 if(d.rej){accept(d.rej,false);return}
 if(d.add){const slot=document.querySelector(`[data-addslot="${d.add}"]`);slot.innerHTML=`<form class="addf"><input id="ai-${d.add}" placeholder="${_('New item, press Enter')}" aria-label="${_('New item, press Enter')}"></form>`;const inp=slot.querySelector('input');inp.focus();slot.querySelector('form').onsubmit=ev=>{ev.preventDefault();const v=inp.value.trim();if(v&&findB(page(),d.add)){snap();const it=addItem(d.add,v);logA('You',K('added “{x}”'),v);save();render();flash(it.id)}};inp.onblur=()=>setTimeout(()=>{if(document.body.contains(inp)&&!inp.value&&document.activeElement!==inp)slot.innerHTML=addB(d.add)},150);return}
 if(d.z!==undefined){if(d.z==='0')fit();else zoomStep(+d.z);return}
 if(d.tf){tf=d.tf;renderTable();return}
 if(d.psave){const p=S.pages.find(x=>x.id===d.psave);if(p){snap();if(mod('#pt'))p.title=$('#pt').value.trim()||p.title;if(mod('#ps'))p.sub=$('#ps').value.trim();if(mod('#pc'))p.cat=$('#pc').value.trim()||p.cat;save();render();show('p:'+p.id);toast(_('Saved'),1)}return}
 if(d.pdel){const p=S.pages.find(x=>x.id===d.pdel);if(p){snap();S.pages=S.pages.filter(x=>x!==p);if(S.page===p.id)S.page=S.pages[0]?.id||null;tidy();save();closeD();render();toast(_('Deleted: {x}',{x:p.title}),1)}return}
 if(d.bdrop){const f=findB2(d.bdrop);if(f){snap();const l=f.par?f.par.kids:f.p.br;l.splice(l.indexOf(f.b),1);if(f.par&&!l.length)delete f.par.kids;tidy();save();closeD();render();toast(_('Deleted: {x}',{x:f.b.title}),1)}return}
 if(d.mo!==undefined){const b=S.cal?pd(S.cal):new Date(TODAY.getFullYear(),TODAY.getMonth(),1);const n=new Date(b.getFullYear(),b.getMonth()+Number(d.mo),1);S.cal=d.mo==='0'||ymd(n).slice(0,7)===ymd(TODAY).slice(0,7)?null:ymd(n);save();still(renderCal);return}
 if(d.bell){S.rem[d.bell]=!S.rem[d.bell];save();still(renderCal);toast(S.rem[d.bell]?_('Reminder on'):_('Reminder off'));return}
 if(d.close){closeD();return}
 if(d.dsave){const f=findI(d.dsave);if(f){snap();if(mod('#dx'))f.it.x=$('#dx').value.trim()||f.it.x;if(mod('#dd'))f.it.d=$('#dd').value;if(mod('#dt'))f.it.t=$('#dt').value;if(mod('#dap')){const v=$('#dap').value.trim();const k=Object.keys(APPS).find(k=>fold(appName(k))===fold(v));f.it.app=v?(k||v):'none';if(!mod('#ddom')&&fold($('#dap').defaultValue)!==fold(v))f.it.dom=''}if(mod('#ddom')){const dm=$('#ddom').value.trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'');f.it.dom=/^[a-z0-9.-]+\.[a-z]{2,}$/.test(dm)?dm:''}if(f.it.t==='note')f.it.done=false;tidy();save();render();openItem(d.dsave);toast(_('Saved'),1)}return}
 if(d.del){const f=findI(d.del);if(f){snap();f.b.items=f.b.items.filter(i=>i.id!==d.del);(f.b.kids||[]).forEach(k=>{if(k.from===d.del)delete k.from});tidy();save();closeD();render();toast(_('Deleted: {x}',{x:f.it.x}),1)}return}
 if(d.mt){mtab=d.mt;bEdit=null;renderSet();if(mtab==='boards')loadBoards();return}
 if(d.mclose){closeSet();return}
 if(d.lv){S.level=d.lv;$('#pop').hidden=true;closeD();save();render();return}
 if(d.icons){S.icons=S.icons===false;save();render();pvShow();t.classList.toggle('on',S.icons);t.setAttribute('aria-pressed',S.icons);return}
 if(d.dback){trail.pop();show(trail.pop());return}
 if(e.target.closest('[contenteditable]'))return;
 if(d.open){openItem(d.open);return}
 if(d.info)show(d.info);
});
$('#scrim').addEventListener('click',e=>{if(e.target.id==='scrim')closeSet()});
document.addEventListener('keydown',e=>{if($('#pvw')&&/^Arrow(Left|Right)$/.test(e.key)){pvI+=e.key==='ArrowLeft'?-1:1;pvShow();return}if(e.key==='Escape'){document.body.classList.remove('nav');if(!$('#pop').hidden)$('#pop').hidden=true;else if($('#scrim').classList.contains('on'))closeSet();else closeD()}});
// Some designs show titles in another form (Mono: /lowercase). While renaming, the real one stands there.
document.addEventListener('focusin',e=>{const h=e.target.closest&&e.target.closest('[data-rn]'),b=h&&findB(page(),h.dataset.rn);if(b&&h.textContent!==b.title)h.textContent=b.title});
document.addEventListener('focusout',e=>{const h=e.target.closest&&e.target.closest('[data-rn]');if(!h)return;const b=findB(page(),h.dataset.rn),v=h.textContent.replace(/\s+/g,' ').trim();if(!b)return;if(v&&v!==b.title){snap();b.title=v;save();toast(_('Branch renamed'),1);later(render)}else h.innerHTML=head(theme(),b.title)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.closest&&e.target.closest('[data-rn]')){e.preventDefault();e.target.blur()}});
// Keyboard: Enter opens what a click would open, and Tab stays inside an open window.
document.addEventListener('keydown',e=>{
 if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[tabindex][data-open],[tabindex][data-info]')&&!e.target.matches('button')){e.preventDefault();e.target.click();return}
 const m=e.key==='Tab'&&($('#ask')||$('#tour')||$('#scrim.on .modal'));if(!m)return;
 const l=[...m.querySelectorAll('button,input,select')].filter(x=>!x.disabled&&x.getClientRects().length),i=l.indexOf(document.activeElement),n=i+(e.shiftKey?-1:1);
 if(l.length&&(i<0||!l[n])){e.preventDefault();l[i<0&&!e.shiftKey?0:(n+l.length)%l.length].focus()}
},true);
$('#menu').onclick=()=>{if(innerWidth<=860){document.body.classList.toggle('nav');return}const l=$('#main').getBoundingClientRect().left;S.side=S.side===false;save();applyTheme();const c=cams[S.page];if(S.view==='tree'&&c){c.x+=l-$('#main').getBoundingClientRect().left;setCam()}};
$('#doneB').onclick=()=>{S.done=!S.done;save();render()};
$('#side').addEventListener('click',e=>{if(e.target===e.currentTarget)document.body.classList.remove('nav')});
$('#gear').onclick=()=>openSet();
$('#lvl').onclick=e=>{e.stopPropagation();const p=$('#pop');if(!p.hidden){p.hidden=true;return}
 p.innerHTML=Object.entries(LV).map(([k,[n,x]])=>`<button class="opt ${S.level===k?'on':''}" data-lv="${k}"><b>${_(n)}</b><span>${_(x)}</span></button>`).join('');p.hidden=false;
 const r=$('#lvl').getBoundingClientRect();p.style.top=r.bottom+6+'px';p.style.left=Math.max(8,Math.min(innerWidth-298,r.right-290))+'px'};
document.addEventListener('click',e=>{if(!e.target.closest('#pop'))$('#pop').hidden=true});
$('#pilot').onclick=()=>{S.pilot=!S.pilot;save();renderTop();toast($('#pilot').title)};
let exT,late=false;
// While the user types into the board, a redraw waits until they are done.
const typing=()=>!!document.activeElement?.closest('#main input:not(#tq),#main [contenteditable]');
document.addEventListener('focusout',()=>setTimeout(()=>{if(late&&!typing()){late=false;later(render)}}));
function external(d){
 if(!d||!d.pages)return;
 BAD='';
 clearTimeout(exT);if($('.vp.drag')||pressed()){exT=setTimeout(()=>external(d),100);return} // redrawing now would cut the drag or the click short
 // The AI wrote before our pending edit was saved: its board wins, and the edit is made again on it.
 const moved=d._f!==S._f;if(moved){undo=[];cams={};closeD()}
 const lost=dirty&&!moved;if(dirty){clearTimeout(svT);svN++;dirty=false;if(moved)BR.save(JSON.parse(JSON.stringify(S))).catch(console.warn)} // still belongs to the board that was open
 const prev=S.lastAI&&S.lastAI.at,keep={view:S.view,cal:S.cal,page:S.page};
 // What the window looks like is the user's: a click made at the same moment is kept.
 if(lost)for(const k of UIK)if(JSON.stringify(S[k])!==SY[k])keep[k]=S[k];
 const base=JSON.parse(BASE);
 if(undo.length&&JSON.stringify(base[0])!==JSON.stringify(d.pages)){undo=[];$('#tu')?.remove()} // going back would also erase what the AI has just written
 sync(d);
 const left=lost?redo(base,S,d):0;
 const foc=!moved&&d.focus&&(!S.focus||d.focus.at>S.focus.at)?d.focus:null,go=!moved&&d.goto&&(!S.goto||d.goto.at>S.goto.at)?d.goto:null;
 const shape=()=>{const l=[];S.pages.forEach(p=>walk(p.br,b=>l.push(b.id)));return l.join()},sh=shape();
 S=Object.assign(d,keep);
 // Branches came or went while the page was still at its first fit: fit it again.
 if(cams[S.page]?.auto&&shape()!==sh)delete cams[S.page];
 if(foc){S.page=foc.page;S.view='tree'}
 if(go&&go.view!==S.view){S.view=go.view;closeD()}
 if(!S.pages.some(p=>p.id===S.page))S.page=S.pages[0]?.id||null;
 if(typing())late=true;else render();
 loadBoards();if(RO()&&trail.length)show(trail.pop());
 if(foc&&foc.b)focusB(foc.b);
 if(!moved&&S.lastAI&&S.lastAI.at!==prev){if(S.lastAI.id)flash(S.lastAI.id);const l=S.log[0];if(l)toast(who(l.by)+': '+logTx(l))}
 if(lost)save();
 if(left)toast(_('Your AI wrote at the same moment, so your last change was not saved. Please do it again.'))
}
document.fonts?.addEventListener('loadingdone',()=>{if(S&&S.view==='tree'){if(cams[S.page]?.auto)fit();wires()}}); // other widths: fit again, unless the user has moved the tree
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(S.view==='tree')wires()},120)});
document.addEventListener('click',e=>{if(e.target.id==='addBr'){snap();const p=page();const nb={id:nid(),title:_('New branch'),tag:'',items:[]};p.br.push(nb);save();render();setTimeout(()=>{focusB(nb.id);const h=document.querySelector(`[data-rn="${nb.id}"]`);if(h){h.focus();document.getSelection().selectAllChildren(h)}},60)}if(e.target.id==='undoB')back()});
function start(){
 S=null;
 if(BR&&INIT&&INIT.pages)S=INIT;
 if(!S&&!PV&&!BR){try{const r=localStorage.getItem(KEY);if(r)S=JSON.parse(r)}catch(e){}}
 if(!S||!S.pages)S=Object.assign(blank(),PV?{pages:seed(),page:'yt'}:{});
 BAD=BR&&INIT&&INIT._bad||'';sync(S);
 render();
 if(PV){parent.postMessage('pv-ready','*');return}
 if(BR){if(!INIT||!INIT.pages)save();BR.onChange(external);loadBoards();checkAsk();
  BR.onApp(()=>{checkAsk();appInfo()});
  BR.themes.onChange(async()=>{const had=ALL().map(t=>t.id);await loadThemes();const i=ALL().findIndex(t=>!had.includes(t.id));if(i>=0)pvI=i;render();if($('#pvw'))pvShow(true)});
  if(!TOURED)tour()}
}
// Past midnight, "today" moves on by itself.
setInterval(()=>{if(S&&+day0()!==+TODAY&&!typing())render()},3e4);
// Drag a tab to another place.
let dragT='';const T$=$('#tabs');
T$.addEventListener('dragstart',e=>{const t=e.target.closest('.tab');if(!t)return;dragT=t.dataset.view;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragT);t.classList.add('drg')});
T$.addEventListener('dragover',e=>{if(!dragT)return;e.preventDefault();const t=e.target.closest('.tab');T$.querySelectorAll('.tab').forEach(x=>x.classList.toggle('drop',x===t&&x.dataset.view!==dragT))});
T$.addEventListener('drop',e=>{e.preventDefault();const t=e.target.closest('.tab');if(dragT&&t&&t.dataset.view!==dragT)moveTab(dragT,tabList().findIndex(v=>v[0]===t.dataset.view))});
T$.addEventListener('dragend',()=>{dragT='';renderTop()});
setLang('en');if(PV&&window.ARK_LANG)setLang(window.ARK_LANG.lang,window.ARK_LANG.dict);
const boot=()=>start();
if(BR)Promise.all([BR.load(),appInfo(),loadThemes()]).then(([b])=>{INIT=b;boot()}).catch(e=>{console.error(e);boot()});else boot();
}
