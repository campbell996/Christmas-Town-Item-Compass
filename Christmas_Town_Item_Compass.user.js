// ==UserScript==
// @name         Christmas Town Item Compass
// @namespace    BFTD.ChristmasTownItemCompass
// @version      1.5.9
// @description  Christmas Town item compass, inventory, alerts and inline puzzle hints.
// @author       BFTD
// @match        https://www.torn.com/*
// @match        https://torn.com/*
// @grant        GM_xmlhttpRequest
// @connect      script.google.com
// @connect      script.googleusercontent.com
// @downloadURL  https://raw.githubusercontent.com/campbell996/Christmas-Town-Item-Compass/refs/heads/main/Christmas_Town_Item_Compass.user.js
// @updateURL    https://raw.githubusercontent.com/campbell996/Christmas-Town-Item-Compass/refs/heads/main/Christmas_Town_Item_Compass.user.js
// ==/UserScript==
(function christmasTownLauncher() {
 'use strict';
 // Independent native launcher. This stage needs only the document and timers:
 // no GM/PDA bridge, game data, feature state, CSS, storage or network.
 var VERSION='1.5.9',ID='bftd-ct-v159',STORE='bftd-ct-inline-v110';
 var runtimeKey='__BFTD_CT_COMPASS_V159__',launcherKey=runtimeKey+'_LAUNCHER';
 var state={panel:null,engine:null,phase:'waiting for Christmas Town',queued:false,engineQueued:false,observer:null,target:null,notice:null,failed:false};
 try{if(window[launcherKey])return;window[launcherKey]=state;}catch(_){}
 function tornPageLocation(){
  // Start with the very same location access as the working standalone PDA probe.
  var readers=[function(){return location;},function(){return window.location;},function(){return document.location;},function(){return new URL(document.URL);}];
  for(var i=0;i<readers.length;i++){try{var loc=readers[i]();if(loc&&/^(?:www\.)?torn\.com$/i.test(String(loc.hostname||'')))return loc;}catch(_){}}
  return null;
 }
 function gameRoot(){return document.getElementById('christmastownroot');}
 function routeMatches(){
  var loc=tornPageLocation();if(!loc)return false;
  try{
   if(/(?:^|\/)christmas_town\.php\/?$/i.test(String(loc.pathname||'')))return true;
   var root=gameRoot(),wrap=root&&root.querySelector('#ct-wrap,.ct-wrap');
   if(!wrap||!wrap.isConnected)return false;
   var rect=wrap.getBoundingClientRect(),style=getComputedStyle(wrap);
   return rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden';
  }catch(_){return false;}
 }
 function isMobileOrPdaView(){
  try{
   if(/(torn\s*pda|tornpda|android|iphone|ipad|ipod|mobile|phone|wv\))/i.test(String(navigator.userAgent||'')))return true;
   var width=Math.max(Number(window.innerWidth||0),Number(document.documentElement&&document.documentElement.clientWidth||0),Number(document.body&&document.body.clientWidth||0),0);
   return width>0&&width<=820;
  }catch(_){return false;}
 }
 function isVisible(el){
  try{
   if(!el||!el.isConnected)return false;
   var rect=el.getBoundingClientRect(),style=getComputedStyle(el);
   return rect.width>0&&rect.height>0&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0;
  }catch(_){return false;}
 }
 function nativePanelPoint(){
  var root=gameRoot(),wrap=(root&&root.querySelector('#ct-wrap,.ct-wrap'))||document.querySelector('#ct-wrap,.ct-wrap');
  var point=wrap&&wrap.parentElement?{host:wrap.parentElement,anchor:wrap}:root&&root.parentElement?{host:root.parentElement,anchor:root}:null;
  // Prefer the confirmed desktop position on both platforms. If PDA's native
  // wrapper is hidden, mount temporarily into the visible native content flow.
  if(point&&(!isMobileOrPdaView()||isVisible(point.host)))return point;
  var host=document.querySelector('#mainContainer, #mainContainerWrapper, .content-wrapper, main');
  if(!host||isMobileOrPdaView()&&!isVisible(host))host=document.body;
  return host?{host:host,anchor:host.firstElementChild}:null;
 }
 function mountNativePanel(panel){
  if(!routeMatches()||!document.body){panel.hidden=true;return false;}
  var point=nativePanelPoint();if(!point)return false;
  panel.hidden=false;
  if(panel.parentElement!==point.host||(point.anchor!==panel&&panel.nextElementSibling!==point.anchor))point.host.insertBefore(panel,point.anchor||null);
  return true;
 }
 function ensureLauncher(){
  if(!routeMatches()||!document.body)return null;
  if(!state.panel){
   var panel=document.getElementById(ID+'-panel')||document.createElement('section');
   panel.id=ID+'-panel';panel.setAttribute('aria-label','Christmas Town compass settings');
   panel.style.cssText='display:block!important;visibility:visible!important;opacity:1!important;box-sizing:border-box;width:100%;max-width:100%;min-width:0;position:relative;clear:both;flex-shrink:0;margin:6px 0 9px;padding:8px 10px;background:#1b2630;border:1px solid #536d7c;border-radius:7px;color:#e8f4fb;font:12px Arial,sans-serif';
   panel.textContent='Christmas Town Item Compass v'+VERSION+' — loading…';state.panel=panel;
  }
  mountNativePanel(state.panel);
  return state.panel;
 }
 function removeNode(node){if(node&&node.parentElement)node.parentElement.removeChild(node);}
 function diagnosticError(error){return String(error&&error.message||error||'Unknown error').replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,160);}
 function statusBanner(text){
  if(!document.body)return;
  var node=state.notice;
  if(!node){
   node=document.createElement('div');node.id=ID+'-launcher-notice';
   node.style.cssText='position:fixed!important;top:38%!important;left:8px!important;right:8px!important;z-index:2147483647!important;display:block!important;visibility:visible!important;opacity:1!important;padding:12px!important;border:2px solid white!important;border-radius:6px!important;background:#24465e!important;color:#fff!important;font:bold 12px Arial!important';
   state.notice=node;
  }
  if(node.textContent!==text)node.textContent=text;
  if(!node.isConnected)document.body.appendChild(node);
 }
 function syncStatus(){
  if(!routeMatches()){removeNode(state.notice);return;}
  if(state.failed)statusBanner('Christmas Town Item Compass v'+VERSION+' — '+state.phase+' · Screenshot this message.');
  else removeNode(state.notice);
 }
 function fail(error){
  state.failed=true;state.phase='startup failed: '+diagnosticError(error);
  try{if(state.panel)state.panel.textContent='Christmas Town Item Compass v'+VERSION+' — '+state.phase;syncStatus();}catch(_){}
  try{console.warn('[Christmas Town Item Compass]',state.phase);}catch(_){}
 }
 function beginFeatureEngine(){
  state.engineQueued=false;
  if(!routeMatches()||!document.body||!document.head||!document.documentElement||state.engine||state.failed)return;
  try{
   state.phase='starting feature engine';syncStatus();
   // A separate callback, after the launcher has been inserted into the native DOM.
   state.engine=createChristmasTownEngine();
   state.engine.start();
   var runtime=window[runtimeKey];
   state.phase=runtime&&runtime.ready?'ready':runtime&&runtime.phase||'engine initialized';
   if(runtime&&runtime.phase==='startup error'){state.failed=true;state.phase='startup failed: '+(runtime.issues.Startup||'feature initialization');}
   syncStatus();
  }catch(e){fail(e);}
 }
 function createLauncherButton(){
  if(!ensureLauncher())return;
  if(state.engine&&!state.failed){
   state.engine.start();var runtime=window[runtimeKey];if(runtime&&runtime.ready)state.phase='ready';
  }else if(!state.engineQueued&&!state.failed&&document.head&&document.documentElement){
   state.phase='launcher mounted';state.engineQueued=true;setTimeout(beginFeatureEngine,0);
  }
 }
 function removeLauncherButton(){if(state.panel){state.panel.hidden=true;removeNode(state.panel);}}
 function syncLauncherButtonVisibility(){
  try{
   if(routeMatches())createLauncherButton();else removeLauncherButton();
   syncStatus();
  }catch(e){fail(e);}
 }
 // RWPH v1.1.676 launcher lifecycle: coalesced native DOM navigation observer,
 // platform-ready, normal page events and the same bounded retry sequence.
 function scheduleLauncherSync(){
  if(state.queued)return;
  state.queued=true;
  setTimeout(function(){state.queued=false;installLauncherNavObserver();syncLauncherButtonVisibility();},120);
 }
 function installLauncherNavObserver(){
  var target=document.documentElement||document.body;
  if(!target||state.target===target&&state.observer)return;
  try{
   if(state.observer)state.observer.disconnect();
   state.observer=new MutationObserver(function(records){
    if(!routeMatches()){if(state.panel&&state.panel.isConnected)scheduleLauncherSync();return;}
    var panel=state.panel,point=nativePanelPoint();
    if(!panel||!panel.isConnected||!point||panel.parentElement!==point.host||(point.anchor!==panel&&panel.nextElementSibling!==point.anchor)){scheduleLauncherSync();return;}
    for(var i=0;i<records.length;i++){var r=records[i];if(r.type==='attributes'&&(r.target===point.anchor||r.target===point.host)){scheduleLauncherSync();return;}}
   });
   state.observer.observe(target,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-hidden','title','aria-label','href','style','data-tooltip','data-original-title']});state.target=target;
  }catch(_){state.observer=null;state.target=null;}
 }
 function onReady(){installLauncherNavObserver();syncLauncherButtonVisibility();}
 try{console.info('[Christmas Town Item Compass] v'+VERSION+' injected');}catch(_){}
 installLauncherNavObserver();
 syncLauncherButtonVisibility();
 ['DOMContentLoaded','flutterInAppWebViewPlatformReady'].forEach(function(event){document.addEventListener(event,onReady);});
 ['resize','pageshow','hashchange','popstate','focus','load'].forEach(function(event){window.addEventListener(event,scheduleLauncherSync);});
 try{var ready=window.__PDA_platformReadyPromise;if(ready&&typeof ready.then==='function')ready.then(scheduleLauncherSync,function(){});}catch(_){}
 [250,750,1500,3000,6000,10000].forEach(function(delay){setTimeout(onReady,delay);});
 // All Christmas Town features live below this boundary. No feature code runs
 // until the launcher has established the actual route and DOM shell.
 function createChristmasTownEngine(){
 let pageWindow=window;
 // PDA injects into the document's own JS world. Do not depend on a GM
 // optional manager page-world helper or on the bridge being defined at injection time.
 function detectPDA(){
  try{if(/torn\s*pda|tornpda|android|iphone|ipad|ipod|\bmobile\b|\bwv\b/i.test(String(navigator.userAgent||'')))return true;}catch(_){}
  try{if(typeof PDA_httpGet==='function'||typeof window.PDA_httpGet==='function'||(window.flutter_inappwebview&&typeof window.flutter_inappwebview.callHandler==='function')||window.__PDA_platformReadyPromise)return true;}catch(_){}
  try{return typeof GM_info!=='undefined'&&GM_info&&/pda/i.test(String(GM_info.scriptHandler||''));}catch(_){return false;}
 }
 if(!detectPDA())try{if(typeof unsafeWindow!=='undefined'&&unsafeWindow)pageWindow=unsafeWindow;else if(document.defaultView)pageWindow=document.defaultView;}catch(_){}
 const runtime={version:VERSION,phase:'waiting for page',ready:false,issues:{},suspended:false};
 try{window[runtimeKey]=runtime;}catch(_){}
 let isPDA=!!detectPDA(),lastPDAInteraction=0,started=false,bootNotice=null,diagnosticsNode=null;
 let recoverPanel=null;
 const onRoute=()=>routeMatches();
 const defer=fn=>Promise.resolve().then(fn);
 const fromEntries=entries=>{const result={};for(const pair of entries)Object.defineProperty(result,pair[0],{value:pair[1],writable:true,enumerable:true,configurable:true});return result;};
 const clearChildren=el=>{while(el.firstChild)el.removeChild(el.firstChild);};
 function updateDiagnostics(){
  if(!diagnosticsNode)return;
  const summary=['Version: '+VERSION,'Runtime: '+(isPDA?'Torn PDA':'Browser'),'Startup: '+runtime.phase,'Page visible: '+(!document.hidden&&!runtime.suspended),'Browser focus: '+(typeof document.hasFocus==='function'&&document.hasFocus()),'Map mounted: '+!!document.querySelector('#christmastownroot'),'Item layer: '+!!document.querySelector('.items-layer'),'Inventory identity: '+(document.querySelector('#torn-user')?'present':'not detected'),'Network transport: '+(typeof PDA_httpGet==='function'?'PDA HTTP':typeof GM_xmlhttpRequest==='function'?'GM HTTP':'browser fetch')];
  for(const [name,info] of Object.entries(runtime.issues))summary.push(name+': '+info);
  diagnosticsNode.value=summary.join('\n');
 }
 function reportIssue(name,error){
  const description=String(error&&error.message||error||'Unknown error').replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,160);
  if(runtime.issues[name]!==description){runtime.issues[name]=description;try{console.warn('[Christmas Town Item Compass]',name,description);}catch(_){}}
  updateDiagnostics();
 }
 function safeTask(name,fn){
  try{const output=fn();if(output&&typeof output.catch==='function')output.catch(e=>reportIssue(name,e));return output;}
  catch(e){reportIssue(name,e);}
 }
 function showBootNotice(text){
  if(!document.body)return;
  if(!bootNotice||!bootNotice.isConnected){bootNotice=document.createElement('div');bootNotice.id=ID+'-startup';bootNotice.style.cssText='position:fixed;top:10px;left:8px;right:8px;z-index:2147483000;padding:12px;background:#243a49;color:#e8f7ff;border:1px solid #6e8b9d;border-radius:7px;font:13px Arial;overflow-wrap:anywhere;';document.body.appendChild(bootNotice);}
  bootNotice.textContent=text;
 }
 // Install a passive observer before Torn's app captures fetch. The callback
 // is assigned only after all feature state exists; no requests are initiated.
 let responseHandler=null,fetchObserverInstalled=false;
 function installResponseObserver(){
  if(fetchObserverInstalled)return;
  let nativeFetch;
  try{nativeFetch=pageWindow.fetch;}catch(e){reportIssue('Game response bridge',e);return;}
  if(typeof nativeFetch!=='function')return;
  const observer=function(...args){
   const responsePromise=Reflect.apply(nativeFetch,this,args);
   if(responseHandler&&onRoute())safeTask('Game response bridge',()=>responseHandler(args,responsePromise));
   return responsePromise;
  };
  try{pageWindow.fetch=observer;fetchObserverInstalled=true;}catch(e){reportIssue('Game response bridge',e);}
 }
 function start(){
  if(!onRoute())return;
  if(started){safeTask('Game response bridge',installResponseObserver);if(runtime.ready&&recoverPanel)safeTask('Panel recovery',recoverPanel);return;}
  if(!document.body||!document.documentElement||!document.head){setTimeout(start,100);return;}
  started=true;isPDA=isPDA||!!detectPDA();runtime.phase='building settings';
  try{ensureLauncher();initialize();}
  catch(error){runtime.phase='startup error';reportIssue('Startup',error);const p=ensureLauncher();if(p)p.textContent='Christmas Town Item Compass '+VERSION+' — startup failed: '+runtime.issues.Startup;showBootNotice('Christmas Town Item Compass '+VERSION+' could not finish loading: '+runtime.issues.Startup+' · Screenshot this message and send it to the script author.');}
 }
 // The visible shell is already mounted; bridge setup is optional.
 safeTask('Game response bridge',installResponseObserver);
 function initialize(){
 const offSeasonTest=/(?:^|[?&])ct_compass_test=1(?:&|$)/.test(String(tornPageLocation()?.search||''));
 const trackPDAInteraction=e=>{
  if(!e.isTrusted||document.hidden||document.visibilityState==='hidden'||runtime.suspended||!onRoute())return;
  isPDA=isPDA||detectPDA();if(!isPDA)return;
  const now=Date.now(),wasIdle=!lastPDAInteraction||now-lastPDAInteraction>=60000;
  lastPDAInteraction=now;
  if(wasIdle&&runtime.ready)defer(()=>{safeTask('Compass',scan);safeTask('NPC rings',markNPCs);safeTask('Chest',updateAutoChest);safeTask('Minigames',refreshMiniGame);safeTask('Prices',maybeRefreshCatalog);});
 };
 for(const event of ['pointerdown','pointerup','touchstart','touchmove','touchend','keydown','click','wheel'])document.addEventListener(event,trackPDAInteraction,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){lastPDAInteraction=0;runtime.suspended=true;}else{runtime.suspended=false;if(runtime.ready)safeTask('Panel',mountPanel);}});
 window.addEventListener('blur',()=>{if(!isPDA)lastPDAInteraction=0;});
 window.addEventListener('pagehide',()=>{lastPDAInteraction=0;runtime.suspended=true;});
 window.addEventListener('pageshow',()=>{runtime.suspended=false;if(runtime.ready){safeTask('Panel',mountPanel);safeTask('Compass',scan);}});
 const defs={
  gift:['Mystery gift','#05ff00'],bronzeChest:['Bronze chest','#fb7601'],
  silverChest:['Silver chest','#383838'],goldChest:['Gold chest','#fbd700'],
  comboChest:['Combination chest','#fc01ac'],bronzeKey:['Bronze key','#f99901'],
  silverKey:['Silver key','#7a7776'],goldKey:['Gold key','#f9ff01']
 };
 const keys=Object.keys(defs);
 const defaultItemSounds={gift:'sparkle',bronzeChest:'treasure',silverChest:'bubble',goldChest:'beacon',comboChest:'sci-fi',bronzeKey:'triple',silverKey:'wood',goldKey:'coin'};
 const defaults={colors:fromEntries(keys.map(k=>[k,defs[k][1]])),filters:{gift:true,bronzeChest:true,silverChest:true,goldChest:true,comboChest:true,bronzeKey:true,silverKey:true,goldKey:true},ringSize:5,enabled:true,soundEnabled:true,soundVolume:100,soundPreset:"classic",itemSounds:{...defaultItemSounds},open:false};
 let stored={};try{stored=JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){ }
 const oldDefaultColors={gift:'#ff63c3',bronzeChest:'#d68b46',silverChest:'#d7e3f3',goldChest:'#ffd044',comboChest:'#a578ff',bronzeKey:'#ff965b',silverKey:'#7ec4ef',goldKey:'#ffef72'};
 const migratedColors={...stored.colors};
 if(!stored.screenshotColorDefaultsApplied){for(const key of keys){if(!migratedColors[key]||migratedColors[key].toLowerCase()===oldDefaultColors[key])migratedColors[key]=defs[key][1];}}
 const previousScreenshotColors={"gift": "#06ff00", "bronzeChest": "#fd7501", "silverChest": "#393738", "goldChest": "#fed600", "comboChest": "#fd00ae", "bronzeKey": "#fe9601", "silverKey": "#7a7778", "goldKey": "#faff01"};
 if(!stored.highlightDefaults157){for(const key of keys){if(typeof migratedColors[key]==='string'&&migratedColors[key].toLowerCase()===previousScreenshotColors[key])migratedColors[key]=defs[key][1];}}
 delete migratedColors.compass;
 // Classic ding was the previous default; non-default selections remain untouched.
 const migratedSounds=fromEntries(keys.map(key=>{
  const saved=stored.itemSounds&&stored.itemSounds[key];
  if(typeof saved==='string'&&(stored.soundDefaults158||saved!=='classic'))return [key,saved];
  if(!saved&&typeof stored.soundPreset==='string'&&stored.soundPreset!=='classic')return [key,stored.soundPreset];
  return [key,defaultItemSounds[key]];
 }));
 const settings={...defaults,...stored,colors:{...defaults.colors,...migratedColors},filters:{...defaults.filters,...(stored.filters||{})},itemSounds:migratedSounds,soundDefaults158:true,screenshotColorDefaultsApplied:true,highlightDefaults157:true};
 try{localStorage.setItem(STORE,JSON.stringify(settings));}catch(_){}
 function persist(){try{localStorage.setItem(STORE,JSON.stringify(settings));}catch(_){ }}
 const css=document.createElement('style');css.id=ID+'-style';css.textContent=`
 #${ID}-panel{box-sizing:border-box;width:100%;margin:6px 0 9px;background:var(--ct-theme-panel,var(--ct-panel-bg,#1b2630));color:var(--ct-theme-text,#e8f4fb);border:1px solid var(--ct-theme-border,#536d7c);border-radius:7px;font:12px Arial,system-ui,sans-serif;overflow:hidden;clear:both}
 #${ID}-panel[hidden]{display:none!important}
 #${ID}-panel[data-pda-mount]:not([hidden]){display:block!important;visibility:visible!important;opacity:1!important;position:relative!important;inset:auto!important;float:none!important;min-width:0!important;max-width:100%!important;flex:0 0 auto;order:0}
 #${ID}-panel *{box-sizing:border-box}
 @media(max-width:600px){#${ID}-panel{min-width:0;max-width:100%}#${ID}-panel .bftd-top{gap:5px;padding:7px;flex-wrap:wrap}#${ID}-panel .bftd-top strong{white-space:normal;width:100%}#${ID}-panel .cti-table-wrap{max-width:100%;-webkit-overflow-scrolling:touch}#${ID}-panel .cti-controls{max-width:100%;overflow-wrap:anywhere}#${ID}-panel button{min-height:32px}}
 #${ID}-panel button{font:inherit;cursor:pointer;border:1px solid var(--ct-theme-border,#547187);border-radius:5px;color:var(--ct-theme-text,#ecf7ff);background:var(--ct-theme-button,#2b4456);padding:5px 9px}
 #${ID}-panel button:focus-visible,#${ID}-panel input:focus-visible,#${ID}-panel select:focus-visible{outline:2px solid var(--ct-theme-accent,#8bddff);outline-offset:1px}
 #${ID}-panel .bftd-top{display:flex;align-items:center;gap:8px;padding:8px 10px;min-height:34px;flex-wrap:wrap}
 #${ID}-panel .bftd-top strong{font-size:13px;white-space:nowrap;flex:1 1 auto}
 #${ID}-panel .bftd-body{border-top:1px solid var(--ct-theme-border,#445b69);padding:10px;display:none}
 #${ID}-panel.bftd-open .bftd-body{display:block}
 #${ID}-panel .bftd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:8px 0 12px}
 #${ID}-panel label.bftd-color{background:var(--ct-theme-surface,#263a49);border:1px solid var(--ct-theme-border,#3e5263);border-radius:5px;padding:5px 7px;display:flex;align-items:center;justify-content:space-between;gap:7px;min-height:33px}
 #${ID}-panel input[type=color]{appearance:auto;border:0;background:transparent;padding:0;width:38px;height:27px;cursor:pointer;flex-shrink:0}
 #${ID}-panel .bftd-item-setting{background:var(--ct-theme-surface,#223340);border:1px solid var(--ct-theme-border,#3e5263);border-radius:6px;padding:5px;min-width:0}
 #${ID}-panel .bftd-item-setting label.bftd-color{border:0;background:transparent;padding:3px 3px 6px}
 #${ID}-panel .bftd-item-sound{display:block;width:100%;padding:7px 5px!important;text-align:left;font-weight:600}
 #${ID}-panel .bftd-sound-list{display:none;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;padding:7px 2px 3px}
 #${ID}-panel .bftd-item-setting.bftd-sound-open{grid-column:1/-1}
 #${ID}-panel .bftd-item-setting.bftd-sound-open .bftd-sound-list{display:grid}
 #${ID}-panel .bftd-sound-card{min-width:0;background:var(--ct-theme-surface,#294152);border:1px solid var(--ct-theme-border,#45647a);border-radius:5px;display:flex;align-items:center;gap:5px;padding:5px}
 #${ID}-panel .bftd-sound-card.bftd-selected{border-color:#83d9a2;background:#254b47}
 #${ID}-panel .bftd-sound-title{flex:1;min-width:0;overflow-wrap:anywhere;font-size:11px}
 #${ID}-panel .bftd-sound-card button{min-width:30px;min-height:30px;padding:4px!important;font-size:16px;font-weight:700}
 #${ID}-panel .bftd-sound-card button.bftd-selected-btn{color:#a9ffbd;border-color:#6ccf9a}
 #${ID}-panel .bftd-filters{display:flex;gap:7px;flex-wrap:wrap}
 #${ID}-panel .bftd-filters label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
 #${ID}-panel .bftd-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}
 #${ID}-panel select{background:var(--ct-theme-surface,#263a49);color:var(--ct-theme-text,#e8f4fb);border:1px solid var(--ct-theme-border,#547187);border-radius:5px;padding:6px;max-width:220px}
 #${ID}-panel .cti-drawer{display:none;border-top:1px solid var(--ct-theme-border,#445b69);padding:11px;background:var(--ct-theme-panel,#1c2a35);line-height:1.5}
 #${ID}-panel.cti-open .cti-drawer{display:block}
 #${ID}-panel .cti-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px;margin:9px 0}
 #${ID}-panel .cti-card{border:1px solid var(--ct-theme-border,#466378);border-radius:6px;background:var(--ct-theme-surface,#263b49);padding:9px}
 #${ID}-panel .cti-card b{font-size:17px;display:block;margin-top:4px}
 #${ID}-panel .cti-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0}
 #${ID}-panel .cti-controls input,#${ID}-panel .cti-controls select{max-width:230px;min-width:75px;background:var(--ct-theme-field,#253c4b);color:var(--ct-theme-text,#eff);border:1px solid var(--ct-theme-border,#547187);padding:6px;border-radius:5px}
 #${ID}-panel .cti-controls input[type=number]{width:95px}
 #${ID}-panel .cti-table-wrap{overflow:auto;max-height:320px;border:1px solid var(--ct-theme-border,#425c6c);border-radius:5px}
 #${ID}-panel .cti-table{border-collapse:collapse;width:100%;min-width:600px;font-size:12px}
 #${ID}-panel .cti-table th,#${ID}-panel .cti-table td{padding:7px 8px;text-align:left;border-bottom:1px solid var(--ct-theme-border,#405463);color:var(--ct-theme-text,#e6f0f5)}
 #${ID}-panel .cti-table th{position:sticky;top:0;background:var(--ct-theme-surface,#263b49)}
 #${ID}-panel .cti-muted{color:var(--ct-theme-muted,#b7d0dc);font-size:11px;line-height:1.5}
 #${ID}-panel .cti-alert{margin:7px 0;font-size:12px;color:#bfe7bf}
 #${ID}-panel .cti-alert[data-error=true]{color:#ffc6c6}
 #${ID}-panel .cti-heading{display:block;margin:12px 0 5px}
 #${ID}-panel .cti-clear-zone{border-top:1px solid var(--ct-theme-border,#445b69);padding-top:12px;margin-top:12px;display:flex;flex-direction:column;align-items:flex-start;gap:9px}
 #${ID}-panel .cti-clear-zone .cti-danger{border-color:#d47b7b;background:#5a2730;color:#fff}
 #${ID}-panel .cti-confirm{border:1px solid #b66b6b;border-radius:6px;padding:10px;background:#422832;width:100%}
 #${ID}-panel .cti-confirm[hidden]{display:none}
 #${ID}-panel .cti-confirm-actions{display:flex;gap:8px;margin-top:8px}
 #${ID}-panel .bftd-note{color:var(--ct-theme-muted,#afc4cf);margin:9px 0 0;line-height:1.4}
 #${ID}-compass{position:absolute;left:5px;top:4px;z-index:10002;pointer-events:none;width:43px;height:43px;display:none;align-items:center;justify-content:center;border:2px solid var(--bftd-compass-color,#ffffff);border-radius:50%;background:var(--ct-theme-panel,#101b27e8);box-shadow:0 2px 8px #0009;color:var(--bftd-compass-color,#ffffff)}
 #${ID}-compass .bftd-needle{display:block;width:28px;height:28px;transform:rotate(0deg);transition:transform .09s linear}
 #${ID}-compass svg{display:block;width:100%;height:100%}
 .items-layer .ct-item[data-bftd-ct-type]{--bftd-item-color:#ff63c3;--bftd-ring-offset:5px;}
 .items-layer .ct-item[data-bftd-ct-type]::after{content:""!important;display:block!important;position:absolute!important;inset:calc(-1 * var(--bftd-ring-offset))!important;box-sizing:border-box!important;border:3px solid var(--bftd-item-color)!important;border-radius:50%!important;box-shadow:0 0 8px 1px var(--bftd-item-color),inset 0 0 4px var(--bftd-item-color)!important;opacity:1!important;pointer-events:none!important;transform:none!important;animation:none!important;transition:none!important;z-index:3!important}
 .items-layer .ct-item[data-bftd-ct-nearest="true"]::after{border-width:4px!important;box-shadow:0 0 13px 2px var(--bftd-item-color)!important}
 `;
 (document.head||document.documentElement).appendChild(css);
 const panel=ensureLauncher();if(!panel)throw Error('Native page anchor missing');panel.style.cssText='';
 panel.innerHTML=`<div class="bftd-top"><strong>🎄 Christmas Town Item Compass</strong><button type="button" id="${ID}-inventory-toggle" aria-expanded="false">📦 Inventory ▾</button><button type="button" id="${ID}-map-shortcut" title="Toggle bigger map" aria-label="Toggle bigger map">🏞️ Bigger Map</button><button type="button" id="${ID}-toggle" aria-expanded="false">⚙ Settings ▾</button></div><div class="bftd-body"><div class="bftd-colour-settings"><h4>Highlight colours</h4><div class="bftd-grid" id="${ID}-colors"></div></div><div class="bftd-map-settings"><h4>Show item types</h4><div class="bftd-filters" id="${ID}-filters"></div><div class="bftd-actions"><label>Ring spacing <input type="range" min="2" max="12" step="1" id="${ID}-ringsize"> <span id="${ID}-sizevalue"></span>px</label><label><input type="checkbox" id="${ID}-enabled"> Show compass and rings</label><label><input type="checkbox" id="${ID}-sound"> Alert on new target</label><label>Sound volume <input type="range" min="0" max="100" step="5" id="${ID}-volume"> <span id="${ID}-volumevalue"></span>%</label><button type="button" id="${ID}-reset">Reset colours</button></div><p class="bftd-note">Scans all item layers already loaded on the active map, including off-screen elements. Does not reveal hidden or unloaded objects, make extra requests, or move/collect for you.</p></div></div>`;
 const compassArrowMarkup='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M 25 16 L 7 7 L 12 16 L 7 25 Z" fill="currentColor" stroke="#06141a" stroke-width="1.3"/></svg>';
 const compass=document.createElement('div');compass.id=ID+'-compass';compass.innerHTML='<div class="bftd-needle">'+compassArrowMarkup+'</div>';
 document.body.appendChild(compass);
 safeTask('Panel',mountPanel);
 const colorsBox=panel.querySelector('#'+ID+'-colors'),filtersBox=panel.querySelector('#'+ID+'-filters');
 const soundPresets=[
  ['classic','Classic ding'],['bell','Bell'],['double','Double ding'],
  ['triple','Triple chime'],['sparkle','Sparkle'],['coin','Coin pickup'],
  ['treasure','Treasure found'],['success','Success'],['magic','Magic twinkle'],
  ['arcade','Arcade'],['retro','8-bit pickup'],['powerup','Power up'],
  ['radar','Radar ping'],['sonar','Sonar'],['beacon','Beacon'],
  ['soft','Soft notification'],['glass','Glass tap'],['wood','Wood block'],
  ['pop','Pop'],['bubble','Bubble'],['laser','Laser'],
  ['sci-fi','Sci-fi chirp'],['alarm','Attention'],['fanfare','Mini fanfare']
 ];
 for(const key of keys)if(!soundPresets.some(([id])=>id===settings.itemSounds[key]))settings.itemSounds[key]=defaultItemSounds[key];
 persist();
 const soundRefreshers=[];
 for(const key of keys){
  const wrap=document.createElement('div');wrap.className='bftd-item-setting';
  const label=document.createElement('label');label.className='bftd-color';label.textContent=defs[key][0];
  const input=document.createElement('input');input.type='color';input.value=/^#[0-9a-fA-F]{6}$/.test(settings.colors[key])?settings.colors[key]:defs[key][1];input.dataset.color=key;input.setAttribute('aria-label',defs[key][0]+' color');
  label.append(input);wrap.append(label);
  const toggleSound=document.createElement('button');toggleSound.type='button';toggleSound.className='bftd-item-sound';toggleSound.setAttribute('aria-expanded','false');
  const soundGrid=document.createElement('div');soundGrid.className='bftd-sound-list';soundGrid.dataset.soundGrid=key;
  const updateLabel=()=>{const found=soundPresets.find(([id])=>id===settings.itemSounds[key]);toggleSound.textContent='♫ Alert sound: '+(found?found[1]:'Classic ding')+' ▾';};
  toggleSound.addEventListener('click',()=>{
   const expanding=!wrap.classList.contains('bftd-sound-open');
   colorsBox.querySelectorAll('.bftd-sound-open').forEach(el=>{el.classList.remove('bftd-sound-open');el.querySelector('.bftd-item-sound')?.setAttribute('aria-expanded','false');});
   wrap.classList.toggle('bftd-sound-open',expanding);toggleSound.setAttribute('aria-expanded',String(expanding));
  });
  for(const [id,name] of soundPresets){
   const card=document.createElement('div');card.className='bftd-sound-card';card.dataset.preset=id;
   const title=document.createElement('span');title.className='bftd-sound-title';title.textContent=name;
   const test=document.createElement('button');test.type='button';test.textContent='▶';test.title='Test '+name;test.setAttribute('aria-label','Test '+name);
   test.addEventListener('click',()=>previewSound(id));
   const choose=document.createElement('button');choose.type='button';choose.title='Select '+name;choose.setAttribute('aria-label','Select '+name);
   choose.addEventListener('click',()=>{settings.itemSounds[key]=id;persist();refreshSelections();updateLabel();});
   card.append(title,test,choose);soundGrid.append(card);
  }
  function refreshSelections(){for(const card of soundGrid.querySelectorAll('.bftd-sound-card')){
   const selected=card.dataset.preset===settings.itemSounds[key];card.classList.toggle('bftd-selected',selected);
   const btn=card.lastElementChild;btn.textContent=selected?'✓':'+';btn.classList.toggle('bftd-selected-btn',selected);
   btn.setAttribute('aria-pressed',String(selected));
  }}
  soundRefreshers.push(()=>{updateLabel();refreshSelections();});updateLabel();refreshSelections();wrap.append(toggleSound,soundGrid);colorsBox.append(wrap);
  input.addEventListener('input',()=>{settings.colors[key]=input.value;persist();applyColors();});
 }
 const resetSounds=document.createElement('button');resetSounds.type='button';resetSounds.className='bftd-reset-sounds';resetSounds.textContent='Reset alert sounds';
 resetSounds.addEventListener('click',()=>{settings.itemSounds={...defaultItemSounds};persist();for(const refresh of soundRefreshers)refresh();});
 colorsBox.parentElement.appendChild(resetSounds);
 for(const key of keys.filter(k=>k!=='compass')){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=settings.filters[key]!==false;input.dataset.filter=key;label.append(input,document.createTextNode(defs[key][0]));filtersBox.append(label);input.addEventListener('change',()=>{settings.filters[key]=input.checked;persist();scan();});}
 const runtimeDetails=document.createElement('details');runtimeDetails.style.cssText='margin:8px 0;max-width:100%';runtimeDetails.innerHTML='<summary>Compatibility diagnostics</summary><textarea readonly rows="8" aria-label="Compatibility diagnostics" style="width:100%;max-width:100%;font-size:12px;box-sizing:border-box"></textarea><button type="button">Refresh diagnostics</button>';panel.querySelector('.bftd-map-settings').appendChild(runtimeDetails);diagnosticsNode=runtimeDetails.querySelector('textarea');runtimeDetails.querySelector('button').addEventListener('click',updateDiagnostics);runtimeDetails.addEventListener('toggle',updateDiagnostics);
 const toggle=panel.querySelector('#'+ID+'-toggle');const size=panel.querySelector('#'+ID+'-ringsize'),sizeValue=panel.querySelector('#'+ID+'-sizevalue'),enabled=panel.querySelector('#'+ID+'-enabled');
 function openSettings(){panel.classList.toggle('bftd-open',!!settings.open);toggle.setAttribute('aria-expanded',String(!!settings.open));toggle.textContent=settings.open?'⚙ Settings ▴':'⚙ Settings ▾';}
 toggle.addEventListener('click',()=>{settings.open=!settings.open;persist();openSettings();});openSettings();
 size.value=String(settings.ringSize);sizeValue.textContent=String(settings.ringSize);
 size.addEventListener('input',()=>{settings.ringSize=Number(size.value);sizeValue.textContent=size.value;persist();applyColors();});
 enabled.checked=settings.enabled!==false;enabled.addEventListener('change',()=>{settings.enabled=enabled.checked;persist();scan();});
 const soundToggle=panel.querySelector('#'+ID+'-sound'),soundVolume=panel.querySelector('#'+ID+'-volume'),soundVolumeValue=panel.querySelector('#'+ID+'-volumevalue');
 soundToggle.checked=settings.soundEnabled!==false;soundToggle.addEventListener('change',()=>{settings.soundEnabled=soundToggle.checked;persist();});
 soundVolume.value=String(Math.max(0,Math.min(100,Number(settings.soundVolume) || 0)));soundVolumeValue.textContent=soundVolume.value;
 soundVolume.addEventListener('input',()=>{settings.soundVolume=Number(soundVolume.value);soundVolumeValue.textContent=soundVolume.value;persist();});
 panel.querySelector('#'+ID+'-reset').addEventListener('click',()=>{for(const key of keys){settings.colors[key]=defs[key][1];colorsBox.querySelector(`[data-color="${key}"]`).value=defs[key][1];}persist();applyColors();});
 // All sounds are generated locally with Web Audio. No requests or audio files.
 // Peak gain stays moderate even at 100% to avoid unexpectedly loud output.
 const patterns={
  classic:[[0,.34,880,1175,'sine',.85]],
  bell:[[0,.55,1047,1047,'sine',.8],[0,.3,2094,2094,'sine',.25]],
  double:[[0,.18,784,784,'sine',.8],[.22,.28,1175,1175,'sine',.85]],
  triple:[[0,.13,660,660,'sine',.8],[.16,.13,880,880,'sine',.8],[.32,.3,1320,1320,'sine',.85]],
  sparkle:[[0,.15,1175,1760,'sine',.7],[.1,.18,1568,2349,'sine',.55],[.23,.25,2093,2794,'sine',.45]],
  coin:[[0,.085,988,1319,'square',.32],[.08,.19,1319,1976,'square',.25]],
  treasure:[[0,.18,523,523,'triangle',.75],[.16,.18,659,659,'triangle',.75],[.32,.18,784,784,'triangle',.75],[.48,.48,1047,1047,'sine',.8]],
  success:[[0,.16,784,784,'sine',.8],[.16,.34,1175,1175,'sine',.85]],
  magic:[[0,.3,880,1400,'sine',.55],[.12,.27,1320,2000,'sine',.55],[.25,.34,1760,2600,'sine',.48]],
  arcade:[[0,.11,440,550,'square',.25],[.14,.11,660,784,'square',.25],[.28,.23,880,1175,'square',.25]],
  retro:[[0,.08,523,523,'square',.32],[.09,.08,784,784,'square',.32],[.18,.2,1047,1047,'square',.26]],
  powerup:[[0,.5,330,1320,'sawtooth',.21],[.23,.3,660,1760,'triangle',.36]],
  radar:[[0,.48,1400,1400,'sine',.7]],
  sonar:[[0,.7,900,650,'sine',.6],[0,.23,1800,1800,'sine',.23]],
  beacon:[[0,.14,800,800,'sine',.75],[.22,.14,800,800,'sine',.75],[.44,.24,1200,1200,'sine',.6]],
  soft:[[0,.4,660,740,'sine',.45]],
  glass:[[0,.42,1500,1500,'sine',.48],[0,.21,2250,2250,'sine',.18]],
  wood:[[0,.13,430,250,'triangle',.65]],
  pop:[[0,.15,780,330,'sine',.7]],
  bubble:[[0,.25,350,950,'sine',.6]],
  laser:[[0,.32,1700,250,'sawtooth',.23]],
  'sci-fi':[[0,.18,780,1200,'triangle',.45],[.2,.19,1150,1800,'sine',.55]],
  alarm:[[0,.13,900,900,'square',.24],[.18,.13,900,900,'square',.24],[.36,.13,900,900,'square',.24]],
  fanfare:[[0,.17,523,523,'triangle',.58],[.17,.17,659,659,'triangle',.58],[.34,.17,784,784,'triangle',.58],[.51,.43,1047,1047,'triangle',.58]]
 };
 let audioContext=null,audioUnlocked=false;
 function unlockAudio(){
  try{
   const Ctx=window.AudioContext||window.webkitAudioContext;
   if(!Ctx)return;
   if(!audioContext)audioContext=new Ctx();
   if(audioContext.state==='suspended')audioContext.resume().then(()=>{audioUnlocked=audioContext.state==='running';}).catch(()=>{});
   else audioUnlocked=audioContext.state==='running';
  }catch(_){}
 }
 for(const event of ['pointerdown','touchstart','touchend','click'])document.addEventListener(event,unlockAudio,{passive:true});
 document.addEventListener('keydown',unlockAudio,{passive:true});
 let lastDingAt=0,priorTarget=null;
 function playAlert(preview=false,presetId=settings.soundPreset){
  if(!preview&&!settings.soundEnabled)return;
  const volume=Math.max(0,Math.min(100,Number(settings.soundVolume)))/100;
  if(volume<=0)return;
  if(!audioContext||audioContext.state!=='running')return;
  const now=performance.now();
  if(!preview&&now-lastDingAt<1200)return;
  if(!preview)lastDingAt=now;
  try{
   const base=audioContext.currentTime+.012;
   for(const [offset,duration,f1,f2,wave,strength] of (patterns[presetId]||patterns.classic)){
    const t=base+offset,osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.type=wave;
    osc.frequency.setValueAtTime(f1,t);
    if(f1!==f2)osc.frequency.exponentialRampToValueAtTime(f2,t+duration*.9);
    const amplitude=Math.max(.0001,volume*.14*strength);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(amplitude,t+Math.min(.025,duration*.18));
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain);gain.connect(audioContext.destination);
    osc.start(t);osc.stop(t+duration+.01);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
   }
  }catch(_){}
 }
 function previewSound(presetId){
  unlockAudio();
  if(audioContext?.state==='suspended'){audioContext.resume().then(()=>playAlert(true,presetId)).catch(()=>{});}
  else playAlert(true,presetId);
 }
 function ding(type){playAlert(false,settings.itemSounds[type]||defaultItemSounds[type]||'classic');}
 function applyColors(){const root=gameRoot();if(root)root.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');compass.style.setProperty('--bftd-compass-color','#ffffff');document.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]').forEach(el=>{const k=el.dataset.bftdCtType;if(settings.colors[k])el.style.setProperty('--bftd-item-color',settings.colors[k]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');});}
 function mountPanel(){
  if(!onRoute()||!document.body){panel.hidden=true;return false;}
  if(!css.isConnected)(document.head||document.documentElement).appendChild(css);
  isPDA=isPDA||detectPDA();
  if(isPDA||isMobileOrPdaView())panel.setAttribute('data-pda-mount','1');
  return mountNativePanel(panel);
 }
 function active(){
  if(!onRoute()||runtime.suspended||document.hidden||document.visibilityState==='hidden')return false;
  isPDA=isPDA||detectPDA();
  const focused=typeof document.hasFocus==='function'&&document.hasFocus();
  return focused||(isPDA&&lastPDAInteraction>0&&Date.now()-lastPDAInteraction<60000);
 }
 function itemType(el){const img=el.querySelector('img');if(!img)return null;const raw=(img.currentSrc||img.getAttribute('src')||'').toLowerCase();const extra=[img.alt,img.title,el.title,el.getAttribute('data-type')].filter(Boolean).join(' ').toLowerCase();const s=raw+' '+extra;
  if(/\/combinationchest\/|combination.?chest|combo.?chest/.test(s))return 'comboChest';
  if(/\/keys\/|(?:bronze|silver|gold(?:en)?)\s*key|key\s*(?:bronze|silver|gold)/.test(s)){if(/bronze/.test(s))return 'bronzeKey';if(/silver/.test(s))return 'silverKey';if(/gold/.test(s))return 'goldKey';return null;}
  if(/\/chests\/|\b(?:bronze|silver|gold)\s*chest/.test(s)){if(/(?:\/chests\/[^?#]*\/)?1\.gif(?:[?#]|\s|$)|gold.{0,8}chest/.test(s))return 'goldChest';if(/(?:\/chests\/[^?#]*\/)?2\.gif(?:[?#]|\s|$)|silver.{0,8}chest/.test(s))return 'silverChest';if(/(?:\/chests\/[^?#]*\/)?3\.gif(?:[?#]|\s|$)|bronze.{0,8}chest/.test(s))return 'bronzeChest';return null;}
  // Item-layer entries that are neither keys nor chests are normal ground gifts.
  return 'gift';
 }
 function center(el){const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}
 function isDrawn(el){const r=el.getBoundingClientRect();const style=getComputedStyle(el);return r.width>1&&r.height>1&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0;}
 function itemViewport(layer){
  if(!layer)return null;
  const selector='.map-overview,.ct-user-wrap .user-map,.user-map-container,[class*="mapViewport" i],[class*="mapOverview" i]';
  const direct=layer.closest(selector);if(direct&&isDrawn(direct))return direct;
  const root=gameRoot();if(!root)return null;
  const candidates=[...root.querySelectorAll(selector)].filter(el=>isDrawn(el)&&!el.closest('[data-bftd-map-shade="overlay"]'));
  return candidates.find(el=>el.contains(layer))||candidates.find(el=>el.parentElement?.contains(layer))||null;
 }
 function playerPosition(layer){
  const root=gameRoot();if(!root)return null;
  const host=itemViewport(layer),origin=host?center(host):null;
  const scopes=[host,layer?.parentElement?.parentElement,root].filter(Boolean);
  const selectors=['.ct-user.player,.ct-user.self,.ct-user.me,.ct-user.current,.ct-user[data-self="true"],[data-player="true"],[class*="playerMarker" i],[class*="playerIcon" i],[class*="currentPlayer" i]','.ct-user:not(.npc):not([npctype]),.ct-user[npctype=""],.ct-user[npctype="player"]'];
  for(const [index,selector] of selectors.entries())for(const scope of new Set(scopes)){
   if(index===1&&host&&scope===root&&scope!==host)continue;
   const players=[...scope.querySelectorAll(selector)].filter(el=>isDrawn(el)&&!el.closest('.items-layer,#'+ID+'-hints-panel,#'+ID+'-panel,[data-bftd-map-shade="overlay"]')&&!el.matches('.npc,[npctype]:not([npctype=""]):not([npctype="player"])')).map(center).filter(p=>p.w<=100&&p.h<=100);
   if(players.length){if(origin)players.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));return players[0];}
  }
  // Torn's native player map is centered on the local character. This fallback
  // uses its visible viewport only, not hidden world coordinates or server data.
  const centered=host?.matches('.map-overview,.ct-user-wrap .user-map,[class*="mapViewport" i],[class*="mapOverview" i]')?host:host?.querySelector('.map-overview,.ct-user-wrap .user-map');
  return centered&&isDrawn(centered)?center(centered):null;
 }
 function minimapAnchor(layer){
  const host=itemViewport(layer);if(host&&!host.closest('[data-bftd-map-shade="overlay"]'))return host;
  const root=gameRoot();if(!root)return null;
  const selector='.map-overview,.ct-user-wrap .user-map,[class*="miniMap" i],[class*="mini-map" i],[class*="radar" i]';
  for(const el of root.querySelectorAll(selector)){if(el.id!==ID+'-compass'&&!el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,[data-bftd-map-shade="overlay"]')&&isDrawn(el)&&el.getBoundingClientRect().width>140)return el;}
  return null;
 }
 // Keep the compass in the minimap's own coordinate system. No viewport coordinates,
 // scrolling listeners, timed re-positioning or snap-back correction is required.
 let compassHost=null, originalHostPosition='';
 function placeCompass(layer){
  const host=minimapAnchor(layer);
  if(!host){compass.style.display='none';return false;}
  if(host!==compassHost||compass.parentElement!==host){
   if(compassHost?.isConnected && compassHost.dataset.bftdCtPositionOwned==='1'){
    compassHost.style.position=originalHostPosition;
    delete compassHost.dataset.bftdCtPositionOwned;
   }
   compassHost=host;
   originalHostPosition=host.style.position;
   // A positioned containing block gives absolute compass coordinates relative to
   // the minimap, following the page and minimap as one element while scrolling.
   if(getComputedStyle(host).position==='static'){
    host.style.position='relative';
    host.dataset.bftdCtPositionOwned='1';
   }
   host.appendChild(compass);
  }
  return true;
 }
 function clearRing(el){el.removeAttribute('data-bftd-ct-type');el.removeAttribute('data-bftd-ct-nearest');el.style.removeProperty('--bftd-item-color');el.style.removeProperty('--bftd-ring-offset');}
 function scan(){if(!onRoute()){panel.hidden=true;compass.style.display='none';priorTarget=null;return;}if(!document.hidden)mountPanel();if(!active()){compass.style.display='none';priorTarget=null;return;}
  const root=gameRoot();if(!root){compass.style.display='none';return;}const layers=[...root.querySelectorAll('.items-layer')];
  if(!layers.length){compass.style.display='none';priorTarget=null;return;}
  // Christmas Town Helper highlights every .items-layer .ct-item in the active
  // map DOM; do not silently restrict our compass to the first layer or viewport.
  const layer=layers.find(el=>el.querySelector('.ct-item'))||layers[0];
  const candidates=[];
  for(const el of root.querySelectorAll('.items-layer .ct-item')){const type=itemType(el),show=!!(settings.enabled&&type&&settings.filters[type]!==false);if(!show){if(el.hasAttribute('data-bftd-ct-type'))clearRing(el);continue;}
   el.dataset.bftdCtType=type;el.style.setProperty('--bftd-item-color',settings.colors[type]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');el.removeAttribute('data-bftd-ct-nearest');
   // getBoundingClientRect also measures off-screen DOM nodes; no viewport/radius cap.
   if(isDrawn(el)){const p=center(el);candidates.push({el,type,...p});}
  }
  if(!settings.enabled){compass.style.display='none';priorTarget=null;return;}
  let nearest=null,best=Infinity,position=null;
  const origins=new Map();
  for(const item of candidates){
   const ownLayer=item.el.closest('.items-layer')||layer;
   if(!origins.has(ownLayer))origins.set(ownLayer,playerPosition(ownLayer));
   const origin=origins.get(ownLayer);if(!origin)continue;
   const d=Math.hypot(item.x-origin.x,item.y-origin.y);
   if(d<best){best=d;nearest=item;position=origin;}
  }
  if(!position)position=playerPosition(layer);
  const placed=placeCompass(nearest?.el.closest('.items-layer')||layer);compass.style.display=placed?'flex':'none';
  if(nearest){if(nearest.el!==priorTarget)ding(nearest.type);priorTarget=nearest.el;nearest.el.dataset.bftdCtNearest='true';const deg=Math.atan2(nearest.y-position.y,nearest.x-position.x)*180/Math.PI;compass.querySelector('.bftd-needle').style.transform=`rotate(${deg}deg)`;compass.style.setProperty('--bftd-compass-color',settings.colors[nearest.type]||'#ffffff');compass.style.opacity='1';compass.title='';}
  else{priorTarget=null;compass.querySelector('.bftd-needle').style.transform='rotate(0deg)';compass.style.setProperty('--bftd-compass-color','#ffffff');compass.style.opacity='.85';}
 }
 // Ledger v1.2.4: page-verified identity, passive explicit reward confirmations and local backup.
 // No gameplay actions or network requests.
 const LEDGER_ROOT='ct-compass-ledger-v121:',PRICE_ROOT='ct-compass-prices-v121:'; // Preserve existing saved ledgers
 const TYPES=['Mystery gift','Bronze chest','Silver chest','Gold chest','Combination chest','Bronze key','Silver key','Gold key','Other reward','Christmas Bucks purchase'];
 const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('en-US');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const amount=n=>Number.isFinite(Number(n))&&Number(n)>=0?Number(n):0;
 function identityFromPage(){
  // The game's own user bootstrap, not an arbitrary profile link or manually typed ID.
  const raw=document.querySelector('#torn-user');if(!raw)return null;
  try{
   const data=JSON.parse(raw.value||raw.textContent||'null');
   const id=String(data?.id??'');
   if(!/^\d{1,12}$/.test(id)||Number(id)<=0)return null;
   return {id,name:String(data.playername||data.name||'').slice(0,60)};
  }catch(_){return null;}
 }
 let identity=null,accountId='';
 let ledger=[],customPrices={},loadedId='';
 let itemCatalog={},catalogFetchedAt=0;let findsSort='total',findsSortDesc=true;
 const recentResponseRewards=new Map();
 runtime.phase='inventory';
 const inv=document.createElement('div'); inv.className='cti-drawer';inv.innerHTML=`
 <strong>🎁 Collected items, chests & Christmas Bucks purchases</strong>
 <p class="cti-muted">Records survive browser restarts and are locked to the active Torn account detected from this page. This is an earned-rewards history, not a snapshot of current inventory. Only explicit reward confirmations are auto-recorded; merely seeing an item never counts as collecting it.</p>
 <div class="cti-controls"><strong id="${ID}-account-state" class="cti-muted">Detecting logged-in account…</strong></div>
 <div class="cti-cards" id="${ID}-stats"></div>
 <strong class="cti-heading">Torn item values</strong>
 <p class="cti-muted">Automatically updates item values from the public Helper+ price catalog when Christmas Town is active. No API key needed. Prices are third-party snapshots, not live sale quotes.</p>
 <div class="cti-controls"><span id="${ID}-catalog-state" class="cti-muted" role="status">Checking saved prices…</span></div>
 <p class="cti-muted">Price source: public Helper+ spreadsheet catalog. Only the same fixed public catalog is requested; no account details, API keys or reward history are sent. The provider's upstream collection and freshness are not independently verified.</p>
 <div class="cti-table-wrap"><table class="cti-table" id="${ID}-finds-table"><thead><tr><th>Image</th><th data-sort="name" tabindex="0">Item name ↕</th><th data-sort="qty" tabindex="0">Amount ↕</th><th data-sort="unit" tabindex="0">Price ↕</th><th data-sort="total" tabindex="0">Total ↕</th></tr></thead><tbody id="${ID}-finds-rows"></tbody></table></div>
 <div class="cti-cards" id="${ID}-finds-summary"></div>
 <div class="cti-controls"><button id="${ID}-export" type="button">Export account backup (JSON)</button><label class="cti-card">Import same-account backup <input id="${ID}-import" type="file" accept=".json,application/json" style="max-width:210px"></label></div>
 <details id="${ID}-backup-text"><summary>Copy or paste account backup (mobile fallback)</summary><textarea id="${ID}-backup-data" rows="5" aria-label="Inventory backup JSON" style="width:100%;max-width:100%;box-sizing:border-box"></textarea><div class="cti-controls"><button id="${ID}-backup-copy" type="button">Copy backup</button><button id="${ID}-backup-import" type="button">Import pasted backup</button></div></details>
 <p class="cti-muted">Inventory remains in account-separated local browser storage; no cloud sync. Export/import transfers a backup manually; only records matching the currently logged-in Torn ID are accepted. Backups are not proof of account ownership.</p>
 <div id="${ID}-notice" class="cti-alert" role="status"></div>
 <div class="cti-clear-zone"><button id="${ID}-clear" class="cti-danger" type="button">Clear Inventory</button><div id="${ID}-clear-confirm" class="cti-confirm" hidden role="group" aria-label="Confirm clearing inventory"><strong>Are you sure?</strong><p class="cti-muted">This will permanently clear the collected items and reward history for your currently logged-in Torn account on this browser. This cannot be undone. Saved item prices, compass settings and alert sounds will stay unchanged.</p><div class="cti-confirm-actions"><button id="${ID}-clear-yes" class="cti-danger" type="button">Yes, clear inventory</button><button id="${ID}-clear-no" type="button">No, keep inventory</button></div></div></div>`;
 panel.append(inv);
 const $=suffix=>panel.querySelector('#'+ID+'-'+suffix);
 const accountState=$('account-state'),stats=$('stats');
 const notice=$('notice');
 const catalogKey='ct-compass-items-catalog-v131';
 const officialCatalogKey='ct-compass-official-item-values-v138';
 const publicCatalogKey='ct-compass-public-items-v139';
 const apiAttemptKey='ct-compass-public-catalog-attempt-v139';
 const publicCatalogURL='https://script.google.com/macros/s/AKfycbyRfg1Cx2Jm3IuCWASUu8czKeP3wm5jKsie4T4bxwZHzXTmPbaw4ybPRA/exec?key=getItems';
 const catalogInterval=4*60*60*1000,retryInterval=15*60*1000;
 let publicFetchedAt=0,catalogBusy=false,catalogController=null,catalogError='';
 let catalogNames=new Map();
 function readLocal(key){try{return localStorage.getItem(key)||'';}catch(_){return '';}}
 function normalizeItemName(name){return String(name||'').trim().replace(/\s+/g,' ').toLowerCase();}
 function refreshCatalogFromLocal(){
  itemCatalog={};catalogFetchedAt=0;publicFetchedAt=0;
  // Legacy cached datasets are fallback only, never contacted automatically.
  for(const key of ['ctHelperItemInfo',catalogKey,officialCatalogKey,publicCatalogKey]){
   try{
    const data=JSON.parse(readLocal(key)||'null');
    const items=data?.items;
    if(items&&typeof items==='object'&&!Array.isArray(items)){
     let count=0;
     for(const [id,row] of Object.entries(items)){
      if(!/^\d{1,8}$/.test(id)||!row||typeof row!=='object')continue;
      const value=row.value===null||row.value===''||row.value===undefined?NaN:Number(row.value);
      if(!Number.isFinite(value)&&itemCatalog[id])continue;
      itemCatalog[id]={name:String(row.name||'Item #'+id).slice(0,120),value:Number.isFinite(value)&&value>=0?Math.round(value):null};count++;
     }
     const time=Number(data.fetchedAt);
     if(count&&Number.isFinite(time)&&time>0&&time<=Date.now()){catalogFetchedAt=Math.max(catalogFetchedAt,time);if(key===publicCatalogKey)publicFetchedAt=time;}
    }
   }catch(_){}
  }
  catalogNames=new Map();
  for(const [id,row] of Object.entries(itemCatalog)){
   const name=normalizeItemName(row.name);if(!name)continue;
   catalogNames.set(name,catalogNames.has(name)?null:id);
  }
 }
 function catalogItemId(name,id){return /^\d{1,8}$/.test(String(id||''))?String(id):catalogNames.get(normalizeItemName(name))||'';}
 function catalogStatus(){
  const status=$('catalog-state');if(!status)return;
  const previous=publicFetchedAt?' · Last catalog download: '+new Date(publicFetchedAt).toLocaleString():catalogFetchedAt?' · Cached prices from '+new Date(catalogFetchedAt).toLocaleString():Object.keys(itemCatalog).length?' · Legacy cached prices (date unknown)':' · No cached prices';
  status.textContent=(catalogBusy?'Updating public item values…':catalogError?catalogError+' — cached prices retained':'Automatic item values enabled (no key needed)')+previous;
 }
 function publicCatalogRequest(signal){
  // Fixed endpoint only. No Torn token, player ID, cookies, or inventory transmitted.
  isPDA=isPDA||detectPDA();
  if(isPDA&&(typeof PDA_httpGet==='function'||typeof pageWindow.PDA_httpGet==='function'||(pageWindow.flutter_inappwebview&&typeof pageWindow.flutter_inappwebview.callHandler==='function'))){
   const get=typeof PDA_httpGet==='function'?PDA_httpGet:typeof pageWindow.PDA_httpGet==='function'?pageWindow.PDA_httpGet.bind(pageWindow):null;
   const request=get?get(publicCatalogURL,{'Accept':'application/json'}):pageWindow.flutter_inappwebview.callHandler('PDA_httpGet',publicCatalogURL,{'Accept':'application/json'});
   return Promise.resolve(request).then(r=>{if(!Number.isFinite(Number(r?.status))||Number(r.status)<200||Number(r.status)>=300||!r?.responseText)throw Error('Catalog unavailable');return JSON.parse(r.responseText);});
  }
  if(typeof GM_xmlhttpRequest==='function'){
   return new Promise((resolve,reject)=>{
    let request;
    const cancel=()=>{try{request?.abort();}catch(_){}reject(Error('Catalog cancelled'));};
    signal.addEventListener('abort',cancel,{once:true});
    const done=fn=>value=>{signal.removeEventListener('abort',cancel);fn(value);};
    request=GM_xmlhttpRequest({method:'GET',url:publicCatalogURL,anonymous:true,timeout:18000,headers:{Accept:'application/json'},onload:done(r=>{try{if(r.status<200||r.status>=300)throw Error('Catalog unavailable');resolve(JSON.parse(r.responseText));}catch(e){reject(e);}}),onerror:done(()=>reject(Error('Catalog unavailable'))),ontimeout:done(()=>reject(Error('Catalog timeout'))),onabort:done(()=>reject(Error('Catalog cancelled')))});
    if(signal.aborted)cancel();
   });
  }
  return fetch(publicCatalogURL,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal}).then(r=>{if(!r.ok)throw Error('Catalog unavailable');return r.json();});
 }
 async function maybeRefreshCatalog(){
  if(catalogBusy||!active()||!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
  refreshCatalogFromLocal();catalogStatus();
  const now=Date.now();
  if(publicFetchedAt&&now-publicFetchedAt<catalogInterval)return;
  const last=Number(readLocal(apiAttemptKey))||0;
  if(last>0&&now-last<retryInterval)return;
  try{localStorage.setItem(apiAttemptKey,String(now));}catch(_){catalogError='Browser storage unavailable';catalogStatus();return;}
  catalogBusy=true;catalogError='';catalogStatus();
  const requestAccount=accountId;
  const controller=new AbortController();catalogController=controller;
  let timer;
  try{
   const data=await Promise.race([publicCatalogRequest(controller.signal),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('Catalog timeout'));},20000);})]);
   if(!Array.isArray(data?.items)||data.items.length>100000)throw Error('Invalid catalog');
   const items={};
   for(const record of data.items){
    if(!Array.isArray(record)||record.length<3)continue;
    const [id,name,value]=record;
    if(!/^\d{1,8}$/.test(String(id))||typeof name!=='string'||!name.trim()||value===null||value===''||value===undefined)continue;
    const n=Number(value);if(!Number.isSafeInteger(n)||n<0)continue;
    items[String(id)]={name:name.slice(0,120),value:n};
   }
   if(!Object.keys(items).length)throw Error('Catalog returned no usable values');
   if(controller.signal.aborted||accountId!==requestAccount||identityFromPage()?.id!==requestAccount)return;
   localStorage.setItem(publicCatalogKey,JSON.stringify({items,fetchedAt:Date.now()}));
   refreshCatalogFromLocal();renderLedger();
  }catch(e){if(accountId===requestAccount)catalogError='Automatic price update unavailable; retry in 15 minutes';}
  finally{clearTimeout(timer);catalogBusy=false;catalogController=null;catalogStatus();}
 }
 refreshCatalogFromLocal();
 const catalogTimer=setInterval(()=>safeTask('Prices',maybeRefreshCatalog),60000);
 function onCatalogFocus(){void maybeRefreshCatalog();}
 window.addEventListener('focus',onCatalogFocus);
 document.addEventListener('visibilitychange',onCatalogFocus);
 window.addEventListener('storage',e=>{if(e.key===publicCatalogKey){refreshCatalogFromLocal();renderLedger();catalogStatus();}});
 for(const th of panel.querySelectorAll('#'+ID+'-finds-table [data-sort]')){
  const sort=()=>{const key=th.dataset.sort;if(findsSort===key)findsSortDesc=!findsSortDesc;else{findsSort=key;findsSortDesc=key!=='name';}renderLedger();};
  th.addEventListener('click',sort);th.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sort();}});
 }

 function message(s,error=false){notice.textContent=s;notice.dataset.error=String(error);}
 function accountValid(id){return /^\d{1,12}$/.test(String(id));}
 function safeEntry(r){
  if(!r||typeof r!=='object'||typeof r.id!=='string'||!TYPES.includes(r.type))return null;
  const qty=Number(r.qty),bucks=Number(r.bucks)||0;
  if(!Number.isInteger(qty)||qty<1||qty>9999||!Number.isFinite(bucks)||bucks<0||bucks>999999)return null;
  return {itemId:/^\d{1,8}$/.test(String(r.itemId||''))?String(r.itemId):'',id:r.id.slice(0,100),date:typeof r.date==='string'?r.date.slice(0,30):new Date().toISOString(),type:r.type,name:String(r.name||'').slice(0,100),qty,bucks:Math.round(bucks),source:r.source==='test'?'test':r.source==='auto'?'auto':'manual'};
 }
 function loadAccount(){
  ledger=[];customPrices={};loadedId=accountId;
  if(accountValid(accountId)){
   try{const saved=JSON.parse(localStorage.getItem(LEDGER_ROOT+accountId)||'[]');ledger=Array.isArray(saved)?saved.map(safeEntry).filter(Boolean).slice(-10000):[];}catch(_){}
   try{const saved=JSON.parse(localStorage.getItem(PRICE_ROOT+accountId)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))customPrices=saved;}catch(_){}
  }
  accountState.textContent=accountValid(accountId)?('Active Torn account: '+(identity?.name||'Player')+' ['+accountId+']'):'Account not detected — inventory locked';renderLedger();
 }
 function saveLedger(){
  if(!accountValid(accountId)){message('Logged-in Torn identity is unavailable. Inventory is locked.',true);return false;}
  try{localStorage.setItem(LEDGER_ROOT+accountId,JSON.stringify(ledger));return true;}
  catch(_){message('Could not save: browser local storage is unavailable.',true);return false;}
 }
 function getPrice(name,id){
  const key=normalizeItemName(name);
  const catalog=itemCatalog[catalogItemId(name,id)];
  if(typeof catalog?.value==='number'&&Number.isFinite(catalog.value)&&catalog.value>=0)return {value:catalog.value,source:'catalog'};
  if(key&&Object.prototype.hasOwnProperty.call(customPrices,key)){
   const n=Number(customPrices[key]);if(Number.isFinite(n)&&n>=0)return {value:n,source:'manual'};
  }
  return null;
 }
 function renderLedger(){
  let spent=0,prized=0,unknown=0,received=0;
  const typeCounts=fromEntries(TYPES.map(t=>[t,0]));
  for(const r of ledger){
   spent+=r.bucks||0;
   // A chest with its item name records chest contents, not a second chest.
   if(!r.name&&typeCounts[r.type]!==undefined)typeCounts[r.type]+=r.qty;
   if(r.name||r.itemId){received+=r.qty;const price=getPrice(r.name,r.itemId);if(price)prized+=price.value*r.qty;else unknown+=r.qty;}
  }
  const summary=[['Gifts',typeCounts['Mystery gift']],['Chests',typeCounts['Bronze chest']+typeCounts['Silver chest']+typeCounts['Gold chest']+typeCounts['Combination chest']],['Keys',typeCounts['Bronze key']+typeCounts['Silver key']+typeCounts['Gold key']],['Reward items',received],['Christmas Bucks spent',spent]];
  const existingTests=ledger.filter(e=>e.source==='test').length;
  if(existingTests)summary.push(['Existing test entries',existingTests]);
  summary.push(['Known market value',money(prized)]);
  stats.innerHTML=summary.map(([label,val])=>`<div class="cti-card">${esc(label)}<b>${esc(val)}</b></div>`).join('');
  if(unknown)stats.insertAdjacentHTML('beforeend',`<div class="cti-card">Unpriced rewards<b>${unknown}</b></div>`);
  // Helper+-style Items Found table: aggregate by actual Torn item ID wherever available.
  const finds=new Map();
  for(const event of ledger){
   if(!event.name&&!event.itemId)continue;
   const id=catalogItemId(event.name,event.itemId);const cat=id?itemCatalog[id]:null;
   const name=String(cat?.name||event.name||('Item #'+event.itemId));
   const key=id?'id:'+id:'name:'+normalizeItemName(name);
   let row=finds.get(key);
   if(!row){row={id,name,qty:0,unit:null,total:null};finds.set(key,row);}
   row.qty+=event.qty;
  }
  let findsTotal=0,findsPriced=0,findsItems=0,findsUnknown=0;
  for(const row of finds.values()){
   findsItems+=row.qty;
   const price=getPrice(row.name,row.id);
   row.unit=price?price.value:null;
   row.total=row.unit===null?null:row.unit*row.qty;
   if(row.total!==null){findsTotal+=row.total;findsPriced+=row.qty;}else findsUnknown+=row.qty;
  }
  const findsRows=[...finds.values()].sort((a,b)=>{
   let aValue=a[findsSort],bValue=b[findsSort];
   let diff=typeof aValue==='string'?aValue.localeCompare(bValue):(aValue===null?-1:bValue===null?1:aValue-bValue);
   return (findsSortDesc?-1:1)*diff;
  });
  $('finds-rows').innerHTML=findsRows.map(row=>`<tr><td>${row.id?`<img loading="lazy" width="38" height="38" alt="" src="/images/items/${row.id}/medium.png">`:'—'}</td><td>${esc(row.name)}${row.id?` <small>#${row.id}</small>`:''}</td><td>${row.qty.toLocaleString()}</td><td>${row.unit===null?'Unpriced':money(row.unit)}</td><td>${row.total===null?'Unpriced':money(row.total)}</td></tr>`).join('')||'<tr><td colspan="5">No recorded Torn items yet.</td></tr>';
  const avg=findsPriced?Math.round(findsTotal/findsPriced):null;
  $('finds-summary').innerHTML=[['Total value (priced items)',money(findsTotal)],['Number of items',findsItems],['Average priced item value',avg===null?'Unpriced':money(avg)],['Items without a value',findsUnknown]].map(([k,v])=>`<div class="cti-card">${esc(k)}<b>${esc(v)}</b></div>`).join('');

 }
 $('inventory-toggle').addEventListener('click',()=>{const open=panel.classList.toggle('cti-open');$('inventory-toggle').textContent='📦 Inventory '+(open?'▴':'▾');$('inventory-toggle').setAttribute('aria-expanded',String(open));if(open)void maybeRefreshCatalog();});
 
 // Inline two-step confirmation: never clear another account's inventory on an identity change.
 let clearPendingFor='';
 function cancelClear(){clearPendingFor='';$('clear-confirm').hidden=true;}
 $('clear').addEventListener('click',()=>{
  const current=identityFromPage();
  if(!current||!accountValid(accountId)||current.id!==accountId){cancelClear();message('Cannot verify your current Torn account. Nothing was cleared.',true);return;}
  clearPendingFor=accountId;
  $('clear-confirm').hidden=false;
  $('clear-no').focus();
 });
 $('clear-no').addEventListener('click',()=>{cancelClear();message('Clear cancelled. Your inventory is unchanged.');});
 $('clear-yes').addEventListener('click',()=>{
  const current=identityFromPage(),id=clearPendingFor;
  if(!id||!current||!accountValid(id)||current.id!==id||accountId!==id){cancelClear();message('Account changed or could not be verified. Inventory was not cleared.',true);return;}
  try{
   localStorage.setItem(LEDGER_ROOT+id,'[]');
  }catch(_){cancelClear();message('Could not clear inventory: browser storage is unavailable.',true);return;}
  ledger=[];
  cancelClear();renderLedger();message('Inventory cleared for Torn account #'+id+'.');
 });
 // Resolve identity from Torn's page bootstrap and fail closed on absent identity.
 function refreshIdentity(){
  const next=identityFromPage();
  if(next?.id===accountId){identity=next;return;}
  cancelClear();catalogController?.abort();catalogError='';
  identity=next;accountId=next?.id||'';
  loadAccount();
  // v1.3.8 keys are obsolete. Remove this script's old key for the active account only.
  if(accountValid(accountId))try{localStorage.removeItem('ct-compass-public-api-key:'+accountId);}catch(_){}
  catalogStatus();void maybeRefreshCatalog();
  if(!accountId)message('Cannot verify your current Torn account from #torn-user. Inventory capture/import disabled.',true);
  else message('Using the logged-in Torn account ['+accountId+'].');
 }
 refreshIdentity();
 const identityTimer=setInterval(()=>safeTask('Account',refreshIdentity),2500);
 function uniqueEntry(type,name,qty,bucks,signature,itemId=''){
  if(!accountValid(accountId)||!identity||ledger.length>=10000)return false;
  if(!TYPES.includes(type)||!Number.isInteger(qty)||qty<=0||qty>9999)return false;
  if(ledger.some(e=>e.id==='auto:'+signature))return false;
  ledger.push({itemId:/^\d{1,8}$/.test(String(itemId))?String(itemId):'',id:'auto:'+signature,date:new Date().toISOString(),type,name:String(name||'').slice(0,100),qty,bucks,source:'auto'});
  if(saveLedger()){renderLedger();message('Recorded: '+type+(name?' — '+name:'')+' ×'+qty);return true;}
  ledger.pop();return false;
 }
 // Explicit, newly added outcome messages only. Do NOT infer collection when a map item disappears.
 // Avoid watching unrelated windows or hidden tabs per Torn's active-page scripting rules.
 const seenMessages=new Set();
 function parseRewardText(text){
  const t=String(text||'').replace(/\s+/g,' ').trim();
  if(t.length<8||t.length>280)return null;
  // Recognize explicit reward messages, not arbitrary mentions of an object.
  const purchase=t.match(/(?:you (?:bought|purchased)|purchase successful:?|purchased:)\s*(?:a |an )?(.+?)\s*(?:for|costing)\s*([\d,]+)\s*Christmas Bucks/i);
  if(purchase)return {type:'Christmas Bucks purchase',name:purchase[1].trim(),qty:1,bucks:Number(purchase[2].replace(/,/g,''))};
  const chest=t.match(/you (?:found|collected|picked up|obtained|received|opened) (?:a |an )?(bronze|silver|gold|combination|combo) chest\b/i);
  if(chest)return {type:(chest[1].toLowerCase()==='combo'?'Combination':chest[1][0].toUpperCase()+chest[1].slice(1).toLowerCase())+' chest',name:'',qty:1,bucks:0};
  const key=t.match(/you (?:found|collected|picked up|obtained|received) (?:a |an )?(bronze|silver|gold) key\b/i);
  if(key)return {type:key[1][0].toUpperCase()+key[1].slice(1).toLowerCase()+' key',name:'',qty:1,bucks:0};
  const gift=t.match(/you (?:found|collected|picked up|obtained|received) (?:a |an )?mystery (?:gift|present)\b/i);
  if(gift)return {type:'Mystery gift',name:'',qty:1,bucks:0};
  // Only explicit reward-verbs, not instructions, item descriptions or shop catalog text.
  const item=t.match(/(?:you (?:receive|received|win|won|find|found|were awarded)|reward(?: received)?:)\s+(?:(\d+)\s*[x×]\s*)?(?:a |an )?(.+?)(?:[.!]|$)/i);
  if(item){let name=item[2].trim();if(!name||name.length>90||/\b(?:click|choose|open|purchase|available|chance|stock)\b/i.test(name))return null;
   return {type:'Other reward',name,qty:Math.min(9999,Number(item[1])||1),bucks:0};}
  return null;
 }
 function candidateVisible(el){
  if(!(el instanceof HTMLElement)||!el.isConnected||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel'))return false;
  const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')return false;
  const rect=el.getBoundingClientRect();return rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight;
 }
 const validRewardSelector='[role="alert"], [role="status"], [class*="toast" i], [class*="notification" i], [class*="reward" i], [class*="popup" i], [class*="modal" i]';
 function inspectRewards(root){
  if(!accountId||!active()||!document.querySelector('.items-layer'))return;
  const nodes=[];
  if(root instanceof HTMLElement){if(root.matches(validRewardSelector))nodes.push(root);nodes.push(...root.querySelectorAll(validRewardSelector));}
  for(const el of nodes.slice(0,35)){
   if(!candidateVisible(el))continue;
   // Children should not each count the same parent text: favor the smallest matching container.
   if(el.querySelector(validRewardSelector))continue;
   const raw=(el.innerText||el.textContent||'').trim();if(raw.length>280)continue;
   const result=parseRewardText(raw);if(!result)continue;
   if(result.name&&Date.now()-(recentResponseRewards.get(result.name.toLowerCase())||0)<2000)continue;
   const signature=[accountId,result.type,result.name,result.qty,result.bucks,raw].join('|').toLowerCase();
   // Prevent repeat scans or re-renders counting the same live notification.
   if(seenMessages.has(signature))continue;seenMessages.add(signature);
   // Value only when a clear labeled unit price is shown alongside the reward, not a random $ figure.
   const mv=raw.match(/(?:market value|market price)\s*[:=]\s*\\$([\d,]+)/i);
   if(mv&&result.name){const v=Number(mv[1].replace(/,/g,''));if(Number.isSafeInteger(v)&&v>=0){customPrices[result.name.toLowerCase()]=v;localStorage.setItem(PRICE_ROOT+accountId,JSON.stringify(customPrices));}}
   const uid=[accountId,Date.now(),signature].join(':');uniqueEntry(result.type,result.name,result.qty,result.bucks,uid);
  }
 }
 // Active-game reward surface: Torn displays pickups in the left half of the game,
 // often as plain text rather than notifications. Track transitions rather than
 // deduplicating by permanent item name, so two separate pickups both count.
 let visibleRewardSignature='',visibleRewardClearAt=0,rewardSeedNeeded=!active();
 function gameLeftPanel(){
  const root=gameRoot();if(!root)return null;
  const rr=root.getBoundingClientRect();
  const nodes=[...root.querySelectorAll('[class*="left" i],[class*="game" i],[class*="screen" i],[class*="panel" i],[class*="stage" i]')].filter(el=>{
   if(el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-decoder'))return false;
   const r=el.getBoundingClientRect();return r.width>100&&r.width<Math.min(700,rr.width*.7)&&r.height>200&&r.left<=rr.left+rr.width*.28;
  });
  return nodes.sort((a,b)=>b.getBoundingClientRect().height-a.getBoundingClientRect().height)[0]||root;
 }
 function visibleGameReward(){
  const left=gameLeftPanel();if(!left)return null;
  const gameRect=left.getBoundingClientRect(),rootRect=gameRoot().getBoundingClientRect();
  const walker=document.createTreeWalker(left,NodeFilter.SHOW_TEXT);
  const found=[];let node,limit=0;
  while((node=walker.nextNode())&&limit++<2000){
   const raw=(node.nodeValue||'').replace(/\s+/g,' ').trim();
   if(!raw||raw.length>180||!/you\s+(?:find|found|receive|received|win|won|successfully opened)|purchased|christmas bucks/i.test(raw))continue;
   const el=node.parentElement;if(!el||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-decoder'))continue;
   const r=el.getBoundingClientRect();
   if(r.width===0||r.height===0||r.left>rootRect.left+rootRect.width*.57||r.bottom<rootRect.top||r.top>rootRect.bottom)continue;
   if(getComputedStyle(el).visibility==='hidden'||getComputedStyle(el).display==='none')continue;
   const parsed=parseRewardText(raw);
   if(parsed)found.push({parsed,text:raw});
   else if(/you successfully opened the chest/i.test(raw))found.push({parsed:{type:'Combination chest',name:'',qty:1,bucks:0},text:raw,open:true});
  }
  return found[0]||null;
 }
 function scanActiveReward(){
  if(!accountId||!active()){rewardSeedNeeded=true;return;}
  const current=visibleGameReward();
  if(rewardSeedNeeded){rewardSeedNeeded=false;if(current){const r=current.parsed;visibleRewardSignature=[accountId,r.type,r.name,r.qty,r.bucks,current.text].join('|').toLowerCase();}else visibleRewardSignature='';return;}
  if(!current){visibleRewardSignature='';visibleRewardClearAt=Date.now();return;}
  const r=current.parsed,signature=[accountId,r.type,r.name,r.qty,r.bucks,current.text].join('|').toLowerCase();
  if(r.name&&Date.now()-(recentResponseRewards.get(r.name.toLowerCase())||0)<2000){visibleRewardSignature=signature;return;}
  if(signature===visibleRewardSignature)return;
  visibleRewardSignature=signature;
  // Never count a reward that was already visible when the script loaded.
  // The initial scan is seeded below. Subsequently each distinct visible
  // confirmation transition is recorded exactly once.
  uniqueEntry(r.type,r.name,r.qty,r.bucks,'visible:'+Date.now()+':'+signature);
  const left=gameLeftPanel();if(!left)return;
  const match=/market\s*(?:value|price)\s*[:=]?\s*\$([\d,]+)/i.exec(left.innerText||'');
  if(match&&r.name){const value=Number(match[1].replace(/,/g,''));if(Number.isSafeInteger(value)&&value>=0){customPrices[r.name.toLowerCase()]=value;try{localStorage.setItem(PRICE_ROOT+accountId,JSON.stringify(customPrices));}catch(_){}renderLedger();}}
 }
 // Seed the existing page instead of counting its reward as a new pickup.
 try{const initial=active()?visibleGameReward():null;if(initial){const r=initial.parsed;visibleRewardSignature=[accountId,r.type,r.name,r.qty,r.bucks,initial.text].join('|').toLowerCase();}}catch(_){}
 const activeRewardTimer=setInterval(()=>safeTask('Rewards',scanActiveReward),450);
 // Mark initially present messages as already displayed to avoid recording stale history.
 if(active()&&document.querySelector('.items-layer'))document.querySelectorAll(validRewardSelector).forEach(el=>{
  const raw=(el.innerText||el.textContent||'').trim();if(raw.length<=280){const result=parseRewardText(raw);if(result)seenMessages.add([accountId,result.type,result.name,result.qty,result.bucks,raw].join('|').toLowerCase());}
 });
 const rewardObserver=new MutationObserver(changes=>{
  if(!active())return;
  for(const change of changes){for(const node of change.addedNodes){if(node.nodeType===1)inspectRewards(node);}}
 });
 rewardObserver.observe(document.body,{childList:true,subtree:true});
 function backupJSON(){return JSON.stringify({format:'ChristmasTownCompassInventory',version:1,playerId:accountId,playerName:identity.name,exportedAt:new Date().toISOString(),entries:ledger,prices:customPrices},null,2);}
 $('export').addEventListener('click',()=>{
  if(!identity||!accountValid(accountId)){message('Account identity unavailable.',true);return;}
  const data=backupJSON();
  if(isPDA){$('backup-text').open=true;$('backup-data').value=data;$('backup-data').focus();$('backup-data').select();message('Backup ready to copy.');return;}
  try{const blob=new Blob([data],{type:'application/json'}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Christmas_Town_Inventory_'+accountId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  catch(_){$('backup-text').open=true;$('backup-data').value=data;message('Download unavailable. Copy the backup text instead.');}
 });
 $('backup-copy').addEventListener('click',async()=>{
  if(!identity||!accountValid(accountId)){message('Account identity unavailable.',true);return;}
  const field=$('backup-data');field.value=backupJSON();field.focus();field.select();
  try{await navigator.clipboard.writeText(field.value);message('Backup copied.');}catch(_){message('Backup selected. Use your device\u2019s Copy action.');}
 });
 $('backup-import').addEventListener('click',()=>{void importBackupText($('backup-data').value);});
 $('import').addEventListener('change',async event=>{
  const file=event.target.files?.[0];event.target.value='';if(!file)return;
  if(file.size>3_000_000){message('Backup too large (3 MB maximum).',true);return;}
  try{const text=typeof file.text==='function'?await file.text():await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(file);});await importBackupText(text);}
  catch(_){message('Could not read that JSON backup.',true);}
 });
 async function importBackupText(text){
  if(!identity||!accountValid(accountId)){message('Account identity unavailable.',true);return;}
  if(typeof text!=='string'||text.length>3_000_000){message('Backup too large (3 MB maximum).',true);return;}
  try{
   const data=JSON.parse(text);
   const current=identityFromPage();
   if(!current||current.id!==accountId||data.format!=='ChristmasTownCompassInventory'||data.version!==1||String(data.playerId)!==accountId||!Array.isArray(data.entries)||data.entries.length>10000){message('Import rejected: invalid backup or Torn player ID mismatch.',true);return;}
   if(!confirm('Merge '+data.entries.length+' entries into '+accountId+'? Existing entries will be preserved.'))return;
   const known=new Set(ledger.map(e=>e.id));let added=0;
   for(const raw of data.entries){const entry=safeEntry(raw);if(entry&&!known.has(entry.id)&&ledger.length<10000){ledger.push(entry);known.add(entry.id);added++;}}
   if(data.prices&&typeof data.prices==='object'&&!Array.isArray(data.prices)){
    for(const [key,val] of Object.entries(data.prices).slice(0,5000))if(key.length<=100&&Number.isFinite(Number(val))&&Number(val)>=0)customPrices[key.slice(0,100)]=Math.round(Number(val));
    localStorage.setItem(PRICE_ROOT+accountId,JSON.stringify(customPrices));
   }
   if(saveLedger()){renderLedger();message('Imported '+added+' new entries into logged-in account ['+accountId+'].');}
  }catch(_){message('Could not read that JSON backup.',true);}
 }

 safeTask('Panel',mountPanel);if(active())safeTask('Colors',applyColors);safeTask('Compass',scan);
 // Poll only local, active-page DOM; no outside-range network queries, game requests, or off-tab alerts.
 // The native game determines how far away objects enter its loaded map DOM.
 const timer=setInterval(()=>safeTask('Compass',scan),350);
 window.addEventListener('pagehide',()=>{catalogController?.abort();compass.style.display='none';});
 // Town Tools (v1.2.5): independent design informed by feature comparison with
 // Christmas Town Helper+ (MIT). No source code from that script is embedded.
 // Active document only, no new fetch/XHR, no automatic game actions.
 runtime.phase='town tools';
 const TOOLS_KEY='ct-compass-town-tools-v125';
 const toolsDefault={autoGameHints:true,garlandHints:true,typoHints:true,clawHints:true,showNPCs:true,showSanta:true,showGrinch:true,wideMap:false,clearMapShading:true,hideFog:false,joystick:false,dpadLocked:false,dpadPosition:null,dpadStyle:"rounded",dpadSize:100,dpadOpacity:100,wordHints:true,hangmanHints:true,cleanWreath:false,cleanSnowball:false,showStatus:true,gingerbreadHints:true,presentPickHints:true,spinWheelHints:true,couponHints:true,giftShopHints:true,grinchHints:true,npcColor:'#03b1ff',santaColor:'#ff0100',grinchColor:'#58e16f'};
 let toolsStored={};try{toolsStored=JSON.parse(localStorage.getItem(TOOLS_KEY)||'{}')||{};}catch(_){}
 const townPrefs={...toolsDefault,...toolsStored};
 const dpadStyles=['rounded','round','octagon','bevel','shield','arcade','wide','tall','compact','large'];
 if(!dpadStyles.includes(townPrefs.dpadStyle))townPrefs.dpadStyle='rounded';
 function clampDpadSize(value){const n=Number(value);return value!==null&&value!==''&&Number.isFinite(n)?Math.min(100,Math.max(60,Math.round(n))):100;}
 function clampDpadOpacity(value){const n=Number(value);return value!==null&&value!==''&&Number.isFinite(n)?Math.min(100,Math.max(10,Math.round(n))):100;}
 townPrefs.dpadSize=clampDpadSize(townPrefs.dpadSize);
 townPrefs.dpadOpacity=clampDpadOpacity(townPrefs.dpadOpacity);
 if(toolsStored.dpadSize!==townPrefs.dpadSize||toolsStored.dpadOpacity!==townPrefs.dpadOpacity)saveTools();
 if(!toolsStored.highlightDefaults157){
  const previous={npcColor:'#ff7d45',santaColor:'#ffdf60',grinchColor:'#58e26e'};
  for(const key of Object.keys(previous))if(typeof townPrefs[key]==='string'&&townPrefs[key].toLowerCase()===previous[key])townPrefs[key]=toolsDefault[key];
  townPrefs.highlightDefaults157=true;saveTools();
 }
 function saveTools(){try{localStorage.setItem(TOOLS_KEY,JSON.stringify(townPrefs));}catch(_){}}
 const toolCss=document.createElement('style');toolCss.id=ID+'-town-css';toolCss.textContent=`
 #${ID}-panel .ct-town{display:none;border-top:1px solid var(--ct-theme-border,#455d6c);padding:10px;background:var(--ct-theme-panel,#202f3c);color:var(--ct-theme-text,#e9f3fa)}
 #${ID}-panel.ct-town-open .ct-town{display:block}
 #${ID}-panel .ct-town-dropdowns{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:5px;min-width:0}
 #${ID}-panel .ct-town-dropdown{min-width:0;border:1px solid var(--ct-theme-border,#526c7b);border-radius:6px;background:var(--ct-theme-surface,#283e4e)}
 #${ID}-panel .ct-town-dropdown>summary{display:flex;align-items:center;justify-content:center;gap:4px;min-height:34px;height:100%;padding:6px 4px;cursor:pointer;font-weight:600;color:var(--ct-theme-text,#e4f3fa);user-select:none;list-style:none;text-align:center;overflow-wrap:anywhere}
 #${ID}-panel .ct-town-dropdown>summary::-webkit-details-marker{display:none}
 #${ID}-panel .ct-town-dropdown>summary::before{content:"▸";flex:none}
 #${ID}-panel .ct-town-dropdown[open]>summary::before{content:"▾"}
 #${ID}-panel .ct-town-dropdown>summary:focus-visible{outline:2px solid var(--ct-theme-accent,#8bddff);outline-offset:-3px}
 #${ID}-panel .ct-town-dropdown[open]{border-color:var(--ct-theme-accent,#8aaebf);background:var(--ct-theme-active,#36576b)}
 #${ID}-panel .ct-town-panels>.ct-town-card{margin-top:7px}
 @media(max-width:480px){#${ID}-panel .ct-town-dropdowns{gap:3px}#${ID}-panel .ct-town-dropdown>summary{font-size:11px;padding:6px 2px;gap:2px}}
 #${ID}-panel .ct-town-card{border:1px solid var(--ct-theme-border,#526c7b);background:var(--ct-theme-surface,#283e4e);padding:10px;border-radius:7px;min-width:0}
 #${ID}-panel .ct-town-card h4{font-size:13px;margin:0 0 7px;color:var(--ct-theme-text,#d6edf8)}
 #${ID}-panel .ct-town-card label{display:flex;align-items:center;gap:5px;margin:5px 0}
 #${ID}-panel .ct-town-card input:not([type=checkbox]),#${ID}-panel .ct-town-card select{width:100%;min-width:0;border-radius:5px;background:var(--ct-theme-field,#192b38);color:var(--ct-theme-text,#fff);border:1px solid var(--ct-theme-border,#607c8d);padding:6px}
 #${ID}-panel textarea{background:var(--ct-theme-field,#192b38);color:var(--ct-theme-text,#fff);border-color:var(--ct-theme-border,#607c8d)}
 #${ID}-panel input[type=checkbox],#${ID}-panel input[type=range]{accent-color:var(--ct-theme-accent,auto)}
 #${ID}-panel .ct-town-card[hidden]{display:none!important}
 #${ID}-panel .ct-theme-box{padding-bottom:11px;margin-bottom:12px;border-bottom:1px solid var(--ct-theme-border,#526c7b)}
 #${ID}-panel .ct-theme-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:8px;margin-bottom:8px}
 #${ID}-panel .ct-theme-editor{padding:8px;border:1px solid var(--ct-theme-border,#526c7b);border-radius:6px;background:var(--ct-theme-surface,#223340);min-width:0}
 #${ID}-panel .ct-theme-editor>label{display:flex;flex-wrap:wrap;margin:0;gap:5px;font-weight:600}
 #${ID}-panel .ct-theme-editor select{width:100%;max-width:100%;background:var(--ct-theme-field,#192b38);border-color:var(--ct-theme-border,#607c8d);color:var(--ct-theme-text,#fff)}
 #${ID}-panel .ct-theme-colours{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:5px;margin-top:8px}
 #${ID}-panel .ct-theme-colours[hidden]{display:none!important}
 #${ID}-panel .ct-theme-colours label{display:flex;justify-content:space-between;gap:4px;margin:0;font-size:11px;overflow-wrap:anywhere}
 #${ID}-panel .ct-theme-colours input[type=color]{width:36px;min-width:36px;height:26px;padding:0;background:transparent;border:0}
 #${ID}-panel .ct-town-card .bftd-colour-settings .bftd-grid{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));margin:0}
 #${ID}-panel .ct-town-card .bftd-colour-settings label.bftd-color{display:flex;justify-content:space-between;align-items:center;gap:6px;margin:0;min-height:33px;overflow-wrap:anywhere}
 #${ID}-panel .ct-town-card .bftd-colour-settings input[type=color]{width:38px;min-width:38px;height:27px;padding:0;background:transparent;border:0}
 #${ID}-panel .ct-town-card .bftd-colour-settings .bftd-sound-list{grid-template-columns:repeat(auto-fill,minmax(min(170px,100%),1fr))}
 #${ID}-panel .ct-town-card .bftd-map-settings{border-top:1px solid var(--ct-theme-border,#526c7b);margin-top:12px;padding-top:12px}
 #${ID}-panel .ct-town-card .bftd-map-settings .bftd-filters,#${ID}-panel .ct-town-card .bftd-map-settings .bftd-actions{display:flex;flex-direction:column;align-items:flex-start;gap:0}
 #${ID}-panel .ct-town-card [data-pref=dpadStyle]{max-width:210px}
 #${ID}-panel .ct-dpad-size-setting{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #${ID}-panel .ct-dpad-size-setting input[type=range]{width:130px;max-width:100%;padding:0;border:0;background:transparent}
 #${ID}-panel .ct-dpad-size-setting output{min-width:35px;font-variant-numeric:tabular-nums}
 #${ID}-panel .ct-town-card .bftd-map-settings label{white-space:normal;flex-wrap:wrap}
 #${ID}-panel .ct-town-card .bftd-map-settings input[type=range]{width:130px;max-width:100%;padding:0;border:0;background:transparent}
 #${ID}-panel .ct-town-card .bftd-map-settings .bftd-actions button{margin-top:6px}
 #${ID}-panel .ct-town-card .bftd-map-settings .bftd-note{font-size:11px;color:var(--ct-theme-muted,#b4ccdb)}
 #${ID}-panel .ct-town-solver{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #${ID}-panel .ct-town-solver select{font-size:12px}
 #${ID}-panel .ct-town-pills{display:flex;gap:4px;flex-wrap:wrap}
 #${ID}-panel .ct-town-pill{border:1px solid var(--ct-theme-border,#526f84);padding:3px 6px;border-radius:8px;background:var(--ct-theme-surface,#1e3443);font-size:11px}
 #${ID}-panel .ct-town-result{padding:7px;border-radius:5px;background:var(--ct-theme-surface,#1b3441);min-height:27px;overflow-wrap:anywhere;margin:7px 0}
 #${ID}-panel .ct-town-note{font-size:11px;color:var(--ct-theme-muted,#b4ccdb)}
 #${ID}-panel .ct-town-smallbuttons{display:flex;gap:5px;flex-wrap:wrap}
 #${ID}-panel button[disabled]{opacity:.45;cursor:not-allowed}
 #${ID}-joystick{position:fixed;right:17px;bottom:23px;z-index:9999;box-sizing:border-box;width:164px;height:164px;max-width:calc(100vw - 8px);max-height:calc(100vh - 8px);border-radius:28px;background:var(--ct-theme-panel,#142a38e8);border:2px solid var(--ct-theme-border,#7096ad);display:none;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));padding:10px;gap:4px;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:0 3px 12px #0008}
 #${ID}-joystick .ct-dpad-drag-ring{position:absolute;inset:0;border:3px solid var(--ct-theme-border,#82a4b4);border-radius:inherit;box-sizing:border-box;cursor:grab;touch-action:none;z-index:0}
 #${ID}-joystick[data-position-locked="true"] .ct-dpad-drag-ring{cursor:default;border-color:var(--ct-theme-border,#526f7e)}
 #${ID}-joystick[data-dragging="true"] .ct-dpad-drag-ring{cursor:grabbing;border-color:var(--ct-theme-accent,#b8e6f6)}
 #${ID}-joystick button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;min-height:0;margin:0;padding:0;background:var(--ct-theme-button,#254457);color:var(--ct-theme-text,#f3faff);border:1px solid var(--ct-theme-border,#89aabd);border-radius:11px;font:bold 20px/1 system-ui,Arial,sans-serif;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
 #${ID}-joystick button[data-dir=north-west]{--dpad-arrow-angle:-135deg;grid-column:1;grid-row:1;border-radius:11px;font-size:19px;background:var(--ct-theme-surface,#2b4655)}
 #${ID}-joystick button[data-dir=north]{--dpad-arrow-angle:-90deg;grid-column:2;grid-row:1}
 #${ID}-joystick button[data-dir=north-east]{--dpad-arrow-angle:-45deg;grid-column:3;grid-row:1;border-radius:11px;font-size:19px;background:var(--ct-theme-surface,#2b4655)}
 #${ID}-joystick button[data-dir=west]{--dpad-arrow-angle:180deg;grid-column:1;grid-row:2}
 #${ID}-joystick button[data-dir=close]{grid-column:2;grid-row:2;font-size:17px;background:var(--ct-theme-surface,#213846)}
 #${ID}-joystick button[data-dir=east]{--dpad-arrow-angle:0deg;grid-column:3;grid-row:2}
 #${ID}-joystick button[data-dir=south-west]{--dpad-arrow-angle:135deg;grid-column:1;grid-row:3;border-radius:11px;font-size:19px;background:var(--ct-theme-surface,#2b4655)}
 #${ID}-joystick button[data-dir=south]{--dpad-arrow-angle:90deg;grid-column:2;grid-row:3}
 #${ID}-joystick button[data-dir=south-east]{--dpad-arrow-angle:45deg;grid-column:3;grid-row:3;border-radius:11px;font-size:19px;background:var(--ct-theme-surface,#2b4655)}
 #${ID}-joystick .ct-dpad-drag-ring{background:linear-gradient(135deg,#ffffff13,transparent 42%,#00000022);box-shadow:inset 0 0 0 1px #0007}
 #${ID}-joystick .ct-dpad-drag-ring::after{content:"";position:absolute;inset:5px;border:1px solid var(--ct-theme-border,#82a4b4);border-radius:inherit;opacity:.45;pointer-events:none}
 #${ID}-joystick button{box-shadow:inset 0 1px 0 #ffffff22,0 2px 2px #0005}
 #${ID}-joystick button[data-dir=close]{border-radius:50%;width:76%;height:76%;align-self:center;justify-self:center;font-size:19px;box-shadow:inset 0 1px 4px #0008}
 #${ID}-joystick[data-dpad-style="rounded"]{width:176px;height:176px;border-radius:27px;gap:5px;padding:12px}
 #${ID}-joystick[data-dpad-style="rounded"] button{border-radius:12px}
 #${ID}-joystick[data-dpad-style="rounded"] button[data-dir=close]{border-radius:50%}
 #${ID}-joystick[data-dpad-style="round"]{width:184px;height:184px;border-radius:50%;padding:13px;gap:4px;grid-template-columns:1fr 1.12fr 1fr;grid-template-rows:1fr 1.12fr 1fr}
 #${ID}-joystick[data-dpad-style="round"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=north-west]{border-radius:90% 10px 10px 10px;padding-top:6px;padding-left:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=north-east]{border-radius:10px 90% 10px 10px;padding-top:6px;padding-right:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=south-west]{border-radius:10px 10px 10px 90%;padding-left:6px;padding-bottom:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=south-east]{border-radius:10px 10px 90% 10px;padding-right:6px;padding-bottom:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=close]{border-radius:50%}
 #${ID}-joystick[data-dpad-style="octagon"]{width:184px;height:184px;border-radius:0;clip-path:polygon(12% 0,88% 0,100% 12%,100% 88%,88% 100%,12% 100%,0 88%,0 12%);padding:14px;gap:5px}
 #${ID}-joystick[data-dpad-style="octagon"] button{border-radius:0;clip-path:polygon(12% 0,88% 0,100% 12%,100% 88%,88% 100%,12% 100%,0 88%,0 12%);box-shadow:inset 0 0 0 2px #ffffff17}
 #${ID}-joystick[data-dpad-style="octagon"] .ct-dpad-drag-ring::after{clip-path:polygon(12% 0,88% 0,100% 12%,100% 88%,88% 100%,12% 100%,0 88%,0 12%);background:linear-gradient(45deg,transparent 48%,var(--ct-theme-border,#82a4b4) 49%,transparent 51%);opacity:.24}
 #${ID}-joystick[data-dpad-style="bevel"]{width:200px;height:170px;border-radius:0;clip-path:polygon(10% 0,90% 0,100% 50%,90% 100%,10% 100%,0 50%);padding:13px 20px;gap:5px;grid-template-columns:1fr 1.15fr 1fr}
 #${ID}-joystick[data-dpad-style="bevel"] button{border-radius:0;clip-path:polygon(10% 0,90% 0,100% 50%,90% 100%,10% 100%,0 50%);box-shadow:inset 0 2px 0 #ffffff22,inset 0 -3px 0 #0004}
 #${ID}-joystick[data-dpad-style="shield"]{width:184px;height:196px;border-radius:24px 24px 0 0;clip-path:polygon(0 0,100% 0,100% 80%,85% 94%,50% 100%,15% 94%,0 80%);padding:12px 12px 20px;gap:5px;grid-template-rows:1fr 1fr 1.06fr}
 #${ID}-joystick[data-dpad-style="shield"] button{border-radius:9px 9px 15px 15px}
 #${ID}-joystick[data-dpad-style="shield"] button[data-dir=south-west]{border-radius:9px 9px 6px 24px;padding-bottom:4px}
 #${ID}-joystick[data-dpad-style="shield"] button[data-dir=south-east]{border-radius:9px 9px 24px 6px;padding-bottom:4px}
 #${ID}-joystick[data-dpad-style="shield"] button[data-dir=south]{border-radius:8px 8px 35% 35%}
 #${ID}-joystick[data-dpad-style="shield"] button[data-dir=close]{border-radius:50%}
 #${ID}-joystick[data-dpad-style="arcade"]{width:186px;height:186px;border-radius:9px;box-shadow:0 5px 0 var(--ct-theme-border,#526f7e),0 8px 14px #0008;padding:12px;gap:7px}
 #${ID}-joystick[data-dpad-style="arcade"] button{border-radius:7px;border:2px solid var(--ct-theme-border,#89aabd);box-shadow:0 3px 0 #0009,inset 0 3px 0 #ffffff22,inset 0 -2px 0 #0003}
 #${ID}-joystick[data-dpad-style="arcade"] button[data-dir=close]{border-radius:50%}
 #${ID}-joystick[data-dpad-style="wide"]{width:238px;height:158px;border-radius:34px;padding:12px 16px;gap:5px;grid-template-columns:1.2fr 1fr 1.2fr}
 #${ID}-joystick[data-dpad-style="wide"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="wide"] button[data-dir=west],#${ID}-joystick[data-dpad-style="wide"] button[data-dir=east]{border-radius:24px}
 #${ID}-joystick[data-dpad-style="wide"] button[data-dir=close]{width:40px;max-width:100%;border-radius:50%}
 #${ID}-joystick[data-dpad-style="tall"]{width:158px;height:238px;border-radius:34px;padding:16px 12px;gap:5px;grid-template-rows:1.2fr 1fr 1.2fr}
 #${ID}-joystick[data-dpad-style="tall"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="tall"] button[data-dir=north],#${ID}-joystick[data-dpad-style="tall"] button[data-dir=south]{border-radius:24px}
 #${ID}-joystick[data-dpad-style="tall"] button[data-dir=close]{height:40px;max-height:100%;border-radius:50%}
 #${ID}-joystick[data-dpad-style="compact"]{width:148px;height:148px;border-radius:16px;padding:8px;gap:3px}
 #${ID}-joystick[data-dpad-style="compact"] button{border-radius:5px;box-shadow:none}
 #${ID}-joystick[data-dpad-style="compact"] button[data-dir=close]{width:85%;height:85%;border-radius:8px}
 #${ID}-joystick[data-dpad-style="compact"] button svg{width:23px;height:23px}
 #${ID}-joystick[data-dpad-style="large"]{width:218px;height:218px;border-radius:38px;padding:14px;gap:7px}
 #${ID}-joystick[data-dpad-style="large"] button{border-radius:18px;border-width:2px}
 #${ID}-joystick[data-dpad-style="large"] button[data-dir=close]{border-radius:50%}
 #${ID}-joystick[data-dpad-style="large"] button svg{width:36px;height:36px}
 #${ID}-joystick button svg{display:block;width:28px;height:28px;max-width:90%;max-height:90%;flex:none;pointer-events:none;transform:rotate(var(--dpad-arrow-angle,0deg))}
 #${ID}-joystick button[data-dir][aria-pressed="true"]{background:var(--ct-theme-active,#4b778d);border-color:var(--ct-theme-accent,#d3f4ff);color:var(--ct-theme-text,#fff);box-shadow:inset 0 0 5px #0005!important;transform:translateY(1px)}
 #${ID}-joystick button:focus-visible{outline:2px solid var(--ct-theme-accent,#8bddff);outline-offset:-3px}
 #christmastownroot .ct-user[data-bftd-npc-type]::after{content:""!important;display:block!important;position:absolute!important;inset:calc(-1 * var(--bftd-ring-offset,5px))!important;box-sizing:border-box!important;border:3px solid var(--bftd-npc-color)!important;border-radius:50%!important;box-shadow:0 0 8px 1px var(--bftd-npc-color),inset 0 0 4px var(--bftd-npc-color)!important;opacity:1!important;pointer-events:none!important;transform:none!important;animation:none!important;transition:none!important;z-index:30!important}
 #christmastownroot.bftd-map-wide :is(#ct-wrap,.ct-wrap){display:flex!important;flex-direction:column!important;max-width:100%!important;width:100%!important}
 @media(min-width:785px){
 #christmastownroot.bftd-map-wide :is(#ct-wrap,.ct-wrap) :is(.user-map-container,.map-overview){width:784px!important;max-width:100%!important;height:600px!important}
 #christmastownroot.bftd-map-wide .map-overview #world{top:135px!important;left:225px!important}
 }
 @media(max-width:784px){
 #christmastownroot.bftd-map-wide .user-map-container{width:100%!important}
 #christmastownroot.bftd-map-wide .map-overview{width:384px!important;max-width:100%!important;height:385px!important;top:-27px}
 #christmastownroot.bftd-map-wide .map-overview #world{top:122px;left:122px;zoom:67%}
 }
 #${ID}-hints-panel{display:block;position:static;box-sizing:border-box;width:100%;max-width:100%;min-width:0;flex:0 0 auto;clear:both;margin:3px 0;background:var(--ct-theme-panel,var(--ct-panel-bg,#1b2630));color:var(--ct-theme-text,#e8f4fb);border:1px solid var(--ct-theme-border,#536d7c);border-radius:7px;font:12px Arial,system-ui,sans-serif;overflow:hidden}
 #${ID}-hints-panel[hidden]{display:none!important}
 #${ID}-hints-panel .ct-live-hints{display:flex;align-items:center;gap:8px;white-space:nowrap;border-top:1px solid var(--ct-theme-border,#445b69);padding:7px 10px;background:var(--ct-theme-surface,#1b3441);color:var(--ct-theme-text,#d8f5e1);min-width:0}
 #${ID}-hints-panel .ct-live-hints[hidden]{display:none!important}
 #${ID}-hints-panel .ct-live-hints span{overflow-x:auto;white-space:nowrap;flex:1;min-width:0;scrollbar-width:thin}
 #${ID}-hints-panel .ct-live-hints strong{flex-shrink:0}
 /* Suppress obsolete floating panels from an accidentally retained older Compass copy. */
 [id^="bftd-ct-v"][id$="-decoder"]{display:none!important}
 #${ID}-chest-inline{border-top:1px solid var(--ct-theme-border,#445b69);padding:7px 10px;background:var(--ct-theme-surface,#1b3441);color:var(--ct-theme-text,#d8f5e1)}
 #${ID}-chest-inline[hidden]{display:none!important}
 #${ID}-chest-inline .ct-chest-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #${ID}-chest-inline .ct-next-code{font-weight:800;color:var(--ct-theme-accent,#bbf8b7);font-size:15px}
 #${ID}-chest-inline .ct-chest-count{margin-left:auto;color:var(--ct-theme-muted,#acc4d4)}
 #${ID}-chest-inline .ct-chest-checks{display:grid;gap:3px;max-height:180px;overflow-y:auto}
 #${ID}-chest-inline .ct-check-row{display:flex;align-items:center;gap:5px;padding-top:4px}
 #${ID}-chest-inline .ct-check-row span{min-width:60px}
 #${ID}-chest-inline .ct-check-row .ct-native-number-copy{flex:none;display:inline-flex;align-items:center;justify-content:center;pointer-events:none}
 #${ID}-chest-inline .ct-check-row .ct-number-unavailable{width:25px;height:24px;background:transparent;border:1px solid var(--ct-theme-border,#647481);border-radius:4px;color:inherit}
 #${ID}-chest-inline .ct-check-row small,#${ID}-chest-inline .ct-chest-note{font-size:11px;color:var(--ct-theme-muted,#bed0dc)}
 /* Only native map decoration; keep the item-finder compass and hit areas. */
 #christmastownroot.bftd-map-clear .ct-user-wrap .user-map::before{display:none!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="overlay"]{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="surface"]{background-image:none!important;background-color:transparent!important;box-shadow:none!important;border-color:transparent!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-direction]{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-before]::before,
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-after]::after{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="host"]{box-shadow:none!important;background-image:var(--bftd-map-clean-background,none)!important}
 #christmastownroot.bftd-map-fogless .wb_fog{display:none!important}
 #christmastownroot.bftd-clean-wreath img[alt='christmas wreath']{opacity:.15!important}
 #christmastownroot.bftd-clean-snowball div[class^='moving-block'] img[alt^='santa']{opacity:.2!important}
 `;
 document.head.appendChild(toolCss);
 const town=document.createElement('section');town.className='ct-town';town.id=ID+'-town';
 town.innerHTML=`<div class="ct-town-dropdowns">
 <details class="ct-town-dropdown" data-dropdown="games" name="${ID}-town-group"><summary aria-controls="${ID}-town-games" aria-expanded="false">Mini-game hints</summary></details>
 <details class="ct-town-dropdown" data-dropdown="display" name="${ID}-town-group"><summary aria-controls="${ID}-town-display" aria-expanded="false">Map & controls</summary></details>
 <details class="ct-town-dropdown" data-dropdown="colours" name="${ID}-town-group"><summary aria-controls="${ID}-town-colours" aria-expanded="false">Colours</summary></details>
 </div><div class="ct-town-panels">
 <div class="ct-town-card" data-section="games" id="${ID}-town-games" hidden><h4>Combination chest hints</h4><p class="ct-town-note">The next suggested combination and all checks appear in the temporary hints panel between the game and map list while a combination chest is open. Change digits and press Torn\u2019s Unlock button yourself.</p><h4>🎮 Mini-game hints</h4><label><input type="checkbox" data-pref="autoGameHints"> Read visible game details automatically</label><div id="${ID}-game-status" class="ct-town-result" aria-live="polite">No active minigame detected.</div><label><input type="checkbox" data-pref="wordHints"> Word Fixer</label><input id="${ID}-jumble" placeholder="Type scrambled word"><div id="${ID}-word-answer" class="ct-town-result"></div><label><input type="checkbox" data-pref="hangmanHints"> Hangman suggestions</label><input id="${ID}-hang-pattern" placeholder="Pattern e.g. _ A _ _ A"><input id="${ID}-hang-wrong" placeholder="Wrong letters e.g. B C D"><div id="${ID}-hang-answer" class="ct-town-result"></div><h4>⏱️ Typocalypse</h4><label><input type="checkbox" data-pref="typoHints"> Live word queue</label><div id="${ID}-typo" class="ct-town-result"></div><h4>🎁 Santa Clawz</h4><label><input type="checkbox" data-pref="clawHints"> Santa Clawz helper</label><div id="${ID}-claw" class="ct-town-result"></div><h4>🎄 Garland Assemble</h4><label><input type="checkbox" data-pref="garlandHints"> Live 5×5 solver and board guide</label><div id="${ID}-garland" class="ct-town-result"></div><button type="button" id="${ID}-garland-solve">Recalculate visible garland</button><h4>🎯 Other Christmas Town minigames</h4><label><input type="checkbox" data-pref="gingerbreadHints"> Gingerbread Men</label><label><input type="checkbox" data-pref="presentPickHints"> Present Pick / Pick your present</label><label><input type="checkbox" data-pref="spinWheelHints"> Spin The Wheel</label><label><input type="checkbox" data-pref="couponHints"> Coupon Exchange</label><label><input type="checkbox" data-pref="giftShopHints"> Gift Shop</label><p class="ct-town-note">These additional switches reserve separate per-game preferences. Assistive displays for these games are not yet fully implemented.</p><p class="ct-town-note">Read-only assistance from the currently visible game. No automatic play, clicks, answer submissions or extra requests. Puzzle suggestions may need checking when the game changes its markup.</p></div>
 <div class="ct-town-card" data-section="display" id="${ID}-town-display" hidden><h4>🗺️ Display & manual controls</h4><label><input type="checkbox" data-pref="wideMap"> Expand map layout</label><label><input type="checkbox" data-pref="clearMapShading"> Clear native map compass, shading and direction letters</label><button type="button" id="${ID}-map-diagnostics">Copy map appearance diagnostics</button><label><input type="checkbox" data-pref="hideFog"> Hide helper fog overlays</label><label><input type="checkbox" data-pref="joystick"> Show touch D-pad</label><label><input type="checkbox" data-pref="dpadLocked"> Lock D-pad position</label><label>D-pad panel style <select data-pref="dpadStyle"><option value="rounded">Rounded square</option><option value="round">Classic circle</option><option value="octagon">Octagon</option><option value="bevel">Bevelled hex</option><option value="shield">Shield</option><option value="arcade">Arcade square</option><option value="wide">Wide controller</option><option value="tall">Tall controller</option><option value="compact">Compact square</option><option value="large">Large controller</option></select></label><label class="ct-dpad-size-setting">D-pad panel size <input type="range" min="60" max="100" step="1" data-pref="dpadSize" aria-label="D-pad panel size"><output id="${ID}-dpad-size-value">100%</output></label><label class="ct-dpad-size-setting">D-pad panel opacity <input type="range" min="10" max="100" step="1" data-pref="dpadOpacity" aria-label="D-pad panel opacity"><output id="${ID}-dpad-opacity-value">100%</output></label><label><input type="checkbox" data-pref="cleanWreath"> Reduce wreath decoration opacity</label><label><input type="checkbox" data-pref="cleanSnowball"> Reduce Snowball Shooter visual clutter</label><label><input type="checkbox" data-pref="showStatus"> Show ornament bonuses if visible</label><div id="${ID}-bonuses" class="ct-town-note"></div><p class="ct-town-note">The D-pad only sends directional key events while physically held. No unattended movement.</p></div>
 <div class="ct-town-card" data-section="colours" id="${ID}-town-colours" hidden></div>
 </div>`;
 const settingsBody=panel.querySelector('.bftd-body');
 const liveHints=document.createElement('div');liveHints.className='ct-live-hints';liveHints.hidden=true;liveHints.setAttribute('role','status');liveHints.innerHTML='<strong></strong><span tabindex="0"></span>';const helperSlot=document.createElement('section');helperSlot.id=ID+'-hints-panel';helperSlot.className='ct-helper-slot';helperSlot.hidden=true;helperSlot.setAttribute('aria-label','Christmas Town live hints');helperSlot.appendChild(liveHints);
 // Move the original live settings nodes, preserving inputs, handlers and persisted values.
 town.querySelector('[data-section="colours"]').appendChild(settingsBody.querySelector('.bftd-colour-settings'));
 town.querySelector('[data-section="display"]').appendChild(settingsBody.querySelector('.bftd-map-settings'));
 settingsBody.appendChild(town);
 panel.classList.add('ct-town-open');
 const dropdowns=[...town.querySelectorAll('[data-dropdown]')],townSections=[...town.querySelectorAll('[data-section]')];
 let activeDropdown=null;
 function setTownDropdown(name){
  activeDropdown=name;
  for(const dropdown of dropdowns){
   const open=dropdown.dataset.dropdown===name;
   if(open&&!dropdown.hasAttribute('open'))dropdown.setAttribute('open','');
   else if(!open&&dropdown.hasAttribute('open'))dropdown.removeAttribute('open');
   dropdown.querySelector('summary').setAttribute('aria-expanded',String(open));
  }
  for(const section of townSections)section.hidden=section.dataset.section!==name;
 }
 for(const dropdown of dropdowns){
  dropdown.querySelector('summary').addEventListener('click',e=>{e.preventDefault();setTownDropdown(activeDropdown===dropdown.dataset.dropdown?null:dropdown.dataset.dropdown);});
  // Native details grouping plus an explicit fallback for older PDA WebViews.
  dropdown.addEventListener('toggle',()=>{
   if(dropdown.hasAttribute('open')&&activeDropdown!==dropdown.dataset.dropdown)setTownDropdown(dropdown.dataset.dropdown);
   else if(!dropdown.hasAttribute('open')&&activeDropdown===dropdown.dataset.dropdown)setTownDropdown(null);
  });
 }
 setTownDropdown(null);
 toggle.addEventListener('click',()=>{if(!settings.open)setTownDropdown(null);});
 // All ring colour controls share one settings grid; NPC colours use the Town Tools storage key.
 for(const [pref,label,visible] of [['santaColor','Santa','showSanta'],['grinchColor','Grinch','showGrinch'],['npcColor','Other NPCs','showNPCs']]){
  const box=document.createElement('div');box.className='bftd-item-setting';
  const row=document.createElement('label');row.className='bftd-color';row.textContent=label;
  const pick=document.createElement('input');pick.type='color';pick.dataset.npcColor=pref;pick.value=townPrefs[pref];
  pick.setAttribute('aria-label',label+' colour');
  pick.addEventListener('input',()=>{townPrefs[pref]=pick.value;saveTools();markNPCs();});
  row.append(pick);box.append(row);colorsBox.append(box);
  const labelToggle=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=!!townPrefs[visible];
  labelToggle.append(checkbox,document.createTextNode(label));
  checkbox.addEventListener('change',()=>{townPrefs[visible]=checkbox.checked;saveTools();markNPCs();});
  filtersBox.append(labelToggle);
 }
 panel.querySelector('#'+ID+'-reset').addEventListener('click',()=>{
  for(const key of ['santaColor','grinchColor','npcColor']){townPrefs[key]=toolsDefault[key];const input=colorsBox.querySelector('[data-npc-color="'+key+'"]');if(input)input.value=townPrefs[key];}
  saveTools();markNPCs();
 });
 for(const el of town.querySelectorAll('[data-pref]')){
  const key=el.dataset.pref;if(!(key in townPrefs))continue;
  if(key==='dpadSize'||key==='dpadOpacity'){
   const resizing=key==='dpadSize';
   const output=town.querySelector('#'+ID+(resizing?'-dpad-size-value':'-dpad-opacity-value'));
   const clamp=resizing?clampDpadSize:clampDpadOpacity;
   const syncValue=()=>{el.value=String(townPrefs[key]);output.textContent=townPrefs[key]+'%';el.setAttribute('aria-valuetext',townPrefs[key]+'%');};
   syncValue();
   const update=()=>{const next=clamp(el.value);if(next!==townPrefs[key]){if(resizing){releaseDirection();finishDpadDrag();}townPrefs[key]=next;saveTools();refreshDpadPosition();}syncValue();};
   el.addEventListener('input',update);el.addEventListener('change',update);continue;
  }
  if(el.type==='checkbox')el.checked=!!townPrefs[key];else el.value=townPrefs[key];
  el.addEventListener('change',()=>{if(key==='dpadStyle'){if(!dpadStyles.includes(el.value))return;releaseDirection();finishDpadDrag();}townPrefs[key]=el.type==='checkbox'?el.checked:el.value;saveTools();updateTownAppearance();if(key==='wideMap')updateMapButton();});
 }
 const joystick=document.createElement('div');joystick.id=ID+'-joystick';joystick.setAttribute('role','group');joystick.setAttribute('aria-label','Eight-direction movement controls');
 joystick.innerHTML=`<div class="ct-dpad-drag-ring" title="Drag to reposition D-pad"></div><button type="button" data-dir="north-west" aria-label="Move north-west" title="North-west" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="north" aria-label="Move north" title="North" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="north-east" aria-label="Move north-east" title="North-east" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="west" aria-label="Move west" title="West" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="close" aria-label="Hide D-pad" title="Hide D-pad">×</button><button type="button" data-dir="east" aria-label="Move east" title="East" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south-west" aria-label="Move south-west" title="South-west" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south" aria-label="Move south" title="South" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south-east" aria-label="Move south-east" title="South-east" aria-pressed="false">${compassArrowMarkup}</button>`;
 document.body.appendChild(joystick);
 // Independent local appearance presets, scoped exclusively to owned panels.
 const paletteFields=[['panel','Panel background'],['surface','Card background'],['button','Button background'],['field','Input background'],['border','Borders'],['text','Text and icons'],['muted','Secondary text'],['accent','Accent']];
 const themePresets={
  torn:{label:'Torn dark',colors:['#242424','#343434','#424242','#202020','#646464','#eeeeee','#b9b9b9','#c7dfaa']},
  evergreen:{label:'Evergreen',colors:['#14271f','#203c30','#2c5040','#172c23','#547b66','#e8f5eb','#b6d3bf','#8cdda4']},
  crimson:{label:'Crimson',colors:['#2e1b21','#482933','#623d47','#291a1f','#91626d','#fff0f2','#e4bdc3','#ffb3b7']},
  frost:{label:'Arctic blue',colors:['#142635','#223c54','#2c516c','#172d40','#5d829d','#e9f8ff','#b5d4e9','#9bdfff']},
  violet:{label:'Midnight violet',colors:['#221d32','#392e50','#4c3d66','#241d36','#7e6ca3','#f4efff','#d0c2e8','#cbb1ff']},
  amber:{label:'Warm amber',colors:['#30251b','#493729','#60472f','#2c231b','#8a7151','#fff4e2','#e3c9a6','#ffd080']}
,
  obsidian:{label:'Obsidian',colors:['#141418','#212128','#303039','#111116','#555561','#f4f4fa','#c3c3d0','#c2c2d9']},
  graphite:{label:'Graphite',colors:['#202329','#30343b','#3b4149','#191d22','#69747f','#f1f5f9','#c4ced8','#a7c4dc']},
  slate:{label:'Steel blue',colors:['#1c2731','#2a3b49','#344959','#17212a','#638298','#eaf5ff','#c4d9e8','#a5d5f3']},
  navy:{label:'Deep ocean',colors:['#101e32','#1b304b','#25405e','#101a2c','#5278a6','#eaf3ff','#b8cee9','#88bdff']},
  teal:{label:'Deep teal',colors:['#102a2b','#173c3d','#225152','#102324','#528484','#e9fffc','#b7dcd8','#83eadb']},
  mint:{label:'Mint night',colors:['#172b25','#263d33','#355044','#14241e','#648c79','#f0fcf4','#c6decb','#a2edbc']},
  forest:{label:'Pine forest',colors:['#1b2719','#2a3b25','#3b4c32','#172216','#6b825c','#f0f9e9','#c8d9bc','#b8df9b']},
  olive:{label:'Military olive',colors:['#25281b','#363b27','#444b30','#1c2016','#777d51','#f6f6e5','#d6d7bc','#d5df91']},
  gold:{label:'Black and gold',colors:['#201b12','#332b1c','#443721','#17140e','#987a3d','#fff5d8','#e6d4a7','#f6d16f']},
  copper:{label:'Copper forge',colors:['#291d17','#413026','#523b2c','#201711','#987255','#fff0e3','#e4c7b3','#efb388']},
  espresso:{label:'Espresso',colors:['#261d19','#3b2e27','#4a3b32','#1c1512','#846b5b','#fff4ed','#ddc8ba','#f0c6a8']},
  sand:{label:'Desert night',colors:['#2a241c','#3d3428','#4b4030','#201c15','#8c7c63','#fff5e7','#ded0b8','#e9c68c']},
  rose:{label:'Rose quartz',colors:['#2a2029','#40303d','#54404f','#231921','#936e86','#fff0f8','#e8cada','#f4b7db']},
  burgundy:{label:'Burgundy',colors:['#291923','#442637','#583347','#24151e','#8d5a73','#fff0f5','#e9becf','#f5aabb']},
  plum:{label:'Dark plum',colors:['#251a2b','#3b2844','#4d3558','#201523','#8b6799','#fff1ff','#e3c7ed','#dda9f3']},
  lavender:{label:'Lavender dusk',colors:['#25243a','#3a3650','#494461','#201e31','#8178a4','#f6f2ff','#d5cdea','#c7b6ff']},
  indigo:{label:'Indigo',colors:['#1b203b','#292f52','#363e67','#15192e','#6876ad','#f1f2ff','#c8cdee','#a9b9ff']},
  royal:{label:'Royal blue',colors:['#15233d','#213655','#2c466c','#101c31','#5c83bc','#f0f6ff','#c0d4f2','#94c5ff']},
  cyan:{label:'Cyber cyan',colors:['#13252c','#1b3945','#254a57','#101d23','#508999','#e6fcff','#b2dce3','#63e7f5']},
  neon:{label:'Neon lime',colors:['#1a2314','#2b3b1d','#3c4b26','#141b10','#68874b','#f4ffe6','#cdddaf','#b9f36a']},
  sunset:{label:'Sunset ember',colors:['#2c201d','#442e29','#583b32','#231916','#986c55','#fff0e4','#ecc9b7','#ffb17d']},
  ice:{label:'Glacier',colors:['#1c303a','#294350','#345360','#172630','#72939e','#f1fbff','#c3dce2','#a6e1ed']},
  festive:{label:'Christmas lights',colors:['#1a261f','#2a3830','#3e4a36','#141d18','#748966','#fff5dd','#d6d9ba','#f4c36f']},
  mono:{label:'High contrast',colors:['#101010','#212121','#303030','#080808','#8e8e8e','#ffffff','#e2e2e2','#ffffff']}
 };
 const defaultPalette=fromEntries(paletteFields.map(([key],i)=>[key,themePresets.torn.colors[i]]));
 const validHex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
 function cleanPalette(raw){return fromEntries(paletteFields.map(([key])=>[key,validHex(raw&&raw[key])?raw[key]:defaultPalette[key]]));}
 function validTheme(id,floating){return id==='custom'||floating&&id==='match'||Object.prototype.hasOwnProperty.call(themePresets,id);}
 const storedTheme=settings.panelAppearance&&typeof settings.panelAppearance==='object'?settings.panelAppearance:{};
 const appearance={inline:validTheme(storedTheme.inline,false)?storedTheme.inline:'torn',floating:validTheme(storedTheme.floating,true)?storedTheme.floating:storedTheme.floating==='classic'?'torn':'match',inlineCustom:cleanPalette(storedTheme.inlineCustom),floatingCustom:cleanPalette(storedTheme.floatingCustom)};
 settings.panelAppearance=appearance;
 if(storedTheme!==appearance&&JSON.stringify(storedTheme)!==JSON.stringify(appearance))persist();
 function resolvePalette(target){
  const selected=appearance[target];if(selected==='match')return resolvePalette('inline');
  if(selected==='custom')return appearance[target+'Custom'];
  return fromEntries(paletteFields.map(([key],i)=>[key,themePresets[selected].colors[i]]));
 }
 function blendHex(a,b){return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*.80+parseInt(b.slice(i,i+2),16)*.20).toString(16).padStart(2,'0')).join('');}
 function applyThemeTo(el,palette){
  for(const [key] of paletteFields){if(palette)el.style.setProperty('--ct-theme-'+key,palette[key]);else el.style.removeProperty('--ct-theme-'+key);}
  if(palette)el.style.setProperty('--ct-theme-active',blendHex(palette.button,palette.accent));else el.style.removeProperty('--ct-theme-active');
 }
 function applyAppearance(){const inline=resolvePalette('inline'),floating=resolvePalette('floating');for(const el of [panel,helperSlot])applyThemeTo(el,inline);for(const el of [joystick,compass])applyThemeTo(el,floating);}
 const themeBox=document.createElement('section');themeBox.className='ct-theme-box';
 themeBox.innerHTML='<h4>Panel appearance</h4><div class="ct-theme-controls"></div><button type="button" class="ct-theme-reset">Reset panel themes</button>';
 const themeControls=themeBox.querySelector('.ct-theme-controls');
 const editors=[];
 for(const [target,label] of [['inline','Inline panels'],['floating','Floating D-pad and compass']]){
  const row=document.createElement('div');row.className='ct-theme-editor';
  const name=document.createElement('label');name.textContent=label;
  const select=document.createElement('select');select.setAttribute('aria-label',label+' theme');select.dataset.themeTarget=target;
  const options=target==='floating'?[['match','Match inline theme']]:[];
  for(const [id,entry] of Object.entries(themePresets))options.push([id,entry.label]);
  options.push(['custom','Custom colours']);
  for(const [id,title] of options){const option=document.createElement('option');option.value=id;option.textContent=title;select.appendChild(option);}
  name.appendChild(select);row.appendChild(name);
  const fields=document.createElement('div');fields.className='ct-theme-colours';
  for(const [key,title] of paletteFields){
   if(target==='floating'&&['field','muted'].includes(key))continue;
   const label=document.createElement('label');label.textContent=title;
   const picker=document.createElement('input');picker.type='color';picker.dataset.themeColour=target+'-'+key;picker.setAttribute('aria-label',target+' '+title);
   picker.addEventListener('input',()=>{if(!validHex(picker.value))return;appearance[target+'Custom'][key]=picker.value;persist();applyAppearance();});
   label.appendChild(picker);fields.appendChild(label);
  }
  row.appendChild(fields);themeControls.appendChild(row);
  const refresh=()=>{select.value=appearance[target];fields.hidden=appearance[target]!=='custom';for(const picker of fields.querySelectorAll('[data-theme-colour]'))picker.value=appearance[target+'Custom'][picker.dataset.themeColour.slice(target.length+1)];};
  editors.push(refresh);
  select.addEventListener('change',()=>{if(!validTheme(select.value,target==='floating'))return;appearance[target]=select.value;refresh();persist();applyAppearance();});
  refresh();
 }
 themeBox.querySelector('.ct-theme-reset').addEventListener('click',()=>{appearance.inline='torn';appearance.floating='match';appearance.inlineCustom=cleanPalette(null);appearance.floatingCustom=cleanPalette(null);for(const refresh of editors)refresh();persist();applyAppearance();});
 const colourSettings=town.querySelector('.bftd-colour-settings');colourSettings.parentElement.insertBefore(themeBox,colourSettings);
 applyAppearance();

 let heldKeys=[],heldButton=null,heldInput=null,heldId=null,dpadDrag=null;
 const dirKeys={north:['ArrowUp'],'north-east':['ArrowUp','ArrowRight'],east:['ArrowRight'],'south-east':['ArrowDown','ArrowRight'],south:['ArrowDown'],'south-west':['ArrowDown','ArrowLeft'],west:['ArrowLeft'],'north-west':['ArrowUp','ArrowLeft']};
 const keyNumbers={ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39};
 function sendKey(code,down){const n=keyNumbers[code];if(!n)return;document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:code,code,keyCode:n,which:n,bubbles:true,repeat:false}));}
 function releaseDirection(){
  const keys=heldKeys,btn=heldButton;heldKeys=[];heldButton=null;heldInput=null;heldId=null;
  if(btn)btn.setAttribute('aria-pressed','false');
  for(const code of keys)try{sendKey(code,false);}catch(_){}
 }
 function dpadViewport(){
  const w=Number(window.innerWidth)||Number(document.documentElement.clientWidth)||0;
  const h=Number(window.innerHeight)||Number(document.documentElement.clientHeight)||(typeof innerHeight==='number'?innerHeight:0);
  const rect=joystick.getBoundingClientRect(),scale=townPrefs.dpadSize/100;
  const nominal={rounded:[176,176],round:[184,184],octagon:[184,184],bevel:[200,170],shield:[184,196],arcade:[186,186],wide:[238,158],tall:[158,238],compact:[148,148],large:[218,218]}[townPrefs.dpadStyle]||[176,176];
  return {w:Math.max(0,w-(rect.width||Math.min(nominal[0],Math.max(0,w-8))*scale)-8),h:Math.max(0,h-(rect.height||Math.min(nominal[1],Math.max(0,h-8))*scale)-8)};
 }
 function clampDpad(v){return Math.max(0,Math.min(1,Number(v)||0));}
 function positionDpad(pos){
  if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
  const space=dpadViewport();joystick.style.left=(4+clampDpad(pos.x)*space.w)+'px';joystick.style.top=(4+clampDpad(pos.y)*space.h)+'px';
  joystick.style.right='auto';joystick.style.bottom='auto';joystick.style.transformOrigin='top left';
 }
 function refreshDpadPosition(){
  joystick.setAttribute('data-dpad-style',dpadStyles.includes(townPrefs.dpadStyle)?townPrefs.dpadStyle:'rounded');
  joystick.style.transformOrigin=townPrefs.dpadPosition||dpadDrag&&dpadDrag.pos?'top left':'bottom right';
  joystick.style.transform='scale('+(townPrefs.dpadSize/100)+')';
  joystick.setAttribute('data-dpad-size',String(townPrefs.dpadSize));
  joystick.style.opacity=String(townPrefs.dpadOpacity/100);
  joystick.setAttribute('data-dpad-opacity',String(townPrefs.dpadOpacity));
  joystick.setAttribute('data-position-locked',String(!!townPrefs.dpadLocked));
  joystick.querySelector('.ct-dpad-drag-ring').setAttribute('title',townPrefs.dpadLocked?'D-pad position locked':'Drag to reposition D-pad');
  if(townPrefs.dpadLocked&&dpadDrag)finishDpadDrag();
  if(!dpadDrag)positionDpad(townPrefs.dpadPosition);
 }
 function startDpadDrag(input,id,x,y,target){
  if(townPrefs.dpadLocked||!townPrefs.joystick||!onRoute()||document.hidden||!active()||heldInput!==null||dpadDrag||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const rect=joystick.getBoundingClientRect();
  dpadDrag={input,id,x,y,left:rect.left,top:rect.top,pos:null};
  joystick.setAttribute('data-dragging','true');
  if(input==='pointer')try{target.setPointerCapture(id);}catch(_){}
  return true;
 }
 function moveDpadDrag(input,id,x,y){
  if(!dpadDrag||dpadDrag.input!==input||dpadDrag.id!==id||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(townPrefs.dpadLocked||!townPrefs.joystick||!onRoute()||document.hidden||!active()){finishDpadDrag();return false;}
  const space=dpadViewport(),left=dpadDrag.left+x-dpadDrag.x,top=dpadDrag.top+y-dpadDrag.y;
  dpadDrag.pos={x:space.w?clampDpad((left-4)/space.w):0,y:space.h?clampDpad((top-4)/space.h):0};
  positionDpad(dpadDrag.pos);return true;
 }
 function finishDpadDrag(){
  if(!dpadDrag)return;const pos=dpadDrag.pos;dpadDrag=null;joystick.setAttribute('data-dragging','false');
  if(pos){townPrefs.dpadPosition=pos;saveTools();}
 }
 function hideJoystick(){releaseDirection();finishDpadDrag();townPrefs.joystick=false;saveTools();for(const el of town.querySelectorAll('[data-pref=joystick]'))el.checked=false;updateTownAppearance();}
 function pressDirection(btn,input,id){
  if(!townPrefs.joystick||!onRoute()||document.hidden||!active()||heldInput!==null||dpadDrag)return;
  const dir=btn.dataset.dir;if(dir==='close'){hideJoystick();return;}
  const keys=dirKeys[dir];if(!keys)return;
  heldButton=btn;heldInput=input;heldId=id;btn.setAttribute('aria-pressed','true');
  // No movement timer, repeating synthetic keydown, or direct game request.
  // Diagonals hold the two native keys together until this physical input ends.
  for(const code of keys){heldKeys.push(code);try{sendKey(code,true);}catch(_){releaseDirection();break;}}
 }
 joystick.addEventListener('pointerdown',e=>{
  if(!e.isTrusted||e.isPrimary===false||e.button!==undefined&&e.button!==0)return;
  const btn=e.target.closest('button[data-dir]');
  if(!btn){if(e.target===joystick||e.target===joystick.querySelector('.ct-dpad-drag-ring')){if(startDpadDrag('pointer',e.pointerId,e.clientX,e.clientY,e.target))e.preventDefault();}return;}
  e.preventDefault();pressDirection(btn,'pointer',e.pointerId);
  if(heldInput==='pointer'&&heldId===e.pointerId)try{btn.setPointerCapture(e.pointerId);}catch(_){}
 });
 function endPointer(e){if(heldInput==='pointer'&&e.pointerId===heldId)releaseDirection();if(dpadDrag&&dpadDrag.input==='pointer'&&dpadDrag.id===e.pointerId)finishDpadDrag();}
 window.addEventListener('pointermove',e=>{if(e.isTrusted&&moveDpadDrag('pointer',e.pointerId,e.clientX,e.clientY))e.preventDefault();},{capture:true,passive:false});
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,endPointer,true);
 joystick.addEventListener('lostpointercapture',endPointer);
 if(typeof window.PointerEvent==='undefined'){
  joystick.addEventListener('touchstart',e=>{
   if(!e.isTrusted)return;const btn=e.target.closest('button[data-dir]'),touch=e.changedTouches&&e.changedTouches[0];if(!touch)return;
   if(!btn){if(e.target===joystick||e.target===joystick.querySelector('.ct-dpad-drag-ring')){if(startDpadDrag('touch',touch.identifier,touch.clientX,touch.clientY,e.target))e.preventDefault();}return;}
   e.preventDefault();pressDirection(btn,'touch',touch.identifier);
  },{passive:false});
  window.addEventListener('touchmove',e=>{if(!e.isTrusted||!dpadDrag||dpadDrag.input!=='touch')return;for(const touch of e.changedTouches||[])if(moveDpadDrag('touch',touch.identifier,touch.clientX,touch.clientY)){e.preventDefault();break;}},{capture:true,passive:false});
  const endTouch=e=>{for(const touch of e.changedTouches||[]){if(heldInput==='touch'&&touch.identifier===heldId)releaseDirection();if(dpadDrag&&dpadDrag.input==='touch'&&touch.identifier===dpadDrag.id)finishDpadDrag();}};
  for(const event of ['touchend','touchcancel'])window.addEventListener(event,endTouch,true);
 }
 for(const event of ['blur','pagehide','popstate','hashchange'])window.addEventListener(event,()=>{releaseDirection();finishDpadDrag();});
 window.addEventListener('resize',()=>{finishDpadDrag();refreshDpadPosition();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseDirection();finishDpadDrag();}});
 // Match viewport-sized decorative compass overlays without changing game visibility,
 // map loading, loaded tiles, movement targets or item detection.
 function mapShadeImage(bg){return /radial-gradient\(|(?:compass|vignette|map[-_]?overlay|map[-_]?mask|map[-_]?shade|map[-_]?navigation)[^/]*\.(?:png|svg|webp|gif)/i.test(String(bg||''));}
 function splitMapBackground(value){
  const result=[];let start=0,depth=0,quote='';
  for(let i=0;i<value.length;i++){const c=value[i];if(quote){if(c===quote&&value[i-1]!=='\\')quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='(')depth++;else if(c===')')depth--;else if(c===','&&depth===0){result.push(value.slice(start,i).trim());start=i+1;}}
  result.push(value.slice(start).trim());return result;
 }
 function mapShadeStyle(style){
  const shadow=String(style.boxShadow||'');
  return mapShadeImage(style.backgroundImage)||mapShadeImage(style.maskImage)||mapShadeImage(style.webkitMaskImage)
   ||(shadow.includes('inset')&&/\b(?:[3-9]\d|[1-9]\d{2,})px\b/.test(shadow));
 }
 function isMapDecorationName(name){
  return /compass|vignette|(?:map|viewport)[-_ ]?(?:overlay|mask|shade|shading|navigation|direction|frame|border)|(?:direction|navigation)[-_ ]?(?:overlay|rose|ring|compass)|radar[-_ ]?(?:overlay|mask)|(?:circle|radial)[-_ ]?(?:mask|overlay|shade)|(?:^|[ _-])(?:mapOverlay|mapMask|mapShadow|mapGradient|mapCompass|compassRose|compassMask)/i.test(name);
 }
 function mapNodeName(el){return [el.id,el.getAttribute('class'),el.getAttribute('src'),el.getAttribute('aria-label')].filter(Boolean).join(' ');}
 function mapDirection(el){return /^(?:N|E|S|W)$/i.test((el.textContent||'').trim())||/^(?:north|east|south|west)$/i.test(el.getAttribute('aria-label')||'');}
 function mapShadeRoots(root){return [...new Set(root.querySelectorAll('.map-overview,.ct-user-wrap .user-map,.user-map-container,[class*="mapOverview" i],[class*="mapViewport" i]'))];}
 function updateMapShading(root){
  root.classList.toggle('bftd-map-clear',!!townPrefs.clearMapShading);
  if(!townPrefs.clearMapShading){
   for(const el of root.querySelectorAll('[data-bftd-map-shade],[data-bftd-map-shade-before],[data-bftd-map-shade-after],[data-bftd-map-direction]')){
    for(const attr of ['data-bftd-map-shade','data-bftd-map-shade-before','data-bftd-map-shade-after','data-bftd-map-direction'])el.removeAttribute(attr);
    el.style.removeProperty('--bftd-map-clean-background');
   }
   return;
  }
  const protectedSelector='#world,.items-layer,.ct-item,.ct-user,.ct-user-wrap,.user-map,[class*="tileLayer" i],[class*="terrain" i],[class*="objectLayer" i],[class*="playerMarker" i]';
  for(const map of mapShadeRoots(root)){
   const mr=map.getBoundingClientRect();if(mr.width<140||mr.height<140)continue;
   const candidates=[map,...map.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *, [class*="compass" i], [id*="compass" i], [class*="vignette" i], [class*="overlay" i], [class*="mask" i], [class*="direction" i], [class*="gradient" i], img, svg, svg text, span')];
   for(const el of new Set(candidates)){
    if(el.closest('#'+ID+'-compass,#'+ID+'-hints-panel,#'+ID+'-panel,.items-layer,.ct-item,.ct-user')||el.matches('input,textarea,select'))continue;
    const r=el.getBoundingClientRect(),name=mapNodeName(el),named=isMapDecorationName(name),style=getComputedStyle(el);
    const world=el.closest('#world'),host=el===map||el.matches('.map-overview,.user-map-container,[class*="mapOverview" i],[class*="mapViewport" i],#world')||!!el.querySelector(protectedSelector)||!!el.querySelector('#'+ID+'-compass');
    const big=r.width>=mr.width*.60&&r.height>=mr.height*.60;
    const inside=r.left>=mr.left-12&&r.right<=mr.right+12&&r.top>=mr.top-12&&r.bottom<=mr.bottom+12;
    const overlayPos=/absolute|fixed/.test(style.position),sameCenter=Math.abs((r.left+r.right-mr.left-mr.right)/2)<mr.width*.18&&Math.abs((r.top+r.bottom-mr.top-mr.bottom)/2)<mr.height*.18;
    const edge=Math.min(Math.abs(r.left-mr.left),Math.abs(r.right-mr.right),Math.abs(r.top-mr.top),Math.abs(r.bottom-mr.bottom))<Math.max(35,Math.min(mr.width,mr.height)*.15);
    // Cardinal letters in map HUDs, including SVG text and directional buttons;
    // opacity preserves the movement hit areas.
    if(el!==map&&!host&&mapDirection(el)&&r.width<=70&&r.height<=70&&inside&&edge&&(!world||named||el.matches('svg text'))){el.setAttribute('data-bftd-map-direction','');continue;}
    if(!big)continue;
    if(world&&!named&&el!==map)continue;
    // Full-size pseudo-elements on the HUD or viewport may paint the ring even
    // when their image URL/class is hashed. Never alter pseudo-elements of tiles.
    for(const side of ['before','after']){
     const attr='data-bftd-map-shade-'+side;if(el.hasAttribute(attr))continue;
     const pseudo=getComputedStyle(el,'::'+side);
     if(pseudo.content==='none'||pseudo.content==='normal')continue;
     const pseudoFill=pseudo.backgroundImage!=='none'||pseudo.boxShadow!=='none'||mapShadeImage(pseudo.content);
     const pw=parseFloat(pseudo.width),ph=parseFloat(pseudo.height);
     const fills=(pw>=mr.width*.6&&ph>=mr.height*.6)||((pseudo.top==='0px'||pseudo.inset==='0px')&&(pseudo.left==='0px'||pseudo.inset==='0px')&&(pseudo.right==='0px'||pseudo.inset==='0px')&&(pseudo.bottom==='0px'||pseudo.inset==='0px'));
     if(mapShadeStyle(pseudo)||mapShadeImage(pseudo.content)||named||((el===map||host)&&/absolute|fixed/.test(pseudo.position)&&fills&&pseudoFill))el.setAttribute(attr,'');
    }
    if(host&&el.getAttribute('data-bftd-map-shade')==='overlay')el.removeAttribute('data-bftd-map-shade');
    if(el.hasAttribute('data-bftd-map-shade'))continue;
    if(host){
     if((el===map&&mapShadeImage(style.backgroundImage))||(String(style.boxShadow).includes('inset')&&mapShadeStyle(style))){
      const layers=splitMapBackground(style.backgroundImage||'none').filter(bg=>!mapShadeImage(bg));
      el.style.setProperty('--bftd-map-clean-background',layers.join(', ')||'none');el.setAttribute('data-bftd-map-shade','host');
     }
     continue;
    }
    // Avoid changing rendered game world, tiles, NPCs, loot or actual map canvas.
    if(el.matches(protectedSelector)||el.querySelector(protectedSelector)||el.closest('[class*="tile" i],[class*="terrain" i]'))continue;
    if(el.querySelector('input,select,textarea'))continue;
    const hasDirections=[...el.querySelectorAll('span,div,svg text,b,strong,button')].some(x=>mapDirection(x));
    const art=el.matches('img,svg')||style.backgroundImage!=='none'||style.boxShadow!=='none'||!!el.querySelector('svg,img');
    const paint=mapShadeStyle(style)||/circle\(|ellipse\(/i.test(style.clipPath||'')||(/50%/.test(style.borderRadius||'')&&style.boxShadow!=='none');
    const text=(el.textContent||'').replace(/\s+/g,'').trim(),directionText=/^[NESW]{1,4}$/i.test(text);
    // A centered viewport-sized passive decoration, isolated from the loaded
    // world, may be an unnamed SVG/image or hashed React overlay.
    const passive=style.pointerEvents==='none'||Number(style.opacity)<1&&Number(style.opacity)>0;
    const nativeWorld=map.querySelector('#world');const aboveWorld=!!nativeWorld&&!world&&!el.contains(nativeWorld)&&((nativeWorld.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)!==0||Number(style.zIndex)>0);
    const fullOverlayArt=aboveWorld&&sameCenter&&overlayPos&&art&&(!text||directionText)&&!el.matches('canvas');
    const isOverlay=(named||paint||hasDirections||directionText)||fullOverlayArt||(overlayPos&&sameCenter&&art&&passive&&(!text||directionText));
    if(isOverlay){
     if(el.querySelector('#'+ID+'-compass'))el.setAttribute('data-bftd-map-shade','surface');
     else el.setAttribute('data-bftd-map-shade','overlay');
    }
   }
  }
 }
 // A local debugging export, no account information, map coordinates or network calls.
 function mapAppearanceDiagnostics(){
  const root=gameRoot();const out=[];
  if(root)for(const map of mapShadeRoots(root)){const rr=map.getBoundingClientRect();const entries=[];
   for(const el of [map,...map.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *, [class*="compass" i],[class*="overlay" i],svg,svg text')]){
    if(el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-compass,.ct-item,.ct-user,.items-layer')||entries.length>=70)continue;
    const r=el.getBoundingClientRect();if(r.width<rr.width*.45&&r.height<rr.height*.45&&!mapDirection(el))continue;
    const sty=getComputedStyle(el),ps={};for(const p of ['before','after']){const x=getComputedStyle(el,'::'+p);ps[p]={content:x.content==='none'||x.content==='normal'?x.content:'present',background:x.backgroundImage,shadow:x.boxShadow,position:x.position,width:x.width,height:x.height};}
    entries.push({tag:el.tagName,classes:el.getAttribute('class'),size:[Math.round(r.width),Math.round(r.height)],position:sty.position,background:sty.backgroundImage,shadow:sty.boxShadow,pointerEvents:sty.pointerEvents,opacity:sty.opacity,marked:el.getAttribute('data-bftd-map-shade'),pseudo:ps});
   }out.push({viewport:[Math.round(rr.width),Math.round(rr.height)],entries});
  }return JSON.stringify({version:'1.4.5',maps:out},null,2);
 }
 town.querySelector('#'+ID+'-map-diagnostics').addEventListener('click',async e=>{const btn=e.currentTarget;
  try{await navigator.clipboard.writeText(mapAppearanceDiagnostics());btn.textContent='Copied map diagnostics';}
  catch(_){const box=document.createElement('textarea');box.readOnly=true;box.value=mapAppearanceDiagnostics();btn.after(box);box.focus();box.select();}
 });
 function updateTownAppearance(){const root=gameRoot();if(root){updateMapShading(root);root.classList.toggle('bftd-map-wide',townPrefs.wideMap);root.classList.toggle('bftd-map-fogless',townPrefs.hideFog);root.classList.toggle('bftd-clean-wreath',townPrefs.cleanWreath);root.classList.toggle('bftd-clean-snowball',townPrefs.cleanSnowball);}
  if(!townPrefs.joystick||!onRoute()||document.hidden){releaseDirection();finishDpadDrag();joystick.style.display='none';refreshDpadPosition();}else{joystick.style.display='grid';refreshDpadPosition();}
 }
 function markNPCs(){const root=gameRoot();if(!root)return;root.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');for(const npc of root.querySelectorAll('.ct-user.npc')){
  const svg=npc.querySelector('svg');const colors=[svg?.getAttribute('fill'),svg?.querySelector('[fill]')?.getAttribute('fill')].filter(Boolean).map(x=>x.toLowerCase());
  const santa=colors.some(x=>x==='#fa5b27');const identity=(npc.getAttribute('data-name')||npc.getAttribute('title')||npc.getAttribute('aria-label')||npc.textContent||'').toLowerCase();const grinch=!santa&&(/grinch/.test(identity)||npc.className.toString().toLowerCase().includes('grinch'));const enabled=santa?townPrefs.showSanta:grinch?townPrefs.showGrinch:townPrefs.showNPCs;
  if(enabled){npc.dataset.bftdNpcType=santa?'santa':grinch?'grinch':'npc';npc.style.setProperty('--bftd-npc-color',santa?townPrefs.santaColor:grinch?townPrefs.grinchColor:townPrefs.npcColor);}else{delete npc.dataset.bftdNpcType;npc.style.removeProperty('--bftd-npc-color');}
 }}
 function syncOrnaments(){const node=town.querySelector('#'+ID+'-bonuses');if(!townPrefs.showStatus){node.textContent='';return;}const text=[...document.querySelectorAll('.rateBonus')].map(x=>x.textContent.trim()).filter(Boolean)[0];node.textContent=text||'Bonus indicators will appear when Torn exposes them.';}
 // Inline chest assistance shares the same location as minigame answers.
 runtime.phase='chest helper';
 const chestInline=document.createElement('section');chestInline.id=ID+'-chest-inline';chestInline.hidden=true;
 chestInline.setAttribute('aria-label','Combination chest hints');
 chestInline.innerHTML='<div class="ct-chest-line"><strong>Combination chest:</strong><span class="ct-next-code"></span><small class="ct-chest-count"></small></div><div class="ct-chest-checks" role="log" aria-live="polite"></div><div class="ct-chest-note" role="status"></div>';
 helperSlot.appendChild(chestInline);
 const decColors={red:'#8c4140',orange:'#b47a25',green:'#308754'};
 const validChestCode=digits=>Array.isArray(digits)&&digits.length===3&&digits.every(d=>Number.isInteger(d)&&d>=1&&d<=9)&&new Set(digits).size===3;
 const allChestCodes=()=>{const out=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)if(a!==b&&a!==c&&b!==c)out.push([a,b,c]);return out;};
 function codeFeedback(answer,guess){return guess.map((digit,i)=>answer[i]===digit?'green':answer.includes(digit)?'orange':'red');}
 let chestCodes=allChestCodes(),guessHistory=[],autoChestNode=null,autoChestSeen=false;
 // Minimax: prefer a new code which minimizes the worst remaining candidate group.
 function chooseChestGuess(){
  if(!chestCodes.length)return null;
  const confirmed=guessHistory.filter(g=>g.feedback.every(Boolean));
  if(!confirmed.length&&!guessHistory.some(g=>g.guess.join('')==='159'&&!g.pending))return [1,5,9];
  if(chestCodes.length===1)return [...chestCodes[0]];
  const used=new Set(guessHistory.filter(g=>g.guess.every(Number.isInteger)).map(g=>g.guess.join('')));
  const possible=new Set(chestCodes.map(c=>c.join('')));
  let best=null,bestScore=Infinity;
  for(const guess of allChestCodes()){
   const key=guess.join('');if(used.has(key))continue;
   const buckets=new Map();let worst=0;
   for(const answer of chestCodes){const signature=codeFeedback(answer,guess).join(',');const n=(buckets.get(signature)||0)+1;buckets.set(signature,n);worst=Math.max(worst,n);}
   const sumSquares=[...buckets.values()].reduce((n,v)=>n+v*v,0);
   const score=worst*1000000+sumSquares*2+(possible.has(key)?0:1);
   if(score<bestScore){bestScore=score;best=guess;}
  }
  return best||chestCodes[0];
 }
 function setChestNote(text){chestInline.querySelector('.ct-chest-note').textContent=text||'';}
 let chestHintCacheKey=null,chestHintCache=null;
 function updateChest(){
  const hintKey=guessHistory.map(g=>g.guess.join('')+':'+g.feedback.join(',')+':'+g.pending).join('|')+'/'+chestCodes.length;
  if(chestHintCacheKey!==hintKey){chestHintCacheKey=hintKey;chestHintCache=chooseChestGuess();}
  const proposed=chestHintCache,suggestion=validChestCode(proposed)?proposed:null,n=chestCodes.length;const opened=guessHistory.some(g=>g.unlocked||g.feedback.every(f=>f==='green'));
  chestInline.querySelector('.ct-next-code').textContent=opened?'Chest unlocked':suggestion?(n===1?'Code: ':'Next best numbers: ')+suggestion.join(' · '):'No consistent code';
  chestInline.querySelector('.ct-chest-count').textContent=n+' possible';
  const log=chestInline.querySelector('.ct-chest-checks');clearChildren(log);
  for(const [i,rec] of guessHistory.entries()){
   const row=document.createElement('div');row.className='ct-check-row';
   const label=document.createElement('span');label.textContent='Check '+(i+1)+':';row.append(label);
   for(let j=0;j<3;j++){
    const b=document.createElement('div'),visual=rec.visuals?.[j];
    b.className=(visual?.className||'number___UcBnj')+' ct-native-number-copy'+(visual?'':' ct-number-unavailable');
    b.textContent=rec.guess[j]??'–';
    if(visual)for(const [key,value] of Object.entries(visual.styles||{}))b.style.setProperty(key,value,'important');
    b.title=rec.feedback[j]||'Native result not yet confirmed';b.setAttribute('aria-label',String(rec.guess[j]??'Unknown')+', '+(rec.feedback[j]||'unconfirmed'));
    row.append(b);
   }
   const status=document.createElement('small');status.textContent=rec.unlocked?'Unlocked':rec.pending?'Waiting for result…':rec.feedback.every(Boolean)?'':'Result unconfirmed';row.append(status);log.append(row);
  }
 }
 function resetChest(){chestCodes=allChestCodes();guessHistory=[];nativePending=null;setChestNote('');updateChest();}
 // The native CT root includes the map directory below the actual game.
 // Anchor immediately after the two-column game wrapper, inside its parent,
 // before the map directory. Never append after the entire CT root.
 function syncHelperSlot(){
  const wrap=gameRoot()?.querySelector('#ct-wrap,.ct-wrap'),host=wrap?.parentElement;
  if(!host){helperSlot.hidden=true;if(helperSlot.parentElement)helperSlot.remove();return;}
  if(helperSlot.parentElement!==host||wrap.nextElementSibling!==helperSlot)host.insertBefore(helperSlot,wrap.nextElementSibling);
  helperSlot.hidden=!(active()&&(!chestInline.hidden||!liveHints.hidden));
 }
 function showInlineChest(show){chestInline.hidden=!show;if(show)liveHints.hidden=true;syncHelperSlot();}
 // Read existing visible game UI only. This never requests chest data, clicks the
 // chest, submits combinations or changes Torn's controls.
 function chestPopupCandidates(){
  const root=gameRoot();if(!root)return [];
  const selectors='[role="dialog"],[aria-modal="true"],[class*="combinationChest"],[class*="comboChest"],[class*="combination-chest"],[class*="chestModal"],[class*="chestPopup"],[class*="chest-modal"],[class*="lockModal"],[class*="modal"],[class*="popup"]';
  // Torn may mount dialogs in a portal directly under body, outside the map root.
  // Include those visible dialogs, but never items in the map's item layer.
  const nodes=[...new Set([...root.querySelectorAll(selectors),...document.querySelectorAll('body > [role="dialog"],body > [aria-modal="true"],body > [class*="modal"],body > [class*="popup"],body > [class*="portal"] [role="dialog"],body > [class*="portal"] [class*="chest"]')])];
  const found=[];
  for(const el of nodes){
   if(!el.isConnected||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-decoder,.items-layer,.ct-item'))continue;
   const rect=el.getBoundingClientRect();
   if(rect.width<130||rect.height<90||rect.width>1050||rect.height>innerHeight*1.2||rect.bottom<=0||rect.top>=innerHeight)continue;
   const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)continue;
   const attr=(typeof el.className==='string'?el.className:'')+' '+(el.getAttribute('aria-label')||'')+' '+(el.getAttribute('data-testid')||'');
   const text=(el.innerText||'').slice(0,600);
   const comboWords=/combination\s*chest|combination\s*lock|combo\s*chest|enter\s*(?:the\s*)?(?:3.digit\s*)?(?:combination|code)/i.test(text);
   const classCombo=/combination.?chest|combo.?chest|chest.?lock/i.test(attr);
   const images=[...el.querySelectorAll('img[src]')].slice(0,12).some(img=>/combinationchest|combination.chest|chest.*lock/i.test(img.getAttribute('src')||''));
   const interaction=/unlock|guess|try combination|enter code|open chest/i.test(text)||el.querySelectorAll('input[inputmode="numeric"],input[maxlength="1"],input[maxlength="3"]').length>=3;
   // Require a visible combination-chest-specific signal plus popup context.
   if(!(classCombo||(comboWords&&(interaction||/dialog|modal|popup/i.test(attr)))||(images&&interaction)))continue;
   found.push({el,rect,score:(classCombo?5:0)+(comboWords?4:0)+(interaction?2:0)+(images?1:0)-rect.width/10000});
  }
  return found.sort((a,b)=>b.score-a.score||a.rect.width-b.rect.width);
 }
 function isUnlockControl(e){
  return !!e&&isDrawn(e)&&/^unlock(?: the chest| chest)?!?$/i.test((e.innerText||e.value||e.getAttribute('aria-label')||'').trim());
 }
 function unlockControl(node){
  if(!node)return null;
  const controls=[...node.querySelectorAll('button,[role="button"],input[type="submit"],a,[class*="unlock" i],[class*="button" i]')];
  return controls.find(isUnlockControl)||null;
 }
 function findVisibleComboChest(){
  const root=gameRoot();if(!root)return null;
  const btn=unlockControl(root)||chestPopupCandidates().map(x=>unlockControl(x.el)).find(Boolean);
  if(btn){let el=btn.parentElement;for(let i=0;el&&i<12;i++,el=el.parentElement){
   if(nativeDigitNodes(el).length===3&&(/combination|attempts? remaining|unlock/i.test(el.innerText||'')||/chest|lock/i.test(el.className||'')))return el;
   if(el===root)break;
  }}
  const left=gameLeftPanel();if(left&&/combination\s+chest/i.test(left.innerText||'')&&unlockControl(left))return left;
  return chestPopupCandidates().find(x=>unlockControl(x.el))?.el||null;
 }
 // Native code and colour feedback are read only. The helper never sets the
 // game's digit wheels or clicks its Unlock button.
 let nativePending=null,chestMissingAt=0;
 const NATIVE_DIGIT_SELECTOR='div.number___UcBnj,div[class^="number___"],div[class*=" number___"]';
 function nodeDigit(el){
  const value=el.matches('input,select')?el.value:el.getAttribute('aria-valuenow')??(el.innerText||el.textContent||'');
  return /^[0-9]$/.test(String(value).trim())?Number(value):null;
 }
 function nativeDigitNodes(node){
  if(!node)return [];
  const native=[...node.querySelectorAll(NATIVE_DIGIT_SELECTOR)].filter(el=>!el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,.ct-native-number-copy,.items-layer')&&isDrawn(el)&&nodeDigit(el)!==null);
  if(native.length===3)return native;
  if(native.length>3){
   const sameRow=native.filter(el=>el.parentElement===native[0].parentElement);
   if(sameRow.length===3)return sameRow;
  }
  const query='input,select,[role="spinbutton"],[aria-valuenow],button,span,div,b,strong';
  const btn=unlockControl(node),br=btn?.getBoundingClientRect();
  const eligible=[...node.querySelectorAll(query)].filter(el=>{
   if(el.closest('#'+ID+'-decoder,#'+ID+'-hints-panel,#'+ID+'-panel,.items-layer')||!isDrawn(el)||nodeDigit(el)===null)return false;
   const r=el.getBoundingClientRect();return r.width>=9&&r.width<=130&&r.height>=9&&r.height<=130&&(!br||r.bottom<=br.top+12);
  });
  // Prefer actual visible value controls, not a wrapper and its duplicate child.
  const items=eligible.filter(e=>!eligible.some(o=>o!==e&&e.contains(o)&&nodeDigit(o)===nodeDigit(e)));
  const ranked=items.map(el=>({el,r:el.getBoundingClientRect(),score:/digit|reel|number|wheel|spin|code|combination/i.test(String(el.className)+' '+String(el.parentElement?.className))||el.matches('input,select,[role="spinbutton"]')?4:0}));
  let best=[],score=-Infinity;
  for(const item of ranked){
   const row=ranked.filter(o=>Math.abs(o.r.top+o.r.height/2-item.r.top-item.r.height/2)<=Math.max(8,item.r.height*.4)).sort((a,b)=>a.r.left-b.r.left);
   for(let i=0;i<=row.length-3;i++){
    const t=row.slice(i,i+3),a=t[0].r,b=t[1].r,c=t[2].r;
    if(b.left<a.right-3||c.left<b.right-3||c.right-a.left>380)continue;
    const gap1=b.left-a.right,gap2=c.left-b.right;
    const rank=t.reduce((n,o)=>n+o.score,0)-Math.abs(gap1-gap2)/12-(br?Math.abs(br.top-c.bottom)/100:0);
    if(rank>score){score=rank;best=t.map(o=>o.el);}
   }
  }
  return best;
 }
 function classifyNativeColor(value){
  const m=String(value||'').match(/rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?/i);
  if(!m||m[4]==='0')return null;
  const [r,g,b]=m.slice(1,4).map(Number),hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  if(hi<40||hi-lo<25)return null;
  if(g>r*1.16&&g>b*1.16)return 'green';
  if(r>g*1.1&&r>b*1.4&&g>b*1.25&&g>=r*.37&&hi-lo>=50)return 'orange';
  if(r>g*1.22&&r>b*1.18)return 'red';
  if(r>=g*.9&&g>=r*.7&&b<Math.min(r,g)*.65)return 'orange';
  return null;
 }
 function captureNumberVisual(el){
  const style=getComputedStyle(el),rect=el.getBoundingClientRect();
  const props=['background-color','background-image','background-position','background-size','background-repeat','background-origin','background-clip','color','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-shadow','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-width','border-right-width','border-bottom-width','border-left-width','border-radius','box-shadow','box-sizing','padding-top','padding-right','padding-bottom','padding-left','opacity'];
  const styles={};for(const key of props){const value=style.getPropertyValue(key);if(value)styles[key]=value;}
  styles.width=rect.width+'px';styles.height=rect.height+'px';styles['box-sizing']='border-box';
  return {className:typeof el.className==='string'?el.className:'number___UcBnj',styles};
 }
 function digitFeedback(el,scope){
  let e=el;
  for(let i=0;e&&e!==scope&&i<3;i++,e=e.parentElement){
   if(e!==el&&(el.matches(NATIVE_DIGIT_SELECTOR)||nativeDigitNodesShallow(e)>1))break;
   const style=getComputedStyle(e),bg=style.backgroundColor;
   const gradient=style.backgroundImage||'';const exact=el.matches(NATIVE_DIGIT_SELECTOR);const actual=classifyNativeColor(bg)||classifyNativeColor(gradient)||(!exact&&(classifyNativeColor(style.color)||classifyNativeColor(style.borderTopColor)))||null;
   const raw=[e.getAttribute('data-state'),e.getAttribute('data-feedback'),e.getAttribute('aria-label'),e.title,String(e.className)].filter(Boolean).join(' ').toLowerCase();
   const state=/incorrect|not.in.code|wrong.number|absent|\bred\b|red___/.test(raw)?'red':/misplaced|wrong.position|orange|yellow/.test(raw)?'orange':/\bcorrect\b|correct___|green|right.position/.test(raw)?'green':null;
   if(actual||state)return {state:state||actual,color:actual?(classifyNativeColor(bg)?bg:classifyNativeColor(gradient)?gradient:classifyNativeColor(style.color)?style.color:style.borderTopColor):decColors[state]};
  }
  return {state:null,color:''};
 }
 function nativeDigitNodesShallow(el){return [...el.querySelectorAll('input,select,button,span,div,[role="spinbutton"]')].filter(x=>nodeDigit(x)!==null&&!x.children.length&&isDrawn(x)).length;}
 function chestSnapshot(node){
  const els=nativeDigitNodes(node);
  let digits,colors,visuals=[];
  if(els.length===3){digits=els.map(nodeDigit);colors=els.map(e=>digitFeedback(e,node));visuals=els.map(captureNumberVisual);}
  else {
   const full=[...node.querySelectorAll('input')].find(e=>isDrawn(e)&&/^\d{3}$/.test(e.value||''));
   if(!full)return null;
   digits=String(full.value).split('').map(Number);colors=digits.map(()=>({state:null,color:''}));
  }
  const txt=(node.innerText||'').replace(/\s+/g,' ');
  const rootTxt=(gameRoot()?.innerText||'').replace(/\s+/g,' ').slice(0,1800);
  const attempt=(txt+' '+rootTxt).match(/(\d+)\s*attempts?\s*(?:remaining|left)|attempts?\s*(?:remaining|left)\s*:?\s*(\d+)/i);
  const btn=unlockControl(node);
  return {digits,colors,visuals,count:attempt?Number(attempt[1]??attempt[2]):null,disabled:!!(btn&&(btn.disabled||btn.getAttribute('aria-disabled')==='true')),key:colors.map((c,i)=>[c.state,c.color,visuals[i]?.styles['background-color'],visuals[i]?.styles['background-image'],visuals[i]?.className].join(':')).join('|')};
 }
 function beginChest(node){
  if(!autoChestSeen){autoChestSeen=true;resetChest();}
  autoChestNode=node;chestMissingAt=0;
  showInlineChest(true);
 }
 function logNativeUnlock(e){
  if(!e.isTrusted||!active())return;
  const node=findVisibleComboChest();if(!node)return;
  const btn=unlockControl(node);if(!btn||!btn.contains(e.target)||btn.disabled||btn.getAttribute('aria-disabled')==='true')return;
  beginChest(node);
  const snap=chestSnapshot(node);
  if(nativePending){nativePending.record.pending=false;nativePending=null;}
  const record={guess:snap?[...snap.digits]:[null,null,null],feedback:[null,null,null],colors:[],visuals:snap?.visuals||[],pending:true};
  guessHistory.push(record);
  nativePending={record,before:snap,time:performance.now(),sawDisabled:false,resultObserved:false,lastVisualKey:snap?.key||''};
  setChestNote(snap?'':'Could not identify all three native digits. No values guessed.');
  updateChest();
 }
 document.addEventListener('click',logNativeUnlock,true);
 function readSubmittedChestDigits(body){
  let data;try{data=typeof body==='string'?JSON.parse(body):null;}catch(_){try{data=fromEntries(new URLSearchParams(body));}catch(_){}}
  if(!data||typeof data!=='object')return null;
  for(const field of ['combination','code','digits','numbers','guess']){
   const raw=data[field];const values=Array.isArray(raw)?raw:String(raw??'').split('');const digits=values.map(Number);
   if(validChestCode(digits)&&values.every(v=>/^[1-9]$/.test(String(v))))return digits;
  }
  return null;
 }
 function recomputeChestCodes(){
  chestCodes=allChestCodes().filter(code=>guessHistory.every(rec=>!validChestCode(rec.guess)||!rec.feedback.every(Boolean)||codeFeedback(code,rec.guess).every((f,i)=>f===rec.feedback[i])));
  setChestNote(chestCodes.length?'':'The observed clues conflict; no code can be recommended reliably.');
 }
 function commitChestResult(p,colors,visuals){
  if(!p||nativePending!==p||!validChestCode(p.record.guess))return;
  p.record.feedback=colors.map(c=>c.state);p.record.colors=colors.map(c=>c.color||'');
  if(visuals?.length===3)p.record.visuals=visuals;
  p.record.pending=false;p.resultObserved=true;recomputeChestCodes();updateChest();
 }
 function markChestUnlocked(p){
  if(!p||nativePending!==p||p.record.unlocked)return;
  const current=findVisibleComboChest(),snap=current&&chestSnapshot(current);
  if(snap&&snap.digits.every((d,i)=>d===p.record.guess[i])&&snap.visuals?.length===3){
   p.record.visuals=snap.visuals;
   if(snap.colors.every(c=>c.state)&&snap.key!==p.before?.key)commitChestResult(p,snap.colors,snap.visuals);
  }
  p.record.pending=false;p.record.unlocked=true;updateChest();
 }
 function syncNativeChest(node){
  const p=nativePending;if(!p)return;
  const now=performance.now(),snap=chestSnapshot(node);
  if(snap){
   if(snap.disabled)p.sawDisabled=true;
   const same=snap.digits.every((d,i)=>d===p.record.guess[i]);
   const changed=!!p.before&&(snap.key!==p.before.key||(snap.count!==null&&p.before.count!==null&&snap.count<p.before.count)||(p.sawDisabled&&!snap.disabled));
   if(same&&(changed||p.resultObserved)){
    if(snap.visuals?.length===3&&p.lastVisualKey!==snap.key){
     p.record.visuals=snap.visuals;p.lastVisualKey=snap.key;updateChest();
    }
    if(snap.colors.every(c=>c.state)&&!snap.disabled&&(!p.resultObserved||snap.colors.some((c,i)=>c.state!==p.record.feedback[i]))){
     commitChestResult(p,snap.colors,snap.visuals);return;
    }
   }else if(!same&&p.resultObserved){nativePending=null;return;}
  }
  if(now-p.time>8000){
   if(p.record.pending){p.record.pending=false;setChestNote('Result not confirmed by Torn\u2019s visible feedback.');updateChest();}
   nativePending=null;
  }
 }
 function updateAutoChest(){
  if(!active())return;
  const current=findVisibleComboChest();
  if(current){beginChest(current);syncNativeChest(current);return;}
  if(!autoChestSeen){showInlineChest(false);return;}
  if(!chestMissingAt)chestMissingAt=performance.now();
  if(nativePending&&/you successfully opened the chest/i.test(gameRoot()?.innerText||''))markChestUnlocked(nativePending);
  if(performance.now()-chestMissingAt>700){showInlineChest(false);autoChestSeen=false;autoChestNode=null;nativePending=null;}
 }
 document.addEventListener('input',scheduleChestScan,true);
 document.addEventListener('change',scheduleChestScan,true);
 document.addEventListener('keyup',scheduleChestScan,true);
 // Process native mutation batches immediately. No fixed result delay or polling
 // is needed for ordinary React updates; the timer is only a recovery fallback.
 let chestScanPending=false;
 function scheduleChestScan(){if(chestScanPending)return;chestScanPending=true;defer(()=>{chestScanPending=false;safeTask('Chest',updateAutoChest);});}
 let chestObsRoot=null,chestObserver=null;
 function watchChestRoot(){const root=document.body;if(root===chestObsRoot)return;
  if(chestObserver)chestObserver.disconnect();chestObserver=null;chestObsRoot=root;
  if(root){chestObserver=new MutationObserver(changes=>{
   const relevant=changes.some(m=>{
    const el=m.target.nodeType===1?m.target:m.target.parentElement;
    if(!el||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-compass,.items-layer,.ct-item,.ct-user'))return false;
    return !!(autoChestNode?.contains(el)||el.closest(NATIVE_DIGIT_SELECTOR)||el.closest('#christmastownroot')||el.closest('[role="dialog"],[aria-modal="true"],[class*="chest" i]')||[...(m.addedNodes||[])].some(n=>n.nodeType===1&&!n.closest?.('#'+ID+'-hints-panel,#'+ID+'-panel')&&(n.matches?.(NATIVE_DIGIT_SELECTOR)||n.querySelector?.(NATIVE_DIGIT_SELECTOR))));
   });
   if(relevant)scheduleChestScan();
  });chestObserver.observe(root,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','style','aria-hidden','open','disabled','aria-disabled','aria-valuenow','value','data-state','data-feedback']});}
 }
 const chestWatchTimer=setInterval(()=>safeTask('Chest observer',()=>{watchChestRoot();if(autoChestSeen||active())scheduleChestScan();}),150);
 safeTask('Chest observer',watchChestRoot);scheduleChestScan();
 document.addEventListener('transitionend',e=>{if(e.target.closest?.(NATIVE_DIGIT_SELECTOR)&&!e.target.closest('#'+ID+'-hints-panel,#'+ID+'-panel'))scheduleChestScan();},true);
 window.addEventListener('scroll',scheduleChestScan,{passive:true,capture:true});
 window.addEventListener('resize',scheduleChestScan,{passive:true});

 const mapShortcut=panel.querySelector('#'+ID+'-map-shortcut');
 function updateMapButton(){mapShortcut.setAttribute('aria-pressed',String(!!townPrefs.wideMap));mapShortcut.textContent=townPrefs.wideMap?'🏞️ Normal Map':'🏞️ Bigger Map';}
 mapShortcut.addEventListener('click',()=>{townPrefs.wideMap=!townPrefs.wideMap;saveTools();updateTownAppearance();for(const el of town.querySelectorAll('[data-pref="wideMap"]'))el.checked=townPrefs.wideMap;updateMapButton();});
 updateMapButton();
 safeTask('Chest renderer',resetChest);
 window.addEventListener('pagehide',()=>{chestInline.hidden=true;liveHints.hidden=true;helperSlot.hidden=true;});
 runtime.phase='minigame hints';
 const winterWords=`holly and ivy|elf|eve|fir|ham|icy|ivy|joy|pie|toy|gift|gold|list|love|nice|sled|star|wish|wrap|xmas|yule|angel|bells|cider|elves|goose|holly|merry|myrrh|party|skate|visit|candle|cookie|eggnog|family|frosty|icicle|joyful|manger|season|spirit|tinsel|turkey|unwrap|wonder|winter|wreath|charity|chimney|festive|holiday|krampus|mittens|naughty|package|pageant|rejoice|rudolph|scrooge|snowman|sweater|tidings|firewood|reindeer|shopping|snowball|stocking|toboggan|trimming|vacation|workshop|yuletide|chestnuts|christmas|fruitcake|greetings|mince pie|mistletoe|ornaments|snowflake|tradition|candy cane|decoration|ice skates|jack frost|north pole|nutcracker|saint nick|yule log|card|jolly|hope|scarf|candy|sleigh|parade|snowy|blizzard|noel|partridge|give|carols|tree|fireplace|socks|lights|kings|goodwill|bonus|coal|snow|happy|presents|pinecone`.split('|');
 const sortedLetters=v=>v.replace(/[^a-z]/gi,'').toLowerCase().split('').sort().join('');
 function updateWordHint(){const out=town.querySelector('#'+ID+'-word-answer');if(!townPrefs.wordHints){out.textContent='Word hints are disabled.';return;}
  const raw=town.querySelector('#'+ID+'-jumble').value.trim();if(!raw){out.textContent='Type the letters from Word Fixer.';return;}
  const sig=sortedLetters(raw);const words=winterWords.filter(w=>sortedLetters(w)===sig);out.textContent=words.length?'Possible answer: '+words.join(' / '):'No match in the built-in word list.';
 }
 function updateHangHint(){const out=town.querySelector('#'+ID+'-hang-answer');if(!townPrefs.hangmanHints){out.textContent='Hangman hints are disabled.';return;}
  const input=town.querySelector('#'+ID+'-hang-pattern').value.toLowerCase().replace(/[^a-z_? ]/g,'').trim();if(!input){out.textContent='Enter a pattern with underscores for unknown letters.';return;}
  const rx=new RegExp('^'+input.replace(/[?_]/g,'[a-z]').replace(/ +/g,'\\s+')+'$','i');const wrong=town.querySelector('#'+ID+'-hang-wrong').value.toLowerCase().replace(/[^a-z]/g,'');
  const matching=winterWords.filter(w=>rx.test(w)&&![...wrong].some(c=>w.includes(c)));
  out.textContent=matching.length?('Matches ('+matching.length+'): '+matching.join(', ')):'No matches in the built-in word list.';
 }
 // Read-only mini-game intelligence. Scope all probes to the visible active CT root.
 let lastGameSignature='',responseGameType='',responseGameFinished=false,hangResponsePattern=null;
 function gameWidget(){
  const root=gameRoot();if(!root||!active())return null;
  const nodes=[...root.querySelectorAll('[class*="ctMiniGameWrapper"],[class*="miniGameWrapper"],[class*="miniGame"],[class*="gameWrapper"],[class^="game"] [class^="board"]')];
  return nodes.find(n=>{const r=n.getBoundingClientRect();return r.width>80&&r.height>45&&getComputedStyle(n).visibility!=='hidden'&&getComputedStyle(n).display!=='none';})||null;
 }
 function visibleGameText(node){return String(node?.innerText||'').replace(/\s+/g,' ').trim().slice(0,350);}
 function getActiveTitle(node){
  const status=gameRoot()?.querySelector('.status-title');
  const t=[visibleGameText(status),visibleGameText(node?.querySelector('[class*="title" i]')),String(node?.className||''),visibleGameText(node?.querySelector('h1,h2,h3,h4'))].join(' ').toLowerCase();
  if(/word fixer|wordfixer/.test(t))return 'word';
  if(/hangman/.test(t))return 'hang';
  if(/typocalypse/.test(t))return 'typo';
  if(/garland/.test(t))return 'garland';
  if(/santa claw|santa claws|santa clawz/.test(t))return 'claw';
  return node&&!responseGameFinished?responseGameType:'';
 }
 function observeWordGame(node){
  const values=[...node.querySelectorAll('[class*="word" i],[class*="scrambl" i],[class*="jumbl" i]')]
   .filter(n=>!n.querySelector('input,button')&&n.children.length===0)
   .map(n=>visibleGameText(n)).filter(s=>/^[a-z -]{3,35}$/i.test(s));
  const candidate=values.sort((a,b)=>b.length-a.length)[0];
  if(candidate){const field=town.querySelector('#'+ID+'-jumble');if(field.value!==candidate){field.value=candidate;updateWordHint();}}
 }
 function observeHangman(node){
  const nodes=[...node.querySelectorAll('[class*="letter" i],[class*="word" i],[class*="position" i]')];
  const one=nodes.filter(n=>n.children.length===0).map(n=>visibleGameText(n)).filter(x=>/^[a-z_?]$/i.test(x));
  if(one.length>=3&&one.length<=35){const pattern=one.join(' ').replace(/\?/g,'_');const field=town.querySelector('#'+ID+'-hang-pattern');if(field.value!==pattern){field.value=pattern;updateHangHint();}}
 }
 function observeTypocalypse(node){
  const result=town.querySelector('#'+ID+'-typo');
  if(!townPrefs.typoHints){result.textContent='Disabled';return;}
  const words=[...node.querySelectorAll('[class*="gift" i],[class*="word" i]')]
   .filter(n=>!n.querySelector('input,button')).map(n=>visibleGameText(n)).filter(t=>/^[a-z][a-z -]{1,35}$/i.test(t));
  const unique=[...new Set(words)].slice(0,12);
  result.textContent=unique.length?'Visible word queue (type each yourself): '+unique.join(' → '):'No visible word queue detected. Game may not be active yet.';
 }
 function observeClaw(node){
  const result=town.querySelector('#'+ID+'-claw');
  if(!townPrefs.clawHints){result.textContent='Disabled';return;}
  const t=visibleGameText(node);
  const controls=[...node.querySelectorAll('button')].filter(b=>!b.disabled&&b.getBoundingClientRect().width>0).map(b=>b.getAttribute('aria-label')||b.title||visibleGameText(b)).filter(Boolean).slice(0,8);
  result.textContent='Manual timing helper: watch the claw align with the desired prize, then press Torn\u2019s own control. '+(controls.length?'Visible controls: '+controls.join(' · '):'No labelled controls detected.')+(t?' | '+t.slice(0,120):'');
 }
 function observeGarland(node){
  const result=town.querySelector('#'+ID+'-garland');
  if(!townPrefs.garlandHints){result.textContent='Disabled';return;}
  const rows=[...node.querySelectorAll('[class*="tileRow"]')];
  if(!rows.length){result.textContent='Garland board is not visible.';return;}
  const lines=[];let count=0;
  for(const row of rows.slice(0,8)){
   const tiles=[...row.querySelectorAll('[class*="tile"]')].filter(t=>t.querySelector('img')||t.getBoundingClientRect().width>12).slice(0,8);
   lines.push(tiles.map(tile=>{
    const im=tile.querySelector('img');const txt=(im?.getAttribute('src')||'')+' '+(im?.alt||'');
    const kind=/angle|corner/i.test(txt)?'└':/straight/i.test(txt)?'─':/end/i.test(txt)?'╴':'·';
    const transform=getComputedStyle(im||tile).transform;let deg='';
    if(transform&&transform!=='none'){const m=transform.match(/matrix\(([^)]+)\)/);if(m){const z=m[1].split(',').map(Number);deg=' '+Math.round((Math.atan2(z[1],z[0])*180/Math.PI+360)%360)+'°';}}
    count++;return kind+deg;
   }).join('  '));
  }
  result.textContent='Visible '+count+' tiles. ─ straight · └ corner · ╴ end. Orientations are visual clues; rotate tiles yourself to connect the garland path.\n'+lines.join('\n');
  result.style.whiteSpace='pre-wrap';
 }
 function refreshMiniGame(){
  if(!chestInline.hidden){liveHints.hidden=true;syncHelperSlot();return;}
  if(!townPrefs.autoGameHints||!active()){liveHints.hidden=true;syncHelperSlot();return;}
  const node=gameWidget(),type=getActiveTitle(node);
  const status=town.querySelector('#'+ID+'-game-status');
  status.textContent=type?('Detected: '+({word:'Word Fixer',hang:'Hangman',typo:'Typocalypse',garland:'Garland Assemble',claw:'Santa Clawz'}[type])):'No supported minigame visible.';
  const pref={word:'wordHints',hang:'hangmanHints',typo:'typoHints',garland:'garlandHints',claw:'clawHints'}[type];
  if(!node||!type||!townPrefs[pref]||responseGameFinished&&responseGameType===type){liveHints.hidden=true;syncHelperSlot();return;}
  if(type!=='garland'&&lastGameSignature==='garland'){lastGarlandData=null;lastGarlandKey='';}lastGameSignature=type;
  if(type==='word'&&townPrefs.wordHints)observeWordGame(node);
  if(type==='hang'&&townPrefs.hangmanHints&&!hangResponsePattern)observeHangman(node);
  if(type==='typo')observeTypocalypse(node);
  if(type==='claw')observeClaw(node);
  if(type==='garland'&&!lastGarlandData)observeGarland(node);
  const field={word:'word-answer',hang:'hang-answer',typo:'typo',garland:'garland',claw:'claw'}[type];
  const answer=town.querySelector('#'+ID+'-'+field)?.textContent||'Waiting for visible game clues…';
  const label={word:'Word Fixer',hang:'Hangman',typo:'Typocalypse',garland:'Garland Assemble',claw:'Santa Clawz'}[type];
  if(liveHints.firstElementChild.textContent!==label+':')liveHints.firstElementChild.textContent=label+':';
  const line=answer.replace(/\s+/g,' ').trim();if(liveHints.lastElementChild.textContent!==line)liveHints.lastElementChild.textContent=line;
  liveHints.lastElementChild.title=line;liveHints.hidden=false;syncHelperSlot();
 }
 for(const selector of ['jumble'])town.querySelector('#'+ID+'-'+selector).addEventListener('input',updateWordHint);
 for(const selector of ['hang-pattern','hang-wrong'])town.querySelector('#'+ID+'-'+selector).addEventListener('input',updateHangHint);
 updateWordHint();updateHangHint();

 // Reference: Christmas Town Helper+ 3.1.5, Hardy and zstorm, MIT licence.
 // Adapted garland logic below is a read-only advisory feature; it never clicks tiles.
    function calculateClicks(originalGrid, solutionGrid) {
        let a = 0;
        let b = 0;
        const array = [];
        for (let i = 0; i < 25; i++) {
            let clicks = 0;
            const orig_cell = originalGrid.tails[a][b];
            const sol_cell = solutionGrid.tails[a][b];
            if (orig_cell !== null && sol_cell !== null) {
                const img = orig_cell.imageName;
                if (!img.includes("cross")) {
                    const orig_rot = normaliseRotationValue(orig_cell.rotation, img);
                    const sol_rot = normaliseRotationValue(sol_cell.rotation, img);
                    if (orig_rot !== sol_rot) {
                        if (img.includes("straight")) {
                            clicks += 1;
                        } else if (img.includes("angle")) {
                            if (orig_rot > sol_rot) {
                                clicks += ((360 - orig_rot) / 90) + (sol_rot / 90)
                            } else {
                                clicks += (sol_rot - orig_rot) / 90;
                            }
                        }
                    }
                }
            }
            if (clicks > 0) {
                array.push([a, b, clicks]);
            }
            b += 1;
            if (b === 5) {
                b = 0;
                a += 1;
            }
        }
        return array;
    }
    function normaliseRotationValue(rotation, img) {
        let rot = rotation;
        if (rot >= 360) {
            while (rot >= 360) {
                rot -= 360;
            }
        }
        if (img.includes("straight")) {
            if (rot === 0 || rot === 180) {
                rot = 0;
            } else if (rot === 270 || rot === 90) {
                rot = 90;
            }
        } else if (img.includes("angle")) {
            if (rot === 0) {
                rot = 360;
            }
        }
        return rot;
    }


    class GarlandSolver {



        constructor(grid) {
            try {
                // Validate grid is an object
                if (typeof grid !== 'object' || grid === null) {
                    throw new Error('Input must be a valid grid JSON object');
                }

                // Validate ends array
                if (!Array.isArray(grid.ends) || grid.ends.length !== 2) {
                    throw new Error('Grid must have exactly 2 ends');
                }

                // Validate each end
                grid.ends.forEach((end, index) => {
                    if (!Array.isArray(end.position) || end.position.length !== 2) {
                        throw new Error(`End ${index} position must be an array of [x,y] coordinates`);
                    }
                    if (!['l', 'r', 't', 'b'].includes(end.side)) {
                        throw new Error(`End ${index} side must be one of: l, r, t, b`);
                    }
                });

                // Validate tails structure
                if (!Array.isArray(grid.tails) || grid.tails.length !== 5) {
                    throw new Error('Grid must have 5 rows in tails array');
                }

                grid.tails.forEach((row, rowIndex) => {
                    if (!Array.isArray(row) || row.length !== 5) {
                        throw new Error(`Row ${rowIndex} must have exactly 5 columns`);
                    }

                    row.forEach((cell, colIndex) => {
                        if (cell !== null) {
                            // Validate cell structure
                            if (typeof cell !== 'object') {
                                throw new Error(`Cell at [${rowIndex},${colIndex}] must be an object or null`);
                            }

                            // Validate required cell properties
                            const requiredProps = ['imageName', 'rotation', 'connections'];
                            requiredProps.forEach(prop => {
                                if (!(prop in cell)) {
                                    throw new Error(`Cell at [${rowIndex},${colIndex}] missing required property: ${prop}`);
                                }
                            });

                            // Validate imageName
                            if (typeof cell.imageName !== 'string') {
                                throw new Error(`Cell at [${rowIndex},${colIndex}] imageName must be a string`);
                            }

                            // Validate connections
                            if (!Array.isArray(cell.connections)) {
                                throw new Error(`Cell at [${rowIndex},${colIndex}] connections must be an array`);
                            }

                            cell.connections.forEach(conn => {
                                if (!['l', 'r', 't', 'b'].includes(conn)) {
                                    throw new Error(`Cell at [${rowIndex},${colIndex}] has invalid connection direction: ${conn}`);
                                }
                            });
                        }
                    });
                });


                this._ct_problemGrid = grid;
                this._ct_possible_rotations_obj = {};
            } catch (error) {
                throw new Error(`Invalid grid structure: ${error.message}`);
            }
        }

        _ct_getEnds(grid) {
            return { "end1_x": grid.ends[0].position[0], "end1_y": grid.ends[0].position[1], "end1_dir": grid.ends[0].side, "end2_x": grid.ends[1].position[0], "end2_y": grid.ends[1].position[1], "end2_dir": grid.ends[1].side }
        }
        _ct_isEnd(ends, aa, bb) {
            if (ends.end1_x === aa && ends.end1_y === bb) return [ends.end1_dir, true];
            if (ends.end2_x === aa && ends.end2_y === bb) return [ends.end2_dir, true];
            return false;
        }
        _ct_isNullOrOutOfBounds(grid, a, b) {
            if (a < 0 || a > 4 || b < 0 || b > 4) return true;
            return grid.tails[a][b] === null;
        }
        _ct_removeDuplicates(array) {
            return array.filter((item, index, self) =>
                index === self.findIndex((t) =>
                    t.rot === item.rot && JSON.stringify(t.connections) === JSON.stringify(item.connections)
                )
            )
        }
        _ct_getAdjacentCell(grid, a, b, direction) {
            switch (direction) {
                case "r":
                    if (this._ct_isNullOrOutOfBounds(grid, a, b + 1)) return null;
                    return grid.tails[a][b + 1];
                case "l":
                    if (this._ct_isNullOrOutOfBounds(grid, a, b - 1)) return null;
                    return grid.tails[a][b - 1];
                case "t":
                    if (this._ct_isNullOrOutOfBounds(grid, a - 1, b)) return null;
                    return grid.tails[a - 1][b];
                case "b":
                    if (this._ct_isNullOrOutOfBounds(grid, a + 1, b)) return null;
                    return grid.tails[a + 1][b];
            }
        }
        _ct_getOppositeDir(direction) {
            const dir_obj = { "r": "l", "l": "r", "t": "b", "b": "t" };
            return dir_obj[direction];
        }
        _ct_getAdjacentCords(a, b, direction) {
            switch (direction) {
                case "r":
                    return [a, b + 1];
                case "l":
                    return [a, b - 1];
                case "t":
                    return [a - 1, b];
                case "b":
                    return [a + 1, b];
            }
        }
        _ct_isSolved(gridData) {
            let a = 0;
            let b = 0;
            const ends = this._ct_getEnds(gridData);
            for (let i = 0; i < 25; i++) {
                if (!this._ct_isNullOrOutOfBounds(gridData, a, b)) {
                    const cell = gridData.tails[a][b];
                    const connections = cell.connections;
                    for (const connection of connections) {
                        const adjacentCell = this._ct_getAdjacentCell(gridData, a, b, connection);
                        if (adjacentCell === null) {
                            if (ends.end1_x === a && ends.end1_y === b) {
                                if (!connections.includes(ends.end1_dir)) {
                                    return false;
                                }
                            } else if (ends.end2_x === a && ends.end2_y === b) {
                                if (!connections.includes(ends.end2_dir)) {
                                    return false;
                                }
                            } else {
                                return false;
                            }
                        } else {
                            const adjacentCellConnections = adjacentCell.connections;
                            if (!adjacentCellConnections.includes(this._ct_getOppositeDir(connection))) {
                                return false;
                            }
                        }
                    }
                }
                if (b === 4) {
                    b = 0;
                    a += 1;
                } else {
                    b += 1;
                }
            }
            ////
            return true;
        }

        //////
        _ct_createPossibleOptions() {
            const gridData = this._ct_problemGrid;
            const ends = this._ct_getEnds(gridData);
            const matrix = gridData;
            this._ct_possible_rotations_obj = {};
            let a = 0;
            let b = 0;
            const addToPossibleRotations = (a, b, rot, connections) => {
                if (!this._ct_possible_rotations_obj[`${a}_${b}`]) {
                    this._ct_possible_rotations_obj[`${a}_${b}`] = [{ "rot": rot, "connections": connections }];
                } else {
                    this._ct_possible_rotations_obj[`${a}_${b}`].push({ "rot": rot, "connections": connections });
                }
            };

            ////the big boi loop
            for (let i = 0; i < 25; i++) {
                if (!this._ct_isNullOrOutOfBounds(gridData, a, b)) {
                    const img = matrix.tails[a][b].imageName;
                    if (!img.includes("cross")) {
                        if (img.includes("angle")) {
                            //top row. x=0
                            if (a === 0) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    // check left cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1)) {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    }
                                    // check right cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1)) {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === "t") {
                                        // check left cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1)) {
                                            addToPossibleRotations(a, b, 270, ["l", "t"]);
                                        }
                                        // check right cell

                                        if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1)) {
                                            addToPossibleRotations(a, b, 0, ["r", "t"]);
                                        }
                                    } else if (endDir === "l") {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    } else if (endDir === "r") {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                }
                            } else if (a === 4) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    // check left cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1)) {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    }
                                    // check right cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1)) {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    }
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === "b") {
                                        // check left cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1)) {
                                            addToPossibleRotations(a, b, 180, ["l", "b"]);
                                        }
                                        // check right cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1)) {
                                            addToPossibleRotations(a, b, 90, ["r", "b"]);
                                        }
                                    } else if (endDir === "l") {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    } else if (endDir === "r") {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    }
                                }
                            }

                            //b = 0. first column
                            if (b === 0) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    // check top cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    }
                                    // check bottom cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === "l") {
                                        // check top cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                            addToPossibleRotations(a, b, 270, ["l", "t"]);
                                        }
                                        // check bottom cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                            addToPossibleRotations(a, b, 180, ["l", "b"]);
                                        }
                                    } else if (endDir === "t") {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    } else if (endDir === "b") {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                }
                            } else if (b === 4) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    // check top cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    }
                                    // check bottom cell
                                    if (!this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    }
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === 'r') {
                                        // check top cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                            addToPossibleRotations(a, b, 0, ["r", "t"]);
                                        }
                                        // check bottom cell
                                        if (!this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                            addToPossibleRotations(a, b, 90, ["r", "b"]);
                                        }
                                    } else if (endDir === "t") {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    } else if (endDir === "b") {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    }
                                }
                            }

                            if (a !== 0 && a !== 4 && b !== 0 && b !== 4) {
                                // check left and top cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1) && !this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                    addToPossibleRotations(a, b, 270, ["l", "t"]);
                                }
                                // left and bottom cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1) && !this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 180, ["l", "b"]);
                                }
                                // right and top cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1) && !this._ct_isNullOrOutOfBounds(gridData, a - 1, b)) {
                                    addToPossibleRotations(a, b, 0, ["r", "t"]);
                                }
                                // right and bottom cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a, b + 1) && !this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 90, ["r", "b"]);
                                }
                            }

                        } else if (img.includes("straight")) {
                            if (a === 0 || a === 4) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    addToPossibleRotations(a, b, 0, ["l", "r"]);
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === "b" || endDir === "t") {
                                        addToPossibleRotations(a, b, 90, ["b", "t"]);
                                    } else {
                                        addToPossibleRotations(a, b, 0, ["l", "r"]);
                                    }
                                }
                            }
                            if (b === 0 || b === 4) {
                                if (!this._ct_isEnd(ends, a, b)) {
                                    addToPossibleRotations(a, b, 90, ["b", "t"]);
                                } else {
                                    const endDir = this._ct_isEnd(ends, a, b)[0];
                                    if (endDir === "l" || endDir === "r") {
                                        addToPossibleRotations(a, b, 0, ["l", "r"]);
                                    } else {
                                        addToPossibleRotations(a, b, 90, ["b", "t"]);
                                    }
                                }
                            }
                            if (a !== 0 && a !== 4 && b !== 0 && b !== 4) {
                                //check top and bottom cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a - 1, b) && !this._ct_isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 90, ["b", "t"]);
                                }
                                // check left and right cells
                                if (!this._ct_isNullOrOutOfBounds(gridData, a, b - 1) && !this._ct_isNullOrOutOfBounds(gridData, a, b + 1)) {
                                    addToPossibleRotations(a, b, 0, ["l", "r"]);
                                }
                            }
                        }
                    }
                }
                if (b === 4) {
                    b = 0;
                    a += 1;
                } else {
                    b += 1;
                }
            }
            ////
            for (const key in this._ct_possible_rotations_obj) {
                if (this._ct_possible_rotations_obj[key].length > 1) {
                    this._ct_possible_rotations_obj[key] = this._ct_removeDuplicates(this._ct_possible_rotations_obj[key]);
                }
            }

        }
        _ct_createAdjacents() {
            for (const key in this._ct_possible_rotations_obj) {
                if (this._ct_possible_rotations_obj[key].length === 1) {
                    for (const possible_rot of this._ct_possible_rotations_obj[key]) {
                        const a = Number(key.split("_")[0]);
                        const b = Number(key.split("_")[1]);
                        possible_rot.adj = this._ct_createLimitationsForAdjacentCells(this._ct_problemGrid, a, b, possible_rot.connections);
                    }
                }
            }
        }
        _ct_createLimitationsForAdjacentCells(grid, a, b, connections) {
            const obj = {};
            for (const direction of connections) {
                const array = this._ct_possibleOptionsForAdjacentCell(grid, a, b, direction);
                if (array !== null) {
                    obj[direction] = array;
                } else {
                    obj[direction] = [];
                }
            }
            return obj;
        }
        _ct_getConnection(img, rotation) {
            let rot = rotation;
            if (rot >= 360) {
                while (rot >= 360) {
                    rot -= 360;
                }
            }
            const connections = [];
            if (img.includes("angle")) {
                if (rot === 0) {
                    connections.push("r");
                    connections.push("t");
                } else if (rot === 90) {
                    connections.push("b");
                    connections.push("r");
                } else if (rot === 180) {
                    connections.push("b");
                    connections.push("l");
                } else if (rot === 270) {
                    connections.push("t");
                    connections.push("l");
                }
            } else if (img.includes("cross")) {
                connections.push("t");
                connections.push("r");
                connections.push("b");
                connections.push("l");
            } else if (img.includes("straight")) {
                if (rot === 0 || rot === 180) {
                    connections.push("r");
                    connections.push("l");
                } else if (rot === 90 || rot === 270) {
                    connections.push("t");
                    connections.push("b");
                }
            }
            return connections;
        }
        _ct_possibleOptionsForAdjacentCell(grid, a, b, direction) {
            const cell = this._ct_getAdjacentCell(grid, a, b, direction);
            if (cell === null) {
                return null;
            } else {
                const img = cell.imageName;
                const array = [];
                if (img.includes("angle")) {
                    const possibleAngles = [0, 90, 180, 270];
                    for (const angle of possibleAngles) {
                        if (this._ct_getConnection("angle", angle).includes(this._ct_getOppositeDir(direction))) {
                            array.push(angle);
                        }
                    }
                } else if (img.includes('straight')) {
                    const possibleAngles = [0, 90];
                    for (const angle of possibleAngles) {
                        if (this._ct_getConnection("angle", angle).includes(this._ct_getOppositeDir(direction))) {
                            array.push(angle);
                        }
                    }

                }
                return array;
            }
        }
        _ct_reducePossibilities() {
            const newObj = {};
            for (const key in this._ct_possible_rotations_obj) {
                if (this._ct_possible_rotations_obj[key].length === 1) {
                    for (const possible_rot of this._ct_possible_rotations_obj[key]) {
                        const a = Number(key.split("_")[0]);
                        const b = Number(key.split("_")[1]);
                        for (const dir in possible_rot.adj) {
                            const adj = possible_rot.adj[dir];
                            if (adj.length > 0) {
                                const adjCell_cords = this._ct_getAdjacentCords(a, b, dir);
                                if (this._ct_possible_rotations_obj[`${adjCell_cords[0]}_${adjCell_cords[1]}`]) {
                                    const adjCell = this._ct_possible_rotations_obj[`${adjCell_cords[0]}_${adjCell_cords[1]}`];
                                    if (adjCell.length > 1) {
                                        for (const rot of adjCell) {
                                            if (adj.includes(rot.rot)) {
                                                const n = adjCell_cords[0];
                                                const p = adjCell_cords[1]
                                                if (!newObj[`${n}_${p}`]) {
                                                    newObj[`${n}_${p}`] = [{ "rot": rot.rot, "connections": rot.connections }]
                                                } else {
                                                    newObj[`${n}_${p}`].push({ "rot": rot.rot, "connections": rot.connections })
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            for (const key in newObj) {
                this._ct_possible_rotations_obj[key] = newObj[key];
            }
        }
        _ct_createAdjsNreducePossibilities(numOfTimes = 3) {
            for (let i = 0; i < numOfTimes; i++) {
                this._ct_createAdjacents();
                this._ct_reducePossibilities();
            }
        }
        _ct_generateCombinations() {
            const keys = Object.keys(this._ct_possible_rotations_obj);
            const currentCombination = {};

            if (!this._ct_findSolution(keys, 0, currentCombination)) {
                console.log("No solution found.");
                return null;
            } else {
                return this._ct_tempGrid;
            }
        }
        _ct_findSolution(keys, index, currentCombination) {
            if (index === keys.length) {
                if (this._ct_isSolution(currentCombination)) {
                    return true;
                }
                return false;
            }

            const key = keys[index];
            const values = this._ct_possible_rotations_obj[key];

            for (const value of values) {
                currentCombination[key] = value;

                if (this._ct_findSolution(keys, index + 1, currentCombination)) {

                    return true;
                }
                delete currentCombination[key];
            }
            return false;
        }

        _ct_isSolution(combination) {
            const testCombination = JSON.parse(JSON.stringify(this._ct_problemGrid));
            for (const key in combination) {
                const [a, b] = key.split("_").map(Number);
                const value = combination[key];
                this._ct_updateProperty(testCombination, a, b, { "rotation": value.rot, "connections": value.connections });
            }
            if (this._ct_isSolved(testCombination)) {
                this._ct_tempGrid = testCombination;
                return true;
            }
            return false;
        }
        _ct_updateProperty(grid, a, b, obj) {
            const cell = grid.tails[a][b];
            for (const key in obj) {
                cell[key] = obj[key];
            }
        }
        async solve() {
            
            return new Promise((resolve, reject) => {
                try {
                    this._ct_createPossibleOptions();
                    this._ct_createAdjsNreducePossibilities(3);
                    const solution = this._ct_generateCombinations();
                    if (solution) {
                        
                        resolve(solution);
                    } else {
                        
                        reject("No solution found.");
                    }
                } catch (err) {
                    
                    reject(err);

                }
            });
        }
    }
    /////////////////

 // Passive game-state bridge: processes only responses to Torn requests the player
 // already made on the active Christmas Town page. No additional fetch/XHR calls.
 let lastGarlandData=null, garlandBusy=false, lastGarlandKey='';
 const garlandView=()=>town.querySelector('#'+ID+'-garland');
 const garlandBtn=town.querySelector('#'+ID+'-garland-solve');
 function isGarlandGrid(g){return !!(g&&Array.isArray(g.tails)&&g.tails.length===5&&Array.isArray(g.ends)&&g.ends.length===2);}
 async function solveGarlandData(grid,force=false){
  if(!isGarlandGrid(grid)||garlandBusy||!townPrefs.garlandHints)return;
  const key=JSON.stringify(grid);
  if(!force&&key===lastGarlandKey)return;
  lastGarlandKey=key;lastGarlandData=grid;garlandBusy=true;
  const out=garlandView();out.textContent='Calculating tile rotations…';
  try{
   // Computation uses the known on-screen grid only. Suggestions, not actions.
   const solution=await new GarlandSolver(grid).solve();
   const clicks=calculateClicks(grid,solution);
   if(!clicks.length){out.textContent='The garland is already connected.';return;}
   out.textContent=clicks.map(([row,col,num])=>'Row '+(row+1)+', column '+(col+1)+': rotate '+num+' time'+(num!==1?'s':'')).join('\n');
   out.style.whiteSpace='pre-wrap';
  }catch(e){out.textContent='Could not solve this grid: '+String(e?.message||e).slice(0,140);}
  finally{garlandBusy=false;}
 }
 garlandBtn?.addEventListener('click',()=>{if(lastGarlandData)solveGarlandData(lastGarlandData,true);else garlandView().textContent='Start Garland Assemble to load a board.';});
 function acceptGameResponse(url,data,init){
  if(!active()||!url.includes('christmas_town.php')||!data||typeof data!=='object')return;
  if(url.includes('q=miniGameAction')){
   const progress=data.progress||{};
   let body={};try{body=typeof init?.body==='string'?JSON.parse(init.body):{};}catch(_){}
   if(body.action==='start'){
    responseGameType={gameWordFixer:'word',gameHangman:'hang',gameTypocalypse:'typo',gameGarlandAssemble:'garland',gameSantaClawz:'claw'}[body.gameType]||'';
    responseGameFinished=false;hangResponsePattern=null;
    if(responseGameType==='hang'){town.querySelector('#'+ID+'-hang-pattern').value='';town.querySelector('#'+ID+'-hang-wrong').value='';}
    if(responseGameType==='garland'){lastGarlandData=null;lastGarlandKey='';}
   }
   if(data.finished===true||data.mistakes===6||/^Congratulations/i.test(String(data.message||'')))responseGameFinished=true;
   if(townPrefs.autoGameHints){
    if(typeof progress.word==='string'&&townPrefs.wordHints){const el=town.querySelector('#'+ID+'-jumble');el.value=progress.word;updateWordHint();}
    if(Array.isArray(progress.words)&&townPrefs.hangmanHints){
     const patt=progress.words.map(n=>'_'.repeat(Number(n)||0)).join(' ');
     const el=town.querySelector('#'+ID+'-hang-pattern');if(el&&!el.value.trim()){el.value=patt;hangResponsePattern=patt;}updateHangHint();
    }
   }
   if(townPrefs.hangmanHints&&responseGameType==='hang'&&hangResponsePattern&&Array.isArray(data.positions)&&/^[a-z]$/i.test(body.result?.character||'')){
    const letter=body.result.character.toLowerCase(),chars=hangResponsePattern.split('');
    if(data.positions.length){for(const i of data.positions){if(Number.isInteger(i)&&i>=0&&i<chars.length&&chars[i]!==' ')chars[i]=letter;}hangResponsePattern=chars.join('');town.querySelector('#'+ID+'-hang-pattern').value=hangResponsePattern;}
    else {const field=town.querySelector('#'+ID+'-hang-wrong');field.value=[...new Set(field.value.replace(/[^a-z]/gi,'').toLowerCase()+letter)].join('');}
    updateHangHint();
   }
   if(isGarlandGrid(data)&&townPrefs.garlandHints)void solveGarlandData(data);
   refreshMiniGame();
  }
 }
 // Passive read of responses to requests Torn itself makes during the active game.
 // No extra requests, automated clicks, or changing game responses.
 const recentPrizeEvents=new Map();
 function capturePrizeResponse(url,data){
  if(!accountValid(accountId)||!identity||!active()||!data||typeof data!=='object')return;
  let responseSeq=0;
  function addPrize(prize,origin){
   if(!prize||typeof prize!=='object'||prize.category!=='tornItems')return;
   const itemId=String(prize.type??prize.id??prize.itemId??'');
   if(!/^\d{1,8}$/.test(itemId))return;
   const cat=itemCatalog[itemId];
   const name=String(prize.name||cat?.name||('Item #'+itemId)).slice(0,100);
   const qtyRaw=Number(prize.amount??prize.quantity??prize.qty??1),qty=Number.isInteger(qtyRaw)&&qtyRaw>0&&qtyRaw<=9999?qtyRaw:1;
   const kind=/openChest/i.test(origin)?'Combination chest':/miniGameAction/i.test(origin)?'Other reward':'Mystery gift';
   const eventKey=[accountId,origin,itemId,qty,JSON.stringify(data).slice(0,250),responseSeq++].join('|');
   // Suppress duplicate interception or UI notification of this same response.
   if(recentPrizeEvents.has(eventKey)&&Date.now()-recentPrizeEvents.get(eventKey)<1500)return;
   recentPrizeEvents.set(eventKey,Date.now());
   for(const [key,t] of recentPrizeEvents)if(Date.now()-t>10000)recentPrizeEvents.delete(key);
   if(uniqueEntry(kind,name,qty,0,'response:'+Date.now()+':'+eventKey,itemId))recentResponseRewards.set(name.toLowerCase(),Date.now());
  }
  const map=data.mapData;
  const trigger=map?.trigger;
  if(trigger?.item&&/you find/i.test(String(trigger.message||''))){
   const url=String(trigger.item?.image?.url||'');
   const match=url.match(/\/images\/items\/(\d+)\//);
   if(match)addPrize({category:'tornItems',type:match[1],name:trigger.item?.name},'trigger');
  }
  if(Array.isArray(map?.cellEvent?.prizes))for(const prize of map.cellEvent.prizes)addPrize(prize,'cellEvent');
  if(Array.isArray(data.prizes))for(const prize of data.prizes)addPrize(prize,url);
 }
 responseHandler=(args,responsePromise)=>{
  if(!active())return;
  let requestUrl='';const first=args[0];
  requestUrl=typeof first==='string'?first:(first?.url||'');
  const submittedChest=/christmas_town\.php\?q=openChest(?:&|$)/i.test(requestUrl)?nativePending:null;
  if(submittedChest&&!submittedChest.record.guess.every(Number.isInteger)){
   const confirmedDigits=readSubmittedChestDigits(args[1]?.body);
   if(confirmedDigits){submittedChest.record.guess=confirmedDigits;updateChest();}
  }
  if(/christmas_town\.php\?q=/.test(requestUrl)&&responsePromise&&typeof responsePromise.then==='function'){
   responsePromise.then(response=>{
    if(active()&&response?.ok&&typeof response.clone==='function')response.clone().json().then(data=>{
     if(active()){
      if(submittedChest&&data?.status==='success')safeTask('Chest response',()=>markChestUnlocked(submittedChest));
      safeTask('Minigame response',()=>acceptGameResponse(requestUrl,data,args[1]));
      safeTask('Inventory response',()=>capturePrizeResponse(requestUrl,data));
     }
    }).catch(()=>{});
   }).catch(()=>{});
  }
 };
 installResponseObserver();
 function refreshTownFeatures(){
  safeTask('Hints placement',syncHelperSlot);
  if(!active()){releaseDirection();finishDpadDrag();if(!onRoute()||document.hidden)joystick.style.display='none';return;}
  safeTask('Map appearance',updateTownAppearance);
  safeTask('Minigames',refreshMiniGame);
  safeTask('NPC rings',markNPCs);
  if(panel.classList.contains('ct-town-open')){
   safeTask('Bonus indicators',syncOrnaments);
  }
 }
 const townTimer=setInterval(refreshTownFeatures,650);
 window.addEventListener('pagehide',()=>{releaseDirection();joystick.style.display='none';});
 runtime.phase='ready';runtime.ready=true;
 recoverPanel=()=>{if(!onRoute())return;mountPanel();safeTask('Compass',scan);safeTask('Town tools',refreshTownFeatures);updateDiagnostics();
  if(panel.isConnected&&isDrawn(panel)){if(bootNotice)bootNotice.remove();bootNotice=null;}
  else if(!document.hidden)showBootNotice('Christmas Town Item Compass '+VERSION+' is running but the inline panel is not visible. Screenshot this message for diagnosis.');
 };
 safeTask('Panel recovery',recoverPanel);
 }
 return {start:start};
 } // createChristmasTownEngine
})();
