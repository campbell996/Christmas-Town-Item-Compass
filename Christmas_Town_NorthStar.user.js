// ==UserScript==
// @name         Christmas Town NorthStar
// @namespace    BFTD.ChristmasTownItemCompass
// @version      2.3.3
// @description  Christmas Town item compass, inventory, alerts and inline puzzle hints.
// @author       Evil_Panda_420
// @match        https://www.torn.com/*
// @match        https://torn.com/*
// @grant        GM_xmlhttpRequest
// @connect      api.torn.com
// @connect      raw.githubusercontent.com
// ==/UserScript==
(function christmasTownLauncher() {
 'use strict';
 // Independent native launcher. This stage needs only the document and timers:
 // no GM/PDA bridge, game data, feature state, CSS, storage or network.
 var VERSION='2.3.3',ID='bftd-ct-v1747',STORE='bftd-ct-inline-v110';
 var runtimeKey='__BFTD_CT_COMPASS_V175__',launcherKey=runtimeKey+'_LAUNCHER';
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
  var next=panel.nextElementSibling;
  var adjacent=next===point.anchor||(next&&next.id===ID+'-hints-panel'&&next.nextElementSibling===point.anchor);
  if(panel.parentElement!==point.host||(point.anchor!==panel&&!adjacent))point.host.insertBefore(panel,point.anchor||null);
  return true;
 }
 function ensureLauncher(){
  if(!routeMatches()||!document.body)return null;
  if(!state.panel){
   var panel=document.getElementById(ID+'-panel')||document.createElement('section');
   panel.id=ID+'-panel';panel.setAttribute('data-northstar-version',VERSION);panel.setAttribute('aria-label','Christmas Town NorthStar settings');
   panel.style.cssText='display:block!important;visibility:visible!important;opacity:1!important;box-sizing:border-box;width:100%;max-width:100%;min-width:0;position:relative;clear:both;flex-shrink:0;margin:6px 0 9px;padding:8px 10px;background:#1b2630;border:1px solid #536d7c;border-radius:7px;color:#e8f4fb;font:12px Arial,sans-serif';
   panel.textContent='Christmas Town NorthStar v'+VERSION+' — loading…';state.panel=panel;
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
  if(state.failed)statusBanner('Christmas Town NorthStar v'+VERSION+' — '+state.phase+' · Screenshot this message.');
  else removeNode(state.notice);
 }
 function fail(error){
  state.failed=true;state.phase='startup failed: '+diagnosticError(error);
  try{if(state.panel)state.panel.textContent='Christmas Town NorthStar v'+VERSION+' — '+state.phase;syncStatus();}catch(_){}
  try{console.warn('[Christmas Town NorthStar]',state.phase);}catch(_){}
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
  var prior=state.panel,oldHost=prior&&prior.parentElement,oldNext=prior&&prior.nextElementSibling,wasConnected=prior&&prior.isConnected;
  if(!ensureLauncher())return;
  if(state.engine&&!state.failed){
   if(!wasConnected||oldHost!==state.panel.parentElement||oldNext!==state.panel.nextElementSibling)state.engine.start();
   var runtime=window[runtimeKey];if(runtime&&runtime.ready)state.phase='ready';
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
    var panel=state.panel;
    if(!panel||!panel.isConnected){scheduleLauncherSync();return;}
    var root=gameRoot(),wrap=root&&root.querySelector('#ct-wrap,.ct-wrap'),host=panel.parentElement;
    // Native map paint and our own panel contents are not navigation changes.
    var relevant=records.some(function(r){return r.target===host||r.target===root||r.target===wrap||(!root||!root.contains(r.target))&&!panel.contains(r.target)&&!(r.target.closest&&r.target.closest('#'+ID+'-hints-panel'));});
    if(!relevant)return;
    var point=nativePanelPoint();if(!point){scheduleLauncherSync();return;}
    var next=panel.nextElementSibling,adjacent=next===point.anchor||(next&&next.id===ID+'-hints-panel'&&next.nextElementSibling===point.anchor);
    if(host!==point.host||(point.anchor!==panel&&!adjacent)){scheduleLauncherSync();return;}
   });
   state.observer.observe(target,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden','aria-hidden']});state.target=target;
  }catch(_){state.observer=null;state.target=null;}
 }
 // Store only decoded, publicly visible item pixels. No network or API keys.
 const ART_STORE='northstar-native-item-art-v1',ART_LIMIT=650000,ART_COUNT=160;
 let artRaw=null,artCache={},artQueued=false,artLastInput=Date.now(),artBlurred=false;
 function itemArtId(raw){
  try{const u=new URL(String(raw||''),'https://www.torn.com/');if(u.protocol!=='https:'||!['www.torn.com','torn.com','staticfiles.torn.com'].includes(u.hostname)||u.username||u.password||u.port)return '';const m=u.pathname.match(/^\/images\/items\/(\d{1,8})\/[a-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$/i);return m&&Number(m[1])>0?m[1]:'';}catch(_){return '';}
 }
 function safeArtData(data){return typeof data==='string'&&data.length<=45000&&/^data:image\/(?:png|webp|jpeg);base64,[a-z0-9+/=]+$/i.test(data);}
 function readItemArt(){
  try{const raw=localStorage.getItem(ART_STORE)||'';if(raw===artRaw)return artCache;const incoming=JSON.parse(raw||'{}'),clean={};for(const [id,data] of Object.entries(incoming||{}).slice(-ART_COUNT)){if(/^\d{1,8}$/.test(id)&&safeArtData(data))clean[id]=data;}artCache={...artCache,...clean};artRaw=raw;}catch(_){}return artCache;
 }
 function cachedItemArt(id){return readItemArt()[String(id)]||'';}
 function storeItemArt(){
  const keys=Object.keys(artCache);while(keys.length>ART_COUNT)delete artCache[keys.shift()];
  let encoded=JSON.stringify(artCache);while(encoded.length>ART_LIMIT&&keys.length){delete artCache[keys.shift()];encoded=JSON.stringify(artCache);}
  try{localStorage.setItem(ART_STORE,encoded);artRaw=encoded;}catch(_){} // memory fallback; never delete reward/key data
 }
 function itemArtRoute(){
  const loc=tornPageLocation();if(!loc)return false;const p=String(loc.pathname||'');
  return routeMatches()||/^\/item\.php$/i.test(p)||(/^\/page\.php$/i.test(p)&&new URLSearchParams(loc.search||'').get('sid')==='ItemMarket')||!!itemArtId(loc.href);
 }
 function itemArtActive(){
  if(!itemArtRoute()||document.hidden||document.visibilityState==='hidden'||Date.now()-artLastInput>60000||artBlurred)return false;
  return !!document.hasFocus?.()||isMobileOrPdaView()&&Date.now()-artLastInput<15000;
 }
 function rememberItemArt(img,id){
  if(!img||!img.complete||!img.naturalWidth||!img.naturalHeight||img.naturalWidth>1024||img.naturalHeight>1024||itemArtId(img.currentSrc||img.src)!==String(id))return '';
  try{const canvas=document.createElement('canvas'),scale=Math.min(1,96/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.9);if(safeArtData(data)){artCache[id]=data;return data;}}catch(_){}
  return '';
 }
 function captureVisibleItemArt(){
  if(!itemArtActive())return false;readItemArt();let changed=false;
  for(const img of document.images||[]){
   const id=itemArtId(img.currentSrc||img.src);if(!id||artCache[id]||!img.complete||!img.naturalWidth||!img.naturalHeight||img.naturalWidth>1024||img.naturalHeight>1024||img.closest?.('#'+ID+'-panel'))continue;
   if(!isVisible(img))continue;
   const r=img.getBoundingClientRect();if(r.bottom<=0||r.right<=0||r.top>=window.innerHeight||r.left>=window.innerWidth)continue;
   if(rememberItemArt(img,id))changed=true;
  }
  if(changed)storeItemArt();return changed;
 }
 function queueItemArt(){
  if(!itemArtActive()||artQueued)return;artQueued=true;setTimeout(()=>{artQueued=false;if(captureVisibleItemArt())try{state.engine?.refreshArtwork?.();}catch(_){}},100);
 }
 function itemArtInput(e){if(!e.isTrusted||!itemArtRoute())return;artLastInput=Date.now();artBlurred=false;queueItemArt();}
 document.addEventListener('load',e=>{if(itemArtId(e.target?.currentSrc||e.target?.src))queueItemArt();},true);
 for(const event of ['pointerdown','touchstart','keydown','scroll'])document.addEventListener(event,itemArtInput,{capture:true,passive:true});
 window.addEventListener('blur',()=>{artBlurred=true;});
 window.addEventListener('focus',()=>{artBlurred=false;artLastInput=Date.now();queueItemArt();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueItemArt();});
 window.addEventListener('pageshow',queueItemArt);
 function onReady(){installLauncherNavObserver();syncLauncherButtonVisibility();queueItemArt();}
 try{console.info('[Christmas Town NorthStar] v'+VERSION+' injected');}catch(_){}
 installLauncherNavObserver();
 syncLauncherButtonVisibility();
 queueItemArt();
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
 let isPDA=!!detectPDA(),lastPDAInteraction=0,focusRevoked=false,lastTrustedActivity=Date.now(),started=false,bootNotice=null,diagnosticsNode=null;
 let recoverPanel=null,refreshArtwork=()=>{};
 const onRoute=()=>routeMatches();
 const defer=fn=>Promise.resolve().then(fn);
 const fromEntries=entries=>{const result={};for(const pair of entries)Object.defineProperty(result,pair[0],{value:pair[1],writable:true,enumerable:true,configurable:true});return result;};
 const clearChildren=el=>{while(el.firstChild)el.removeChild(el.firstChild);};
 function updateDiagnostics(){
  if(!diagnosticsNode)return;
  const summary=['Version: '+VERSION,'Runtime: '+(isPDA?'Torn PDA':'Browser'),'Startup: '+runtime.phase,'Page visible: '+(!document.hidden&&!runtime.suspended),'Browser focus: '+(typeof document.hasFocus==='function'&&document.hasFocus()),'Map mounted: '+!!document.querySelector('#christmastownroot'),'Item layer: '+!!document.querySelector('.items-layer'),'Inventory identity: '+(document.querySelector('#torn-user')?'present':'not detected'),'Network transport: '+(typeof PDA_httpGet==='function'?'PDA HTTP':typeof GM_xmlhttpRequest==='function'?'GM HTTP':'browser fetch')];
  if(runtime.versionNotice)summary.push('Update check: '+runtime.versionNotice);
  if(runtime.minigame)summary.push('Minigame: '+runtime.minigame);
  if(runtime.minigame?.startsWith('garland')&&runtime.garlandStatus)summary.push('Garland board: '+runtime.garlandStatus);
  if(runtime.minigameClue)summary.push('Detected clue: '+runtime.minigameClue);
  if(runtime.chestClue)summary.push('Chest feedback: '+runtime.chestClue);
  for(const [name,info] of Object.entries(runtime.issues))summary.push(name+': '+info);
  diagnosticsNode.value=summary.join('\n');
 }
 function reportIssue(name,error){
  const description=String(error&&error.message||error||'Unknown error').replace(/https?:\/\/[^\s]+/g,'[URL]').slice(0,160);
  if(runtime.issues[name]!==description){runtime.issues[name]=description;try{console.warn('[Christmas Town NorthStar]',name,description);}catch(_){}}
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
   try{
    const url=typeof args[0]==='string'?args[0]:args[0]?.url||'';
    if(responseHandler&&/christmas_town\.php\?q=/i.test(url))safeTask('Game response bridge',()=>responseHandler(args,responsePromise));
   }catch(_){} // A monitoring failure must never escape into the native caller.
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
  catch(error){runtime.phase='startup error';reportIssue('Startup',error);const p=ensureLauncher();if(p)p.textContent='Christmas Town NorthStar '+VERSION+' — startup failed: '+runtime.issues.Startup;showBootNotice('Christmas Town NorthStar '+VERSION+' could not finish loading: '+runtime.issues.Startup+' · Screenshot this message and send it to the script author.');}
 }
 // The visible shell is already mounted; bridge setup is optional.
 safeTask('Game response bridge',installResponseObserver);
 function initialize(){
 // Coalesce expensive visual samples and let the browser choose idle time.
 // No forced deadline: native frame/input work takes precedence.
 const queuedVisualWork=new Set();
 function idleVisual(name,fn){
  if(queuedVisualWork.has(name))return;
  if(typeof window.requestIdleCallback!=='function'){safeTask(name,fn);return;}
  queuedVisualWork.add(name);
  window.requestIdleCallback(()=>{queuedVisualWork.delete(name);if(active())safeTask(name,fn);});
 }
 const trackPDAInteraction=e=>{
  if(!e.isTrusted||document.hidden||document.visibilityState==='hidden'||runtime.suspended||!onRoute())return;
  isPDA=isPDA||detectPDA();
  const now=Date.now(),wasIdle=focusRevoked||now-lastTrustedActivity>=60000||!lastPDAInteraction;
  if(!isPDA&&typeof document.hasFocus==='function'&&!document.hasFocus())return;
  focusRevoked=false;lastTrustedActivity=now;lastPDAInteraction=now;
  if(wasIdle&&runtime.ready)defer(()=>{watchFastRingRoot(true);idleVisual('Compass',scan);idleVisual('NPC rings',markNPCs);idleVisual('Chest',updateAutoChest);idleVisual('Minigames',refreshMiniGame);safeTask('Prices',maybeRefreshCatalog);safeTask('Account',refreshIdentity);tryPageLoadLogSync();});
 };
 for(const event of ['pointerdown','pointerup','touchstart','touchmove','touchend','keydown','click','wheel'])document.addEventListener(event,trackPDAInteraction,{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){lastPDAInteraction=0;focusRevoked=true;runtime.suspended=true;}else{runtime.suspended=false;if(runtime.ready)safeTask('Panel',mountPanel);}});
 window.addEventListener('blur',()=>{focusRevoked=true;lastPDAInteraction=0;});
 window.addEventListener('focus',()=>{focusRevoked=false;lastTrustedActivity=Date.now();});
 window.addEventListener('pagehide',()=>{lastPDAInteraction=0;focusRevoked=true;runtime.suspended=true;});
 window.addEventListener('pageshow',()=>{runtime.suspended=false;if(runtime.ready){safeTask('Panel',mountPanel);safeTask('Compass',scan);}});
 const defs={
  gift:['Mystery gift','#05ff00'],bronzeChest:['Bronze chest','#fb7601'],
  silverChest:['Silver chest','#c0c0c0'],goldChest:['Gold chest','#fbd700'],
  comboChest:['Combination chest','#fc01ac'],bronzeKey:['Bronze key','#f99901'],
  silverKey:['Silver key','#ffffff'],goldKey:['Gold key','#f9ff01']
 };
 const keys=Object.keys(defs);
 const defaultItemSounds={gift:'sparkle',bronzeChest:'treasure',silverChest:'bubble',goldChest:'beacon',comboChest:'sci-fi',bronzeKey:'triple',silverKey:'wood',goldKey:'coin'};
 const defaults={colors:fromEntries(keys.map(k=>[k,defs[k][1]])),filters:{gift:true,bronzeChest:true,silverChest:true,goldChest:true,comboChest:true,bronzeKey:true,silverKey:true,goldKey:true},ringSize:5,showCompass:true,showRings:true,soundEnabled:true,soundVolume:100,ringGlowEnabled:true,ringGlowIntensity:100,soundPreset:"classic",itemSounds:{...defaultItemSounds},open:false};
 let stored={};try{stored=JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){ }
 const oldDefaultColors={gift:'#ff63c3',bronzeChest:'#d68b46',silverChest:'#d7e3f3',goldChest:'#ffd044',comboChest:'#a578ff',bronzeKey:'#ff965b',silverKey:'#7ec4ef',goldKey:'#ffef72'};
 const migratedColors={...stored.colors};
 if(!stored.screenshotColorDefaultsApplied){for(const key of keys){if(!migratedColors[key]||migratedColors[key].toLowerCase()===oldDefaultColors[key])migratedColors[key]=defs[key][1];}}
 const previousScreenshotColors={"gift": "#06ff00", "bronzeChest": "#fd7501", "silverChest": "#393738", "goldChest": "#fed600", "comboChest": "#fd00ae", "bronzeKey": "#fe9601", "silverKey": "#7a7778", "goldKey": "#faff01"};
 if(!stored.highlightDefaults157){for(const key of keys){if(typeof migratedColors[key]==='string'&&migratedColors[key].toLowerCase()===previousScreenshotColors[key])migratedColors[key]=defs[key][1];}}
 // Migrate only the previous silver defaults; preserve all other saved selections.
 if(!stored.silverDefaults230Visual){for(const [key,old] of [['silverChest','#383838'],['silverKey','#7a7776']]){if(typeof migratedColors[key]==='string'&&migratedColors[key].toLowerCase()===old)migratedColors[key]=defs[key][1];}}
 delete migratedColors.compass;
 // Classic ding was the previous default; non-default selections remain untouched.
 const migratedSounds=fromEntries(keys.map(key=>{
  const saved=stored.itemSounds&&stored.itemSounds[key];
  if(typeof saved==='string'&&(stored.soundDefaults158||saved!=='classic'))return [key,saved];
  if(!saved&&typeof stored.soundPreset==='string'&&stored.soundPreset!=='classic')return [key,stored.soundPreset];
  return [key,defaultItemSounds[key]];
 }));
 const settings={...defaults,...stored,colors:{...defaults.colors,...migratedColors},filters:{...defaults.filters,...(stored.filters||{})},itemSounds:migratedSounds,soundDefaults158:true,screenshotColorDefaultsApplied:true,highlightDefaults157:true,silverDefaults230Visual:true};
 settings.showCompass=typeof stored.showCompass==="boolean"?stored.showCompass:stored.enabled!==false;
 settings.showRings=typeof stored.showRings==="boolean"?stored.showRings:stored.enabled!==false;
 settings.ringGlowEnabled=typeof stored.ringGlowEnabled==='boolean'?stored.ringGlowEnabled:true;
 settings.ringGlowIntensity=typeof stored.ringGlowIntensity==='number'&&Number.isFinite(stored.ringGlowIntensity)?Math.round(Math.max(0,Math.min(100,stored.ringGlowIntensity))):100;
 // Upgrade the previous default once; retain disabled glow and all non-default choices.
 if(!stored.ringGlowDefaults232&&settings.ringGlowEnabled&&stored.ringGlowIntensity===50)settings.ringGlowIntensity=100;
 settings.ringGlowDefaults232=true;
 delete settings.enabled;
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
 #${ID}-panel #${ID}-version-update[hidden]{display:none!important}
 #${ID}-panel #${ID}-version-update{border-color:var(--ct-theme-accent,#8bddff);font-weight:700;white-space:normal}
 #${ID}-panel .northstar-version{font-size:10px;font-weight:normal;opacity:.78;white-space:nowrap;flex:none}
 #${ID}-panel .bftd-top strong{font-size:15px;white-space:nowrap;flex:1 1 auto;display:flex;align-items:center;gap:7px;min-width:0}
 #${ID}-panel .northstar-logo{display:block;width:44px;height:44px;object-fit:contain;flex:0 0 44px;pointer-events:none}
 @media(max-width:600px){#${ID}-panel .northstar-logo{width:36px;height:36px;flex-basis:36px}#${ID}-panel .bftd-top strong{font-size:14px}}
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
 #${ID}-panel .cti-cards{display:grid;grid-template-columns:minmax(0,1fr);gap:7px;margin:9px 0;width:100%;min-width:0;box-sizing:border-box;container-type:inline-size}
 #${ID}-panel .cti-summary-primary,#${ID}-panel .cti-market-summary,#${ID}-panel .cti-currency-summary{display:grid;gap:7px;min-width:0;width:100%;grid-template-columns:repeat(3,minmax(0,1fr))}
 #${ID}-panel .cti-summary-primary[data-has-tests]{grid-template-columns:repeat(4,minmax(0,1fr))}
 #${ID}-panel .cti-market-summary{grid-template-columns:repeat(2,minmax(0,1fr))}
 #${ID}-panel .cti-cards .cti-card{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;box-sizing:border-box;min-width:0;min-height:70px;line-height:1.3;overflow-wrap:anywhere;padding:8px;font-size:12px}
 #${ID}-panel .cti-cards .cti-card b{font-size:16px;line-height:1.2;overflow-wrap:anywhere;max-width:100%;margin:0}
 #${ID}-panel .cti-cards .cti-card small{max-width:100%;text-align:center}
 @media(max-width:600px){#${ID}-panel .cti-cards .cti-card{padding:6px;font-size:11px}#${ID}-panel .cti-summary-primary[data-has-tests]{grid-template-columns:repeat(2,minmax(0,1fr))}}
 @container (max-width:550px){#${ID}-panel .cti-cards .cti-card{padding:6px;font-size:11px}#${ID}-panel .cti-summary-primary[data-has-tests]{grid-template-columns:repeat(2,minmax(0,1fr))}}
 #${ID}-panel .cti-card{border:1px solid var(--ct-theme-border,#466378);border-radius:6px;background:var(--ct-theme-surface,#263b49);padding:9px}
 #${ID}-panel .cti-card b{font-size:17px;display:block;margin-top:4px}
 #${ID}-panel .cti-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0}
 #${ID}-panel .cti-controls input,#${ID}-panel .cti-controls select{max-width:230px;min-width:75px;background:var(--ct-theme-field,#253c4b);color:var(--ct-theme-text,#eff);border:1px solid var(--ct-theme-border,#547187);padding:6px;border-radius:5px}
 #${ID}-panel .cti-controls input[type=number]{width:95px}
 #${ID}-panel .cti-table-wrap{overflow:auto;max-height:320px;border:1px solid var(--ct-theme-border,#425c6c);border-radius:5px}
 #${ID}-panel .cti-table{border-collapse:collapse;width:100%;min-width:600px;font-size:12px}
 #${ID}-panel .cti-table th,#${ID}-panel .cti-table td{padding:7px 8px;text-align:left;border-bottom:1px solid var(--ct-theme-border,#405463);color:var(--ct-theme-text,#e6f0f5)}
 #${ID}-panel .cti-inventory-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}
 #${ID}-panel .cti-inventory-toolbar strong{margin-right:auto}
 #${ID}-panel .cti-finds-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;align-items:stretch}
 #${ID}-panel .cti-find-card{display:flex;flex-direction:column;min-width:0;gap:7px;overflow:hidden;padding:9px;border:1px solid var(--ct-theme-border,#466378);border-radius:8px;background:var(--ct-theme-surface,#263b49);color:var(--ct-theme-text,#e6f0f5)}
 #${ID}-panel .cti-find-image{position:relative;display:flex;justify-content:center;align-items:center;min-height:76px;background:var(--ct-theme-field,#253c4b);border-radius:5px}
 #${ID}-panel .cti-find-image img{width:76px!important;height:76px!important;max-width:100%;object-fit:contain}
 #${ID}-panel .cti-ornament-bonus{font-weight:700;color:var(--ct-theme-text,#e6f0f5);overflow-wrap:anywhere;font-size:12px}
 #${ID}-panel #${ID}-ornament-status{margin:6px 0}
 #${ID}-panel #${ID}-ornament-bonuses{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 #${ID}-panel .cti-find-count{position:absolute;bottom:3px;right:4px;background:var(--ct-theme-panel,#1c2a35);color:var(--ct-theme-text,#e6f0f5);border:1px solid var(--ct-theme-border,#466378);padding:2px 5px;border-radius:4px;font-weight:bold}
 #${ID}-panel .cti-find-name{overflow-wrap:anywhere;font-size:13px;line-height:1.25}
 #${ID}-panel .cti-find-id{font-size:.9em;font-weight:400;opacity:.82;white-space:nowrap}
 #${ID}-panel a.cti-find-id{color:inherit;text-decoration:underline;text-underline-offset:2px;cursor:pointer;opacity:1}
 #${ID}-panel .cti-find-prices{margin-top:auto;display:grid;gap:3px;overflow-wrap:anywhere;font-size:11px}
 #${ID}-panel .cti-find-prices span{display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px}
 #${ID}-panel .cti-empty{grid-column:1/-1;padding:18px;text-align:center}
 #${ID}-panel .cti-log-refresh{border:1px solid var(--ct-theme-border,#466378);padding:10px;border-radius:6px;margin:8px 0}
 #${ID}-panel .cti-log-refresh label{display:flex;flex-wrap:wrap;gap:6px;margin:7px 0;align-items:center}
 #${ID}-panel .cti-log-refresh input{max-width:100%;box-sizing:border-box}
 #${ID}-panel .cti-create-key{display:inline-flex;align-items:center;justify-content:center;min-height:32px;box-sizing:border-box;font:inherit;font-weight:600;cursor:pointer;border:1px solid var(--ct-theme-border,#547187);border-radius:5px;color:var(--ct-theme-text,#ecf7ff);background:var(--ct-theme-button,#2b4456);padding:5px 9px;text-decoration:none;margin:2px 0 6px}
 #${ID}-panel .cti-create-key:hover,#${ID}-panel .cti-create-key:focus-visible{outline:2px solid var(--ct-theme-accent,#78b7e5);outline-offset:1px;text-decoration:none}
 #${ID}-panel .cti-log-refresh summary{cursor:pointer;font-weight:700;user-select:none}
 #${ID}-panel .cti-log-refresh[open] summary{margin-bottom:7px}
 #${ID}-panel .cti-log-refresh summary span{font-weight:normal;margin-left:7px}
 @media(max-width:480px){#${ID}-panel .cti-finds-grid{gap:4px}#${ID}-panel .cti-find-card{padding:5px;gap:4px}#${ID}-panel .cti-find-name{font-size:11px}#${ID}-panel .cti-find-prices span{display:block}}
 #${ID}-panel .cti-table th{position:sticky;top:0;background:var(--ct-theme-surface,#263b49)}
 #${ID}-panel .cti-muted{color:var(--ct-theme-muted,#b7d0dc);font-size:11px;line-height:1.5}
 #${ID}-panel .cti-alert{margin:7px 0;font-size:12px;color:#bfe7bf}
 #${ID}-panel .cti-alert[data-error=true]{color:#ffc6c6}
 #${ID}-panel .cti-heading{display:block;margin:12px 0 5px}
 #${ID}-panel .cti-export-zone{border-top:1px solid var(--ct-theme-border,#445b69);padding-top:12px;margin-top:12px;display:flex;align-items:center;gap:9px}
 #${ID}-panel .bftd-note{color:var(--ct-theme-muted,#afc4cf);margin:9px 0 0;line-height:1.4}
 #${ID}-compass{position:absolute;left:5px;top:4px;z-index:10002;pointer-events:none;width:43px;height:43px;display:none;align-items:center;justify-content:center;border:2px solid var(--bftd-compass-color,#ffffff);border-radius:50%;background:transparent;box-shadow:none;color:var(--bftd-compass-color,#ffffff)}
 #${ID}-compass .bftd-needle{display:block;width:28px;height:28px;transform:rotate(0deg);transition:none}
 #${ID}-compass svg{display:block;width:100%;height:100%}
 /* Reuse the header artwork and its responsive dimensions while searching.
    Keep the original compass overlay footprint and never rotate the logo. */
 #${ID}-compass .bftd-search-logo{display:none;width:44px;height:44px;object-fit:contain;flex:0 0 44px;pointer-events:none}
 #${ID}-compass[data-compass-state="searching"]{border-color:transparent;background:transparent;box-shadow:none}
 #${ID}-compass[data-compass-state="searching"] .bftd-search-logo{display:block}
 #${ID}-compass[data-compass-state="searching"] .bftd-needle{display:none}
 @media(max-width:600px){#${ID}-compass .bftd-search-logo{width:36px;height:36px;flex-basis:36px}}
 /* Labels remain upright and inside the compass; the original arrow alone rotates. */
 #${ID}-compass .bftd-compass-label{display:none;max-width:50px;flex:none;text-align:center;font:700 10px/11px Arial,sans-serif;white-space:normal;overflow-wrap:normal;color:var(--bftd-compass-color,#ffffff);text-shadow:none;pointer-events:none}
 #${ID}-compass[data-target-labels="true"]{width:66px;height:66px;box-sizing:border-box;flex-direction:column;gap:1px}
 #${ID}-compass[data-target-labels="true"] .bftd-search-logo{width:64px;height:64px;flex-basis:64px}
 #${ID}-compass[data-target-labels="true"][data-compass-state="target"] .bftd-needle{width:26px;height:26px;flex:none}
 #${ID}-compass[data-target-labels="true"][data-compass-state="target"] .bftd-compass-label:not(:empty){display:block}
 .items-layer .ct-item[data-bftd-ct-type]{--bftd-item-color:#ff63c3;--bftd-ring-offset:5px;}
 .items-layer .ct-item[data-bftd-ct-type]:not([data-bftd-ct-ring-hidden])::after,#christmastownroot .ct-user[data-bftd-npc-type] [data-bftd-npc-ring]{display:block!important;position:absolute!important;box-sizing:border-box!important;border:3px solid var(--bftd-item-color)!important;border-radius:50%!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-blur,12px) var(--bftd-ring-glow-spread,3px) var(--bftd-ring-glow-override,var(--bftd-item-color)),inset 0 0 var(--bftd-ring-glow-inner,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important;opacity:1!important;pointer-events:none!important;animation:none!important;transition:none!important;z-index:3!important}
 .items-layer .ct-item[data-bftd-ct-type]:not([data-bftd-ct-ring-hidden])::after{content:""!important;inset:calc(-1 * var(--bftd-ring-offset))!important;transform:none!important}
 .items-layer .ct-item:is([data-bftd-ct-type="silverKey"],[data-bftd-ct-type="goldKey"],[data-bftd-ct-type="bronzeKey"]):not([data-bftd-ct-ring-hidden]){overflow:visible!important}
 .items-layer .ct-item:is([data-bftd-ct-type="silverKey"],[data-bftd-ct-type="goldKey"],[data-bftd-ct-type="bronzeKey"]):not([data-bftd-ct-ring-hidden])::after{box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-blur,12px) var(--bftd-ring-glow-key-spread,6px) var(--bftd-ring-glow-override,var(--bftd-item-color)),inset 0 0 var(--bftd-ring-glow-inner,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}
 #christmastownroot .ct-user[data-bftd-npc-type]{overflow:visible!important}
 #christmastownroot .ct-user[data-bftd-npc-position]{outline:3px solid var(--bftd-npc-color,#fff)!important;outline-offset:var(--bftd-ring-offset,5px)!important;filter:drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000) drop-shadow(0 -1px 0 #000) drop-shadow(0 0 var(--bftd-ring-glow-static,6px) var(--bftd-ring-glow-override,var(--bftd-npc-color,#fff)))!important}
 #christmastownroot .ct-user[data-bftd-npc-position] [data-bftd-npc-ring]{display:none!important}
 #christmastownroot .ct-user[data-bftd-npc-type] [data-bftd-npc-ring]{left:var(--bftd-npc-x,50%)!important;top:var(--bftd-npc-y,50%)!important;right:auto!important;bottom:auto!important;width:calc(var(--bftd-npc-width,30px) + 2 * var(--bftd-ring-offset,5px))!important;height:calc(var(--bftd-npc-height,30px) + 2 * var(--bftd-ring-offset,5px))!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;transform:translate(-50%,-50%)!important;background:none!important}
 .items-layer .ct-item[data-bftd-ct-nearest="true"]:not([data-bftd-ct-ring-hidden])::after{border-width:4px!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-nearest-blur,20px) var(--bftd-ring-glow-key-spread,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}

 [data-bftd-front-ring-layer]{position:absolute!important;inset:0!important;z-index:10001!important;pointer-events:none!important;overflow:visible!important;background:none!important;border:0!important;padding:0!important;margin:0!important}
 [data-bftd-front-ring-layer="viewport"]{overflow:hidden!important}
 [data-bftd-front-ring]{position:absolute!important;display:block!important;box-sizing:border-box!important;transform:translate(-50%,-50%)!important;border:3px solid var(--bftd-item-color)!important;border-radius:50%!important;background:none!important;pointer-events:none!important;animation:none!important;transition:none!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-blur,12px) var(--bftd-ring-glow-spread,3px) var(--bftd-ring-glow-override,var(--bftd-item-color)),inset 0 0 var(--bftd-ring-glow-inner,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}
 [data-bftd-front-ring][data-key="true"]{box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-blur,12px) var(--bftd-ring-glow-key-spread,6px) var(--bftd-ring-glow-override,var(--bftd-item-color)),inset 0 0 var(--bftd-ring-glow-inner,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}
 [data-bftd-front-ring][data-nearest="true"],[data-bftd-front-ring][data-nearest="true"][data-key="true"]{border-width:4px!important;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-nearest-blur,20px) var(--bftd-ring-glow-key-spread,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}
 .items-layer .ct-item[data-bftd-ct-type][data-bftd-ring-projected]:not([data-bftd-ct-ring-hidden])::after{display:none!important}
 #christmastownroot .ct-user[data-bftd-ring-projected] [data-bftd-npc-ring]{display:none!important}
 #christmastownroot .ct-user[data-bftd-npc-position][data-bftd-ring-projected]{outline:none!important;filter:none!important}
 .items-layer .ct-item:is([data-bftd-ct-type="silverKey"],[data-bftd-ct-type="goldKey"],[data-bftd-ct-type="bronzeKey"])[data-bftd-ct-nearest="true"]:not([data-bftd-ct-ring-hidden])::after{box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000,0 0 var(--bftd-ring-glow-nearest-blur,20px) var(--bftd-ring-glow-key-spread,6px) var(--bftd-ring-glow-override,var(--bftd-item-color))!important}
 `;
 (document.head||document.documentElement).appendChild(css);
 const panel=ensureLauncher();if(!panel)throw Error('Native page anchor missing');panel.style.cssText='';
 panel.innerHTML=`<div class="bftd-top"><strong class="northstar-brand"><img class="northstar-logo" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGYktHRAAAAAAAAPlDu38AAAAHdElNRQfqDBcDOwBNwUECAAB/hElEQVR42uz9Z7Sm2VXfi/7Wk8Obw86xduXY3dXdVZ2zsoSEAAkJMGCw8XEEc4/PYWCw77WvsbExOIIBg0BIKKvVaqlb6hyqu7qqqyvHnXN495vDk9f5UNwzxr3D17SETIPNf4z98R1jPWv+9gpzzjUn/JX+Sn+lv9Jf6a/0V/or/ZW+a734h7/88S/+q7/9yDs9jndayjs9gL8I+tTP3juecu2/U292f/b//Nix8js9nndS/8sD8Vv/5BNaf3/ubziueet2rfGgnUr/5Bf/9U+r7/S43in9Lw/EeMm4b2hy/Edzg8OaKqSpa8pPVbZrt77T43qn9L80EJ/71R8vua7zc/mhsYHq0lXSui9DrzNR2dz+64//+k+b7/T43glp7/QA/rz05f/0v2vXr85yY5NkQF9Td00U3ZH+7I8pkfdgL0h4/PGXRHN9mZ27hmh44kP1evMLcMfzcEq+02P/85R4pwfwP0p/4298QnlP35pjWtrxVD57Vy6fn0wiL/bb7UgYqXSz2RsqDQwcHNq1vzA9PSufeF1y/voc37+vQs+LMWz3fNpOXu4rmZVeJ46LxWzaNpLg5Kmrb81vxa8K/Nq/+OJM/E5/5/da/1OtEL/1Dx7Vd04Wy8W0+oDvRXc55SM7ZNQ9qtj5ct/ELiVub7A2e4WTr19nZHQAjVgGfkN++/kl4R74SZavvsGJmWe5Z9IHolvqtd6tfrcpDx7ZI8s7jjB7+UrSplC9887h8/msvXDo4J6LS2u1Zx03O/13f+0p753+/u+F/tID8fg/fiDTNz5xwE7ZdxmaOELY2x31OnuWVrZSYU0q5ZEJ+crjT8mDB67G+ZQiZm8s0GjBHSMjDO3Zz6snLlGx7ubhQ3t55vUZXrw+xC2ji4zndbkVRXKjmrCv6zF3+bo8c24JuzRZePPi7MNZM5Z+GPhTE4N/o1zIvfW1X/mBU57vvxgnyZUf/qdP+u/0vHy3+ku5ZTzz/3rEHR4fPpAqFB5S07n7vVi7dfbabKnreWqmNCQz+UKi2wavP/MczVYo+nIqweYMrq2L+cU6t9x1jNvvv5dGu8unvrLBoQ//PA/cPsA/+JVv8MUvfZMPHqzzU0e3icKETqTi1yu0Gw2i9JC8sVxjdMcOOVbU8XstcrmUWF1viEajGx09NLGWcuxXwzB5stnqvfK5r72y/OnX1/9SnUH+UgFx8TN/u784PHifoYqPd/3o2MZmvTwzs6atb1RoNhpUq03Z6kVM9qf42N/4EdzBnbQ3Fgkr86wurAjsPPWFy9xx/CCFsV38/udO8eXFO/n7f+cTDKe7/IP/95O8eW6Gghvyd2+9zJH+DrWO5M1LGxy7Y4q9xx8hUSyZzeXpzp9g/toVHn91mdnVFiP9WXaNFsVAMSuKhUwv5Vo3NE39RiKTr2w2upd++Je+2nun5+/t6C8FEJf+6G/tKI1N/JDhuB+ut7r7r1yYcS9emsNyXCl7Lfbccpi+gs6NK9cxyjulsXEKr9uhvPMw9eUFzKQhXn9zEU/P8N7H9nHkngeobGzxC79xhiuFj4ujt+/n9NNfkdcuX0E1s6AavG/nGj9zT4fVjS7tboAfhrhujh1797Fw7aJcX1lGotG36xCKYWCqijCsFI3qNvVaHUMXSl8xLYs5d0Mm8YkE8YW2Hz37sX/81co7PZ//Pf2FBeI/fCSnvv8nfuxAum/4Q8LIfKSyUTlw/s3z+vxqQ/p+xOhIif6BEr22R6DYVNcXSVkafUNDfPOr32B2YVvGUjLW54hbDw8iogDplMk6CbqZImfE/Pq3Jd+46gjDzeE31lFEItEskIL3H+rx/fvrXJ1v4lgqIkmYmBhga2mJJ0+t040UmTJUvu/9d4sD+0Y48eol9FQe19ZxXZuN9Q22a03iRIrhoi0GCmY7nbZfM0z7t4JEe/r9//AznXd6jv9b+gsHRD+IFz7/tw6WRiZ/1CwNf2RtZXP8jWeeVzeWVpPixD4KI+OI7rqwHYtuL0ai0NpeZubGHO22j2laKDKgmNFY36yzuNGm0Y0Y73MwVIijAENV2Dno8MxCnq9cHxLSyCEMB4QmNTsN21d43551DrgrXF3pYhkapZRBu+XTCxKypSx79kxiumlOvXaGfNoEI0WumEc3LSzTJO3ahHFCs+PjeR7ba0tyfLigjA3ma+mU/e0E5VOtbvziD/3Sl/9CbSV/oYA4+e++z5m85eiPOuXxn1vf8nacfulFsXBjTpZHJhgYHcFyDCorC0LXJIZhIaXATqUolAooImJ5aZ31+VmmRtNg5um0e7h2xFtvnOX0pQ026wEpS2XvaIqUAcLNit+8uI/F3jhi9HbUfB594xKj0TX5A6NniJrrrDcjZlc6pExBJmUz2u8wOZQiUV1uueMQ1co6Fy8sMblzilhCqxeTSIGha7TaHulciVIxzerCtOy0ulQbHYb7UmK4nK5quvZ4kKj/9od++auX3+m5///oL0QQ5xfuH1H+6Dd+5JaJWw7/kqcP/f2Xnjox+NJT35LNdo8d+w+IgZEBoWtC1NaXhKFJNN2kb2SUnYeOoBk2N67c4ImvPsdXnz7F+lad7Y0687Pr5LIWoxNldMtiICfIplQq1S6WpmCqiUhpMYMlwZWNhFBoKK5GYfEZPrh7SwzKZYI4YX69S5zEHN3fx/E7d2OlUzx/ap7zV9fZXF5ivdLkW6fXaLS6uKbKyECeof4Cuq5gOzZx4BH2OmSzaaEqCFPX2K53WNusO3EQ3Gqb6gMffWhf+NBtk3PfeH3mHfdlvOMrxInf+Hhx55FdP54quT81N7899a2vnBZoKsOTA2JgeIjAj+lUV7Asl0ypj7SrYTkmG6ub4vQbl3jhtcvyysI2iVB48Ng4h3cX+NxXz7Kw3uP9909wy74Cf/jVK5RyDvffUmB2egPfS7h1d0oIEtL5HI9f1Xl6bQr0Ao8UL/HwWJu4V5WbLcmb1xtM9WtUO5JmoDIxWeIzL27hh5K0FtCXVki7BsvVEEcTjPe53HVojFuOTFEspKhs1ag1A8IIer0e6VSKYilHrKg8+/TLcqgvI0aHc92Uaz/jB/G/+uS/3Xid3tn/NYG48bm/tbe877ZfimT0wTMvnzSvnF/ATbticHJEEPnYpo7tpLDSKZx0Fse1uX7uLM8+8xqvX1gWi1WPVqRg6Lrsz9q8+/5dXJyp8sLpJfwoYvdomjAIub7cIO+o7CybGHHEreMGGVelL2+QSlmi1jM4s5gQRgrHdqlsLq3hpnWm1z1ZaYbEQmOjBdMVSDsmnpLBdlL4vRZR0GUgb9PoaYRxjC49UqJDf1bjyJ4Bbtk/ynA5iwT8SKMwOMKOPROY6TSvf+NxvNiQy0tr6HFH9BXd66pu/VI10L7yN3/liXfELf6OAHEExNe//YsP5kf3/PPVpa3bX3jyGRIzxUA5JQqFDEkcidW1bcqFFKXRCXID/Vw7e45vPfWyPHNxQXQTnfGxAfbsnKTXafHShXW2PRPHMvD8hG7PwzBNvF6LKIoAQRz5wve7FKyY+3bpUgQBoyUDS40p5TNiYHySVrPH/Mws9U5IoipcX2zJbT/h/KaB5eSx7DSGYZIr9GHqBlHg0fO6KKqBopooCsg4oFFbo9upY8ou/a7kjr393H/HLvbunUK10nQ7FaLuNm7KphVkZK3a4sqNJeJeW5kazq4LTf21dqL+1s/8q6fb/9MD8e1f/Yi9/9jxTzqF4v9x4ZVT42dPnZf58SlRGByms7XE0EBR5IplEs2mMLqDlZnrfOkPvsBLb81J7DS37R0V9915kHSxzLdeOs/87BKh5tJUykRSwdYVvF4XiUIUdml3Q1TNQMiEMOhRq1VoN7eYyPgcHTPJGTH7x1IMDY+ItbUq69stElXn8nKbk7Nt1juK1NwS2ewAg30F8lkXqVoksSSOExxTJYhiFEUnihM8r0cc9eh1OrTaLeKgjRZUGS9q3LpnkGOHxsg6ggtXZtm/d4S9t97F0vw6ly9Ps7jZQSMUw0Wjm8+n/0iYzq/8yP/za/N/nvb5cz1Unv6PP5jbcXDfL1rpzC+88vQr/dcuXJdDu3YLxXaZn51mcqQg/F6X/skphGnz7S98jk//7he4stzmyJ4JfuoH38UHP/QB9h7cL5ZXF/nqM2dZrEUIK8fIQB+1ZgfkTUNJGZJxFGKpIhQNTVXRDRMpVRIpqXVDKs2Aw2Mmo0WFdLFftDs+vV6X7U7Ct6/2CIVFpGVEJjfAYP8Q2WyafMZho1LFNRSO7unjE993iJTms1ZP8IKIIAjJujoHdvUTS41dU7vkzEqdSqvL4kZVXLy+gipgamKIBJXZqzNcunCDWrNLJpNGNy2W1qq6qcjbXEM5+p67pi49cWJ29X86IC78zseKI0eO/RNU7X974avP2s22lMMHb0e3HUEciJQpxb594/Tv3M318+f47H/5FCfPLlIameIDj93Le959P6m0SRJ3qC5dEDeuXWVytMz8NmBkaHW6yCTC1ROyKYMwUXFNQa3pY5qW7IURXT9GVTX2jmfF/skSCxstUnrCjpKKlR9kemFL6ErI6XmPK1sCzSnjZvopFEqikHXFdr2DFwFC4PV8XNVjZ2aTy9dWafkazU6AbSjIsM2Dd45x9y0juCKk2WhwdCrDvQcLVJs9cebKOqEfMDJSRFNVjHSBQrlEEoXCcdPksmmaXkK72ZrIuvptH3vXkfNfevHayv80QFz87R8cKu85+quRnvmxp7/ybSOOFZktlYnjRCzPXMPRE3bsmsLMFHj+yWf4vU89zcJ2wg9/8hN88AOPksrYbFcrRGGT1199lS88eUL8/jNz3Fjt4SUmiuHgBZI4ihgu6rz3gZ00ugqdVoP+dCIfuz0vhgqIkRLinj2K2JGLqDc6+DFIRTCVVzh03wPMzC6xud0QpxZiMFOYbh7TSiFUnZ7no6ia0DRF9JWKIooR9XaPi9ObXFmTVFsRUegxWZA8dkuG++85yO1702ibl9hudji32GGro1Lt6mKjlbBaabAwv4GlC3bt6MfUFFHs7ycKY6FrKrfecYDFpTXpe/6wqcS3fejenee/dmJu+S89EBf+68f7yrsO/8tOYHz8hadeUUPFoL8/g4wDTC0WfSWXIw+/G88L+Px/+a/88VPn6Uqbn/5rH+f+ew7y2vPf5F/++qf48rffJJs1UZSETz87K9TsGJhlcoU+JsfKIDXefXyIH3y0zJ5dBfaUAo7t1Hjf3f1iZxmmBi32DJsMZAwMFfryOrfucKhUPXRd467772RxboZTl9aJsMQ9+/u5ZSLPkd399JdSqEoMMqTVbFCtt4gSQNGELy2yhUE8P8YPI1a3O8wvbzOgbKDVZ1jZavPFNxqsdB3qvkWk5oVmZal1PTaaIfOLW2xvbDNa1oWQMa22RyHvCFWGtBp1Gp1ANpudQcdQbnn/fXsvPfna7NJfWiBe/JX3FPp2HfrnodQ/+cxXvq3q6Qy5jEkSeOiWgamFYt/xO5m+PMe//9Xf5Mxcm507Jvnwu+7ive97mKuvP80//+1vcrUuGN5zm0i5OfHCq5eEr+ZJlyfRNR1VVTCFz2NHNMxgkfNnLlJdXkIkCYVSmXrTZ2m9x9JynfWVTdyMja4KCqU0/ZmE6nabXLHE4SP7WFtd4+pshVJK4ZY9RTHSl2FiOM+AG1N2QkYLKqNFg4GCi64JJCphGOP5Ia12B0XREIrO1LBDo7bNwnKN2fUWmZRJNpvHiy0QqpAyJo4iFDvHdjdku96m2+ywYzBFfyklWu0e168vEMawe88uths9qpXaUClj3P2hB/ZMf+3VzRkI/nIB8eK/fI87tP/ILyeK8ddf/NYJLVZV+oaKotusCt1QRbkvJyYOH+LMK2f4rf/4Wa5uxXzyYx+hVEhz57HDuEmFrz31MieWddxsH6rusFYN8LQSqdI4SQJRFCLDFiM5n6yoUW1FHL7tCGOTO+l0QnqdNngNBvodUg7YKZtGrcbiyhYXLy9z8uwKi+sd7r5zL+Pj4ywuLLKyUWdru4XvBwSRLxrVbSw9oZASDORNsqrPcMFg764BimYPx0Bs1yqi2miRoGDoOkQd3rixzXY3ZqXqicsrIYqiEiUKpQxCp8Ndh4toqk61A4GwaPdi6tU6o0WDTNqi0YlEJKVQhBTVRodGO0CTQV/aVm953707T3z9xPTG/wi7/Q/JmHryF+41+qb2/l0jU/6pl595Ra/XmpRHhkQqm0eJfTRV0jc1ySvfeIHf++MXWfcM3v3gMRCCxdU1cuk7qG3Mc2Oti2pmcdw0JBKpW9i2QxAhBJKJkuBD9+3g8GRWxolKu9UiiAXVpWnGhzKi6yusrvvy9ecvcGVmg+nlNh0vJJA6XiCIE4lmKvy90WHsTAFTE6iuw4uzm7gbIQrraCLE1ASltMVI2WHvRIndOwwGi5JupcnwngIHJ8ZY3WiKmc2Qua2AWk9FmP2sd3oyCjVixRLrbRVD6VKLAnIOTJY1PnjXCL/6WZ/ttmC8rDG/vszXXprl4aNDjA6UZS/ShGkb5Dq+mJwYlovzK8nmRv3AQL/6y7/zf7z/b/3Urzz5PYfie75C/Md3lcShR+/7eLqv75+eOnEu0+klcnBqh0jZmnAtlVIpz9Qdd/PC49/gM194ic3A4F33H+P977kfv1th51iJgqPgd5ssbDS4tBLguGlUTUPTdWQcYenwnmNl8YP39TFeNFmY2xQi8rHpkcoYLK1X+Oq3Loo/fPwtHn9pWrx8cUtcXfXY7Ai6sU2ipYmUFELPMDFa5Kd/4DiZvhFWLp8hFvDK5SaKkUcqFlJLiaaXUGnHzG70ODtT49SlFXnp8hwKiLwrKOZsLBEx3pdmJCvp9EIqrZgwFsKw0qiKjorA0aHnB7Q6Pc5fWePIkCZKKcFIweJnPnorS2sVXrlaYWOzRc5WcFK2WNtsksu45F2ddsej2fIRYXeHriT6w8f2vPL0G3Ph99J+3/MV4raPvu+B/Oj4P7l27lLh+pUFufuO20VtcxUbX6ZMhD4wzItf+iqf/syz9I/v4O9/8mPIGEopweCeMi0/ZmlphZQWsmsgzWN3llnYSpgYGeCOvXmee/4ktx4c4/5jwzQ2Nrh+6hIjB3ajaYE4eWaRF16blRfna2z3EmI0XMdl11gaoTliZiOSiqqDEFi6hUxido0WyaVNhOEikoiJPouMrdCLQ9x0HtvNyHa7jQJkXUGr1aHW6bJ6vcmpGw3604vcubfA3bdOMDA6RK6QwdGWGczC2cWE1ZqPpir0fA+ZmDhWllYz4X13j3P3PYdkOudgFncRVGfodHt4ic6VmoI8tcxDMiGbT9Ntt+k2WuTTFnlHY2ZuXS/L1t8slK3t3//FH/g3P/7Pvvg9O1B8T1eIx//xg8PDu/b+ejvg1hPPvSnTxQLZrIvXajI2PsTQzgPiyuk3+dIXnsYsDjA+MsSBg3vZdcvtVFeXIe6iWgbrS0tEvk/WVTkwmePOI6PsLUQsXj5LvlRg90SZ6uoiE3t2kS3leOPNq+L3vvwmX3ppnumNQPjCEXZ2WDpunlSmJAaLGW7ZO8h6QxOm6WCZNtmUQ9rWeej2Pu67cxxplMT8+TdFISN54dwWndAgnS0TJwmabuHYFrtG0tTaEZqZRreyIlEsWqEq59d7XLyxKiqrS2SsCBF10UXCnrEsikBstQJiYWBZKTTdQlNgwI0ZGy0xPJglN7Kb6tIVrl1bZ2SozNJGh7qfkLQa7BiwRLGUkwiNcilNFMasbLZoebFZzJi3JHF0JXjv/mszL9z4iwXEF/73R7Sx4fzf153UDz/1jdeVTLlMIedi6SqZtMPkodu4+uZb4rN//CTLvsm9x45w/N772J6/RlhfkP1jo1y7dENErRVUJeHacgO/1yMJPTbm59nYrDO89wj9qZh8wcZNO1y5PMOnP/8ij78yJ5aaEKo5MvlBMoVhUtmSMExHKIqKYei87+EjLC1tEkSSIBE4loYqAt734E4O7RsiVLLiypunGSoqnJltsVQBO5VHUQSmobJ72GC0CItbAVIYaKaDbqYxrAyJMKl3QjG71uDCjTWiwGfvVJm9u4fIaCEDWVU0WiGdSCdOQFMDLk6vUFuZpazW0KlRW1+hP2OwuNXjwtw2mpXGjwVJY5v9UyUymTSLy3Xa3QDXNVF1XbZabUdXksk9vnzhm6cWan+hgPj7P3LXI6WBwj977dR0pt5LGBzqI5VKYZkGqUyaytoan/v0V5nvWuK9738va5UOx27ZLwcmd1PdrrIxfUH0j5RpNVr07z4gvK4nIj8QjXYkpFMUE3sP0ahuUig41GpNvvTEa3zqidNcXOkRahmKhbLIlcZIZ8s4bhpFVYjiCKTk/tv6+IlP3EdGVLg4vS2agSV6YSQEAT/4rr1ifMgUfqxy+o0L9GckW12Fs7MBtptFVRU0JeGBgxa371A5M+vTi01UVSWKEzRVRVFVEKoY7bcJIsn5+Tor61XwOxRzDuWMzlSfoNH2War08IKAIIoYzivsK8HCwgbVaotuu8s3T8xQCzRU3aUbG3S8EN1rMlI20QwLVdPoL7tkXcHc8ra0dGWoVMqKj7zrzue++sLFP3OE9HsCxLf/7UeHSn3ZfzkzXz08u9plbGxAqIoidE0RrqWLbMYWX/jUV8TpuSb33H0H+8aHObh3J4rXYXn6hnBMVawur9FqNhjf0Ue3sibcuEU+pWGWx4lilYzli4E+i6WFFX73j1/mmXNrREaWdLafbHGYPZODFNKu6EUGQkhimRCFIUkcM5bqENUXmF1uc3I6IBa6RPqilJbiBx+bYmgsSy80OHPqMmN9mgik4JXz22h2GoSKZWgUHIVnzmwxX0mQUpLEMUIBKSUCyWi/yy2TKWY3FUJhi62mz+xyXfqdnhguWHJkIM1IDrpBJDYaPfaO5alsbXNsKk3seWxVmmSyNn2OwsFDe5lb94kx6CkWzUaTtB4x3OfQqLdJFJ1i3mK7EYpcqawkQWenEMq5r716Y/odB+IP/tEj2lDJ+tlYKp946ZVryujIALphCCeVIgkjJieKPPnV53n29DxHD+zg0QePMTuzIosZB8MxxfXr14WtJyxtbFMopRBBR+iWztpaDd/qp9MJ0L1lUlmdb71wQfzeV85ydStBd3KU+kZxUgUs2wUp2dGviu1mRC+UJChominDMGKj1uPaQpO+Yo5SSmEoGzGa7nHLZEY8cNc4jqPS81Ncv3SNoYKCbcRidq7KzgGbgZxGxtbEejMRV9dCEikxdJ0o7ImsJUTaMTEMlR98ZJyL17aodG1U3UbRUnhRwlKlzValQc5OKKZUkbckBUcRj9w+Jp4/PcPsapMjuwfpKzr02h5jg1km+iwazR5tX6KpGn4CzWqNwZKDYeqsrtUpFouMjg2zsNpgc23dTbnG6IcfOfL0E69c/zOFzP/MQPzMB/YeS7nWPz351kpe6CkK5Zxot32hKgpTo1munLvC73/1TYYGihw9coBDx+6Rtx67g3xWRTVU4WTSolDOIoM2w8M54kSIteUKqf5JUHQcpU2qmOczX3mTL74ww6ZvkSnvJl8ewUllMC0bRShMDZrcvUen1uyKjZZGlAhpWwZTgw5T/SqlFOhhjWZ1m2uLVebXWmLf3h08eM9ebEsjVEe4evYcIurhGqH82sl15jZ8Yr9NwQzJWTFZV8eyLFA0dpQUceekxa27CmL3RJ6c1uXNS+toukYkFTQrBahEiWSz5bO0VqPgasLQFXJ2zN7dw+zes0fkMq7I5Qv4fkg2bZHImCTscWDEQI97PHR8ioNTfTz/5gLtepPhsoXtWOw7fpxs2mBxZhZV1WUceENCEdV33X/otadPXP+uHwf9ma6dX/yl92TclPW3a+14ZG2jKQ8fmBC6qpBxDQwlolOv8sWvvyXaiSo/8O77OHz7IeavnxcLy+uylIqwlAi3b5zNtTob66ts1yosLdc4cOgQnWaHQkaT9vAQv/nbT/C1k4uESopMYZB8oUg+Y+OYCbahstGImV4LubFYRyahNIjZO9HHYCaiU69wY6nJRiOkPyMJI53ljiY0ETGxYxzCALR+dK2Iqev4fkJ+0KKUM7m2EbLd01lsgab6WFqP4YLFSEkj5yryvqMj4vDhMYJORXzzyesyZ4c0Gx0QKVQlQTctBFkCX2G+tsXnXlqQ9x/sExODDidePcX7Hr2N/R9+DLc8KLqBSW1pRjbXZvD9kDgMuN/cJBEeW40YH5VzS23K2YrYN5ljc2VZ9udVjuwuce7qptyqdrQRx/7ruqY/CVx6R1aIv/beA+9KZzP/8NSFFSvtmKiaENWmJ0r9ZTFYdHn26dM8f3FdfP9jR7nrzr1864mviz96/HleOz8tTl1ZEW9eXmN3MRSWLul0PRRFZWB8h4iDgNGRAmHs8bt/8DSvXd1EsdKYmTFyhUEs2yYBYgmqqhJKg54fE8aSfRNpHjrkIPwmL761wtUNQVfkkZpLJ1DxIhXD0IWuJvzQe/YzMVZGJCGJ3sfl06ewtZhiRuH6SofzM3XcVBZFc4mlQZCYVNpQbXY5NG6ye1DBiLbF+o0rcmOzyfPXfeq+iWHZSCmFkAlC3PSICkWnGyYsbdSwDUWsbfe4cX2ZtBLg1eu02gG9UIjBnQdRkpD29hZJEtFpd1BlTF8xz5WVFvV6V4yWTKLGJn6rwo3ZDZIYoei6DHpePpWyux997MgLX3vpWvLnukL85j940LFM9eOrm628F+rJxKCttEMoDZYo9xXYWl7m2bdWGB3rlw/fMc65117i8dcXuLiukE8Z6LFOrZOw2NA4PmJDHKCaLoWMg9JZJQ6r/N4X3+DpN1cxnTR3HpwkMIbwY5VOcNP4gdDYagkUBYbKKXYN51hZWOBrLzSYmhwm0PsxTQNdUwiDHmGsoSqgyFBm05bozyqoqoqM28gkJEqQYRgSBDo7hzNYxiaWrhFKiRAqqqojhKAXwtWNAPXMIrvSPblZ7RIkNvfsKfLSnE4kFeIwkJqmoKkaceKgaRaBotHxFN6cacuHDuZJm0J86o9fxQ9jhvtT3H10nJVsVozsnJTtxGRlfY2cqxPHPrdNWHT9Sb743GWuLXXl2HCOte2QRitmZLKIUHRx7eocuYL3ibgpvgq89t3Y9buuIDPQl7lTUeTDb52fJvabotkL6QYRvuejxl1efvUyc82YY/sHyKR1riw1WGwZpIrj4I4T6oPsGJsQhWKJRqVKJ1AoDY3Q3FiWdi7DZ772Fs+eXROxlkfNTFLxXX7s3UV+6B4DJfEJgpsPYKLQZ/+Yzc6yx8lz87y1pLERlpivSFxbQyYRMgpQEQgJIAhCGB/KUUxrCHwU20YSEASRcFyXIBLsGslQSJkEUUwspZBJRBwHCE2nF6ssbEVsd+GtBY+LGwkvzwRsN9vIxCMII6IwotvpUrADju9x0AwL3cpjpYdpJHnOLnikXF3unCpJT7XllQ2f3378IufOX5FvvHqSq9cWqWzVEUnE8HAeKX0OjOj05Ry5WvPZrvvYtsPkzkkxtnc/Nxa2aAfI7WprKImTH/m1n/3Id/XP/l396Ld+/lHDtKxPbjW6fR1PysmJvLAdh8RPZMrWxZsnL/DihTU6oUQlxC0WKfeV6C/EdM1+kiRBCxri+2432FXo8Mwriwzs2EO7tsWtd+8Xn/70t/n2m2vEeklms8MiX+pDUTx56cYqlVoPR7fohBqqKjiyw8YJVzl5o8d2VMZwNETs0w1jxoueuNwBL0gQQpEySVCUEIFk/2SedMbEyuUg6eDFEVEU02j5wlYTWcpo5FIa1e0QVVeloihCxhEJAtdAHp5M8erVBiKxiRJo9ARTisK+EcHVtYi6r+BaBqYOG7WQBBVFN5CAaqRZaUtOTXd44HCeXWMqFxYa8sxygxuVNaJwmSFXsruo0q6V2LVnjMnRHE6zw30HSjz31iozSw3uOOigWTbXrq8IoTsyW7REo1WhkAseS2WYAq79uQCRMtUDUmiPLqw06e8voGgaPS+kXEiLnBnyR69Nc22jSSFfoK9o0a2tsmvI5dCwJV/bCJCKwVC/y/TcMkag0NUypFMmhYLFyZfflF95aVbUfFO6hT6cTF5qqhQhCt88ExDFcGiHxb5CH7HfZW1pntfWFRIjh6JExEGApiT4/s384YEczKyGKCJBETGCm3/jQy5mKoumm4AObYGqakRI0nlLZBxP9ud1rq50MIWGZtkySaQI/R47hxArm5psxWmkdJFSwbBhsd6j6XnsHxRUuikcx2VmpU03+pOFWCY3HV1Cx4sUTs12yJpwaE8fiqYTJ4ILC3UiTCoR3D2UwU0ZTE+vkk8ppE3BY7eVWWkkrNdqrK430NsR85VQ5vI5dCJ8XU+63fa4G3rvmrt84trk/ru/I9t+x1vGf/7596kKyQ/Vt6vD9VpDlnMmuoixdIWUo3Hx0hKXlxuYlsnR/eOEUuWV187ya599g5cubgo/8EUYekJqJiODJQJpcPvhCTrVDSqVLT7z5EXW2okc6S+SyxdwU2l005KRsAlw8BKD2c0eU9kWXnODy5sWsZYhCX3isAcyIo4TokRwYx2ZtWNp64kUUiATSRjF5BzJaJ8mNdOSUeDLJDEliklCQjdM2Ko0CbstMVg0UEWEEAlxHBHFkSzYoczqsby+FiPj6KaRlZvOqVjqrDctZjdVjgxF+L0OnVDFMEwMXSflWmRSJkIIQJc+lnz5WoPFlRr5tMEdu/sYzKewzQyZTAE7k2ZopMS9Dx7FUCVBt03GEfzsj97Jex8+wPW5LcKgJwtZi76sRex1iSMpWq2eHge9j77ylf/Q/53a9zsGwtKSUUXwvu1aW41Cn1goWG4aJ5PFsXRx4foGvVDyg/fvQVE1/tPj1zm/EDDbsPC1IqZhQBzS7fbYM5Jix8QIatjhwMExnnn5KmcWb+ZACHsAw7KxTYlrqySoUkohDVWRO0oKT7+2gCold+4toQmJoirouommqsRJRCIj/CCm1vDJmj6CkKyVsKcM+4YMBvMJsvYaQW2aREmh6ik0ReIHAWEkScKEiX6blB4xkk3ImDGGmjBa1LheUYmkCkiEAGSEogoSqTA6VGDPjgInrtYYchvknRDf90lijyTq0e16CEWVuuFiOQUaoSkvzrdwTRVDFxzbXaKcMhgYHOTzr2zxB9+cY/HaPEFsEqKxsLiJoYZEccSV5Q69rk/KkFQ2NtA1gWsb9Hpx4nudW/xO8/7/8UDo4kHPj6f6xqaSnbsmqGzVqTc6xIHH0sy8vLJYY99ohoxt8Pq1NvWkyLcvJQirhOXmIJGEvs+g1UUXMa6ZoCYe164vc/paFcUp4uRG8HDJOwmO2qFW78goDJECBjKJqG1WuLEhOTXnc3g05u9+7AATfSaKTEAmiCRCRj5+r81KpcNgJma4qKIbGusdFTPtkDIjNDOF5vYjEh9AqkRSEwLdsAnDRO6aKBIrKustgarq3DKuQRxS6UgECZCgiASZJAgSHrhrDz/94b2sb9SYr5tcWYvYW2pjqgGxFLTaPSBBCtBMCzuVw0oVxUrbYGF+i4Giy50HBzk0ZFJbX+KWfcMM9GWRYZdzF5ZZrsRcX2hRrbS4emON1XbMykaHnK2Sz2XoL2bQFMHkRL8spHTHa3fe+9lf/YnvqLzidwTEb/7cI07oee9v9BTrzgfuYGK8j0alhmUbKEnAhcuLrFQ7GJrKs5e6YORxs4No2QmcdIE4hm7Xp5jROTqmE6NgGQZDo30899osVV/FSfcJy84IVcQEXo9mOyJJEuH5vtgxoAtdkVzbzqE7ZXpk+NILc4w7Vf71z93Dh445ELXwvB5h6Atdick6CjIGS42p+9DoxWKwbAsZQaIVUVQLQYRQVDRCQEpF1WQcS8b7HYpZh6YHtU6Co/Zo9WIG0+DoAiEEqqIwMWjzcz9+nH/0Qzs5/fIrXF2JMK00q500q3XBwT6PJIwQik7eSpgsKSREBEFXmKZGZKR4a9HD0hKi0GegZBD6HnfvLfHLv/hTHLtrH8WMzla1Syg0dF2lnDYZH8rRaPuYiiRrCaIwwA8juf/gJMWiS7Nau3t7c3PXd2Lj78gx9eG7J4/pIvnZI3fsc0cmSrzwxAui2e4JVUhB6HPq3CKHjkwxv+kz1zBQDQfLMhkq6kRSI0EliSMePeJwdFyn2eyStgVnL6/wxRfn8YWDmSoJoZsYuhBxLOmEKkEQMZDX2d8nuLwCsZpC0XQQ0PIlWzPnOTRi8cH33sKu/oDtRiyqDQ9TTUQcQ91TyOse7UAi44AP3l1g36iLohpo6VFUu0QsDWZPP0s3BD3uYuBRSGucuNZgbsNnsnTz/DFXt1GIMVSJ6zh84O5BfuFnHmSq5PD0F/6YP3plhUjLYTppiGM6ocqOUoxrKCTCoZhReexwWiQoopxJGMpFNLsRG42YlGwy0u/QDQTzm23m51fYmWqRy6UwpE+r42Ol0kxNDeGqMS9fbRAEEWMFA9O4ebCXiko5b5FO2zIOwxS6dfXrr9w4/T0H4hd++F5131Tu7ziW+siOHf3Mz6yLztaWuPP4IbG5sc3q8pYYnRrnR37gGK+cnme1qWPZKfrSkoIdsF6P8Xoe+VTMDxxLkfhdojjGTpt86qsXaQWQy+dJpbNisGhzeNJFxKHY6t3MrL5lWHJutkVXSaPpOl6vS5yEhH6HpY0qQ/oahhTc/8hdPHY0K8pZneWtgK26L4JYksQ+BcPD0BW+/8EBJqbGUBUDYfajZYeRsWTu9Lep1looiY8lAgppnRvrHWYW6+ws6yw0U0SJRoLGwZ0lfv5H9vGjH3+E6kaPN574PJ8/uc5cVaJbKanphhAIojgW2+1Q7OqPWNzyGBvM8eMfO87xSYt03ODli1U2Ggqx0Ol1PI4MJgjNIBYKr9+oYUQeaeHj2irtXsjQ+AjNRpevvTTLy3MhYQwDLmQzDo1mh3vvOyCqS/P0Dw9gOLY2v7BR+8i7jj75jVfenufybV87x4fS2UbDu72YQdlaWUqiZptb77ubxS2FRvU0hq3xfe/bJ557/rQ8cWkTPTOGTAIMobBWTVCEyd4RjYIeELbqBDJB1S3OXlrn8loP03bZ0Wdxx16dhx87RHmkj28++Rpr366TSyvUGj6rDYFptVA1G0EMAlQh8NQ0z17usKt0hrPPhdz+wY/z1z7ax5F9w3zqa1d4+a01gRTSNRIGMjrlrIkuQhA6mi4g7qKgkbFAFzGqqqPpN0Pbt44ovJWJqXbAT1T6+9L8wKM7+fh7djC2704un7nOa49/juurVS5vxBhWWmq6DYqGqkgA2ej6Yrkaizt2mXLfHpvpt05BZZEXzwastQ1U3UQoKutdj/n1HoODFuN9DqPlFLm0gZu1aTXbZPNFVFXl28+f5/W5GCE0AmGy3Q7ZFYcoQqAJydSOQSwVmnFIvda6TTWdMWDmewqE7/l95Yw77HUbcubaNv3lNFFng7dePitvLG6JXSMOtNYkisL4SJnleoymhJSKKVZutPEDnz27VO4Y1/C7PVCzjI3keeq163jSAq2fc+sO9V5VTg69RVbfwWSfEPv6PQqO5PVpgaLaqEhk5IEEU9dRDR0Sm0vrHqdXFO4zLvLc5z/PPR/6KLft6zGam+KlQw5Pvb4pLl1ZkPt2WbhqjGYXSVQXpAeJh6IVSdsKXreDoaZo92IatSbjZYNQ0fCFxUcfHOcH372PW2+dxMoOcOXiPE9/9r/i9bo8falKFCtks46IFUXGUQSKikByYKos7z3oMmFt89aVy3z5coP9QyZC2uiKRohKkkT0Iji7HDC502DANbh7Z4Y7D/czPDXO7LnrmNkCl85e4uqWpBsKbEMnSgTVLsRRxMHbDrG+sEIS9kCuUm36STafn9AM+863C8Tb3jLu2VW+LW2pP2LSseqNlui2umJ5bokvvrqCEDEHDu9leLiPoqmxtFzn2laISogqI6rNhCCO2DcE/YZPJ9JJF/vY3trgiROLtJM0TmYA087QDSV5s8UTz8xwabbBrRMmkwXJWsugFWmESUKc3Fz9ZByhCEBRiGLJ/HqTYwdzVFeXxdxinfHdhyn35dgxnOG2HRZ95RxTfTAxlMcdvR0hQNUFQrNIRI6lU0+wvN5C0UxsU5AxQyxN4uklfvTDB/nxD+9m5+Fj6PmdTF+c5eu/+x/IpuDVqxVOzrTRDRvdTiOlKuLk5mOcvhwcHOgyfX2JmYUNVuqSSpgllXY5vaziY6JoGkEYgXIzEDZRgGq1Q8YS3HJ0FyKJWVutoig+QgbUAoPZbYllO6QtgZ10KDkx0zMrpC1QREKz0aF/sIzuZPReL1z6wXsnn3ni9bk/NSz+tm8ZI4O5WyqNMGu6OZG2dRF4HjdmtshYOncf3cv9jz3A9JVp/sMfvMxzF7dQNR1F1VjcCOn0fO45VOL+AwW6vsDNuPRnY85dXRVLtQBVv3lyjoIuKUty8kaP0yvw1lLChTmPz77aRIQt7toBB8c0TDVA0yCMAoIwJI5jdN1ku6Pz9NkOubwt63Nv8twT35L1XlYqQpdlty0/fFxjX65L0m3R3bxOhA5GXiRxACJGVwW6ClEUEQQRCglBu8d7D0veda8pskMjQmaOiJlzlzj1pf+EQwMv8nj1RhdFz4CRJ1JdYgSOEXHfAbhvP7Q6AbVA4411l3yxTC+2ObmgECgWMQqxMDBTWXQ7RzNJsVSJxchAWmRcXRB0RXNjhXqrx9Wri/yXb6/z9TMV/BAir8Mn7u/jxz5wiIfe8wBCely9sYYqQ0b6U6KQc7gxuyoazdbhvv6S+z3bMv75T9yq+X5374Ury2ovHEoeeuAOVi69QV+9yw/ftpeg12Xh1POcPLPEK3MhTZEmY6UZKzt0ejGrDR8l6qJ6gKridXp0m7E4c2MbP1HQgSQOAJVaT6dGmUBIylkdL/K5VlVQFbAqTfpSEftKoeiEgZyPNHqhvBnBFBrSTvHWbJeH9gt2DJly+tJrPJuoPPThD2I7qyjtVUpDg7jFYZChSLoVpKWipgeQikYu65CzJb4isC0VJ6XjZLOUxm3hlncQGzs489zX5Suf/w0cxaNUcvjUK3WqPQPDzqPYBVTTZHepS96IqdZ8Tp4PidCxU3k8etS60JfTWGooaJqGSMCwbVRVEPoqcc+n0uiRz7iElkF1vUo6YyFlTNo1KGUT5poJEomtw2BBZ6Lgs3X9LfrtmFwhS6FcotA/xBtvzYi3rixx7Lbd410/GQBa3xMgbN0oDI4M7h1qSLm4tCo35gxRGhojJkWtuknHC1hZ7tH2wXZtOnEKw3LZbHjoAlRFsFLpUm3pN7OgbFXMLW8zvdFFUW1huzkZxxLN0BFCQVE1TF2wow8WVrsgNAzjZvbRzFbEetPAVAIxlBPSNlXaoc7KdoRumNh6wKlrXT55f4ZSvUO4/DpXn9fYfc8dImU3pRU2UU2BbmuIdAYVH1RNCMWQpVKWkaJOBxPTtsCyKJQs0b9vBzJ1kAuvX5HPffY/43caFAcc5hsJJ6e7uE4K0zEoZnyy6RAZ65ye1ej5IIRCnMQkPY8kDlnZTtg9aLHes0mkQNUk2YzGdj2AOCKRkvUWrK9sohomadNADUwuz2xzYT1itiFw3RKe7+P7PS5fmkUfVVhcbkEiGRvvZ/DgPeLi6bfk9EqTUikvR/uzJS9iHPhTc/XfFhDtdjelGXr2fe86yMXXPJxMWoa9thgsuxTzFlen19luKdiOTtvrEuIThgFSaGjSx9Ziju506QVdOqEibAvmVtt0IhXdySJUHdPQ0Qwd348QSBxTkNYDmqGB7ZpEgUeSSAzDJALphRqtrYiiG9KXTRgvaugS8mrMycsN9o9r7C0oVKsBW+efo7O5zvEfeD+OchnhGGj5QQmJQHdANQAFw7FJWSq+H5PNp3FTQuSHh1DydzB7YUZef/o3sWWDvrJOLq/ym1+rEkSSqX5B2uzQi1QWttIIzQBdR5c+UkiSMCQIQlRNoxWDqSXoBHRilZStcmRccEXGVLZ9JCGrrYh6V0P3PWTZYGOtSqUdMd8QhMKVadMhjiJhKrB/9zCdxpZseoidu0boHxshaG1RzsIDx3YKR0/k7HLb8Xrq2Pdsy+j5kX3i5TesncO2rK5tUXAChOZQKqZQFEEx79LoROi2zkC2x7Bj0ExCYmx0VUNLOozlTYKuFFHkk9EMVrd9hJ5B19PSUFQ++WiO9YrP06d6+CHkLJWmp9KLFXRTJZQSUxcYmnLz1XUUI2NJywuIJGgiZqosGS+ahGofy12XWydikpqHk7Uwt9+Sa8+2GX/sQ5i2jjBLAkUDM40UGgIV1U5hOS4Fxaff2CZXHEXru4vNy9eZ+dpvUUy2IZulUDBYSXLoaUWMD/WIYyGXa5JmJIiVBE33iKMITdfRdJMEFYSOquuEApqRR9EJaW0HuDmHQyMBOSXkhVZIpRfT9mK5WA3Eu49PoFkKc5cvYzo2iaZhaq4wVIXR8aLcqoSCJACJmBzvY//eQdZm52h0I+aXtkUcS9lXTInp9UhPFeLh7xkQuZQxqBuZ7FajJTfaKmJTcuRQXpqlPlFZmqPT9tBIKOc0/uYHdjM2Nc5nnrrGty9so6kCQwnYrLRE0dbJuhZ2yqTajqWi2aiqThCGnDhbp+3FICPSpsZtYwqdtgexQuRFGCLE1UBKhUQkmIbEUMG2LIYHskyOFNg9XhQ7+iRFtydN0SFuV8lluggEfqOJEDUaF5+hcPz7MYyixOwTMqkjEAjFQbVT2GkHoi4p3cPs20dj+ozcfOvrpFyHMF3CjQyEm+XwUFn8m8M6q7WE2fVEzKy25LX5OotbIY1OgOf5SFUnjiWKrqMoOokESHAdg71FnyBR6Ha7nL7YYasp2GpDLFwwVDphR1a3tsVanLDaiImEheO4eCHsHzH4mY/uF+ubffQbbS5trHLr8UPgd8gNjOBvNdDtFp1mT5yfb8uhwaLSP5gf+nf/5O8pf++f/LvkzwxEoqjj7XrDaXdjDh09yIEDo/SVi0JLD5IyI7L9gywvbbO5tMRo0aO5Ms3S4hpBYIBhYqiCVtOXZUtFkz7rWz6VLqiqjm07CCGZ3khQVZUkCWi2OnRaCuvVACUx0VUdyxRkUwYp12bPWI7JoQxjfTaDJZNy3ibtIFQ1QU3l0fRYKGYZNQlk1G1RX1tGWmlMKxa6gkyCNknko9gZifQADxRQDAPXjHHLabL77hWxVUL6C2R334sjbEI/pqynyBT6cfNlFCVivFvjtm6DOIlpd9qs1zyuLja4MNNgoaKw3oTtZkinG5HEEk2RdLyEZuxRaWoEQcDJqwJN14mwkIqKMC0ikdDXl5ErW22aocKrsy1Ux5KKkKLXqrF+/U0MEbHcjZjaPUY+Y6K7Zaz8BFZmFVOP2aj5LK60xNJ6Teh2ang03zCB3p8RiILQdHPXrr0lo5jPy9HJAdLDO8Xm+gbthRmKTpqhYorQj8jZCVvrW5y/0WAkr7MZaqzXQ0ZKLpKIlGsy0F/k8vVlttohippgmYIovpkwK+MERQhiEkJpIkyXQ3uL7Bkvi0NTLuNlRZYLDsW0RLMLqGYawxKouUmhCIn01xCGiVBMksCHxBaaXZb53BSKIYWatJBCABrSX0UaKTCHkTSRJChujlzGQBu8U6h9u0iq8zjDB0VW9aTU04ShhpQqKJYQioJmpzBtE7JZ0NP0ui3K/U0O7Q55391d2u02bS9msx5web7BpdkGi5WAjWoPN32zGJpQE7pRgogTEDevulJo+KFCHEqKuTRZt0opZ1ENBGNFRT56yBYi7IiuVOTQ+Ag7pobI9Y/gju5jffo6zUoFVegMFC2E0MmkbakoYrC5uZ75MwHxtV/70WEraH1CxOHH+4cGyI7vY6ve43OfOcvl9ZjAKtGpbfPI/gYPHy4j+spEUchuaYu+jqQr2nKrGVBr+VxbDdgzZDEzX2Gj2qHjBehuTBQFZFIujmPSl9eZGM6yczzPwVGLfNYi42qkUjaWEaFl+oRqOSiqAbEnQSA0XUhNIswSwhQQdyAKQLHAzqG4A0JTLAhrkIAkEEJEEnygBUmdRC0ihY1q9WFP3YMojSONLEZ6DD0OIe4iTFcYWo7EDwi6PaJWFfQUqt1P0llHJokwU2WpGxkSv4XpxOTzEXEcsZuEY/uadGqr1JtNNmsOnheL2zcUri005exKh+XtgEY3RlEkURTR9CJCqaAoKpZl0O71pKp4YsjV8DwVpa+f/ZP9IuUYcuTAETaqPn/4+69xeiYRa7UBGTSXuWO4wtEdLqWCkfgR+3pe99d/6x++/3d0O/XKT/6zz/03u/78N+tU/vbPP2IVHfHBvKv/3eLIzjt1J6vFAvniqUXOVHeI7N4H+NBDu2l0Iv7Zbz5Dc+kC37drk3ft8SgVddGqVGl1E7a2OpyZa8mZbRjMCe6YMAiigMXtiFeXVHbu2cORfZPsnSoxmIecE5JJpzH1GMWwUe0+QEF1ikIoBsKwkf4aKA6oNiQBiJu5CBilm18j45uGFw4oCoIIFANEDoQlkT1IWiCbQmIChkQpIoQNvWkQEpQOKJZASUESA/HN34RbIBykUoDQJ/ZaxFGI7DVRDQckxFEig04NhIqq68R+GxRBEnQIWpskMhJx6JPEAVHkEyUKvViRW82Y2ZUGNxYb3FhsQrfG+w7aICUzq115crrDgRFLPHxbkbGxIgNjE8It9BPEilxcq/GHT3coHP4Yd96+W3ztpTm+9fxp2Zg5wR1DVe4fazA5lKXrJ0ovYCsS4suo+q//3L/75rX/LhCv/85P2KZlHe42aj+u6/pHNYU8Vo4b06s8+/oCr/YOkd/zkLjz3uPQ3eL6hYucv7ZGt76JGre5Mz0rPnrQk2PjOQYnpzDsFJ3KBl4ssbMpDENDT+WIzQx2JocadFCN4s3wc+zdTEez+5Cxj0xipFABC6k4SKEioyZJ2AbNRVEdIEAQCIlEUYybqfKKhkCiKrpUBahqcjMQhgJoKIq8WXFWJiJBSCEUFF1DSU1C4iP9OknQJYl6CKEgFEQU926OKfIBE4RKFEr8Xoc4lkipIIwcMollHHaIew2iJEaoJn5zC0W9GdMIe22RyBhF0xCqgMRHtxx03ZBSxkS9Cn51ActRiFWHOBB4HZ+g2ZCqSDAsU+QKDla6hKppYnFxg+vXlvnDV0K5ZD/M8bsOs2PIEE88f4VLF27IbquLpUoGlWneN77KwV2DUpq26HmhdC39DdPS/5lq2a/88C9+/v92WP1/bRlnL858DNX4R5phTRmmJS0RJtOzV0TkI6b9PhZWqmJu/kuce+Fb+NUbhJ0qqpVDmCmEonDDGpGk66wsrLJVCwgVh3zBxlQkG2sbcmZ2RTR9GCzZjAzmEHFMqyeotyJaLQ+Sm0VHkzgRmiqlAsQJRFFCmEgSASg67V6IpoibD20VKVUh0HUVIRCuJVDjUDq6wFQFhbTE1SNkIggTgW0qDBZULF3KMBHkSibZWx6FPf8bsnkF7/JX2L5whlaji5cIIgS1ukcQJsRIGUtVxFJnuynZ7iYyiG9ehW1DwTI1PD+mG4TEcUKMikwiSCS2qRJGifT8SCRJgmkpCCGka2lYukDVVQxTRfmT+Mp2I6LRCOm1u+yaKouhsRHpB228eR89XEY3FZZnFlFMm3OLJbHVe4UbZ56UYZjI2GuhyB44o/SEwWqqRDXaptOqE/mxbHZ8Wrp63DT0f2O5wS8DX/hvAnHuyvI3t+vdfBjGP2Oq8YQuoJh3GClnZC7eEIm+kyAMSbwYqRYhm0dmhwCJ6q0yEJ1H60asrjbYvjBNrZuQcwW9ENlOFFZrEVvNBENT6KIzULAYzKv0ZzX6Mhp9GQXbEChCoIhEBL4kCBPZaAXEqoJUNMJQ4kcxSSJJkoQE8BKBZapYOrLZlXhBQhwnmIokZUpsE8JEgyRBF4IbhmQkB5MjLtbhO1H690PSJtq+hhdn8GOXuel5VhpSdLxESiFFiCIjzaAZ6zKRIXFyM/x+M2E2IZGCXqgiwwRNRIgkJmMp3HwKomJq2s1KNYqJrkmEkEg0olhQbcds1T3Waj7X1iIWtj3U2GPQvfmN1xcrpI2rImsLBKAIlb68IVMZV0S9NmUtZrVnI6OuwBkBOy2VdI7EHUKrXWVvbpPdpYQwjFhYW2arLbGd1JVCIfsvtVb7qf/uGeL0b31S/PaX37jDD/yfV+LgsW4vcHOuLneMFZRr0Q7x9MI4K3MbYBqoAwdIOk3y8TzHR9Z4aKRKr1KnVa1g6ApxJJnZirlalXKrK8VAWiPnGgjgjRXwYhOSAAUf15AUXIOJ/hQTw47YMWjSVzBJu7p0TB3bAFVKeq0u3UaTyPeRUoBqomsKShIS+x61doKuKjR70I0Epg5FV0hT12l7EUEYk3el2DeRYvz4w2QP3IXQJGTvEd3Ln2Pj9CsY5V1snnuFS1dWaAQKiiLoSAM9V5CeMOm12kRRhKkmpA1JIZVg2hqeB3oSUrA90BVC1UHRbRTNRFENEcXQ7MHyVpeZlZq8uhqx3oBqVyWSN+OMrV6ElAmjqR7HJyzWah0aXsxWK2Qiq7C3T2Mgp9L1Jb1YE2PDWUI1xdMLQ5xbgq5SxC5PkVh9ZBtn5UPDN7hjsEOj0aIdaQLNaqqm/RUpxW/8m8+fOPe2DpUAP/GefYWw0/2oocq/bRtyb+iHarngCHIjXF6DS9ObCCdN2U64e8ogH65yfXob0wRkhB/CZj3izTWVDgr9bsLDhwr0F3NML1Z48mIPT9qQJAgRoSsJfqwihIEqIjGZ7tEJYxJNl6Mlmx2DDmODBYYH8pScHkU7IptxIBFEvk+nVkNJfBwtQXgBQS+kHSq0AsFmC2kbGhNlBUVLGBgvkZs6KLL9g+ipLEqqjOh/v2ic+wMuPP45NBEyNlFifc1jeWmTTpiQmGlqviZdQ+D7PqYqcUTEYNrDcASBahNJA1MXaLqkE8Bm12ZuM+baksfydihWajGVVkgYScazPW5UFOknFqqi3VxtkCBvrgoT2YBP3D9E1/M4O73JS1fbGJrK/pIkb0qyjiDjGsI0VEwVCqUCq0GWM/Meqp0jr4ccG49kWvWp1Lss1WWSyhYuW7b767GifeE3Pvfif7Pn1//fa+fvPXWlCvz2jz6446TXCX/D0cT9rWYD2WhytJjlvgdcKVSfxPNoblZoBT6xjFitJfQCcG2Nc1WTSmiRcjRK2ZD+goumGRiGgSJ6KELFMGx0QyMKPQzsm1tB1EFRYxLPY6kRidVaT5660UERG5gqZFM6A3mTiX6H8cE0Q+Uc5cwgZatJtqCjRwH5pEOhWqPZCrBNm5Yv0C2V/PAgQXYH3XZAOl0nlGCkBhDClIEvaXQ9es0GJbeH1XeLsKI84dai9MKEfjumlAJD13BsgWKkQIV2kFDpmMxV4MZSi+WNFsvbARuNmEYvEkGsIFQTNIskEhSyNvmshtnViP0/qTcRhSiaAagEfhfTStB0TZRSBcqVLo4tpJ8o4krVk7vzgXBclbVGzFBOUEypNLe3GM33GNrrEmltqfotzDBmfiNG1TVhWMZ8JNSf+rUvvPrfza/8Ux1Tf/jC7PkP3Np/Yrnj368rCf0pQa+3DUqdtKXid7uEUYKuq7R9SSFr0+wlCFUQSIFm2DiWxmDhZn5EuxuQSzvYRpswMVA0gzBOGCpm6UYG2+0ARCIjIUU+JVnpJaiKgkADJH4i2WoLtjs+V5Z9kBU0RZKxVPoyCiNli7F+l6l+g4Li0mv5xKYtTMtCGZuUcaZM7fpFkb/1AIE2hdpZx5A1ZNwiqq8RBiE9P2GzEuB0L0phHaI4dZDZC2fZ3G6zpSWkTUFs6Mw1YHbdZ2YzZLkaUG3H+LFyMzai6AhVQxguilRBKCAUqeqOcCyk1AykoaL/SR7GcFFjo60TxgqqhMGSRV8hReh1EELDdrNCxiq9dl2kcjqjAyoqMLPUAQFKIql1Wlh2D0W3MFSJKiCWKpcWOiKTUzcmy/qfWmHmbbmuixlzMWWqUS8W6kqthaXD/hGdybLGzLJPqwdbNY99u8scPrSD59+Y5QsnK7RDFcOMZSKF0FWJHyaYukna0ci5Jp2ujmnaouAmTJZ1mU45XF+Nmd8QRJotJ7OamG0nUlHNm/f9OEDejDygqTGQoCkaYRQRSpBJxKXZOt84U+HQeJ6P35lDUR3GRvrZdeQ20o4p3vzs5xgYTaOn++m2OphJDydqQbAJXgUpIZS62O6AovRktPwi6q57OHz/u6nMXmBmZhkvDjl9o8sfnWwQCYt82kQkKomqoWjmTR+JlAghkLojFcO9CYiVQshEDhY7hCIhW06TBAGu6pPSPDY9FVM3hOva7B5TyaQcPBnQ8SSJ0HAcFxkHvDFbYXFL8nfeM8RQwebEhSqqkDJlwkA6xfBYP2+cW+DGWo89k0Pk00Lk8qmWphl/avnCt5cP4dhru8bcwFCl88ZbbRkkCZs1j9BXafkqqi6YGITDu3LMLLcYyhkM5Sw2ggxJouEFPSmFga5pophPYygR5YzFWu9mytiOAYsf++AhxibKPPfcSR5/NWK9EZFPa7KQgrqvoukaiWIgJSRJhBd00dWIUkqFRCGMoRcKMhb0Zw0+8sAkO4d10uUBDtz9KL4H81/9d4igjpkdodOLicMAI2eD1CD2kElELxB0IgPTj3HNGN0UdBfPkriDFA+9B+zTbC1N8947YqbbFq/OgGUKnESQMyXNRKcmbRLVIlE0FMNBtVyElAhVR5MhE30WZ5ZjeolO1jU51K/RbqtUyRAGMYYImBxy6XghXS+h5SeEEViWKnO5HNXIF+VszGYzQZdQyhiy6cUIJebyQpPZSsBWvUecJPi9LoN5k3TO3uwkyp/ak/ztAWEatWLW9mcWNp1EavzEx4+zNn2dlUpAvx5x5kqVYtZiY22LszcCTi1DJ9DQbRspNLpdjyAGBaSuaUJEHkN5g8tbCeMlXe4e0hi06zjdLrm4QRyE1D2NrlQZL0K3ohLHEaquyiROcIxIZIwEWzfpBVBtxzS7Pk1dY9hReN/d4zx2fITCwCDuwB62qgnnv/67hI06KcciUFw217dwM1miWCXyBLqSotPxqfYEjcgi8iDv9rAMSaUaoF5+lpXaXYzvuI2SqpIxQ37s4Spz7SaNeoetSEO1HAzboOzaZFyD1cAlEgYykQhVA6HRl9WwMx28dBpbqEhV53oQoegx6X6L6nYdW2mQTxnUthp0fImQAWlLlbGQWBrYlivntqrMPbvKoSGDI8Ma250ETxHsHtLxVYux/hSuqXB1viENOx/3l/OLf+83nv5Tq9S9LSBiKdbPXluvRn4v//D9O1GTiJ0HDlDcWOIrT13BseDKsk8SJ9y6M8fJlQ6JlkM30/hem4xrMTaUJopDqvU2tuoxlBco0qfZ7fDKxRZKr8pIKmSuIsnZBmoNpisJhwZU5puCXqBSytmMlVRE3GVlM2SlHtEOJLpqoOo3E3Ajy+Aj797F3lv2kNhDXLxS41uf+X2UuE7BSsgXTFLZNB0p0TQVP1IQiQQUmt2b55OeNCkWDIkSoBoaHa+N123QWPoWXrvJ/ltuwwzW2WdYPLQn4A9eaiEMG0XYBKpLoKQIVZdcKiFnQqxoVEnjC5sDIwnZ4hBHhqYYzFn0p3XSpoqhgef5bNXa0uwuk7avi621iI26RzGjybaE2WoXN21juXm6ionibzI5mmHXpMlKY43rWz65nM3eQZtMeYitpSV2jGToSiWoVJtvq0Ld2wIiCuONCGVu/97+KYKGvHS5xUMPHhJvnlhjuxlwZG+OYSvNs6dWGGyaRDFCNxyZzpZIkkTkbJ2p8aLsbG2JVs/Hylrk7BBTTVipBoRZjeuVhOsrEd1A8tYaxLHGal1wz6Qi7j+UlWGc4HmBWNhos1YNiBIdiYZtgmUoeL5Oz+vxwUd3cccdExj9+3nz9AJPf/p3SHo1ClkFR0loYZHNaVgihWFZqGqMoqvIoEbPS1DNFDqOtIyYTMpApsu0biwwVlSwurBx5QRxFHDbsbtwdMEHbqny4uUmC21dCN3AcFxUJyPDVJHETqM4OgNOxEQmTTZfEveOJnL/7ikKhQK2EhP1WoRBSBj69HqCjq+RNLs0ZqDcV+T1a5t4nhTLVSlVVcexLTTTIkx04qhLPXSZ2rODK3N1Lq925VwlEZNlDzNpkS7kqK20RDald7t+uPA9A2Kj6nWPHyxshN0mJ86v8p6HDrO9Mi/bzZ7wpAbC5LFH72Ju7Rm+cnqLfK5E1pb4XgdNMwmlZG61I44OGZy73iRJ6xi6wXheo7YhiBKTtxZDhLDIGpJI3nytlXETsd0JGXRbPHU9otlRiBIFVbNRoujmdqb/iWfQ1Ni7o58feHQMq7SL11+f5pUv/D47yz1EorNYgy+d8RmfiDj+yE23chjGmJaORJKEHq1Ogmo66ImBroe4GVsshga/83JdHh42+b7bs5SzKttb57h6Jmb/oQPs3T3Mx+/x+LXneihuGjNfBCcndDcvzXSOTF8/e3YO8MBUnjuGBFZYxXDzBJ0mQeCztrJKt90ljkPqzTaVdsiQWRPb2x0U3aTZ6oGi0g0RjqHLMJF0uj3iyOfwVJG/9ol7iWozLG925eRAjgfuvVUOG1WqlYqotWIW1iNx+PDQtuV5b6sbz9sCIpPLx6tbzXU/8JJjt4xx6NBuTr7wMv39RY6nLBw1wtXgoTunWGsKPvGR+wm9tvjtJ9dlV7NxbIcbq13umjDJOYJmq4MfKuzsN7i0FdFLLGRikiQhfhRSyuiEiSrSLpxZavOA04NYJ+YmKAiJRCKTiCiK0LQYVUn4iQ/vZue+o5x4ZZ6XHv8jMoZPW1q8cLnDq9c9qu2AxA1p9ToEQRU7N4QjNJIwRCaSVi+h54XYKYc48cFyWNtWZLMb88x0xPW6x/sPGhzdkabbmOXiWx1uvfMWPnhPPydWqvJUKw+5fuEU+mS2kGPXyAA/dNduHthVwE7arM1flWeX6mw0lunPmZRdlWarx8ZWQwgh2W52ZaPdZsdABxmHLGzUCMMIw9IRii4RKhnbxAt8FFVA5PHqU9/CSVpkLY2jxw9z7K7bmD/zEqZlYUchGTcW82u1udsP7dp8O7Z+Ww91zk6vcttUQUWI948Nlq3a+ppcWd0W6VKfKA0MMje9wKXZCmnX5NjBEW6Z1MXJ09c4vRBh2g61dodGu8tde/OocUC9HVIoZMk5gsVKSMMTSBnhWlBKaTx2qy3WmyqbTWiHQtqGYP+oy2JdB1UjjiKkjFFUjShO6Pk+77p3iB/9oce49NYKV5//PKoacW4VPvtag1OzPonQGMxqdHx49K5hyvki3fCmbyOT1sAa5PKpt9istMhkHEbLGqWiycuX2py/XmGkr8Bqz+K1+YS5zZBS3iGrd9iu1BmZGGcok3CyksMojzE2Psb337uPv3n/FHuLOt3qBt1mBa/bpRspbDRDri9VeP7NGUzdFP2lEs+cnuPs9CpDuUQUlRZIOHV5mayR0IxMqr6NaVgM51U2t5v4sWSz3iZDF6/dYmS0n82NdSoba2xWWqQcISq1LqlCUbZ8+YWHH33XU7/35We/NysEgGEobxqqer3Xad95cW5D3ra3xMW5Lc7NXGHfWIbZuVWm5zf5uZ9+lO3tbfnatTq9wGVHX4allTYZUyWV0lE8le0bXfL5HP39JY5ORGxe8cm6xv8dg3jhYkC9dzM1wdA0ZrYkE8WI4XTCbEWQxCFCCHRdR+iCvjT85Cce4NrZWa688AQNP+CpKz6XVwKiWKKoGpqq04sSkiBmoxoy3hcQtjyacUjXy2BGECQ6KcdAeFWSlkcih7ixsEnVl8StiF6syQibkwtdcXm1wt170tw2vEoQqtx9fC+fiF1O6ZP81CMHOD5sidBrs7pRkZYI0JWE7WaPzZZAUVVqbZ+FrQ7NVk8OZ7dEteWhIMXOIixcW6QTCdY26tw+leXCdWQ+ZXJgVz+3DIZYcY0zSz4tP6YjLFwRyuHhMqfP3+DNF67w7gcPYziSUAlJOTk/G/fO3//J//NtFTN920DYtllt1tsnt5Lw9kRG2LbOrvECVxYaaKrCrTvzmKk8lgn1jS5RFJPIhPn5efryJltbbb796gKPHi1hGYJ2o0HK1tg7bHNqCSo9BUUoSBQ2mokEhEKCqhqi6wfy5HTI7VMGq9shjTBGt5yby7vq85MfvwutVeW1bz3Oq9e6XFyN8WIQQsd2M5BEjJc01poJHb/NjWWPO3b10FWDKFGJvBDN9+n4oOgGjhZh4uNLjfm1LiGW7EkLy7ZoiRyqlcFX4IUNnaue5LGkQ9qe5oO7dnDvRJp9Qw7N6iadVgMlbGKkTNq1GqsbXV6c7rJ3OE3J1ej2PJJAUq01JXHEwSGdgp0IdXSM509eRhcRUjdklAS876jJ9713F5m0SVrUWaz6tDoJl5baHLxrkEKxQL0dUS5nuHVvSSzOLxGEUvietxpF4fm3a+e3/ZTvX3z2fOw69iux0LoIlaXVOlem12n3fDq9kPHhPA8/eCutWh1TlQzmTCQSL4yJgkgKoVCwFCxdYbhsUql5KEhKKcGdEzpSqDcrtakaiqJhaMh82sSwHZIkZr0RslYLuHefiqnryDghjiIevH2QHW6DT//+V/j06x4nFxU6kYKla+Scm/WdChkL27bxpQ2qy42FFl6vjYhbJJGHpoRIebNCve95JFGAohtUOgaVtiqFkSMxS2RzGcx0Fqs4gN03giiNsZnex5drB/nSDZdTJy/jzj+JpUT09Q8wtWNSDpWzKH6DXDaNZRr0um1OXpjlxLlpAq9HX9pERh7ddpVbxxRqm9vEccSNhU32jKS4sNRho9Zmq9rC356hOneOymb1prta0RjryzI+3Mfaeg3HtXEsg2+/cEluNyNZq3fRVOVkECazb9fO31HBkEdvn4hV4g8tb3WKHT/i2nJbZIs5DFWQtQXj48OYhkG31UTGMbOVmCBSiVFRDIdGO2Q8l4iRPpPZlQ4ZVyXXN0jeiVncDGh42s24hYDBNEz1GWJ+07uZcyChGyocGNHIp1UWNkJKGYU7dwq++OR5nr0GrdBAU01U3UboKWzTIO8KdgwYrDYELQ+QCYYS8a6jeVK5En6gkDJDjOwYVy9NE/aaFBxJX9llqWPLr760Qqxn0ZwcpYxByhSiq9gklouaK+MOjHBg3y7uuv0w19d7bMxcZDBvUiiVkb0tpN8kjlViNYWmGhyZLONoCvNrVZI4RFMhiUP298OBfkWoAm7MLsvV1U1KuRQvT4dYlksQx8xdn2PmxjIbNY+F7ZtN6veWVfbvLInZhTVhO45wLFWsrLfQFBXL1Px0Pv/v/8VnT735dm38HZUlVA1rScTe+YGcMXVlsUYx77JzzxRBq8HKVoWF2Tn27xnHnRyjr5Cmf9inKia4MrvJiUsrrLQlT79V5Ufuz7J/VOfScgth1ECRPHzA5I9f9+hFCqoiWK7FrDUimU2lRBwntDsK7UDywuWIQ8MJjxzNs7jh8fnnVmj4KaQKIvEQmo1qOAghaAYBphExVFBZ2I7JpXWiSLBRa7FeSxjO2EQiIY4BoRHEgJRYhoZuGcxd38CPEjQ9wlICWoEt8q4AI4VMFUmVyhw9tJv/x/uPYMUe06Uc89fOi+nlquwbWUGVId1uSGwW8HseUeBzcWad16+u4QURSQIzy1vkjZD77xpia3MN1xRcuLLI3rEshVIe3WjRDRKur3rkxxXOrAg6vRhNAS/oUkgXsSwdz/MplnNkLJPtzTqupYhiMb/cVYwT34mNvyMg/uuJld7HDrhPF7KZ9w6VpampqtSQYufuMc6da3L+2hpBonPstlHy/TvpH6mR+G1OuoGYm+9RafroOri5NJOG4NJ6i8D30OmRN032lT3OrOjEUiGRElU16HQ8qagqQlFJ4phKS3J1Q/Lo/h5RVmVlu4CBgpQRsfonqe0ChKKi6CblHLx2tcV6U8WxLDTDotvrsLwd4+Y8pKIThyGR38KP5M0X316XJFG4PLslEqFJTSj4kSAINTQ1SzaTISgMsHNqkr/1ntsYTJt0u3DLvl3kbIO+nCk21taYX1iRVirP/NY8zU7AuZlNFjbqpFwL21DpyRiv2+X23RlhRh0U1+Ty9UV83xf95RInplsSVSedUokjjWbgs+3rhElM4ofsKJkc3D1IrdbEMB0GR8e4dnkay7EoFrJKgPGWNNOL/8OAmL8yS7D30AumIpby2dQuz4tk2taIAg9UnbXtFmtrZymkYN8dt5PdOYUSVHgkc4mDu/czPVfBzgxx4OjtGMka40d9zPykMLWQ1enLcnRsm8KJJS4uBzR8FVVT6PigKwqqCigq5ZxJ2oWnzzV4YJ/Lg/tdTlzv0uwlGIaGqt4soqEIga0nlNMJ11c0UHTCRCMKJGGosbjR4+7bbRRVQ082SYIWPT8ircaU3Jgojpjf9IikilCdm03aDBfPyDJULkK5n5985BC7iw43FtbpcxJm5+ZptxrkVJv1jQabXUVEzW0UVUczTK4sVaWpCQ6OFag2u3hdhX1DNvdPmUReh14Q8cqZGe7aX2Kt7nHiWgMnVcZ1NBRdYa2rg6GStT1iP+DopMnAYJHXT5wlERq17W06PR83nRLCtP0kMZ/6xX//1T81oPVdAwFgmM5iGLTfyLv67uVeIINuk42eShAGxHHEnvEcndomvUYNM1OmMHaU9NA4xTikf/Actc0mwq8hFR1HTSgND5MpF8iaHiODOW7Zm+fq9VWevdDl5SsRrd7NM4WqJOQMKZIEri/5MpE6z132OTTqcXzK4K1FlXpPJUkkQiYkMmG0AJWmgqK7OJoGfxI6jxST+bUGZrKBKQV4NYh6SARIhV7XBz/FVitBNdIIw0Fx0+huFsXKYqTz3HNwlId2FcXy2jaK35ROSsMUPl2/QbUWMVOJyaQL3DqeI0oEy5UWH7x3LysbVaqNFpV6h1Z9ix9+uEB1a0umiwXxxLdOkk0Z3HFggP/8xLQ0TRdd1+mFgFCIE8lQHg4OmMyvJhzdP4AfBHh+gp3SqFZvNqAdHykqUSyvRjL+0x0P/z/6jtsjvHpxJb5734Bl6cp7A9/TW+0emZSFKiRJIknZKrsPH+LG+Su8+uIbLF2/RnurShxESBxSpTEKk4dJj98lslN3Cex+et2ISErCTgvTTZO2od/uMd5vs1kP2Kh5uKZC0RZioyUIowQF8CKF1VpMRg25fdIkkAbtQMFSY+7c7ZI1Ys4uSRw3jaZqyESiaTcvVrri8dB+lajbI+h2sQZ2cvrcCppfZyQfU00MnjjdJbH7EIaLatrotiWMVJZCscDffM8REfXaNOpVZqavihw1onaFRk8KD0NutwM6XsBg1hCnri1zY2WbsNfBUmMW16oEfpfHDqfZW1IYGu3n1JkrvP7WnPjwA5NcnKnKFy5WSbQMlu0ShAEpUyXy27zngEFfSmArCfcc38vy/BKarjEwUCQMI0wlplTKSi9Ifhcz9cRzp6a/o2Yq31Wt6xj1ue12cCZl6ffGQk1qtbrIZ1M4tsXM7ApX/+gluh2fKAwwz80z0edwcCrP7r1DTN1xD51mk5VLL8mt2evUl2eobq4jVBUzk8PUI/r60mTSDod1j+wDNp9+KeDssk+traMqCpqmoCoaMolFnKicW03YbNblwTGL4bSNlBbvu2+cb75whSBKsIEgBikEPT8kiiKWt0MqXY1hMyKMYuIoxtQVMo5GtpjhrdmYXqBKtBhF1VGSEF1XMWyT43sGxVhacGNxm3plnYKoy0ZNYXaljZHJy7mlKt9+cx5DF5y9MieFjJlbrWCqQBJTa3R47LYid09Z1FdXqTeavHryOg8c7mN0pI/PPj8vvETBVBLZqG2xd7yPD90zSnVzjsvzdQquwZ0HRwjCgM1KnXLBRfhtGbSa7BjNC2kYK4ZQv/rz/+Gb33HPjO8KiH/9pbc2/84H9n3BEPKYbQi1Gwv27R5leXkLVTMQScT+vSM8+Mgd+EFCJpdD7W4g8Dn59NOsLP4Bm5tdIt1lcjzPwQM5xu78ftKjB2hceZL6ygytlkcYJgzk4ENHDLYaLRbrElXX0VWJpoag6wRBQhQrzNdVhsoq33dvP5O7dtHXl2Z7c40dYxGvXPSZ3lbR1JtvOeIopNYOWWsmTA6DZpjIOEARMUnso2oGN5bbBFGMliQoMkARukikYLCU44O3T9LeXGZIb9PsbMuGp6HaWZY6Ic1KjetLFarNDr4fsmloTBRN0qZGo9mi1W5zeHc/xyYsuj2JNEy+/PXT5B2Ndz14m9RMS0z1p1istTF0TTimkA/fPsQjR4t841tXOL/Y5oGD/YyNDXDp8g3Wq11yaYMgSjBUZBBJvDh+OpXPXvhubPtd9csQQqBp2teDRFzWVRTfT+TS4hr1RhdV00gQdHsel85dQXo12puzLC0u8eKLZ7hyZRbf81lpqZT6stx+10F2P/QDFPfcQ73a4MaqZNPLoqWHGZjciZvOMpDTeNcBG0eLkDcTk8WhMU3YhiQBpEwAwenpOmdubFJyQ5TeJrsLAc3tBtstH5IQz/NBRqiqgh8kzCy1UA2dRN58xyGTCNvW6PgB15dvdr+TSEpmiGlaFHMp3nNogIm8KSuVbXl9dp1TM20urQWcnatzfaXG5bl1atUqBD2II4IwYnW7Q4JGIgUTgzk+cnyQqLlFZWONz3ztFPVOyKP37iedTvHW62/K7WZAFMf4QcAdO1PcUq4xe/pFrs7WGMybfOC+PUKGoZif3xLZjEWuWKDZTcjk0qLZjarNTvC5v/0rX/6uWkB/1x11JsdLC0sLa58B9pWypra43pKqYYqR0SEWl9Zotdo88fwm7SfP4poKpi6Y6DPYNZbi+kpEoWCxbzxLun+MSj3ga5/7JZ5+4RJD6YA4TvBCwZ6dA9x5/BB9Iya3qlVxcWWDE9M9TMvg/GKMFwp03UBRYmQSM1J2mBw0mb30FluLayy2oNrRODqq0vRiUe2Cbdvy0lKXnm8wuxYQYaLpOr4XIQQ3y/y1Y1arAYZui6l+Qx6fEmAFjI10eWRvkUo7YL4Bs8s+y9sd0fU8qQopvV6XiT6X2bCHjGNh6jpRDNV6i4VGg3uP9PPJB4aE1tsmHOrn0196RS6u1bnn0AieH9CrLjG72eZGJZG2WyCVSfPa1SpGWOP+XQZRDPfu72O4P89rr55jcKjIQNlhs9JG6AZO2hb1rd6LwtFe/27t+l333Hrq5DzH9hTXvCB+JJ/S+pvdmCROxMDQIGEYoYmI8bJJvZNwZSNmvn6z8GerGWIbBn1ZA0sJ6dU2ee6pl/nMU5d4dbrFWjPi8orHWt2nXa2ytV5hdGqnSBkRluJzerZz8zxw8wUnQSgwdANV1ZAS5lbqFNU2b0y38PyYb10OuLIe0eqGouDEcjwT02/F9DsJrp5wfF8OVVHoSpsrs1sMpyM6fo/zCx4TQy6TRSFShiYu1SwqyjD33nec5Y06l6aXCAOfsqPTl9ZYXNkQli7EVsMTi+sNocQRAzmHwA8QSB6+rZ9PPthPe3laqKbJ1586w7Ubyxw7MEQxY4EMcVWf589XmKk7aP9Xe2f+ZNlZ3vfPe9Z77n773r6979Oz7wtaRwJtYMnIQa5AQcoYYpvESew4qUrlh9gVUy7HeMOJjeMQm1ghOBgMeBMYGwkhhEYazb70dPf0Mt0zvdx7u+++nf3ND2NVOa64bJCEENHnDzh16nm+533e8y7P14jiuZ4wdIW79mVRPZtyM+T+E5OsraxzY70icrmkrNU61Kt1dk4PCLvr1gIR+ehHf/+bb4wJ2wMH+hsNO4gryPssXVEcz8cIWyKViAhPmEIXIbm0dbsTXdNHonHvnh4xNpQWc6s1xvIaQgRcul7l6/MtuoFkuy1xpUpfQqEvpdEb9amUm/T0ZoUeNlku2HKrKQklSFQURUP+deVrOSFjWYGhBPzpTMB2R0U3EjRlkk4QY72usLANm01By1Podl1O7o0TNQS+mmT11jZjqQ4LRZdnZlyKrShLlQi3nB42gh4OHtzH0V3DVMplnE6DlCEYSahM90WJmoLziyXm1+po0sfttKnUG0jf4fF7xvjHd+eE5rWFZmp85S/PMTu7ymRfnJMnj+B0XAg9hN9FJaTQNgiFwnjeFMf3D4iHjvSyeH2TXdMj5LMxTp1ZJJYw2dquUShVZS5jkYzpYqvq/ZESsX772fM3vqNy8aoF8fy1LXliZ3alY/v39Kb00YihgaoJ0zBENptkdaNKLqESj0e5WbIZSKocnkgKRTPllaUymaSO73r09ydJaCGZuMlGQwMlQtvXaHQC9g5qxFRfBKoJeDJlacQiBuW2xJMRFEXDimhI6ZOPhyQjvjizGtJwTTwlgUcERY+gGRaariEUhUCqeNIQlVaXt01p5KIhgZqgsLnFUMrlG7MOL17vIvQEUjUJjRhmqodH7zsoxnvjQgna+K7N0y/OsbZZEqYaUKw0ubxSw3F81NBFBB6T+Qjve8cEU9EGbqsjjIjBl/7keWaur7F7apC9e8dFtdoQlqWLTrNNrdEmGTPpiSviwHRWfOjRccZyEW4s3ETTFI4e3cX5s/O0uzZWzMC0ItLUdaYnckq96azaofrvPvrk89/WyuRrKgiAswuV5qHxtB2G8pFkVDPXyzZBCE6nLRAKMgzYOZwgohq0Oi5m0MYQHdarPusVH1MExDSXgXyU2ULIZl0nYkYJQokUkjiuSOgSYZhyaChDYbPOSF+SfeMpOrZPte3i+Q6B2xbDmVAslzwqHRVdvX1DrCdhYrsBhJLpPpV0RFKu2Th2R3RsV0z2qRwYsxBGinJxm7QV8IWXG6xVQqKWdXu31YyRyPeJd961l7XCFrV6i9nlTdYKFdH1Q24UG5RrTbqdNq22TTqq8fhdo7znnj7Ro9roIqRUqYknP/css6sVHjw+yGg+TqYnjRbY5FI61e2qaDmh0AxN4HvkIgHVUonZ65vStl1O3nuI5aV1rq2UmZ7qY2iwj1LVIRNTBYig6Yjf8g39j56/cPM7NnGFV2nk+gqGLv686cgH9Zb7oYguZKHcEvm0IQcH+6lUWlQaXe7emyQMA84sF3kobXJwIsrnTtdYLMHefp1KtyNO3QhQ9ZhUVA0NnQDJVtfjeEzFEC5eq0FUC1FCj8GRPPkei7OLdV6aqwlVQNdXaQcahqkRNQ26tkOtaaOgoYiAnKXQ6voEgSvg9l7Jja1QhIEnVeETuF2KZYfNqoemm7cv6hpRPEUnHrOkoUix3epSKJVYvlkQ3W4HpMR1HTJRjXa7zd37hnj8RC978lIUby1jBxEuza3z5eevSkVXOXl0XOzcOYpqJbg5c5loxMDIxJgcH+DWZpWu4xK1bn88t1qOdDzJ4w8fpl5r8fJMQUxMjdF22rK9tin7b4++olCxvynM2O/9p9977nvDDP7sYs29c3fvjOcHdyRNMWIYhjQNnU6jLWIRQb0j6XTaDPXFmF1r4XkBhybizBZ9rqx7LG7DVlsRmhFF1SxUXUMQ4AYhMV2Kh44N0j+YFc1qldPzLVqOIJ9Wsdst8klDHN2VJxox2Kj4tDxNKqqBqoDneYRhAEgsU+NW1WOtGghFuT1ySRkSi8BDByxhJXvFykpB1OyQr1xq4KOBFkMaccxMjmQ6yZGJHNvbFbG2VhDF0hae5+PaNr5ts2PA4r1vn+ShvRaiMEdPXwbfhz97+jxfeXmJQ3sGuW9/H4f3jXPzRpGl64tkYj4Q4viq0DWFWEQjFtVxvJBCzWG7HYp3P7BL9PXlxFe/fkWkMjEMLWRxtURvOsL4UJrNrfZKoOk/8x8/9cK11yKXr4kgAM4slKsnprObQRA8mEto8WrToeOGBGEoml0PTzWxFJ/hrMXSWoueKLQdhVaYxsfAsuIMpg1+4I4+0qbL6rZNMqLyrsM5Du8bEPFMksWFW3zlaoczCzW2Sw36sxbjQymh+D57JnvZO5Eml9DoOj7Vpo3nh7f7KSgCQ1fouCGgChAoAkzj9tzjvt0RkukM28Uqy9sO37reRVFUNCOKakTwtSiJVIJd/Qkq5apod7o0210Cz2H/eJYn7h3m3ilIh9uoYZNQlZw+e40n//Qi31qokYwbxAzJ0+fXmL2+wfRIktGshmmoqIZOqW5Ta3SFKgM6bki54RKLmjxy/w7yvUmeffYKWy2fXRMZSuWGbNmunBzK0Gp07Xaof8wczX/x6efmX1WpeM0FAXD/4YEbzY7E94OT2ZSuBkIjFCqpmCY8X7BebLFj0CKXNJi92ebgRJSRfIJbZR/Hh92DUf7pI73kLYeLN+ocHY/wI++cIjuYZ/7qgri81OTUjRCHCIWGS7ncJXQcMuk4I+P9hM0yOdPmjgP97B5JYFkRvEDi+D5t2xNeEAhFVaSmqRi6KjzfpWvbHJ8wGM6nqW/X5JnlFjMFiaqot60TUZFmXMRjMbFrMC4atQp9WYtjO3t5+FAvJ8ZU2F5CVzxMw2Px5jZfe36OhfUmQ6O9nDwyxL6xOHEjpB0obDVccjGFiT6L9YqHoqnoukq71RVBELCyUWFxrcY77hpnaCjH009fodLyGeiLEQQeUo2yd3pQ5FIRbhabn+sEfOznP/Gs/VrlULz6R/zf/MQP7EuJ0PudHQOR98Zjlqw2PHThinxvD/FsnvnLc+SiLpt1nxdnyjQ9DVdPsLBho6uSn35siGP7e3GNFIODffQNjXHtpa/x9NOXuVTUxEuLnrTiaUAifAdTdrF0n6mBGIemMuwaS5Ad3cHqwhJmJIZiJdluhhSrXbFZblOourJtS9q2L0rlGna3zodPRuX7HzvO8swin3x6jbMbglgsTcSKkMn1Mjg2Ko7sHeHO6ThurUCUFo1Cgf6hPmLJNFulbbmwsEJh5SbZtMXBu44zvf8AMbUNoUdl4xblQolGs3N7RTFucGVmnWLdJ5820YVPGIQilIJWJ2DPniF279/BN752lo405dTUALmMxpkLKwjNYt9UlsJm+bn1hv/jv/Dp0zdey/y95oIA+DdPHJzyHfe3pvrMhx0/oFJpiETUYqC/Dx+N6wsrjPfpNF3B186VGOjPcbMScvVmjUNDFk/c08Od9+zFTI1QmL/IU39xli9fdSi0hUim8zLXE8fxVNq2wLFbOJ0qodskbQl2DsU5vGeAyckhejNRVOnRbHZw2x0iERPNjBBKAZom6u0OK6sl2uUt+b73PcKZb77AqdlthobzTI3liceSRKMWmWxOdGplDC0knh2WuPXbvlibDS5cXWFpcY3j0yl+9AMPMn34OJG+adqFJfzmJr7UsDsOvt2lXSlS29yk3bW5vlxipdCi0bKxDCnqLQ/LMPmBh/czOD7CSy9ckUI1GB7OMzGRZ+nqZZY2HcanhsTGysZs0+PDP/e/zp95rXP3mpaMV3hptljdO5q51Gw5d+WT2qAQgkbXA6FgmSp+qFGqeQykNXZOZNnabjPUm6DjBcytN1m+VePGtXlmzpzj7MWbvHjDZ6mGMI0IiURSpKIaGb1DoEQIhY6ixyWaiSMVNmq+mFupMbu8xdpGGbfbJWkqRKMGcUvH6XTp1GtkM3ERk11SNEjFVMZ2jLC5VqRU2GZ8KMvOkTSGCAnsLulsVgTCYrsl5fJKgRfPLvJX37zKuctLOO0WD981yUd+4ocYHO1HM3U8s5/SVpWGrRD4PqWVZW5cX8H1Bbom0XWdVCJCxFAxohanZrZFpR3yxKNHGJ0c4VvfuCArdYeejEF58ybdaoFk0qJnYICNW6VWuen97MfPVv7CKddf89y9LiPEK3zw/onHkpbyeztH031rxWZYrjmM52MoqoLthLSabXaMJ4kkkrx0dYuX5qrcrEkCKeiNC3bnFTJGgCtM8fUFh0wySqgm8EIhI3RIRCMEMkAaSVAMWW+6hKFCt9MShDaO3UQN2uRiCv0pnaSlkkpa9PVESRgCU4OY7rJjPM74oTu4eG6Ocy9dRIvE6M2lsDGptVyKW11RqnXodB0ZNyRDuRhTYzmymSSDOYsjdx4FPUok28/M+cu89NzL3Fq5hQxD4okYO6eHhRl2OHVmiUQmLQ8fmmaov4ftzSIvXFxls9wVD963m6mpMc6dOi8rjQ6KEpLPJrBtV+Z7IoztGBNLN7Y7NzdqHxdW8pd/4dMvdl99hr7Lgvjn7xpVPV//Z5am/OK+qUxKU9Vw6cYWbiDYN55GNQ1WNxuYwqO3P8ulhQpfv9Kk1NHRFZ+371AYzyJ2TvRRchJIQj755WW2OwJNUaSuGfTEVe47lGH/jhRfeq5MqR2j2r7t9R14LrbdxHU6hEgCzyb0HTR8NG7bMDx+coyffs8g+cmDfOu5qyzPzvClCx1Wyx6akGQTOgnLZLDHEDsGDJCKtGJxmp2AwPN44qEdmPEk0ajg1Mur/NFXLjFX8sgmTaKmwmhSiHv3ppnaMcj89XUuLdTQdJ3RoV559OAkle0ylqWJWDbP3MUZCXD0xG4y2Qwvn56j0erKg4dGWV6uOBul1n8OzMgvfewPzrRfbW7+Ll6XkvEKZxfr8sho4lIgRc1x/bcN9adijutLRMiOkQwnHniAg/c9QmtrhfXVTY4eGGT3aAoFQbHuETEURrMGmaQpDu4foVwscfp6jdbtnUmhqoawAw3flxS2b9/dRAYEEhCgazDSa2EaOp6wMMwIVjyF0ONIoaJrkvc/PMrxAzkURRVz11aEpYdisxYyVwwI1SjtwKTmRil2omJ5S3BuxeOluS0uLJc5NJGk1+xS2CyyuVHiv31pjktFcKVGw5YUGj6lJsI0NQ7s7CUeM9jYqEnfsfG8Dt2uy6FjR+jajli4Oi8zKZNH3vuPGBkfolIssFVqyMm9u6gUy531YvMTXcX42K989mzr9czZ6yoIgAsr9eDwePS84yublVrnjv5sJGkZmpR2E2nXMVQJbpsrs5uUym3GB9PsHkmQjGislFxKNZ+YdLEikmRC5/COlBjqjTPVHyNm6dTavtB1naXNLpVWSOevG2zI0GVHPiSp2Ww1QyKmIeOmQioWEX6gYmrwnnv6ePeJBL3DQxAbENXiFplMnKQeiI2qEDZJjGga3UxixbPCxWRobARTV7hvf447J0wqdZtkyuLCfJmvXm2hqAbpeJShbIR4xKDpqeLymkPg+WQjISubbWotj9Gcho9EUxRqlQa9acHEkIkIu3LmzAUW529i5ccoF7ebG+tbv0E89cu/+OnTr6sYviuCuC2Kpjw8GLnqS7G5XbXvyuXiyZ60Lm8tLLN0bZatUgWhKFQbDmubNXriCrsms0zmo0Q1BUUTLK5sE7dUBjM6R6Z7xJ3Hp9k90cuBncNEvIa4drMOiokixG1zNqeD43hsVB3arpShvL1D6noe9+yJivt3R3jPPVlGx/MY8QwbNzZEu7KNIgSh63BwMoUVi4gbBQfDtFAIMXUFDZdOq8mduxLkIgHPnC2RivgkLJ2h3gSmqrLRDDF0g6Sl40sVSxfs7FUJOy1ubTlIFHYNm2RzaQxNRcVHFT6B05YXzi9hJjP0jQyxXW03b94q/nID9Td+6TPnOt+NXH1XBAFw4WZL3rMjPROq2q1CuXvMccMeIxKV69u2bLY9oZkWPZkk+XwPG8UqxVKFZFSnPx8VNzeq4tS1kphf3qLbaFAtV8XM3DpW2GXQ6iK8NmbMYrI/Q6Xl0+52UVXwpIIXahKhEAQhjuujhDYffEdGvH2PSTyui0bdEYHv8MnPXGRlrcb+6TRtG0BgCV/sGouJmeUt2rZHGAR0HZdGuy0SZig6bZtnZhuMZFWGe016YzqnF5sUGj5CNWnYCm0X9vcpvGt/jFIDhvsShF7A3skkg/k4nh9Sq3fI9kTp6YkzNj2GGU+Jq9c2yqVy/ZdCI/Lbv/b5y6/LBPINFQTA6aWafPDI6Gyn61/qemIyEjFGTEOn1vFBCJFJx3Acj95cmsHRYRYW1qnWGuyZ7BF7p/Oy4wmurDYpVB2KrVCcmqvg+wGZhMFEX4TpvI5rtyk3O3goZBIm+VRE1FoOA1lTvG1PXDx+hyWyooHwbTG89ziZvgGe+8Yc1dwPsli26Dc2GchFqdc62G4ghnMaUghGR/rZLldxnA6GKrm11WWh4NJwJYtFl7YdslzsMltwSSaj2J5EEyHHJyIc3dlLT/8gScOnWCjT6Xo8cGc/e47txpYa33x5mWfOb8mMJUDVuLZYvlaudn/WVY0nf/Vzl7+texVvKkEAvHCtIM8vV1bu2TfwrO2rMRGGu6b6o6ZhGLJY7QgUBUKfu07ewe69Uzi2y8qNNaK65L5jYxzbP0rE0FmruMxs2OL09QqzqzXqzbZY2GgI1+nw7rv7WVkvc2JvHx95bIpotyz+xfv28/i9vejba4SOy8RUn9CsFDdWNviTy8NMv+MDnFtoMzMzx4EB+3azctcXqxst3vPQDu7bmyShBTz2yAl6LcnK2jamrrJvqo/+/gybFZ+ZW13iUVM8fKBX3D1l8dixPn74nQcZGehlY3WF5dVNqtUuh3ZnOfmD9xEZPMb81TnOXNqQA/kEsagVzq3Wv1Zpef/q408tPfPitdK3fWr6TSeIVzg9X6ofme5/tuPJzXrL3W1qIhuNWhTKDamFjuiWNxkfTTM6MUAsqrJ2s0hxs06uJ8GOiQHetm+I3cO9mLqB5/niiXcd5dH7phnKCHHk6E5xbP+IiIZtdo73cHRHkrBTv93+OJYmm9TJj+0Uqi741F+16U6+jwfv3SVmr98SF1cccpEmhyctoUsPXdPk5toWYavIvXcMoas61ZbBg/cf5cF9MT70/gc4PODjNDv4rs/9B/vEw/fu5uRdB0RP2mJ29gbnTl8R47v3MLlzirBW4J0PTzF+33tZuDTLt549I5stR+SziXbHUz4bKtq//y9/vjj/6iP8JhMEwJn5gre+Wb0wMtx7ut5xexXCiT3T/frIQJJ6rUV9q8CVi/N02m2aDRvbE5hWjOXFFVGrNcXIQJoTewfZN5YRWtghOzDM5HgPzeK63Hv0KMfu2E/EACFCyoUil+bLgGB0MEUiafLUM4viC/O7+eCHfkgcnO7h7Pnr8vy5a9wshxwachnq0YQMfBZWKtTrbfRolLFdh7nznjsZT3fpT0O53uILn38WFckTj+zn+LE9wg0ULl2c45unrohSzROehKC1xfRIhCNv20ci38vc5eucOXWO6zcqoqcnMa+YkY8GUvz6r//x7NYbmZPXdWHq2+EDD+7MWAo/GjeVf52JqaOEoQzCQG6WatiuL0b6EkQMjWgsjq4bFCtN6s0OKBqpRFTgtCjXbfYf3cu+qZy0K9uYBnSbTbbLLWxfEEnEOLwny/CO3dxa2+Tf/tebnK3tFA889igD8Q5f+N9flG2ZQjoN3r2zJH7ygZBm25PVrs5WqU610SWZMBnrT+K5HlI3+eqZEq7d4dBUBtWIsrrRFPFYhIjwMS2LiGlQa7S4vFCUug57RtJYeJRbruIokY6im38ZjZm/+OtfvHL+jc4BfA8JAuC9904p6bj5NmT44xFdPpYwwmw0HqPa6AjfdkjGIvghQlFVYtEIjuOyXevgBVIMDeXZMZbk5TNzlIr12246ikZvb4Z3PHoH3cI61UodQ3GY2LuHpeu3+J1TUc6vR4SZHMCrrUjfbqHoMTQzJY7vsPjw/us0m03ZcSCZjGDFYixvdlharbBdKhONqPT1pXns4X1cuFpgeXmLaNSkL5tAlQGJVA+lcpt2q0XXsfEVQ2qhryQj+J6in/aF8ruaJp76zT+br77RsX+F7ylBvMKPPbLbVBXeLmTw4Z648cBwX6pHSilvbVRkpdEVza4ncqkoiaiO64XEElGxUarzrof2k1K7zC0UZRgb49jdx8n1mLQb27z89Rc49/I1DM2jP2uQTiV58lyUi2tCKEYC/K6UWhIlPghBKE6Mdnn/rhVuFup0HE82Ox77D0xxfN8IueEx5peK3Ji/Si7qk8pmeelyGcOIEjc1urZDu929fRpcUenvSzPUFxO1ajPY2G4uOkH4B0I3n/zVP7yw/kbH+m/zhs4h/i4uLG0H5xa3l45M5/+ya4fztZaX8bwgH7UMc3Cwl1wqJhQhqDVtWrZPteUgpM/ZizfotLscPrqbt//g4xj2BvVai7mXXqJdWedGqYuqCnoSKrGIJrpqn5hpTIKVBdVCJifQxu5GCFU8NrnGaLKLFonIja0mSwUXu9slnkgiO3WGhwYw8Xn5wgovnFvD8wVdx6frBIShlCPDvYxNDNHbn1GEdMPidm2+WHN/txvwc6uu98ef+tJM442O8/+L78kR4m/zLx8/kpNSPiLD4J8YSnhHLmFketIx4YfIjh3I1Y0yKh7ddgcjEmG4L8GxfX1cnrmJL4HQw/N8zl+vAyFHJiIiaqgYiTyfmD3JSrsH2T+GYqakUttk3JgXPzl1Tiq4rG5WeenqFu840U9PVGP1RolM2pLpngxb5TbnllvoukI6ZtKTSZDrSTHUnxK6hqhUm51StT3Ttv2nhKZ+vpkdXvjUf//Ka3LU7fXiTSGIV/ipJ46nbds+JkL/IV3wUDpm7M6kIjEhJO1mK0SGHLv7mOxUC5w7M0e97WDpkuWNphgfybFjMseFmSIicMnGFXoSJre8UfE/5/bh5yakkhxELL/A+w+ucSBeZKPS5tZmlVjU4G2HenGbXb5xZl0mEzpjfVG0aJKB0VFWVoooQpLPpYRte16j42xUG86LXiifCoXy3PyP/M7mM++9/40O3z+IN5Ug/iY/9q69A4oM74LwEYXwZDyiDkcU1yqXG0q52pXFekB/LkrL9thuuJw80Mv+nb3ixYsbnJmvcdd0lMCX7Jzs4wvXcixY92Cm+phsPM2jk0VCz6Hp+Dx/qcixSVOm4hqaEJhRi6cvlIlqoGuKyPfEpKqpbjQaKQaoF9xAfF0q6nOeoi988otnvqurjK8Fb1pBvML737lX1YJg1Pf8w4YSnIio/oEwlLs7jhxwvcCMWZoyOpgE15HNepPVbZeZNZtjowa9KUNGo1ERS6b57MVeQivN+w9sUC9XUFWF5Y0mczdrcle/JnaOWmzWFJFLRcKGIxzPl1VDF6sIdTYQyjmEcjpQzPnf//KF78om1OvFm14Qf5sPPrwnpipyQgbh0SAMd2oKY7rK1Ha5M6CpYTJmaZbtStVzHPqSmuL5PlMjGWpeSqjJNEkqLN7qYBqqWN2oBFFTccKQTiQaKQdSmXcDORePmtdMQ5sNJTeNaKz6ic+f+o7vUn6v8X0niL+JV7/Kz/zYR8xqtZoyFNkL9Espex3XS9mOb0bV4J6oET6eMKS67+A+YSYSXLgwL1xpddqd7h8Wq63zMcsoarpeCKRSQBHFzz8z86YeAf4+vq8F8ffxgft3TEZU/9PSd05MDyWkmUwxc8tX4vHol1CVj/zmZ5//nvw1fD35nlyH+G5xZbVcvWv/pzpShg+EvmPYShotml4xDfU/fPwzz/2DHGi+3/iOWgp9/yDwtcRTUrP+1JO6VK2ki6L+fuh7L//8T/3wG/1yb1BE3oIfeefBQz1W+GRucHyj0Ah//Lc/85XNN/qd3ij+vy4Zr6BF+ko7R2I13dCe+ZX/8dV/sJXAW7zFW7zFW7zFW7zFW9zm/wB8c3eP9mVQ1AAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyNi0xMi0yM1QwMzo1OTowMCswMDowMKLCzrYAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjYtMTItMjNUMDM6NTk6MDArMDA6MDDTn3YKAAAAKHRFWHRkYXRlOnRpbWVzdGFtcAAyMDI2LTEyLTIzVDAzOjU5OjAwKzAwOjAwhIpX1QAAAABJRU5ErkJggg==" alt="" width="44" height="44">Your NorthStar <small class="northstar-version" title="Running userscript version">v${VERSION}</small></strong><button type="button" id="${ID}-version-update" hidden>New Version available</button><button type="button" id="${ID}-inventory-toggle" aria-expanded="false">📦 Inventory ▾</button><button type="button" id="${ID}-map-shortcut" title="Toggle bigger map" aria-label="Toggle bigger map">🏞️ Bigger Map</button><button type="button" id="${ID}-toggle" aria-expanded="false">⚙ Settings ▾</button></div><div class="bftd-body"><div class="bftd-colour-settings"><h4>Highlight colours</h4><div class="bftd-grid" id="${ID}-colors"></div></div><div class="bftd-map-settings"><h4>Show item types</h4><div class="bftd-filters" id="${ID}-filters"></div><div class="bftd-actions"><label><input type="checkbox" id="${ID}-show-compass"> Show compass</label><label><input type="checkbox" id="${ID}-show-rings"> Show rings</label><label><input type="checkbox" data-pref="compassTargetLabels"> Show compass target name</label><label>Ring spacing <input type="range" min="2" max="12" step="1" id="${ID}-ringsize"> <span id="${ID}-sizevalue"></span>px</label><label><input type="checkbox" id="${ID}-sound"> Alert on new target</label><label>Sound volume <input type="range" min="0" max="100" step="5" id="${ID}-volume"> <span id="${ID}-volumevalue"></span>%</label><label><input type="checkbox" id="${ID}-ring-glow"> Enable ring glow</label><label>Ring glow intensity <input type="range" min="0" max="100" step="1" id="${ID}-ring-glow-intensity"> <span id="${ID}-ring-glow-value"></span>%</label><button type="button" id="${ID}-reset">Reset colours</button></div><p class="bftd-note">Scans all item layers already loaded on the active map, including off-screen elements. Does not reveal hidden or unloaded objects, make extra requests, or move/collect for you.</p></div></div>`;
 const compassArrowMarkup='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M 25 16 L 7 7 L 12 16 L 7 25 Z" fill="currentColor" stroke="#06141a" stroke-width="1.3"/></svg>';
 const compass=document.createElement('div');compass.id=ID+'-compass';compass.innerHTML='<div class="bftd-needle"></div><span class="bftd-compass-label bftd-compass-label-first"></span><span class="bftd-compass-label bftd-compass-label-last"></span>';
 const searchLogo=document.createElement('img'),logoSrc=panel.querySelector('.northstar-logo')?.getAttribute('src');
 if(logoSrc)searchLogo.src=logoSrc;
 searchLogo.className='bftd-search-logo';searchLogo.alt='Searching for items';compass.appendChild(searchLogo);
 compass.dataset.compassState='searching';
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
 const runtimeDetails=document.createElement('details');runtimeDetails.style.cssText='margin:8px 0;max-width:100%';runtimeDetails.innerHTML='<summary>Compatibility diagnostics</summary><textarea readonly rows="8" aria-label="Compatibility diagnostics" style="width:100%;max-width:100%;font-size:12px;box-sizing:border-box"></textarea><button type="button">Refresh diagnostics / check version</button>';panel.querySelector('.bftd-map-settings').appendChild(runtimeDetails);diagnosticsNode=runtimeDetails.querySelector('textarea');runtimeDetails.querySelector('button').addEventListener('click',e=>{updateDiagnostics();if(e.isTrusted&&runtime.ready)void checkPublishedVersion(true);});runtimeDetails.addEventListener('toggle',updateDiagnostics);
 const toggle=panel.querySelector('#'+ID+'-toggle');const size=panel.querySelector('#'+ID+'-ringsize'),sizeValue=panel.querySelector('#'+ID+'-sizevalue');
 function openSettings(){panel.classList.toggle('bftd-open',!!settings.open);toggle.setAttribute('aria-expanded',String(!!settings.open));toggle.textContent=settings.open?'⚙ Settings ▴':'⚙ Settings ▾';}
 toggle.addEventListener('click',()=>{settings.open=!settings.open;persist();openSettings();});openSettings();
 size.value=String(settings.ringSize);sizeValue.textContent=String(settings.ringSize);
 size.addEventListener('input',()=>{settings.ringSize=Number(size.value);sizeValue.textContent=size.value;persist();applyColors();});
 const soundToggle=panel.querySelector('#'+ID+'-sound'),soundVolume=panel.querySelector('#'+ID+'-volume'),soundVolumeValue=panel.querySelector('#'+ID+'-volumevalue');
 soundToggle.checked=settings.soundEnabled!==false;soundToggle.addEventListener('change',()=>{settings.soundEnabled=soundToggle.checked;persist();});
 soundVolume.value=String(Math.max(0,Math.min(100,Number(settings.soundVolume) || 0)));soundVolumeValue.textContent=soundVolume.value;
 soundVolume.addEventListener('input',()=>{settings.soundVolume=Number(soundVolume.value);soundVolumeValue.textContent=soundVolume.value;persist();});
 // Update only inherited paint variables; existing and newly loaded rings use them without a map scan.
 const ringGlowToggle=panel.querySelector('#'+ID+'-ring-glow'),ringGlowIntensity=panel.querySelector('#'+ID+'-ring-glow-intensity'),ringGlowValue=panel.querySelector('#'+ID+'-ring-glow-value');
 function applyRingGlow(){
  const amount=settings.ringGlowEnabled?settings.ringGlowIntensity:0;
  const style=document.documentElement.style;
  // Compute six bounded lengths only on startup or a settings interaction, never while painting/moving.
  const scale=amount/100;
  for(const [name,max] of [['blur',12],['spread',3],['key-spread',6],['inner',6],['nearest-blur',20],['static',6]]){
   style.setProperty('--bftd-ring-glow-'+name,(max*scale).toFixed(2)+'px');
  }
  if(amount>0)style.removeProperty('--bftd-ring-glow-override');else style.setProperty('--bftd-ring-glow-override','transparent');
  ringGlowToggle.checked=settings.ringGlowEnabled;ringGlowIntensity.value=String(settings.ringGlowIntensity);
  ringGlowIntensity.disabled=!settings.ringGlowEnabled;ringGlowValue.textContent=String(settings.ringGlowIntensity);
 }
 ringGlowToggle.addEventListener('change',()=>{settings.ringGlowEnabled=ringGlowToggle.checked;applyRingGlow();persist();});
 ringGlowIntensity.addEventListener('input',()=>{settings.ringGlowIntensity=Math.round(Math.max(0,Math.min(100,Number(ringGlowIntensity.value))));applyRingGlow();persist();});
 applyRingGlow();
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
 function applyColors(){if(!active())return;const root=gameRoot();if(root)root.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');compass.style.setProperty('--bftd-compass-color',(settings.showCompass&&priorTarget&&settings.colors[priorTarget.dataset.bftdCtType])||'#ffffff');document.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]').forEach(el=>{const k=el.dataset.bftdCtType;if(settings.colors[k])el.style.setProperty('--bftd-item-color',settings.colors[k]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');});if(typeof syncFrontRings==='function')syncFrontRings(root);}
 function mountPanel(){
  if(!onRoute()||!document.body){panel.hidden=true;return false;}
  if(!css.isConnected)(document.head||document.documentElement).appendChild(css);
  isPDA=isPDA||detectPDA();
  if(isPDA||isMobileOrPdaView())panel.setAttribute('data-pda-mount','1');
  return mountNativePanel(panel);
 }
 function active(){
  if(!onRoute()||runtime.suspended||document.hidden||document.visibilityState==='hidden'||focusRevoked||Date.now()-lastTrustedActivity>=60000)return false;
  isPDA=isPDA||detectPDA();
  const focused=typeof document.hasFocus==='function'&&document.hasFocus();
  return focused||(isPDA&&lastPDAInteraction>0&&Date.now()-lastPDAInteraction<60000);
 }
 // Preserve rendered visuals but do not sample a page without active interaction.
 function visualPageActive(){return active();}
 function itemType(el){
  const img=el.querySelector('img'),attr=(node,k)=>String(node?.getAttribute?.(k)||'');
  // Native item art may be resolved from srcset, a lazy source, or a native
  // accessible label instead of currentSrc (notably during PDA image loads).
  const normalize=v=>{const raw=String(v||'');try{return (raw.includes('%')?decodeURIComponent(raw):raw).toLowerCase();}catch(_){return raw.toLowerCase();}};
  const declared=[attr(img,'src'),attr(img,'data-src'),attr(img,'srcset'),attr(img,'data-srcset'),...Array.from(img?.parentElement?.tagName==='PICTURE'?img.parentElement.querySelectorAll('source'):[]).map(n=>attr(n,'srcset')),img?.currentSrc].map(normalize).filter(Boolean);
  const labels=[img?.alt,img?.title,el.title,attr(img,'aria-label'),attr(img,'data-name'),attr(img,'data-type'),attr(el,'aria-label'),attr(el,'data-name'),attr(el,'data-type'),attr(el,'data-item-type')].map(normalize).filter(Boolean);
  const named=/(?:bronze|silver|gold(?:en)?)[\s_-]*key|key[\s_-]*(?:bronze|silver|gold(?:en)?)/i;
  const keySource=/(?:^|\/)keys?(?:\/|$)|(?:bronze|silver|gold(?:en)?)[\s_-]*key|key[\s_-]*(?:bronze|silver|gold(?:en)?)/i;
  const tier=value=>{const found=value.match(/(?:^|[^a-z])(bronze|silver|gold(?:en)?)(?=$|[^a-z]|key)/i)||value.match(/key[\s_-]*(bronze|silver|gold(?:en)?)/i);return found?found[1].startsWith('gold')?'goldKey':found[1]+'Key':null;};
  // Named metal is authoritative; never let a generic filename or old
  // currentSrc override an explicit native name.
  for(const v of labels){if(named.test(v)){const k=tier(v);if(k)return k;}}
  for(const v of declared){
   if(!keySource.test(v))continue;
   const k=tier(v);if(k)return k;
  }
  // For numbered key art lacking a name, use the existing chest tier
  // ordering (1 gold, 2 silver, 3 bronze) as a compatibility fallback.
  // Restrict this to explicitly key-scoped paths; named evidence wins.
  for(const v of declared){
   const m=v.match(/\/keys?\/(?:[^?#,\s/]+\/)*([123])\.(?:gif|png|webp|svg)(?=[?#,\s]|$)/i);
   if(m)return ['','goldKey','silverKey','bronzeKey'][Number(m[1])];
  }
  const raw=declared.join(' '),extra=labels.join(' '),s=raw+' '+extra;
  if(/\/combinationchest\/|combination.?chest|combo.?chest/.test(s))return 'comboChest';
  if(keySource.test(s)||/(?:^|\s)key(?:s|$|\s)/.test(extra))return null;
  if(!img)return null;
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
  const root=gameRoot();if(!root)return null;
  const viewportSelector='.map-overview,.ct-user-wrap .user-map,[class*="mapViewport" i],[class*="mapOverview" i]';
  const usable=el=>el&&el.id!==ID+'-compass'&&!el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,[data-bftd-map-shade="overlay"]')&&isDrawn(el);
  // Anchor to the playable viewport, not an outer container with a header.
  const nativeLayer=root.querySelector('.items-layer')||(layer&&root.contains(layer)?layer:null);
  const direct=nativeLayer?.closest(viewportSelector);
  if(usable(direct))return direct;
  const viewports=[...root.querySelectorAll(viewportSelector)].filter(usable);
  const related=viewports.find(el=>el.contains(nativeLayer))||viewports.find(el=>el.parentElement?.contains(nativeLayer));
  if(related)return related;
  if(viewports.length)return viewports[0];
  const host=itemViewport(nativeLayer);if(usable(host))return host;
  return [...root.querySelectorAll('[class*="miniMap" i],[class*="mini-map" i],[class*="radar" i]')].find(el=>usable(el)&&el.getBoundingClientRect().width>140)||null;
 }
 // Mount only our pointer-transparent artwork inside the native playable
 // viewport, outside the moving world. Let the browser scroll it with the
 // map, rather than chasing viewport coordinates from delayed scroll events.
 let compassHost=null;
 let compassLayer=null,compassResizeObserver=null;
 function bindCompassHost(host){
  if(host===compassHost)return;
  compassResizeObserver?.disconnect();compassResizeObserver=null;
  compassHost=host;
  if(!host||typeof window.ResizeObserver!=='function')return;
  try{
   compassResizeObserver=new window.ResizeObserver(followCompassViewport);
   for(let el=host;el;el=el.parentElement){
    compassResizeObserver.observe(el);
    if(el===gameRoot())break;
   }
  }catch(_){compassResizeObserver?.disconnect();compassResizeObserver=null;}
 }
 function positionCompassOverlay(){
  const host=compassHost;
  if(!host?.isConnected||!isDrawn(host))return false;
  const r=host.getBoundingClientRect();
  if(r.width<52||r.height<51)return false;
  // Never change native positioning, transforms, overflow or world elements.
  if(compass.parentElement!==host)host.appendChild(compass);
  if(compass.style.display!=='flex')compass.style.display='flex';
  const parent=compass.offsetParent;
  const offsetX=compass.dataset.compassLayout==='center'?r.width/2:5;
  let x=offsetX-(host.clientLeft||0),y=4-(host.clientTop||0);
  // The usual Torn map viewport is already positioned. For a static map
  // wrapper, translate into its existing absolute containing block instead
  // of changing the native wrapper's position or using a fixed overlay.
  if(parent!==host){
   const initial=!parent||parent===document.documentElement||parent===document.body&&getComputedStyle(parent).position==='static';
   if(initial){x=r.left+(window.scrollX||0)+offsetX;y=r.top+(window.scrollY||0)+4;}
   else{const p=parent.getBoundingClientRect();x=r.left-p.left-(parent.clientLeft||0)+(parent.scrollLeft||0)+offsetX;y=r.top-p.top-(parent.clientTop||0)+(parent.scrollTop||0)+4;}
  }
  const left=(Math.round(x*100)/100)+'px',top=(Math.round(y*100)/100)+'px';
  if(compass.style.left!==left)compass.style.left=left;
  if(compass.style.top!==top)compass.style.top=top;
  return true;
 }
 function placeCompass(layer){
  compassLayer=layer;bindCompassHost(minimapAnchor(layer));return positionCompassOverlay();
 }
 function followCompassViewport(){
  if(active()&&typeof syncFrontRings==='function')syncFrontRings(gameRoot());
  if(!active()||!settings.showCompass)return;
  if(!compassHost?.isConnected||!isDrawn(compassHost))bindCompassHost(minimapAnchor(compassLayer));
  const display=positionCompassOverlay()?'flex':'none';
  if(compass.style.display!==display)compass.style.display=display;
 }
 // Size/layout changes only. Scrolling requires no JS coordinate updates.
 window.addEventListener('resize',followCompassViewport,{passive:true});
 window.visualViewport?.addEventListener('resize',followCompassViewport,{passive:true});
 // A separate paint-only layer follows the native moving world, not the
 // browser screen. Where no world contains the marker, use its map viewport.
 // Never elevate or reparent native sprites, scenery, fog or hit targets.
 const frontRingLayers=new Map(),frontRingOwners=new Map();
 const frontRingViewport='.map-overview,.ct-user-wrap .user-map,.user-map-container,[class*="mapViewport" i],[class*="mapOverview" i]';
 function dropFrontRing(el){
  const old=frontRingOwners.get(el);if(!old)return;
  old.node.remove();frontRingOwners.delete(el);el.removeAttribute('data-bftd-ring-projected');
 }
 function clearFrontRings(){
  for(const el of frontRingOwners.keys())dropFrontRing(el);
  for(const layer of frontRingLayers.values())layer.remove();
  frontRingLayers.clear();
 }
 function frontRingHost(el,root,hostCache){
  const view=el.closest(frontRingViewport);
  if(!view||!root.contains(view))return null;
  const world=el.closest('#world');
  const candidate=world&&view.contains(world)?world:view;
  if(hostCache.has(candidate))return hostCache.get(candidate);
  let host=candidate;
  if(world&&candidate===world){
   const st=getComputedStyle(world);
   const scenery=view.querySelectorAll('[class*="objectLayer" i],[class*="object-layer" i],[class*="objects-layer" i],[class*="terrain" i]');
   if(!(world.offsetWidth>0&&world.offsetHeight>0)||st.position==='static'&&(!st.transform||st.transform==='none')||Array.from(scenery).some(n=>!world.contains(n)))host=view;
  }
  // Preserve explicit native fog, shroud and visibility masks. If one is
  // inside our proposed stacking context, keep the original attached ring.
  if(host.querySelector('[class*="fog" i],[id*="fog" i],[class*="shroud" i],[id*="shroud" i],[class*="visibilityMask" i],[class*="visibility-mask" i],[class*="fogMask" i],[class*="mapMask" i],[class*="map-mask" i],[class*="visibility-layer" i],[id*="visibility-mask" i],[class*="shroud-mask" i],[id*="map-mask" i]')){hostCache.set(candidate,null);return null;}
  hostCache.set(candidate,host);return host;
 }
 function frontRingLayer(host){
  let layer=frontRingLayers.get(host);
  if(!layer){layer=document.createElement('div');layer.setAttribute('data-bftd-front-ring-layer',host.id==='world'?'world':'viewport');layer.setAttribute('aria-hidden','true');frontRingLayers.set(host,layer);}
  if(layer.parentElement!==host)host.appendChild(layer);
  // A static wrapper needs a coordinate conversion into its existing
  // containing block. Never change the native wrapper's position.
  if(layer.offsetParent!==host){
   const parent=layer.offsetParent,rect=host.getBoundingClientRect();
   if(!parent||rect.width<=0||rect.height<=0){layer.remove();frontRingLayers.delete(host);return null;}
   const pr=parent.getBoundingClientRect(),sx=pr.width/(parent.offsetWidth||pr.width),sy=pr.height/(parent.offsetHeight||pr.height);
   if(!(sx>0&&sy>0)){layer.remove();frontRingLayers.delete(host);return null;}
   const initial=parent===document.documentElement||parent===document.body&&getComputedStyle(parent).position==='static';
   const x=initial?rect.left+(window.scrollX||0):(rect.left-pr.left)/sx-(parent.clientLeft||0)+(parent.scrollLeft||0);
   const y=initial?rect.top+(window.scrollY||0):(rect.top-pr.top)/sy-(parent.clientTop||0)+(parent.scrollTop||0);
   for(const [k,v] of [['inset','auto'],['left',x+'px'],['top',y+'px'],['width',rect.width/sx+'px'],['height',rect.height/sy+'px']])if(layer.style.getPropertyValue(k)!==v)layer.style.setProperty(k,v,'important');
   layer.setAttribute('data-bftd-front-ring-layer','viewport');
  }else if(layer.style.getPropertyValue('inset')){
   for(const k of ['inset','left','top','width','height'])layer.style.removeProperty(k);
  }
  return layer;
 }
 function frontRingVisible(el,host){
  for(let n=el;n;n=n.parentElement){
   const style=getComputedStyle(n);
   if(n.hidden||style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||Number(style.opacity)===0)return false;
   if(n===host)return true;
  }
  return false;
 }
 function readFrontRing(el,host,layer,geometry){
  const r=el.getBoundingClientRect();if(r.width<=1||r.height<=1)return null;
  const {rect,sx,sy}=geometry,offset=settings.ringSize;
  const npc=!!el.dataset.bftdNpcType;
  let x=(r.left+r.width/2-rect.left)/sx,y=(r.top+r.height/2-rect.top)/sy,w=r.width/sx,h=r.height/sy;
  let color=el.style.getPropertyValue('--bftd-item-color');
  if(npc){
   const anchor=el.querySelector('[data-bftd-npc-ring]');if(!anchor)return null;
   const st=anchor.style;
   color=st.getPropertyValue('--bftd-item-color');
   // The native attached child already contains the measured tile footprint.
   // Reuse its local sprite-centre offset and native marker scale.
   const ow=el.offsetWidth||r.width/sx,oh=el.offsetHeight||r.height/sy;
   const ax=st.getPropertyValue('--bftd-npc-x'),ay=st.getPropertyValue('--bftd-npc-y');
   const tw=parseFloat(st.getPropertyValue('--bftd-npc-width')),th=parseFloat(st.getPropertyValue('--bftd-npc-height'));
   if(!Number.isFinite(tw)||!Number.isFinite(th)||!ow||!oh)return null;
   if(ax&&ax!=='50%')x=(r.left-rect.left)/sx+(parseFloat(ax)+(el.clientLeft||0))*r.width/ow/sx;
   if(ay&&ay!=='50%')y=(r.top-rect.top)/sy+(parseFloat(ay)+(el.clientTop||0))*r.height/oh/sy;
   w=tw*r.width/ow/sx;h=th*r.height/oh/sy;
  }
  if(!color||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return null;
  const scaleX=r.width/(el.offsetWidth||r.width/sx)/sx,scaleY=r.height/(el.offsetHeight||r.height/sy)/sy;
  return {el,layer,color,x,y,w:w+2*offset*scaleX,h:h+2*offset*scaleY,nearest:el.dataset.bftdCtNearest==='true',key:!npc&&/Key$/.test(el.dataset.bftdCtType||'')};
 }
 function syncFrontRings(root){
  if(!root?.querySelectorAll||!settings.showRings){clearFrontRings();return;}
  // Read first, then write; one layer measurement per host. Reuse all owned nodes.
  const markers=root.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]:not([data-bftd-ct-ring-hidden]),.ct-user[data-bftd-npc-type]');
  const hosts=new Map(),hostCache=new Map(),used=new Set(),plans=[];
  for(const el of markers){
   if(!el.isConnected||!root.contains(el))continue;
   const host=frontRingHost(el,root,hostCache);if(!host||!frontRingVisible(el,host))continue;
   if(!hosts.has(host)){
    const layer=frontRingLayer(host);
    if(!layer){hosts.set(host,null);continue;}
    const rect=layer.getBoundingClientRect(),sx=rect.width/(layer.offsetWidth||rect.width),sy=rect.height/(layer.offsetHeight||rect.height);
    hosts.set(host,rect.width>0&&rect.height>0&&sx>0&&sy>0?{layer,rect,sx,sy}:null);
   }
   const g=hosts.get(host);if(!g)continue;
   const plan=readFrontRing(el,host,g.layer,g);if(plan){plans.push(plan);used.add(el);}
  }
  for(const el of frontRingOwners.keys())if(!used.has(el))dropFrontRing(el);
  const px=v=>(Math.round(v*100)/100)+'px';
  for(const p of plans){
   let entry=frontRingOwners.get(p.el);
   if(!entry){const node=document.createElement('span');node.setAttribute('data-bftd-front-ring','');entry={node};frontRingOwners.set(p.el,entry);}
   const node=entry.node;if(node.parentElement!==p.layer)p.layer.appendChild(node);
   const st=node.style;
   for(const [key,value] of [['left',px(p.x)],['top',px(p.y)],['width',px(p.w)],['height',px(p.h)],['--bftd-item-color',p.color]])if(st.getPropertyValue(key)!==value)st.setProperty(key,value);
   if(node.dataset.nearest!==String(p.nearest))node.dataset.nearest=String(p.nearest);
   if(node.dataset.key!==String(p.key))node.dataset.key=String(p.key);
   if(!p.el.hasAttribute('data-bftd-ring-projected'))p.el.setAttribute('data-bftd-ring-projected','');
  }
  for(const [host,layer] of frontRingLayers)if(!hosts.get(host)||!layer.childElementCount){layer.remove();frontRingLayers.delete(host);}
 }
 function clearRing(el){el.removeAttribute('data-bftd-ct-type');el.removeAttribute('data-bftd-ct-nearest');delete el.dataset.bftdCtRingHidden;el.style.removeProperty('--bftd-item-color');el.style.removeProperty('--bftd-ring-offset');}
 function scan(){if(!onRoute()){if(typeof clearFrontRings==='function')clearFrontRings();panel.hidden=true;compass.style.display='none';priorTarget=null;return;}if(!visualPageActive())return;if(!panel.isConnected)mountPanel();
  const root=gameRoot();if(!root){compass.style.display='none';return;}const layers=[...root.querySelectorAll('.items-layer')];
  if(!layers.length){if(typeof syncFrontRings==='function')syncFrontRings(root);compass.style.display='none';priorTarget=null;return;}
  // Scan every .items-layer .ct-item in the active map DOM; do not
  // restrict the compass to the first layer or viewport.
  const layer=layers.find(el=>el.querySelector('.ct-item'))||layers[0];
  const candidates=[],ringUpdates=[];
  for(const el of root.querySelectorAll('.items-layer .ct-item')){const type=itemType(el),show=!!((settings.showCompass||settings.showRings)&&type&&settings.filters[type]!==false);if(!show){if(el.hasAttribute('data-bftd-ct-type'))ringUpdates.push({el,type:null});continue;}
   ringUpdates.push({el,type});
   // getBoundingClientRect also measures off-screen DOM nodes; no viewport/radius cap.
   if(isDrawn(el)){const p=center(el);candidates.push({el,type,...p});}
  }
  if(!settings.showCompass&&!settings.showRings){if(typeof clearFrontRings==='function')clearFrontRings();for(const r of ringUpdates)clearRing(r.el);compass.style.display='none';priorTarget=null;return;}
  const {nearest,position}=chooseCompassTarget(candidates,layer);
  // All geometry reads above; only change ring attributes/properties when necessary.
  for(const {el,type} of ringUpdates){
   if(!type){clearRing(el);continue;}
   if(el.dataset.bftdCtType!==type)el.dataset.bftdCtType=type;
   if(settings.showRings){if(el.dataset.bftdCtRingHidden!==undefined)delete el.dataset.bftdCtRingHidden;}
   else if(el.dataset.bftdCtRingHidden!=='true')el.dataset.bftdCtRingHidden='true';
   const color=settings.colors[type],offset=settings.ringSize+'px';
   if(el.style.getPropertyValue('--bftd-item-color')!==color)el.style.setProperty('--bftd-item-color',color);
   if(el.style.getPropertyValue('--bftd-ring-offset')!==offset)el.style.setProperty('--bftd-ring-offset',offset);
   if(nearest?.el===el){if(el.dataset.bftdCtNearest!=='true')el.dataset.bftdCtNearest='true';}
   else if(el.hasAttribute('data-bftd-ct-nearest'))el.removeAttribute('data-bftd-ct-nearest');
  }
  renderCompassTarget(nearest,position,layer);
  if(typeof syncFrontRings==='function')syncFrontRings(root);
 }
 function chooseCompassTarget(candidates,layer){
  let nearest=null,best=Infinity,position=null;
  const origins=new Map();
  for(const item of candidates){
   const ownLayer=item.el.closest('.items-layer')||layer;
   if(!origins.has(ownLayer))origins.set(ownLayer,playerPosition(ownLayer));
   const origin=origins.get(ownLayer);if(!origin)continue;
   const d=Math.hypot(item.x-origin.x,item.y-origin.y);
   if(d<best){best=d;nearest=item;position=origin;}
  }
  return {nearest,position};
 }
 function updateCompassTargetLabel(type){
  const names={gift:'Gift',bronzeChest:'Bronze Chest',silverChest:'Silver Chest',goldChest:'Gold Chest',comboChest:'Combo Chest',bronzeKey:'Bronze Key',silverKey:'Silver Key',goldKey:'Gold Key'};
  const name=Object.prototype.hasOwnProperty.call(names,type)?names[type]:'';
  let [first='',second='']=name.split(' ');
  if(!second){second=first;first='';}
  const words=first?'two':second?'one':'none';
  if(compass.dataset.targetWords!==words)compass.dataset.targetWords=words;
  const firstLabel=compass.querySelector('.bftd-compass-label-first'),lastLabel=compass.querySelector('.bftd-compass-label-last');
  if(firstLabel&&firstLabel.textContent!==first)firstLabel.textContent=first;
  if(lastLabel&&lastLabel.textContent!==second)lastLabel.textContent=second;
 }
 // Keep the 12px glyph height; only narrow words horizontally when needed.
 function fitCompassTargetLabels(){
  const d=compass.dataset;
  if(d.targetLabels!=='true'||d.compassState!=='target'||compass.style.display==='none'){fitCompassTargetLabels.key='';return;}
  const first=compass.querySelector('.bftd-compass-label-first'),last=compass.querySelector('.bftd-compass-label-last');
  const key=[d.compassLayout,d.frameStyle,first?.textContent,last?.textContent].join('|');
  if(fitCompassTargetLabels.key===key)return;
  const width=compass.clientWidth;
  if(!(width>0))return;
  // All ten SVG fields have at least 42 of 64 units of clear centred text width.
  const available=width*42/(d.compassLayout==='center'?160:64)-2;
  let ready=true;
  for(const el of [first,last]){
   if(!el?.textContent)continue;
   const measured=el.offsetWidth;
   if(!(measured>0)){ready=false;continue;}
   const scale=String(Math.min(1,available/measured));
   if(el.style.getPropertyValue('--bftd-label-fit')!==scale)el.style.setProperty('--bftd-label-fit',scale);
  }
  if(ready)fitCompassTargetLabels.key=key;
 }
 function renderCompassTarget(nearest,position,layer){
  const placed=settings.showCompass&&placeCompass(layer),display=placed?'flex':'none';
  const needle=compass.querySelector('.bftd-needle');
  const previous=priorTarget;
  const deg=nearest?Math.atan2(nearest.y-position.y,nearest.x-position.x)*180/Math.PI:0;
  const transform=`rotate(${deg}deg)`,color=nearest?(settings.colors[nearest.type]||'#ffffff'):'#ffffff',opacity='1',state=nearest?'target':'searching';
  if(compass.style.display!==display)compass.style.display=display;
  if(compass.dataset.compassState!==state)compass.dataset.compassState=state;
  updateCompassTargetLabel(nearest?.type);
  fitCompassTargetLabels();
  if(needle.style.transform!==transform)needle.style.transform=transform;
  if(compass.style.getPropertyValue('--bftd-compass-color')!==color)compass.style.setProperty('--bftd-compass-color',color);
  if(compass.style.opacity!==opacity)compass.style.opacity=opacity;
  priorTarget=nearest?.el||null;
  if(nearest&&previous!==priorTarget&&active())ding(nearest.type);
  if(nearest)compass.title='';
 }
 // Only already-painted, enabled item markers are candidates in the fast path.
 // No item identification, NPC pass, map writes or gameplay requests here.
 function updateCompassFromRings(root){
  if(!active()||!root)return;
  const layer=root.querySelector('.items-layer');
  if(!layer||(!settings.showCompass&&!settings.showRings)){compass.style.display='none';priorTarget=null;return;}
  const candidates=[],marked=root.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]');
  for(const el of marked){
   const type=el.dataset.bftdCtType;
   if(type&&settings.filters[type]!==false&&isDrawn(el))candidates.push({el,type,...center(el)});
  }
  const {nearest,position}=chooseCompassTarget(candidates,layer);
  for(const el of marked){
   if(nearest?.el===el){if(el.dataset.bftdCtNearest!=='true')el.dataset.bftdCtNearest='true';}
   else if(el.hasAttribute('data-bftd-ct-nearest'))el.removeAttribute('data-bftd-ct-nearest');
  }
  renderCompassTarget(nearest,position,layer);
 }
 // Ledger v1.2.4: page-verified identity, passive explicit reward confirmations and local backup.
 // No gameplay actions or network requests.
 const LEDGER_ROOT='ct-compass-ledger-v121:',PRICE_ROOT='ct-compass-prices-v121:'; // Preserve existing saved ledgers
 const LOG_KEY_ROOT='northstar-log-key-v1:',LOG_SYNC_ROOT='northstar-log-sync-v1:',LOG_DROPDOWN_KEY='northstar-log-dropdown-v1',LOG_YEAR_ROOT='northstar-log-year-v1:';
 let logKeyAccount='',logSyncEpoch=0,activeLogLease=null;
 const TYPES=['Mystery gift','Bronze chest','Silver chest','Gold chest','Combination chest','Unclassified chest','Bronze key','Silver key','Gold key','Unclassified key','Other reward','Christmas Bucks purchase','Coupon exchange','Santa gift','Spin The Wheel','Present Pick'];
 const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('en-US');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const amount=n=>Number.isFinite(Number(n))&&Number(n)>=0?Number(n):0;
 function identityFromPage(){
  if(!active())return null;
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

 runtime.phase='inventory';
 const inv=document.createElement('div'); inv.className='cti-drawer';inv.innerHTML=`
 <details id="${ID}-log-refresh" class="cti-log-refresh" open><summary>Optional API | Recommended <span id="${ID}-log-summary-state" class="cti-muted"></span></summary>
 <div class="cti-controls"><strong id="${ID}-account-state" class="cti-muted">Detecting logged-in account…</strong></div>
 <p class="cti-muted"><strong>An API key is not required to use NorthStar.</strong> Without one, rewards are tracked automatically as you play. Previously cached official prices remain available; a saved key is needed for fresh market values.</p>
 <p class="cti-muted"><strong>Why add a key?</strong> NorthStar can check its inventory against your official Torn activity logs to recover missed rewards, correct quantities and remove duplicates. It also updates official item market values and available artwork references in the same catalog sync.</p>
 <a id="${ID}-log-create-key" class="cti-create-key" href="https://www.torn.com/preferences.php#tab=api?step=addNewKey&amp;title=Christmas%20Town%20NorthStar&amp;user=log&amp;logIds=210&amp;torn=items" target="_blank" rel="noopener noreferrer">Create custom API key &#8599;</a><p class="cti-muted">This opens Torn's key creation page requesting Christmas Town activity logs (user &rarr; log, category 210) and public item data (torn &rarr; items, including prices and available image references). This is the only item permission required; key ownership is verified through Torn's key info endpoint. Review the permissions, copy the generated key below and select Save Key. A full-access key is not needed. <a href="https://www.torn.com/api.html" target="_blank" rel="noopener noreferrer">Manual key builder</a></p>
 <label>API key <input id="${ID}-log-key" type="password" autocomplete="off" spellcheck="false" maxlength="64" placeholder="Enter your own API key"><button type="button" id="${ID}-log-save-key">Save Key</button><button type="button" id="${ID}-log-forget-key">Forget Key</button></label><div id="${ID}-log-key-state" class="cti-muted" role="status" aria-live="polite"></div>
 <p class="cti-muted"><strong>On-demand log updates:</strong> With a saved key, logs are checked when you open Inventory or load/reload Christmas Town on PC or PDA. Saving a key also starts a check. There are no scheduled log scans, and confirmed pickups update the local inventory without making log requests. Multiple triggers during the same scan are combined. An ongoing scan waits for the visible page to return instead of stopping on a temporary background switch. Actual Torn API rate-limit cooldowns still apply. Price lookups use cached data and rate limits. Each device uses its own saved key and storage. Use the Event year selector in Inventory to view and scan only that year. 2025 and 2026 rewards and totals are separate; other years are never replaced by a scan. Scans cover December 19 at 09:00 TCT through December 31 at 17:00 TCT of the selected year, or the current time if it is ongoing. Historical availability depends on Torn. Bucks, coupons and bonuses always show the live game. Fully verified results replace unconfirmed rewards in that period; history outside that period is retained. Incomplete or unrecognised results leave the inventory unchanged.</p>
 <details class="cti-log-refresh"><summary>Christmas Town log types checked</summary><div class="cti-muted">Chest open (legacy), coupon exchange, coupon receive, find item, find key, hat, items, money, ornament, pot deposit item, purchase item, purchase ornament, and reward (legacy). Confirmed key finds count separately in the Keys card. Gift-shop ornament and item purchases count towards Christmas Bucks spent, without counting ornaments as market items. Currency, keys, hats, ornaments and outgoing pot deposits are not counted as market-valued item rewards.</div></details>
 <p class="cti-muted"><strong>Privacy:</strong> Your key is stored locally for your Torn account, unencrypted, and sent only to Torn. Select Forget Key at any time to stop log syncing and use cached official price estimates. Live reward tracking stays enabled.</p>
 <div id="${ID}-log-progress" role="status" aria-live="polite"></div>
 <details class="cti-log-refresh"><summary>Daily checklist log diagnostics</summary><p class="cti-muted">Check today TCT TCT activity labels and matching tasks. If a reward is missing, copy this text (no key or account ID).</p><button type="button" id="${ID}-daily-log-copy">Copy daily log diagnostics</button><textarea id="${ID}-daily-log-details" readonly rows="7" style="width:100%;box-sizing:border-box;font:11px monospace" aria-label="Daily checklist log diagnostics">Open Inventory or reload Christmas Town to scan.</textarea></details>
 <details class="cti-log-refresh"><summary>Last log scan breakdown</summary><div id="${ID}-log-audit" class="cti-muted" style="white-space:pre-wrap;overflow-wrap:anywhere">No completed scan yet.</div><details class="cti-log-refresh"><summary>Item-by-item log diagnostics</summary><p class="cti-muted">Compare item names, quantities and IDs with your Torn activity logs. Item totals are also listed for easy comparison. Original numeric reward fields are retained below each entry. This diagnostic contains only Christmas Town reward fields, not your API key. It does not modify inventory.</p><button type="button" id="${ID}-log-copy-details">Copy item log diagnostics</button><textarea id="${ID}-log-details" readonly rows="10" style="width:100%;box-sizing:border-box;white-space:pre;font:11px monospace" aria-label="Item log diagnostics">Open Inventory or refresh Christmas Town to scan.</textarea></details></details></details>
 <label class="cti-controls">Event year (TCT) <select id="${ID}-log-from" aria-label="Inventory event year">${Array.from({length:new Date().getUTCFullYear()-2003},(_,i)=>new Date().getUTCFullYear()-i).map(y=>`<option value="${y}">${y}</option>`).join('')}</select></label>
 <div id="${ID}-ornament-bonuses" class="cti-cards"></div>
 <div class="cti-cards" id="${ID}-stats"></div>
 <strong class="cti-heading">Torn item values</strong>
 <p class="cti-muted">Automatically looks up each reward item\u2019s market value. Uses Torn\u2019s official catalog exclusively when a key is saved. Without a key, previously cached official values are shown when available. Values are estimates.</p>
 <div class="cti-controls"><span id="${ID}-catalog-state" class="cti-muted" role="status">Checking saved prices…</span></div>
 <p class="cti-muted">No external spreadsheet requests. No-key mode uses only cached official prices; uncached items remain unpriced.</p>
 <details id="${ID}-finds" class="cti-log-refresh"><summary>Items found</summary>
 <div class="cti-inventory-toolbar"><label>Sort <select id="${ID}-finds-sort"><option value="total">Total value</option><option value="qty">Quantity</option><option value="unit">Market value</option><option value="name">Name</option></select></label></div>
 <p id="${ID}-artwork-status" class="cti-muted" hidden></p><div class="cti-finds-grid" id="${ID}-finds-rows"></div>
 </details>
 <details id="${ID}-ornaments" class="cti-log-refresh"><summary>Ornaments <span id="${ID}-ornament-count" class="cti-muted"></span></summary>
 <div id="${ID}-ornament-status" class="cti-muted" role="status">Waiting for your Christmas Town inventory.</div>
 <div class="cti-finds-grid" id="${ID}-ornament-rows"></div>
 </details>
 <p class="cti-muted">Inventory is stored in a dedicated local database for this Torn account (browser storage fallback where unavailable). Automatic log sync can rebuild the selected event on each device with its own accepted key; there is no cloud sync. HTML export is a read-only report.</p>
 <div id="${ID}-notice" class="cti-alert" role="status"></div>
 <div class="cti-export-zone"><button id="${ID}-export-html" type="button">Export Inventory HTML</button></div>`;
 panel.append(inv);
 const $=suffix=>panel.querySelector('#'+ID+'-'+suffix);
 const accountState=$('account-state'),stats=$('stats');
 const notice=$('notice');
 const catalogKey='ct-compass-items-catalog-v131';
 const officialCatalogKey='ct-compass-official-item-values-v138';
 const directCatalogKey='northstar-direct-item-values-v1';
 const publicCatalogKey='ct-compass-public-items-v139';
 const retryInterval=15*60*1000;
 let catalogError='',officialBusy=false,officialSessionCatalog=null,publicSessionCatalog=null;
 let catalogNames=new Map();
 function readLocal(key){try{return localStorage.getItem(key)||'';}catch(_){return '';}}
 function normalizeItemName(name){return String(name||'').trim().replace(/\s+/g,' ').toLowerCase();}
 function hasSavedPriceKey(){return !!readSavedLogKey(identityFromPage()?.id||'');}
 function refreshCatalogFromLocal(){
  itemCatalog={};catalogFetchedAt=0;
  // Non-selected sources contribute item names/IDs only, never prices.
  for(const key of ['ctHelperItemInfo',catalogKey,officialCatalogKey,publicCatalogKey,directCatalogKey]){
   try{
    const stored=JSON.parse(readLocal(key)||'null');
    const session=key===directCatalogKey?officialSessionCatalog:key===publicCatalogKey?publicSessionCatalog:null;
    const data=session&&(!stored||session.fetchedAt>=stored.fetchedAt)?session:stored;
    const items=data?.items;
    if(items&&typeof items==='object'&&!Array.isArray(items)){
     let count=0;
     for(const [id,row] of Object.entries(items)){
      if(!/^\d{1,8}$/.test(id)||!row||typeof row!=='object')continue;
      const usePrice=key===directCatalogKey;
      if(!usePrice&&itemCatalog[id])continue;
      const value=!usePrice||row.value===null||row.value===''||row.value===undefined?NaN:Number(row.value);
      if(!Number.isFinite(value)&&itemCatalog[id])continue;
      itemCatalog[id]={name:String(row.name||'Item #'+id).slice(0,120),value:Number.isFinite(value)&&value>=0?Math.round(value):null,image:usePrice&&row.image?officialImageReference(row.image,id):''};count++;
     }
     const time=Number(data.fetchedAt);
     if(count&&key===directCatalogKey&&Number.isFinite(time)&&time>0&&time<=Date.now())catalogFetchedAt=Math.max(catalogFetchedAt,time);
    }
   }catch(_){}
  }
  catalogNames=new Map();
  for(const [id,row] of Object.entries(itemCatalog)){
   const name=normalizeItemName(row.name);if(!name)continue;
   catalogNames.set(name,catalogNames.has(name)?null:id);
  }
  if(typeof refreshLogDiagnosticNames==='function')refreshLogDiagnosticNames();
 }
 function catalogItemId(name,id){return /^\d{1,8}$/.test(String(id||''))?String(id):catalogNames.get(normalizeItemName(name))||'';}
 function catalogStatus(){
  const status=$('catalog-state');if(!status)return;
  const previous=catalogFetchedAt?' · Cached prices from '+new Date(catalogFetchedAt).toLocaleString():Object.values(itemCatalog).some(r=>Number.isFinite(r.value))?' · Legacy cached prices (date unknown)':' · No cached prices';
  const official=hasSavedPriceKey();
  const count=Object.values(itemCatalog).filter(r=>Number.isFinite(r.value)).length;
  let source='';try{const direct=officialSessionCatalog||JSON.parse(readLocal(directCatalogKey)||'null');if(['v1','v2','v2 + v1','v2 IDs','v2 IDs + catalog'].includes(direct?.source))source=' · Torn API '+direct.source;}catch(_){}
  const persisted=official?readLocal('northstar-official-price-message-v5:'+accountId):'';
  const retry=official?Number(readLocal('northstar-official-price-attempt-v5:'+accountId)):0;
  const retryText=retry>Date.now()&&!officialBusy&&(!count||catalogError||persisted)?' · Next retry after '+new Date(retry).toLocaleTimeString():'';
  status.textContent=official?((officialBusy?'Updating official Torn item values…':(catalogError||persisted)?(catalogError||persisted)+' — official cache only':'Official Torn item values only')+previous+' · '+count+' priced catalog items'+source+retryText):('No API key · previously cached official prices only'+previous+' · '+count+' priced catalog items. Save an optional key for current values.');
 }
 function pricePageActive(){return active();}
 async function maybeRefreshCatalog(){
  if(!pricePageActive()||!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
  refreshCatalogFromLocal();renderLedger();catalogStatus();
  if(hasSavedPriceKey()&&runtime.ready)await maybeRefreshOfficialCatalog();
 }
 refreshCatalogFromLocal();
 setInterval(()=>safeTask('Prices',maybeRefreshCatalog),60000);
 function onCatalogFocus(){void maybeRefreshCatalog();}
 window.addEventListener('focus',onCatalogFocus);
 document.addEventListener('visibilitychange',onCatalogFocus);
 window.addEventListener('storage',e=>{if(e.key===publicCatalogKey||e.key===directCatalogKey){refreshCatalogFromLocal();renderLedger();catalogStatus();}});
 $('finds-sort').addEventListener('change',()=>{findsSort=$('finds-sort').value;findsSortDesc=findsSort!=='name';renderLedger();});
 const FINDS_OPEN='northstar-finds-open-v1';
 $('finds').open=readLocal(FINDS_OPEN)==='open';
 $('finds').addEventListener('toggle',()=>{try{localStorage.setItem(FINDS_OPEN,$('finds').open?'open':'closed');}catch(_){}});


 $('finds').addEventListener('toggle',()=>{if($('finds').open&&active()){captureVisibleItemArt();renderLedger();}});
 // Native image URLs are assigned only during the user's Inventory or Items found opening click.
 // No startup, refresh, sort or observer path initiates these asset requests.
 const requestedInventoryArt=new Map();
 $('finds').querySelector('summary')?.addEventListener('click',event=>{
  if(event.isTrusted&&!$('finds').open&&inventoryArtworkActive())loadInventoryItemArtwork(event);
 });

 function message(s,error=false){notice.textContent=s;notice.dataset.error=String(error);}
 function accountValid(id){return /^\d{1,12}$/.test(String(id));}
 function safeEntry(r){
  // Compact rows are used only when browser storage is full. Legacy object rows remain supported.
  if(Array.isArray(r)&&r.length===8)r={id:r[0],date:r[1],type:r[2],itemId:r[3],name:r[4],qty:r[5],bucks:r[6],source:r[7]};
  if(!r||typeof r!=='object'||typeof r.id!=='string'||!TYPES.includes(r.type)||isOrnamentCount(r.name))return null;
  const qty=Number(r.qty),bucks=Number(r.bucks)||0;
  if(!Number.isInteger(qty)||qty<1||qty>9999||!Number.isFinite(bucks)||bucks<0||bucks>999999)return null;
  return {itemId:/^\d{1,8}$/.test(String(r.itemId||''))?String(r.itemId):'',id:r.id.slice(0,1024),date:typeof r.date==='string'?r.date.slice(0,30):new Date().toISOString(),type:r.type,name:String(r.name||'').slice(0,100),qty,bucks:Math.round(bucks),source:r.source==='test'?'test':r.source==='auto'?'auto':'manual'};
 }
 // Owned ornaments are a separate snapshot of Torn's Christmas Town inventory.
 // No store previews, reward history, requests, or synthetic interactions are used.
 const ORNAMENT_ROOT='northstar-owned-ornaments-v1:',ORNAMENT_OPEN='northstar-ornaments-open-v1';
 let ornamentSnapshot=null,ornamentRenderKey='';
 function ornamentImage(raw){
  const value=typeof raw==='string'?raw:raw?.url||raw?.src||'';
  if(!value)return '';
  try{const u=new URL(value,'https://www.torn.com');
   if(u.protocol!=='https:'||!(u.hostname==='torn.com'||u.hostname.endsWith('.torn.com'))||u.username||u.password||!/^\/images\//i.test(u.pathname)||!/ornament/i.test(u.pathname)||! /\.(?:png|webp|gif|jpe?g|svg)$/i.test(u.pathname))return '';
   return u.origin+u.pathname;
  }catch(_){return '';}
 }
 function ornamentText(raw,max=120){return typeof raw==='string'?raw.replace(/\s+/g,' ').trim().slice(0,max):'';}
 function ornamentRecord(item){
  if(!item||typeof item!=='object')return null;
  const image=ornamentImage(item.image||item.imageUrl||item.icon||item.src);
  const rawId=item.id??item.ornamentId??item.type;
  const id=/^\d{1,8}$/.test(String(rawId??''))?String(rawId):image.match(/ornaments?[-_/](\d+)\./i)?.[1]||'';
  const name=ornamentText(item.name||item.title||item.label||item.image?.name)|| (id?'Ornament #'+id:'');
  const rawType=String(item.modifierType||item.bonusType||'').toLowerCase().replace(/[^a-z]/g,'');
  const modifierType=/itemspawn|spawnrate/.test(rawType)?'itemSpawn':/speed|walkspeed/.test(rawType)?'speed':'';
  const num=item.modifier??item.bonus??null,modifier=num!==null&&num!==''&&typeof num!=='boolean'&&Number.isFinite(Number(num))&&Number(num)>=0&&Number(num)<=1000?Number(num):null;
  const description=ornamentText(item.description||item.effect||item.info,240);
  if(!image&&!id&&!name)return null;
  return {id,image,name:name||'Ornament',modifierType,modifier,description};
 }
 function ornamentRows(list){
  if(!Array.isArray(list)||list.length>2000)return null;
  const found=new Map();
  for(const item of list){
   if(String(item?.category||'').toLowerCase()!=='ornaments'&&String(item?.category||'').toLowerCase()!=='ornament')continue;
   const row=ornamentRecord(item);if(!row)return null;
   const key=row.id?'id:'+row.id:row.image?'image:'+row.image:'name:'+row.name.toLowerCase();
   const prior=found.get(key);
   if(prior){found.set(key,{...prior,...row,name:row.name.startsWith('Ornament #')?prior.name:row.name,image:row.image||prior.image,modifier:row.modifier??prior.modifier,modifierType:row.modifierType||prior.modifierType,description:row.description||prior.description});}
   else found.set(key,row);
  }
  return [...found.values()];
 }
 const passiveArtworkCache=new Map();
 function passiveArtwork(src){
  if(!src)return '';
  const artworkId=itemArtId(src);if(artworkId){const cached=cachedItemArt(artworkId);if(cached)return cached;}
  if(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(src))return src;
  let target;try{target=new URL(src,location.href).pathname;}catch(_){return '';}
  if(passiveArtworkCache.has(target))return passiveArtworkCache.get(target);
  if(!active())return '';
  if(artworkId)return cachedItemArt(artworkId);
  for(const img of document.images||[]){
   if(!img.complete||!img.naturalWidth||!img.naturalHeight||img.naturalWidth>512||img.naturalHeight>512)continue;
   if(img.closest?.('#'+ID+'-panel'))continue;
   let nativePath;try{nativePath=new URL(img.currentSrc||img.src,location.href).pathname;}catch(_){continue;}
   if(nativePath!==target&&!(target.match(/^\/images\/items\/\d+\//)&&nativePath.startsWith(target.replace(/[^/]+$/,''))))continue;
   try{const canvas=document.createElement('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext('2d').drawImage(img,0,0);const data=canvas.toDataURL('image/png');passiveArtworkCache.set(target,data);return data;}catch(_){}
  }
  return '';
 }
 function renderOrnaments(){
  const state=ornamentSnapshot,code=JSON.stringify([accountId,state,state?.rows?.map(r=>!!passiveArtwork(r.image))]);
  if(code===ornamentRenderKey)return;ornamentRenderKey=code;
  const rows=state?.rows||[],known=!!state;
  $('ornament-count').textContent=known?String(rows.length)+' owned':'';
  $('ornament-status').textContent=!accountValid(accountId)?'Account not detected.':!known?'Waiting for Torn to load your owned ornaments.':(state.source==='native'?'Owned ornaments from Torn.':'Ornaments visible in your native items container.')+' Last seen: '+new Date(state.at).toLocaleString();
  const total=type=>{const eligible=rows.filter(r=>r.modifierType===type&&r.modifier!==null);return eligible.length?eligible.reduce((sum,r)=>sum+r.modifier,0):null;};
  const spawn=total('itemSpawn'),speed=total('speed'),complete=state?.source==='native'&&rows.every(r=>r.modifierType&&r.modifier!==null);
  const val=n=>n===null?(complete?'0%':'Not shown'):'+'+Number(n.toFixed(3))+'%'+(complete?'':' (known)');
  $('ornament-bonuses').innerHTML='<div class="cti-card">Item spawn bonus<b>'+esc(known?val(spawn):'Not shown')+'</b></div><div class="cti-card">Walking speed bonus<b>'+esc(known?val(speed):'Not shown')+'</b></div>';
  $('ornament-rows').innerHTML=rows.map(r=>'<article class="cti-find-card"><div class="cti-find-image">'+(passiveArtwork(r.image)?'<img width="76" height="76" alt="" src="'+esc(passiveArtwork(r.image))+'">':'&#127876;')+'</div><strong class="cti-find-name">'+esc(r.name)+'</strong><div class="cti-ornament-bonus">'+esc(r.modifier!==null&&r.modifierType?'+'+r.modifier+'% '+(r.modifierType==='speed'?'Walking speed':'Item spawn rate'):r.description||'Bonus not shown')+'</div></article>').join('')||'<div class="cti-empty">'+(known?'No owned ornaments detected.':'Ornaments will appear when Torn exposes them.')+'</div>';
 }
 function loadOrnaments(){
  ornamentSnapshot=null;ornamentRenderKey='';
  if(accountValid(accountId))try{
   const state=JSON.parse(readLocal(ORNAMENT_ROOT+accountId)||'null');
   if(state&&Array.isArray(state.rows)&&state.rows.length<=2000&&Number.isFinite(state.at)){
    const rows=ornamentRows(state.rows.map(r=>({...r,category:'ornaments'})));
    if(rows)ornamentSnapshot={rows,at:state.at,source:state.source==='native'?'native':'dom'};
   }
  }catch(_){}
  renderOrnaments();
 }
 function storeOrnaments(rows,source){
  if(!active()||!accountValid(accountId)||identityFromPage()?.id!==accountId||!Array.isArray(rows))return;
  if(ornamentSnapshot?.source===source&&JSON.stringify(ornamentSnapshot.rows)===JSON.stringify(rows))return;
  ornamentSnapshot={rows,source,at:Date.now()};
  try{localStorage.setItem(ORNAMENT_ROOT+accountId,JSON.stringify(ornamentSnapshot));}catch(_){}
  renderOrnaments();
 }
 function captureOwnedOrnaments(data,request){
  if(!active()||request?.account!==accountId||identityFromPage()?.id!==accountId||!Array.isArray(data?.mapData?.inventory))return;
  if(data.success===false||data.error||/fail|error/i.test(String(data.status||'')))return;
  const rows=ornamentRows(data.mapData.inventory);
  if(rows!==null){
   const enriched=rows.map(row=>{
    const old=ornamentSnapshot?.rows.find(r=>(r.id&&r.id===row.id)||(r.image&&r.image===row.image));
    if(!old)return row;
    return {...row,image:row.image||old.image,name:/^Ornament(?: #\d+)?$/.test(row.name)?old.name:row.name,description:row.description||old.description,modifierType:row.modifierType||old.modifierType,modifier:row.modifier??old.modifier};
   });
   storeOrnaments(enriched,'native');
  }
 }
 function readNativeOrnaments(){
  if(!active())return;
  if(!active()||!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
  const root=gameRoot();if(!root)return;
  // Native owned items container only, not shop lists, map objects, or unrelated panels.
  const containers=[...root.querySelectorAll('[class^="itemsContainer"],[class*=" itemsContainer"],[class^="items-container"],[class*=" items-container"],[class^="inventoryItems"],[class*=" inventoryItems"],[class^="inventoryContainer"],[class*=" inventoryContainer"]')].filter(n=>isDrawn(n)&&!n.closest('[role="dialog"],[class*="shop" i],[class*="store" i]'));
  const visible=[];
  for(const container of containers){
   for(const img of container.querySelectorAll('img,[style*="ornament"],[class*="ornament" i]')){
    if(!isDrawn(img))continue;
    const image=ornamentImage(img.getAttribute('src')||getComputedStyle(img).backgroundImage?.match(/url\(["']?([^"')]+)["']?\)/i)?.[1]);if(!image)continue;
    const card=img.closest('[data-ornament-id],[class^="item___"],[class*=" item___"],[class^="inventoryItem"],[class*=" inventoryItem"]')||img.parentElement;
    const info=[img.getAttribute('title'),img.getAttribute('alt'),card?.getAttribute('title'),card?.getAttribute('aria-label'),card?.innerText].filter(Boolean).join(' ');
    const text=ornamentText(info,240),bonus=text.match(/(item spawn(?: rate)?|walk(?:ing)? speed|speed)[^%\d]{0,55}([\d.]+)\s*%/i)||text.match(/([\d.]+)\s*%[^%]{0,45}(item spawn(?: rate)?|walk(?:ing)? speed|speed)/i);
    const reversed=bonus&&/^\d/.test(bonus[1]),term=bonus?(reversed?bonus[2]:bonus[1]):'',amount=bonus?(reversed?bonus[1]:bonus[2]):null;
    const label=ornamentText(img.getAttribute('alt')||img.getAttribute('title')||card?.getAttribute('title'));
    const name=label&&!/^(?:ornament|icon|image)$/i.test(label)?label:'';
    visible.push({category:'ornaments',image,name,modifierType:/spawn/i.test(term)?'itemSpawn':term?'speed':'',modifier:amount,description:bonus?text:''});
   }
  }
  const rows=ornamentRows(visible);if(!rows?.length)return;
  if(ornamentSnapshot?.source==='native'){
   const updated=ornamentSnapshot.rows.map(row=>{
    const match=rows.find(r=>(r.id&&r.id===row.id)||(r.image&&r.image===row.image));if(!match)return row;
    return {...row,image:row.image||match.image,name:(/^Ornament(?: #\d+)?$/.test(row.name)&&!/^Ornament(?: #\d+)?$/.test(match.name))?match.name:row.name,description:row.description||match.description,modifierType:row.modifierType||match.modifierType,modifier:row.modifier??match.modifier};
   });storeOrnaments(updated,'native');
  }else storeOrnaments(rows,'dom');
 }
 $('ornaments').open=readLocal(ORNAMENT_OPEN)==='open';
 $('ornaments').addEventListener('toggle',()=>{try{localStorage.setItem(ORNAMENT_OPEN,$('ornaments').open?'open':'closed');}catch(_){}if($('ornaments').open)safeTask('Owned ornaments',readNativeOrnaments);});
 // Read visible owned currency cards under the game map, never shop prices or reward previews.
 const currencyBalances={account:'',bucks:null,coupons:null};
 function currencyKind(value){
  const s=String(value||'').toLowerCase().replace(/[^a-z]/g,'');
  if(/^(?:bucks?|christmasbucks?|ctbucks?|christmascurrency)$/.test(s))return 'bucks';
  if(/^(?:(?:prize|exchange|christmas|christmastown|ct)?coupons?)$/.test(s))return 'coupons';
  return '';
 }
 function currencyAsset(value){
  const s=String(value||'').toLowerCase().split(/[?#]/)[0];
  if(/(?:^|[\/_-])(?:christmas[ _-]?)?bucks?(?:[-_\/]\d+)?\.(?:png|gif|webp|svg|jpe?g)$/.test(s))return 'bucks';
  if(/(?:^|[\/_-])(?:exchange[ _-]?|prize[ _-]?)?coupons?(?:[-_\/]\d+)?\.(?:png|gif|webp|svg|jpe?g)$/.test(s))return 'coupons';
  return '';
 }
 function currencyQuantity(value,kind){
  if(value===null||value===undefined||typeof value==='boolean')return null;
  const t=String(value).trim().replace(/\s+/g,' ');
  const label=kind==='bucks'?'(?:christmas\\s*bucks?|ct\\s*bucks?|bucks?)':'(?:(?:prize|exchange|christmas|ct)\\s*coupons?|coupons?)';
  const named=new RegExp('^(?:'+label+'\\s*[:x×]?\\s*([\\d,]+)|([\\d,]+)\\s*[x×]?\\s*'+label+')$','i');
  const m=t.match(/^(?:[x×]\s*)?([\d,]+)(?:\s*[x×])?$/i)||t.match(named);const n=m?Number((m[1]||m[2]).replace(/,/g,'')):NaN;
  return Number.isSafeInteger(n)&&n>=0?n:null;
 }
 function captureNativeCurrencies(data,request){
  if(!active()||request?.account!==accountId||identityFromPage()?.id!==accountId||!accountValid(accountId))return;
  if(data?.success===false||data?.error||/fail|error/i.test(String(data?.status||'')))return;
  if(currencyBalances.account!==accountId){currencyBalances.account=accountId;currencyBalances.bucks=null;currencyBalances.coupons=null;}
  const map=data?.mapData;if(!map)return;
  const inventory=map.inventory;
  const values={bucks:new Set(),coupons:new Set()};
  const add=(kind,raw)=>{const n=currencyQuantity(raw,kind);if(kind&&n!==null)values[kind].add(n);};
  if(Array.isArray(inventory))for(const row of inventory){
   if(!row||typeof row!=='object')continue;
   const kind=currencyKind(row.category)||currencyKind(row.type)||currencyKind(row.name)||currencyKind(row.label)||currencyAsset(row.image?.url||row.image||row.icon);
   if(!kind)continue;
   for(const v of [row.amount,row.quantity,row.qty,row.count,row.balance,row.total,row.value,row.number])add(kind,v);
  }
  for(const source of [inventory,map.balances,map.currencies,map]){
   if(!source||typeof source!=='object'||Array.isArray(source))continue;
   for(const [key,raw] of Object.entries(source)){
    const kind=currencyKind(key);if(!kind)continue;
    if(raw&&typeof raw==='object'&&!Array.isArray(raw)){for(const v of [raw.amount,raw.quantity,raw.qty,raw.count,raw.balance,raw.total,raw.value])add(kind,v);}
    else add(kind,raw);
   }
  }
  for(const kind of ['bucks','coupons'])if(values[kind].size===1)currencyBalances[kind]=[...values[kind]][0];else if(values[kind].size>1)currencyBalances[kind]=null;
  updateNativeCurrencyCards();
 }
 function nativeCurrencyBalance(kind){
  if(!accountValid(accountId)||identityFromPage()?.id!==accountId)return null;
  const root=gameRoot();if(!root)return null;
  const excluded='.map-overview,.items-layer,[role="dialog"],[class*="shop" i],[class*="store" i],[class*="reward" i],[class*="preview" i],#'+ID+'-panel';
  const owner='[class^="itemsContainer"],[class*=" itemsContainer"],[class^="items-container"],[class*=" items-container"],[class^="inventoryItems"],[class*=" inventoryItems"],[class^="inventoryContainer"],[class*=" inventoryContainer"],[class^="items___"],[class*=" items___"],[class*="inventory" i]';
  const probes='img,[style],[title],[aria-label],[data-category],[class*="buck" i],[class*="coupon" i],[class*="image" i],[class*="icon" i]';
  const identified=new WeakMap();
  const identify=el=>{
   if(identified.has(el))return identified.get(el);
   const attrs=['title','alt','aria-label','data-category'].map(k=>el.getAttribute(k)||'');
   const urls=[el.getAttribute('src'),el.getAttribute('data-src')];
   for(const style of [el.getAttribute('style'),getComputedStyle(el).backgroundImage])for(const m of String(style||'').matchAll(/url\(["']?([^"')]+)["']?\)/g))urls.push(m[1]);
   const kind=urls.map(currencyAsset).find(Boolean)||attrs.map(currencyKind).find(Boolean)||(['bucks','coupons'].find(k=>attrs.some(v=>currencyQuantity(v,k)!==null&&/[a-z]/i.test(v))))||'';identified.set(el,kind);return kind;
  };
  const vals=new Set();let conflict=false;
  const containers=[...root.querySelectorAll(owner)].filter(n=>!n.closest(excluded));
  // Native cards can sit in a sibling inventory strip with a hashed class.
  // Require a recognized currency icon and a local quantity, never global text.
  const candidates=new Set(containers.flatMap(n=>[...n.querySelectorAll(probes)]));
  for(const el of root.querySelectorAll('img,[style*="buck" i],[style*="coupon" i],[title*="buck" i],[title*="coupon" i],[aria-label*="buck" i],[aria-label*="coupon" i]'))if(el.closest(owner)||el.closest('[class*="item" i],[class*="slot" i],[class*="inventory" i]'))candidates.add(el);
  for(const el of candidates){
   if(el.closest(excluded)||identify(el)!==kind)continue;
   let card=el;
   for(let depth=0;card&&card!==root&&depth<6;depth++,card=card.parentElement){
    if(card.closest(excluded))break;
    const icons=[...card.querySelectorAll(probes)].map(identify).filter(Boolean);
    if(icons.some(k=>k!==kind))break;
    const evidence=new Set();
    const add=v=>{const n=currencyQuantity(v,kind);if(n!==null)evidence.add(n);};
    for(const n of [el,card]){for(const attr of ['data-quantity','data-count','data-amount','data-balance','title','alt','aria-label'])add(n.getAttribute(attr));}
    add(card.innerText||card.textContent);
    for(const count of card.querySelectorAll('[class*="quantity" i],[class*="count" i],[class*="amount" i],[class*="number" i],[class*="value" i],[class*="badge" i],[data-quantity],[data-count],[data-amount],span,strong,b')){
     if(count.closest(excluded))continue;
     for(const v of [count.innerText||count.textContent,count.getAttribute('data-quantity'),count.getAttribute('data-count'),count.getAttribute('data-amount')])add(v);
    }
    if(evidence.size>1){conflict=true;break;}
    if(evidence.size===1){vals.add([...evidence][0]);break;}
   }
  }
  if(conflict||vals.size>1)return null;
  if(vals.size===1)return [...vals][0];
  return currencyBalances.account===accountId?currencyBalances[kind]:null;
 }
 function updateNativeCurrencyCards(){
  if(!active())return;
  for(const kind of ['bucks','coupons']){
   const node=$('held-'+kind);if(!node)continue;
   const n=nativeCurrencyBalance(kind),text=n===null?'Not shown':n.toLocaleString();
   if(node.textContent!==text)node.textContent=text;
  }
 }
 function selectedLogYear(){
  const current=new Date().getUTCFullYear(),n=typeof $==='function'?Number($('log-from')?.value):current;
  return Number.isInteger(n)&&n>=2004&&n<=current?n:current;
 }
 function ledgerForYear(year=selectedLogYear()){return ledger.filter(r=>new Date(r.date).getUTCFullYear()===year);}
 function restoreSelectedLogYear(){
  const field=$('log-from');if(!field)return;
  const n=Number(readLocal(LOG_YEAR_ROOT+accountId)),current=new Date().getUTCFullYear();
  field.value=String(accountValid(accountId)&&Number.isInteger(n)&&n>=2004&&n<=current?n:current);
 }
 function loadAccount(){
  ledger=[];customPrices={};loadedId=accountId;
  if(accountValid(accountId)){
   try{const saved=JSON.parse(localStorage.getItem(LEDGER_ROOT+accountId)||'[]');ledger=Array.isArray(saved)?saved.map(safeEntry).filter(Boolean).slice(-10000):[];}catch(_){}
   try{const saved=JSON.parse(localStorage.getItem(PRICE_ROOT+accountId)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))customPrices=saved;}catch(_){}
  }
  accountState.textContent=accountValid(accountId)?('Active Torn account: '+(identity?.name||'Player')+' ['+accountId+']'):'Account not detected — inventory locked';renderLedger();loadOrnaments();
  const owner=accountId;if(accountValid(owner)&&inventoryDBAvailable())inventoryResult(()=>inventoryAccess(owner,()=>({})),()=>{if(ledgerAccountMatches(owner)){renderLedger();void maybeRefreshCatalog();}},reportInventoryStorage);
 }
 let lastLedgerSaveError='';
 function storageQuotaError(e){return e?.name==='QuotaExceededError'||e?.name==='NS_ERROR_DOM_QUOTA_REACHED'||e?.code===22||e?.code===1014||/quota|storage (?:is )?full/i.test(String(e?.message||''));}
 function compactLogAudit(meta){
  if(!meta?.audit?.rewardDetails)return meta;
  const audit={...meta.audit,rewardDetailsTruncated:true};delete audit.rewardDetails;
  return {...meta,audit};
 }
 function writeLogSyncMeta(account,meta){
  try{const raw=JSON.stringify(meta);localStorage.setItem(LOG_SYNC_ROOT+account,raw.length>24000?JSON.stringify(compactLogAudit(meta)):raw);return true;}
  catch(e){if(!storageQuotaError(e))return false;}
  try{localStorage.setItem(LOG_SYNC_ROOT+account,JSON.stringify(compactLogAudit(meta)));return true;}catch(_){return false;}
 }
 function saveLedger(){
  lastLedgerSaveError='';
  if(!accountValid(accountId)||identityFromPage()?.id!==accountId){lastLedgerSaveError='Logged-in Torn identity is unavailable. Inventory is locked.';message(lastLedgerSaveError,true);return false;}
  const key=LEDGER_ROOT+accountId,raw=JSON.stringify(ledger);
  const write=value=>{localStorage.setItem(key,value);return true;};
  const fail=e=>{lastLedgerSaveError=storageQuotaError(e)?'Browser storage quota exceeded ('+raw.length+' characters needed). Existing inventory retained.':'Browser storage write failed ('+String(e?.name||'Error').replace(/[^a-zA-Z0-9_]/g,'').slice(0,50)+'). Existing inventory retained.';message(lastLedgerSaveError,true);return false;};
  try{return write(raw);}catch(e){if(!storageQuotaError(e))return fail(e);}
  // Keep verified history, key, settings and lock. Free only our disposable diagnostic/cache data.
  try{
   const m=readLogSyncMeta(accountId);
   localStorage.setItem(LOG_SYNC_ROOT+accountId,JSON.stringify(compactLogAudit(m)));
  }catch(_){}
  try{return write(raw);}catch(e){if(!storageQuotaError(e))return fail(e);}
  for(const cache of [catalogKey,officialCatalogKey,hasSavedPriceKey()?publicCatalogKey:directCatalogKey,hasSavedPriceKey()?directCatalogKey:publicCatalogKey]){
   try{
    const stored=JSON.parse(readLocal(cache)||'null');
    if(cache===directCatalogKey&&stored&&(!officialSessionCatalog||stored.fetchedAt>officialSessionCatalog.fetchedAt))officialSessionCatalog=stored;
    if(cache===publicCatalogKey&&stored&&(!publicSessionCatalog||stored.fetchedAt>publicSessionCatalog.fetchedAt))publicSessionCatalog=stored;
    localStorage.removeItem(cache);
   }catch(_){}
   try{return write(raw);}catch(e){if(!storageQuotaError(e))return fail(e);}
  }
  // Last resort: lossless compact rows, same account key, no history deletion.
  try{return write(JSON.stringify(ledger.map(r=>[r.id,r.date,r.type,r.itemId||'',r.name||'',r.qty,r.bucks,r.source])));}
  catch(e){return fail(e);}
 }
 function reloadInventory(){
  if(!accountValid(accountId)||identityFromPage()?.id!==accountId)return false;
  try{
   const raw=JSON.parse(localStorage.getItem(LEDGER_ROOT+accountId)||'[]');
   if(!Array.isArray(raw))return false;
   ledger=raw.map(safeEntry).filter(Boolean).slice(-10000);return true;
  }catch(_){return false;}
 }
 // The ledger lives in a dedicated origin-local IndexedDB database when available.
 // LocalStorage is retained for preferences, API key and tiny scan-lock metadata.
 let inventoryDBPromise=null,inventoryQueue=Promise.resolve();
 const inventoryMarker='{"northstarLedger":"indexeddb-v1"}';
 function inventoryDBAvailable(){try{return typeof indexedDB!=='undefined'&&!!indexedDB;}catch(_){return false;}}
 function openInventoryDB(){
  if(inventoryDBPromise)return inventoryDBPromise;
  inventoryDBPromise=new Promise((resolve,reject)=>{
   let request,done=false,timer;
   const fail=()=>{if(done)return;done=true;clearTimeout(timer);reject(Error('Inventory database could not be opened. Existing inventory retained.'));};
   try{
    request=indexedDB.open('ChristmasTownNorthStarInventory',1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('accounts'))request.result.createObjectStore('accounts');};
    request.onerror=fail;request.onblocked=fail;
    request.onsuccess=()=>{if(done){request.result.close();return;}done=true;clearTimeout(timer);const db=request.result;db.onversionchange=()=>{db.close();inventoryDBPromise=null;};resolve(db);};
    timer=setTimeout(fail,10000);
   }catch(_){fail();}
  });
  inventoryDBPromise.catch(()=>{inventoryDBPromise=null;});
  return inventoryDBPromise;
 }
 function ledgerAccountMatches(account){return accountValid(account)&&accountId===account&&identityFromPage()?.id===account;}
 function readLegacyLedger(account){
  const raw=localStorage.getItem(LEDGER_ROOT+account);
  if(raw===inventoryMarker)return {raw,rows:null};
  const parsed=JSON.parse(raw||'[]');if(!Array.isArray(parsed))throw Error('Existing inventory storage is invalid.');
  return {raw,rows:parsed.map(safeEntry).filter(Boolean).slice(-10000)};
 }
 function databaseInventoryOperation(account,change){
  return openInventoryDB().then(db=>new Promise((resolve,reject)=>{
   if(!ledgerAccountMatches(account)){reject(Error('Active Torn account changed. Inventory unchanged.'));return;}
   let tx,output,rows,legacy=null,failure=null;
   try{
    tx=db.transaction('accounts','readwrite');
    const store=tx.objectStore('accounts'),get=store.get(account);
    const abort=e=>{failure=e;try{tx.abort();}catch(_){}};
    get.onsuccess=()=>{
     try{
      if(!ledgerAccountMatches(account))throw Error('Active Torn account changed. Inventory unchanged.');
      const existing=get.result;
      if(existing===undefined){legacy=readLegacyLedger(account);if(legacy.rows===null)throw Error('Inventory database record is missing; no history was overwritten.');rows=legacy.rows;}
      else{if(!Array.isArray(existing)||existing.length>10000)throw Error('Stored inventory format is invalid.');rows=existing.map(safeEntry);if(rows.some(r=>!r))throw Error('Stored inventory rows are invalid; no history was overwritten.');}
      output=change(rows)||{};
      if(output.rows!==undefined){if(!Array.isArray(output.rows)||output.rows.length>10000)throw Error('Inventory record limit exceeded.');rows=output.rows;}
      if(existing===undefined||output.rows!==undefined)store.put(rows,account);
     }catch(e){abort(e);}
    };
    tx.oncomplete=()=>{
     // The transaction is durable before retiring the legacy copy. Never erase an unrelated/newer local record.
     try{const current=localStorage.getItem(LEDGER_ROOT+account);if(legacy!==null&&current!==inventoryMarker&&current===legacy.raw)localStorage.setItem(LEDGER_ROOT+account,inventoryMarker);}catch(_){}
     if(ledgerAccountMatches(account))ledger=rows;
     resolve(output?.value);
    };
    tx.onabort=()=>reject(failure||Error('Inventory database write failed ('+(tx.error?.name||'transaction aborted')+'). Existing inventory retained.'));
    tx.onerror=()=>{}; // onabort supplies the transaction error, not an early success.
   }catch(e){reject(e);}
  }));
 }
 // Change callbacks return {rows,value} to commit or {value} to leave unchanged.
 // The same API supports older WebViews without IndexedDB using the existing local storage writer.
 function inventoryAccess(account,change){
  if(inventoryDBAvailable()){
   const task=inventoryQueue.then(()=>databaseInventoryOperation(account,change));
   inventoryQueue=task.catch(()=>{});return task;
  }
  if(!ledgerAccountMatches(account)||!reloadInventory())throw Error('Cannot read inventory. Existing inventory retained.');
  const previous=ledger,output=change(ledger)||{};
  if(output.rows!==undefined){ledger=output.rows;if(!saveLedger()){ledger=previous;throw Error(lastLedgerSaveError||'Could not save inventory.');}}
  return output.value;
 }
 function inventoryResult(operation,success,failure){
  try{const result=operation();return result&&typeof result.then==='function'?result.then(success,failure):success(result);}
  catch(e){return failure(e);}
 }
 function reportInventoryStorage(e){message(String(e?.message||'Inventory storage failed. Existing inventory retained.').slice(0,240),true);return false;}
 function remainingQty(entry){return Math.max(0,entry.qty);}
 function rewardKey(entry){const id=catalogItemId(entry.name,entry.itemId);return id?'id:'+id:'name:'+normalizeItemName(entry.name);}
 function getPrice(name,id){
  const key=normalizeItemName(name);
  const catalog=itemCatalog[catalogItemId(name,id)];
  if(typeof catalog?.value==='number'&&Number.isFinite(catalog.value)&&catalog.value>=0)return {value:catalog.value,source:'catalog'};
  return null;
 }
 function renderMarketItemName(row){
  const id=String(row.id||'');
  if(!/^\d{1,8}$/.test(id)||Number(id)<=0)return esc(row.name)+' <span class="cti-find-id">(ID unknown)</span>';
  const link='<a class="cti-find-id" href="https://www.torn.com/page.php?sid=ItemMarket#/market/view=search&amp;itemID='+id+'" target="_blank" rel="noopener noreferrer" title="Open Torn Item Market for item #'+id+'">(#'+id+')</a>';
  return row.name==='Item #'+id?'Item '+link:esc(row.name)+' '+link;
 }
 function countChestEvents(rows){
  const types=['Bronze chest','Silver chest','Gold chest','Combination chest','Unclassified chest'];
  const result=fromEntries(types.map(t=>[t,0])),groups=new Map(),bare=[];
  for(const r of rows){
   if(!types.includes(r.type))continue;
   const at=Date.parse(r.date);
   if(!r.itemId&&!r.name){bare.push({type:r.type,at,qty:r.qty,id:r.id});continue;}
   const id=String(r.id||'');
   const key=/^auto:(?:log|reward):/.test(id)?id.replace(/:[^:]+$/,''):'local:'+r.type+':'+Math.floor(at/1000);
   if(!groups.has(key))groups.set(key,{type:r.type,at});
  }
  const events=[...groups.values()];
  for(const e of events)result[e.type]++;
  // Standalone legacy chest rows may mirror the contents transaction. Match
  // at most one marker to each nearby transaction, not each item in its contents.
  const matched=new Set();
  for(const b of bare){
   let remaining=b.qty;
   const matches=events.map((e,i)=>({e,i,delta:Math.abs(e.at-b.at)})).filter(x=>!matched.has(x.i)&&x.delta<=30000&&(x.e.type===b.type||x.e.type==='Unclassified chest'||b.type==='Unclassified chest')).sort((a,b)=>a.delta-b.delta);
   for(const {e,i} of matches){
    if(!remaining)break;matched.add(i);remaining--;if(e.type==='Unclassified chest'&&b.type!==e.type){result[e.type]--;result[b.type]++;}
   }
   result[b.type]+=remaining;
  }
  return result;
 }
 function inventoryArtworkActive(){return active()&&panel.classList.contains('cti-open');}
 function directItemArtworkUrl(id){return /^[1-9][0-9]{0,7}$/.test(String(id))?'/images/items/'+id+'/medium.png':'';}
 function refreshInventoryArtworkControls(){
  const grid=$('finds-rows'),status=$('artwork-status');
  if(!grid||!status)return;
  const missing=(grid.querySelectorAll?.('[data-item-art-id]')||[]).length;
  const pending=(grid.querySelectorAll?.('img[data-item-art-loading]')||[]).length;
  status.hidden=!missing&&!pending;
  status.textContent=pending?'Loading '+pending+' requested image(s)…':missing?missing+' image(s) not yet cached. Reopen Inventory or Items found to load missing Torn artwork. No extra API calls.':'';
 }
 function restoreRequestedInventoryArt(){
  const grid=$('finds-rows');if(!grid)return;
  // Move existing requested nodes, without assigning src again, across card redraws.
  for(const placeholder of grid.querySelectorAll?.('[data-item-art-id]')||[]){
   const id=placeholder.getAttribute('data-item-art-id'),state=requestedInventoryArt.get(id);
   if(state&&typeof placeholder.replaceWith==='function')placeholder.replaceWith(state.img);
  }
 }
 function loadInventoryItemArtwork(event){
  if(!event?.isTrusted||!inventoryArtworkActive())return;
  const grid=$('finds-rows');if(!grid)return;
  for(const placeholder of grid.querySelectorAll('[data-item-art-id]')){
   if(!inventoryArtworkActive())break;
   const id=placeholder.getAttribute('data-item-art-id'),url=directItemArtworkUrl(id);
   if(!url||requestedInventoryArt.has(id)||typeof placeholder.replaceWith!=='function')continue;
   const cached=cachedItemArt(id);
   const img=document.createElement('img');img.width=76;img.height=76;img.alt=placeholder.getAttribute('data-item-art-name')||'Item artwork';
   if(cached){img.src=cached;placeholder.replaceWith(img);continue;}
   const state={img,placeholder};requestedInventoryArt.set(id,state);img.setAttribute('data-item-art-loading',id);
   img.addEventListener('load',()=>{
    img.removeAttribute('data-item-art-loading');requestedInventoryArt.delete(id);
    if(inventoryArtworkActive()&&img.isConnected){
     const data=rememberItemArt(img,id);
     if(data){storeItemArt();img.src=data;}
    }
    refreshInventoryArtworkControls();
   },{once:true});
   img.addEventListener('error',()=>{
    requestedInventoryArt.delete(id);
    if(img.isConnected)img.replaceWith(placeholder);
    refreshInventoryArtworkControls();
   },{once:true});
   placeholder.replaceWith(img);
   // Same item-ID native medium PNG address, assigned only in the trusted click.
   img.src=url;
  }
  refreshInventoryArtworkControls();
 }
 function renderLedger(){
  const shownLedger=ledgerForYear();
  let spent=0,prized=0,received=0;
  const typeCounts=fromEntries(TYPES.map(t=>[t,0]));
  for(const r of shownLedger){
   spent+=r.bucks||0;
   // A chest with its item name records chest contents, not a second chest.
   if(!r.name&&typeCounts[r.type]!==undefined)typeCounts[r.type]+=r.qty;
   if(r.name||r.itemId){const qty=remainingQty(r);received+=qty;const price=getPrice(r.name,r.itemId);if(price)prized+=price.value*qty;}
  }
  const chestCounts=countChestEvents(shownLedger);
  const summary=[['Reward items',received],['Chests',Object.values(chestCounts).reduce((n,v)=>n+v,0)],['Keys',typeCounts['Bronze key']+typeCounts['Silver key']+typeCounts['Gold key']+typeCounts['Unclassified key']]];
  const existingTests=shownLedger.filter(e=>e.source==='test').length;
  if(existingTests)summary.push(['Existing test entries',existingTests]);
  // Items Found: aggregate by actual Torn item ID wherever available.
  const finds=new Map();
  for(const event of shownLedger){
   if((!event.name&&!event.itemId)||!remainingQty(event))continue;
   const id=catalogItemId(event.name,event.itemId);const cat=id?itemCatalog[id]:null;
   const name=String(cat?.name||event.name||('Item #'+event.itemId));
   const key=rewardKey(event);
   let row=finds.get(key);
   if(!row){row={key,id,name,qty:0,unit:null,total:null};finds.set(key,row);}
   row.qty+=remainingQty(event);
  }
  let findsTotal=0,findsPriced=0;
  for(const row of finds.values()){
   const price=getPrice(row.name,row.id);
   row.unit=price?price.value:null;
   row.total=row.unit===null?null:row.unit*row.qty;
   if(row.total!==null){findsTotal+=row.total;findsPriced+=row.qty;}
  }
  const avg=findsPriced?Math.round(findsTotal/findsPriced):null;
  const summaryCard=([label,val])=>`<div class="cti-card">${esc(label)}<b>${esc(val)}</b>${label==='Chests'?'<small class="cti-muted" style="display:block;line-height:1.5">Combination: '+chestCounts['Combination chest']+' · Gold: '+chestCounts['Gold chest']+' · Silver: '+chestCounts['Silver chest']+' · Bronze: '+chestCounts['Bronze chest']+(chestCounts['Unclassified chest']?' · Unknown: '+chestCounts['Unclassified chest']:'')+'</small>':label==='Keys'?'<small class="cti-muted" style="display:block;line-height:1.5">Gold: '+typeCounts['Gold key']+' · Silver: '+typeCounts['Silver key']+' · Bronze: '+typeCounts['Bronze key']+(typeCounts['Unclassified key']?' · Unknown: '+typeCounts['Unclassified key']:'')+'</small>':''}</div>`;
  stats.innerHTML=`<div class="cti-summary-primary"${existingTests?' data-has-tests="true"':''}>${summary.map(summaryCard).join('')}</div><div class="cti-market-summary">${[['Market Value',money(prized)],['Average Item Value',avg===null?'Unpriced':money(avg)]].map(summaryCard).join('')}</div><div class="cti-currency-summary">${summaryCard(['Christmas Bucks spent',spent])}<div class="cti-card">Current Christmas Bucks<b id="${ID}-held-bucks">Not shown</b></div><div class="cti-card">Current Exchange Coupons<b id="${ID}-held-coupons">Not shown</b></div></div>`;
  updateNativeCurrencyCards();
  const findsRows=[...finds.values()].sort((a,b)=>{
   let aValue=a[findsSort],bValue=b[findsSort];
   let diff=typeof aValue==='string'?aValue.localeCompare(bValue):(aValue===null?-1:bValue===null?1:aValue-bValue);
   return (findsSortDesc?-1:1)*diff;
  });
  if(active())captureVisibleItemArt();
  $('finds-rows').innerHTML=findsRows.map(row=>{
   const imageRef=row.id?itemCatalog[row.id]?.image||'https://www.torn.com/images/items/'+row.id+'/medium.png':'',art=row.id?passiveArtwork(imageRef):'';
   const display=art?'<img width="76" height="76" alt="" src="'+esc(art)+'">':imageRef?'<a href="'+esc(imageRef)+'" target="_blank" rel="noopener noreferrer" data-item-art-id="'+esc(row.id)+'" data-item-art-name="'+esc(row.name)+'" title="Open this official item image manually" aria-label="Open item artwork">'+ '🎁</a>':'🎁';
   return `<article class="cti-find-card"><div class="cti-find-image">${display}<span class="cti-find-count">×${row.qty.toLocaleString()}</span></div><strong class="cti-find-name">${renderMarketItemName(row)}</strong><div class="cti-find-prices"><span>Each <b>${row.unit===null?'Unpriced':money(row.unit)}</b></span><span>Total <b>${row.total===null?'Unpriced':money(row.total)}</b></span></div></article>`;
  }).join('')||'<div class="cti-empty">No recorded Torn items yet.</div>';
  restoreRequestedInventoryArt();refreshInventoryArtworkControls();

 }
 window.addEventListener('storage',e=>{if(e.key===LEDGER_ROOT+accountId&&accountValid(accountId))inventoryResult(()=>inventoryAccess(accountId,()=>({})),renderLedger,reportInventoryStorage);if(e.key===ORNAMENT_ROOT+accountId&&identityFromPage()?.id===accountId)loadOrnaments();});
 $('inventory-toggle').addEventListener('click',event=>{
  const open=panel.classList.toggle('cti-open');$('inventory-toggle').textContent='📦 Inventory '+(open?'▴':'▾');$('inventory-toggle').setAttribute('aria-expanded',String(open));
  if(open){
   safeTask('Inventory artwork',()=>{if(!event.isTrusted)return;refreshIdentity();if(!ledgerAccountMatches(accountId))return;loadInventoryItemArtwork(event);});
   safeTask('Inventory opened',refreshInventoryOnOpen);
  }
 });
 let rewardRefreshTimer=null;
 function refreshAfterReward(){
  // Confirmed pickups update the local ledger and prices, never the log endpoint.
  if(rewardRefreshTimer!==null)clearTimeout(rewardRefreshTimer);
  rewardRefreshTimer=setTimeout(()=>{rewardRefreshTimer=null;void maybeRefreshCatalog();},1000);
 }
 function refreshInventoryOnOpen(){
  refreshIdentity();
  if(!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
  const owner=accountId;
  return inventoryResult(()=>inventoryAccess(owner,()=>({})),()=>{
   if(!ledgerAccountMatches(owner))return;
   refreshCatalogFromLocal();renderLedger();catalogStatus();loadOrnaments();readNativeOrnaments();syncSavedLogKey();
   void maybeSyncLogs();void maybeRefreshCatalog();
  },e=>{reportInventoryStorage(e);void maybeSyncLogs();});
 }
 
 // Local, read-only inventory report. Clone only the drawer, never the page or storage.
 function buildInventoryHtml(){
  const copy=inv.cloneNode(true);
  // Remove the complete private/API subtree before serializing anything, even if closed.
  copy.querySelector('#'+ID+'-log-refresh')?.remove();
  copy.querySelector('.cti-export-zone')?.remove();
  copy.querySelector('#'+ID+'-notice')?.remove();
  // No live actions or credentials in a static report. Keep the selected values visible.
  for(const el of copy.querySelectorAll('input,textarea,button,script,iframe,object,embed,form'))el.remove();
  for(const el of copy.querySelectorAll('select')){
   const live=inv.querySelector('#'+el.id);
   for(const opt of el.options)opt.toggleAttribute('selected',opt.value===live?.value);
   el.disabled=true;
  }
  for(const el of copy.querySelectorAll('details'))el.open=true;
  // Fully offline report: copy pixels from already decoded images only, never load remote assets.
  const liveImages=[...inv.querySelectorAll('img')];
  for(const img of copy.querySelectorAll('img')){
   if(/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(img.getAttribute('src')||'')){img.removeAttribute('srcset');continue;}
   const live=liveImages.find(x=>x.getAttribute('src')===img.getAttribute('src')&&x.complete&&x.naturalWidth>0);
   try{if(!live)throw Error('No loaded image');const canvas=document.createElement('canvas');canvas.width=live.naturalWidth;canvas.height=live.naturalHeight;canvas.getContext('2d').drawImage(live,0,0);img.src=canvas.toDataURL('image/png');img.removeAttribute('srcset');}
   catch(_){img.replaceWith(document.createTextNode('🎁'));}
  }
  for(const el of copy.querySelectorAll('*'))for(const attr of [...el.attributes]){
   if(/^on/i.test(attr.name)||attr.name==='srcdoc')el.removeAttribute(attr.name);
  }
  const shell=document.createElement('main');shell.id=ID+'-panel';shell.className='cti-open';
  const computed=getComputedStyle(panel);
  for(const key of ['panel','surface','button','field','border','text','muted','accent','active']){
   const v=computed.getPropertyValue('--ct-theme-'+key).trim();
   if(/^#[0-9a-f]{3,8}$/i.test(v)||/^rgba?\([0-9., %]+\)$/i.test(v))shell.style.setProperty('--ct-theme-'+key,v);
  }
  shell.appendChild(copy);
  // Reuse the actual inventory stylesheet, including responsive card layouts.
  const reportCSS=css.textContent.split('\n').filter(line=>line.includes('#'+ID+'-panel')).join('\n');
  const title='Christmas Town NorthStar — Inventory '+selectedLogYear();
  const width=Math.max(280,Math.round(panel.getBoundingClientRect().width)||800);
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><title>'+esc(title)+'</title><style>'+reportCSS+'\nbody{margin:0;padding:10px;background:'+(shell.style.getPropertyValue('--ct-theme-panel')||'#1b2630')+'}main{max-width:'+width+'px;margin:0 auto!important}select:disabled{opacity:1} </style></head><body>'+shell.outerHTML+'</body></html>';
 }
 function downloadInventoryHtml(){
  if(!ledgerAccountMatches(accountId)){message('Cannot verify your current Torn account. Export not created.',true);return false;}
  let url='',link=null;
  try{
   // Snapshot what is currently displayed. No new API scan, storage mutation or upload.
   const html=buildInventoryHtml(),day=new Date().toISOString().slice(0,10);
   url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
   link=document.createElement('a');link.href=url;link.download='Christmas_Town_NorthStar_Inventory_'+selectedLogYear()+'_'+day+'.html';link.style.display='none';
   (document.body||document.documentElement).appendChild(link);link.click();
   message('HTML inventory download requested.');
   return true;
  }catch(_){message('HTML export failed. Please try again.',true);return false;}
  finally{if(link)link.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),60000);}
 }
 $('export-html').addEventListener('click',downloadInventoryHtml);
 // Resolve identity from Torn's page bootstrap and fail closed on absent identity.
 function refreshIdentity(){
  if(!active())return;
  const next=identityFromPage();
  if(next?.id===accountId){identity=next;return;}
  logSyncEpoch++;activeLogLease?.wake?.();catalogError='';
  identity=next;accountId=next?.id||'';currencyBalances.account=accountId;currencyBalances.bucks=null;currencyBalances.coupons=null;
  restoreSelectedLogYear();refreshCatalogFromLocal();loadAccount();syncSavedLogKey(true);
  // v1.3.8 keys are obsolete. Remove this script's old key for the active account only.
  if(accountValid(accountId))try{localStorage.removeItem('ct-compass-public-api-key:'+accountId);}catch(_){}
  catalogStatus();void maybeRefreshCatalog();
  if(!accountId)message('Cannot verify your current Torn account from #torn-user. Inventory capture disabled.',true);
  else message('Using the logged-in Torn account ['+accountId+'].');
  if(runtime.ready)tryPageLoadLogSync();
 }
 refreshIdentity();
 setInterval(()=>safeTask('Account',refreshIdentity),2500);
 function uniqueEntry(type,name,qty,bucks,signature,itemId=''){
  const owner=accountId;if(!identity||!ledgerAccountMatches(owner)||isOrnamentCount(name)||!TYPES.includes(type)||!Number.isInteger(qty)||qty<=0||qty>9999)return false;
  const entryId=('auto:'+signature).slice(0,1024),at=new Date().toISOString();
  return inventoryResult(()=>inventoryAccess(owner,rows=>{
   if(rows.length>=10000||rows.some(e=>e.id===entryId||(e.id.length===100&&entryId.startsWith(e.id))))return {value:false};
   return {rows:rows.concat({itemId:/^\d{1,8}$/.test(String(itemId))?String(itemId):'',id:entryId,date:at,type,name:String(name||'').slice(0,100),qty,bucks,source:'auto'}),value:true};
  }),committed=>{if(committed&&ledgerAccountMatches(owner)){renderLedger();refreshAfterReward();message('Recorded: '+type+(name?' — '+name:'')+' ×'+qty);return true;}return false;},reportInventoryStorage);
 }
 // Explicit, newly added outcome messages only. No map-disappearance or shop-stock inference.
 const REWARD_WINDOW=30000, REWARD_WAIT=4500;
 const rewardRun=Date.now().toString(36)+':'+Math.random().toString(36).slice(2);
 let rewardSeq=0,rewardAccount='',rewardSeedNeeded=true;
 let rewardVisible=new Set(),pendingRewards=new Map(),recentText=new Map(),rewardCredits=[],recordedTransactions=new Map();
 function rewardContext(){
  if(!active()||!accountValid(accountId)||identityFromPage()?.id!==accountId){rewardSeedNeeded=true;pendingRewards.clear();return false;}
  if(rewardAccount!==accountId){rewardAccount=accountId;rewardVisible=new Set();pendingRewards.clear();recentText.clear();rewardCredits=[];recordedTransactions.clear();rewardSeedNeeded=true;}
  return true;
 }
 function rewardKind(context,fallback='Other reward'){
  const s=String(context||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  if(/christmasbucks|buckpurchase|buckexchange|exchangebucks|purchase|buyitem|bought/.test(s))return 'Christmas Bucks purchase';
  if(/coupon|exchange/.test(s))return 'Coupon exchange';
  if(/santa/.test(s)&&!/santaclaw/.test(s))return 'Santa gift';
  if(/spin(?:the)?(?:christmas)?wheel|spun(?:the)?(?:christmas)?wheel|wheelspin/.test(s))return 'Spin The Wheel';
  if(/presentpick|pickpresent|pickedoutapresent/.test(s))return 'Present Pick';
  for(const [type,re] of [['Bronze chest',/bronzechest|chestbronze/],['Silver chest',/silverchest|chestsilver/],['Gold chest',/gold(?:en)?chest|chestgold(?:en)?/],['Combination chest',/(?:combination|combo)chest|chest(?:combination|combo)/]])if(re.test(s))return type;
  return fallback;
 }
 function isOrnamentCount(name){return /^\s*(?:\d[\d,]*\s+)?ornaments?\s*$/i.test(String(name||''));}
 function positiveRewardQty(raw){if(typeof raw!=='number'&&!(typeof raw==='string'&&/^\d+$/.test(raw)))return 0;const n=Number(raw);return Number.isSafeInteger(n)&&n>0&&n<=9999?n:0;}
 function rewardItem(name,id,qty,type,bucks=0){
  if(isOrnamentCount(name))return null;id=catalogItemId(name,id);if(!/^\d{1,8}$/.test(id)||Number(id)<1||!positiveRewardQty(qty)||isOrnamentCount(itemCatalog[id]?.name))return null;
  return {itemId:id,name:String(itemCatalog[id]?.name||name||('Item #'+id)).slice(0,100),qty,type,bucks};
 }
 // A purchase cost is a transaction, not an item quantity or a currency balance.
 function bucksCost(data,allowPlain=false,claimCost){
  const keys=['bucksSpent','christmasBucksSpent','bucks_spent','christmas_bucks_spent','bucksCost','christmasBucksCost','bucks_cost','christmas_bucks_cost'];
  if(allowPlain)keys.push('bucks','christmas_bucks','christmasBucks');
  const values=keys.map(k=>data?.[k]).filter(v=>v!==undefined&&v!==null);
  if(claimCost!==undefined&&claimCost!==null)values.push(claimCost);
  if(!values.length)return {value:0,known:false};
  const amounts=values.map(v=>(typeof v==='number'||typeof v==='string'&&/^\d+$/.test(v))?Number(v):NaN);
  if(amounts.some(v=>!Number.isSafeInteger(v)||v<0||v>999999||v!==amounts[0]))return {value:0,invalid:true};
  return {value:amounts[0],known:true};
 }
 function spendMarker(bucks){return {type:'Christmas Bucks purchase',name:'',itemId:'',qty:1,bucks};}
 function isSpendMarker(r){return r.type==='Christmas Bucks purchase'&&!r.name&&!r.itemId&&r.bucks>0;}
 function evidenceKey(r){return isSpendMarker(r)?'bucks-spent:'+r.bucks:r.itemId?'item:'+r.itemId:'container:'+r.type;}
 function evidenceSignature(r){return evidenceKey(r)+'|'+r.qty;}
 // Extract only explicit completed reward messages, not offers or ornament totals.
 function christmasRewardClaim(text){
  const t=String(text||'').replace(/\s+/g,' ').trim().replace(/[.!]$/,'');
  if(t.length<8||t.length>6000)return null;
  let m;
  if((m=t.match(/^you visited Santa(?: Claus)? and received (.+)$/i)))return {body:m[1],type:'Santa gift',bucks:0};
  if((m=t.match(/^you spun (?:the )?(?:Christmas )?wheel and received (.+)$/i)))return {body:m[1],type:'Spin The Wheel',bucks:0};
  if((m=t.match(/^you picked out a present and received (.+)$/i)))return {body:m[1],type:'Present Pick',bucks:0};
  if((m=t.match(/^you (?:successfully )?(?:opened|unlocked) (?:a |an |the )?(bronze|silver|gold(?:en)?|combination|combo) chest and received (.+)$/i)))return {body:m[2],type:rewardKind(m[1].replace(/^combo$/i,'combination')+' chest'),bucks:0};
  if((m=t.match(/^you exchanged [\d,]+ coupons? and received (.+)$/i)))return {body:m[1],type:'Coupon exchange',bucks:0};
  if((m=t.match(/^you (?:exchanged ([\d,]+)\s*x?\s*Christmas bucks? (?:for|and received)|spent ([\d,]+)\s*x?\s*Christmas bucks? on) (.+)$/i))){const bucks=Number((m[1]||m[2]).replace(/,/g,''));return Number.isSafeInteger(bucks)&&bucks<=999999?{body:m[3],type:'Christmas Bucks purchase',bucks}:null;}
  if((m=t.match(/^you (?:have )?(?:successfully )?(?:bought|purchased) (.+?) (?:for|costing) ([\d,]+)\s*x?\s*Christmas bucks?$/i))){const bucks=Number(m[2].replace(/,/g,''));return Number.isSafeInteger(bucks)&&bucks<=999999?{body:m[1],type:'Christmas Bucks purchase',bucks}:null;}
  if((m=t.match(/^you (?:found|find) (.+) in Christmas Town$/i)))return {body:m[1],type:'Mystery gift',bucks:0};
  return null;
 }
 function nonItemRewardText(text){
  const t=String(text||'').trim().replace(/[.!]$/,'');
  return /^(?:\$\s*[\d,]+(?:\.\d{1,2})?|[\d,]+\s*(?:x\s*)?(?:Christmas bucks?|(?:prize )?coupons?|ornaments?|snow globes?|dollars?))$/i.test(t)||isOrnamentCount(t);
 }
 function parseClaimItems(claim){
  const part=raw=>{
   let name=raw.trim().replace(/^[\u201c"' ]+|[\u201d"' ]+$/g,'').replace(/[.!]$/,'').trim();
   if(nonItemRewardText(name))return false;
   const q=name.match(/^(\d+)\s*(?:[x\u00d7]\s*|\s+)/i),qty=q?positiveRewardQty(q[1]):1;
   if(q)name=name.slice(q[0].length);name=name.replace(/^(?:a|an|the)\s+/i,'').trim();
   return rewardItem(name,'',qty,claim.type);
  };
  const whole=part(claim.body);
  let rows=whole!==null?[whole]:claim.body.split(/\s*(?:,(?!\d)|;|\s+and\s+)\s*/i).map(part);
  if(!rows.length||rows.some(r=>r===null))return null;
  const result=new Map();for(const r of rows){if(!r)continue;const key=evidenceKey(r),old=result.get(key);if(old)old.qty+=r.qty;else result.set(key,r);}
  rows=[...result.values()];if(rows.some(r=>!positiveRewardQty(r.qty)))return null;
  if(rows.length)rows[0].bucks=claim.bucks||0;return rows;
 }
 function parseRewardText(text){
  const t=String(text||'').replace(/\s+/g,' ').trim();
  if(t.length<8||t.length>6000)return [];
  const key=t.match(/^you (?:have )?(?:successfully )?(?:found|collected|picked up|obtained|received|find) (?:a |an |the )?(bronze|silver|gold(?:en)?) key(?: in Christmas Town)?[.!]?$/i);
  if(key){const color=key[1].toLowerCase().replace('golden','gold');return [{type:color[0].toUpperCase()+color.slice(1)+' key',name:'',itemId:'',qty:1,bucks:0}];}
  const explicit=christmasRewardClaim(t);if(explicit){const rows=parseClaimItems(explicit)||[];return rows.length?rows:explicit.type==='Christmas Bucks purchase'&&explicit.bucks>0?[spendMarker(explicit.bucks)]:[];}
  const open=t.match(/^you (?:successfully )?(?:opened|unlocked|found|collected|picked up|obtained|received|find) (?:a |an |the )?(bronze|silver|gold(?:en)?|combination|combo) (chest|key)[.!]?$/i);
  if(open){let k=open[1].toLowerCase();k=k==='combo'?'Combination':k==='golden'?'Gold':k[0].toUpperCase()+k.slice(1);const type=k+' '+open[2].toLowerCase();return TYPES.includes(type)?[{type,name:'',itemId:'',qty:1,bucks:0}]:[];}
  if(/^you (?:found|collected|picked up|received|find) (?:a |an )?mystery (?:gift|present)[.!]?$/i.test(t))return [{type:'Mystery gift',name:'',itemId:'',qty:1,bucks:0}];
  const m=t.match(/^you (?:have )?(?:successfully )?(find|found|receive|received|win|won|were awarded|obtained|collected|picked up|bought|purchased|exchanged (?:your )?coupons? for|redeemed (?:your )?coupons? for)\s+(.+?)[.!]?$/i);
  if(!m)return [];
  let body=m[2],type=rewardKind(m[1],/find|found/i.test(m[1])?'Mystery gift':'Other reward'),bucks=0;
  const purchase=body.match(/\s+(?:for|costing)\s+([\d,]+)\s*x?\s*Christmas Bucks?$/i);
  if(purchase){bucks=Number(purchase[1].replace(/,/g,''));if(!Number.isSafeInteger(bucks)||bucks<0||bucks>999999)return [];type='Christmas Bucks purchase';body=body.slice(0,purchase.index);}
  const origin=body.match(/\s+(?:from|for|at|by)\s+(?:the |a |your )?(Santa(?: Claus)?(?:'s gift)?|(?:bronze|silver|gold|combination) chest|(?:coupon exchange|exchanging coupons|redeeming coupons)|Spin (?:the )?Wheel|Present Pick|mystery gift)$/i);
  if(origin){type=rewardKind(origin[1],type);body=body.slice(0,origin.index);}
  const rows=parseClaimItems({body,type,bucks})||[];return rows.length?rows:type==='Christmas Bucks purchase'&&bucks>0?[spendMarker(bucks)]:[];
 }
 function candidateVisible(el){
  if(!(el instanceof HTMLElement)||!el.isConnected||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel'))return false;
  const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')return false;
  const rect=el.getBoundingClientRect();return rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight;
 }
 const validRewardSelector='[role="alert"], [role="status"], [class*="toast" i], [class*="notification" i], [class*="reward" i], [class*="popup" i], [class*="modal" i]';
 function gameLeftPanel(){
  const root=gameRoot();if(!root)return null;
  const rr=root.getBoundingClientRect();
  const nodes=[...root.querySelectorAll('[class*="left" i],[class*="game" i],[class*="screen" i],[class*="panel" i],[class*="stage" i]')].filter(el=>{
   if(el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-decoder,#'+ID+'-inline-dpad'))return false;
   const r=el.getBoundingClientRect();return r.width>100&&r.width<Math.min(700,rr.width*.7)&&r.height>200&&r.left<=rr.left+rr.width*.28;
  });
  return nodes.sort((a,b)=>b.getBoundingClientRect().height-a.getBoundingClientRect().height)[0]||root;
 }

 function currentRewardEvidence(){
  const dailyClaims=new Map();const out=new Map(),add=raw=>{if(runtime.ready){const task=dailyClaim(raw);if(task)dailyClaims.set(String(raw).replace(/\s+/g,' ').trim(),task);}for(const r of parseRewardText(raw)){const rows=r.bucks>0&&!isSpendMarker(r)?[spendMarker(r.bucks),{...r,bucks:0}]:[r];for(const row of rows){const key=evidenceSignature(row);if(!out.has(key))out.set(key,row);}}};
  const left=gameLeftPanel(), root=gameRoot();
  if(left&&root){
   const rr=root.getBoundingClientRect(),walker=document.createTreeWalker(left,NodeFilter.SHOW_TEXT);let node,limit=0;
   while((node=walker.nextNode())&&limit++<2000){
    const raw=(node.nodeValue||'').trim();if(!/^you\s/i.test(raw)||raw.length>450)continue;
    const el=node.parentElement;if(!candidateVisible(el))continue;
    const r=el.getBoundingClientRect();if(r.left>rr.left+rr.width*.57||r.bottom<rr.top||r.top>rr.bottom)continue;
    add(raw);if(el.innerText&&el.innerText!==raw)add(el.innerText);
   }
  }
  for(const el of [...document.querySelectorAll(validRewardSelector)].slice(0,80)){
   if(!candidateVisible(el)||el.querySelector(validRewardSelector))continue;add(el.innerText||el.textContent||'');
  }
  if(runtime.ready)observeDailyText(dailyClaims,Date.now());
  return out;
 }
 function pruneRewardEvidence(now){
  rewardCredits=rewardCredits.filter(x=>x.left>0&&now-x.at<REWARD_WINDOW);
  for(const [k,t] of recentText)if(now-t>=REWARD_WINDOW)recentText.delete(k);
  for(const [k,t] of recordedTransactions)if(now-t>REWARD_WINDOW*4)recordedTransactions.delete(k);
 }
 function consumeRewardCredit(r,channel,now){
  let remaining=r.qty;
  for(const credit of rewardCredits){
   if(credit.channel!==channel||credit.key!==evidenceKey(r)||now-credit.at>=REWARD_WINDOW)continue;
   const n=Math.min(remaining,credit.left);credit.left-=n;remaining-=n;if(!remaining)break;
  }
  return remaining;
 }
 function addRewardCredit(r,channel,now){rewardCredits.push({key:evidenceKey(r),left:r.qty,channel,at:now});}
 let evidenceQueue=Promise.resolve();
 function queueRewardWork(work){
  if(!inventoryDBAvailable())return work();
  const result=evidenceQueue.then(work);evidenceQueue=result.catch(()=>{});return result;
 }
 function recordTextReward(r,now){
  // Cost credit must be matched independently: a mirror can lack cost but still grant items.
  if(r.bucks>0&&!isSpendMarker(r)){recordTextReward(spendMarker(r.bucks),now);r={...r,bucks:0};}
  const owner=accountId;
  return queueRewardWork(()=>{if(!ledgerAccountMatches(owner))return;
   const before=rewardCredits.map(x=>({...x})),qty=consumeRewardCredit(r,'response',now);if(!qty)return;
   return inventoryResult(()=>uniqueEntry(r.type,r.name,qty,r.bucks,'text:'+rewardRun+':'+(++rewardSeq),r.itemId),ok=>{
    if(ledgerAccountMatches(owner)){if(ok)addRewardCredit({...r,qty},'text',now);else rewardCredits=before;}
   },e=>{if(ledgerAccountMatches(owner))rewardCredits=before;reportInventoryStorage(e);});
  });
 }
 function scanActiveReward(){
  if(!rewardContext()||!document.querySelector('.items-layer'))return;
  const now=Date.now();pruneRewardEvidence(now);const current=currentRewardEvidence();
  if(rewardSeedNeeded){rewardSeedNeeded=false;rewardVisible=new Set(current.keys());return;}
  for(const [key,r] of current){
   if(rewardVisible.has(key)||recentText.has(key)||pendingRewards.has(key))continue;
   recentText.set(key,now);pendingRewards.set(key,{r,at:now});
  }
  rewardVisible=new Set(current.keys());
  for(const [key,entry] of pendingRewards){if(now-entry.at>=REWARD_WAIT){pendingRewards.delete(key);recordTextReward(entry.r,now);}}
 }
 setInterval(()=>idleVisual('Rewards',scanActiveReward),450);
 try{scanActiveReward();}catch(_){}
 // Also catch brief notifications and text edits between polling intervals.
 let rewardScanQueued=false;
 const rewardObserver=new MutationObserver(records=>{
  if(rewardScanQueued||!active())return;
  if(records?.length&&!records.some(m=>{
   const el=m.target.nodeType===1?m.target:m.target.parentElement;
   return el&&!el.closest?.('#'+ID+'-panel,#'+ID+'-hints-panel,#'+ID+'-compass,#'+ID+'-joystick,#world,.items-layer,.ct-user');
  }))return;
  rewardScanQueued=true;
  setTimeout(()=>{rewardScanQueued=false;idleVisual('Rewards',scanActiveReward);},160);
 });
 rewardObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
 safeTask('Panel',mountPanel);if(active())safeTask('Colors',applyColors);safeTask('Compass',scan);
 // Poll only local, active-page DOM; no outside-range network queries, game requests, or off-tab alerts.
 // The native game determines how far away objects enter its loaded map DOM.
 const timer=setInterval(()=>{watchFastRingRoot();if(!onRoute())scan();else idleVisual('Compass',scan);},350);
 window.addEventListener('pagehide',()=>{compass.style.display='none';});
 // Town Tools: local map display and manual controls.
 // Active document only, no new fetch/XHR, no automatic game actions.
 runtime.phase='town tools';
 // Custom local artwork: independent saved appearance choices, no native map changes.
 const northstarLogos=[['original','Antique Gold',logoSrc],...[["aurora","Aurora","data:image/png;base64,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"],["royal","Royal Gold","data:image/png;base64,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"],["frost","Frost Crystal","data:image/png;base64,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"],["ember","Crimson Ember","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGYktHRAAAAAAAAPlDu38AAAAHdElNRQfqDBcDOjvl0ZlnAAB2OElEQVR42uz9Z7Rty3XXi/6qRh4zp5XTDmvneNI+UTrSUTiKlmVbDhgb4wT4cTFcDL6P+94lPnhA4xljwGCMLRuEbcmWg2QrnKCTc9o575XzmnmOOWLV/bAf98NrPHNkST4G+/9xtbla61X9P/7Vq3qvXvBn+DP8Gf4Mf4Y/w5/hz/D1w3inDfiTgH/xt/7yoUcffvDb1pfWzm92OuqdtuedhHynDXin8b5PfJfU4fBTw0H/r1bKpSPvtD3vNP7UE+LBCe9kHMffpdPogCnFD//9v/LnnHfapncSf6oJ8TN/+8fcLMl+yHad/fWiK3Smvu3qrfW732m73kn8qSaESrN7tRbfVizlZdmXwrGdsZ1m74d/5OOP5t5p294p/KklxD//yR/ysjT9oVwxP9EY8Rj0WqJc9EQQhh/bbrY/9E7b907hTy0hpORe07Y/MLNnlE5zRzzzzFlRLhhIdDmN4r/+1z/56Nw7beM7Mi/vtAHfanzgw4/yyU99J3N79/xff/u5/+0v+7bj/BBSjJZyUlx/44o4ODUuhq0dMV73dJaou6NY/cBv/JO/Kt5p+/+48T/1gP/BT/yAf/Dw4dNpHJ7c2thslXK5zLKscpSm86apfjBOo1pze0Pz6kWm5/bzlede1PlTU6xuW8K13YWZqdF/Vy4XFsM4aZVztlesVFjc7r/w73/u57c33unBfYvwPxUhfuRTjxpH5marnusecP3cPZ5r3zk2Nn7vxTfPjq1t7yiJEtcW1qypatm468xRMTU/xS//43/Lp4pjtKsTPPvFP0AfKGn38CEu3WgLyxQqSOLkwOx4dGBmRNRHJ7LFze6rQb//O9Wc82KSJlf+5s/8QvBOj/ubCfOdNuAbxf/xV77f2zs9OeM6zt3AmTCKTu02d/dKsspYY9aqFHN66dJFzq5siiCOGR0ZYXbPuChX8jz1xHO89/BRzjzyEV7+2pv42iHZCIWebmrXMXSWadHutOzrK9rebu5yZK6vZw4ced/Fnd13bUbRls6SV//pX/vhl1zPuzRM0qur6xvLP/uZ3x6+03PyjeB/SIX46b/wXdb83tm9+Zz77jSJH8mUPt3s9KeX17cdx3PYP1VRe/ft1WFm8MYzz7J14yo9hdiJNe964Azze0YRns2Tv/g5fvp//SnKp8/w5q/8Ll/5mV/AysFyI8XcO8NGS5HEIVEaM1ItatKUEwfncNyyuLG6I4bRUKTDbpbP+cNiqbRhOt5bWhhPasSz4TC49g9/4T/9D0eO/6EU4ud+6keKo5MTd7me/7HhIPhAc2d3brfbd7aaHXbaPUZqRXXHsb3kS2XCKBaf+8Vf5a1zV0ksi1A6PPzIQ4xPjOAXczz7lWd5d7mG6+cxqhUqUyOUCxWWe7tYSR9vOqJcLDIYGmyvdjn71gVRdgVXL13k2LHjnDp1Wm81u3plIxHnbiz55by/b7SY21csFD5iF0pr+Vz+hX/8k3/pc5GWT/3df/lv2u/03L1d/A9BiF/433+iUq3XPmpY1ncH/eE9a8s3qu1uV2xt7apcY0QL22Zuekwc2jvGreUNsoUl3nj+ZZZvLeGUirQjzcGjRzl6aB+mhGgYo84tcHDPXizbRBkmve0N8r6Dbiu6WwPii6vMPjzK9XXF/tlplje22Rz0SBjywkuvEvXa5Ipl4gRG6zVSlelWlGnTTa3mxsac0Owp+c7H8uXKy//of/mx/xLF6Rf+/s//x+13ei7/e/gTvWT87N/8kWqjUX/QMo2/0OoF77t5/Vauu7urhGVSrNUYm5rCNiXtZhPfd8TFS9eZnm1w/fxlNrZbJGmGdHPg5PjuT36IO0/uxxTwpV/8NY5vDZivVFH338W5xQ1ufvbzZJGkLyy6nV1KEyDvOYnK1UgNl6WFRc4vrmGTYdsOOhxwdKrCRqDxHBtte0yMj1Er5OhFqW51+1hpKHQcCdPzh4Vy7WXDND4dZ+qL/+SXfm3nnZ7b/3/4E0mIv/fD31WfmZ78rkql/B2bu83TN6/fKoZJhqkzJudm0Wh0GJLs7PL6hasY5RK5nC9mD8xxYNzlC7/9DCdPHeC3Hn+ZCIvv+MADzE3W0RL6vR4Lv/8s40HGTpRi9PsMWl1spckJSdM06SrNyUnonD6OmS+y1AzRQrK41eTi6g4ff/g+Ll66wkNzRdb7KevtAWEKzd0Wx2dHmZqZxC5W2O2Eers7YNBtYapU1iqVoDE6+poSxq8kcfzb/+RXPtt8p+f6/xd/ogjx4x+8zzhz5s7TlWrtb4RJ9vHrN255nX6gPNukXClTLuWJmk1uXL7BzcvXxM3Npm4KyQNnThFHkfjgwydZvnKVMDPZ2Gnz8vV1ipUiqtOm7EqEadCo5jng25ivXmenn1IF8lrQ0zDmwmom8NKM8nSR3TOHuHDuGi+vDSn5Ns1hSpgqTu2dIopj7p6to908i5u7GNLg7LVFol6PiYLH1GiVqakxnHJNR8Jmp91lZ2eHsUpRVsrFgevlnjAN8TO2Vs/+b7/8W+k7Pff/FX9iCmT+1d/6sZFDB/b9NTdf/Ec3F5buX1xYsMIw1rMz00yO1dBRyPkXXhFPfOVp8frVW2J5GKFNKcbKRSbG69RqFbG5tkEn1HR7Adcv3+Suu05wYv8k1zc7tFodLDRxpqhNjVC0JGY/oCFgnw1763BoDHbagoJtEN97lFvNNjfW+tiOSTOIqZYrTDSqqDTFtU1GinkiYbC5sUnFMSHN6EYZu7Fitdmhvb6BaO2Iqq0ZGR3DzFco+q7e3dowB8Nw3jLk+xSy+MDR+avPnr/ae6d9AH9CCPHzf/vHT06Ojf3zdi/44RdffqM26HUxLYO983uFm4bi9SeeFl/70hPi4q0VhkIwUimwZ3KMsVIe15CiWMoJoVLa7T6G7XBzcYWk3yPq99nZbSHRBHGKzjJsQ7LTHeJOjrKvMMTqhYzk4cT3OURLsLOVsT43KVbLRV65sIw2DAQZaQaT1Tye53J5dYeS71B1TczKCIOtdTa3tikLRaolE+UieccmMRy2djo01zeFbu6IsbwlbN9jqKToDGKau7vFNA7vsz3vznfdeXL5PXceW376jQv6Ty0h/s4PfDT3Qx97/6cq1co/u7aw/NBrr70pp6fGmJ6epFqts/rqq+Lx3/kKz11fZVsJ8o7NsZEK+ybHOTJZ4+E9BgwitrsBWTTQlmmSKCFW1nfQpqTd7bHeCfFdh25/SHMQUfUtVJZh2yZl30OstJhyNfmGJjirMPIOV/btE69fXxbNYSKkzsRGPxFF38GSBq1uwN7xKmNFh9ZQoaKQ3uY6W/2IsiOZqpR5ZKLAXKNKtVDEtx26ScZqq0NvYx1v2BO1Sk5o2xeu7wlXD43d3c5e0/XfZ5hW7j3H97c+8sCdg8dePZf8qSLEv/jrPzQ7Ozf7d8Iw/KkLl6/NDpJU1ysFRmoVMWzuile/8oR4+bWLXA5ThOtycGyUe/IWJ6eqlPfsZf9oRqVkcqtrYVomW5vbwlUhufqI2DszRV6kXNvu41gmM7UCM2M1eoMhsdKMFVySSKFyOUacjHljiOtptjcEj0/u49IwEStbLXwTmr2QumcSKUHZs+iHEXmRESvJoTtOs3HhHGrQJ1SghcndJw9QSRIOhm0aJZeyZeFlimacsZHCre028e6OqPhC1H1L+JYmjhPd7XaKmRb3Hzp6+EOObVWN5sarV7a70Z8KQvzsT/3ogUp95J83273vfuXl1/0jp07p08cOisHKsmitrfL6409xY7tN33WZrtV44MBeDs+McPeMRc2PqNZN5uYKPH8z48bGgN4wZGWnTS3pi5oIMPNFrq1s01KSQTCk2QsYhiFJkpF3THxTYhgGvQSsRo1C0GFsJOWqbPBmbpSL1xdQphB5FbE9vB0vtKKMrXaPzd4Q6eUpVis0TMXGjVvYQmBYJtv9mOmxGtOH91AsaEr1InsmBM3FLVy/SNX36WYZG8NEDJttGsMuD836nJofE0aq9PJORw4HvXKr0z3eCYaDD5+ae+WFa2t/rEW/f+yE+Kf/yw/M50vVn1nfaX7wtZdeMe594EGOHtgrvvLpz4iXv/Yc6wuLLA0SzGKFO48d4d4T+zg42+DIdJGjh+oc/YFHmDnU4Ku/9RaPvbKChaLZ7hAGIYudBDcesrO6ges43HnqMBkmkzMz1BqjjNcrKGGw0+xRybukmSK1XCozBaojAWfNg1y5tc4gUxgiY7UTCmV7OKUKc9MTeK7H9Mwss/USdZGwc+Eiq0HMamxQyXsEYcyg3SNfzHHyg/djj48xWx2wN9uhVmlQHpsk7+WQBmwOQlSaEG93GDNCTs46ZKkjXru2rDOE4xWKB4dRcvWNf/cT1/7ef3rifz5C/OxPfn/l3sP7HjFM9+9JQz5y/qWX5JGjR8SJo4fli7/zefHKcy/hCM3VEGq1EpPjYzREyLTRY6TssvTGZa4+ewUvXMB44lXStzYZEynK9pk5fIi00yHUcCPzsS2TZrtPNBhwZG6aj370A0yPVrANyfhYDdez6HX7FF2HOE6pjo2S5Ma5uhTQ3NilnjNptfv4hbw4PL+PiWpJVwoepw7vI+/YbC8tcOXmChuxpmc4mFJQKVeoujZ3yQGyvcvVVy/z8gvnSFZ30dtDzl/cZHeng7ZszHyBQZaxFmYYQmO1ezx4KBR24otkZEa0g4goyyqW49311q3ewn3Hjt149tzFP5Zg84/l6Prv/OC3FydGK/97r9v/PqV1lSQQZVvi5Qpi9fIFLr5+lkN1g4mai+rlGas1mC9CaXeRRtfg5qstVjf65GVKIQkwB5qTex0GN2LOLa9janjg3ju4v1ikn6+jVUzc3qG7tsSgvcPXvvC7tJpt0m6XIIoZRimdKMWdqoOXZ3uzyfGRcZaunUMYJla/Sy6IIUzpRFcZ2KaYKzs6GTYp5AqcOL6fE/feQScEqRRREJA2W4zrkPHdDt/+kM/Fm0O+dD7mpabJkYNjjBzPsX1uke31dQaOzd5KQd85N8JwbUMMVYBraZFvLXPXxARqZkY8+8ZZTNs5MFYp/6w07Z8Efu+Pw1ffcoX4h588IWRp8oevXr3+N3SqKsePHeC1Z18UKsvE6Gid1XPnCNpN+sJmMTAZK5cYNRQMelhxn0rBpRVKxu2Ujz/isec+CysYsrqKeKXriblTB9nz4IOUjhxken4OvbvG7sWLNC9dZPHGEoPNbbzVDXS7g0xDOnFK3cpoRopOoigXfAqOwaGqyRuXVomEYKUdMCo0Q4HI4pi6jqiGA7G1uouxu8n6yha5MKDmu0yMjTA9M8G+PWOYWcJqH3wZ8eADkiqatWbKrVbI3oOzzI7mmSp73HVoCtuyxcr1RZFTmbj3iCMOfmCKeNfQgzTHV968QTeOQCl63V7Fcr07js9NXnrj+uKtb7W/vuUKMSzuP+m73v8tUG5xbGSCN14/K64trjGz/yC5XJHRY/vYN+nhqAhlmXjFHO4wxmutUzcaZMJmZkoxPq6pf3SS9OUFot0izv59fPKDB+iU9rAwiDn73DOsXL5Kc2UDO04wgVAL+lqwmAj6QGsInUxTsQXDVGBmMZNxSKOQJ+c7+CJjNQi4ONRsCtjKNBawGEPRgLIpGA0yysaA3rWbrFy+ya7lMT83yuETB1C1Gr5f4o1ek9LWBice7ok9p1OavaE2nTcYnzmMjOsMNjfwM5g6VODIeMrce/dgHpzUxWsXWPvaGoNOj60o4o7jhyGJdZylBwcJ//Ivf/x9P/Zvf/exF/6HJcS//Ft/ab7Vbv+/Nraa87WxCepj47z+8ssow6I+0tANKxVzhyvk6jM40S3MrM/W+YBiwSF/aA+uXsNINxAnRpCjPtn1qyStPPEdD6Jrx7m4NeDLv/MYN998C6vfY6JgYSYZN0JYSiHgdtGoFKCFQApwpKATa21LRJIo1ps9Rr06ibIYtTUvdDMipdkEbCF1WcKI0DRTWEoF2xKk0EgBNQPy2RB7ZZHnV5fZ8ascPHqY2UZBvNydpn1thyMzPWb3GcKuG1oX90KUp3Ii5F22QmU2tEMdbiox+M9f45Unmry5kyNJNSeqHqdmq+x0hixuNNV2JzriW42f+YmPvfdH//XvPXH2W+Wzb1ku4+/+2PftKZdLP9dpNd/fHwxErlQXHhmLl85SNlI9Vspx/wOjIm4vc/OxZZwkYDsEMxCUtWKyZoqDM0qXzgj0bA21sEvSyzPY/z1c3JV8+ak3xOJrr2EHPa1S6GhYTaGVCnaUJhGCgilxpMQTIAyBBmJhoJXWUZaJQZxS9kz+8UcOUh3fw/O/92V+cTWlFyscQ5KzTMqWyRyKTSVoZlrbWhGkKZ1MCykFJpopQ3PYF9RdwUIApXpJjB+aZ2RuL4XdZeaaCxy0m1QdieokOq1aGO+u4p02Ea+t03s84tIFzZeaFhuWxVuDBN8UFB1JrlFHFSpsdEJ8xxbT4yNfldL40Z//wmPL3wq/fUtiiJ/+gU/WRhq1f7KxufVt25tbYqJRo7m9LfaVEw6UNW9eWBBvXloVwdY2g2tbREttVjqaV9cynEhxrAZHziiRWJJYaNJnhigxy4bYy5deWebLn/8S25eviGKWsBkL8XoIF2IIMNCGQJgWrmNjex62n8PLeVR8h8wwcbwcdd8U446gF6eMVjw+cHSSxKnRunGNxViTJJo9lkndc0g8j7ZhEtouseUJ6eeEZdtYxu2PKRaCZgbrKayGgoYl2EPI9uqG2NzeISvWiEdm2OmlBL0BuyDWVlORvNkTdnOIuz+Pd9DBKWtu3tIkmWA3ViwEGYNEkXMsikWfMNHESaJtQ85ZlmXfc3j/069evflNP838phPi+x+539w7N/PXNze3fvy1c5fNsdEGtiHw45Z4X6PDf/ncWzy5NmRutITZDigHA1pS8nJbcqIk+cQdNofOSMIYrl90wK6wPnKCN919/OpXznHlzQtMy4huKnlzgLgRaTIQhmngui6251MulfFMAz9folpvUKlVGcQJwrTJF/IYWmEmCUJpju+v8cC+EfpGmcGNK2QmRKFg0rcZ5ItY+TxV18SzLYo5D8e2MARCGCaGZeE6DkXHwlQpm6nmVqjZTGDSh1rWF5eXdthOJXJkkk08XlmNeXopYDeFSbQoaAv7oUMil0vEiFEQEwjusBNaQ8ENZTA/XqPV62NZti7VaqhkKLQWh5Q0dkr1ymuLK9/c+u9vOiG+830PfZQs/Qftdqsw1GhLaBH3OuKRd52gsLbM06+vkfk+joal5pDU0GTS4XDe5aN7DQ7+aAHvSIoZujQOTLM69i6eXgh54ve+Sry7ja3hQh8uBpBlmilLirG8C/kC9WqN6UqBSUdSMQyqjsXY9Di+Z7Pb7JBzPSwy4jRDOi6kCfedmuRopUQ7delfuUyhILjagYHjMjAdEmmiTRvX9RgzU/aoAbvaxs4VsG0b23ap1+qU8jlsyyUMQ5qJ4noA/UQwJjKxsb3NRrvP9MwklckRSDN67VDvNjNRSDLRmFPIsof7RJvKnmn2HyhTkzlkbYw9Uw0urW7p3UFEqeATpxmZylxQxyrF0oWz127d/BNLiJ/63o8dyLnuz6wsrey3CwUtDENEnSaVYp57P/IJPdO9JnYXlmjZFYqOQ7s35ECpyN25AmcmDfbeZ+A8bJNu2QzfcLjU28evv7LEzeefp5KGBAmcDTRXYqhLmDQE0raErNUoN8bYV89zgjaemyMsjlIwDUr9JludHlEGps5I4xhhmJTzBQyR8eAdk6I+gJ0sR+fSFUp5eKErUH4Rz89jmwaO4zHq25zRLQxTsOSNMjk6guvaxJkmVyhRK1eIMkGWJZhCE2cZG7Gik8ARE1GOB1xd2mK07DM5WtI+MWE/EhsbCbMHXDwXOl9uc+V8hyupy+SRQxx3FY3NRfa4Kcp1xa1uLBpTs8L387S31yt5399355EDj79x9WbnTxwh/sIH73cbtfr/o9vqfGR9Z5eRRk24JvR2mszv20Nzu8uMvS6qQYutoYXG5VTF4dFDI+x1E2bfHeF9tw3XEtK3ylxrz/PLr99i88YVpk3FtZ7m1UATCcEBU3AmLzFsk207L/zaCLPTE0zUCzQNn055Dr9QpppzOSA6YnuYCd92mM05uFmI4foUHYucb/HuE5PC24pFyyjSvXqJRllyIXXI1xr4fo5K3uVOP2GvDDnbUuzm69iejwbCJKU7GDAY9BmxNM1OByMOyBsCL+eRkxCkip0EJgwhaq5ipdXWWmWURuvgO7SagajJmFwz4tIFxVPK5svrIVc32vQWlllY7TIz54v33emQFmaxig2auy02N9a1axkTOc8fnjxx5Kk3Ll37ppxkftMI8eiDd388HoY/vbm57d91x1ExbG3xO197jSxNKXkOQbMrxne2mDxeYzIX0KDL6WMwNy6obG/jnrFh1CN5s8Da7hi/8PwCF24tMeFKXmulXI5Bmwae71LKeTzUMPnEAZfEnyQsNkSUadrDITHgl0cZrZY4kq7Tj1KxW5+lXi1RUANG6bETKRa3t7EqDh85OkG+p+kWyyTXLzBbN3ktSFne7GJEATUdcrcf0FGa68UpSuU882bKaDqkJWyGSYKKYx7JtSgOOhR1hpErQL5ETmTYStHKNAsJlKRgpgDnmgGx6eDWR4k1jGSBmM5brG9KvtpTtD2fDW1yPpG0p/fgz+0lnzPQpsuLb90iSVMMCfVyTkotpqU0nn3tyo31PzGE+InvfHSi6Lv/rN/tHMSyta0S8eK5a1zeaDFRKZINA1orq3jLW4zsthgppxy612PklEBeXcKeV8gPzxA/F9D8gzaffXOXK5tNRkzNxXbCdqIZtw3sYoFKpUKpUsZxc5yuRtwKcmzbedx8jmLRRpgGWqeUki2m1TY3hxlbrRYrC7fYWF5leavDi+stlrpDTp+o8kjZJR9bbJcbXH/5LQ7VBVeyjCduDtjuDlja6dBsBsSDhFRrRl3BcTthxJLcUjZhEFLRKa6K6eYq7OQbUB1hmEGoNTECnWWgNTdCzfZAM2sotnsDHNvGrtTYWhuIMcOgPlvlKws9uqliT8nGz1mgQlbXN3jmSpsn3lqiPxggtUIjSIdD0jAsIqV/+PDBJ89fv/UNp8u/KYR48MSRH9XR8AdWNrfFzOSoQGXs9CMevOMoVdemtbmBpTNqnkTuDpALAeWHXKKFgN2vxOTuyUO+TvzLtzi3FPOljZCKqVnopTpIFEpIxgue8F2Hmmtzouhw76hkdiJBLXfwVMCc7DNTSji83yPpNNlZWeHL59Z47NIKN1a32ewFBAhSYVLLexhS8u47q9zr+BhDwZpb4PprZzlQy9g1DV5YTSk4NoZhspvBapDQbHbobu6gul0KaUzVVozR4n3jPeH6Ra4502i/SJBoWp0OhXKVREE+iznmSHoaWhnIRHDQVGz3+oxOT0G+wI3FbfbsG+GFtZAr212SYMikirDDPtuDEKtQZO7APNP1IlMO+Pk8W/2QdjBEw7ztOO1Dd5956eKFi9+QL7/hk8q/+j3fNoVKv6fbbDqNvK96vT5l3+E999+FJGNlSfNya4CnMjIJO4bmB+fAWOnQfVkROybyzgOY2z22teKttqYu4Y221p1EM2oJAsdns1DDdBw6WYYdS04oSW1/nfdNadG52MPUIbu5VL90dpXLZ1v04oy1oaaFRTln41o2rmtDEmEZJnPFHIfH88jMZtAfoIoRsYKtgWZqzGDUN/HcHEIYIDRlQxAMAhbCmJX1PhtbfT5W3eBj93nC9QW/f6nHrggIkoxOr4dn2xgaSFNiwyJVKXscg11TsJJANc6YkBGvv3GW6VN3EJgFnr3RZmqqwWov4kAWYvZjRm1NmEHQbJK4DrZtYQ7ajPsOW/kchVqdYHvL9fPhX7D6vS8Bl99RhXjo1PHvU3H451d3WyI1TFGtlpibGmFhaYWrl67gm4pq3iXuR4yphKlUc+8xCNqKN246zBypUnpoH/rCLV56JWKpC+cHmX49hIOOQLg2VOtUqlVhWDYF38Xy8wTKYN7Ypjv0xIsc4HJq8evP3BRfON/hWgip5VJ2HWSuiGWaWLYtbKGFg8Z3bMZHHN57apRKYJH0huzkK6y8eQWRQn7E59YAohhMy8S0HRzLJso00sthCSgYmvtmNG9cSMTKrZSGKwiSmGanR11nzLomveEQoRU+GR8uampJSheDHctmNVbkhWLEzljuh1T37mNzY5c0yZC5HHc1cjxgRYzlU7qZ5log8JOQXqfN5VbIVj/CskyUhk4v0LYpKoZpDc6cPvnMG5eu/pGLar4hhfjx7/zYWJYm3xtnmVNp1NXe2QlGamVu3VhkfXWNre1tkk6bWc/g3nnB6brLeEUj0iEvfVVxDoeTc2PQDAjO9/XGTsb5QImXA/AMyXzRwvck50TK3EiRVAjMbpOKL8kPOsg45vkFzdMbl7myuMRmpMB2yefz2K5L1VIiDVN6CbgGFLMEI4tRMYzXPXJZii1s/LrEshQlYVLKNNVhRM3NWNpOaLg2mdAEQiD8HL5p42Qx904q+gXJZwZaD5KMh4ZD7hgz+PDeHImd45WlgMmSRRwnnKga5NrwZtcmdiW+dNjOMl4KUh40oSGa9NZWGZ+eYPnqAkGQoEdc7j4msE94XPyVIZ2dlMM1j81hSlFqcq5EqxjHq2DMzBH2OpYfB5+KBsZvAm++I4QwBR8bdlt3NPuBqjdqRN02v/X0K/SHAdtbO2RJwq4lsPIOD87b9GPB+mLE5SXFy4FBcbSAzlk0P3+DwYWhiFPN+b6mbEpRL+dJSzneO5Yw3BIEu00SMspJlzsbFepjRbEUZPzBhSVe3ewzEIKRSoVCLie0kOQcG5WF3GnGbCLopwpHZzrWsB2ElPICa7dHlsaiekRoZ0cSK82cBfVBRENoIgVxkuJagvGCT38QQjrEMCSDCJ5fsdCuwPYlbyWRXl0diHenKdMHHMaPVBCtLmE70500J35z4LBixZgqwZSCsmXSDCXneopHbYXorGEUPeb2T3Pr3E3Y2ib3/lGs+/Yx/8VXmNvIiA2PS92AKIyoDWImSimlfA4z74j1Vgtb5fYVbOcHfvAj7z776S8+9UdSiT/ykvHD3/WxESuN/1671d43CCNt6kysrO+IW2tb1Es+81M1HJ3RDmJ2Y831lZjL14Zk2mRd2KzbZfbvrXOk2CJ7ao0EODfQvNmHSimHVyygcyVGPZOuXaaTG9WG5Yvxag5HtUXPz7FWGOUP3lpmN5WUCnlyjodtSEgTDJUihWbCyDCkJBCGNkyDgYZYah44UeaYJ4RhmuSmE5ajSS6+dI19XoY1TFn1NdfagrJp4mlN0OswblmcyLk0jCHz5YTlnkkLU7ueiy2hrbTYsh0OPHgU2Wlx6+Iqz2clbloNMbByZEhsnTCqEw6SUQX6WtCNFft82G4NKI2OoA0buz/gdFXgHZik5qesXAuIcw1G8i6FLEYpze4whTQVnufQjZXo9/pGzvdKwrS/eO7GYvuPlRB3Htr/8XQY/Gg/jCwpBXEcizeurXDs4H7xkUfuIVGamwvrTJZzjJZLZFHK/obJfUfzXO1JhFvmw3fA2PoOYmeIHLf4wrLiZiYxPY9SrU6+UKCRl9yMXG0Xing6FvmcxWK7Ix5/5RoP3DHLg++5k35nQJJamFph6pSCY1J2TGIk2nUQhqCbZAxVhjAFubzB+09U2WN4OImBdSjPWrSXy8+cJZ/F1C1BNiZ4fT3DSRWuIRhogZIm067FR6dC7tmvKCiNGWWiLhIxVIY4eGSSb/++97B9c50vfeUcDUtzU7oisVwM08TRCe+zYrG35IkbnZCNWKNMyVqssAR4riTQAr9YJEhTMZpEQl5fo37nPg5M5bF329TDhGMzY+QMCJEsDSJcyxC27wtpSO1asmDZ9pvnbi6f+2MjxPd+7P15X+ifbu+2TmjTwDMFV1a3xZ7pGfHe43t49stP8LVXLyCE5OF9U0x7OUbSHt/3kEWaChbO97lvVnHfd5QxjD47CzELA8Wvrip6hkQ6DqWcT9EyOO20dDlTeO1tccTsstts8tzlNfFmK6W/vMq981N8+OP3Y6uA1fU2dpbgS41KUizbhjRGhiFhGOEZoIYhE+Me799foLKrMUsu1tESG91J3nzsVfI2HHA01TmDs7sgQ4XjWaSmQ6w0SdAnH4e8dFMwm9NYcUbi5zn9yJ189Hs+xI3n3uI3v/Air/UUQQLzVQ9dqhFnGadVn5MqFL/TN1g3XWSxSDdT9NKE7WHG/rJFK0golSsi0ZKgOYTNBHlli5Fxi6PfZnPk/RaH7/HYawjEtmAlg/VBxGithCkMVKYs2zDig/v3/cHFW0tf9xXBP1IMYcBxnST3C4F2HYtwMBD79u3nXcf288bTL9BuBXzyrtPcN1JgOtlGmy0m3pvHuLnLStviO79/jPkzVdRKB2FGxB78wQVFMdH0fUHRsYSMhlQHbX3qzlhUjYDWjYyrQ4cXbnS40c903nE521Y89TtP8n7TFT/wfY9yYt9r/OaXzrFyYx1TgKMztgZDarbQe2yBIxJW4oS5qktBxjgTLsZcDFaHoogo2DZbSpGbypg6ZXJ8TbPcTHGTECkSghTu8jMW24qroWKYmYwenOORR+9m+o67efI3HuPs48+zE2RorXkrVNS3O5zw1hgTmTjd6dKO0FG5yv698wz6PTY655GWQyvVXNoacnzcFJ1mm5FqgcstS8fdITdbKYf66/qElEKPOjj9NUbzcEQaMFLnuUSQqowsU/SCQJvSeNgu2meAr33LFeKnfvT7RBwMf1TGw0cHSYZECdwC73vkYbF17Ra9Tof3z41wn5cymW5y8J42Mx+vkqsL4oU+I55guqHZeGqdld/ZZmst5ReuKJ7a1dxpgGNLSr4tTjop370vFHNn4PwFxUsLks/f6vNSO8bL5agWCmRK0YlTxjZvkTp1ce8jd3JwQtOMMzY3OhjhUE/7JmMWzDngpzFaSg4cG2Ny2COfSzFyfcShSaLdCS599TW6ScLJiRTdStg0JDdupeyxFG6mOOEoDnqC64EmLJc48d6T4tFvPykmT93FV/7Lk6x8+fd5qZ1hJpqyYyAcB5KM76tGPJiPxPUefFm5LBarCJWxvLRAMAyxLBtTCLI4Yd7Vws5SjkzkWUsET2906SZKL7cSxOWY7edCsXU2o1ix2P+hUUYTjZGvsRxogkyz0+3rSs7LSdvuvP9dJ7/64tmvL8fxdStEt9UZ02nygVazLZRp615/SH2yLrZX1rh++Sof3KvYF+xw4r4xnOk64dCg8+UVgishm2/GVGcdOjspL70RshRpntnKuBxCVUA1J3hXSRG7PT1ekozM2PR3FNevC65Fkku95HbCqVjGswy0SlnqRJwbaKLf/S2UTrn/gwf4S7keL+xzeeqpFZHf3NbFKMMVAs/QdPJ5alUfb3MH1TdQ2kXmpvHdEvutmKapGDYh7CkKY9A0BRGwxwYvyrgVCUoH5nj42+7i/lM5RHmP/uyvPsHW73+B66HiykAz7hjguBRyJXrDgGc3B5QrRf0bXk5ctx3GqhV6O9sUSUDF2L5PB0UUG2z1E32ipqHbxs4XIe+z0u2xjWS3B3eXBAXP4PoL8LE9JnPvznPtyQhLQj+KSZRgEISi4Lrv3dnuTwOL31KFOHVg30PRMPjxXqLtmZlJ0e71cbycGAwC7M2r/MgHFTMfPIJOLS7/7k2e/I0NrrwwZLiZkZuUvNgRfPZSysuJ4EYGN0IoCdhjQmBJzhoFtvwGz/dy6N2UA3ebhJHFkxf7bGWSaq2BY5moNCZJM5RSLPUTZotCNC9cIZBjHL3/JAdGTfbsadBLIdnqYAQJw4Fi1fc4fdRhtpRh2iZMuMi9xxCdKs7zT1CvS6xAEfVTVB6eWdc4ye3T06BUof6Be8R7//xd4vTpccyRQ/yn//AUz3z2SxSsjOe3NQKBtE2GpovleCjgcj9hSsCdsw5uZonMsomimCSOMQAv7xNrQZalxHHKfFGw0Ncox6IbKxppwpGCRZhkSEOI1xOTbctlZBgz82CFW2cjWmaey2tNJkdruLalM60KmZSvXFpYvfQtI8Qn7jsjpOQHCsXSe06cOCRWl5a4trAqypUKRjDgExO7nPpzk7RuOjz+/3mRL98MWBoqBkLztVjz5V3Bulth1zSoOZLuIKGbaQpSEJgG1wyPQa7CwCuwK0wsITiYH7C7EvGVGzGqWCaXK2IYAt+QuCphmGY0hwmxQByrwsa5q0TuHHMnTzHipXrPrCOsRoGFjZidrSGNaZfTRzRjB4oIXyEOVpCTR8k2gcXn8RsStRqRTxXS01wewGpgMnViH2c+eZL7PjTDzL4xMv8Qv/tLz/Lyb32Bo6WEF1qatYGmaAgyUxILgwRAGvSVZqMf8h1zgj1eKhabSvQySTfJSB2PWNp0egOiJKUbpxQsScGAhm/QwWBrZygOeYi9BS1ebCtuxYLM9ZlxBSePQWoUeGsx4uZOX3uWyfTUGMJ2rEyxcWbcfuzNldbbXja+riXj5KnDR9ZX1z5iSyVMHXJrYRHHNPBch5LnMzqdJ2sLrnz2nP5iU6BMQYDg8QGipwWHxkvM7h9j4doyZqzZSqBkCLAshq6L7+Wp5HNYlollu4hynueuZ+ilDY4UBBdyOQzLwkyHaJ3iGlCxTVAWi62IzTGH/SXFi5/5DA6f0ve/Z466t6PvOmQxWdvPW69PY3aWyesUXR1B7NPoogbTQemM1iDFTFMqkwl+D+wynJrM4b/rMB9+eISRqQyrEhLoEl/59DO8/JnPMZFLGaC50dYEQN02OOAZnI8VoRCkQMGxmS8l7G4NOHnY5t2tPumGTWz5DAyH7V4HoRRFQ1LyLK71Mip5mzjS1DyTLdcmEQmGb9IYybHRjukr6EsXvVNgYFdotm/p8WqetVaX0rZDvtrQ0vTei2sfhZtvu0r7bSvE93/goUoYDP+RZciHr928IZ5/+S3RDBJ82xYqiSlWGpyuKEauLPLsGwkvZIKBKdmJNQ20sG2Lg/PTGEJRDNss9lIuBRk5y8DM+zj5Arbj4psGcyWXFCjmHC4s7fBfboXsCpNy3mM6Z9HttBBCUzEFhlKYKhO2VmwMFHdNezqNYq6/eQ23Ms3E4T2YuknF2mWyKohbEaMHfLx+G8Zr6FoFmT+Nbit2nn2MpJ9S9MAKNaEnkIbDA/cVGLv3FOb4XiJzlsc/c5anP/1ZRryYSkHz5RVFLwTbFBiOxaRv8rCfkmlJzrMJhhHhIOLaZsq0rcSReRO7E4m4HWOqjEEcQ5ZyxlE0DFgINXvqBQqFPNVyjp1hyqFsSBPJtaEgn/ep1GscmSgyaXm8cLHL+e2BWOsG4sZWG4cUEXT00mazYkhRe9fpw0+8fnUh/KYS4sRU495Bt/9/H61XvFa7LXZ6A5QwRRQlxGHMsN+hkPc5lO/y6obkYioYGS2g+wlFiQjyOeaP7mVrs4UVBbzZitmOFYZt4nkujaJLpCWgqdiSSTvB1AmXbq6xi43Ml7BMg4JOmLNSDjspOSkZCgsXcEjp9hIy0+TkuEVnGLJ+4Rr+1DwTZw5j5gMc2acw3cAvpkhriBjPIafuRXp3I8MYce1x7N0QJwCRBzni0NjvUT0+h7HnHtLCcZ75tZd55Rd/nSyNOT2mONfWXNqCnCWQlkSYJqnlsq/sQAotYbKbCjpYrKeKYV9xcxc6CvFwPcaJYuJ+wlFHcW8+4/JQsxZljBZc8nmfuZEcZ9sJVzYHaCUINFTrJZycx4QHhpfna5e3uNkJWG4PMKVECMlYJU+mEZbrjoUpT19eXF36phJifnLMSaPw21SW1kYqORzTEnnPw0gSMimp1QqsbvaYKnuoLBVvdQVaC5qDTDS1RBULTE80WL6xQi4LudjJEAgcx8ZybMZ9g1jfHkzONNhnDem3mry41ke4OarlElmWsRtrAmFipjEkEYYhiTNFgYwCGcvtlCNTJmNuRhgHtFevUtxzkvLhk8jCANMYIEerUOojp8YRuXsQ1p3QaaNe+yJeEuLZimxOYEwX8U/MYJ36CFnlIV777GO89u//A0SROFLVQrmaL93QmBn4lsSyTGF6vsjlclzoJiwlgq42sRwbQ94+OV2LUpJCkfNNxYkxxcc+4jA/yCA12B4o3YuVGCqNEppS2cM0BVuZwZXdPomQuJ6LVcjjWCYnxjzOLuxyNdDsxCmYBif3TYm6Izm8dxzbccQgSpv9WP3qrbWNt1We/bZjCLdc2dlcj7a2FtcONEqe6g1TNjsBlbzPo/cd5uiBafG1r77Mk2uJfqBRZG53IJYjrSPToq9gopiHTFEgIUszlNLkbAvD8cHxMdGMGRlNYZJhoCyDVquPLSXClDg6BRSWY+FYButhxDBIqZohs45m0tNoT/L6VspbSxEf2W/i6oRO1ubNz/xb0vgvsv/eSczhEplTQxgVtJkDYw+CAhgOZrmEkQO520H2FWKuhrVnFOVNcPY3v8DVT/9rMWGHuFWoj8BnriNyMRx2IZXobSnYVSlRv0sYJ2gERpai8PAsG51JhqmNMkyKdZ8ruwkPaZ/Xmwa/NXB0U6dAQNFK6IcJnTBGRB6NnImyDJpoDMtmLm9xdMJjGIbcHEo++Oh9XLm2yLWlba4tbxINQ+HaFlu9UMamuzU61lh5u35+2wpxaGZyr6nVX2q1u6WtzoAwUeybm+YDD57gzP2nxUhjlHhtiU6kkAgOVwQL/UxkwqBS8MkVc5RNMFub9IcxN0OB6zoYuSKYFlpKCiplJ4XMdAi1xYWlHRzbYqqcZ8pSZElEmiS4KkGlKZbQ6CShrFP2O3B8zGZCaq5tZZijPidzCj8GI4vQ1y9glPaQPzqPtH2o3QvmGNKYQIgcxF3U0rOgQww7w5ysYtz3IMbIPWw8cYW1//gLFIKBaHiaelXwQiz52mXFCUNzwBMgpTCExtIZVUtjSEFeCCyUiLTGtkxMw0BLEysKmcsJDuRTdtsmv7vqcF1rAgRNjWghEWhmyg7lUo5GweHsep/J8ToT5RynR0wOThZYSPIcPH2U46cO095t0esNMWyTQZgwCBNxa6stPM+PRiulz529udT6piqE1mJeQl0g9ORYg+mZSWZnprjj/pPkijmWr9xgcrLGdphyvqeZz+fYX85Y7QUs7wYcKjgYnR4yTuinmgSBsmxcU2JL6GWCQBqM64jIlKjhgEQaOJ5PhsARGl9AlqWil2hdtyEnUqpGSlFphqlJU+WYPTLKfYfzyFGb3vYik2bCUGSUSxnhVz9PVP2LuGfuRTh7Qe0ghEYhAAOj7JFtR+iqLcTeE1pOfIroxWdwvvhpZt0I5dhgKt7IcoTlGmfuCinv9mgOUrw0YyxJtSWgrTU5CbupJtVQNVJUPKCXQQ6BThOmlWb/iMHjV+FWpkjRItOZLnkuSRTSSxQGGXt82ApDwiSj6JpMezA9UhZbusbE4Vl94NgcGk2xVmPvfomztolnmux0h4j2QHumUQvCdAq48U0lRJYl+zKVunedPsTBY/PMHdhPwTXY2VznN/7zS3p3ZUvsmSwzM1HDrdVZ7g+pNFxO6za/39vAiCNKIkCh2Y3BNgwc00RmMXnHZ6gETcPllIyZYYvtYcQLmcYUgjDLWAgUZIo4SYkUdKTELXkUR0eYmagxPdGgWPRxVMZ9BPh1jVmexBq08Hc2MN0MRymMW4+j62OII+9GmHVIzyOQaCnRtiD1Euzjo1pMfwh17SrGG7+GO+fCZA4R2Zgiz11BymlDMJgu0PIrDLVB0A70oDmksxHR3A5ZacWoVONJoS00psooKk0r0UzKhPfMGow6mlKaIE2TnJA4whAkCc0kxdGautQ4rsP2doeCoYm22zTuOSCKh44yf/AwCLh5a4XHfu8Ztjd2KU028HyXaq2M67oUPZswE7kkUweAp74phHjPez4q3nWwdiSL+x8EZeTyvp6ZbmBnPZ784iu0r67ysZN30th7hKeefkYvbHeZODRFeaTIxYWASqPGRwxLtNtdOv1YtyNNmCFypomrMx0OEwKtwTAZJprXENTcmFanwzCV+EmMY1r4BZtS3hVe3mFitMDMeJGxgkel4DNSzOEpC6tSwu4FGL0uarwA+/Zj7C6QTdbR9ibKMtCFfUIHNzWrryCm3wPmURBFhOtBpYR1uITY9ylUT6JXP0tyoIDyxnC7UohLAXZ9knypiBqE6M0mKpeQGonuCIu+bXDHTI2dSHF1J2Spl7ATZKy3IlqtECtOsLOU7ThjcWvIlV3N2b5FwQTLkPQiRW8YkZeCfqK4vt5nIVzBzPm8//ge7jg5T2l8nNK4Tzxs8rUvvCDCWzv6EzMzbATw1deu0BktUZudwKkUQEjsVJuOV/jIT3zyo4//3P9euinu+M9/qL//0Nvf/8ePf2/BUsm3xUny10zPO3Hg6GGZ801x8+pFzr96hROlGR6Y2sfk8aPC0ZukrzzLumXqZy7fEuuGiTszDbZN2TZIe22WbyyytripX13viAGCUs7TAkHesjANGGYa17G5Y8QkGQSsuUWmx8vMjuYZL1pMF4SYKPj4poNte9pSBm7dwylJ0k5GHIPwC4hcASOLkI6ByGWoMYnwA2S6g1ImwjsNiYP0DyOKxxDSR8e3SK/8Q0RuBFF8N2rjcbCGaGOIEE0hOj0YmghhQ9MiWzDJtoYIU+ksCmjvRiSJxhEZqdQMkIRIRNFjJdKshAmbzY7YbAbc3Oxzlz3UMtZ8pWMzIjVGlrI41Bhao7RmM8q4b6rAyL4ZTp3Yy8FjR7HyJZSA66++KJbPrnPHw49w/7F9GIM+G7/2m/raxTXOJzGXowHOZBVrfJzeMNOZNtIsU2/mPPtna+XcF/7xr/527+sixF/7we91ZBLeX8g5P5zznEfdQqFcrJX1sN/hxutvilwSckCUue/BD9KYnsS7Z1YYo3309YsMXjzP6lNXWW23eHFrQDAzy9Ezp7Bdh5WrV0gHfa6u7HB5ZYu17Y5WSjNaKTBSK9KoFxmveBycrFLPueSUpiI0pjTpxZqcZ4pK0cVzbUzbQsQZaLQSGWYpxSJAj1Vg7wFEpMB0Ea5C512EmQNZAlyQ/u3BZwphjIM1BtkOqvlFhH8UnTbRKIQpQC+DigSAEG10/xa02xDmyZqZztbaqN0AbeXJVlN6rZC1zMSpFSkZGl8o1pa6RGkqEkuQkTIQGYGQbPUzlgPFYBjrrdaA5a0erX6IW8xxdH5GvOv0HuYPzujxiTG8kWleffF1Ljz+HFODobjj2AmO/I2fxCz5KMci/MzfZ/s3vqpf3yhwZahIRcw2Cdb0qDYbY2y2QtkfRB3P87/i2ta/Gm94L/2DX/rN9A8lxL/5B3/bFkl8vL+7+z394fATdi4/NTI5aRR8Q7z54stku1scbTREzali9yXV+Sn8A1PCrqaYdg+z4MEr55Cv3UKM1BksL/HG6rp+KfVFff4AM0cPY5oGhhSkw0Bvry4yaLfYv2+MqdkxXKkw0xjf8/C0QdaJMIQmUILMNHFsA1NKIaWgPGZjGgJtoLNBAiUTa9pGlB1wJkBMoTFA+GhhI0QJQQ6ECwi0VghhIBAgJJBCFoB00VoCCkQCRKAVOt2CbEugOgjDgqSn6S+ge4voQYS6mZKtpaSRoidc3HKRtDegv9kiTlJhSE2SKOJQ4Y8WSAzBEIk0bm+re0GkV/uawC4yPT0hpvbspTbSwC1X9eKF8zzxud/DjhUPzc8xUasKUSiRHDlCWiiTBZskVz9D8NWnaV712QgKhE5e94cdNlXIpiO1HK0SCZ8ks0CL1WrJ//WRkcqvmqa48tP/6j8l/01C/JXv+PD3FYuFv4nO9luGMA0pZSHvyOtXroilc7fE8ZkJtLLIglgUtdbR5jpBGImaTKlJTd8yyRuCk46i6PvcStFeGRZtm1fTHPv27aXouaJnuRohyKmYikxZ2m5i5V0MNFmmSTHJtCZVglQptAaJwjQNYUqNbwgcS5JpoclSfK0ouDaWZ5P3TBzXx/ccfEfiOqYWQIwlkhSk1No3E1w7wytL7JECYvIuIUbfD2tfJls4S7AyIBpKhrGBNkyGKiJMBqiki5EOUJGB6/r0UsFGK2C7H+soSRnxUiHRbIWazDRIsowgCDG0QmdK2Frc3mUoTSYUQ8PCsEziMCILQl0bGcevVIhNVwjLhxTsoK1fffllWqtNHj1ykILtiM1uQD6OWWu26AYBThgyjGIGmSJAUs25BJZNE60rjiAVmna5qEem62w3Q5JECSUsTC93IU6zf/i5r73w2f9mUHlzefOpXrQyNxgGf84YdvZkUSQwJNOTFapzFZYXlwnW2qRaQaYZBWalYM6CCUfjZkJLYNATAjUgl4M3Bg6rozUsFbDx5JO8GSQsJFoUlNJaQVdBw5LM+FC1wFaaYaJJY5AKogSC7HZboLqASMEqt8vqpYKcdbv/064G24BiUZAvavoa6nmhGzWLQtWgk2rdiwSmhNGyIjNTrDmJfeZB8N8P4QZ6cB69+wLBKy+ytZKw2zfBMHDtDEckt3tmBzDoweUNWGxpuqHQrtYc9DU7Cr02QPSBug3DBDJg1IIoRbs2omJBX0LHgsRGhwKx0YeVAayGZyk5goYnbifGtAYpKZY9yo0cz1y9xMhOj2iQ4WhoCDgI+BoCAUrCLWlyMYxYiRMsrUgNF3dqlFAY4pmzKzocJiKf9zV2/oY9VJ+2Uc/+oTHEX/2LP+StrK6d2d7a+PPN3d0PhlE0ZgjFSNFi71gRP0jxVnZobg0oGlrkM80xX/DRuqKfosMUsTUUdEdsXioW9NlE0uyG9HoxtoSKToVKMlZDWEnQEeAbQuSkoGahx13NlAsVU1MzBQ1L4mhBXWusrsKOJcNEi91ME2VaSxNGbCg5GjLItMApQ+hoHBMdZoJCSVCbFNh5SRIKZA68vUXsu9+FefLDkNsnxEDA6/9P1Ohp4iuXab30AkaYILsZxiAjHmp2NzQLbdgaCsIUwhTMRDPjofcWNKs7CKUgQ5A4AkwQFtimZrYmMIuC5UyyESiutzXX+nAr0GIzQrdTQIMrBFUbxhxBxdJkphBNYeLbFvVKXhctS4zttPG3hnrMVGQJ1BVivATPKYcrhsP5NKPoWPiVso4KObY6PXr9CNOyZalYaOYLhd+wHfvfjeb1+X/z+aezP3Tb6XnW8K/80Kee+oVPf+bVNI4echz7rxtSPiRM7MWtSJumZHTPBJONIdNb28h2hG0KouOaqIcYmhbXhlVeyiQ3toaiNxxqLSR5RxKGCYtBptdjLVKEzkuBIQRSCD3UiLVYsxFprvagl2liqZnKaQ6UJPN5mJuVTNgW1UTofYkSuTRlc1PR6WlmbRifEsQRJKFGNgx665pBR5NPNOXp2x3lRNlD3LUHjr4b3dgPog1KQBajdnfQg9/HOvwRyrkK5tVXMC6sEK5pXFOTdKEcwnao2WfD1AzkCpD2EP0NmDDR1QkhsrKg7wsGFmwmsBLCC0O4sqJZaGXsdDVVDaGGXYXWUmAKjSMgRdOMYTPS1CwouzCeU6AzNnd6ouXZulXKMepZzIoeU62UVS316n5XrGwVKTouxx2TvuXpxUFMc20Xx/NEuTIytEzziZwr/r0t0sc+99UX/pvZz/9u07H3332yEYTpdwsh/ldDqOlgEGnTRIzV88z6Kf7mrqi3B8xNh2zEFdqTI1zb6LK2sAVJqpWGVGvWQk0COErTTTWdDGqmJBASLQ00UEAzayt6mWYnUgyUxtNgAT6CrgGOJxgtCDFTNLhjzOCQq/WEoahbikINrBiyCwrH16BAB5BakM5bqFEH7+Ao8uCjiG4f6/Qsyuwgq38Oun2Sx36KZO0s7qnT7PRP0rywhr36PI4I4VpMfjtDKNgcQDDUNKYElTMmraamtakJgTUJ53bh3I7mRg82A02SgJXp/6srngscNAUIuK4lgRDU0GitaSpNpG//bq8raUlDFA3NpKEp+gZdLemlQk+P+MyWDEaDmD2DPuvlvHgjKqErJSLDoj8IdLcXMEyksJz8Ldd1/lHeEr/52ede7v5h/v7vHkx99ZW3tv/a93zy37567uLRVhD8aDFfoFwo0u/3OdcKmGqU0dOjJJbCGATsnF8k7Q7xUvRAC3aijHaiGAiDPSULJ8tIBimdDKQQmKaF4eUwpSBNY5azFN8W+MRkw5i8BKVuT56VaQY9zYUeXF7LeP6aoGEJMVWASlXqRkWwvyo5MC+ZNAVOBFYZ1gYQuiZTeRN3/G56by5Q2Hs7sNaqeHtHgYXSBigTsX0dWw1Jkjn6hTvYvvAcgZbUSpL9ZVBaI8lY9Q1eWhFc2VG8vq65uqvZ7EGQ3Cb/f51gXwi4fR5KcntlIPEcfK0wsMkJia9TVJbhpCko2GvDmGdyaKzCQmvAjVbAjFLgCMpSEbf6rA1MvD0FNg9XGGYu8Zah13YDkniIpyMsLFqxIZUcPn7QWvn0z7/c/O/e5npbR9f/8td+K7vvyIH1JByoxVZLdMoVfMukZGRiaSNg04447STcuLGBpRWGJXVqmhBnkGm2UkGt4DBWL2MkEZ2kg5cBhoFpSDzbQgqI0ETCoJx3KUYB3TBFGpBIGCqNFgKhoQDa0ghHo3WsxeK25tqOIhYCW4L04OS0y6mqxNrNmJ2yuf+OMsWDZ+i81cZafg7j5F6y9Ta6fidChegkxowHGHkH3Q3x/Vu4C4s4cw9RvecMwY0XuHEl5bEFGNoGb0WSi6sp3Q4MUk2iIQQSwBPQEAKl9e3gUMBQCGwNnoZICnIln4bK2MwcpGmQDEPIUjwBbpaxkyjqVY/YyVFt2JzfGmDLTI+4lpB5R4g4YhjE+uL5bTa7FdoFXy9uRdjSIAgT+kGftUBh5Up6f6O69PMvX3tbV/vedi7DNIzFWrEQp+GOs7a1SaI0e8ue9hxL7PQ0MzmBJbTeRbCpXUZtiRr02U40Ugscx6FYLtPrDnCdkCyMUY5DiYxo0CUyTAy/QNGQukIoRn2DXfd2qnuYKJTSCK0RSqFu5zf0UGlCgXYMmBLgo1nPoKks9o3nyVtDckWfuz9ymMqRh+l86Rw89RjOmSIi2CbrFqDmodMmpCDSFiIIUdcjaBgUK5L00lfxH7if6fedYKJ8k/Nv9YmEoCVsfrsdUEsVs0BTQBuIpUABiRDkpMQAhBDEWhNrkEoz4VlM+ya5XkTNtGjp24HofstgRkueS1I2ERRrFWoTo2xvbGEZkhthhm3E2s9ZomV5DPs9UUsVrA11OJESRTHdKGK92YE0o1708Uv51DDMt53+lm/3h2maXfd9v7d/ZkJM18sUXZuFzpBbu32ds03KBYf1DHEFl9mRIlk/ZDdWtBFYlkGccTvt7ObJ+54WKtODMMIQgikLnCzFUAmFJGBPMtDCK+L6HpvJ7XS45fpI27vdTd528DwXzzExpMAUgj636xeVEHzwaJmTEwZH7xzj4e+4E3/v+9j4wmXEi18iX1fIMQmtFDItRBSAtNFJE5yQZC0hXtWQKPKlDDeOSC89x41dj8LDD3DizAgTRZOHxkzOTDg0gY68/dU3TMGIY5B3LDzXxbRtHNsi79q3WxdaJkPDoFx0MdKENwKFlgJLCN7VcPhOS3EqSylrrUdci5GCz96ZMTxLUrIN5vIWzViLYTNgytRYxTxXMlPXCza2TtnabXJtbYt63sUxBLPlHFO1Yk8L+baqpb4uhcj5fjNJop4WsrHTGyIEjOY9hlF8u0FWz6KfWRyaauD1O/TDFIHAcyxMaaDU7ZbBxXxOW1GO/GabyDJpakHBdZmzFTtxqE8aIcq22XUKul7JRDPYxHHzmKbFMIzI2RYFQ1PRKWai2AkVQy3YVRpTwMR0mUfvG+XUYZPigb0EYobXf+k51BNPMVdPaVQMbFfDcoycCWFwSyAiLURM0rdEuqK1zAvEQKMHkva2YHkzYf3GS3Te8x6OH7ubUutlZKvHDx/3WGklbA1SMAS2JfEMiW1awjJsAoROhCQGDJWSyzQFT3G84RPudNG+h/R8jjsZf26Pzxef7fGmNHXoCk6WbPYUHUgT3W31RJJpDClRJrpqwvpGn9MzZVpJia9uhwzXVtCZpuHZODpjoDJ2g5haGA9SU7ztd0LftkKYpjyAVvUgCLRtG7iWhWMaVHMOjmXhFsrMz0ww6pnIQUCkNbFtUS+XcG2LLMtIlKLsSeEVC8KzLVKlSRGsa4u2V2Tctfn4AUPcMS6FjIYil/dun0rqDFcoao7BHkfwiJ8wnUXEWpKYlnYtE9uQtCyL+89McfquMcZOHiYrneDVT7/G0mefwog1mRBsJyaDV0OiswFqqHQa9zXDC5B1BbsxZqZAScyuAZFFPzLY3RKkWwmvfu5pXrwE+fveT2mqxok5j4+fKmGaEt8QaEPSFZJMSsYt2J8zcR0bpEEqJFpllHMuY0WP94xKMV3y2Gl3SHo9srTDdRRrhiGEZYlpz2TUMyBosdPtay0Erm3hOTbrMXRThRcO2FsycXI5lBb4ro3vWAyCiIJjam2YejgcVlzD2Pd2/fy2K6ZmR6sPJUnykUa5YM5NTojxapG1TsByq0elXBIHZqc4tmeE1soK/VafhUjTtl3Ga2WGwyHDOMHWGTmZERkuWTgUa90htm2Ts21d6XVxs4yqa4sTRoQTRqhSnl6UkIQxDam4w8kY1TGmAa9Htu47Lq5rIbIEU8CxY+Piux8ZZ2LfmIjcKfHkz7/A6hefY9pX7JlRbBuCC2sGc76mUBNQsFG725iTZZJdh85Xnheqm+JGGkMJwlGDs2tgpZpqweTaTsq1Szdwq1PM3HUU206o5iVvbaW0OiGeaSBNGwyDXga+igmGIUkSI7UGITg8VeNUIaOhhuK17ZhuGDHoJ+wvp8z6mpuBiWvAkUaeXddndafFrfUmkZY0KgVhGILVfoTl2ni2wZ7ZUVYDLUwBzd6QVhBRLxf07PQ4liGxpRTCML96bW3zrW+qQijFFx3H+UKcKT1WK3HH3kkOTY9i2Ta1cklXfYsRK8SMQmKEDoGGATmVUDEEFdsgTFJG6yVc12F6pErJgJpjcigZiAMqFD3bEZ/v5PnX22UiLfh4pcO7x21qOmMqDZkxE64O0Y/1DJ04DrmcR96UGFKSr+bFd39wlkOHRhlmdR77uRdZ+PIz5DzN3B7FDTT/4oLmraG+/UaWbWMs9TCWOuhgg6Q9YOtqrNe3IS4J0iQTaRl+uy/47Q70LM18Q1NzIhYe/33eeHmNpLqfudEC339mhJxnoQHHMnGkJMVgMRaEKsNVCUfKNvvrOcYLNmJxh5uLkZaZYsIWFAVQhLtLGXuykJoJo1N19h4/Qr8X0Q8zxnOWaPgW+3MG+3MWrucR+0VOH5wSR6YqeLaL57mMVov6XQ+cYf7IUTJhoG3v+cFg8LbfaHrbMcSTb15YP3PkwD/FsR5888KV8Z28o3d2u9hSkHNtdnebupkqDjZ8GMainsDBvEOoMhJDsGcsTyHnkEQxhnYoV8ocKHls9nqUbbhiWASWxDUFN0LBGjnYiMVxIyTMo/dYKa9vpnQNB8MUmDqjHvZQw4jIkHzwPXt58HSDzJ7htX/3nO4+87K4Y1YJ10X/1qbgiwua3aEmcTW9sk8uX0Cf20Ye99BWgSxKGUTQ34KGpzH2Sra1FCtbqV7dVFzqaD5+yOCeOdjZTLj5u4+RDR4Wp+/fx3vECucX+/r3Xt1EE5K3TcJU4wiFaQgMARvdkDNn9lEO+1zYjclJTdlSOEJQq0lOzgvsZzNyWlDMu9SrOcI0oNVsiV6qmFYpDzFgS2fcCFNKVQ/XdRi2+hRUhmla2IaJLRSr167QDUICu7zmaeMfPHXx+tvunP+2FQIgS9WNIIovDYaRbIUxByfrlHwPoRQb7R7LkYFfKWJ6FsKSKNtmLO/houm1A+4rKsTuNjpVZKbFXC1HmiScjzPW4ow0VWRJgis1Es0za0onvZgfPC7E0bpkHM2ca4i8Y6LjiO1BQEtr5g+PiE8+Motw9vD6f3yR4QsvMVpRrJmCn7mF+M9XNXIIdeBWV7EaQfNcm+ZuAiUL2V8ljVNUJDG0JtzQMGLpa6tarzVTSkLT6Sn+zesZ/+o87Nom4+UU9ezX9PKrO1i1Kf2xEyWmRn36UUw/ipFKMSU0ewzNlCWZKOeQScyNlS1uSQPDENyZzzhZzfi+j2TM5WLshsR3LEY9g7HWGls3rrPbGaKlpJdptttDLm4EpFpQcG1M0+TSVshKN9WmaaIQFD2TbrdNDNIyxQWhk9e+Hh9/XYR49er1TiqMX+vH6fDK6hZLW029t1HQRpYw6A/paBu/lEPaJoZtsJ0ljBZt7nAMDucNDk/ZdHc6ZP0+SRgyOVJmf9nByjmMlFxyJogsxUZpR6cUdMpozdCz93l6uw99JfDR6CQSptRC+I5Iip740PtmqDamePnX3yB45UWKdS0eTwV/7y3N02saNKIswTe43WV/I6S53icrWOiKA2GfVrPFTiTIWRI7J1AbGUsbik5yu4LaMwRaKb62kPHP3sp4Tku8UUXzyWf1xmubzByc53vua2DZJnGaIaTA8x1ytslko8x7Tsyi2y12euHtbeSYz4d/bJwf/fvTnJqyiNY1T69oAi+Pl3NYyIpcPbdCN1JUcw5uo8pLhouL5IGyTdE2GM07ohclOlEZCEHFtymY0I4Vm4MsjcPwa0++ean79fj4624HYJrmk6VCfmE7Dg9eXG/q2UqB0VJeV31bxIM+Na9AwYKT4z5bgSJdW+ehOKLx0D4cFbG4E1L1euyZqKKUyYHxMs8tNHG1IG+CK2CopRBoKmGE42u6F0PMUGG7knaSMGIb7CpJK1F89L1THD8ww4u//irhCy+xYil+bwmudhUasASYAt01JEpo/FixFio+dMjAaWakL3VQG0Nid5adSFFxNflZg9h1uLSVAYKWVhhC4EmBrTXRQPNL5zLeGjf4xHiGfOZ5VHoH956Y5v4bXV4416JhwUaUYJoG85UqVtinOOgw7wlGbKk/+B0TYvSYA3+wzsWXMn75umZRWZy5c1SMH5pjvTnUG9uXiLTQjWKe+w+Mi6WFNe40YjYsh0K9wLgn9XCri5WlpKkiCIe0uwlCGlSq+bWc53716/bv1/sPhmTV8r3Xp8zGgd4w1Fvdvii6NpVinmGWAQbjvklacLk/n9J7ZZep0TxzB30u/uYiZqbZbvU5FCf03Bxjo3UmVttE/ZA9Xsx2AhVhUJYZD7gZe4+VMDcC6oZmZswWOjJY70bEYaJPnxzlY4+e5MbvX6D10pu8HsGXNzUq1lrcTh7QkEJPScGSEIQaQHNlKyO+u4AXpSSvD7FLBozd/sq6CaQRNE2T8xspiYBISAoCTCF0qAGl8LUWb66kLLQlj47D/c+9xrh5J9/76CFaO28Sd2IyDeVqhQOjBS6fu0bWC7nzrhl95zRMllLiX1nnzZf6fKGleC3WzI76ou5L2rHkxsvnWR2m9KXBuBQcSLZ0qgNe6KeisLfM0VqB8aLQ270ewdYQtEUQJWhpsKeaR7vui1rIr7uJ6de1ZAA888b5SAjx1YLvDR3TwLEd+qkSvShFY/DUQkRq5tjcTdjeDJiuuBSmTJzcJpZM2edKRl1FuLDAjJXhmSYPj3pMZop5rXi0IXj3VMr9xYzxAlx7csjiJUVur8P0hKlXLJ9VJ0+u5PAd33Y37WdvcunZN/nlLc1/WVaksUYIgWVKlJQMpCSxDDIhsKQkNSSXtzVbfZPmmiKNBXEHokSRak3N1Ay3NcuBYm03IUOhpMSyLXKOjWWa2JaFbxp6whKEA8VnbqT8ylbKlWdex9vpiu/+wCQ4BnbO59TeBju3Vkk7Aw7NVvR7P3WCubsqDFcUN17t86We5rpW+K4h7pvOUaiU2drtsbqxQ1NKKr5Le7dDsrVNaRiwhtT5oqNzvqHd0Sqvbg7ZjhWeoZBSUst7OJYdKyGeffKN88NvuUIARKn6moO+MVf0jg59T291B4RhJCxPstzXeI1JivmY5WuXOVAVjN0NxtSQxj64VxdZcDx2Fnap7CyzlkmcvI1f93lmK+S+hskn7lE8+VTKZ3Yl6xsaXxhYC5oPjYa825D6tUaNYwds7HPX+PJjl/jytmI10dgCRqQQbSkRhkHRMqmTgSkwIkXDFKymmp2+ZnEpJN+LyZUQ3ohNqgRVgT5YgtSExUDRDzWuITEtg9gwMDSi7tkay8FUCQQDXSKDDHGxDa1hwgcGF/jAe0fF++6t6o1Wkf7qJtdWWxQdi/l7x0VtTOnUP8qtT/+uXhxogbid69mfs5hqFKhPl/Wtzz9DB8h5HjOVPGP0OVBXvLmquefEHPtn64xN1HhpNWA90FTyNkk/QCGpeJbwc7n1oXae/aP49utWCADTya0GSfpirDTbUYYwJCXHwBKadm/AZrODLJQ5c2wW19OkN7qwnDH6iSr7yhnthSYrQcbNG+tUXMGm7VAe9xnd77H/uwq8fAkeXxO8lcCmlHTyHv18ji93LJrtkIemE/aFHX7uty/w62spgxRyQlAyJH1DEkkJUgKCgiGJ3Bza99kRJqmURLHiZjvDrUpkonW8IJBZpqNEk0rBsCi5vBFjKsiZkhDB0LCouDZHTCVyliQ1DLqGRWBaaNPQCsFmYvCfVtH/+cub3O0MqbLLxcVd8kKxv2YxX+5iFGKRrLYw1zpkpqQVaOqOyUN78gjH1MvX1lhb69IRNmO+xSE/4VMHbyvcyPQ43/a+E+yZqhFIi0vX1xgvGog4ohcmoFJMAbEwn9Sm/XV1jvmv+CO1JVxYXVPjI3Wl0/RDGuEmWotgGIpy3iMVgu5giK8icjJjn44QmwMK8z7WIwepZhHjQwM3SHh1JyFOFPv2TZCzJPfPx6RrA156XhGaYDoCpTQFz6HgO7SjBPIZRwshX32myUqsSQyJQuBKQdU2qXs2HS1IhaRqCEYsScv2cIQEDWESEySKkZLg3oZJtKnwPJv2yDjN15aY9LQYTArx6UsZiy2NME0M28U2LRIgp1MMlGhrAZaNlgaWZYHWWIYhSp6FqSTtpYAjtYSop5hzBI88VGcybmGcOo5eyYT54lUxtA2u9hV3THscf88JsiTm/JfO0tGag3ttvv2Uy935jLgfsdU1qdfKDB2fG5sdls9eZfXaLXb7IUGkEELiWibFYrkbG/Y/fOKlV678sRECYG5qfAeVPVgk22uiGaaZGEYxBcdiqEDHQ0aNhGIckPU1wW5KccLDnRthVARMCZOcZdHLYNIyuPfYDI2KoDxpsP+IwdG7Sxw6UqTiSQbtGJWkOCJl1kv58rmEG0PNUU9ydPJ2Y65BohFZxqyEoTSxTZN5zyBB0FIaK0swsoxIKTQaYcFdZYNyACDZLpcJz6+KArBWM/jta0oMIwGmiW0YuGiEysCymLYFoeOJTAvQt9PyxZzHoYmSuK8KXhCx1lFs7yim8wIn0xyblhRSgelIksUt+m/tEDsGdtEmiVLCLObF19coOxEffZ/FJ3+kymw7JFhIyO0fYX7/GFZ+ipc3hrxx9gZXrm3QjDWGbYNpsTuImKgWpe0XX8mk8S9urK5/3fHDN0SIpfWtcG5qrOBr/UiYJmaEpGAbNDsDPNdmkGhcqch5BpWKhq0EcaNF4cEGcq6CnfTZk7c5c7zOrBgyOQ61R05RdkFc3uHi5Yib10Ncw8TVgkE/IkkzVtuaEEnVvv00oqtg30hOWPWKyBRiJokINJSEZsyWbGiD2LQo+g4qTohNG8uySVQm7p+zRT1GtHpCdKpF4V/bpODA2l6Pr1xMUQqkaeKaktz/9x1Px/c4YGfkRMZyLETOMTk4M8qd83X2u5G4vtbhak9RNjWWVnRjxTBTFIRi77iL3uihHE14pUMtLxnLGyRZiu8NOTmTcucDHtN3WIglg6WLPmu6qDdCS7x8K+W5jYhLA8165oAUHKw5aMthsxeCzvRoraJC4fz8V1554/E/ql+/oebnwjB/r6fUDyrDukuYplZpRKoyoiikkvPZUZpuLceiEBxxdyAISP5gAecH78H+8w7WeoLuuWQ7Fp0rbdZ+5TrDywuMhAPmcxKzUWZlYNJvtpDDlEBCIA2KjkRpSSRdzg8jtpe6jDU0p/aW2ROmwluK9Mn9DiutjEs74EgTrQV9IYWwHO1liRiEt0v3LTcj7gnSIMKINLXDht5JtBiGWntSEHFbAVydEMcJzSDgLZkx41hUSzUePjnNhKd46fUFOklIYjlYnslQJVSMBCe9/ex0Xwlk3SRbU9hlqI9KjAMGlfkK41ea2AXgg/Ok43PoGzcJL2bsVOu8FTS5fGObTpiQ6SZ+vU41i/ELFi0cbu500ErpkXJRZmb+vFL689+IT7+h9zIW1ja7M5PjrmuKRyrVstxpdcRE3qbVG9AbhiRpShYrpHSQqkjWynTcBre/IcyxmPiNLYLPrxE+u8KNx5Z57fVVrrczmpaLbyuOzng88NF57rh3lpmtDsdmKviepN0aggJpuWjTEgJNtznQ80GX9zRScdeDebEvisTacsytvmI4DNjudAkBxzAws5ggysRcTXKHo2l1NEnZwVnp6Mq85IurGWeXM0whkJaJtGyUNNAKTFMysW+Wo4dGuXufQ7m9w+DaEhudFCENhkEiCiqhaElMNDnfwUIw3YD5hkZWLIxpE4sh8mSRZMHCyiC9d4Kl8xGP//xNnniixWtbKenUHiYOHxZZZ4dKrcJOd8DGzg6tQUgrStmNFGEU6/m6T71ei3up8f9+/I23vvSOEQJgfmZyLUuS9+poONEPY22AODhRxTENNpoduplktxOwttHUnrQYNjM2r2SCbkbxTAmn2sLe6GMGgkXL5KlEs1ursxmavPXWFurqBvvnU0bnS4y0Btz5cAPdDdjYDOlHEWmSiTKKvM4IQ81cmooDj84iKybpdkQca6JEEyHoZxqd3S5mbcVKVAqS94xLerua0LO0tz0gGJd87kbKUud2db40TWzHxvIcCtUyczNjHJ0sM5N2CK4s87ULO5AqKq6NTjJsNDmp8XWCS8rc0X2i4BgcnxtSdlPkPR5SRlDXxBcF+lpGeMccT396kf/w+TV+Z3nA1X7Gaj/krasLLC2ucEK12Qw069phJUhJDJNuonSaabI0wXE8GUv7tSDj7y5vbvXfUULcXN3oTo3UZMm1Hqm5phHEKdr2RK1WZWxshHZvwFY/0EMgNQSimMMfbWBZeaEXtxkuh+xspmxEGWUXRksWO3FGdXpSGBKcjS520GPsoyNYjZx2xZCROBNqEBHHMO9rUUwzTuW0eHheMDEvxfq5NufODohTwZlDPkfKFsWCx8RojkI5z3ZsEIEQtuThSZu0K7XyHczWgI2y5jduKoZYlEt5JkcrvO/UBEemaoyPVBl2O6xeWeD61S10mFKwJXlDMj1TYnwUxpyQmp0JqbXICUR/vclILuLEaQPnnhLiZBmSFsktSfalAdmow+tPrvFb5/u8koIyIc5SmqHCJsUe9ulHKddSm91MIE2LsWpR52VGexBS9h0a1UoUavnPnn7rwte+UX9+w29uASDEZ3th+omyqT+QINVys6fbwxjbMMTBw/M6SjLGRquonU1wJVc3muLqc9v4aYJlGUzkLM6uRFwexBwaExRUzPaFK0zvm2S2XseymojRTFvz+9FPn6XzZouJEry6JRhgsG0aDKKUE4bmqfOaL+xIdpXEVIq71np8z6TkpGmwFLn0hEWtUaGiEu0Qim4S6YIHqSFxfc12X6OUZKzkUM67TLiSfRvrvL4ds6Mkqe1Qsh1cJ8SWijv35Tj87Q8yZsVc+uILvLiRiGamCRLBvskK047i2HyMP+lifOAD6PZF4rOa8Dd6SE/QfGuHN5YUN7VkriiZ8LV4taVZDzI2Q60XHZN1x2O0ViU3iLAVbK6tIw0wDUGtmBcxxldTpT73zXDlN+VVvqXN3eHUaH1DSOORgufkd7pDHQaBGA6HBGFEsVggiQIW17dZaQfi7PIWN3tDAs8hP9EgN1Zh0grY7qVsDBW7iaYSpdTCmPuO20x8cBzjnvcJkdTgjdeEsG2iOOT3FjXXh4jMkAyloVuB5K2hJW5YHkPT1G00aymU+il7zJTfWou53IlodvoM+gMGQSzuqGZiXGVgGhTVgJcieHINsjil1wuImx2ynSG34tt9G0bzHuU04WRe8oGxjHs/OS8ah8bEyi89Ln73+Z7YTiRtZXHo8Dj3P3ySqeI2E4/MYD3y3Wh/CvUbXyH7zQ6M3C48fuOy5q1UsiuhncKx/TlRr+Y4VHJ0lsCOgnIlr0fyDuur2yINA52mGT2FHi/lpOXmrw2V+smnz156Wy2D/nv45igEkPeMr+12o19seNZPTxZdGcYmmdI0Wx2aOztipuKQMwXLPVCOxa1mn82kL7ZjRZw1dHtdo6RgcrRMcXKcyfUt7pgdpbpHYc4eg6URsscfE+1XFd2cgx3evhW+m2RaWiYazVqg6BgGlm0hpUkqJEEc6peA3G4iPuRoAiUJTR+lYnaGIRfbksMlQZxJ+jEsdQWeFoxaBsNUMWIKNm0bZVgopdjd2gGhmTwgOfCRWYz9JvqFPyDd7VOqGlSLDvN3FLlzv4M2ruKdHsN88N0Iy0L8wa8gzu3Aww6ipxm8kbAdw0DAiID5uuTM3tz/2d6d9lh23Pcd/9bZz91v9+29e3qZnbOQw1UkRVIWBUUWJAR2AttCniR5EMMPDCTIg9hBAsQIlARIBAPZgUS2EsFRIMmOZVGLRUpcRFJDkRqSs3Jmerqn99t9b9/9nHu2qsoDhoAhKDZlkTMUxc8rKJz64dS/6tSp0mOn5njmxTavt+p4OqVqaurrdWScaCkEvVTrnO9ie8U4xfyvz75+8afa8/CXecdu9r2+1dCLU2PXM8V9tZy1MExT7RZKYmGyRqsXiJW9Dq5W3GwF9MKUw1NVPrlQE0arS9LqolLJxVCzmSpOzo/zkcUq0yMZ9mKATkLU/3iK9Sev8a2VhAurQ/YaCq/ioR1TdIZSmAb0M01HC5EKQaoUWkqE1mKghHCAT49LdGaiLZe9KGIvTETONTk5VRF6aoFufYuv1iGIBZ4pOOSanMnDiG/S0W/OGoSUzJcFv/qZMv5CDWG0EWGbyrzgxGHB8QdNjj5q49cU7nwJbRRQURf5wp8R/rBOe2iTe0hgrUuijqa9AdcEFHyDT582mD9kESYBT56L2RxIUBlyGOO7OSbGKgwUDJOU2dGKMFz/62ma/uu1xn74ngsEwPrefn9mvLYulX48b1JeafQwDJOSa6GyTFiOR5Bq5qbGePTMIX79Mx/huL3D5E4L7ZhshJoDSO13OuJ03CVv1nE+maP9xTqbL7T5QhsuSoPKfIVN38co5Ll/riSGqeRmkNFWEGstlNJao1BKIaVkxhZ8bA4MYXBzaLIWJbRlhtaaWCPuOTiCX66Km+sb/MmORmsoOhajJnSkAC04mlPMeym7vYyPnIKTZkz81W2sQyHiqAGWibtUI39sHMOdQgUVkv4Y4Wub7H7xIrvfGhCsa1jL8KwM57CJzAz65xULtubhkyadrqLeTikYimvpOOTKDJOE0UqFk3efodnp6/0gomQbhpvLXwrS9B89f3l59Z3sw3dsyHhL0bKe7aXxv0Hoz7pCFpM4JufbLEyPMYglR8cnKeYczFyB3a1Vpt2QVUNxaSBJUsWdVUs4kURPpuQ/5JCtdmlfCDg7hBcDzQwxO1s9Jk4tUpmeYphE3FmsMtmPubLV5drmvpZxhI9NzbeZQnHCkWymNv+9kycSAtfJqJgGQqQiVQbuaBXf0VxvaMIMyrbBUGnWM4OCKQgzIVQoOeYofu2oqR/9aIn0xT7mqCQVks0/zpEf+ow8OIcdeihrjPZaSPy15+jt9jnfFuwmcLoEx4oa3RXoBRvromJiJGFqyqR43ORP/yyjUrCYKPjkx0fYPb/NIEq4++iS2K3X9W4vEL5tiqLn70VS/4sXr7z9Q81vWyC+/dol9fDJw3/YTfSS6zi/XXQtM4hSDh+chVaPWL55b/Xa9j5P36zr3NoOX9oWQjowawlm8iYz4w4MUvR8DbG1h1XVyF0ItWJHQ7kdsnfuOrofM394hvLxY4hGn+JUxqGFDr3dPbxOi9My4EY/4+WBwXJX0HWESLKMioWuiDePIjh+4igiV8L3NaW8w3RB0Q4lsfHmb3dVR7A4qkh6mntOmdzzS3khN0COFnQ86dK+msOcmMY7cIB9w+H6lQYbz77EYrdJ0BiyHAtSBS0tMIoatyDQSzbxUJJejplZAHm/zZXXFbtDydpKxs1BzGqyRrsXUy3lMbOUxtY2llcWppKxMuzPdYLB19/pvoN3eMh4y8ZeK1ucHD2fKg66pjgaxanIbFccqJVwZMJGo4OWUjf3e1xtDUkNUzy8WEIoKAQJdy/mqAgw9/skF2OsESi0NCSChmcxBISWGMOeuPTGDnv7XfLFCpNLh5g8cIBj4yXuG3GJcmUuK5dtTDJDiGGmiLMM17dEP4yFth0e/8h9xEGX6bLJi6t9pO/R6EU4psFi2eeBkubjh7T42D2ChQWH+nqR3dYY6eETwj5+P6o8Q5ib4Pk32jz5xA/onXud+labc62Ml0LNgm8yawnGHLj34y6V+yzMQxbZQKLrEucRl5WGzVeeifluDPmcTZoIRmsTlMpl7p6fohdnurnbRPp5YWn5R+jss2evb7yt0+1/Wn/l+RA/i7sOHlgsmPx7z7F/2ckXqDgGJZHx2lZLT9eqxP0ecn+PnX4mHlysck/BpnO9SdVUfOyQw8QZgbYydA1oKJbPCa73PVZixUtbQ+ycELWyRb+XoTG1VRtj9vhRjhycJR/3keabf4eFScKgH4o2Hts7O8zVEi4s9ymP1HjggdOE+9ucKA31//7uOo4NrUgzW6twctzHCCKsgo/vGlSLI2TCJFFK5EerDPNFVl69rDfPX6C53SDKJArBTggznsm4Y3CHJzATqT90xmVuTGCfKAv9iTHk2Q2SDuz9YMCTLyv+oCnJHIulosWxyRI70qMhDZx8Xm9u13XRMETPLz7t6/Q3n7m69o7WDbcsEAC/dHzhAY355XKlNFPSqc47gp3OgKGwOVLzMeubrLYS0RYODy+MEWw0aDQ6LBqaXz3tM3fIQtWHlB/3sGddBmuCuA2R6WLVPGFlA4YbQxpbWv+v12LOtjMcz6VYznNgfoq7Ty1RGp0gGcYiPzLBxqXX8M0+y/sWk9OTzB1aoJxPGKxc1M++sIYHiDSjmxtlpFxicWmO6tgI3WYDsoxOL2B1bUes39xE9Vo6l8SUciatCOqxpuSa+FKzVDB4fFRTszTVEUPXhMAaH8X9jUX639oS3Rt9vRoaXFzu8dVuxrVUiYcnCkwXHYrjZS5sdMF22B1metxU2i9VzzcxfvOZ89fesSnmT/KO1xA/znPMcxLrCSHTf1DvtHXJdwkTSV9q0eyZqMwStidoBZLlxGDhyBKL5W2urjf5ysWYD6+njJuSytU+lZkQPWoSiDc3wdQHEZ0oZCrRuhJo7tKabyYKy5DMl3LMFUzOfu8sq62IUqWsi/kCroUolhyKo9Pki2Xcks/W6irfeOISh6eKyFRg9GNSI2Q9jtndbxAHAVEQ0G53mZiaEI89cj9BY5c3minLseD0ZAHbV+ITk7Z+4GCFzm7EtNnj+F01nJKPudIRCh+1OKbXPrfCzsWmXnYMXs/gphLsCyHGfZNEQ+R7XNzo0e8NOV4TqEJOhEnWlJrfe+bCuxsGuAVvCICPnj5yb8E2/qDTaR9X2tCVgid2+ikl3+VQxRLDMOLlmw0iJXjw8DQnRn2cIKS+26bSDylnilhJsTRj6riVcrknuBFrGsKgqWDUhE+7QnhK6ZdqFebuWKIiEs69sc4r2wGuY5JozTCV+GgxWqvya3/rE8zNVahMuPz5V56mnKBXdnc4Mlthdb1HlkQ8s9HFUAqBRgsDyzSZKPlibnqKuVqRvU5b/+jaBtOW5OSYAwkMB5qyY/D37jeYmsnTqrvsb4Vc2E5Z6cS6E6d0PYsOsJso1oeZyIDHDlSxfZ/QtLjZ6FKKQuZrZZp+VbYGwX9B6N/5/tXNd6Vu+IvelaLyxw1Mf2eyYK0IrWYjbRZynpuv+DaZFtiOTSVnC9dzafWHbDfa7PZCLN/Fsm0i26IlYC+V4tWWFOciwabnEI2WGC87TE8W2cCgmypGynlyU2M4+Rzff+0aK/t96hkUCh7KssROmIhcscCHzhzl5LEZjhyv8NRTL1LaHHJXbV688uolkRvzcWs1bNul2U/oKYPNIMG0be5fGBFb+wM2G12yKObe44vcOVNgpmqz1U65uJOS93zuGLWxLJvvvdDlqfNtXthXvGz4XBVCNByTPalZDSSbYYZrW+KxQxMcOniARpjqdrdPO4hFTghRrVaI3cKfeKb4Z9+5uNq5FX11SwIR9nuMjtZWOoPwm65pXTct615Lq0qj2VZBMKDVG1JyLTFZ8qjlbDr9IWt7HVY6AW+0h1zvJ2zHkqaElgIPhWVZnDg4TjpMGErB4ZkqD376Ecy8T6fd5np9j8xyOHhwjumpGgaahckap5cmxMmjC9p2LBGkA33z2cvi79z5MP2hTbB8SbeVorZQoxmbHPAESsJkJcdDR2fwTIMwSqnVqkIqTdWQnJrPM1k0aWz3KfoFHrrvGO1wwJcv9nipHnEh1lwfZuxECbFSDFIptoOEgdQcqpX4+PFZBonkwk6Xfpzq3d5QeIWiKBi65TnWl/YS/c+//fq1rVvRT7csEABbe/vsdYPw6Ej+cpip5aHUi6lUE51BSC/JxE43ZK87JIwSkbdNgkyxG6QYAiIFXs5lulbicMnCHyb4OmOQKZQwkJbDgYUxRmdrbC+vMxzGHJkfodNNOHXmJINOh7JnM1rKMTc7yZkzJxmtFXn6W8/wN6cq4vCpx2j1FfXLF7B0ROQ7uJUiFdvAVJnwbIeFsTISwf4gpDFUjORcDo6PMlFxWF1vs9eOKE1O0QyGXNpoipqt2I4kLdNCWSaJEIRakGnBaMEXDxybF8cWZtjYbXGlNSTIpJZKaz9fkI7rfL07jP+xkvLz3722uX+r+uiWBuItq62+3mh1r02PlJ93HKea96yjBdeylGlhWZawTENMjha589AMrmUTxhmJBtvzUJaL4/lI/ebilu1YOrNslOdRV1rEhsEgEzgjVUgTtnbbDJIMhEk3SJhdmOHA3ATzCzNcu7pMbu+6+Mi9j5J/4G+w32jpjR+8yljVYxj0KM2UaQ81taIn6t2hWKl3cS1Y3esSKcF9d58glC7N0OTGXo+VniQxhNjY2RP7/Yg0SRkaFlYuR6JAYlDNu5w+MMVj953CMi2u3Vhjqz+kknf0HeNFkRhOZDvu5x3T/N3nlzcv3+iEP/Vl7j93gXjLVqu7PztSek4bZuLb9umKaxa0VrpS8ESjHxNnioMLsxyanaJWKpDzXAb9ABmGVDyLAEN3lUC6HvlqlTDJhBYOi3Mz5Em4eHWdfNFnfbfDjd0W4zMTPPzgKTE3UxNoxdk/foLHlxZY+OhncE7fS/2lH9E5f5VmrNFpTF9K7FpZdGOLcc/Ql+ttVvd69OIM3zExshRl5egmkp36HqlhU7Al7W6fTEqUFvSFQ6rBty3uPzzLpx46w/TEqLhyY40L19dJNGKuVmCklDc3+tl+KPl9W6b/6snLN97WdUjvq0AAbLa60Vy1fDaWai2V+qhvG+OeaQrD8XQnVux3A6RS4uD0GHNjVQzLoRdEpGlKmCoxyCT9RDJa9PHRdCMp7pofR/SarDX79LRJquHDD93Db/z6J7njjoPCdmy+/qUnWGi2qYYjVE9/iNevXeVP/8N/oqCgE0T02gFhPyAbLYnE9jg6ZjPiW7QiSaWYJ18ocXra48Riges3G3QHA1zbFINuh7VuhBQmyrAQrsvS5AifeuQujh8/yPJ2g+dfv0K9F5LLF5goeUILM9vuxs8PUvk7edv44nffuPnX2j7/vgjE/wuFOj1RudyT+pkEQ1mWuThTLeWPzE1q23G4uddmZ79DwTbE0blxKqOj9AyPQSZoDELRGIToLCNNMrJMCQuNpxPiKObsWosoTpkbydPe2eHSxWti88YK8rUrLJFjN3a5sbHB1z7/39hYXyWIhpTRYsxJObno03R8cC0GrT3RCVORZZlY3w84MD3JI3eMMJIX/OjKHt1hTJZG7PZC6rHG93IsLszx0N3HOLI0S7Pd5Ymzr3N9c5eRclFPlfOi4JgiSNXu/jD9XJimv/vKytZrq42O/Nmf6M/mlqxDvF33HZ5zUPJh17R+a6ace9wxjdIgU7oxiISWmShYMFkpMlEbBTvHWqPNxdV1nTcFlYIv+uGQE7PjqCRmEMfs9iO2OwGWIaj6Ju0w4dTiOJPdgGS1QyIVZa0ZaEUATBgGxwUiQzGYyOu9u45wfnmLIErEfqypt/uMV0r6zMEZ5soWShqcv77DUCaUzZRrrYTa5BT3HllkJO9Sb+xx5eY2WkBqGHo07zGe94xEMtjpR8/HWfYfUemTL17fvuW1wv/PeyoQb7nv0FzBcd1Puga/PeJb99lo23TfHEZkktJp7TNeznFgYpQMQb3Vx7IsOnFCrxdwam6cejegF4RstwcEUlFyzDevTyjmeWy+iHNph1IjQKaKMlrHphALRQPRV2wB9bvmWSkVuHp1G2mZLDf7DJOMpckRlqp5DizM0tjcZb3ZZbFk0u5HqMIIY6NlomDAfrtLgtDFfI6ca1H2HSPOZNgcxC/E2vhDyzT+/OnzVzu3+1n/uNs+ZPwk261estFoXaqUi0+2gqQZJdm4maW1qmPavm1iF8s0IokSBo1Wh05vQLMbUC36uh9n9PoBxxdnhbAshNC0BjGdMGa65KE0mK7LeMHleDQgrzVTNtx1TIixMejtCEqjLjeWprhZ7+GZBs04pR9GjOTzLE7XuPfEIntbTVZ2m4z7gk6nz8ZQ4wiFT4REa6kFCxMjjBR8I8tU0A6Tlxr96N9lWn/2+SsrL9/c3X/XVx3/Ot6TgXhLvdXt3bkw/WI7Sr8RSlajTBZc0xipuJZbzjm0BqFOpaYTxHqYSfrBkLzv0u0FiGEopio+lYKPadm0BhEqy5gZKTCIJVbBx0tCBr0UgRBHH9ZsbRgIF9bnJ3klNsn6Eb0kY70zYLyQ5/TCJKdmR6lv1lmut8i5Fv0wZk8KDM/X0rRxbVu7hhAz5RyDVLV2e8G398Phvxym2b89fKDw/Ndfvn5bi8a/yntyyPhJ/u6vPMy1qzsjMsseMLT+lbxjftwRYso3hWnatt5oB7reHYhyziNvCVCKvC1EP9UU8z69YMhOu8fBkTyZMCgUfA7EEbPLe9wBzByAfizYrXm8NHaQy5t91DBkvTNAClgar5IzDdIkxvctLMvSraFkrTUQsxWfsWqJKJHYBlEvUjcDqZ+OMvl/TNRLr6xsBbf7+b1dPzeB+IvuP77oyFSdMIV43BY8mnesu2zLmBpGkbnbC3Ul7ytXaBKlRCdM8D0bH8lma0DeMinkbAzLYbGW43CzwaPtAUc/DI2BwRdb45ynRBKliDjgRr3FaNGjXCro1iASZQfmKza7Q0F7mBmmQBd8NzEctx5mnBXo72ghnsMSay9cXHnPFItv17v++fvd8MMrqwnw6j/824+9+oOLG/+5m+mjhpS/bGI9lPf9g90onSg6ZsG0bHNppqRGrExv1FtikGQiSqWuFT0GmSJJFa1yiW4SkZ+R/PBKnjUzR68f4xiC/TBikEnyaUo5jTlZcghMS2wOVdJL9EBbzgqmda4nrLOGFK+4jnHjuQvL78na4O36uXxD/CSf+tBp0R4MfS3VhFJqEZmcsl3v4XLRf2zY2i91hmkUZQpXaNezTEuZlvAEHKjY4u6wwyMnEr7ZmOG5ZoaWQidS0+r1EkPLMJJKjObdwlLOqTcN92uNIPohQqzajn3Dc6zms5dWb/v6wTvlfROIn+Txu4/nTNO4v9PpLQ7CeC3vWkJm2aQFc/mc//dR2VLelBws24z7Jpsqx/mbTXKeP+in+gvDOHrRNI3tSEq74pqLZcu4lDn+j568eOPnbih4u97XgfjLfPjQ7O8Novif+qbBnfNlMbe0wPOv3dSNdl+Uc+6XHcP4rW9dWune7nbeau/paee7ab5W2gHxUSWMcU8onfU7bKW+yDSbtlD/5MkrN5dvdxtvh7/WKXTvB9+/tnnVdezfV4hBM0joBglKSuma+n9O5+RLt7t9t8svbCAAXNv8qmmZTykBwjTRMnkjZ4sv/NG5zfdNkfjT+oUOxFMXV3umIT7vOXZHYqaG4AvfOX9j5Xa363b6hQ4EwP4gfq6S877n+/65VPLl292e2+0Xtqh8y35/kJxemt4zbPvCN165/AtbO3zgAx/4wAc+8IEP/Cz+L2ss3pzmt7wbAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTIzVDAzOjU4OjU5KzAwOjAwkHjuPwAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yM1QwMzo1ODo1OSswMDowMOElVoMAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjNUMDM6NTg6NTkrMDA6MDC2MHdcAAAAAElFTkSuQmCC"],["evergreen","Evergreen","data:image/png;base64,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"],["celestial","Celestial","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAAAAIGNIUk0AAHomAACAhAAA+gAAAIDoAAB1MAAA6mAAADqYAAAXcJy6UTwAAAAGYktHRAAAAAAAAPlDu38AAAAHdElNRQfqDBcDOjvl0ZlnAAB0QElEQVR42uz997usy1mfid/1xs65e+Uc9to5nbBPjjpBEkggRBBBmGBhxnk8HqdxwAkDNh5sE4wAA5JQQAFlTs4757jW3iuHXqt7dU5vru8Ph7muub6XPQYhcYTh8xdU1+fueque56mn4C/1l/pL/aX+Un+pv9QfR7/zG7+Ze+n55//j5z/z2T3v9Fi+HaS80wN4pxUyjScUEXwoEtY/8NAzPyre6fG80/oLDcRXv/SVgqopP3npwvlM4Ds/+HP/5Mdm3+kxvdP6Cw1Et938/kp5977ZPXtlq92d7XW6H3nuuRf1d3pc76T+wgLx+5/81P5yqfRXo7FYOBqNilQ6rWxvb/+w8N1n3+mxvZP6CwnEZz/5mYSqqP9nOByajUbDwVe/8lXqtZpMZzOZXq/3j7/y+S/te6fH+E7pLxwQna6vtBr1H95YXXlfLpdSLl+6wOBAjoX5eXzfC3q97vFKtfLPv/r5L+Xe6bG+E/oLB8Qrz3/1/WbY/EdjE8PRjbUtyqs2G1c9mmsqV85cIZWMylBI/05VUz6yeHPpL9z8/IU6Zn3pc1++2/Osj0ppH3C6brB0oSn6UrNMzo1z/fQaN+6cYubeEHOHp0W73dvSdeNvpbKFLzz65CPBOz32Pyup7/QA/iz0H/7tL2g/9RN/9dFms/ZLnucejIZC8uXfXxAP3vcsx56aFfVWk8GRAeyqymuvnCedFwSKG7dd737PdRvf877vu/6Zz3/Gf6d/x5+F/pddIX75P/5SZGZ2+rgfyAcIxH7b6t2/vLgweuyeI5x54YZYO5Vicv8Yl5df4tqlGwz1DXNw7pi4fX1TpiZafM9HHuTK1Wsim+mrFQr9X9Q05aYMuLBdLJ35kZ/8cOud/n3fKmnv9AC+GfrEb/+OMbtndjQcDg3vbJeEbfWG+vr7312rVh5pd3t92XxB7VndYGikP9BVIToVQbvcZvH6MmvzNZyOT0+Rop3ySagFEdiOVFWN0YlRubWxnZ6amfkrxc2NQBV67ejxI2+88vXnP17c3rk0s3dPFEn91o2bWz/0Yz/ivNPz8M3Qn+sV4hf+9b8L7zu473gun/1BwzAfuXrxUiHfX0BXVcOxrMjm+qa8eOEyuUKfGBwZ4fqVCwz0Z2huRFj8uiqG0tNk4v1STUoK/Xmau02xuLxCO3+V4++Ly4WFRdLpLL4TsL1V4sjRI4yODIlQJNzUTL184/qN0OFjx+qZbPpcuVT5wrWLV17+m3//b/+5Xj3+XALxuc98NlYoFJ7NZLMf6HU69y5dvzUUuL5SqtTl0buPiHOvnGF5bUWOTI9R2tnm/LnzjE9PMDkxLqqVbdKJAdE5P0WoOszQeL+cvr9AekgRZ7+4zPzt22iH5gkNtqQITFaXN5ifX2TvzH4yqRSdTptUNsITTz/MtRsLMhaNikIhKzOFgZpAeVNV5Ocsx/7aQ48/tvtOz9M3oj9XQMxOH+Q//uK/OGpo6v/Rbljvtu0goal6kErEZSGdFgi4s7DOzu1tho5Oo4UEuF354nMvy6WVJZFJp8Ts3j1ibWWZvL4P9+KMDAVJDjzRBxLRrlpscZZm7CbRVExWSg0Wl9bIJNM8/ti7UJUIiVSK3fIqtdo6xx94ANMMUVxdka16G00xFE8GvWg69mo4HvnXfYW+U0fuPv7n6oTy5wqIz/3+px6p7pb//ZWLN45Wql0iZkjOze1h/4E5JqfHUWQgtosllhbXJbpkc32V1TvLUiiG7BvIiWtXrohMPitMQ8e2XAZDB6S9GmFkXx+1nRpKoiuq6gKWa2Eaply6s870nhmcnoOmGCRiSVEo9BOKmTKWMjh673EC32Nx/jalYkleOTfPyuqGHBrJij0HZ5cHR4f+aTie/NTTT79LvtNz98fVnwsgvvD7n+5LZ7Lf63vWT68ur86EoimGhwapVGogJd1Oh0g0SjabEfm+PK12Vy7cnGfxzjJWz6F/IC+HhwtcvHBR3Lx+Q4yMDBOJRllbW5O25fFd3/MB3nrtNcq1Eqqii3QywdrKqtwzt59DR4/i+5KdYkU4lkM2m2fvkTniMV1WSjvYtkM8lSQcDdNtW3iOJ3vNOh3LUsLRSDGaiP97u2d92ndiW+//gW9/ML6tgfj8Zz4Tj0Sjz9Yqux/JF3L3uVZXD5sGuztVrl25IeqNJulCniPH91OvlLl0/ib5XB/Hjx4iN5hHj0TotNtsbaxx7vQ5EumU8FyX1199g3tP3EWj3qBWa/KTP/XTvPjSi1w4f4GRkRGKm+tyenKcaCxBZbfKiQfuZWp2RoQjMQLbo7K1w9LCgiy16uw/epS+/iy3r91iY3EL4bsyEjeJZxJict+cUDTdLe+Ur8UTyU8omvaJJ5961/Y7Pa//X/q2BOJ3Pvqb6ujU2LFOu/13JMp7s+lk1Oq1gxvXrsjy1q5Ymi/T7jpC0XyGxvMcv3s/zUaVOwvrlDfqZKIxQglNpAezKEKRQQCqppFOpYTr+Zw7fYHS9jZmyGDfgf18z/f/IItLt/md3/pdDN3As3vynnuPk8llaLc7dLsd1CDAc6So7bZoNdvSFwHJQoqxiVF8xyERT3PxzC2ajSaNVhtFc9h/aJyHHn2YwuCI0mq0fdtxXzV042cV1Fcefeox752e5/+evu2A+PQnfi9rmvpP2rb9U/n+vpF4PMalM6eCN185gxEyeOSx+0UqPUq51GFnZ4dud4vbt2/i+5Lh4TGGRsYo9OVFKKzTaTcprm/j28hKsSFqpSaO7bBb3aXWqTAwWuDZ976LiYk9RDMGv/3R/8alM1dRA02mUxlS6TT5viyZfIqQoYlEOkk8k0EzdWrViiyVtrl59Sae7fHo44+JaCgqPd+nf3QIq1PhrdfeoLxT4ciRA9x13wmUsKm0291tp2f/RigS/eVn3vtM8Z2e7/9/fdsA8TM/94vcf3jfgW67/c99332P5/lGEDjyzZffYGu5Qf/QGOGUSsgQFHIxuh2b3apDppAk35djdGQIQ9UpF6tibW2T1TurFDdrdJoepd2SbHebwnZ6dJ0OPa+D49s89tiD/JUf+jGiSh/5WZ2P/e7v8hu//jFEoMmwFicZzomwEUXXFQxNJR5PMDY+zNjMICPjWTk8OYgRjbKxsc38lXnRrrdAkdz/0BE6zTrXri1Jy/XY2SyiCsEDj97L/uMHKO/UA1U1X09n0/+s27Pfes93PP1tcxL5tgDiv/36b4bS2dQPuLb992TgzyXTKbm6vCJvXrssrJ4Uo8NTjEwMymJpi+WFVXzPYXp2lnseuI9EIsrO+ra4euYyKwub7JYsdkoVKrUKzW6Ljtem6zZkIFyCQKKphvCliwhUfvBHPsAzJz5IShslMdfm5Tde4F/+i58FV0NVDIJAogqNIPBQhEpMTxM306STMZLxkBzsyzGxZ5wjDx4S8VQYRde4fv2mXLh1k8DzicdjHDp6iK5lUdwu4jhdhkcH2DO3l8puU7G69nosEf8lz3P/63d+9/u/LQJa7zgQn/ydjxf0kPa/+YH315PJZErTVPnKC69z8exVUqkIM3MTIpPNUas1pK7qRKIx5g7sR9cll8+coV0SXL24KJZWl+l2LXq2CwEMRGeJh7Lcbp6UtV4FN+giAYGClIEImab8R//4b1MQh8mGRykctVjcusU//D//KaX1qlBUjUD6qIqKAHTNZCAySUIrsNVeou4UZcSIMJweZWRwUEzNDjA+NySnD0+hGDoriysUNzaRUtI/0MfuTpkbV69R2t3l8PFDPP2epwBV1BtNSwjlY72e/S8/9CM/uPFO+/GOZjt//+Ofnkqmsr84MjH64VQ6HFlZmpevvfKmaNZtRodHmZoexzQidDsuQujM7pukkE+yOr/MxbcucvnMEm+8cZELC+fYrm+LRq9O067iyh5xM002OkrV3sSXPppqoggVGfjIwKfQn+M73/seNi+DaYQojCXoOS0W7txha7UsBIJQKEzgByhCQ1NVTDNE12tSttfo+S16bpdKe5e10ppYWV+jtF5ne3WHVqstZvZOMzY1RqfbYX1lk3QmR6F/gFQySWlnl9MnTxOJhrn3vnv0SDh81O0GR37o+z588+Of/tjWO+nJO5bc+thv/u704vzSf0mE849ha0KYTayuIw4f2sfY+BQXT19lZ6eMphvsO7CPqelBVhfu8Pzz11hdKXN74w7FSpGe08YLHEJaTOqaKQLpEVKjCFXgK5JwKEPLrRPS4jhuDwWJg2R0bBhTibO9XGNoJCAeTRFuxDh0+CCX3lxAVRRAoigBhh7C0EyMiMlOdR2JT0iLikAiNUXD8W3WK2sUa0VurGaZuTEjd+/UOPTALMeOHaG/v48LZy5hGBqpXFrc9+gJXnvlVWnbXXbL27JeddhebTwWjob+8+/++sf+5g/9xNOnhci/I778ma8Qb77ymvmB73rfPbXdxi86Hf9h2UopZ1+9wlZ5SUzNTjC3bw/V0i4Xz90glU5zz33HRSYd5ewL53jxyxe5eG2JGys32K5t4QcOCJgcmmOsb5p6pyYURUMTOkIoKAokk2ksv47r+UIEQqhSI8DnyScfYqLvAMvnLHJjcfbfNUqz1UDqDqfeuIjvSALpoWsmmmqAVFCFhudZAEJXTAw1BEIgCcTbew6flt1gs7JJfdfCr8P2xib5kQyzB2ZptXosL60IRYO5fdOiWquKxTu32Vpp0dnWZLPc6Q/Hxf2rqxvzSiO1cm3pwv/aQHzq479XsHqtX0gko/9Hbad5sLLmizA5Uapuiwvzb7CytkKlvMtzX3uNdCbLPfcfE2t35nn5S6d55blrXLhzmZ3GFrbbQ1EUdM0gHevnpz/wT/i+93+QXq+LHpXE42FhWx71dpmIHmJqeIZmy8IPpCCQmGGd7/7Ae4lYwxQXbBKDGgfuGaHdbKMYDpcvXqO0s4siFHTVJB5Lo6DhWA4RPUFISyAChZAew/d9XN8SmWSB0YEJEYvERNdqi0q7wvr2NvVSk1qpjuvZ7DkwITzf5eql67TbHS5cvMLaypZIyGF0L0G1UiFRCOWzg8kTh++dG/zRH/nwjd/9+Mfaf5Ye/Zl+Mmyr+3g4Hf9Bz3PNjZWtoLYREquNSwLDRQ/CVHeaXGjeYHpmkqN3HaJULPH6c5e5eOkOxcY6LhamGkUqAgFoqsH+qcMcmj3AzIEC39v5Ab5w8nd4/dyb0vEM3MCj1mrRtVx6vRaBdKQXeAwVchTyAxRfc+h2eqh6DInE0CKEjRj7D+ylumWh6qBpBpFQEgWFkGHS63ZpdRt0e118zyUA7t3/CE/d8z7ue/cRNu5s88KLL/DVk58SjVZFXlreZWN3nW7HRwYG03uH6DY7lHcqhJUIlU6DVsWh45SFHTQol4Tce3xkJhqL/J3b88vLwEf/lwTitz/60VHf8354ZHTUrNZ2pdClouoBCEFExDk++yg1e5NERuHe+/ewU6zxwhfOysvXFyj11vCFjSp0CRJDNYREkskkOHRwkoULt7j22iK79Q3eunGOcr2JqUdACjpOk67TJpAehhHGdR0OHd5HVEti18B2uwgCEJJYPCYqLZ25fTPcvroup/eOMDE9jCJ0enWXofgE2VyGrdZtmm6LSqXK1vom9/V9B89857sYfzDF5MQIkeIAnuXyubd+G9f1qdlNTp8/Q7XWoFqdJZMLUcgUMJ00KanSlx0Vpa1dqeuGiCYiotVqyVQqpnWa7R/59V/61Td+8m/+1K3/pYD4yuc/X6jWaj/faXfedenCJTk4PCj2HdvDm8UrZLQ+ttdrZIYLhGUKq9fkjVcvs7Kwy/nLN6k7uyi6wFTjECh/FBdAmoYm7rnvIJv1JW4srLN/5C56Wp2eFZAMDxIIm8D3UIQOQpEKDoHsoRmIsbF+nKpKVCQJh0LEYmEQgYjEQ5h6hKHhPnpuXbz5xop88/UAM2TSafbIm2OMZWeoiw1ywynGJwe498ARlOUw86eLnD57mlgoyfKlHjl/L8lojla7haqo1Lt1Ll4/L7teXdz74BHa5Tb98TmEqbK1uyoDNSAzEGJoMk+vZ3H98k1URTlhhIx/e/atUz999/0n/kyimt9yID73sd/TihvFv5FIp75rYM+g2NzcwnUDXNcnOWBS3lymMJdCJHs8cvcDlMsl6tVNLl1bZLe3g27oKFLBUCOoqo6UAjOqcez4LPMLSyze2UIJFMrOOpqm4zkBId1ED5kk+6OEzBjpXEL4QVMaIU9UqjWGRvqprlt0GlFMLYLnSCQSBHg2ZNIZIvE4W5sVZBBQqzbQVRNHVbm6PI8tm1y8eR1F98Sxofsp9CK8/OZpyt0l0tExMqER4nkFjRiacFCFgqJr2E6X7fI2uqZz+L4TZOJ5blydZ+3OBtlMEj0lCKRNNBwV0Wic4ZEhSsWd91w9f+nv/dp//E//6CN/+2/Yf66B+Pf/+mcVX/g/7LjuX9PNkDIwOMjQyAjtTod8n8Py8gqF0Ri+3+batUu03R0eeeRRJiYKnD17FUUVCCFQ0NGVCAJFIAKOHpul1eyxdHsbXZgoimCrtEU8HmN6zyiz01PsOTBFvj9NubRLq91mZfmOWF5eRWqCTCrL6ltdNK0PU4RQAxUpkd2uJzTFpNl1GZsa5OKlq6SiGXQ1SiyUYahvjt1yGcuJYGhxSp1FGQqFRVwLS92aIG9MkIrmcEI7hKe3eWjwEGdPXaNUKiGFRBEK4+PDTM9NMzA6yunnLrB0c4nxuUESKRMjJBgZHySZzBAKh4Vphmg0uopqGD9u6KGNT37ik7/8/R/6/m8pFN9SIISuPrVe3P7n4yOjaVMT8utf+DK27TE0MUCmP8bgWJZGpU4QqCTSIeqVHS6+dZ6x0Uk2VysQqKhohEJhfB8kLvv2j+LacP3qKkiFaCLCwf1zHD++j4G+DJ22Rbnc4tb1eb76tWVWVzfpdG0MXcPzfe66fz+mCFPQhunKOIEtiISiyAAC35fxZFxsVhzm9k1K8ys6hhFBoGHoYRqdBk2/ih20UTARIiyW6/My0z9ENjrN4b2HkdIWz984JS9cPs9dD+7nJz7yQZ77ymtcv7VIp9WlWe3IjaVVlm+tIrpRhAeJuEm+P4nr9bh14zqoYbY2t0ml4uw/sE+OzUzElxaW/pnjtltSyo8K8a0LMH/LgPiNX/6vU7Vm/Z/ncpmhZrUsXzh5jq3NMs1Wj1whQ99wluLWNplUBrtrs71ZQVN02kWH65fm0TQFU4mImBnhxIN3y5Nvnsc0wviOyq2ldXLZNHfd9zAHD86iK4KNtXU+/5nTLK3t0Gx2MM0wqDquK0AY9GybQLrMzo5BRyUVzdMq+iSiKfA1AtvHd10hbI2EUZBzeyT9fUN0aj6qKugFXbrdNVpBFT0cwWvVhKqGWN7aElI8L8czS3S3F0UoYnCzcYEbKze5tTzP/fce5vEn72F2bpYv/P5zaLomrl+7KbVAw7LAdiyuXa6QKSZotlqkM2k6vYCVxSKRiM65t05y7PhhOb1nf7y8s/v3//O//78vA2f/XAHx0V/5tbgixN9PRGPH3HZHXr92S6wVd7Ftj1Q6yerqBtV6lfGBMeySwo07yyxvrmG5Fpou8TwPjQhJo8Ds6F6+49lnxdZSiUajJ+2e5MmnH2Dv3kl6nQ5vvHSW6zcWaTbbSEUhEk0TT0QBFUXVCYcVbKeN44Bm6PQNFmiXBaIdoGqSVsmhVu5htz3cnofXVaETIpqIMTo6xkJrE13X8HyPAA9VU9E1VWDqaIYBlsedzUUWt28SMePg6/R6NhJBt+3y3ItvMX9jiR/4ge/igz/4LJ/+9Ge4dOsi6USabvftyv3JkRH2MsXQeB/b22W2NuuERAi/69IJXK6cvSm7tUDuOTg35bnB33/lhVd/8tEnH6l/K7z7pgempJRcPH/urymIv6sErnb61Hlx4dIN2u0uQwN5FEUyOTPCu599kvqazZmLZ7m5fgPfBxC4voem6Qz09XHv0fvE937fhzh4aI7Z0T1AII7cOyZkYItXXjolXn75HJsbFSzLQzU04qkCuhFB0TSEoqLqOooiUIROEAQMjRR4/ImHkKUkndUwgaOyUdyS+akoI7Mp4UsPRWjUdpv4Rptms8PaUplMro9YJIbiKRh6BE0JIVBQNIEvu+iGQBEGniNFEKiouolhhImYKSJGml4nYG15jbHxAqOT4ywuLlFvtlB4uxVFpVlHRWdkcIAn3/M4iqYhpSSZjVEq7VLergkcIbK5NMl0fLrT7lT+wd/4kVP/9Xc++e0PxOjg0JFmq/XzqWS8cPP6dblwZ53x8XH2zo6RzqSIJ6M8/NjdLF1b562TZyl211F1gefy9rdai2BoBoVCirHRQRE0TDYu22iOSbtZ4/Ktszz36htsbtZQRQRFDaEbBoquoWgGbydwVUw9gqa8fUw19Cie63Lg4DhTk1Po5RxyO4PfVaXTcxiYCdE/F0GLSiFQaDccGr0SWkhw+q1L6CJMNJRgYnScQj4Lro7vSFQd4vEIYTOJoSXQRUSYkRh+4KCpBoYeJRnLI11JvdFks7TB8bv2i5nZPeSyeeKxKI5jYTs2zWYH6WmkEnHue+QuWp0OXhAwPTdOOGSytryDaapM7RnTm63WTKXlnPr8F7+w+W0NxGc/+RmjVNr5p0LwhGO15fnzV8lk+jl4aA+ddhfPhaPH99Oo1SiVGxw+cYCpyRG6nR47pV1UTHQlgipC7JSq3Lxzg3AQEzMDh5m/dpXLq6c4ffUyvq8SCaUJR9OomkE8lcIww4RCKQwtRjyUYrwwRSE5iGFEUTUTy+lw14kpQn6KrVcNMsEw5UZH7DTXKExpDMzG8XxHKKrC7nqP0m6JvrEYJ9+4TLvhEngholqeXCbBgblxMrEcjXaTXreHlCZhIyN0PSJd10XXFVzfRVFVcoWY6Nk94QUuoagUUtoM9+XFY4+e4Jn3PMZjTz5AyNDZWCtSKTeF3XXQdMnUnlG2tyoYeohMKoNpmqxuLGOEhEykkulmq5X6a3/tr3399z75yW/qjbFvKhDPPvXU471e7x+GQ3rkjdfeQNeSHDt2FM+z6VmeGBrqQ8Whf2CAdCHBybfe4ot/8IcsLW0ipI6phdBEBE0JI6RCoT/DzL48nifYcm/w8PuPiWanS6PioalhNM1ACJDSBzQMLUZfdpTJsWk006BY22F9Z4VacxfdCHjymbup31GoXlEZjEzR6No0rV0xd0+fyM9GRLfdQwiF3bUem+s7ZEYUFuY3qOxa0tTigkCjVumieQaq9PGkgqqlcT0hFBFB1+NCBohQ2BS5Qlx8/4feJYyQZP7mOkEgRaVSZWlxnd3NKjvrW2K3uMbYxCjv+cB7GRkb4Oz5i2JtfRNV0RkazorJ6VFR3KgJTdXE6OQgtttjZfkOe/fNClXXJzzXW/rcF75w+dsSiF//lV9LeK79rw1NObq1uSmXV7bFgX2HyedSlEq7ZHMpkYxrYmrPDPVmlc9+5vd5+YXL9DoBuhpC12KoqoZpxlHQSKdjvO+7H+b28k3m165z6tpJhgf7xEd++q/QN5Bna2MXy/ZEIAN03aTQP8VAYQzTNGn2quzUK9iWgUoE3/fI5QwefeQoy281STZHyRlDotHtEAsZ9M3GGDgYxupaeK5kd92h07YhWcF1JFurDrFoRggCHNlju7pJubqNYRhkC3vwA1U0m2XanV3MsMIDDx3gb/2d76XdLPGZT76MZSlSoApNMUEKHNcDobK+WaTXqBKOmDz4xCPC97u8deaUaNU7wu367D00QzyVpFapEYmYhGMRilslFOmS78ubPcvp/6s/+ZNf+b1PfvKblgD7pgHxXe97/1PI4O9GI4Zx6uQ5MdQ/Ql9fnvWNTVzXZXQkw8j4kFCMEF/72ld4+bVzdGoqsXCSSDiGqoQJhTI4dhM/6PH403djGoJXXrrETqmG5yhiZ7tCfyHFe7/rKQ4dm2F7e5tSqSaSyQES8RS+b7FT2qRt14mEMmTCE4REhG6vwsRknP58misv75AW46TUPtHwamzXN8jtVSlMhXEdidOD7eUmO5tV7FCR0fEhlq61RcwskAhniUaitJwaLadD27KwHQdEIBy3QV+/xod/7Cm++3seY3Vxnt/57a+wvFKUhhFBRRfhUByEwA88PGmjhQwcz8O1umT7B8Tsnik211e5en2eqJYkHAqz7+heGrU69WoDRVfRdJ2N5TX27JmSeihS6HWtm5//g2/eKvFNAeKrX/yD0E5x558oqnLXxtoytiMZGRwkGg2zvLLK0HA/maTB6NSkWF5Z5eLFy1y8sIAmdBShkUoOi8BX0fUojtPikSfuZmyowB9+7RTtRgBSx9Bjotf1cJ020ajOvkNzPPDQcdKpDDulKhsby9hdG1UYxMM58uEJEZMREZaekEFX7D3WJ3rNnmjNR0RIyZCLZsWuVWelcZvCfhgYy9BrOQipUt5qUS23aXlbHL5njqUrVaKij2SogIKO54NQo7iBQrNVQqgV8eTTh/jwh59h//4xrl08x8svX+DNN69JAomqhlGEKcJmFM/38Pw2jmcxONgnAj8gFDZxfcTM3Bx2t83ly7doVHpEtSixTJhcPsX66haZTIJEMoltucLqdRmdGDdqtabxD//hP/jyb/7Wb35TIpjflJY5G+vrD3R7vafy+Zwsl2pEwgnyhTy3b9/BcR3yuSS21cZzLbqdlqjXHAyShLQ4qmrS7XalFAq9bpN9c3Pcc3A/b7xyjtX1IrqukYimhaFH0FSDS1cWuXNrmdeeewPf9vnOZ+/nIz/xlHjy6btEKBwlpGaJiT5SIsW+fD/juQyJWJThsX66DQtFqLI/lqHSbshGu0lPLdNyqlg9G8e1cNwO/dNhFDPAaqqoCvQPxYgoChPpPFEtRVTLEzP7ScRyHLtrQvz0X38/H/rBZ5ieHeX06y+xcHuFc2dXkJ6GoUYwtCiKostWuy4lSKGYMvCEbJTbMiJUfNcWVquK7bjk+woM9PXJrmWzsb7LwtVFdAP8wGNteZ1MJiXSmQwbGzt4rhtYvc7Dt27cfPqb4eM3BYiPf/zjRqVa/8FcLpvZXFuVpVKbub0HKO/UMMwoJ07czfZmEcM00EwDXY/Qa/kYIoymaoCPZdfwvS6xaIgnn76X+Rt3WFgsogodVdEIR00UoWPoYWxL8tbJq5S3y7z5h6eQisLd9x3k+7//UX7yp59lz4FBImZUxMwQRswglEhQGE4Si6s4tkU2kyKqpOk5Pcpynl3/Nq5v02g02a2XaNk1wlmfwZkIiUSCwHNJFUKohkIoKRgbzxKPxUmmdfG+D+wVf+XHH+XhR+8hV8jz5gunKG6Vmb+1xdbmNpFQikRslJAeJ2SGMUI6ftBGEW+fQBrNHq5vEEuk6Csk8Xs1nHaNWDQqhAKrxTXWFrZZu7PFzNw0oVBElHcqFAbyeBJx7doNOTBYiDUbje/74me/EPm2AOL2zfm9iUTiiYihyNWlVTLpHJ1Gk27PIpmMEzFNFm+t0GpbdHsB0UQW3dBA8EcBJIGqqnhel2P3TtHr1Dh58gaGiBEJJZHCpNMLpG5EZDw2ILPJUXlncVtevjYvHc/l1edO0m5bjE6McuLEDB/68FFOvCuHGu+iRqDSrUo12sD3HOm7mhw7mKFOhRXnMpVgibBhEo9EcAMHy7Vo2XXaXpXBPWEiEZO15XXS/TqEAhxV0JF1sefekPjgj07y+JNTjE+OkkgnOfXSW2ysbdOxBJcvLcuwGZWRUJLBgVmGBicJR8II5e2iHlNPoisRur0e61s10vkRhkdHUawG3WoDzwvQdEHbrnNn6W0oUpmkSOcyNJttum2LodEhNrc2cR0nGBgcuO/2nduH3nEgbl6+qO6dnfmeeNgc2NzYkOFomkwmR6/XQVNVUqkEjd0O9ZrF9k6L3XKDfCHH2PiwEAJkELx9fFRDpHNxZuf6OPnmZdHqeJh6mEgoi64kkK5KLj7GWN8BcolRNBHhwsVbbOzsyHK1xHN/8ByN3QZ9QwNiZDQvDh5LcPypCFVuc37+Fcy4K3sdh0ajS0WbZ0u7zHz7PFbQxhceHatNx+4htIBOr0mpVAYlQDoaWxsVUnmFldopGto8s/dJjj8U58ChUab37CGejPPKHz7H+to6QodTp+dlrdolkx6kv3+YTCpJf3+/EKhCVaIYZhYIoQgTRTPo2i0GhwfZf/Rueo5CqdKh2W5gOR0UoVBvNSmut/l/VgbXcXFdl7AJo2ODYme7jCqUvkw681Of+K3/lnpHgTh/7tL7XMv6yXJ5V0nlCmRyBR569ATDQzk67Q6hUFgsz++I1a0tFEXDtmymJie4976jhOOGkDIQGiZ48NiTJ9ha2xY3ri/iYwtFC5NKTJFJzpE2BhnNj5JNpSDQCGkRXCvg/MVr+MJjt1LlxS+8zObyFqFIhGwmRy4f5cA9SR59zyRDw3kapR7hqEpxd4Od1iqBtGi5FWzZRosF9Kw2nW4by7LotLq02i1yqTydOsJxe+LQiQz3Pp1l/7E+Bgb6yGb6sJoWrz//dRbuXMPyHG7cus3S4jaGEcGTEIpFaDZrYre0SzJeIGTEhKlHMSN5FGGgKSEOHNrHwYN7UFWdK1dv0+za1GotNMVEU0NSVQwqpS5rt4skUknpep4s9GV513ueZHrPDIYZol5rCM9yvtfqWT/95S9+8U91UPiGgTh3+uykqqr/ZHl9MyfCETk1O8f9D54QmWxCXLl8S7S7XayOLxfm1+TG1rYoFrdEs1bGtno8+PADPPHUfaiKiq4aYmRoiFQ4Km5d3kDHxDRiUlEMXMtBuBq5/mEK41FqnQo9r4NhJElHR9lcrXB7YUkGQSBL23X56pdPyU67JwfHRsgVBhkdn5R9A2lc36JWsjE1A1VD1Ot1EdOjQkMT4bjK3N2DeHSxbAvPDeh2LWrVMrhStIoeCzfvUOiLiz1zU2JgYED2Dw6iqipv/MFrXLu4AoTp9rqcPnNFqmqMSDSF67l0rDbRVJROp4Uq4oS0JIHTw7VqBIFDJhvjhz783YxNjnLh9Fm2tzbY2CzRbb5d6RXIQLi+xXZpk807RVZvLxOOhHj1+ddxej5z+/aRy2VFKGxKy3GMZrv7E7qqHv7TAPEN0/TuZ5/5vspu5UdGJ8fF5PQEuo+wuz3hBy6vvPw6EzOjtBs2V87fYrtSFtGoIJ/WsSyHfUePcejIQTrdLitLaxw9PifKO7usLBZR0Ykl4wyO5mg1bcxQhNn9o0jfZXl1TSq6STo9KnDFH13c3WFgMIFOhF7DplhcpG8kTSSSFO1aT7iWLar1sug2oLZTx7OEqG9LgkDS7lWYPJwS7/vQY2xv7VCrtFE1get67G5VRKPk4AU9kkMqc3PTJOIJpBRCUeG1P3idhWsrWBKEJjl79qbcXO0RDw+Rz48hVLBdG4WAvgGTVtMWvY6FF/SEHzSZ3dfP3/jff4R3v+8psTi/yCvPvUi9VuPUmRtIx0DXDSQ+yADhqQihEomp9I/kmb+1IPoHskTDYTzHldlsivxgQfYsK+l5Xumzn//cK3+mQHz0Vz+qmab614PAO5rPxOXKlVti5eI6y8ubIp6NUKnusP/wHGu3t7h+ZYmm3WC3ViYV1USvWcdt19hzYB+PP/MY+cEkzXqL+Tt3CETA1OwYJx48JFYW12l2O/QNZ5ju20e96NBs2STjeUJGmMBySIYz2J4nFMMS/fm8cC0pyuUSqyu3mNk/g66GhSoMdFXHcjpi5c66qKz74IVRNR3faPHo+/ex9+A09VqVzbUKmjBEc8cSVhOqrRrhfpvZfeP05wcZGBolnISvfvoLLFxYl8LQCSV06rU6l8/tYCoZDC1JNjuIqqt4noMQYQYGwjzw6Bj9w1Gx9/AI7/6uh8WP/uQHxfjkkHjzlVfk2dfP4NieePGVi1TLHTRVw5ceQkjiRpbRzD56vR6Do3kxc2BUWFaXwcE+Fudvs3R9nmqpRKE/LyLxuFqvNSLPPvXMV778ta9+Q9HLb6geotmo9ueyscNhU2NrfUNcvLhEab3D6NQQ7VaHvr4Mrm2zs7VD12ojhEer0+PVMzd58sEkN8+cp7xeZO6u+7jvxAHuufsAH2i8i1q1KotrRfGlz74i11bL9A2PEIuFWFnbodnqEQ31YRo6jcYmhVwf+XSehXWVtfVbDA1sE5JpwGB7o81nP/E5vusHPkjfWJZ6p0okEUaNaHR7NgQKnttl+u4C+YGkrFaqqFpANKaLtVtFPFsghIoelQxOZjG0BH2FUaIxkxf/8Hnmr+zIqJmi57cxHZ9L55aQrsbEwAy1Tg/HtYkkU7iKS+BpXLi8zm5liftO7JGTe6aFGQlz5tRJNtZX8CyXnY0662tF2a55IhUaQEoPR7ZwsPFEBzOi0uoJdjbbOJZHKpMCFDzHlwsLayi6RjiVYHB0WGYyqYni1vYU8A0V5X5DQIjAf/r82bNTMvCCfK5AvekQjSeF67k0Wg10M4RtSbG0uCGbdhVFEUTUKNVSTz7/0mVx19E9jDkhtqqniSrnpCo1hKGyWd7i3PmbcnOjTTScx9Ah8AWlWhHLccmmRvB9l0goyejYILKnMJAcobK1Kt88e4bjBw4grSimHubW5S2+qHyRZ77rCQbGkuw2I/SP51m5eZNH3r2Py9cukiwIqQhBIpURtVqTQLVouCXmZt4OjI3sSZLMjDC3f5ZIVOGFL32FV16/LEUQxleb9OwiW7d32NnUGcruYaQwxrgRZrVZhpiC6kVw7R6BFMzP17g9/3VSqYjM5XPCCxw6vRa13Sbl7Qb333eUA3tzLM9XCBQPEQQ4ThcvsFnevYTd80mUDMrFKolknHa7TbXWFLmhCbld2qVneVw8e07qhplIpDIPSynf+EZK7f7EQHz8N387dOfOwjPpbCESCoWC7c0tjtw9R9gMsbGxSavVIBaNsLVaoVbvCE86GIouNVVHEyaeJeQrr10iFr/BzMQwcSPK9nabnuNTbTUBjUQsj2oYGLEojaZFrdkhER0kGomLbrsto5EQJiGkVEhE44wO9qFnw5jJELbuIC2DwIbLF29QbRV517ufwIwYJLIhJg5mGJyMcN/T3ys9t4du6pimQTgcZnJmiLvuO8LmUonwVY/coImug+c1eeGrL3Lu0i08qdJqltHjCcyISjiaYWo2QSE8ImRgMJjqlzXLpVQpIz1J4DpI1yce7SdkDLK5fpuNlVXp0cPxOygomKpJMpNhbu84m2uvU2mU8aQFUpGGGsX1PJzAptaoiWqpwfTAIM1aC9eHmblJkSnk8H1JIpWRiWRSX11Zf/b3fvvjvwHsfMuBWFvbGEumMscGh/qkGQpTLlXwZI+2ZWGEJbulEonpWSrbW9i2j6bpSBmgqipCgC5MIkYSx+oQDSdpVHusb1Terko2NcLhEKqhYsbDhMJp6o0eumbiuQ7tRotQSBO5fIL+wSj9E1Ei/SmEMYBl9ygWi9yeX6RDB1X6tFotLl4qkslluO+h+zB1ncefvJ+QqUkzZLJ0e5E7t5eoV2tUKk3iiTgjE+McvncvmcEYjXqTyZkpdjbX+fLXnifQDDLZFLGkQadlMTI8zt33zJAv5EUy0cf2Spvyqi0GtSiNOyUsy5e+66OKMLoapdBXwPMUyrurBI5H3MxBIDE0A9cThONIX+mIaDiJJEbHqRL44PkeoVAMx/Gk1fSIx5NiY3WLaDSCED6ZVJjNzTUOHNpLLB6Xtu3ur1Qrx4GvfkuB+Nxnv2KUt1Y/oKnB4PUrl6WqGszumeP8mTNkcjnCYYNSqYMmdLptB88LAB9F1UAo+H6AqRsoUiUSCzM+M8at8xvEwnFcaaNFTHTDxJc2QnPw7R6a4pMfTpMvJJmdy3Lk3hkCv019d5teZ5vVqyUajTYCVUg3RDbYh+8VaXtLaGFFSkcRF85dxHV6HL3rXjy3y7lL8+Ly6VVZ3fCJR5Mim+9y68oOlmORHjzFsQdnuefho0xMjnPuzFkunDtP2+6ST0WlikEqNEIykqUvlWFnrcWdWxdJZiJkMmmS42G+49FxHmv0y43VErdvFVlfrbOxUaZS3iEUihGJ5ISmGwCSIEA6NosLG/QNhQhFod3skYoWUBRFdN0mjmdJIQVdO6BZs4R0JN1Ol0I+gRL43Lh6nbHpMSo7JbFwa14eOno0oarGs7/5nz/68o/99Z/ofUuA+OivfFTvNis/Ho2F/16zUTeO33Ov1BSNnZ0dDh45zIUzpzFDOqOjwyhCodd2AYEiVEJGlEw2TX23hyJ1EAqB8NjYKtLpOUSicVo9CYEgEgmTzieZ2TvO7OQkg0N99A2kqOyUKW3XefVrr7C1vE1IROnvKzA4McvcTIZQ1CSVzdAsddlcKrG6OM3iznXRkjdQVJOp6Rk8q83tq5t8/TM3GM/cw/seu4/BkYL0aIqpcJ2N9V3Wiwu8+qmb1KtNTjx6mGwmg2FEiUcL0rCHmRs7wvBYH6n+CBPTw9RLNq7dlRubRbGxWKZUXsByz9E/0E8+n+e+h2b4wA/1U600uXrxttjc2GF52WGnqNBuOshAomohGpUupc0Gph6W0BVdu0HPb9JxKygK4u0Ti0Kr2aVeaVMoFCiXSpR3JKPj4wwPDxOLhbh/eIDLl6+CVD9cyPdvvvbca7/08FMPd/+4Pv+xdh2f/Nhn4slE5H/b2d78PyQynUplgvNnLhONmmJ27yx2z5ZSBrz+6ssinckxPjjDF373Da4uXqXrlaWmGhiGgXR1okYBIRWiWQfDFLR2fPoHBhmczDN7YII9+ybJ5bN4jsv24hayY2DXdWo7joxE8zSbHRy3zfjkkJg+0k9yMEzXbmDZHWFGDHqtHn47TG/TZLtcY77yMrMHUwwOFrh89jp3LlrMxp6QD7/nGOGMjhM4xHK+KF622V7s0WnYbG+WOb/+ZXL7bT744adpNTpcOL0oc9oejh6fI5y3wbBIJBJYdYOQaqAoGmvrO2wXN3C9Lgoh6ls+XlcyOJEmXtCw/I5IFWLE0gaNRpfNjRY3Li6xcPU2xeIWsbhGq92l1ewilABbtggCD9OI0rN6mFqYPWN7ePJ999J2SywuLHHi/vuYnJwAfNr1FpvrRbn32BylUlm4jt9NxJK/raj6v/ngD33wj9WI5H8KxC/+wv89mctm/1E4pH0fBBGr43DmpTuIbpRqvURuRuOxZx5EUQSNWpXz5y/KmJoTL3z5Lea3rmEYJtKTUgJCmiQj/eTyGcZnC2J23wRDgwVGxguETZN2vY3T8VD8hFR6cRJmiqSRAk/DkZ60fA+EQI9BOCNFvKCBHlCr1XFdm8CXuF0pnKpGr6Rye/MqhYM2heE0pa0SH/25r5IPjnNs9Cke/dCE9MJVrp1bY3GhiGv5YmAwx759s9w8U+K1i19gx77FBz9yPweP7WVrq8TmVVsembuX/JiJZr5dx4A0CTyVUNhED0lajQatZhPPVYhoKXQ3RtDTMVRJoNqibbVpWTUCs40e1wjFDGzHol5rsrq0xdUr8ywvrrO9sy5b3Qa6EhUykCiqhuNZTPRNceyuvcT6fAYG+9i/fz+aqnLz9CrLl5ugIUv2Ck++/27MsILnB0E6nfnKTnH3H//oR37sxjf8yfjal74m/MC62/H8n9tYW30gOT4unK4nt+Ydcc++p5nbN4mKwktfu8C5P1zi7neN4nseew/sFZuLJZpuGcezCZkREpkEI+MD7D+4jz17ptkzNy0UJI7j0W13pdsJ0B1TjA+PksqmiIRjOA2Jb0ucnoeUAqHpBC5IX0PqAZZl0yp5SDUgcExUoWPoKviB3N5oima1w53NW6x5JR7NPsKNy6tSWDlCqYgI5yUvv3COpc3rGG6cSqXObqUu52/eFo3WLoXUFDE9Jtt2Qbzx0iWm50bZKq4xf6dGITpFKDpMOBXC91U0TSLxhNfzUB2koYcZHEniORKBhq7qSBdcKxBmJMZIKotqTuA4Ns1Km8p2ncBpEQsFzO0d5cjde9BNg+WVFW7dXODSuZtyY31LNOoNbLdNo1shUD1m5vagCiCAiy9tkEvu4UM/uZee1RJ/8PFX5FtfXmPPvSkm9w4pq2ur3xmPJYe++gdf/Puy133tPd///f/Drnf/3RXiV/7Tf+4b6M9/r+O5f317uzg1OTUlK1sNzv1hUTz5xHvF0YdGuXNzlbHpEVobAZ/+5Zdoxy9yz9PTlBtVdE1la7NIudrk6NFjjI2NyEQiBp6kV/WwW0KEzRSpTEbmh9JkBkIIqRI4Ab7r49sB0g+QvkAogoAApyMJPFUqJtR3W6AKYZg6Vtcj8APMkIJiKMJzXXY2a9SbJdrKGrvVJdLZvPzKp06yerNJNt0nnnz4O3jl9Etya3eJmJ6l0+qg+VFCSgzTNHjv+9/H1TNn2a5tUeYWP/53n0WqUvi2zmB6FlyTZC4lY8mI0E2BUEFVBdKVUnoQiZkYuobTlghfQTd1VF0BDVQNNE28fW9VFeApyI6CbbvU6lXq3QqdXhPL6WJGVdSQIjq9Lmvr61w4f5l4NMrU9BhWu8O+fXs5/+UV0uIQ7/mxE2jpDjcuLeD2wty6sizn5y9z8LE8k3ODbG5sKql0Zi0ejf3XZqP1Wx/6Kz9S/J8C8eqLr4Qt23oa/L9bqZbvsm3bGB0bl5fPXuH6iyWxb+hZ4vEwW40bvHHuaxzc96yYHT5Ka63JcutNRk/A0fuPYGga+XwGBFhdSbflS8MIEQ3FMJUoijREOBLCbgTScz20sEIkqaNKCGyJEBJVUxCqgjDAcVycriQQEs9z6dQtzIhKNG3S2ArQTAXdDPC1npCGC4qLFC7lnS267a6UAfz+f32F25eLpAt5cWT6XZy+dFLuuku07TJOzyUZjBEOssS1fo4dP4ZLifXSHbxYmR/8W4+SG8iLaCyOqmiE9DDNapdoNIFhRvElUlEUVCHwHA/H8iAQGNKks/r2ba/MTIhwVsfp+G//rZE4ro9QBUqggKcgVIEagkBKel2bdreJVFzR6bRwfZtMIU4oYlLc3MZ1XRYub7B5UvLYA8/guja//+ovce7qOZ584AdIGQOEREReWnme/Y/mePiJe1m8syiCAC+Xy5+KRiM/rxnmyw8/9kjnf/jJeOPVVz5gmsb/pRnqdLvd8lVVC3a2dsT107dxKzlO73yNpDqIa4WIO3up3bE5OX8BT9RQM018IrTqDTRVYX15GdeR+JV+/HIK6XUhqOE5Dl2nDaqCtAwReOD67tt5V8/HdSwURcH3A6kohkiEsrLaK1LtFYkoGSEDKXtqkbAZou028F0Ih6Jo4S7RgsfY3kHCCZVWq06n1SObyeC6HkIqYkDbi2xG8FaT7FEfo5856mKLcEaQ8cbR7SRjo/1oEm5sbdLtOSIUl9y6dpX4VgJV0ygWt5kYH8f3JWsL22xdlyhEsf0Wjt8WIS0iFQlh0UdUKVCur2BqIUbys6D90eVlLYQqNLpOT9g0QXUlmkRTDHRDB6mgBJpIRZJS1VTp4Ak31sQYmpdGWBKNh4XrugRak11/m9/55CohmaNYUkj7c/TWDFr+tvRlD8cSnHv9CnrIRQhFbqxvKPlC30PhUGRcIH4W+JX/IRAXzp//kpDSVlXx0/m+wr2u7+vFjQ0KhX78Vht/qYAkzNTEHAcOf4BESufVF85wc6WOKyRvvvYazz33dTLpDEND/QyPDBML+2jZDmongb0bwW8adIsG1d02sUiITDqL3ehiOy4+Hr2uQ+AFBIEqfFvIWmBjE2aj20aVPVL6CE3hg1ql5mxT99YRQiekR/GVtvTN18mPRsXgRIJoLCwvX7hMLpelY6nUOxrdjs1Qos7RPXeJdn1c3tq+yehEnEfvOUx93RXTx1NsXG7Ina0NGm4bvweVSpOLV64QCoVRVY03XznLxmIVvxbDJIMlmyhSoAmTiBrHUA2ymk7P36Dr1pkI300gfQSSeCyKIgIU1SUcDyN1AWgoioanSdpeDzvoCjPmIPs8EhM6jtmQrlkWnWaFnVvbLC+tyEq1RliPEa8eIlodE6ncIHff9SxGRCHTb/Lam+coNdeQ4TaxjOTsyTMoqkYsHmdz7eJZKfkvkUjkK/+fm8rPfuVLDeAzP/XhH3+127V+TNO0nx4YHB4q7WwHuaGC1AxFpJs56pUKKC2stsZQZhAvvEtvdJuVkk694bC+usnt+VUZKKcp9KcZ7C8wPjFJ/9wQKT1Lv5NGqU8SUTOE9AjVWy6tHRdF0YhGFQKBDMcNnJ5g546D11MYSo7RaFdlWEvTY4C6tU46MskOl2n7JQIkupak1m1z4/K6vL0kSGQFMzMjDA4OMp7r41qjRmm3TGzIZfx4lM07gaAUkqlEmqm7UvCIT6to0a674tj+Q+RKfdwJvUb/cJxqo8KlyzfpNDwa2zaaDNFnDiEU0KUqCtqMjDMkfbpERISUNkTF32Qw9wRDob1oQUB+JEw8EUMIgR736LR70urZxDIx4v0GlUYDy6yi91fwE7vUnW2xUS3KtdVFsbFRpFJq4fQcDA0QAUbeIDLVQjE6UtWEMMIuw3Npbl1dxIgFDExKKtKmZ7vEoglFN8Mdx7Z/wzTD/+Fjn/vU2h/7lPGrv/0bpZ/5Zz/zczevXD5n6sa/SsSTx3drJfRwg5q7xaB2PztLTSzLZql1Dmf8Jq3OFqFwiIHBPpYWtmSp1KLZbbG0soGmKMSi50mnkmSzSUYGB5gYG2dsZIxYOI15PEdfO09CSRFRTeyKSq/po0sf0wSv65HR8yRSGVQlDEaWnj2I52rorqTpL8pe0KLm7IioHkEXBo1unYbaolAYwPM9EUt77HqLDOXHUO2Aa9eX0UIhJmbGGJ5JYk6C60l6uzb6eMDazTJLrXnyRwTdTod0Jku75WLvGIyEDmMoKmEtTiAtwnpChkSaPmZIKhmiMoSiaEwYBzHNOJ7vEsvqhMIaQQcGD2pk74G2LdhcbuGENqknKlTLm2xWNthZKLFdKrO1VaZY3KbebCADhcBXCek6o0MFJqaGEFpAuXub5FhT+NKguBWnI3Ypd5aohW7Q9lZp9RroGIqhhRccR/6sacY+9Vuf+tX/YfTyfxqH+Ks/9GOTwL/0AucDtfquJgOfkJohZPdj+12hJJugu4RDIXbLFbm8tIGhxShu1Km0yqBIhFQRUgMpkCIQpmaSSeRkKhcmFo2IkbERpqbH5cjwgIioMdJmv7TLGltXLGJKHmtbodO1WKsustVcxJIdBqJ76QsPI1WXSntNqrqOK23RsWs0vArb1jJNfYXxuSwTk4NicnoKtZuhv3M37bLK/M0igWLJgcEc+46NsO9EThhxhVazzc5SB0drcubK6+h9dVZXVtlYL7G+0ECtpBnt2we+j2YlyUb7ZCaeRfFDGN4Aq91LrLTPk1T7mYofJBPqZ3iygBKz2a4WSU1B7mCPrrZLrV2l3emKjdVtubywSnmnSrNuiXK9RttuIGUAAqkqKgoKQSBIRpJMTQ1j0yEWUxgdGRC1Wp1EIkuoO4zqmbLFKl64jeO79BX6pNcLXkeq/+DXPvHRM/+zDOgfK1L5Ez/442ndUP92s1X7W75vRWXg09/XLwKkWFsvMjQ4TKm4zdr6Fpl0RhYK/Zx6/Sqbu5v4uBAINCLoiokUEhEohCMRpPJHbQE1lXgsSiadJpNKMTczxchoH1pIkE72oXRCVJYcNte2KRZ3cB0N23VxvR4HB08gbYEb9FA1ha3KNj23S83ZZsO6jK3vMjY1wP333SUOHDyM6GZ48ZM3sDYiRNUkU/sHuf/x4yjSITNhUm3WOH/yCsNHQcQ6nD9/ictXrnPx4jxhO8doZA/9qVEiSlJGoil6TpdsyiAZSVEquay0r6HogoHCMOGQQv9IhNE9GdG269JSWuxW2myXK2ztbLJd3KZR7dFstmlbDeLhqIioGZrtFp6wZCB9AuGiKRqK0HA9T/RnBjhx/yHZ9Vusby5haKqYHB+hXm/QP9AnBwZHWV5ZpNVqoyuGzOcKnyJQ/+F/+Z1fXf/jeP3HTpj/1Q//NdPqNv6WYar/0PPdWGlnm5AZEYlEVli9HuXdMtFYjHA4zJ65Wb7+hbfk7aUlbL+FQEdXo1JIRXiBjSYMIlGTVDJKpdSia7elFIFQMEEomJpOIh4jmtAZ7BtkZGiASNgkFguJWDglo6F+mtU269vLRNQUEacft+bhq3UacptG02W7tkNmTKEb1HD8Lvc/cDfpdEp0Wh06NQV/ZZA+7zAVe4ODJ0aIGBH0uODG0nm8eAkZaiFFQNcKWFi4Q73aJKKlaZcsknpOzs5M4VsafilGLKeQHBaUWlVEyCWbSxNJmLStLu1GV9RKTXZKWxS3y7JV86i36zSdCn7w9k0xRVGQQtKXTwo1CFGv9XClJRWhg+IBLkJVsayemBya5dEn7pJbuxtUazs0222i4ZCYnhqnuF2UyWQSwwxLUw97Ts/5eDgc/ce//Du/9sdOg/+JKih+4kM/Hqo3y7+QzaZ+Kp1O4FqI3XKd1Y1VHnjkXlzbYWlpk4cevp/nvnBSXjo/T8vdRVdDb6e3MQl8FyQkkmGmpkZZX6jIptXA9nsCVAw1DEIiBNhOD40oqqKi6gHJREwMDfYRS5jk+uOMjg0SikZkr2PjdiV2z2Fjc/Xty719eXLZAlL4jE7lWV9fY37htkgmYyRiMUYGR6ATp1LucOieWXY3azJQbDAtSrtFypVdUW+2iITj3HviBDeu3CCf68N2XdqttqyWd5GOwujAFHocQgloNDp0Gm1K23V2tutUyha1ekt0e01stytDehRTjeAFLk7QwRcermtj6CZCKOzfPyJ6HZ/VlSoQSAE4tNFUFcu2CKkx5qb28t4PPsS5S2eJRA0KhZy4fOkyYdNkemYS0zTlbqkmms3u5zVF+8jvfP4TlT+Jx3+i9PdHP/Eb1rsfe/IrlUr1R+6563AkZJjsVsscvecIttXDc3w5Nj4sVFVQKGQxVJO4kabnNACFkBZ9uyWxGiJswtBQlvpmW3RsVQqhghAoioIQCpGIScg0cSyfwA/wHUltty3bNR+hgqYjEvE7xJOm0MKBNCIKkahBOp1mbuoIiUiaaDzC4FiSK9cucu7MBUqlMpVWk7uOHUAIiW156IZOEB5go3Wd1bVVQoYJKJy9cE2apikikTB9/QXuf+BeIkYSP5CsrCzj+TZ3lhapr1YIAqjutikXmwjPxO75dHpdFKnhSx/QZUTPkkolURSPVsfFcxV8X6ApIQgUDEMnHk1SKETZ2bSkIrS3k1uui1BUDMUkqqXoK+SIJHQKfWm6nRZ2tyMffvQB8cpLr8tyqcRAfz/F7R1PCPVrX3juy38iGOAbKLJ933ue0Xs9+wP1Rjvpe5JwLEr/QD+1SotO0yIWjyKQ+I5g8fYaHbeKokt0xZCqDBHWE4TCceHYHabnRpFtg2qtK6Qq327To6gYqkkmmqcvOYnrBLhYqLr+9kqhCVTUt6uvbOjUHbG+sSE6TlPs37+XPTMHuOfECcZnRkikVdq9Ks9//UXW17ao1hqUqw0xNjrGjWuLGKZGKGTgOD2q1ZrYrTS4cXOJeCTD/M01mo02lmWLcnmb8ckRZqb3ovm6zGf7yMTyOJbDtRs3uXD2NlZVEngKqqrj2WCoYVRFQVFUEdWyIhqLk+tPoIek9AMHGWhCCTRM9e2Ou5GwTiweZW7/DEu3tnFdH9ttI4WH7/tICXEzLfYemBSZgTC7lV16PRffA03TiERj1CtVaVuOcAI6YxPjv3b63JnlP6m/f+KKqUQ8vjEw0Hfd9YLRwA3kzPQUEsnU9DQLN27R7fbQVOgbzZHLFWhvVVBUTepqBENEpPQd0evZb/ee1BLs3TdOccMipHSwvA7SDwjpUdQgQjrcDxkDr24TaCDQpSIlOorQRRjTjOBYbQLd5fEnj/LQQw+KXCYvE+moGBjNyqsX13j1pTfxfchmMzSbDnElzKVTK3TaXVLJJNPTwwwN9aOqmmxUffriCcorkonsAepWkXBKkal4Slw8exmtF5GPPv44vgiErhr43nGZSIf4TP0lFDeKEVWwLAshQ0RDOVrdKjKQJEReRjIBg0Mp1tc6REJhFFej59u4QY9QKMTAYAZVE0ztGSOaOE/PtlCEIGomUTRFtFstmYgliKdiNNt1kcqkZDJVYGpyjFvX5+kr9MlOs4URCouhbP5GJpu59if19htaIV5+403nwRP3y0Qq/tTk5ISRyWa5dfkapqHS6/aYmBqj1WwxPDFMaaVJvdLCcjsgNGl7XeF7NroSE7oaxdQUwrrJwsIivrRQFEGhkGN6zziDkwXCGZd4WsP1AmzbIxJNEg4lCClhEdYTFLJDuJ7F8ERKPPsdT5DL9klTVxkcLYhb16/y4lffZGe7SbVSRUoFu6mSSWaFsAxMP0G11WBwJM2+Aweo17s47Qh3HXyIkBqhL9mHpofoBVVSiTSqF6e21kV4MHFwUGg6hCJhkcrFhRSaWF+tiHQqjecKxkYnhannhC984YqelIpN/3CKiBGj1WwJ3TBFp+mjCBVHdpBal8nZIbKFLPfcf1xcu3lNrK4vC0MP4/kevh8ITepifHCKex7bJ1vdMuMTE+yW6rg9h91ihXQ6KQaG+8nm847j2D/3r3/+Z1/7MwEC4N3PvkdtNZsfTKcS8b6BAVqVJvl8XvYNDbL/8D5WFtfIFfL02h7LC+vYQQfXd4VlddGkQUhPi8CT2FaTkOajmSZH793HgSMTfO+PPi2e/I67SedUrN4ult0iCFQsSyUIfKEqqgjraeJmH1a3QzgKT777CKPDk/QNDDO+Z4ibVy7w9S98jU7bxvclmqHTbjqoUmV4PCSUIIawo7LVbqGFVaZnR2nWXArJKaKROChdwrqCTpqlrTukciFkVwOpUqvtYrl1Dt5zUERCMVzXRzVU7txep1psi0RkQsQjg7Q7HTzZQeLS318gGUuysVomUBzGZwr4gU9ldxdfOoRjgkOHZ3jmO59mdu8UmUxYbG0VKZcrBC4oUhVxI8uePfvknmN9FDdWOXLsKBomuXQe0wyT70/LdDaOlLJnGPp/ef6ll1a+EW+/oTL8TrfrRSLhQFUVKYQkEo9z6q2LvP+HvptoPI7jOlR364xPD5FLFtAsjc3dJeJmBk0xcbwuqgwL25eMzozxoUfuk6XmCs1uhb7BGF/8/Of5+pdO0tz1ycZH0DRDJDNpWW2WQAg8xSVQfbpOm4NHMszO7SFf6CMchRsXznHqpdNoxNEJWC8tEsmEyWX6IOqia47sNQRdu4MhI2yvNKhWm+SSo/Snptna2UCLKIggSr9IMFaZpn8A1ubLhESIQGjcujpPOBKRd9/3oMjl8oz3XB565Dhf/OSrGEaSerNFu7eNHVSlrplk0jlqu3V2a2WcoEvPq/PAw8fRwz4T06PM7h1jcnqURCJBPpdn37498m//nZ/g3LmrXLkwz+3r64T9JAPjObzAZnenjm95jI4Oi0/81udkeiDFyJ4jBK5Du9MNbMv+hl8Q/oZWiANzc8hAfodn+8OpdCZI59IikYoxNJin0+lw8vXTOLbH3N4ZVm9vU9ltCNvtkognQfGF5VpE46b40Z/6AO/94BPy3IXXeeGlF3jsmUdYuLnAr//6p2iVNKJaXoyOzIhwOCEjqTiO28WyOrieheV1iGeFeO/3PMDYxDDDE3muX7jMyZfO0u36eI7E9nvstraJJaMMD4zQqyrEzQL2dgTbdWVES4h6s0IiGebgzAkCT6HjVqXULOJmUth1B1dtkigoLG+ukEgnkL5AU3S2Vss4PcneIzPCMFTMsE6pXOLO8jIeXTy6BHQp9OUYGEpT3KhRb9dwPYdypUQ4ApquUCnV8C2P4soquztFNtZXWLxzm7Onz7CwsMDOTolWvSvy+Tz77hoUlUpZ3Lq5TCadJF9IYwc2k7MjDA/3i+tXbyrVSm2127N+5eSZU/VvxNtv6LLvj/3s9+/aPfvF8ycve5fPXZaq4snj9xxku7jD7m6VVrNLcXMbw1TZe2QCfEHUzIhGqyEarTqoXfHos0e5+6F9nDr1Kl/+wvOY4SRCqnzpMy/S2PXRdZ1QOIqiCA4cnSSRiBOJJBFC4Lk2nmzxxHuOMz4xKAr9GS6dvMS5Ny/Tajl0bYuWV+PO5jKXrt2ma7kMjPVhhgSqZZCNFPB9X6iGhiHTJLUxUvEcjmeD7gsjbJCMJei2Wyi6Rygc5s7yKpdvXcYSHRRDx/dVFq+v8cqX3pC6rpLPJ3j82bsw4xbNdoler03IjFHoj7O7W8PxQNPCqKohFKFTrXZJpONcv3aba5eXuXzuDrvFJjulClevXOfM2Ru8+to57tzewvcUObW/X45O5NhaL+N5urBcn9X1dfYfnCJsqLz5ypucfP0k0gteSGbSa9+Ir98wEPf2vUv6bvB7mUxm5dq1W1y7ck2++epbXLp0HSklH/rR7yeejFHcLLL38ATpTBxVRAgZKVRFZ+7gNB/44fexsrooz568QGnTFv19A2J5YVUsLmwS0bOowsR1LVnerchmewdV6SJ9hUgojuN0OHhwmkceuEuODA9y9dw1zr55STTbXTAl5XqFUyevce38Fl7LpFXrEI1FRW44Kvr6UsSiKXTVoOvUiZppVCWCrmkEwkVVFSJ6XESVJAjJngMTWJaL3VJYXapw6tQVVovruLpFL2hy69pN3nrlpIwlI8zsGeOZ9z6A5bbRdFVmcwlsp0dxvYnvKOCDCBRpqCF6PYfCQIaxyVE0TeXCzWvcuLNCKp3hwqWbLN/ZJKzHCWkRcrkch+6eww98aVu2fPJdDzA5OSyWl9Y4f/YKZ06e5+LFqyKejO94gfeJf/Yz/8z/MwUCoOt1bo5MDn+u0Fdw2+2ulAi5Xdzh6sUrvPLiS+yWyyzMz5Pti3Pw2CyCANfvYYYUcfeJw2gqcv7aac5dvIgW10ll4rSaDVzfQxUKphZHoNKz21y6ch3MOrZXotHcItcX55ln7iMZi3D6zbPyrTdO0wu6NL0m585d5fxbt/FaUQqxMXLxQXpNGyEC2i0bvxOiEJpkPH2AkIhjex0syyMIJEhBiBR5c5xeRbJd3SaSDbG+XCYUpBlITKK6cU6fvMHrb51mu7GOiLjcvH6d02+cIhyL8NBjxzhy1ywoDvVGhY31Il2ri213CDwPU40QDafwPZ+waZLLZahUmmhKiM2ddYrFItVK++0nJaXEUMPsOzCOGfa5fOEC1VqZpaXbrK+usbm5Ta3eJBKLMrtnRubzud/vWtb5b9TTPxUQH//0pz0U/kOhL/OFTC5L/0A/4UiExcVVdst1CoUcm1tFlpeXOHpiD335LAQ2obAq4yGD4sI8pZU1yuUOtfou2ztbJLJJkqkMQipoqo5QFNAllXqV+YVVhO7gBG0ef/oexqYK3Lh1nVOnTtFxWly4foUXX3iLO7e2CBwNU4tQSI8ykJ1C8aJ0Oh0Zjka4dnsdz4dCdIyQFkNTNFKJNEbIQBUmyUieZsnj4oUl1JBCrbZDeavNYHqGQnIEU02g+0lKmx3+8MU3ePXMaSrthrhy+TqvPP8Kmqbw3vc9LIXuUas3qVY7BFLB8bv40sHzHZRAY3J8gmQ8wuLCEq12B1XV6bY7bBaLuE5AICQSSKVSHDo2QSxuUtwukS3kqFRb8sKFeen5gqGRAXKFrBCKeNH3g3//a7/1UfdPA8SfqtvIG6fe7OydnW00GvXvHB8fC8USCe7MLzE7NUMsFqNnWdTrdfYfnqNe6rC0uIoWkhzaP0ssnuL6/A7rS3WQqgiwOHrXQbY3mqKx6yNkgBfYWE4H1+1idR0IVI7fs5/v/eFnWV1e5Oqlq+yUqrxx8gp3FrZw7ICIkSBqJomHUyQjGTzXw7J7FIYT5NIZrp9bo9lt0BebQRMRPM9ldLqf2blxoskwiURUPPcHZ8TS0obITSpEMpIzb9zE7gbgKYRJkdJHcIIuHadJcWuXza0ddNMQyAApAw4c3ids1+PmldsIqaJi4to9hCJw3S5CBDz1HfdRLpa4dHEZhIJE4gc2nu/SqFlCBKowtZi46/hh8fBTx7h98zaVaodcNkc2lWd9pcShY3s5cnROXL50pbW9U/r7v/67/+3cn8bPP9UK8f8olU6dazaa5998401lcCDL4NAAiWSaeCJN/8AAjVpDLC4uiXseOSDGR8YIG1EU00SYJkI3sN2usB2b4kYV23I5fuIQiqIQEBAIj0AGKIqKpmromuD9H3iU7Y0VLp+7zNlTCzz//EV2tjqYaoqImUHVDAwjTDyUwHdtunYHq+dTXKuhG4JEIowpYjSsXdKRfqYS9xLzMyi+SiweFlbbptcKyCayxFK6sC2Xnco2HaslomZBjPYdJhqLEY1mZSI0KKNGmk7d48zJa/KN1y9x5dxNbl25zne87wkxu28Mq9eGIMAwwmi6jidtpvYNkuuPc/qtmyh/dPJ3fQvHDVhb2UZ6koiSZ+/EER591z10rQ6rS9vEownS6RSpRJJMOs3oaB+vv/qGaDZbVweHB0//ab38U68QAG+dOW098fBjaqPefFoQqLpmsLa8RTIVRdUEnXabTqvNwSNzmEqE5eUNkrkohf4ctUaVa5dvoasR0eu66DqcuP8Iays7lEvbBML9o3uhEkUXfNf3PkQ6HeZzn/o6r796jeJ6G03ohI0IUTNNItpPMt5POJREVeLoWhLH92jbdRTT5tChWWobEO1NIgnYqt8gFepnbCrL0GSB6k6LXs3HryYIR1UxcESwOL/G6s0WY4UjIpMYAF2KurVDLJLB930URSGkR4XnetRrHbG2WmJnZ4d4IiQPHt3LhfNXCVwFTfUIZIdYQuPJd9/FqTfOs7pYBkXgeB00xcDQTHzpCRlopCN57n9shqGZJNcuXqO+G5DJZYjHwty+uUokqaPoLtvFHS9fyP/iz/7if3jl2wIIgHc99sS23XMeN83Q8Oy+KVne3sVzXEzDQCgKlXIZgcfdD9zN+tImtWZVDI8NUOhPc+nsAqYaE77vUy5vMTqSZd+hOXHpwk2snkVIj6OpJuOTCcbGM3zsd7/C+XPztNs2mmoQDcXpzw8xPjxKLJ5CVxIkIhmioQyVeoOOV8OWbTzR5a579mK6OWSpQDyUZL06T6m5ytSeYbLpLLubdSJGnOaKTsMpiukTUU69eIteLYSmmDR7FSyvLgxdJZfKiXg4IlLhgvC9AFe6SHxsy2W7uMu169fIZ5MkU1GWbi8zNTzOd7733ezbM0m5tiNefOkkEhUvcAhwyKSGCQKPntsiamQ5dOggj37nEbG6tMTtm+uMDM2QyUVYW1ml3ely8Pg0nmspru1fzOVyP/PCq680v22AeO3km+2HTzwYatS7T+w9MCs8zxbbOyX6+3NEohGajRaVeoV4OiJGR4fEzZu3CEdNsW//DBur22ysbKOqCpZli1Jpm/sfvAdNibK0sIWmhIEAzZCcPHmd7WINz3NRFBVVM1B0nWg8wujYGP19CTFYyArVV8HW6VkOFk086dLo1hibzJNP9KHWB8jFCmzX1oTt2WJ8aoRcOo0Qwdt9NrdUlEwTR62I11+4JDo9V3hSIlSVWDorBsYHRP94GkWYeLaGoYToem06XgVFVfEDl1ary+L8Op7jE7gBB0fv4kM//CEKuUFx6sx5ubK1TKfbRCgqEo+uVSUIfHQlzGT/ft7zwYdxlA43rsyjYDA61Ue7W6XeaJLJp+WBwzPixrV5PxSO/Luf+bl/98I3w8dvGhAATz/6+Gar2XnE8dyRiekxuVPepd1qsmfvHPFYks2NIrVaVRw6vg+BYP7WPPm+LHv2TnPh7EU6rS6aaohKvYJv2zz77FPCbkt2ilU8LOr1Fq4ToKhvp5hNI0I8ksMMmTh+g0q1RLVSFRFNIUyYhDqEVHyabgnXtWj1quRycUYGhkl2JoXmR4X0BK4VMHd4jInpfhCSTCFNr+ajFGpsN9bEK2+8RSCRkXCCZCpKZjgi0LvYdNlaK1GtlejZbTxh4cnO2y/6oCClj+9Jmo02sxNTPDz3FNsLPSobPRHPqRjRgM2tLTzfezutLzRiRoZCZIzHHr6HAw9kuXXrJsX1Knv2z9A/mKa4tUUQwLG7D7O6vKZUKo0bg4MDP/Piq6/Uv+2AePXkG63777rXrVbKT0diEW1wdIi11XUc26bVbON7klJ5F0MX4uhdR1ha2ODy5SuMTY0yt3+K1cV12q2uQArWNjeoblV473ufElbX4s7KAooKhmYSiSSQEnTVJBJJoao6QgYIqdDotMVus0nP84hH42iKgee7b59SnBaRWIgjh/eSkePUtjzhWh5NuyGnj/YxvW8AIVSEp2PbXazCKjdu3xC3ri3LWDRFKp4kFNHpOR2xubIlHSuCY7nUWyW6bh2PFoH0EIGGrob+6AF5j4npPh551zHWiivMX9qg2W7y/Pnf59adW3j+21cAfekR0RNkzGHuOXoP9z45zPVbZ7h+dZV0OosR0qlVqtRqdQ4eOYRtW8zfumNHY9Gf+zf//uee+2Z5+E0FAuCxhx9b7vbae2y7t39yZopYNEq5VELTdBLxFK12l+3ihtA0ybGjx7l0Zp7Tp84yu3+WJ59+RHRaXXZ3KrLXc6g3WgjH4/ixSYYm+ilu7eI7KgoaQqh4gYWu+gT0cFwXAg0/AFDw8GSls0WpvSHqvV0CHBH4nvClKw4fnxZhPyU0K0WlWmentkN2KMrc7BgChc6mxNWa1GJ3eOXlNygVayiKCjKM7ej0LE/YVgs/gHq7SMeuIpUAx2uiGyFc20cNNAq5LE+/9wEefPQYV6/d4PVzJ2nJMom8zls3Xkf6CoYWQlcjqEIlExoWs9Oz4l0fPCSq3SJnztwQsXCaQl8BkHQ6PQ4d2sfw8IA8f/6C4vn+1yKRyL88eea09W0LxJun37IPHzq4jO+9q9vppY/fdRyr1+H2nWVy+Tyze6apVRusriyRSMa59/h9XL+4yJuvnkO6rnjwkSNMTI4RBDpWy2NxZQ1bNnj2/Q8wN7OPSjEQW6UlEgmNd594j/je93y/eOy+B0VEj4nNyiquBRKJ5ewKH184gY3j9bCdruj06lhOj/GpETLxDBF7gE4toN3r0T+aYG5uDDSFwBZUehvsKst87WvP06y3UFQdVYvgBwG+bxHgY7kdbKeNJ50/qmoKUJCMDgxz/4NHedd77qXTa/DZz/4BiwtFfNuk2tilXN8WlmUJTdWFkLpQgxA6MTE5sYf7nhzD1+pcurwgAjRmZ0ZFt1ejVCpz6PB+9u2f5vyZ88pWcWczEgn/77/0q7+88M3075sOBIA/nN6eSuaj21vbjxiaIY4cP0okFmJzs8jVy1cJhUx2yzV2tsvk+3M89OgjrC+WxOuvneLs+bN0rQZDoxmx78isGBobElulMufPXyLfFxV3P3SQWCQkDucfEY8ef5aHv+8I41OjmKV+Ahxxp3hVdNotEtEUUkh8z8VxeqhKSLiOjeO4DI8U2LdnElEaYGu1gScdMbInydzxAeyepNdwRDe8JW6XrvHmq+dQ0FFVA8+1kIFHEFhoIYNuu4bnukjPJ5+Pc++9B/ng930Xh4/O0vOqPPfcS7z68mlCapx4OEu9UYNA4LmBUISCIhREECIs0mJ4dJgP/41n0eNdvvyl56g1ukxOTXB7aQFVU7j3vmPsmR3l3FtnWVnb8mPxxC928T5x8cKFbzjN/T/SN/3dzqtfe00+/pF9vyVU9fGr164/2nNsefSuI2J8YoK1lXU21zaJxxMYRpRKtUk4vMt3/+CTmFEDM2zQ35enVi/ypS9/BUVoeK5Ps9kVt26tMzs7zP1HHiLvzxErRFAw6NZddtaaWJsx+vIF5ivz+NYgUnVB8dA0XTi9HqYRw+u5rKyssLNvnRxz4EmaVpXATKBGBH45wPMcZKrD7tUagaOgKzq6aqKiEw4Lup02VqPDWH6AkeEBhicK5MfDWH6TCxfOcPHcDTa3i+iqwdDAIIOFURZuv/0uueNaCEXwyCMPMNyfY3fLotv2efQ7jhKoFaq7LUanZrC7Ln7g88ijDzM7O4mueJx+87S8s7yu+JKXwor4r7/5ax8N/vRu/RkAAfB//9qvFv+3n/ir/5frOr+1uLg4ubBwSx45uF8ZHxlmOH8cRZhIX6HZbSIVR+gGPPOeB+XsngNkkinOn35DXrl5jTu31zH1MDEzTbfT4fzFG6iNDPtDe7G8Hn/4wvNoTpzOuortSCKhFIEvhW31pB4C13YQ6FJXDYLAJwgcNoubePg4dEQ2nmW9ZaLpBt2GRNc1ISMW1VZJLs2v4Pse4ZDADMHY6CCPP/4giiexenX6BwfptiQLyzc59cXXWF3bwu2oqIqJKZKkUxEmxvJcv7FAp+u+faM9cBmbGODggSmeePJdOC2NG1eukR9Upe32GBgocP99j2K1XdHrNlBVW67eucni4pK03UBBlavpROpf/cJ/+k+lb4Vv3zIgAD7yD37i5K/8m1/7F7ls/udDZqR/Y20Hu+ey/8gR4uk0oXCYzfPr7BQ3pcBkeuQAW7fLXNi4znr5OrquEtIjRIwEmmbiag6OF2CEVRTd4dr5eW7vXiQV6ufgyAPkRxMk+0bJD0ap7tjs7BZpNiyiZpSeZdHqVoQvHXarLVlvVclnO5jxJLlkBlXXEBqYUYU2NTq9DrXdDnN7xrj7xH6RTuaJhSIyLCRbWxUuLZxn52sN6rUuu41NBgb7SccHKPd2EUIyPTVONhPjwuUrVOp1QnoIAhWBhuO32Vi/zVd+12DP9CHiRoHFazdJDBhkcgl8fFQTaTe61ErbtDtdRiYmlHq1Vrcd5996wn7rW+XZtxSIQ9P38PP/9t98+uaFK7qm6b8QiYSz26WS3HnpDxkdH8MMRbi9sERlp8dE/iAXF1dZXVnB1zoQq9Nt+iRCfSgawrK7aIqBJkJs1teYGN0iHcvxPYM/QTqfZKm4znztDHZvjXuPHmHwgWkwFLpuC0MYrC5ui8WVO2zvbFFrlsXS8iozdzVkKD9EpGkKIyRRTUGv7tO0d9na3haVSlOahuDkyYtYHR/P8ml3uhCEkFKCCLCdHmE9xtMPf4B7776XP/jCFyFSYmR0QLz52k26PSlDRgShCESgYWgmxe0aa1tldt0rXL18g6Mn9stEKsz6fJEbV68wPLYCUrBd3CKdSdHtdkSz3iiHQuH/K1/I/bd/+q/+3Td93/D/1jd9U/n/1vMvvijnpiav+4GnOa5zn6IKLZNJ0ul0uHn9DltLbe4++DiqG+Ktc2+x1bpJT2yJA0emRCEzLqpbgeh1u9hBG017+8G2WruCEuuRzeRIRvOEsoKF+hnu1M9z6cp1rlxekpfOXxObyzu0Wg1uLd6gtLstmu06u/Ui1UaFSCzGvQ8cQ6mnWJ7fYuRImP7BPqrFjqiLNS7cOCdPnjpHt+PTqDhIOyw04uh6BNdzQUg86RBIj4H+Ib772Q/z2LuOkRMjFHfv8Adf+0Mquy2EUEAKIYSCroSIhhM8895HyPUlxHLxBrVOXVYrHU48eJBENMeFs9e4s3SD4aFBwrEYAZK1lQ2vWm38/NLazn/+rY99zPtW+vUtBwLg2sJ88PQTT1y2HTsppTg8PT2jbm1ti+3NBglzkHwqx4XLF6l01kXb3xLZfILB4X4eeeIhRoZGqG5aeF5A125haGE8z2Wtcpuav0pFrsrrO2e5tPkyS5sLaDJKVMlh2b5o1Fusre9w49YtVla3xFZxh0azR6/romqqPHxkPyl1iMVru6gJm9HREWy/LWreCs+//DxbG2XiZg5NMQirccKhGEITdHsNAumB4jA6WuD+E3cT8XOsvNTk9qkdzi6/wZ2d+bcv6KJg6nER1tNiIDXMe7/jIZ7+wP2iWi2ytrZCaXdXRMwUTs+hL59geanG2vYymUxMTk3PsLy8KlvN1qf7+gb+1ae+8PudP70b3wZAALx19qy9f+/eM/FYfFhV1H31ekPptDyRTvQhhcf2dpl6tygSmTiFQp5apUGn3eDEw0cZG+1jt1inXXeIhlPS9S0836ZWr7NeWmOttEStXSGkxIkYCUwtTDgUFr2gjqK93TTV1HShqTphPYkpotJxe4xNDDCR3UtjA5S4zcz0uGg7u+y0F3jh+TeF1Q6EIqQw9ShCUWl0izh+l8B3MfQQA4Np9u6doFqvsrG0i1HPCCMjxfniS9iOg6GZGFoYXTMZG83z7Hffz6PvOyLeeutlLl24hKFH6fU8XMdF06IkUzqBqtK1OzIaUVAVhO04r7aa7b/+m5/42J+4Z/W3NRAAV67f6D104t5wtbL7btdztGwujZQIQ1PwbZNOUGdsckAcPjRHSDe5deOOXLyzwOyhYR595gSmFha1kiVanSaSt/sxKWgINCJ64u3mHfigeEI3NSz/7aRWgEPYjKOpYTzHIwgCbLdHphBlfGic9prO8HRa9I9lZTsoidXdBV55/jyu7eLILlIGSHwUXeLzdsWTpuu0uxbzt1e5cWee7dYqttlg07rGna0FTBEFBIlYggcfOsaP/Y0PiP7pHC+/+Byn3zwjBodGmJw9QCgUk416i2gkTrYvhBnzZa4vK5u1Cr1eF90I/cZHf/d3v/Zn5RF8CzeV/z0V8tnLyyvNy5Xqzh5EOV7Ijmn9w4NK2AzRCFYYHMjJfQdmuXNzlcpOh63iOm+89v9r785/7CrvM4A/7zn3nHvPPefu6+xzZx/PjHc8xBhMCsUsgUAEapImFaoUNSgNSiqktFIjKkWNIiiugKKahgIyJAqIQEmIMRY2GI+xsbHxjD3jGc8+c/e5y9x77nbWtz8YS1GVtizB1479+Qu+et9Hr867nPd9Hz39Edz41SH0Drbj7d/4yEdjYzRbSoCQGhgYsBCGWHkRJjWgGAVo1QooDBAwYJnzL/8Z+vkVRdZCYKoGYtEEZJpAvsahW1hHVVRJjRQxN78AraaD5wVUDZVqqADQIXACdNUEZQxUNBkCL8IhuWBCR7lSwsjUPhAQCKwTPqcXXd0R3HjLOvQMhpBfnaNnDs3h9OhZeFxu2tzcgJ6BLlCjgnTMiVA4AG/AicXlGboUTaEil412V2SJt9reuZj9A1zEEQIAHIKUpYQ5xBIcVhU9LIliRFFKCDeHCCcwOHnqBObmFnBuauHjC8tElIpVxGNxlEo50trWgBv//EtodIWhFQgpFSvEoDrhORsIAN2sgmUJCAFsvISguxUGqudv4wcP06AwqA5Fr4AyGtYODkI0whAECcFekeSqi9iz9y1EF9KwCSLAmiCsCc5qgWCzg4UVfqkZVU0GQwh0UwOhLKyMCJ6IkHgvult6cc/dO3D3N78MX5Md42fHych7x8lKqoSm5lawLINjR48jFo0hHltGaySCUNiHUilLZbnAlMrKvORw/UzT9J1ysfjR2MT4FzqrqGsgzs5MY2xiInd68tz0DddeN2oY+pZardLkdPF0eOtm5FYLZHW1iNVcAdTg4JRcaG9vgaZRTJ6Zwdz0HNENHWs2dZHNW9ajyd8OG5GgVQwwlAcIhUk1Kljs6PCsRZt3ABWagW7qUBUdqqZC+3gvQjGqWNPThWZPH7xeP3FGDEzNn8KePftQXC3BMBRqUBUgJmw2DgzD4JrILWiXBpGU56GZCljCQWA8CDhbMdQ7iFvv2IZv3H8HOvobMDM3g9/99i3MziwSjhPh9fgg2G3nN+lAwFl5hBsbcdc9tyGdjmJ+do5hCTtFwT60ZtO1L+58cmfiYofhogfi9504PZbevvW6OdMw1mezmeDqap4OrR2EP+AjDQ0NSCeyhLfYIBcr8Pg9kCQXKazmkUwmEItGUdPKGNjchW03b8bAQB+cVg+s1APe8MJv7UCLcwhpOYqEPItitQBFrYJn7aAwoJsqNF0lLS0h0tnWR8L+RhBfEcdPHsGh9z6AqRPKshwsLA/24+VzXTNghx8+rhUOwQee49ES7MS6oQHcee/1+Oq3riPBFjuZOjuGd/cdxpmxc1BrQFd3H3FIIqqVKgAKkwAbhzfC6RTQ2dFKV5JxTIyfJYIgnbLapO8//cJzb+/f/1a9uqV+gQCAoyc+nF/bPzBiAk3T03Od6fQKU8gXsGHjehIOB8hKMo1StYbBDf0Y3DBAMpkilKoCCkIXZ2JYmFlCJpshjREvtmwfwvrhDjS3h0AIg1Q+ikwxjpJShKEDHGMHS3hohgKDGkTTNIiSgEhbO/zuEDRbBu8cPIjRU2fAs3awDAcOPJy2AFjKg6EcWIaDKclo7fXihps349Z7rsGmGzrASSqZmTmL0ZPjOPHBFKmUNbBg0NHVgZvv2E6CDS4sR5eITg0MrOtHd087jh85gqX5WUxNTpsWznbQLjoefPzpp/4oB2U/j0//KNMX4C/vvS+Yy+b+XlO1vxZF0eHx+Oidd91G5EIFRw5/SHWjhDWDHYjFCsQwgXUb19DlcxmMn5xAuVYhvMCjsy2CwQ198AYl6pDcqBZYZFMVsjS3jMXFZaRSOaxk0zQvr2C1nCVVpYTWzgC+dudt2LzmBlBHEU88tQsj7x2HxHuoxxmCx+mH39OAluYWNLV50RhxoqUjCFGyIhVPYHlxCfF4AvF4itSqOiy6gI6uTmz8Uj9NxeKYmZuF0yuQhaVFaAbF9Tdsg9fjoe/sPwC5KBNFVRWD4mWn0/3w8794cbHe/QBcIoEAgIce/IGQSa98XVXUH62uFnqCgaB5+523QtdNHD/2IUyjSrw+L6rlCjx+J1Vr5+f5pmmSMycnYGoGamoZxKLRUDAISXKRhtYWBANhOJ1OSJKIfC6PVCqFaDSO+cUFGKQCr8uOu+6+G8WSjNdf24OSrNL21nZ093WhodEPl1sETKBUyiGTiSKVyiK+nMP87BJY1gKX2wVVV0hPz3q4rE4Y5gpsDoPKskFy+QoKJRm8jcfw1k3U7RCx5419mJmZZ9ojHcs2u/3fnG7vM4/ufDRf7/a/4JIJBAD89pe/Inv2vb1eU9V/iCeStweDfmHbdcO0f2gIsXiKzE3PY3J8CqqiQrJ7YRMZbNm6FjCtsPM2rBZXIcsV6rR7id1upYpRQjKZINH5KKqKikDID1EUkEylYJesiEaj0DUdf3X/tzE5OY0jR4/S4WuHsZLOwOv3QlUqSKUSgE5IJNJGm9taYLNLSMUzKKwWIEkC3F4HkqkkcblCeP/dI5BLKer0SFA0jjS3RTA01IOWFj/yuRW69423SSKZVUXJsd/v8/7U7fUe/ad//skXso39WV1Sgbjgh3/zgLNcqX09n8//nabUetatHaSbtmyhktNDCoUSCoVVKJoK1ZBh6hq6u3vR2BCGy+3C8mwaaoVFUU5DruQowzDEMIGPTpwCISbcbjemZ2YxONiFZGoFsVgKf/GN+zBy6H2ay2WxcfMGsrCwjMbmMM0XVlEu1rC2bwCS0wqWYyBKHvAWEYQAHX0dKMt5ZLNxkkqmkcmrMCmhDomD3S4gEAwjGVvC+OgoicWSTLmsLtjtwhPhpsYXfvbYo5l6t/MfckkGAgAopfjhA3+7KZlKPVQqFHe4XS738NZttK29BaVSHiWlCrtDgpW3wu/1gCMMkrEUZqYXsbQYw/z8HKrVCiwWFl6vG+s2rsXC4hzKcgVbtqyHzxfA0lKM7n3jEG6/8yYcPnwc7R1hMji0BqDA6JlxsBwPu1XEuYkJWqrmoSgKbJyIzrY+BAJBRHoi6O3vgIEq8vkcahpQrSngLQZsNhGFfBlHRw4z+XxeJiz3biAYfHRgQ//hB7774EWfTn5Sl2wgLvjBd78nxuKJ7bWa8h2v23XTwJpue/9AL2yCHYRQwDRQrSg4ceQk4vEkqlqNpNMFGgyF0T/UR0AozoxNgDAmGMZAZ2cETocDdsGNk/tikNgQOJ6HoQOJ4hS27GiFSRWAtWFsbAyUsqgWC7Sx/fydU5NnZhFbiqGvuw+GrmFooB3d/REIogSHLwDdpCjJeTo9dY6cOT1ZK5fLB60263/4/IEDT+76d7ne7fn/ueQDccG37vumq1qu7GAZ3K9UKzeLNpGxcBwam5oRCAeRTiSxspKE2+dCuQj4gh6EWgJILMeJpjOYnDyL7q5GtLY2gSEcTh1YwfreW3HHt4eRmFtFU6MPR96awP4Pfoeh7SLAGEhn8sjlZCilVeryOdDd1w9doXj3wAiCgQAymSyaG5zweCXUNBX5fAGEEBpPJsBb7ScJY9nl8Xpff2b387l6t98nVdd1iE9jbOK0cnZ6cvyWP7vpEGOxdKmq0aMYYIeG1lC3z4OzE+fg9DjR1RNBtVqBrquIxWKILUaxspLF5i0biM3KwMJxWJ7JIzvqRHtzN8pcEiOH3odcLoFoHGZOrkDW0mjqcEKWZQRDQRqLRQFCkctmkUnG0RB2Y3BtPwgxMbe4hM7ebkS6OhGNp4lcqVFRlI75vO7v7X7ppTdPjp76VO9m1ttlE4gLjn54vHDT9u2HbIJQJYS4s5m0r1AsWLwBH50+N4mlpWUQMOju6abNzS3E7fVi+Lph2EUrNEUhLS0t+GDvLDy1AUiCEy+88jSOHRvBqWOjcEseqGUd0dw81l0bgapWqIXnsPX6bSAsA5/XR0VJIixrolxexdLSAlraWlGSiyQeTxiFQmFWEGy7/X7vjx9/+ufj9W6rz+KyCwQAvH/8mLxpw9qDtZr6GxA9nUzEfH6/19Pe2cUBhHo8HupyuphEPE5z2SwoKJk5NwULZ0FFLpPETA3pZAmlsgy9osDjCqHR0QPIIuKZKIhURUPEDrDA3OwcbDYbKtUKVZUa2iJtjEGpOTk1a9pFJyNYrWouXzhXKleeLFcq/5iILb7yy1dfvyRnEJ/EZfMN8b95/vld5NBb+xuoSba7/cHBcrlc1hWdCwYCX5ubn+tZXFqyhkINJNLZaS4tTlMbzxI9E4InsxV+RwCcaEHvNX0IBEQc3XMWk8unUfaOIjRYo+mVDMKhZqyk00wmm0E4FDB7enuj6dTKbkVVozzHh6qVyoJNsI+4fN7FR3Y+dkmtKXwWl30g/pCv7LiNCbg9XYZhfEU39K2lUqVVklztomj15XMpiJYQ1pD7kJ024GkSsGXHRnC8jn0vnILuyiHjPIgSjVGeFwjP2YvR6PKM2+NJ+7yeU4auv7qSTo/++s09X/j5xnr4kwzEBT/50cNIZRLWcqUqyoXyZtFuf4xSfaCmVE0RQRhzDRCMZhKJ9MPCG4hlF6nsOYEavwzR4SDUZM6VS9WHGZY94PW6y1anpDzyL49c9qPA/+VPOhD/07233fNlu134T7kst9tsVnM1uwqrEiJhax80tkAZfwGUy6FaMxiH0xdXa9p3nn1p90U9wlZvn/uOqcvJK2++9o6V539qtVoqhmESu8OGrDkN2jKNDD9GVJKCSSk4zq4qNe1fdaO2t941X2xXVCAAwAB+AZDdFgtjWq02NDSGaVktwR/wwGq1A4yNUML+mjCWZ3a/8vIlu8T8Rbksp52fx0dnTunrB4bGTWpurSq1ZrfHiabGMBwOB/KrMmEZbqJaU77/wisvRutdaz1ccSMEALz46ssLAHYKNluhIJchSg4qy2VwvLWm6/oTv/qvl8/Wu8Z6uSIDAQABj+sNw9DfACUkm81DVXWiKupet8v1Ur1rq6crNhBPPPdsVbBZn2EYkuI4Hrqm51iW3fX4z3f9Ua73u1xdsYEAAI/bdZQleC2dTEHT1AOCYD1c75rq7Yr7qPx9R0+cNIY3rF9xe7ybLSzz2FPPPjdZ75rq7aL+yncpsnC2MVFy/NhuF0bqXctVV1111VVXXUb+Gxsb96HEu4ApAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDI2LTEyLTIzVDAzOjU4OjU5KzAwOjAwkHjuPwAAACV0RVh0ZGF0ZTptb2RpZnkAMjAyNi0xMi0yM1QwMzo1ODo1OSswMDowMOElVoMAAAAodEVYdGRhdGU6dGltZXN0YW1wADIwMjYtMTItMjNUMDM6NTg6NTkrMDA6MDC2MHdcAAAAAElFTkSuQmCC"],["silver","Silver Navigator","data:image/png;base64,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"],["copper","Copper Voyager","data:image/png;base64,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"],["midnight","Midnight Star","data:image/png;base64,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"]]];
 const compassFrames=[...[["bezel","Precision Bezel","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 28L10 29M6 36H10M7 44L10 43\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 28L10 29M6 36H10M7 44L10 43\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M7 2H57Q60 2 60 5V15Q60 18 57 18H7Q4 18 4 15V5Q4 2 7 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M7 2H57Q60 2 60 5V15Q60 18 57 18H7Q4 18 4 15V5Q4 2 7 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M13 18Q32 6 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 6 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M13 18Q32 6 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 6 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["octagon","Industrial Octagon","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M15 18L5 25V47L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L5 25V47L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L5 25V47L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 30V42M14 23L17 25M14 49L17 47\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L5 25V47L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 30V42M14 23L17 25M14 49L17 47\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M7 2H57L60 5V15L57 18H7L4 15V5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M7 2H57L60 5V15L57 18H7L4 15V5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["rounded","Armoured Square","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 26V30M8 42V46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 26V30M8 42V46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M8 2H56Q61 2 61 7V13Q61 18 56 18H8Q3 18 3 13V7Q3 2 8 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M8 2H56Q61 2 61 7V13Q61 18 56 18H8Q3 18 3 13V7Q3 2 8 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18Z\" fill=\"#000000\"/><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18Z\" fill=\"#000000\"/><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["hex","Prismatic Hex","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M14 18L4 28V44L14 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18L4 28V44L14 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18L4 28V44L14 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 22L9 30V42L15 50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18L4 28V44L14 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 22L9 30V42L15 50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M9 2H55L61 6V14L55 18H9L3 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M9 2H55L61 6V14L55 18H9L3 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M14 18L20 12H44L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L20 12H44L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18L20 12H44L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L20 12H44L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["shield","Aegis Shield","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12 18L4 22V34Q4 46 15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18L4 22V34Q4 46 15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M12 18L4 22V34Q4 46 15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 27L12 24M8 34Q8 44 15 49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18L4 22V34Q4 46 15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 27L12 24M8 34Q8 44 15 49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M8 2H56L60 6V14L56 18H8L4 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M8 2H56L60 6V14L56 18H8L4 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M12 18L18 13H46L52 18Z\" fill=\"#000000\"/><path d=\"M12 18L18 13H46L52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\"><path d=\"M15 54Q32 62 49 54Z\" fill=\"#000000\"/><path d=\"M15 54Q32 62 49 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["navigation","Navigator Dial","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M15 18L7 26L4 36L7 46L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L7 26L4 36L7 46L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L7 26L4 36L7 46L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 31L14 36L9 41M13 24L17 26M13 48L17 46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L7 26L4 36L7 46L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 31L14 36L9 41M13 24L17 26M13 48L17 46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M7 2H57L61 10L57 18H7L3 10Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M7 2H57L61 10L57 18H7L3 10Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["radar","Tactical Radar","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M12 18Q4 25 4 36Q4 47 12 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 26L12 28M8 34V38M9 46L12 44\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 26L12 28M8 34V38M9 46L12 44\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M6 2H58V18H6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M6 2H58V18H6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M12 18Q32 7 52 18Z\" fill=\"#000000\"/><path d=\"M12 18Q32 7 52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M12 18Q32 7 52 18Z\" fill=\"#000000\"/><path d=\"M12 18Q32 7 52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["ornate","Crown Relic","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 31L15 36L12 41\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 31L15 36L12 41\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M8 2H56L60 5L58 10L60 15L56 18H8L4 15L6 10L4 5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M8 2H56L60 5L58 10L60 15L56 18H8L4 15L6 10L4 5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["brackets","Sentinel Brackets","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M14 18H7V25H4V47H7V54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H7V25H4V47H7V54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18H7V25H4V47H7V54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 31V41M13 24H17M13 48H17\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H7V25H4V47H7V54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 31V41M13 24H17M13 48H17\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M4 2H60V18H4Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M4 2H60V18H4Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M14 18L18 14H46L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L18 14H46L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18L18 14H46L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L18 14H46L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["halo","Quantum Halo","<svg viewBox=\"0 0 64 72\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M18 19C11 25 10 29 10 36S11 47 18 53\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M18 19C11 25 10 29 10 36S11 47 18 53\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-box\"><path d=\"M11 2H53Q62 2 62 10Q62 18 53 18H11Q2 18 2 10Q2 2 11 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M11 2H53Q62 2 62 10Q62 18 53 18H11Q2 18 2 10Q2 2 11 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-top-cap\" display=\"none\"><path d=\"M13 18Q32 4 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 4 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-cap\" display=\"none\" transform=\"translate(0 72) scale(1 -1)\"><path d=\"M13 18Q32 4 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 4 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"]]];
 const compassSideFrames=[["bezel","Precision Bezel","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 28L10 29M6 36H10M7 44L10 43\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C5 22 4 28 4 36S5 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 28L10 29M6 36H10M7 44L10 43\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M13 18Q32 6 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 6 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M13 18Q32 6 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 6 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M7 2H57Q60 2 60 5V15Q60 18 57 18H7Q4 18 4 15V5Q4 2 7 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M7 2H57Q60 2 60 5V15Q60 18 57 18H7Q4 18 4 15V5Q4 2 7 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["octagon","Industrial Octagon","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M15 18L5 25V47L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L5 25V47L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L5 25V47L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 30V42M14 23L17 25M14 49L17 47\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L5 25V47L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 30V42M14 23L17 25M14 49L17 47\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M7 2H57L60 5V15L57 18H7L4 15V5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M7 2H57L60 5V15L57 18H7L4 15V5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["rounded","Armoured Square","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 26V30M8 42V46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H9Q4 18 4 24V48Q4 54 9 54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 26V30M8 42V46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18Z\" fill=\"#000000\"/><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18Z\" fill=\"#000000\"/><path d=\"M14 18Q18 14 22 14H42Q46 14 50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M8 2H56Q61 2 61 7V13Q61 18 56 18H8Q3 18 3 13V7Q3 2 8 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M8 2H56Q61 2 61 7V13Q61 18 56 18H8Q3 18 3 13V7Q3 2 8 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["hex","Prismatic Hex","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M14 18L4 28V44L14 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18L4 28V44L14 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18L4 28V44L14 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 22L9 30V42L15 50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18L4 28V44L14 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M15 22L9 30V42L15 50\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M14 18L20 12H44L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L20 12H44L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18L20 12H44L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L20 12H44L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M9 2H55L61 6V14L55 18H9L3 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M9 2H55L61 6V14L55 18H9L3 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["shield","Aegis Shield","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M12 18L4 22V34Q4 46 15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18L4 22V34Q4 46 15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M12 18L4 22V34Q4 46 15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 27L12 24M8 34Q8 44 15 49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18L4 22V34Q4 46 15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 27L12 24M8 34Q8 44 15 49\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M12 18L18 13H46L52 18Z\" fill=\"#000000\"/><path d=\"M12 18L18 13H46L52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M15 54Q32 62 49 54Z\" fill=\"#000000\"/><path d=\"M15 54Q32 62 49 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M8 2H56L60 6V14L56 18H8L4 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M8 2H56L60 6V14L56 18H8L4 14V6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["navigation","Navigator Dial","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M15 18L7 26L4 36L7 46L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L7 26L4 36L7 46L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L7 26L4 36L7 46L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 31L14 36L9 41M13 24L17 26M13 48L17 46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L7 26L4 36L7 46L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 31L14 36L9 41M13 24L17 26M13 48L17 46\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L21 13H43L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L21 13H43L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M7 2H57L61 10L57 18H7L3 10Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M7 2H57L61 10L57 18H7L3 10Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["radar","Tactical Radar","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M12 18Q4 25 4 36Q4 47 12 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 26L12 28M8 34V38M9 46L12 44\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M12 18Q4 25 4 36Q4 47 12 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 26L12 28M8 34V38M9 46L12 44\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M12 18Q32 7 52 18Z\" fill=\"#000000\"/><path d=\"M12 18Q32 7 52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M12 18Q32 7 52 18Z\" fill=\"#000000\"/><path d=\"M12 18Q32 7 52 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M6 2H58V18H6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M6 2H58V18H6Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["ornate","Crown Relic","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 31L15 36L12 41\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M15 18L10 22L5 22L7 30L3 36L7 42L5 50L10 50L15 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 31L15 36L12 41\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18Z\" fill=\"#000000\"/><path d=\"M15 18L20 14H26L32 10L38 14H44L49 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M8 2H56L60 5L58 10L60 15L56 18H8L4 15L6 10L4 5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M8 2H56L60 5L58 10L60 15L56 18H8L4 15L6 10L4 5Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["brackets","Sentinel Brackets","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M14 18H7V25H4V47H7V54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H7V25H4V47H7V54H14L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M14 18H7V25H4V47H7V54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 31V41M13 24H17M13 48H17\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M14 18H7V25H4V47H7V54H14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M8 31V41M13 24H17M13 48H17\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M14 18L18 14H46L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L18 14H46L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M14 18L18 14H46L50 18Z\" fill=\"#000000\"/><path d=\"M14 18L18 14H46L50 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M4 2H60V18H4Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M4 2H60V18H4Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"],["halo","Quantum Halo","<svg viewBox=\"0 0 160 36\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><g transform=\"translate(64 0) scale(.5)\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54L32.5 54L32.5 18Z\" fill=\"#000000\"/></g><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M18 19C11 25 10 29 10 36S11 47 18 53\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g transform=\"translate(64 0) scale(-1 1)\"><path d=\"M13 18C7 22 4 28 4 36S7 50 13 54\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M18 19C11 25 10 29 10 36S11 47 18 53\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g><path d=\"M13 18Q32 4 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 4 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g transform=\"translate(0 72) scale(1 -1)\"><path d=\"M13 18Q32 4 51 18Z\" fill=\"#000000\"/><path d=\"M13 18Q32 4 51 18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></g><g class=\"bftd-compass-top-box\" transform=\"translate(3 8)\"><path d=\"M11 2H53Q62 2 62 10Q62 18 53 18H11Q2 18 2 10Q2 2 11 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g><g class=\"bftd-compass-bottom-box\" transform=\"translate(93 8)\"><path d=\"M11 2H53Q62 2 62 10Q62 18 53 18H11Q2 18 2 10Q2 2 11 2Z\" fill=\"#000000\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>"]];
 const compassArrows=[...[["spear","Titan Spear","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M59 32L33 11L38 24H7L4 32L7 40H38L33 53Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M12 32H43\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["chevron","Vector Chevron","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M11 8H29L57 32L29 56H11L36 32Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M24 16L43 32L24 48\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["kite","Crystal Kite","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M60 32L25 10L15 24L5 32L15 40L25 54Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M25 15L32 32L25 49M32 32H53\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["needle","Chrono Needle","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M60 32L9 20L17 32L9 44Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M24 32H48\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["triangle","Arc Triad","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M57 32L9 5V59Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M18 18L43 32L18 46Z\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["rocket","Ion Rocket","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M59 32L40 15L23 19L8 9L15 27L5 32L15 37L8 55L23 45L40 49Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M23 32H44\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><circle cx=\"34\" cy=\"32\" r=\"3\" fill=\"none\" stroke=\"#111923\" stroke-width=\"1.6\" /></svg>"],["blade","Obsidian Blade","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M60 32L36 7L39 23L7 13L15 32L7 51L39 41L36 57Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M20 32H48\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["bolt","Storm Bolt","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M60 32L31 6L35 23L7 13L19 29L4 35L29 43L29 58Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M25 31L39 35L32 42\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.3\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["double","Twin Vector","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M5 12H16L39 32L16 52H5L27 32Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M27 10H39L61 32L39 54H27L49 32Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"],["pointer","Pathfinder Crest","<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M59 32L8 7L18 32L8 57Z\" fill=\"currentColor\" stroke=\"none\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /><path d=\"M19 19L44 32L19 45\" fill=\"none\" stroke=\"#111923\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" /></svg>"]]];
 const compassStyleGroups=[['northstarLogo','NorthStar icon',northstarLogos],['compassFrame','Compass icon',compassFrames],['compassArrow','Compass arrow',compassArrows]];
 function compassStyleChoice(list,id){return list.find(entry=>entry[0]===id)||list[0];}
 // Flat inline SVGs inherit the exact target colour; no tinting, gradients,
 // blending or raster assets. Geometry has transparent open backgrounds.
 function frameArtwork(art,scope){return art||'';}
 function compassArrowArtwork(art,scope){return art;}
 const TOOLS_KEY='ct-compass-town-tools-v125';
 const toolsDefault={dailyChecklist:true,northstarLogo:'original',compassFrame:'bezel',compassArrow:'spear',compassLayout:'corner',autoGameHints:true,garlandHints:true,typoHints:true,clawHints:true,showNPCs:true,showSanta:true,showGrinch:true,wideMap:false,clearMapShading:true,compassTargetLabels:true,joystick:!!isPDA,dpadMode:"inline",dpadLocked:true,dpadPosition:null,dpadStyle:"rounded",dpadSize:100,dpadOpacity:100,wordHints:true,hangmanHints:true,cleanWreath:true,cleanSnowball:true,showStatus:true,gingerbreadHints:true,presentPickHints:true,spinWheelHints:true,couponHints:true,giftShopHints:true,grinchHints:true,npcColor:'#03b1ff',santaColor:'#ff0100'};
 let toolsStored={};try{toolsStored=JSON.parse(localStorage.getItem(TOOLS_KEY)||'{}')||{};}catch(_){}
 const townPrefs={...toolsDefault,...toolsStored,autoGameHints:true};
 // The native pseudo-element is cosmetic CSS; enable it independently of
 // focus, active-map scans, map dimensions and native React remounts.
 function syncNativeCompassPreference(){
  const enabled=!!townPrefs.clearMapShading;
  document.documentElement?.classList?.toggle('bftd-native-compass-clear',enabled);
  if(!enabled)gameRoot()?.classList?.remove('bftd-map-clear');
 }
 syncNativeCompassPreference();
 // Remove retired preferences, including previously saved compass scaling.
 for(const key of ['hideFog','compassSize','grinchColor'])if(Object.prototype.hasOwnProperty.call(townPrefs,key)){delete townPrefs[key];saveTools();}
 const dpadStyles=['rounded','round','octagon','bevel','shield','arcade','wide','tall','compact','large'];
 if(!dpadStyles.includes(townPrefs.dpadStyle))townPrefs.dpadStyle='rounded';
 if(!['inline','floating'].includes(townPrefs.dpadMode))townPrefs.dpadMode='inline';
 townPrefs.compassTargetLabels=townPrefs.compassTargetLabels===true;
 if(!['corner','center'].includes(townPrefs.compassLayout))townPrefs.compassLayout='corner';
 function applyCompassAppearance(){
  const labels=String(townPrefs.compassTargetLabels);
  if(compass.dataset.targetLabels!==labels)compass.dataset.targetLabels=labels;
  fitCompassTargetLabels();
 }
 function clampDpadSize(value){const n=Number(value);return value!==null&&value!==''&&Number.isFinite(n)?Math.min(100,Math.max(60,Math.round(n))):100;}
 function clampDpadOpacity(value){const n=Number(value);return value!==null&&value!==''&&Number.isFinite(n)?Math.min(100,Math.max(10,Math.round(n))):100;}
 townPrefs.dpadSize=clampDpadSize(townPrefs.dpadSize);
 townPrefs.dpadOpacity=clampDpadOpacity(townPrefs.dpadOpacity);
 if(toolsStored.dpadSize!==townPrefs.dpadSize||toolsStored.dpadOpacity!==townPrefs.dpadOpacity)saveTools();
 if(!toolsStored.highlightDefaults157){
  const previous={npcColor:'#ff7d45',santaColor:'#ffdf60'};
  for(const key of Object.keys(previous))if(typeof townPrefs[key]==='string'&&townPrefs[key].toLowerCase()===previous[key])townPrefs[key]=toolsDefault[key];
  townPrefs.highlightDefaults157=true;saveTools();
 }
 function saveTools(){syncNativeCompassPreference();try{localStorage.setItem(TOOLS_KEY,JSON.stringify(townPrefs));}catch(_){}}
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
 #${ID}-panel .ct-help-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:8px;align-items:start}
 #${ID}-panel .ct-help-column{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;align-content:start}
 #${ID}-panel .ct-help-topic{border:1px solid var(--ct-theme-border,#526c7b);border-radius:6px;background:var(--ct-theme-panel,#202f3c);padding:10px;min-width:0;overflow-wrap:anywhere;line-height:1.5;font-size:12px}
 #${ID}-panel .ct-help-topic h4{font-size:14px;margin:0 0 6px}
 #${ID}-panel .ct-help-topic p{margin:0 0 8px}
 #${ID}-panel .ct-help-topic p:last-child{margin-bottom:0}
 #${ID}-panel .ct-help-topic dl{margin:0}
 #${ID}-panel .ct-help-topic dt{font-weight:700;margin:8px 0 2px}
 #${ID}-panel .ct-help-topic dd{margin:0 0 6px}
 #${ID}-panel .ct-help-colours{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:5px;list-style:none;margin:0 0 8px;padding:0}
 #${ID}-panel .ct-help-colours li{display:flex;align-items:center;gap:6px;min-width:0}
 #${ID}-panel .ct-help-swatch{display:inline-block;width:14px;height:14px;flex:none;border-radius:50%;border:1px solid var(--ct-theme-border,#526c7b)}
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
 #${ID}-panel .ct-dpad-settings{border-top:1px solid var(--ct-theme-border,#455d6c);padding-top:9px;margin:10px 0;min-width:0}
 #${ID}-panel .ct-dpad-size-setting{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #${ID}-panel .ct-dpad-size-setting input[type=range]{width:130px;max-width:100%;padding:0;border:0;background:transparent}
 #${ID}-panel .ct-dpad-size-setting output{min-width:35px;font-variant-numeric:tabular-nums}
 #${ID}-panel .ct-town-card .bftd-map-settings label{white-space:normal;flex-wrap:wrap}
 #${ID}-panel .ct-town-card .bftd-map-settings input[type=range]{width:130px;max-width:100%;padding:0;border:0;background:transparent}
 #${ID}-panel .ct-town-card .bftd-map-settings .bftd-actions button{margin-top:6px}
 #${ID}-panel .ct-town-card .bftd-map-settings .bftd-note{font-size:11px;color:var(--ct-theme-muted,#b4ccdb)}
 /* Settings presentation only; existing inputs and disclosure behaviour stay native. */
 #${ID}-panel .ct-town-dropdowns{gap:8px}
 #${ID}-panel .ct-town-dropdown{border-radius:10px;box-shadow:inset 0 1px 0 #ffffff12,0 2px 4px #0003;overflow:hidden}
 #${ID}-panel .ct-town-dropdown>summary{box-sizing:border-box;min-height:46px;padding:10px 7px;font-weight:700;gap:7px;background:linear-gradient(180deg,#ffffff0b,transparent)}
 #${ID}-panel .ct-town-dropdown>summary::before{font-size:14px;color:var(--ct-theme-muted,#b4ccdb)}
 #${ID}-panel .ct-town-dropdown[open]{box-shadow:inset 0 -3px 0 var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-town-dropdown[open]>summary::before{color:var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-town-panels>.ct-town-card{margin-top:10px;padding:12px;border-radius:10px;background:var(--ct-theme-panel,#202f3c)}

 #${ID}-compass .bftd-compass-frame{position:absolute;inset:0;pointer-events:none;display:none}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"]{border-color:transparent;box-shadow:none;background:transparent;border-radius:12px;border-width:0}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"] .bftd-compass-frame{display:block}
 #${ID}-compass[data-target-words="one"] .bftd-compass-top-box{display:none}
 #${ID}-compass[data-target-labels="false"] .bftd-compass-top-box,#${ID}-compass[data-target-labels="false"] .bftd-compass-bottom-box{display:none}
 #${ID}-compass[data-target-words="one"] .bftd-compass-top-cap,#${ID}-compass[data-target-labels="false"] .bftd-compass-top-cap,#${ID}-compass[data-target-labels="false"] .bftd-compass-bottom-cap{display:inline}
 #${ID}-compass .bftd-needle,#${ID}-compass .bftd-compass-label{position:relative}
 /* Solid black interiors are defined in the local frame paths; the exterior is transparent. */
 #${ID}-compass[data-compass-state="target"] :is(.bftd-compass-frame,.bftd-needle){filter:none}
 /* Center the rotating arrow and pin the first/second words just outside its rotation clearance.
    The labels fit within their dedicated black-filled fields; target sizes and anchor stay unchanged. */
 #${ID}-compass[data-compass-state="target"][data-target-labels="true"]{width:58px;height:58px;gap:3px;overflow:visible}
 #${ID}-compass[data-compass-state="target"][data-target-labels="true"] .bftd-needle{width:20px;height:20px;flex:none;top:0px}
 #${ID}-compass[data-compass-state="target"][data-target-labels="true"] .bftd-compass-label{position:absolute;left:50%;width:max-content;max-width:none;white-space:nowrap;text-align:center;font:900 12px/14px "Arial Black",Arial,sans-serif;-webkit-text-stroke:0;text-shadow:none}
 #${ID}-compass[data-compass-state="target"][data-target-labels="true"] .bftd-compass-label-first{top:calc(50% - 14px);transform:translate(-50%,-100%)}
 #${ID}-compass[data-compass-state="target"][data-target-labels="true"] .bftd-compass-label-last{top:calc(50% + 14px);transform:translateX(-50%)}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-compass-label-first{top:13.888889%;transform:translate(-50%,-50%) scaleX(var(--bftd-label-fit,1))}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-compass-label-last{top:86.111111%;transform:translate(-50%,-50%) scaleX(var(--bftd-label-fit,1))}

 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"]{width:56px;height:63px;box-sizing:border-box}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"] .bftd-needle{width:22px;height:22px;flex:none}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"]{width:72px;height:81px;gap:3px}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-needle{width:25.5px;height:25.5px}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"][data-frame-style="hex"]{width:74px;height:83.25px}

 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"]:is([data-frame-style="rounded"],[data-frame-style="brackets"],[data-frame-style="ornate"]){width:67px;height:75.375px}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"][data-frame-style="radar"]{width:77px;height:86.625px}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"][data-frame-style="navigation"]{width:85px;height:95.625px}


 #${ID}-compass[data-compass-layout="center"]{transform:translateX(-50%)}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="target"][data-custom-frame="true"][data-frame-style]:is([data-target-labels="true"],[data-target-labels="false"]){width:192px;height:43.2px;gap:0;overflow:visible}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="target"][data-custom-frame="true"][data-target-labels="false"] .bftd-needle{width:13.2px;height:13.2px}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-needle{width:15.3px;height:15.3px}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-compass-label-first{left:21.875%;top:50%;transform:translate(-50%,-50%) scaleX(var(--bftd-label-fit,1))}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="target"][data-custom-frame="true"][data-target-labels="true"] .bftd-compass-label-last{left:78.125%;top:50%;transform:translate(-50%,-50%) scaleX(var(--bftd-label-fit,1))}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="searching"]{width:26.4px;height:26.4px;border-width:0}
 #${ID}-compass[data-compass-layout="center"][data-compass-state="searching"] .bftd-search-logo{width:26.4px;height:26.4px;flex-basis:26.4px}
 @media(max-width:600px){#${ID}-compass[data-compass-layout="center"][data-compass-state="searching"]{width:21.6px;height:21.6px}#${ID}-compass[data-compass-layout="center"][data-compass-state="searching"] .bftd-search-logo{width:21.6px;height:21.6px;flex-basis:21.6px}}
 #${ID}-panel .ct-artwork-group{margin:10px 0;padding:0;border:2px solid var(--ct-theme-accent,#8bddff);border-radius:9px;background:var(--ct-theme-field,#192b38);min-width:0}
 #${ID}-panel .ct-artwork-group>summary{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:46px;padding:10px 12px;cursor:pointer;font-size:14px;font-weight:800;line-height:1.35;color:var(--ct-theme-text,#ecf7ff);background:var(--ct-theme-button,#2b4456);border-radius:7px;box-shadow:inset 3px 0 0 var(--ct-theme-accent,#8bddff),inset 0 1px 0 #ffffff25;list-style:none;overflow-wrap:anywhere;user-select:none}
 #${ID}-panel .ct-artwork-group>summary::-webkit-details-marker{display:none}
 #${ID}-panel .ct-artwork-group>summary::marker{content:""}
 #${ID}-panel .ct-artwork-group>summary::after{content:"";display:block;flex:0 0 8px;width:8px;height:8px;border-right:2px solid var(--ct-theme-accent,#8bddff);border-bottom:2px solid var(--ct-theme-accent,#8bddff);transform:rotate(45deg);margin:0 3px 4px 0}
 #${ID}-panel .ct-artwork-group[open]>summary{border-radius:7px 7px 0 0;border-bottom:1px solid var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-artwork-group[open]>summary::after{transform:rotate(-135deg);margin-bottom:-4px}
 #${ID}-panel .ct-artwork-group>summary:focus-visible{outline:2px solid var(--ct-theme-text,#ecf7ff);outline-offset:-4px}
 @media(hover:hover){#${ID}-panel .ct-artwork-group>summary:hover{filter:brightness(1.12)}}
 #${ID}-panel .ct-artwork-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px;padding:8px;margin:0}
 #${ID}-panel button.ct-artwork-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:84px;padding:6px;font-size:11px;text-align:center}
 #${ID}-panel button.ct-artwork-card[aria-pressed="true"]{border:2px solid var(--ct-theme-accent,#8bddff);box-shadow:inset 0 0 0 1px var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-artwork-preview{position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:44px;pointer-events:none;color:#fff}
 #${ID}-panel .ct-artwork-preview img,#${ID}-panel .ct-artwork-preview svg{display:block;width:100%;height:100%;object-fit:contain}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview{background:transparent;border-radius:12px;width:44px;height:49.5px}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview .ct-mini-needle{position:absolute;width:18px;height:18px;inset:0;margin:auto}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview.ct-side-frame-preview{width:72px;height:22px}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview.ct-side-frame-preview .ct-mini-needle{width:7px;height:7px}
 #${ID}-panel .ct-compass-layout-row{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
 #${ID}-panel .ct-control-group,#${ID}-panel .ct-dpad-settings,#${ID}-panel .ct-town-card .bftd-map-settings,#${ID}-panel .ct-town-card .ct-theme-box{margin:0 0 12px;padding:10px;border:1px solid var(--ct-theme-border,#526c7b);border-radius:9px;background:var(--ct-theme-surface,#283e4e);min-width:0}
 #${ID}-panel .ct-town-card h4{font-size:14px;line-height:1.4;font-weight:700;padding:0 0 8px;margin:0 0 7px;border-bottom:1px solid var(--ct-theme-border,#526c7b)}
 #${ID}-panel .ct-control-group>label,#${ID}-panel .ct-dpad-settings>label,#${ID}-panel .ct-town-card .bftd-filters>label,#${ID}-panel .ct-town-card .bftd-actions>label{box-sizing:border-box;width:100%;min-height:38px;padding:7px 9px;margin:4px 0;border-radius:6px;background:var(--ct-theme-field,#192b38);border:1px solid var(--ct-theme-border,#526c7b);gap:8px;cursor:pointer;line-height:1.35}
 #${ID}-panel .ct-town-card input[type=checkbox]{width:18px;height:18px;flex:0 0 18px;margin:0}
 #${ID}-panel .ct-town-card input:focus-visible,#${ID}-panel .ct-town-card select:focus-visible,#${ID}-panel .ct-town-card button:focus-visible{outline:2px solid var(--ct-theme-accent,#8bddff);outline-offset:2px}
 #${ID}-panel .ct-town-card .ct-dpad-settings select{flex:1;min-width:100px}
 #${ID}-panel .ct-town-card .bftd-filters{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:5px}
 #${ID}-panel .ct-town-card .bftd-filters>label{margin:0}
 #${ID}-panel .ct-town-card .bftd-actions{margin-top:10px}
 #${ID}-panel .ct-town-card .bftd-colour-settings label.bftd-color,#${ID}-panel .ct-theme-colours label{padding:7px 9px;border:1px solid var(--ct-theme-border,#526c7b);border-radius:7px;background:var(--ct-theme-field,#192b38);min-height:38px}
 #${ID}-panel .ct-theme-editor,#${ID}-panel .ct-help-topic{border-radius:9px;padding:11px}
 #${ID}-panel .ct-help-topic{background:var(--ct-theme-surface,#283e4e)}
 #${ID}-panel .ct-help-topic dt{color:var(--ct-theme-accent,#8bddff)}
 @media(max-width:480px){#${ID}-panel .ct-town-dropdowns{gap:4px}#${ID}-panel .ct-town-dropdown>summary{padding:8px 4px;font-size:11px;gap:4px}#${ID}-panel .ct-town-panels>.ct-town-card{padding:8px}#${ID}-panel .ct-town-card .bftd-filters{grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr))}}
 #${ID}-panel .ct-town-solver{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #${ID}-panel .ct-town-solver select{font-size:12px}
 #${ID}-panel .ct-town-pills{display:flex;gap:4px;flex-wrap:wrap}
 #${ID}-panel .ct-town-pill{border:1px solid var(--ct-theme-border,#526f84);padding:3px 6px;border-radius:8px;background:var(--ct-theme-surface,#1e3443);font-size:11px}
 #${ID}-panel .ct-town-result{padding:7px;border-radius:5px;background:var(--ct-theme-surface,#1b3441);min-height:27px;overflow-wrap:anywhere;margin:7px 0}
 #${ID}-panel .ct-town-note{font-size:11px;color:var(--ct-theme-muted,#b4ccdb)}
 #${ID}-panel .ct-town-smallbuttons{display:flex;gap:5px;flex-wrap:wrap}
 #${ID}-panel button[disabled]{opacity:.45;cursor:not-allowed}
 #${ID}-joystick{position:fixed;right:17px;bottom:23px;z-index:9999;box-sizing:border-box;width:164px;height:164px;max-width:calc(100vw - 8px);max-height:calc(100vh - 8px);border-radius:28px;background:var(--ct-theme-panel,#142a38e8);border:2px solid var(--ct-theme-border,#7096ad);display:none;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(3,minmax(0,1fr));padding:10px;gap:4px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:contain;box-shadow:0 3px 12px #0008}
 #${ID}-inline-dpad{display:flex;justify-content:center;align-items:flex-start;position:relative;box-sizing:border-box;width:100%;max-width:100%;min-width:0;flex:0 0 auto;clear:both;margin:4px 0;padding:8px;border:1px solid var(--ct-theme-border,#646464);border-radius:7px;background:var(--ct-theme-panel,#242424);overflow:hidden}
 #christmastownroot [data-ns-pad-reserve]{min-height:var(--ns-pad-reserve)!important}
 #christmastownroot [data-ns-pad-message-gap]{margin-top:var(--ns-pad-message-gap)!important}
 #christmastownroot [data-ns-pad-message-flow]{position:relative!important;top:auto!important;bottom:auto!important}
 #${ID}-inline-dpad[hidden]{display:none!important}
 #${ID}-inline-dpad #${ID}-joystick{position:relative;inset:auto;z-index:0;flex:none;max-width:100%;max-height:none;margin:0;box-shadow:none}
 #${ID}-inline-dpad .ct-dpad-drag-ring{cursor:default}
 #${ID}-joystick .ct-dpad-drag-ring{position:absolute;inset:0;border:3px solid var(--ct-theme-border,#82a4b4);border-radius:inherit;box-sizing:border-box;cursor:grab;touch-action:none;z-index:0}
 #${ID}-joystick[data-position-locked="true"] .ct-dpad-drag-ring{cursor:default;border-color:var(--ct-theme-border,#526f7e)}
 #${ID}-joystick[data-dragging="true"] .ct-dpad-drag-ring{cursor:grabbing;border-color:var(--ct-theme-accent,#b8e6f6)}
 #${ID}-joystick button{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;min-height:0;margin:0;padding:0;background:var(--ct-theme-button,#254457);color:var(--ct-theme-text,#f3faff);border:1px solid var(--ct-theme-border,#89aabd);border-radius:11px;font:bold 20px/1 system-ui,Arial,sans-serif;touch-action:none;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
 #${ID}-joystick button[data-dir=north-west]{--dpad-arrow-angle:-135deg;grid-column:1;grid-row:1}
 #${ID}-joystick button[data-dir=north]{--dpad-arrow-angle:-90deg;grid-column:2;grid-row:1}
 #${ID}-joystick button[data-dir=north-east]{--dpad-arrow-angle:-45deg;grid-column:3;grid-row:1}
 #${ID}-joystick button[data-dir=west]{--dpad-arrow-angle:180deg;grid-column:1;grid-row:2}
 #${ID}-joystick button[data-dir=east]{--dpad-arrow-angle:0deg;grid-column:3;grid-row:2}
 #${ID}-joystick button[data-dir=south-west]{--dpad-arrow-angle:135deg;grid-column:1;grid-row:3}
 #${ID}-joystick button[data-dir=south]{--dpad-arrow-angle:90deg;grid-column:2;grid-row:3}
 #${ID}-joystick button[data-dir=south-east]{--dpad-arrow-angle:45deg;grid-column:3;grid-row:3}
 #${ID}-joystick .ct-dpad-drag-ring{background:linear-gradient(135deg,#ffffff13,transparent 42%,#00000022);box-shadow:inset 0 0 0 1px #0007}
 #${ID}-joystick .ct-dpad-drag-ring::after{content:"";position:absolute;inset:5px;border:1px solid var(--ct-theme-border,#82a4b4);border-radius:inherit;opacity:.45;pointer-events:none}
 #${ID}-joystick button{box-shadow:inset 0 1px 0 #ffffff22,0 2px 2px #0005}
 #${ID}-joystick[data-dpad-style="rounded"]{width:176px;height:176px;border-radius:27px;gap:5px;padding:12px}
 #${ID}-joystick[data-dpad-style="rounded"] button{border-radius:12px}
 #${ID}-joystick[data-dpad-style="round"]{width:184px;height:184px;border-radius:50%;padding:13px;gap:4px;grid-template-columns:1fr 1.12fr 1fr;grid-template-rows:1fr 1.12fr 1fr}
 #${ID}-joystick[data-dpad-style="round"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=north-west]{border-radius:90% 10px 10px 10px;padding-top:6px;padding-left:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=north-east]{border-radius:10px 90% 10px 10px;padding-top:6px;padding-right:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=south-west]{border-radius:10px 10px 10px 90%;padding-left:6px;padding-bottom:6px}
 #${ID}-joystick[data-dpad-style="round"] button[data-dir=south-east]{border-radius:10px 10px 90% 10px;padding-right:6px;padding-bottom:6px}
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
 #${ID}-joystick[data-dpad-style="arcade"]{width:186px;height:186px;border-radius:9px;box-shadow:0 5px 0 var(--ct-theme-border,#526f7e),0 8px 14px #0008;padding:12px;gap:7px}
 #${ID}-joystick[data-dpad-style="arcade"] button{border-radius:7px;border:2px solid var(--ct-theme-border,#89aabd);box-shadow:0 3px 0 #0009,inset 0 3px 0 #ffffff22,inset 0 -2px 0 #0003}
 #${ID}-joystick[data-dpad-style="wide"]{width:238px;height:158px;border-radius:34px;padding:12px 16px;gap:5px;grid-template-columns:1.2fr 1fr 1.2fr}
 #${ID}-joystick[data-dpad-style="wide"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="wide"] button[data-dir=west],#${ID}-joystick[data-dpad-style="wide"] button[data-dir=east]{border-radius:24px}
 #${ID}-joystick[data-dpad-style="tall"]{width:158px;height:238px;border-radius:34px;padding:16px 12px;gap:5px;grid-template-rows:1.2fr 1fr 1.2fr}
 #${ID}-joystick[data-dpad-style="tall"] button{border-radius:18px}
 #${ID}-joystick[data-dpad-style="tall"] button[data-dir=north],#${ID}-joystick[data-dpad-style="tall"] button[data-dir=south]{border-radius:24px}
 #${ID}-joystick[data-dpad-style="compact"]{width:148px;height:148px;border-radius:16px;padding:8px;gap:3px}
 #${ID}-joystick[data-dpad-style="compact"] button{border-radius:5px;box-shadow:none}
 #${ID}-joystick[data-dpad-style="compact"] button svg{width:23px;height:23px}
 #${ID}-joystick[data-dpad-style="large"]{width:218px;height:218px;border-radius:38px;padding:14px;gap:7px}
 #${ID}-joystick[data-dpad-style="large"] button{border-radius:18px;border-width:2px}
 #${ID}-joystick[data-dpad-style="large"] button svg{width:36px;height:36px}
 #${ID}-joystick button svg{display:block;width:28px;height:28px;max-width:90%;max-height:90%;flex:none;pointer-events:none;transform:rotate(var(--dpad-arrow-angle,0deg))}
 #${ID}-joystick button[data-dir][aria-pressed="true"]{background:var(--ct-theme-active,#4b778d);border-color:var(--ct-theme-accent,#d3f4ff);color:var(--ct-theme-text,#fff);box-shadow:inset 0 0 5px #0005,0 0 0 1px var(--ct-theme-accent,#d3f4ff)!important;transform:translateY(1px)}
 #${ID}-joystick button:focus-visible{outline:2px solid var(--ct-theme-accent,#8bddff);outline-offset:-3px}

 #christmastownroot.bftd-map-wide :is(#ct-wrap,.ct-wrap){display:flex!important;flex-direction:column!important;max-width:100%!important;width:100%!important}
 @media(min-width:785px){
 #christmastownroot.bftd-map-wide :is(#ct-wrap,.ct-wrap) :is(.user-map-container,.map-overview){width:784px!important;max-width:100%!important;height:600px!important}
 }
 @media(max-width:784px){
 #christmastownroot.bftd-map-wide .user-map-container{width:100%!important}
 #christmastownroot.bftd-map-wide .map-overview{width:384px!important;max-width:100%!important;height:385px!important}
 }
 #${ID}-hints-panel{display:block;position:static;box-sizing:border-box;width:100%;max-width:100%;min-width:0;flex:0 0 auto;clear:both;margin:3px 0;background:var(--ct-theme-panel,var(--ct-panel-bg,#1b2630));color:var(--ct-theme-text,#e8f4fb);border:1px solid var(--ct-theme-border,#536d7c);border-radius:7px;font:12px Arial,system-ui,sans-serif;overflow:hidden}
 #${ID}-hints-panel[hidden]{display:none!important}
 #${ID}-hints-panel .ct-daily-checklist{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:7px 48px 7px 10px;background:var(--ct-theme-surface,#1b3441);color:var(--ct-theme-text,#d8f5e1);border-bottom:1px solid var(--ct-theme-border,#50616a);min-width:0;position:relative;min-height:42px;box-sizing:border-box}
 #${ID}-hints-panel .ct-daily-checklist[hidden]{display:none!important}
 #${ID}-hints-panel .ct-daily-refresh{position:absolute;right:8px;top:5px;display:grid;place-items:center;width:32px;height:32px;padding:0;border:1px solid var(--ct-theme-border,#50616a);border-radius:5px;background:var(--ct-theme-panel,#172630);color:var(--ct-theme-text,#e8f4fb);font:700 20px Arial,sans-serif;cursor:pointer;touch-action:manipulation}
 #${ID}-hints-panel .ct-daily-refresh:disabled{opacity:.55;cursor:wait}
 #${ID}-hints-panel .ct-daily-refresh-note{flex:1 0 100%;font-size:11px;color:var(--ct-theme-muted,#acc4d4)}
 #${ID}-hints-panel .ct-daily-task{display:inline-block;padding:3px 7px;border:1px solid var(--ct-theme-border,#50616a);border-radius:4px;font-size:12px;white-space:normal}
 #${ID}-hints-panel .ct-live-hints{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;background:var(--ct-theme-surface,#1b3441);color:var(--ct-theme-text,#d8f5e1);min-width:0}
 #${ID}-hints-panel .ct-live-hints[hidden]{display:none!important}
 #${ID}-hints-panel .ct-live-hints .ct-live-content{min-width:0;flex:1 1 160px;overflow-wrap:anywhere}
 #${ID}-hints-panel .ct-live-hints[data-card-mode="true"] .ct-live-content{flex:1 1 100%}
 #${ID}-hints-panel .ct-live-hints strong{flex-shrink:0;font-size:14px}
 /* Word Fixer only: title/count on the left, answer cards beside them. */
 #${ID}-hints-panel .ct-live-hints[data-word-inline="true"]{display:grid;grid-template-columns:minmax(0,105px) minmax(0,1fr);grid-template-rows:auto auto;column-gap:8px;row-gap:2px;align-items:center}
 #${ID}-hints-panel .ct-live-hints[data-word-inline="true"]>strong{grid-column:1;grid-row:1;align-self:end;overflow-wrap:anywhere}
 #${ID}-hints-panel .ct-live-hints[data-word-inline="true"]>.ct-live-content{display:contents}
 #${ID}-hints-panel .ct-live-hints[data-word-inline="true"] .ct-match-caption{grid-column:1;grid-row:2;align-self:start;margin:0;overflow-wrap:anywhere}
 #${ID}-hints-panel .ct-live-hints[data-word-inline="true"] .ct-match-grid{grid-column:2;grid-row:1 / span 2;min-width:0;align-self:center;padding:0}
 #${ID}-panel .ct-match-caption,#${ID}-hints-panel .ct-match-caption{display:block;color:var(--ct-theme-muted,#acc4d4);font-size:12px;margin-bottom:6px}
 #${ID}-panel .ct-match-grid,#${ID}-hints-panel .ct-match-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr));gap:6px;max-height:174px;overflow:auto;padding:2px;box-sizing:border-box}
 #${ID}-panel .ct-match-card,#${ID}-hints-panel .ct-match-card{display:flex;align-items:center;justify-content:center;min-height:34px;padding:5px 8px;box-sizing:border-box;border:1px solid var(--ct-theme-accent,#7bda9e);border-radius:6px;background:var(--ct-theme-panel,#172630);color:var(--ct-theme-text,#e8f4fb);font-weight:800;font-size:15px;text-align:center;overflow-wrap:anywhere;white-space:normal}
 #${ID}-panel .ct-hang-letters-title,#${ID}-hints-panel .ct-hang-letters-title{font-weight:700;margin:8px 0 4px;font-size:12px}
 #${ID}-panel .ct-hang-letter-grid,#${ID}-hints-panel .ct-hang-letter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,64px),1fr));gap:6px;padding:2px;box-sizing:border-box}
 #${ID}-panel .ct-hang-letter-card,#${ID}-hints-panel .ct-hang-letter-card{flex-direction:column;gap:2px;min-width:0;font-size:15px}
 #${ID}-panel .ct-hang-letter-chance,#${ID}-hints-panel .ct-hang-letter-chance{font-size:12px;font-weight:600;color:var(--ct-theme-muted,#acc4d4);white-space:nowrap}
 #${ID}-panel .ct-typo-card,#${ID}-hints-panel .ct-typo-card{cursor:pointer;min-height:44px;touch-action:manipulation;border-width:2px} 
 #${ID}-panel .ct-typo-card:active,#${ID}-hints-panel .ct-typo-card:active{filter:brightness(1.25)}
 /* Typocalypse: one fixed-height inline row on PC and PDA. */
 #${ID}-hints-panel .ct-live-hints[data-typo-stable="true"]{display:grid;grid-template-columns:max-content minmax(0,1fr);grid-template-rows:44px;gap:8px;align-items:center;overflow-anchor:none}
 #${ID}-hints-panel .ct-live-hints[data-typo-stable="true"][hidden]{display:none!important}
 #${ID}-hints-panel .ct-live-hints[data-typo-stable="true"] .ct-live-content{display:block;min-width:0;height:44px;max-height:44px;overflow:hidden}
 #${ID}-hints-panel .ct-live-hints[data-typo-stable="true"] .ct-typo-card{width:100%;height:44px;min-height:44px;max-height:44px;line-height:1.1;overflow:auto}
 #${ID}-hints-panel .ct-live-hints[data-typo-stable="true"] .ct-typo-waiting{display:flex;align-items:center;height:44px;color:var(--ct-theme-muted,#acc4d4);font-size:12px}
 [data-northstar-garland-row]{outline:3px solid #53ff72!important;outline-offset:0!important;box-shadow:0 0 0 2px #073315,0 0 12px 2px #39ff76!important}
 [data-northstar-claw-target="pending"]{outline:4px solid #29b6ff!important;outline-offset:-4px!important;box-shadow:inset 0 0 0 6px #072747,0 0 0 2px #124e91,0 0 13px 3px #2998ff!important}
 [data-northstar-claw-target="clicked"], [data-northstar-garland-tile]{outline:4px solid #8aff00!important;outline-offset:-4px!important;box-shadow:inset 0 0 0 6px #042b0a,0 0 0 2px #0a3010,0 0 13px 3px #58ff00!important}
 /* Suppress obsolete floating panels from an accidentally retained older Compass copy. */
 [id^="bftd-ct-v"][id$="-decoder"]{display:none!important}
 #${ID}-chest-inline{border-top:1px solid var(--ct-theme-border,#445b69);padding:7px 10px;background:var(--ct-theme-surface,#1b3441);color:var(--ct-theme-text,#d8f5e1)}
 #${ID}-chest-inline[hidden]{display:none!important}
 #${ID}-chest-inline .ct-chest-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 #${ID}-chest-inline .ct-next-code{font-weight:800;color:var(--ct-theme-accent,#bbf8b7);font-size:15px}
 #${ID}-chest-inline .ct-chest-count{margin-left:auto;color:var(--ct-theme-muted,#acc4d4)}
 #${ID}-chest-inline .ct-chest-refresh{display:inline-flex;align-items:center;justify-content:center;min-height:36px;flex:none;padding:5px 9px;border:1px solid var(--ct-theme-accent,#bbf8b7);border-radius:5px;background:var(--ct-theme-button,#2b4456);color:var(--ct-theme-text,#e8f4fb);font:700 12px/1.2 Arial,sans-serif;cursor:pointer;touch-action:manipulation;white-space:nowrap}
 #${ID}-chest-inline .ct-chest-refresh:focus-visible{outline:2px solid var(--ct-theme-accent,#bbf8b7);outline-offset:2px}
 #${ID}-chest-inline .ct-chest-checks{display:grid;gap:3px;max-height:180px;overflow-y:auto}
 #${ID}-chest-inline .ct-check-row{display:flex;align-items:center;gap:5px;padding-top:4px}
 #${ID}-chest-inline .ct-check-row span{min-width:60px}
 #${ID}-chest-inline .ct-check-row .ct-native-number-copy{flex:none;display:inline-flex;align-items:center;justify-content:center;pointer-events:none}
 #${ID}-chest-inline .ct-check-row .ct-number-unavailable{width:30px;height:28px;position:static!important;transform:none!important;opacity:1!important;visibility:visible!important;font-weight:700;background:transparent;border:1px solid var(--ct-theme-border,#647481);border-radius:4px;color:inherit}
 #${ID}-chest-inline .ct-native-number-copy{max-width:64px;max-height:64px;overflow:hidden;box-sizing:border-box}
 #${ID}-chest-inline .ct-check-row small,#${ID}-chest-inline .ct-chest-note{font-size:11px;color:var(--ct-theme-muted,#bed0dc)}
 /* Only native map decoration; keep the item-finder compass and hit areas. */
 /* Restore the specific native compass artwork selector used in v1.7.40. */
 #christmastownroot.bftd-map-clear .ct-user-wrap .user-map::before{display:none!important}
 html.bftd-native-compass-clear #christmastownroot .ct-user-wrap .user-map::before{display:none!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="overlay"]{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="surface"]{background-image:none!important;background-color:transparent!important;box-shadow:none!important;border-color:transparent!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-direction]{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-before]::before,
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-after]::after{opacity:0!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="host"]{background-image:var(--bftd-map-clean-background,none)!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-shadow]{box-shadow:none!important}
 #christmastownroot.bftd-clean-wreath img[alt='christmas wreath']{opacity:0!important}
 #christmastownroot.bftd-clean-snowball div[class^='moving-block'] img[alt^='santa']{opacity:0!important}
 `;
 document.head.appendChild(toolCss);
 const town=document.createElement('section');town.className='ct-town';town.id=ID+'-town';
 town.innerHTML=`<div class="ct-town-dropdowns">
 <details class="ct-town-dropdown" data-dropdown="display" name="${ID}-town-group"><summary aria-controls="${ID}-town-display" aria-expanded="false">Map & controls</summary></details>
 <details class="ct-town-dropdown" data-dropdown="help" name="${ID}-town-group"><summary aria-controls="${ID}-town-help" aria-expanded="false">Help</summary></details>
 <details class="ct-town-dropdown" data-dropdown="colours" name="${ID}-town-group"><summary aria-controls="${ID}-town-colours" aria-expanded="false">Colours</summary></details>
 </div><div class="ct-town-panels">
 <div class="ct-town-card" data-section="display" id="${ID}-town-display" hidden><section class="ct-control-group"><h4>🗺️ Display & manual controls</h4><label><input type="checkbox" data-pref="wideMap"> Expand map layout</label><label><input type="checkbox" data-pref="clearMapShading"> Clear native map compass, shading and direction letters</label><label><input type="checkbox" data-pref="showStatus"> Show ornament bonuses if visible</label><label><input type="checkbox" data-pref="dailyChecklist"> Show daily checklist (saved API key required)</label><div id="${ID}-bonuses" class="ct-town-note"></div></section><section class="ct-dpad-settings" aria-labelledby="${ID}-dpad-settings-title"><h4 id="${ID}-dpad-settings-title">D-Pad Settings</h4><label><input type="checkbox" data-pref="joystick"> Show touch D-pad</label><label><input type="checkbox" data-dpad-mode="floating"> Floating D-Pad</label><label><input type="checkbox" data-dpad-mode="inline"> Inline D-Pad</label><label><input type="checkbox" data-pref="dpadLocked"> Lock D-pad position</label><label>D-pad panel style <select data-pref="dpadStyle"><option value="rounded">Rounded square</option><option value="round">Classic circle</option><option value="octagon">Octagon</option><option value="bevel">Bevelled hex</option><option value="shield">Shield</option><option value="arcade">Arcade square</option><option value="wide">Wide controller</option><option value="tall">Tall controller</option><option value="compact">Compact square</option><option value="large">Large controller</option></select></label><label class="ct-dpad-size-setting">D-pad panel size <input type="range" min="60" max="100" step="1" data-pref="dpadSize" aria-label="D-pad panel size"><output id="${ID}-dpad-size-value">100%</output></label><label class="ct-dpad-size-setting">D-pad panel opacity <input type="range" min="10" max="100" step="1" data-pref="dpadOpacity" aria-label="D-pad panel opacity"><output id="${ID}-dpad-opacity-value">100%</output></label><p class="ct-town-note">Hold a direction to move. Moving your finger or mouse does not change or release the direction; lift to stop. Diagonals hold two native arrow keys. Position locking applies to the floating D-pad only.</p></section><section class="ct-control-group"><h4>Mini-game helpers</h4><label><input type="checkbox" data-pref="wordHints"> Word Fixer</label><label><input type="checkbox" data-pref="hangmanHints"> Hangman</label><label><input type="checkbox" data-pref="typoHints"> Typocalypse</label><label><input type="checkbox" data-pref="garlandHints"> Garland Assemble</label><label><input type="checkbox" data-pref="clawHints"> Santa Claws</label><label><input type="checkbox" data-pref="cleanWreath"> Make wreath decoration transparent</label><label><input type="checkbox" data-pref="cleanSnowball"> Make Snowball Shooter visuals transparent</label></section></div>
 <div class="ct-town-card" data-section="colours" id="${ID}-town-colours" hidden></div>
 <div class="ct-town-card" data-section="help" id="${ID}-town-help" hidden>
 <div class="ct-help-grid">
 <div class="ct-help-column">
 <section class="ct-help-topic">
 <h4>Compass &amp; colours</h4>
 <p>The NorthStar logo at the top-left of the map means no eligible item is detected. When a gift, chest or key is found in Torn's loaded map, the arrow points towards the nearest enabled item and takes on its highlight colour. Follow it manually; the compass cannot reveal unloaded objects.</p>
 <p>Rings surround loaded items and NPCs. Santa, Grinch and other NPCs have rings only, not compass directions. Grinch uses the Other NPCs colour. The arrow and searching logo stay attached to the map in both map sizes.</p>
 <p><strong>Default highlight colours</strong> (your saved colours may differ):</p>
 <ul class="ct-help-colours">${[...keys.map(k=>defs[k]),['Santa',toolsDefault.santaColor],['Other NPCs (including Grinch)',toolsDefault.npcColor]].map(([label,colour])=>'<li><span class="ct-help-swatch" style="background:'+colour+'" aria-hidden="true"></span><span>'+esc(label)+'</span></li>').join('')}</ul>
 <p>Open <strong>Colours</strong> to customise the rings, select item alert sounds and reset the default colours. Under <strong>Map &amp; controls</strong>, choose which item and NPC types to show, adjust ring spacing, independently show the compass or rings, optionally show the target name under the arrow, or switch off the item compass and rings. Alerts notify you when a new eligible target is detected. Below Sound volume, Enable ring glow turns the coloured glow on or off independently of the rings; Ring glow intensity adjusts it from 0–100% (enabled at 100% by default). The thin black ring edges remain visible with glow off. The Compass Settings section contains Show compass and Show compass target name, and lets you independently choose your matching header/searching logo, compass frame and directional arrow. Each selection is saved locally.</p>
 </section>
 <section class="ct-help-topic">
 <h4>Inventory &amp; market values</h4>
 <p>Inventory tracks confirmed Christmas Town rewards earned, not the items currently in your Torn inventory. Opening a gift or chest, collecting keys, minigame and Santa rewards, coupon exchanges and Bucks purchases can be recorded. Simply seeing an item is not a pickup. Selling or using an item later does not reduce earned totals.</p>
 <dl>
 <dt>Event year &amp; totals</dt><dd>Select the year to view that event's reward items, chests, keys, Bucks spent and market estimates. Live Bucks, exchange coupons and ornament bonuses reflect the current game when known, not that historical year.</dd>
 <dt>Items found &amp; Ornaments</dt><dd>Expand the dropdowns to view quantities, artwork, item IDs and prices or owned ornaments and their bonuses. Sort items and use known item IDs to open Torn's Item Market. Inventory opening reloads saved data; missing artwork can load on opening.</dd>
 <dt>Optional API | Recommended</dt><dd>Live reward tracking works without a key. Create a custom key with Christmas Town log and Torn items access, then Save Key. NorthStar reconciles verified logs for the selected event year on page load, Inventory opening or year changes; there is no scheduled log scan. Incomplete scans retain existing history. An accepted key also enables official item price updates. Without a key only cached official prices are shown; other items are Unpriced. Market values are estimates, and Average Item Value uses priced quantities only.</dd>
 <dt>Privacy &amp; export</dt><dd>Reward records and your saved key are local to this browser and separated by account. The key is stored unencrypted and sent only to Torn's API. Forget Key stops log sync; manual helpers and live tracking stay available. Export Inventory HTML saves a read-only report without the API section or key. It is not an importable backup.</dd>
 </dl>
 </section>
 </div>
 <div class="ct-help-column">
 <section class="ct-help-topic">
 <h4>Minigame &amp; chest helpers</h4>
 <p>Start the game normally. Hints appear below Your NorthStar or directly on the game board. Each minigame helper can be switched off in Map &amp; controls.</p>
 <dl>
 <dt>Combination chest</dt><dd>Enter the suggested digits manually and press Unlock. Try the three randomly recommended distinct numbers from 1–9. Each discovery recommendation uses only numbers not previously recommended or checked. Once three correct digits are known or discovery is exhausted, all codes consistent with confirmed results are listed. Red = absent, orange = correct digit in the wrong spot, green = correct position. The helper reads the displayed digits and colours automatically, and mirrors their native paint in the check history. If it cannot read a result, it waits rather than guessing. A remaining candidate is not a guaranteed answer.</dd>
 <dt>Word Fixer</dt><dd>Read the suggested answer cards beside the heading and drag Torn's letters into order yourself. Cards stay visible during the entire level, including drags. The next answer appears when the next visible puzzle is recognised; unrecognised puzzles show Unknown word.</dd>
 <dt>Hangman</dt><dd>Possible words match the revealed letters in their exact positions and counts, excluding confirmed wrong guesses. Suggested letter percentages estimate the chance of a match among the remaining candidates. Choose and guess letters yourself.</dd>
 <dt>Typocalypse</dt><dd>Tap or click the single word card to enter that currently visible word into Torn's own textbox. The next visible word replaces it in the same row. Hidden or clipped words are not offered. Every word requires its own click; no automatic entry or submit action.</dd>
 <dt>Garland Assemble</dt><dd>Follow the green highlight on the board and rotate the indicated tile yourself. The guide moves to the next required rotation when the board changes; unrecognised tile layouts may not produce guidance.</dd>
 <dt>Santa Claws</dt><dd>Manually click the blue-outlined cat and dog targets. A clicked target turns green. New images are checked as they appear; unfamiliar artwork may not be recognised.</dd>
 <dt>Christmas Wreath &amp; Snowball Shooter</dt><dd>Optional appearance settings make supported decoration images transparent while keeping native game controls. They do not solve or play the games.</dd>
 </dl>
 <p>All hints are advisory. NorthStar does not automatically move, unlock chests or complete minigames.</p>
 </section>
 <section class="ct-help-topic">
 <h4>Daily checklist</h4>
 <p>Requires a saved API key for the active Torn account. The checklist appears above the map while daily tasks remain incomplete:</p>
 <ul><li>Complete five distinct eligible minigames (repeats do not advance the count).</li><li>Pick a Present.</li><li>Spin the Wheel.</li><li>Collect Santa's daily gifts.</li></ul>
 <p>Confirmed reward feedback and recognised current-day activity logs update progress automatically. Completed tasks disappear; when all are done, the checklist hides until the next TCT (UTC) day. Viewing a previous inventory year does not change today's checklist.</p>
 <p>Use Map &amp; controls → Show daily checklist to hide or restore it without deleting progress. If a completed task is still listed, tap the refresh icon at the right of the checklist to check today\u2019s logs with your saved key. Daily checklist log diagnostics is inside Optional API | Recommended.</p>
 </section>
 </div>
 </div></div>
 </div><div hidden aria-hidden="true" style="display:none!important"><input type="hidden" id="${ID}-jumble"><input type="hidden" id="${ID}-hang-pattern"><input type="hidden" id="${ID}-hang-wrong"><div id="${ID}-word-answer"></div><div id="${ID}-hang-answer"></div><div id="${ID}-typo"></div><div id="${ID}-game-status"></div></div>`;
 const settingsBody=panel.querySelector('.bftd-body');
 const liveHints=document.createElement('div');liveHints.className='ct-live-hints';liveHints.hidden=true;liveHints.setAttribute('role','status');liveHints.innerHTML='<strong></strong><div class="ct-live-content" tabindex="0"></div>';
 const helperSlot=document.createElement('section');helperSlot.id=ID+'-hints-panel';helperSlot.className='ct-helper-slot';helperSlot.hidden=true;helperSlot.setAttribute('aria-label','Christmas Town live hints');helperSlot.appendChild(liveHints);

 // Daily checklist: positive evidence only, isolated by Torn account and UTC/TCT day.
 const DAILY_KEY='ct-northstar-daily-v1:';
 const dailyPanel=document.createElement('div');dailyPanel.className='ct-daily-checklist';dailyPanel.hidden=true;dailyPanel.setAttribute('role','status');helperSlot.insertBefore(dailyPanel,liveHints);
 const dailyRefreshButton=document.createElement('button');dailyRefreshButton.type='button';dailyRefreshButton.className='ct-daily-refresh';dailyRefreshButton.textContent='↻';dailyRefreshButton.title='Refresh daily checklist';dailyRefreshButton.setAttribute('aria-label','Refresh daily checklist');
 let dailyRefreshBusy=false,dailyRefreshNote='',dailyRefreshContext='';
 dailyRefreshButton.addEventListener('click',async e=>{
  if(!e.isTrusted||dailyRefreshBusy||!active()||!townPrefs.dailyChecklist)return;
  const owner=dailyOwner();if(!owner||!readSavedLogKey(owner))return;
  const context=owner+'|'+dailyDay();dailyRefreshContext=context;dailyRefreshBusy=true;dailyRefreshNote='';
  dailyRefreshButton.disabled=true;dailyRefreshButton.textContent='…';dailyRefreshButton.setAttribute('aria-label','Refreshing daily checklist');dailyRendered='';syncHelperSlot();
  try{const note=await refreshDailyChecklistLogs();if(dailyRefreshContext===context)dailyRefreshNote=note||'';}
  catch(_){if(dailyRefreshContext===context)dailyRefreshNote='Could not refresh. Please try again.';}
  finally{dailyRefreshBusy=false;dailyRefreshButton.disabled=false;dailyRefreshButton.textContent='↻';dailyRefreshButton.setAttribute('aria-label','Refresh daily checklist');dailyRendered='';syncHelperSlot();}
 });
 let dailyMemory=null,dailyTextOwner='',dailyVisibleClaims=null,dailyRendered='',dailyNativeGame='',dailyNativeOwner='';
 function dailyDay(at=Date.now()){return new Date(at).toISOString().slice(0,10);}
 function dailyGame(raw){
  if(typeof raw!=='string'&&typeof raw!=='number')return '';
  const n=String(raw).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^game/,'');
  if(/^(?:wordfixer|fixword)$/.test(n))return 'word';
  if(/^hangman$/.test(n))return 'hang';
  if(/^typocalypse$/.test(n))return 'typo';
  if(/^(?:garlandassemble|grasslandassemble|garland)$/.test(n))return 'garland';
  if(/^santaclaw[sz]?$/.test(n))return 'claw';
  if(/^(?:snowballshooter|snowballshooting|snowball)$/.test(n))return 'snowball';
  if(/^(?:wreath|wreathdecorat(?:ion|ing|or)|decorat(?:e|ing|ion)wreath)$/.test(n))return 'wreath';
  if(/^(?:gingerbread|gingerbreadhouse|gingerbreadman)$/.test(n))return 'gingerbread';
  return '';
 }
 function dailyActivityText(raw){
  if(typeof raw!=='string')return '';
  let v=raw.slice(0,500);
  try{if(/%[\da-f]{2}/i.test(v))v=decodeURIComponent(v);}catch(_){}
  return v.replace(/&(?:amp|quot|apos|nbsp|#39|#x27);/gi,m=>({ '&amp;':'&','&quot;':'"','&apos;':"'",'&nbsp;':' ','&#39;':"'",'&#x27;':"'" }[m.toLowerCase()]||' '))
   .replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
 }
 function dailyTask(raw){
  if(raw&&typeof raw==='object')return [raw.name,raw.title,raw.type,raw.label,raw.value,raw.activity].map(v=>typeof v==='string'?dailyTask(v):'').find(Boolean)||'';
  if(typeof raw!=='string')return '';
  const n=dailyActivityText(raw).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^(?:(?:christmastown|christmas|minigame|game|daily|activity|rewardfrom|reward|prizefrom|from))+/,'').replace(/(?:minigame|game|activity|reward|prize|completed|completion|claimed|received)$/,'');
  if(/claw|grinch|snowball|shoot|hangman|typocalypse|garland|wreath|gingerbread|wordfixer|chest|couponexchange/.test(n))return '';
  if(/^(?:(?:npc)?santa(?:claus)?(?:s)?(?:gifts?|presents?|visit|npc|dailygifts?|dailyreward)?|(?:visit|visiting|visited|meet|meeting|collect|claim|receive)(?:the)?santa(?:claus)?(?:s)?(?:gifts?|presents?)?)$/.test(n))return 'santa';
  if(/^(?:present(?:pick(?:er|ing)?|selection)?|(?:pick(?:ing|ed)?|select(?:ing|ed)?|choose|choosing|chose|open(?:ing|ed)?)(?:out)?(?:a|the|your)?(?:daily|christmas)?present)$/.test(n))return 'present';
  if(/^(?:(?:spin(?:ning)?|spun)(?:the|a)?(?:christmas|xmas)?wheel|(?:christmas|xmas)?wheel(?:spin|spinning|offortune|ofchristmas)?|spinningwheel)$/.test(n))return 'wheel';
  return '';
 }
 function dailyClaim(raw){
  if(typeof raw!=='string')return '';
  const t=dailyActivityText(raw).replace(/^\s*(?:\d\d:\d\d(?::\d\d)?(?:\s*TCT)?\s*[-–:]?\s*)?/i,'');
  if(/\b(?:failed|unsuccessful|could not|did not|haven't|not yet|try again|already (?:claimed|received|played))\b/i.test(t))return '';
  const c=christmasRewardClaim(t);
  if(c)return {'Santa gift':'santa','Present Pick':'present','Spin The Wheel':'wheel'}[c.type]||'';
  if(/^you\s+(?:visited|met|spoke to|found)\s+santa(?: claus)?\s+and\s+(?:received|got|were given|claimed)\s+\S/i.test(t)||/^you\s+(?:received|collected|claimed|were given)\s+.+\s+from\s+santa(?: claus)?[.!]?$/i.test(t))return 'santa';
  if(/^you\s+(?:picked|selected|chose|opened)\s+(?:out\s+)?(?:a|the|your)\s+(?:Christmas\s+)?present\s+and\s+(?:received|got|won|found)\s+\S/i.test(t)||/^you\s+(?:received|won|got|found)\s+.+\s+(?:from|by|for)\s+(?:the\s+)?(?:present pick|picking (?:out )?a present)[.!]?$/i.test(t))return 'present';
  if(/^you\s+spun\s+(?:the\s+)?(?:christmas\s+)?wheel\s+and\s+(?:received|won|got|landed on)\s+\S/i.test(t)||/^you\s+(?:received|won|got)\s+.+\s+(?:from|by|for)\s+(?:spinning\s+)?(?:the\s+)?(?:christmas\s+)?wheel[.!]?$/i.test(t))return 'wheel';
  return '';
 }
 function dailyActivityFields(d){
  return Object.entries(d||{}).filter(([k])=>/^(?:minigame(?:id|name|type|title|label)?|game(?:id|name|type|title|label)?|activity(?:name|type)?|source(?:name|type)?|rewardtype|type|event|action|npc(?:name|type)?)$/i.test(k.replace(/[_ -]/g,'')));
 }
 function dailyOwner(){return accountValid(accountId)&&identityFromPage()?.id===accountId?accountId:'';}
 function dailyState(owner,at=Date.now()){
  const day=dailyDay(at),empty={owner,day,games:[],apiGames:[],apiUnknown:[],tasks:[]};
  const validate=(v)=>v&&v.owner===owner&&v.day===day;
  const merged={...empty};
  for(const v of [dailyMemory,(()=>{try{return JSON.parse(localStorage.getItem(DAILY_KEY+owner)||'null');}catch(_){return null;}})()]){
   if(!validate(v))continue;
   for(const k of ['games','apiGames','apiUnknown','tasks'])if(Array.isArray(v[k]))merged[k]=[...new Set(merged[k].concat(v[k].filter(x=>typeof x==='string'&&x.length<=80)))].slice(0,30);
  }
  dailyMemory=merged;return merged;
 }
 function dailyCount(v){
  // Opaque API minigame IDs may be the same as named live games. Do not add the two blindly.
  const named=new Set([...v.games,...v.apiGames]).size;
  return Math.min(5,Math.max(named,v.apiGames.length+v.apiUnknown.length));
 }
 function recordDaily(owner,evidence,at=Date.now()){
  if(!owner||dailyOwner()!==owner||dailyDay(at)!==dailyDay())return;
  const v=dailyState(owner),before=JSON.stringify(v);
  for(const e of evidence){
   if(!e)continue;
   const k=e.task?'tasks':e.api?(e.unknown?'apiUnknown':'apiGames'):'games',value=e.task||e.game;
   if(value&&!v[k].includes(value)&&v[k].length<30)v[k].push(value);
  }
  if(JSON.stringify(v)!==before){try{localStorage.setItem(DAILY_KEY+owner,JSON.stringify(v));}catch(_){}}
  dailyMemory=v;
 }
 function dailyEvidenceFromLog(log){
  const title=dailyActivityText(String(log?.details?.title||log?.title||'')).toLowerCase(),rawCategory=log?.details?.category??log?.category,category=String(typeof rawCategory==='object'&&rawCategory?rawCategory.name??rawCategory.id:rawCategory||'').toLowerCase().trim(),d=log?.data||{};
  if((category&&category!=='christmas town'&&category!=='210')||(!category&&!/^christmas town\s/.test(title))||Number(log.details?.id)===8931||/fail|lost|missed|unsuccessful|attempt|cancel|deposit|purchase|exchange|find item|find key/.test(title))return [];
  if(d.success===false||d.won===false||/^(?:failure|fail|failed|lost|cancelled|error|preview)$/.test(String(d.status||'').toLowerCase()))return [];
  const t=title.replace(/^christmas town\s+/,'').replace(/\s+\(legacy\)$/,'');
  const fields=dailyActivityFields(d).map(([,v])=>v);
  const claims=[d.message,d.text,d.description,log.message,log.text,log.description,log.details?.description,log.details?.text,log.details?.message].map(dailyClaim).filter(Boolean);
  const rewardTitle=/^(?:coupon receive|receive coupons?|coupons? received|items?|money|bucks|christmas bucks|ornaments?|hat|reward|prize)(?:\s+(?:receive|received|award|awarded|reward|won|claim|claimed))?$/.test(t);
  const namedTitle=t.match(/^(.+?)\s+(?:rewards?|prizes?|items?|money|bucks|ornaments?|gifts? received|completed|completion|claimed|received|won)$/)?.[1]||t.match(/^(?:rewards?|prizes?|items?|money|bucks|ornaments?|completed|claimed|received|won)\s+(?:from\s+)?(.+)$/)?.[1];
  const titleTask=dailyTask(namedTitle);
  const rewardFields=Object.keys(d).some(k=>/^(?:items?|rewarditems|receiveditems|rewards?|prizes?|bucks|christmasbucks|money|ornaments?|coupon(?:s|count)?|hat)$/i.test(k.replace(/_/g,'')));
  // Only verified category reward records, never matching item names or arbitrary user text.
  if(!rewardTitle&&!titleTask&&!claims.length&&!rewardFields)return [];
  const task=claims[0]||titleTask||fields.map(dailyTask).find(Boolean)||(rewardFields?dailyTask(t):'');
  if(task)return [{task}];
  const game=fields.map(v=>dailyGame(typeof v==='object'&&v?v.name??v.title??v.type:v)).find(Boolean);
  if(game)return [{game,api:true}];
  if(/^(?:coupon receive|receive coupons?|coupons? received)$/.test(t)){
   const raw=fields.find(x=>typeof x==='string'&&x.trim()||typeof x==='number'&&Number.isFinite(x));
   const id=String(raw??'').trim().toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,70);
   if(id&&!/^(?:none|null|unknown|0|coupon|christmastown)$/.test(id))return [{game:'id:'+id,api:true,unknown:true}];
  }
  return [];
 }
 // Current-day log diagnostics retain only the structured activity labels, not item names, accounts or credentials.
 let dailyLogAudit=null;
 function dailyAuditLabel(raw){
  if(raw&&typeof raw==='object'){const out={};for(const k of ['name','title','type','label','value','activity','id'])if(Object.hasOwn(raw,k)&&typeof raw[k]!=='object')out[k]=dailyAuditLabel(raw[k]);return out;}
  if(typeof raw==='number'&&Number.isFinite(raw))return raw;
  if(typeof raw!=='string')return '[omitted]';
  const text=dailyActivityText(raw);
  return /^[a-zA-Z0-9 _'().:-]{1,80}$/.test(text)&&!/\d{7,}/.test(text)&&!(/^[a-z0-9]{16}$/i.test(text)&&!dailyTask(text)&&!dailyGame(text))&&!/\b(?=[a-z0-9]{16}\b)(?=[a-z0-9]*\d)[a-z0-9]{16}\b/i.test(text)?text:'[omitted]';
 }
 function startDailyLogAudit(owner,at){
  dailyLogAudit={owner,day:dailyDay(at),at,rows:[],seen:new Set(),complete:false};
  renderDailyLogAudit(owner);
 }
 function renderDailyLogAudit(owner){
  const el=$('daily-log-details');if(!el)return;
  if(!dailyLogAudit||dailyLogAudit.owner!==owner||dailyLogAudit.day!==dailyDay()){const prompt='Open Inventory or reload Christmas Town to check current-day logs.';if(el.value!==prompt)el.value=prompt;return;}
  const a=dailyLogAudit,state=dailyState(owner);
  el.value=['NorthStar daily log diagnostic · '+a.day+' TCT',a.complete?'Current-day log scan complete.':'Current-day log scan partial or in progress.','Confirmed: '+(state.tasks.join(', ')||'none')+' | Minigames '+dailyCount(state)+'/5','Current-day log rows: '+a.seen.size,'Only structured activity labels and log types are shown (no API key or account ID).',...a.rows].join('\n');
 }
 function consumeDailyLogPage(owner,logs,at){
  if(dailyOwner()!==owner||dailyDay(at)!==dailyDay())return;
  if(!dailyLogAudit||dailyLogAudit.owner!==owner||dailyLogAudit.at!==at)startDailyLogAudit(owner,at);
  const evidence=[];
  for(const log of logs){
   const ts=Number(log?.timestamp);
   if(!Number.isSafeInteger(ts)||ts<=0||ts>Math.floor(at/1000)||dailyDay(ts*1000)!==dailyDay(at)||!/^[a-z0-9_-]{1,160}$/i.test(String(log.id||'')))continue;
   const category=String(log?.details?.category?.name??log?.details?.category?.id??log?.details?.category??'').toLowerCase();
   if(category!=='christmas town'&&category!=='210')continue;
   if(dailyLogAudit.seen.has(String(log.id)))continue;
   dailyLogAudit.seen.add(String(log.id));
   const matches=dailyEvidenceFromLog(log);evidence.push(...matches);
   if(dailyLogAudit.rows.length<100){
    const fields=Object.fromEntries(dailyActivityFields(log.data).map(([k,v])=>[k,dailyAuditLabel(v)]));
    if(Object.keys(fields).length||matches.length)dailyLogAudit.rows.push(new Date(ts*1000).toISOString().slice(11,19)+' | '+dailyAuditLabel(log.details?.title||'')+' (#'+(Number(log.details?.id)||0)+') | '+JSON.stringify(fields)+' | '+(matches.map(x=>x.task||x.game).join(', ')||'unmatched'));
   }
  }
  recordDaily(owner,evidence,at);renderDailyLogAudit(owner);
 }
 function finishDailyLogAudit(owner,at){
  if(dailyLogAudit?.owner===owner&&dailyLogAudit.at===at){dailyLogAudit.complete=true;renderDailyLogAudit(owner);}
 }
 function observeDailyText(rawClaims,now){
  const owner=dailyOwner();if(!owner)return;
  const key=owner+'|'+dailyDay(now);
  const current=new Map(rawClaims);
  if(dailyTextOwner!==key||!dailyVisibleClaims){dailyTextOwner=key;dailyVisibleClaims=current;return;}
  const evidence=[];for(const [raw,task] of current)if(!dailyVisibleClaims.has(raw))evidence.push({task});
  dailyVisibleClaims=current;if(evidence.length)recordDaily(owner,evidence,now);
 }
 function dailyResponseEvidence(url,data,request,rememberedGame){
  if(!data||typeof data!=='object'||data.error||data.success===false||/^(?:error|fail|failed|failure|denied|invalid|lost)$/.test(String(data.status||'').toLowerCase()))return [];
  const route=String(url).match(/christmas_town\.php\?q=([a-z0-9_]+)/i)?.[1]?.toLowerCase()||'';
  const action=String(request.body?.action||'').toLowerCase(),cell=data.mapData?.cellEvent,trigger=data.mapData?.trigger;
  if(/^(?:preview|quote|list|init|status|cancel)$/.test(action))return [];
  const claims=[data.message,data.text,trigger?.message,cell?.message].map(dailyClaim).filter(Boolean);
  if(claims.length)return claims.map(task=>({task}));
  const prizes=[data.prizes,cell?.prizes,data.awardedItems].some(x=>Array.isArray(x)&&x.length>0);
  const success=data.success===true||String(data.status||'').toLowerCase()==='success';
  const won=data.won===true||data.win===true||data.completed===true&&success||/^congratulations\b/i.test(String(data.message||''));
  const finished=data.finished===true||data.completed===true||data.won===true||data.win===true;
  const task=[route,request.body?.gameType,data.gameType,data.rewardType,cell?.type,cell?.name].map(dailyTask).find(Boolean);
  if(task&&(route==='minigameaction'||/santa|present|wheel/.test(route)||route==='move')&&prizes&&(success||finished||won))return [{task}];
  const game=dailyGame(request.body?.gameType)||dailyGame(data.gameType)||rememberedGame;
  if(action!=='start'&&route==='minigameaction'&&game&&((finished&&won)||(finished&&prizes)||(prizes&&won)))return [{game}];
  return [];
 }
 function captureDailyResponse(url,data,request){
  const owner=dailyOwner();if(!owner||request.account!==owner||dailyDay(request.dailyAt||Date.now())!==dailyDay())return;
  if(/q=miniGameAction(?:&|$)/i.test(url)&&String(request.body?.action||'').toLowerCase()==='start'){
   dailyNativeGame=dailyGame(request.body?.gameType);dailyNativeOwner=owner+'|'+dailyDay();
  }
  const evidence=dailyResponseEvidence(url,data,request,dailyNativeOwner===owner+'|'+dailyDay()?dailyNativeGame:'');
  if(evidence.length)recordDaily(owner,evidence);
 }
 function renderDailyChecklist(){
  if(!active())return;
  const owner=dailyOwner();if(!owner||!readSavedLogKey(owner)){dailyPanel.hidden=true;renderDailyLogAudit('');return;}if(!townPrefs.dailyChecklist){dailyPanel.hidden=true;return;}
  const state=dailyState(owner),count=dailyCount(state),remaining=[];
  if(count<5)remaining.push('Minigames '+count+'/5');
  for(const [key,label] of [['present','Pick a Present'],['wheel','Spin the Wheel'],['santa','Santa gifts']])if(!state.tasks.includes(key))remaining.push(label);
  dailyPanel.hidden=!remaining.length;
  const context=owner+'|'+state.day;if(dailyRefreshContext!==context){dailyRefreshContext=context;dailyRefreshNote='';}
  const signature=context+'|'+remaining.join('|')+'|'+dailyRefreshNote;
  if(signature===dailyRendered)return;
  dailyRendered=signature;dailyPanel.textContent='';
  if(!remaining.length)return;
  const heading=document.createElement('strong');heading.textContent='Daily checklist';dailyPanel.appendChild(heading);
  for(const label of remaining){const card=document.createElement('span');card.className='ct-daily-task';card.textContent='☐ '+label;dailyPanel.appendChild(card);}
  dailyPanel.appendChild(dailyRefreshButton);
  if(dailyRefreshNote){const note=document.createElement('small');note.className='ct-daily-refresh-note';note.textContent=dailyRefreshNote;dailyPanel.appendChild(note);}
 }

 // Move the original live settings nodes, preserving inputs, handlers and persisted values.
 town.querySelector('[data-section="colours"]').appendChild(settingsBody.querySelector('.bftd-colour-settings'));
 town.querySelector('[data-section="display"]').appendChild(settingsBody.querySelector('.bftd-map-settings'));
 settingsBody.appendChild(town);
 // Update only our artwork nodes when the user chooses a style.
 let compassStylesMigrated=false;
 for(const [key,,list] of compassStyleGroups){const chosen=compassStyleChoice(list,townPrefs[key])[0];if(townPrefs[key]!==chosen){townPrefs[key]=chosen;compassStylesMigrated=true;}}
 if(compassStylesMigrated)saveTools();
 const compassFrameNode=document.createElement('div');compassFrameNode.className='bftd-compass-frame';
 compassFrameNode.setAttribute('aria-hidden','true');compass.insertBefore(compassFrameNode,compass.firstChild);
 function applyCustomCompassArtwork(){
  const logo=compassStyleChoice(northstarLogos,townPrefs.northstarLogo)[2];
  const header=panel.querySelector('.northstar-logo');
  if(header&&header.getAttribute('src')!==logo)header.setAttribute('src',logo);
  if(searchLogo.getAttribute('src')!==logo)searchLogo.setAttribute('src',logo);
  const frame=compassStyleChoice(compassFrames,townPrefs.compassFrame);
  compass.dataset.customFrame='true';
  compass.dataset.frameStyle=frame[0];
  const layout=townPrefs.compassLayout==='center'?'center':'corner';
  compass.dataset.compassLayout=layout;
  const frameHtml=frameArtwork(layout==='center'?compassStyleChoice(compassSideFrames,frame[0])[2]:frame[2],'target');
  if(compassFrameNode.innerHTML!==frameHtml)compassFrameNode.innerHTML=frameHtml;
  const needle=compass.querySelector('.bftd-needle'),arrow=compassArrowArtwork(compassStyleChoice(compassArrows,townPrefs.compassArrow)[2],'target');
  if(needle&&needle.innerHTML!==arrow)needle.innerHTML=arrow;
  fitCompassTargetLabels();
 }
 const compassStylePanel=document.createElement('section');compassStylePanel.className='ct-control-group';
 const artHeading=document.createElement('h4');artHeading.textContent='Compass Settings';compassStylePanel.appendChild(artHeading);
 // Reparent the native NorthStar checkbox labels, preserving their IDs, state and event wiring.
 for(const selector of ['#'+ID+'-show-compass','[data-pref="compassTargetLabels"]']){
  const row=town.querySelector(selector)?.closest?.('label');if(row)compassStylePanel.appendChild(row);
 }
 const layoutRow=document.createElement('label');layoutRow.className='ct-compass-layout-row';
 const layoutTitle=document.createElement('span');layoutTitle.textContent='Compass layout';
 const layoutSelect=document.createElement('select');layoutSelect.setAttribute('aria-label','Compass layout');
 for(const [id,name] of [['corner','Top-left · vertical names'],['center','Top-centre · side names']]){const opt=document.createElement('option');opt.value=id;opt.textContent=name;layoutSelect.appendChild(opt);}
 layoutSelect.value=townPrefs.compassLayout==='center'?'center':'corner';layoutRow.append(layoutTitle,layoutSelect);compassStylePanel.appendChild(layoutRow);
 const framePreviews=[];
 function refreshFramePreviews(){
  const side=townPrefs.compassLayout==='center';
  for(const [id,preview,art] of framePreviews){
   preview.className='ct-artwork-preview ct-frame-preview'+(side?' ct-side-frame-preview':'');
   preview.innerHTML=frameArtwork(side?compassStyleChoice(compassSideFrames,id)[2]:art,'preview-'+id)+'<span class="ct-mini-needle">'+compassArrows[0][2]+'</span>';
  }
 }
 layoutSelect.addEventListener('change',()=>{townPrefs.compassLayout=layoutSelect.value==='center'?'center':'corner';saveTools();applyCustomCompassArtwork();refreshFramePreviews();if(typeof followCompassViewport==='function')followCompassViewport();});
 for(const [key,title,list] of compassStyleGroups){
  const group=document.createElement('details');group.className='ct-artwork-group';
  const summary=document.createElement('summary');group.appendChild(summary);
  const grid=document.createElement('div');grid.className='ct-artwork-grid';group.appendChild(grid);
  const cards=[];
  const refresh=()=>{summary.textContent=title+' · '+compassStyleChoice(list,townPrefs[key])[1];for(const [id,button] of cards)button.setAttribute('aria-pressed',String(id===townPrefs[key]));};
  for(const [id,name,art] of list){
   const button=document.createElement('button');button.type='button';button.className='ct-artwork-card';button.dataset.artwork=id;
   const preview=document.createElement('span');preview.className='ct-artwork-preview';preview.setAttribute('aria-hidden','true');
   if(key==='northstarLogo'){const image=document.createElement('img');image.setAttribute('src',art);image.alt='';preview.appendChild(image);}
   else if(key==='compassFrame'){framePreviews.push([id,preview,art]);}
   else preview.innerHTML=compassArrowArtwork(art,'preview-'+id);
   const label=document.createElement('span');label.textContent=name;
   button.append(preview,label);grid.appendChild(button);cards.push([id,button]);
   button.addEventListener('click',()=>{townPrefs[key]=id;saveTools();applyCustomCompassArtwork();refresh();});
  }
  refresh();compassStylePanel.appendChild(group);
 }
 refreshFramePreviews();
 town.querySelector('[data-section="display"]').appendChild(compassStylePanel);
 applyCustomCompassArtwork();
 for(const [key,suffix] of [['showCompass','show-compass'],['showRings','show-rings']]){
  const checkbox=town.querySelector('#'+ID+'-'+suffix);
  checkbox.checked=settings[key];
  checkbox.addEventListener('change',()=>{settings[key]=checkbox.checked;persist();scan();markNPCs();});
 }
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
 for(const [pref,label,visible] of [['santaColor','Santa','showSanta'],[null,'Grinch','showGrinch'],['npcColor','Other NPCs','showNPCs']]){
  if(pref){
   const box=document.createElement('div');box.className='bftd-item-setting';
   const row=document.createElement('label');row.className='bftd-color';row.textContent=label;
   const pick=document.createElement('input');pick.type='color';pick.dataset.npcColor=pref;pick.value=townPrefs[pref];
   pick.setAttribute('aria-label',label+' colour');
   pick.addEventListener('input',()=>{townPrefs[pref]=pick.value;saveTools();markNPCs();});
   row.append(pick);box.append(row);colorsBox.append(box);
  }
  const labelToggle=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=!!townPrefs[visible];
  labelToggle.append(checkbox,document.createTextNode(label));
  checkbox.addEventListener('change',()=>{townPrefs[visible]=checkbox.checked;saveTools();markNPCs();});
  filtersBox.append(labelToggle);
 }
 panel.querySelector('#'+ID+'-reset').addEventListener('click',()=>{
  for(const key of ['santaColor','npcColor']){townPrefs[key]=toolsDefault[key];const input=colorsBox.querySelector('[data-npc-color="'+key+'"]');if(input)input.value=townPrefs[key];}
  saveTools();markNPCs();
 });
 for(const el of town.querySelectorAll('[data-pref]')){
  const key=el.dataset.pref;if(!(key in townPrefs))continue;
  if(key==='compassTargetLabels'){
   el.checked=townPrefs.compassTargetLabels;
   el.addEventListener('change',()=>{townPrefs.compassTargetLabels=el.checked;saveTools();applyCompassAppearance();});
   continue;
  }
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
  el.addEventListener('change',()=>{if(key==='dpadStyle'){if(!dpadStyles.includes(el.value))return;releaseDirection();finishDpadDrag();}townPrefs[key]=el.type==='checkbox'?el.checked:el.value;saveTools();updateTownAppearance(key==='clearMapShading'||key==='wideMap');if(key==='wideMap')updateMapButton();if(key==='dailyChecklist'){syncHelperSlot();if(townPrefs.dailyChecklist&&readSavedLogKey(dailyOwner()))void maybeSyncLogs();}if(['wordHints','hangmanHints','typoHints','garlandHints','clawHints'].includes(key)){if(key==='wordHints')updateWordHint();if(key==='hangmanHints')updateHangHint();refreshMiniGame();}});
 }
 applyCompassAppearance();
 const modeBoxes=[...town.querySelectorAll('[data-dpad-mode]')];
 function syncDpadModeBoxes(){for(const box of modeBoxes)box.checked=box.dataset.dpadMode===townPrefs.dpadMode;}
 for(const box of modeBoxes)box.addEventListener('change',()=>{
  if(box.checked&&box.dataset.dpadMode!==townPrefs.dpadMode){
   releaseDirection();finishDpadDrag();townPrefs.dpadMode=box.dataset.dpadMode;saveTools();updateTownAppearance();
  }
  syncDpadModeBoxes();
 });
 syncDpadModeBoxes();
 const inlineDpadPanel=document.createElement('section');inlineDpadPanel.id=ID+'-inline-dpad';inlineDpadPanel.hidden=true;
 inlineDpadPanel.setAttribute('aria-label','Inline D-pad');
 const joystick=document.createElement('div');joystick.id=ID+'-joystick';joystick.setAttribute('role','group');joystick.setAttribute('aria-label','Manual eight-direction movement controls');
 joystick.innerHTML=`<div class="ct-dpad-drag-ring" title="Drag to reposition D-pad"></div><button type="button" data-dir="north-west" aria-label="Move north-west" title="North-west" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="north" aria-label="Move north" title="North" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="north-east" aria-label="Move north-east" title="North-east" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="west" aria-label="Move west" title="West" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="east" aria-label="Move east" title="East" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south-west" aria-label="Move south-west" title="South-west" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south" aria-label="Move south" title="South" aria-pressed="false">${compassArrowMarkup}</button><button type="button" data-dir="south-east" aria-label="Move south-east" title="South-east" aria-pressed="false">${compassArrowMarkup}</button>`;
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
 function applyAppearance(){const inline=resolvePalette('inline'),floating=resolvePalette('floating');for(const el of [panel,helperSlot,inlineDpadPanel])applyThemeTo(el,inline);applyThemeTo(joystick,townPrefs.dpadMode==='inline'?inline:floating);applyThemeTo(compass,floating);}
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
 // A diagonal is Torn's native held directional chord. Both key states
 // are set synchronously by the same physical gesture and released together.
 // No key repeat, sequence, movement timer, map click, or gameplay request.
 const dirKeys={north:['ArrowUp'],'north-east':['ArrowUp','ArrowRight'],east:['ArrowRight'],'south-east':['ArrowDown','ArrowRight'],south:['ArrowDown'],'south-west':['ArrowDown','ArrowLeft'],west:['ArrowLeft'],'north-west':['ArrowUp','ArrowLeft']};
 const keyNumbers={ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39};
 function sendKey(code,down){const n=keyNumbers[code];if(!n)return;document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:code,code,keyCode:n,which:n,bubbles:true,repeat:false}));}
 function releaseDirection(){
  const keys=heldKeys,btn=heldButton;heldKeys=[];heldButton=null;heldInput=null;heldId=null;
  if(btn)btn.setAttribute('aria-pressed','false');
  for(const code of [...keys].reverse())try{sendKey(code,false);}catch(_){}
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
  const inline=townPrefs.dpadMode==='inline';
  joystick.style.transformOrigin=inline?'top center':townPrefs.dpadPosition||dpadDrag&&dpadDrag.pos?'top left':'bottom right';
  joystick.style.transform='scale('+(townPrefs.dpadSize/100)+')';
  joystick.setAttribute('data-dpad-size',String(townPrefs.dpadSize));
  joystick.style.opacity=String(townPrefs.dpadOpacity/100);
  joystick.setAttribute('data-dpad-opacity',String(townPrefs.dpadOpacity));
  joystick.setAttribute('data-position-locked',String(inline||!!townPrefs.dpadLocked));
  joystick.querySelector('.ct-dpad-drag-ring').setAttribute('title',inline?'Inline D-pad':townPrefs.dpadLocked?'D-pad position locked':'Drag to reposition D-pad');
  if(inline){for(const side of ['left','top','right','bottom'])joystick.style[side]='auto';inlineDpadPanel.style.height=Math.ceil((joystick.offsetHeight||176)*townPrefs.dpadSize/100+18)+'px';return;}
  if(townPrefs.dpadLocked&&dpadDrag)finishDpadDrag();
  if(!dpadDrag&&(townPrefs.joystick||joystick.style.display!=='none'))positionDpad(townPrefs.dpadPosition);
 }
 function startDpadDrag(input,id,x,y,target){
  if(townPrefs.dpadMode==='inline'||townPrefs.dpadLocked||!townPrefs.joystick||!onRoute()||document.hidden||!active()||heldInput!==null||dpadDrag||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const rect=joystick.getBoundingClientRect();
  dpadDrag={input,id,x,y,left:rect.left,top:rect.top,pos:null};
  joystick.setAttribute('data-dragging','true');
  if(input==='pointer')try{target.setPointerCapture(id);}catch(_){}
  return true;
 }
 function moveDpadDrag(input,id,x,y){
  if(!dpadDrag||dpadDrag.input!==input||dpadDrag.id!==id||!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(townPrefs.dpadMode==='inline'||townPrefs.dpadLocked||!townPrefs.joystick||!onRoute()||document.hidden||!active()){finishDpadDrag();return false;}
  const space=dpadViewport(),left=dpadDrag.left+x-dpadDrag.x,top=dpadDrag.top+y-dpadDrag.y;
  dpadDrag.pos={x:space.w?clampDpad((left-4)/space.w):0,y:space.h?clampDpad((top-4)/space.h):0};
  positionDpad(dpadDrag.pos);return true;
 }
 function finishDpadDrag(){
  if(!dpadDrag)return;const pos=dpadDrag.pos;dpadDrag=null;joystick.setAttribute('data-dragging','false');
  if(pos){townPrefs.dpadPosition=pos;saveTools();}
 }
 function pressDirection(btn,input,id){
  if(!townPrefs.joystick||!onRoute()||document.hidden||!active()||heldInput!==null||dpadDrag)return;
  const dir=btn.dataset.dir;
  const keys=Object.prototype.hasOwnProperty.call(dirKeys,dir)?dirKeys[dir]:null;
  if(!keys||keys.length<1||keys.length>2||btn.disabled)return;
  heldButton=btn;heldInput=input;heldId=id;btn.setAttribute('aria-pressed','true');
  // This is a held native key state, not a scripted sequence of steps.
  // Dispatch both diagonal downs in the same trusted press handler.
  for(const code of keys){
   if(heldInput!==input||heldId!==id||heldButton!==btn||!active()||document.hidden){releaseDirection();break;}
   heldKeys.push(code);
   try{sendKey(code,true);}catch(_){releaseDirection();break;}
  }
 }
 // A single physical input owns its original direction until release or
 // cancellation. Touch movement never changes the held native keys.
 function touchDirectionAt(x,y){
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  const pad=joystick.getBoundingClientRect();
  if(x<pad.left||x>pad.right||y<pad.top||y>pad.bottom)return null;
  const hit=document.elementFromPoint?.(x,y),direct=hit?.closest?.('button[data-dir]');
  if(direct&&joystick.contains(direct)&&!direct.disabled)return direct;
  // Bridge narrow layout gutters without turning the empty centre or outside
  // the pad into a direction. Prefer the nearest button, never an inferred route.
  if(!hit||!joystick.contains(hit))return null;
  let best=null,distance=5;
  for(const btn of joystick.querySelectorAll('button[data-dir]')){
   if(btn.disabled)continue;
   const r=btn.getBoundingClientRect();
   if(!(r.width>0&&r.height>0))continue;
   const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=Math.hypot(dx,dy);
   if(d<distance){distance=d;best=btn;}
  }
  return best;
 }
 function moveHeldTouch(input,id){
  if(heldInput!==input||heldId!==id)return false;
  if(!townPrefs.joystick||!onRoute()||document.hidden||!active()){releaseDirection();return false;}
  return true;
 }
 let touchPointerId=null,pairedTouchId=null,pairedPointerId=null;
 joystick.addEventListener('pointerdown',e=>{
  if(!e.isTrusted||e.isPrimary===false||e.button!==undefined&&e.button!==0)return;
  const touchLike=e.pointerType==='touch'||e.pointerType==='pen';
  if(heldInput!==null||dpadDrag){
   if(heldInput==='touch'&&e.pointerType==='touch'&&e.isPrimary!==false&&pairedPointerId===null)pairedPointerId=e.pointerId;
   e.preventDefault();return;
  }
  pairedTouchId=null;pairedPointerId=null;
  const btn=e.target.closest?.('button[data-dir]')||(touchLike&&townPrefs.dpadLocked?touchDirectionAt(e.clientX,e.clientY):null);
  if(!btn){if(e.target===joystick||e.target===joystick.querySelector('.ct-dpad-drag-ring')){if(startDpadDrag('pointer',e.pointerId,e.clientX,e.clientY,e.target))e.preventDefault();}return;}
  e.preventDefault();pressDirection(btn,'pointer',e.pointerId);
  if(heldInput==='pointer'&&heldId===e.pointerId){
   touchPointerId=touchLike?e.pointerId:null;
   try{btn.setPointerCapture(e.pointerId);}catch(_){}
  }
 });
 function endPointer(e){
  if(heldInput==='pointer'&&e.pointerId===heldId||heldInput==='touch'&&pairedPointerId===e.pointerId)releaseDirection();
  if(touchPointerId===e.pointerId){touchPointerId=null;pairedTouchId=null;}
  if(pairedPointerId===e.pointerId)pairedPointerId=null;
  if(dpadDrag&&dpadDrag.input==='pointer'&&dpadDrag.id===e.pointerId)finishDpadDrag();
 }
 joystick.addEventListener('pointermove',e=>{
  if(!e.isTrusted)return;
  if(moveDpadDrag('pointer',e.pointerId,e.clientX,e.clientY)||(touchPointerId===e.pointerId&&moveHeldTouch('pointer',e.pointerId,e.clientX,e.clientY))||(heldInput==='touch'&&pairedPointerId===e.pointerId&&moveHeldTouch('touch',heldId,e.clientX,e.clientY)))e.preventDefault();
 },{capture:true,passive:false});
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,endPointer,true);
 joystick.addEventListener('mousedown',e=>{
  if(window.PointerEvent||!e.isTrusted||e.button!==0||heldInput!==null||dpadDrag)return;
  const btn=e.target.closest?.('button[data-dir]');
  if(btn){e.preventDefault();pressDirection(btn,'mouse',0);}
  else if(e.target===joystick||e.target===joystick.querySelector('.ct-dpad-drag-ring')){if(startDpadDrag('mouse',0,e.clientX,e.clientY,e.target))e.preventDefault();}
 });
 window.addEventListener('mouseup',e=>{
  if(e.button===0&&(heldInput==='mouse'||heldInput==='pointer'&&touchPointerId===null))releaseDirection();
  if(e.button===0&&dpadDrag?.input==='mouse')finishDpadDrag();
 },true);
 joystick.addEventListener('mousemove',e=>{if(e.isTrusted&&moveDpadDrag('mouse',0,e.clientX,e.clientY))e.preventDefault();});
 joystick.addEventListener('lostpointercapture',endPointer);
 // Some PDA WebViews expose PointerEvent but only deliver touch events reliably.
 // Accept either stream; the first trusted start owns the gesture, avoiding duplicate downs.
 joystick.addEventListener('touchstart',e=>{
  if(!e.isTrusted)return;
  const touch=e.changedTouches&&e.changedTouches[0];if(!touch)return;
  if(heldInput!==null||dpadDrag){
   if(heldInput==='pointer'&&touchPointerId===heldId&&pairedTouchId===null&&e.touches?.length===1)pairedTouchId=touch.identifier;
   e.preventDefault();return;
  }
  touchPointerId=null;pairedTouchId=null;pairedPointerId=null;
  const btn=e.target.closest?.('button[data-dir]')||(townPrefs.dpadLocked?touchDirectionAt(touch.clientX,touch.clientY):null);
  if(!btn){if(e.target===joystick||e.target===joystick.querySelector('.ct-dpad-drag-ring')){if(startDpadDrag('touch',touch.identifier,touch.clientX,touch.clientY,e.target))e.preventDefault();}return;}
  e.preventDefault();pressDirection(btn,'touch',touch.identifier);
 },{passive:false});
 joystick.addEventListener('touchmove',e=>{
  if(!e.isTrusted)return;
  for(const touch of e.changedTouches||[]){
   if(moveDpadDrag('touch',touch.identifier,touch.clientX,touch.clientY)||moveHeldTouch('touch',touch.identifier,touch.clientX,touch.clientY)||(heldInput==='pointer'&&pairedTouchId===touch.identifier&&moveHeldTouch('pointer',heldId,touch.clientX,touch.clientY))){e.preventDefault();break;}
  }
 },{capture:true,passive:false});
 const endTouch=e=>{
  for(const touch of e.changedTouches||[]){
   if(heldInput==='touch'&&touch.identifier===heldId||heldInput==='pointer'&&pairedTouchId===touch.identifier){releaseDirection();touchPointerId=null;pairedTouchId=null;pairedPointerId=null;}
   if(dpadDrag&&dpadDrag.input==='touch'&&touch.identifier===dpadDrag.id)finishDpadDrag();
  }
 };
 for(const event of ['touchend','touchcancel'])window.addEventListener(event,endTouch,true);
 // Suppress WebView long-press menus only on the controller; navigation and
 // system cancellation still terminate all held keys.
 joystick.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();});
 for(const event of ['blur','pagehide','popstate','hashchange','contextmenu'])window.addEventListener(event,()=>{releaseDirection();finishDpadDrag();touchPointerId=null;pairedTouchId=null;pairedPointerId=null;});
 window.addEventListener('resize',()=>{releaseDirection();finishDpadDrag();touchPointerId=null;pairedTouchId=null;pairedPointerId=null;refreshDpadPosition();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseDirection();finishDpadDrag();touchPointerId=null;pairedTouchId=null;pairedPointerId=null;}});
 // Remove only identifiable, already-rendered compass artwork. Never remove
 // fog, visibility masks, terrain, the world layer or movement hit targets.
 function mapVisibilityName(value){return /fog|mask|visibility|radius|range|line[-_ ]?of[-_ ]?sight|shroud/i.test(String(value||''));}
 function isMapDecorationName(value){const name=String(value||'');return !mapVisibilityName(name)&&/compass|vignette|(?:map|viewport)[-_ ]?(?:overlay|shade|shading|navigation|direction|frame|border|gradient|shadow)|(?:direction|navigation)[-_ ]?(?:overlay|rose|ring|compass)|(?:circle|radial)[-_ ]?(?:overlay|shade)/i.test(name);}
 function mapCircularPaint(style){return /radial-gradient\(/i.test(String(style.backgroundImage||''))||/\binset\b/i.test(String(style.boxShadow||''))&&/\b(?:[3-9]\d|[1-9]\d{2,})px\b/.test(String(style.boxShadow||''))||/50%/.test(String(style.borderRadius||''))&&style.boxShadow&&style.boxShadow!=='none';}
 function mapCardinalValue(el){const text=(el.textContent||'').trim().toUpperCase(),label=(el.getAttribute('aria-label')||'').trim().toLowerCase();return /^[NESW]$/.test(text)?text:/^(north|east|south|west)$/.test(label)?label[0].toUpperCase():'';}
 function splitMapBackground(value){
  const result=[];let start=0,depth=0,quote='';
  for(let i=0;i<value.length;i++){const c=value[i];if(quote){if(c===quote&&value[i-1]!=='\\')quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='(')depth++;else if(c===')')depth--;else if(c===','&&!depth){result.push(value.slice(start,i).trim());start=i+1;}}
  result.push(value.slice(start).trim());return result;
 }
 function mapNodeName(el){return [el.id,el.getAttribute('class'),el.getAttribute('src'),el.getAttribute('alt'),el.getAttribute('aria-label')].filter(Boolean).join(' ');}
 function mapDirection(el){return /^(?:N|E|S|W)$/i.test((el.textContent||'').trim())||/^(?:north|east|south|west)$/i.test(el.getAttribute('aria-label')||'');}
 function mapShadeRoots(root){return [...new Set(root.querySelectorAll('.map-overview,.ct-user-wrap .user-map,.user-map-container,[class*="mapOverview" i],[class*="mapViewport" i]'))];}
 function mapNativeMask(style){return [style.maskImage,style.webkitMaskImage].some(v=>v&&v!=='none');}
 function mapContainsVisibility(el,sensitive){
  if(el.querySelector(sensitive))return true;
  for(const child of el.querySelectorAll('*')){
   const st=getComputedStyle(child);if(mapVisibilityName(mapNodeName(child))||mapNativeMask(st)||mapVisibilityName(st.backgroundImage))return true;
  }
  return false;
 }
 function clearMapMark(el){
  for(const attr of ['data-bftd-map-shade','data-bftd-map-shade-before','data-bftd-map-shade-after','data-bftd-map-direction','data-bftd-map-shade-shadow'])el.removeAttribute(attr);
  el.style.removeProperty('--bftd-map-clean-background');
 }
 function updateMapShading(root){
  const marked='[data-bftd-map-shade],[data-bftd-map-shade-before],[data-bftd-map-shade-after],[data-bftd-map-direction],[data-bftd-map-shade-shadow]';
  if(!townPrefs.clearMapShading){root.classList.remove('bftd-map-clear');for(const el of root.querySelectorAll(marked))clearMapMark(el);return;}
  // Temporarily lift our CSS when reading computed paint, so repeated scans and
  // native rerenders never mistake our own override for the original artwork.
  root.classList.remove('bftd-map-clear');
  const prior=new Set(root.querySelectorAll(marked)),seen=new Set();
  const owned='#'+ID+'-compass,#'+ID+'-hints-panel,#'+ID+'-panel,[data-bftd-npc-ring],[data-bftd-front-ring-layer]';
  const gameContent='.items-layer,.ct-item,.ct-user,[class*="tileLayer" i],[class*="terrain" i],[class*="objectLayer" i],[class*="playerMarker" i],canvas';
  const world='#world,'+gameContent;
  const sensitive='[class*="fog" i],[id*="fog" i],[class*="mask" i],[id*="mask" i],[class*="visibility" i],[id*="visibility" i],[class*="shroud" i],[id*="shroud" i]';
  const viewport='.map-overview,.ct-user-wrap,.user-map,.user-map-container,[class*="mapOverview" i],[class*="mapViewport" i]';
  try{
   for(const map of mapShadeRoots(root)){
    const mr=map.getBoundingClientRect();if(mr.width<100||mr.height<100)continue;
    const cardinalNodes=[...map.querySelectorAll('span,div,b,strong,svg text,button')].filter(el=>{
     if(el.closest(owned+','+gameContent+','+sensitive)||!mapCardinalValue(el))return false;
     const r=el.getBoundingClientRect(),d=mapCardinalValue(el),x=r.left+r.width/2,y=r.top+r.height/2;
     const aligned=d==='N'?y<=mr.top+mr.height*.28:d==='S'?y>=mr.bottom-mr.height*.28:d==='W'?x<=mr.left+mr.width*.28:x>=mr.right-mr.width*.28;
     return aligned&&r.width>0&&r.height>0&&r.width<=70&&r.height<=70&&r.left>=mr.left-25&&r.right<=mr.right+25&&r.top>=mr.top-25&&r.bottom<=mr.bottom+25;
    });
    const cardinalSet=new Set(cardinalNodes.map(mapCardinalValue)),compassHUD=cardinalSet.size>=3;
    const selector=':scope > *, :scope > * > *, :scope > * > * > *, [class*="compass" i],[id*="compass" i],[class*="vignette" i],[id*="vignette" i],[class*="mapShade" i],[class*="map-shad" i],[class*="overlay" i],[id*="overlay" i],[class*="gradient" i],[class*="frame" i],[class*="navigation" i],[class*="direction" i],img,svg,svg text,span,b,strong,[class*="compass" i] div,[id*="compass" i] div';
    for(const el of new Set([map,...map.querySelectorAll(selector),...cardinalNodes])){
     if(seen.has(el)||el.closest(owned)||el.closest(gameContent)||el.closest(sensitive)||el.matches('#world,input,textarea,select'))continue;
     const r=el.getBoundingClientRect(),name=mapNodeName(el),style=getComputedStyle(el);
     if(mapVisibilityName(name)||mapNativeMask(style))continue;
     const named=isMapDecorationName(name),insideWorld=!!el.closest('#world'),host=el===map||el.matches(viewport+',#world')||!!el.querySelector(world+','+viewport+','+owned);
     const big=r.width>=mr.width*.55&&r.height>=mr.height*.55;
     const near=r.left>=mr.left-20&&r.right<=mr.right+20&&r.top>=mr.top-20&&r.bottom<=mr.bottom+20;
     const center=Math.abs((r.left+r.right-mr.left-mr.right)/2)<mr.width*.25&&Math.abs((r.top+r.bottom-mr.top-mr.bottom)/2)<mr.height*.25;
     const edge=Math.min(Math.abs(r.left-mr.left),Math.abs(r.right-mr.right),Math.abs(r.top-mr.top),Math.abs(r.bottom-mr.bottom))<Math.max(35,Math.min(mr.width,mr.height)*.18);
     const ancestor=el.parentElement?.closest('[class*="compass" i],[id*="compass" i],[class*="navigation" i],[class*="vignette" i],[class*="overlay" i],[id*="overlay" i],[class*="map-shad" i],[class*="mapShade" i]');
     const inCompass=!!ancestor&&!ancestor.closest(sensitive)&&isMapDecorationName(mapNodeName(ancestor));
     if(!host&&mapDirection(el)&&r.width<=70&&r.height<=70&&near&&(edge||inCompass||compassHUD)&&(!insideWorld||inCompass||named||el.matches('svg text')||compassHUD)){
      clearMapMark(el);el.setAttribute('data-bftd-map-direction','');seen.add(el);continue;
     }
     // The 1.7.47 detector also accepted HUDs with relative positioning,
     // unnamed CSS paint and larger wrappers with recognized cardinal labels.
     if(!big||!center||insideWorld&&!named&&!inCompass&&!host)continue;
     // Read only the named artwork layers; preserve unrelated snow/map textures.
     const layers=splitMapBackground(style.backgroundImage||'none');
     const localCardinals=new Set(cardinalNodes.filter(n=>n!==el&&el.contains(n)).map(mapCardinalValue));
     const ownCompass=localCardinals.size>=3;
     const paintLayer=v=>isMapDecorationName(v)||((ownCompass||named||el===map&&compassHUD)&&!mapVisibilityName(v)&&/radial-gradient\(/i.test(v));
     const artLayers=layers.filter(paintLayer);
     const directionText=/^[NESW]{0,4}$/i.test((el.textContent||'').replace(/\s+/g,''));
     const pure=!host&&!el.querySelector(sensitive+','+world+','+owned+',input,select,textarea')&&directionText;
     // A named isolated compass can be a relatively positioned image or SVG,
     // a background, or a group of cardinal letters. It need not be absolute.
     const art=el.matches('img,svg')||artLayers.length>0||style.backgroundImage!=='none'||style.boxShadow!=='none'||!!el.querySelector('img,svg')||(el.textContent||'').trim().length>0;
     clearMapMark(el);seen.add(el);
     const circularRing=compassHUD&&/absolute|fixed/.test(style.position||'')&&style.pointerEvents==='none'&&/50%/.test(style.borderRadius||'')&&style.borderStyle==='solid'&&Number.parseFloat(style.borderWidth)>0;
     if(pure&&(named||ownCompass||inCompass||circularRing)&&(art||circularRing)&&!mapVisibilityName(style.backgroundImage)&&!mapContainsVisibility(el,sensitive)){el.setAttribute('data-bftd-map-shade','overlay');continue;}
     if(artLayers.length&&(host||!mapContainsVisibility(el,sensitive))){
      el.style.setProperty('--bftd-map-clean-background',layers.filter(v=>!paintLayer(v)).join(', ')||'none');
      el.setAttribute('data-bftd-map-shade','host');
     }
     if((host||!mapContainsVisibility(el,sensitive))&&(ownCompass||named||el===map&&compassHUD)&&mapCircularPaint(style)&&/inset/i.test(style.boxShadow||'')&&!mapVisibilityName(style.backgroundImage))el.setAttribute('data-bftd-map-shade-shadow','');
     for(const side of ['before','after']){
      const pseudo=getComputedStyle(el,'::'+side);
      if(pseudo.content==='none'||pseudo.content==='normal'||mapNativeMask(pseudo))continue;
      const paint=String(pseudo.backgroundImage)+' '+String(pseudo.content);
      if(mapVisibilityName(paint))continue;
      const cardinal=/^["']?[NESW]["']?$/.test(String(pseudo.content));
      const filled=pseudo.backgroundImage!=='none'||pseudo.boxShadow!=='none'||cardinal||pseudo.borderStyle==='solid';
      const pw=parseFloat(pseudo.width),ph=parseFloat(pseudo.height),fills=(pw>=mr.width*.6&&ph>=mr.height*.6)||((pseudo.top==='0px'||pseudo.inset==='0px')&&(pseudo.left==='0px'||pseudo.inset==='0px')&&(pseudo.right==='0px'||pseudo.inset==='0px')&&(pseudo.bottom==='0px'||pseudo.inset==='0px'));
      const cssCompass=(named||ownCompass||el===map&&compassHUD)&&fills&&mapCircularPaint(pseudo);
      
      if((isMapDecorationName(paint)&&splitMapBackground(pseudo.backgroundImage||'none').every(v=>v==='none'||isMapDecorationName(v)))||(pure&&named&&filled&&!mapContainsVisibility(el,sensitive))||(cardinal&&(named||ownCompass))||cssCompass)el.setAttribute('data-bftd-map-shade-'+side,'');
     }
    }
   }
  }finally{
   for(const el of prior)if(!seen.has(el))clearMapMark(el);
   root.classList.add('bftd-map-clear');
  }
 }
 let shadeRoot=null,shadeEnabled=null,shadeParts=[],shadeNext=0;
 function refreshMapShading(root,force=false){
  const enabled=!!townPrefs.clearMapShading;
  const now=Date.now();
  const parts=mapShadeRoots(root).flatMap(map=>[map,...Array.from(map.children||[]).filter(el=>!el.matches?.('#world,.items-layer,.ct-user,#'+ID+'-compass')),
   ...Array.from(map.querySelectorAll('[class*="compass" i],[class*="vignette" i],[class*="mapShade" i],[class*="map-shad" i],[class*="direction" i]')).filter(el=>!el.closest?.('#world,.items-layer,.ct-user,#'+ID+'-compass'))]);
  const changed=shadeRoot!==root||shadeEnabled!==enabled||parts.length!==shadeParts.length||parts.some((el,i)=>el!==shadeParts[i]);
  if(!force&&!changed)return;
  // Native map changes can arrive in bursts. Do not repeatedly inspect/rewrite
  // decoration while the map is being replaced; retry on the next visual sample.
  if(!force&&shadeRoot===root&&shadeEnabled===enabled&&now<shadeNext)return;
  shadeRoot=root;shadeEnabled=enabled;shadeParts=parts;shadeNext=now+2500;
  updateMapShading(root);
 }
 // The desktop slot follows the complete board, directly before the map list.
 // PDA uses the visible map's outer wrapper, not the moving world or reward area.
 function inlineDpadPoint(root,mobile){
  const wrap=root?.querySelector('#ct-wrap,.ct-wrap');if(!wrap||!wrap.parentElement)return null;
  if(!mobile)return {host:wrap.parentElement,after:wrap};
  const map=wrap.querySelector('.map-overview,.ct-user-wrap .user-map,[class*="mapViewport" i],[class*="mapOverview" i]')||wrap.querySelector('.user-map-container');
  if(!map||!map.parentElement)return null;
  const mr=map.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
  if(mobile==='responsive'&&mr.width<wr.width*.8&&mr.left>wr.left+wr.width*.15)return {host:wrap.parentElement,after:wrap};
  const bottom=mr.bottom;
  let after=map;
  // Climb wrappers ending at the map boundary (including the chat header).
  // Do not climb into an ancestor whose box also encloses the rewards.
  while(after.parentElement&&after.parentElement!==wrap){
   const parent=after.parentElement,r=parent.getBoundingClientRect();
   if(Math.abs(r.bottom-bottom)>12||r.height<=0)break;
   after=parent;
  }
  return {host:after.parentElement,after};
 }
 // Keep the v2.2.6 slot intact. Correct the actual layout, not its stacking
 // order: grow only the overflowing map wrapper, then push the message down
 // if Torn still paints it over the inline pad. Undo all owned styles on hide.
 let dpadReserveNodes=new Set(),dpadReserveKey=null;
 function clearDpadReserve(){
  for(const el of dpadReserveNodes){
   for(const attr of ['data-ns-pad-reserve','data-ns-pad-message-gap','data-ns-pad-message-flow'])el.removeAttribute(attr);
   for(const prop of ['--ns-pad-reserve','--ns-pad-message-gap'])el.style.removeProperty(prop);
  }
  dpadReserveNodes.clear();dpadReserveKey=null;
 }
 function dpadReserveStyle(el,attr,prop,value){
  dpadReserveNodes.add(el);el.setAttribute(attr,'');
  if(prop)el.style.setProperty(prop,value);
 }
 function dpadMessageBranch(wrap,pad){
  const selector='.status-container,.status-wrap,.status-panel,.status-title,.status,.status-message,#status,[class*="statusContainer" i],[class*="statusPanel" i],[class*="statusTitle" i],[class*="statusContent" i],[class*="status-message" i],.native-message';
  const view=wrap.querySelector('.map-overview,.ct-user-wrap .user-map,[class*="mapViewport" i],[class*="mapOverview" i]')||wrap.querySelector('.user-map-container');
  for(const el of wrap.querySelectorAll(selector)){
   if(el.contains(pad)||pad.contains(el))continue;
   const r=el.getBoundingClientRect();if(r.width<pad.getBoundingClientRect().width*.55||r.height<=0)continue;
   let branch=el;
   while(branch.parentElement&&branch.parentElement!==wrap&&!branch.parentElement.contains(pad))branch=branch.parentElement;
   if(branch!==wrap&&!branch.contains(pad)&&(!view||!branch.contains(view)))return branch;
  }
  return null;
 }
 function reserveInlineDpadSpace(root,mobile){
  if(!mobile||townPrefs.dpadMode!=='inline'||inlineDpadPanel.hidden){clearDpadReserve();return;}
  const wrap=root?.querySelector('#ct-wrap,.ct-wrap'),pad=inlineDpadPanel;
  if(!wrap||!wrap.contains(pad)){clearDpadReserve();return;}
  const message=dpadMessageBranch(wrap,pad),r=pad.getBoundingClientRect();
  if(r.height<=0||r.width<=0)return;
  const key=[wrap,pad.parentElement,message,r.height,r.width];
  if(dpadReserveKey&&key.every((v,i)=>v===dpadReserveKey[i])){
   if(!message||message.getBoundingClientRect().top>=r.bottom-.5||dpadReserveNodes.has(message))return;
  }else clearDpadReserve();
  dpadReserveKey=key;
  // A fixed-height map wrapper may omit the new inline child from its
  // layout. Reserve its measured bottom edge without touching the map.
  for(let host=pad.parentElement;host&&host!==wrap;host=host.parentElement){
   if(message&&host.contains(message))break;
   const p=pad.getBoundingClientRect(),h=host.getBoundingClientRect(),cs=getComputedStyle(host);
   if(p.bottom>h.bottom+.5){
    const required=p.bottom-h.top+Math.max(0,parseFloat(cs.paddingBottom)||0)+4;
    const nonContent=cs.boxSizing==='border-box'?0:(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0)+(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.borderBottomWidth)||0);
    dpadReserveStyle(host,'data-ns-pad-reserve','--ns-pad-reserve',Math.ceil(Math.max(0,required-nonContent))+'px');
   }
  }
  if(message){
   let mr=message.getBoundingClientRect(),pr=pad.getBoundingClientRect();
   if(mr.top<pr.bottom+4&&mr.bottom>pr.top){
    const cs=getComputedStyle(message);
    // Only the overlapping status branch may be removed from absolute
    // positioning; keep all other native children and their order untouched.
    if(cs.position==='absolute')dpadReserveStyle(message,'data-ns-pad-message-flow');
    mr=message.getBoundingClientRect();pr=pad.getBoundingClientRect();
    const overlap=pr.bottom+4-mr.top;
    if(overlap>0)dpadReserveStyle(message,'data-ns-pad-message-gap','--ns-pad-message-gap',Math.ceil((parseFloat(getComputedStyle(message).marginTop)||0)+overlap)+'px');
   }
  }
  // Also extend a fixed-height common board if the message now extends past
  // it. This retains the native reward/map list underneath the message.
  const end=Math.max(pad.getBoundingClientRect().bottom,message?.getBoundingClientRect().bottom||0,...Array.from(wrap.children||[]).map(el=>el.getBoundingClientRect().bottom));
  const wr=wrap.getBoundingClientRect(),wc=getComputedStyle(wrap);
  if(end>wr.bottom+.5){
   const nonContent=wc.boxSizing==='border-box'?0:(parseFloat(wc.paddingTop)||0)+(parseFloat(wc.paddingBottom)||0)+(parseFloat(wc.borderTopWidth)||0)+(parseFloat(wc.borderBottomWidth)||0);
   dpadReserveStyle(wrap,'data-ns-pad-reserve','--ns-pad-reserve',Math.ceil(Math.max(0,end-wr.top+4-nonContent))+'px');
  }
 }
 function mountDpadMode(root,show){
  if(townPrefs.dpadMode!=='inline'){
   clearDpadReserve();
   if(joystick.parentElement!==document.body){releaseDirection();finishDpadDrag();document.body.appendChild(joystick);for(const side of ['left','top','right','bottom'])joystick.style[side]='';applyAppearance();}
   inlineDpadPanel.hidden=true;inlineDpadPanel.remove();
   return show;
  }
  const point=show?inlineDpadPoint(root,isPDA?true:isMobileOrPdaView()?'responsive':false):null;
  if(!point){clearDpadReserve();inlineDpadPanel.hidden=true;releaseDirection();return false;}
  if(inlineDpadPanel.parentElement!==point.host||point.after.nextElementSibling!==inlineDpadPanel||joystick.parentElement!==inlineDpadPanel){
   clearDpadReserve();releaseDirection();finishDpadDrag();
   point.host.insertBefore(inlineDpadPanel,point.after.nextElementSibling);
   if(joystick.parentElement!==inlineDpadPanel)inlineDpadPanel.appendChild(joystick);
   applyAppearance();
  }
  inlineDpadPanel.hidden=false;
  return true;
 }
 function hideDpad(){clearDpadReserve();joystick.style.display='none';inlineDpadPanel.hidden=true;}
 let lastDpadAppearance='';
 function updateTownAppearance(force=false){if(!active())return;const root=gameRoot();if(root){refreshMapShading(root,force);for(const [name,value] of [['bftd-map-wide',!!townPrefs.wideMap],['bftd-map-fogless',false],['bftd-clean-wreath',!!townPrefs.cleanWreath],['bftd-clean-snowball',!!townPrefs.cleanSnowball]])if(root.classList.contains?.(name)!==value){root.classList.toggle(name,value);if(name==='bftd-map-wide'&&typeof followCompassViewport==='function')followCompassViewport();}}
  const show=mountDpadMode(root,!!(townPrefs.joystick&&onRoute()&&!document.hidden));
  if(!show){releaseDirection();finishDpadDrag();}
  const key=JSON.stringify([show,townPrefs.dpadMode,townPrefs.dpadStyle,townPrefs.dpadSize,townPrefs.dpadOpacity,townPrefs.dpadLocked,townPrefs.dpadPosition]);
  if(key!==lastDpadAppearance||joystick.style.display!==(show?'grid':'none')){
   lastDpadAppearance=key;joystick.style.display=show?'grid':'none';refreshDpadPosition();
  }
  if(show)reserveInlineDpadSpace(root,isPDA||isMobileOrPdaView());
 }
 // NPC artwork may occupy a tiny part of a native marker and Torn can style
 // the marker's own pseudo-elements. Use a real, non-interactive child ring
 // anchored to the marker so it follows native positioning and map movement.
 function npcTileFootprint(scope){
  const sizes=[];
  for(const item of scope.querySelectorAll('.items-layer .ct-item')){
   const r=item.getBoundingClientRect();
   const w=item.clientWidth||item.offsetWidth||r.width,h=item.clientHeight||item.offsetHeight||r.height;
   if(w>=8&&w<=96&&h>=8&&h<=96&&r.width>0&&r.height>0&&getComputedStyle(item).display!=='none')sizes.push({w,h});
   if(sizes.length>=24)break;
  }
  if(!sizes.length)return null;
  const median=field=>sizes.map(s=>s[field]).sort((a,b)=>a-b)[Math.floor(sizes.length/2)];
  return {w:median('w'),h:median('h')};
 }
 function npcRingAnchor(npc,sprite,tile){
  const rect=npc.getBoundingClientRect(),w=npc.clientWidth||npc.offsetWidth||rect.width,h=npc.clientHeight||npc.offsetHeight||rect.height;
  // Prefer the whole native tile when the marker already has one. A compact
  // marker instead centers on the actual rendered sprite, not its top-left.
  if(w>=tile.w*.7&&h>=tile.h*.7||!sprite)return {x:'50%',y:'50%'};
  const r=sprite.getBoundingClientRect();
  if(r.width<=0||r.height<=0)return {x:'50%',y:'50%'};
  const sx=npc.offsetWidth&&rect.width?rect.width/npc.offsetWidth:1,sy=npc.offsetHeight&&rect.height?rect.height/npc.offsetHeight:1;
  const x=(r.left+r.width/2-rect.left)/sx-(npc.clientLeft||0),y=(r.top+r.height/2-rect.top)/sy-(npc.clientTop||0);
  if(!Number.isFinite(x)||!Number.isFinite(y))return {x:'50%',y:'50%'};
  return {x:x+'px',y:y+'px'};
 }
 function clearNpcRing(npc){
  npc.querySelector('[data-bftd-npc-ring]')?.remove();
  npc.removeAttribute('data-bftd-npc-type');npc.removeAttribute('data-bftd-npc-position');
  npc.style.removeProperty('--bftd-npc-color');
 }
 const npcFootprints=new WeakMap();
 function fastNpcFootprint(scope){
  const cached=npcFootprints.get(scope);if(cached)return cached;
  const item=scope.querySelector?.('.items-layer .ct-item');
  const w=item?.clientWidth||item?.offsetWidth||0,h=item?.clientHeight||item?.offsetHeight||0;
  if(w>=8&&w<=96&&h>=8&&h<=96){const size={w,h};npcFootprints.set(scope,size);return size;}
  return null;
 }
 function markNPCs(targets=null){
  if(!active())return;
  const root=gameRoot();if(!root)return;if(root.style.getPropertyValue('--bftd-ring-offset')!==settings.ringSize+'px')root.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');
  if(!targets)for(const old of root.querySelectorAll('[data-bftd-npc-type]'))if(!old.matches('.ct-user.npc'))clearNpcRing(old);
  const fallback=(targets?fastNpcFootprint(root):npcTileFootprint(root))||{w:30,h:30},tileCache=new Map();
  if(!targets)npcFootprints.set(root,fallback);
  for(const npc of targets||root.querySelectorAll('.ct-user.npc')){
   if(targets&&!root.contains(npc))continue;
   if(!npc.matches('.ct-user.npc')){clearNpcRing(npc);continue;}
   const svg=npc.querySelector('svg'),sprite=svg||npc.querySelector('img');
   const colors=[svg?.getAttribute('fill'),svg?.querySelector('[fill]')?.getAttribute('fill')].filter(Boolean).map(x=>x.toLowerCase());
   const identity=[npc.getAttribute('data-name'),npc.getAttribute('title'),npc.getAttribute('aria-label'),npc.getAttribute('npctype'),npc.textContent,npc.className].filter(Boolean).join(' ').toLowerCase();
   const santa=colors.some(x=>x==='#fa5b27')||/\bsanta\b/.test(identity),grinch=!santa&&/grinch/.test(identity);
   const enabled=settings.showRings&&(santa?townPrefs.showSanta:grinch?townPrefs.showGrinch:townPrefs.showNPCs);
   if(!enabled){clearNpcRing(npc);continue;}
   const scope=npc.closest('.map-overview,.ct-user-wrap .user-map,.user-map-container,[class*="mapViewport" i],[class*="mapOverview" i]')||root;
   if(!tileCache.has(scope)){
    const measured=scope===root?fallback:targets?fastNpcFootprint(scope)||fallback:npcTileFootprint(scope)||fallback;
    tileCache.set(scope,measured);if(!targets)npcFootprints.set(scope,measured);
   }
   const tile=tileCache.get(scope);
   if(getComputedStyle(npc).position==='static'){
    if(!npc.hasAttribute?.('data-bftd-npc-position'))npc.setAttribute('data-bftd-npc-position','');
    const color=santa?townPrefs.santaColor:townPrefs.npcColor;
    if(npc.style.getPropertyValue('--bftd-npc-color')!==color)npc.style.setProperty('--bftd-npc-color',color);
   }else if(npc.hasAttribute?.('data-bftd-npc-position')){npc.removeAttribute('data-bftd-npc-position');npc.style.removeProperty('--bftd-npc-color');}
   const anchor=npcRingAnchor(npc,sprite,tile);
   let ring=npc.querySelector('[data-bftd-npc-ring]');
   if(!ring){ring=document.createElement('span');ring.setAttribute('data-bftd-npc-ring','');ring.setAttribute('aria-hidden','true');npc.appendChild(ring);}
   const type=santa?'santa':grinch?'grinch':'npc';if(npc.dataset.bftdNpcType!==type)npc.dataset.bftdNpcType=type;
   for(const [key,val] of [['--bftd-item-color',santa?townPrefs.santaColor:townPrefs.npcColor],['--bftd-npc-width',tile.w+'px'],['--bftd-npc-height',tile.h+'px'],['--bftd-npc-x',anchor.x],['--bftd-npc-y',anchor.y]])if(ring.style.getPropertyValue(key)!==val)ring.style.setProperty(key,val);
  }
  if(!targets&&typeof syncFrontRings==='function')syncFrontRings(root);
 }
 // Render new highlights in the next visual frame, independent of idle
 // scans. The compass refreshes in the same frame as newly painted item rings.
 // This only uses markers Torn has inserted into its DOM.
 const fastItemSelector='.items-layer .ct-item,[data-bftd-ct-type]';
 const fastNpcSelector='.ct-user.npc,[data-bftd-npc-type]';
 const fastRingSelector=fastItemSelector+','+fastNpcSelector;
 let fastRingRoot=null,fastRingObserver=null,fastRingFrame=false,fastCompassDirty=false,fastGeometryDirty=false;
 let fastGeometryObserver=null,fastGeometryNodes=new Set();
 const frontMotion=new Map();
 function hasFrontMotion(){
  if(!settings.showRings){frontMotion.clear();return false;}
  const now=Date.now();
  for(const [el,until] of frontMotion)if(until<now||!fastRingRoot?.contains(el))frontMotion.delete(el);
  return frontMotion.size>0;
 }
 function frontMotionEvent(e){
  if(!settings.showRings||!fastGeometryNodes.has(e.target)||!/^(transform|translate|left|right|top|bottom|width|height)$/.test(e.propertyName||''))return;
  if(typeof frontRingLayers!=='undefined'&&frontRingLayers.size&&[...frontRingLayers.keys()].every(host=>host===e.target||e.target.contains?.(host)))return;
  if(e.type==='transitionrun'||e.type==='transitionstart')frontMotion.set(e.target,Date.now()+2500);
  else{frontMotion.delete(e.target);fastCompassDirty=true;}
  scheduleFastRings();
 }
 function nativeGeometryStyle(raw){return String(raw||'').split(';').map(v=>v.trim()).filter(v=>v&&!/^--bftd-/i.test(v)).join(';');}
 function watchFastGeometry(root){
  const nodes=new Set();
  if(root){
   for(const layer of root.querySelectorAll('.items-layer')){
    for(let el=layer;el&&el!==root;el=el.parentElement)nodes.add(el);
   }
   for(const el of root.querySelectorAll('.items-layer .ct-item,.ct-user:not(.npc),.ct-user.npc')){
    nodes.add(el);
    if(el.matches('.ct-user:not(.npc),.ct-user.npc'))for(let parent=el.parentElement;parent&&parent!==root;parent=parent.parentElement)nodes.add(parent);
   }
  }
  if(nodes.size===fastGeometryNodes.size&&[...nodes].every(n=>fastGeometryNodes.has(n)))return;
  fastGeometryObserver?.disconnect();fastGeometryObserver=null;fastGeometryNodes=nodes;
  if(!nodes.size)return;
  fastGeometryObserver=new MutationObserver(records=>{
   if(!active()||!fastRingRoot)return;
   if(records.some(m=>m.attributeName!=='style'||nativeGeometryStyle(m.oldValue)!==nativeGeometryStyle(m.target.getAttribute('style')))){
    fastCompassDirty=true;scheduleFastRings();
   }
  });
  for(const el of nodes)fastGeometryObserver.observe(el,{attributes:true,attributeOldValue:true,attributeFilter:['style','class','hidden']});
 }

 const fastItems=new Set(),fastNpcs=new Set();
 function queueFastRingMarker(el){
  if(!el||el.nodeType!==1)return;
  if(el.matches(fastItemSelector))fastItems.add(el);
  if(el.matches(fastNpcSelector))fastNpcs.add(el);
 }
 function collectFastRingNodes(node,descendants=false){
  const el=node?.nodeType===1?node:node?.parentElement;
  if(!el||el.closest?.('[data-bftd-npc-ring],[data-bftd-front-ring-layer]'))return;
  queueFastRingMarker(el.closest?.(fastRingSelector));
  if(descendants&&el.childElementCount!==0)for(const child of el.querySelectorAll?.(fastRingSelector)||[])queueFastRingMarker(child);
 }
 function paintFastItemRing(el){
  const type=el.matches('.items-layer .ct-item')?itemType(el):null;
  if((!settings.showCompass&&!settings.showRings)||!type||settings.filters[type]===false){
   if(el.hasAttribute('data-bftd-ct-type'))clearRing(el);return;
  }
  if(el.dataset.bftdCtType!==type)el.dataset.bftdCtType=type;
   if(settings.showRings){if(el.dataset.bftdCtRingHidden!==undefined)delete el.dataset.bftdCtRingHidden;}
   else if(el.dataset.bftdCtRingHidden!=='true')el.dataset.bftdCtRingHidden='true';
  const color=settings.colors[type],offset=settings.ringSize+'px';
  if(el.style.getPropertyValue('--bftd-item-color')!==color)el.style.setProperty('--bftd-item-color',color);
  if(el.style.getPropertyValue('--bftd-ring-offset')!==offset)el.style.setProperty('--bftd-ring-offset',offset);
 }
 function flushFastRings(){
  fastRingFrame=false;
  if(!active()||!fastRingRoot||gameRoot()!==fastRingRoot){fastItems.clear();fastNpcs.clear();fastCompassDirty=false;return;}
  // Bound each frame; a large map replacement cannot introduce one long task.
  let n=0;
  for(const el of fastItems){
   fastItems.delete(el);if(fastRingRoot.contains(el)){paintFastItemRing(el);fastCompassDirty=true;fastGeometryDirty=true;}
   if(++n>=32)break;
  }
  const npcs=[];
  for(const el of fastNpcs){
   fastNpcs.delete(el);if(fastRingRoot.contains(el))npcs.push(el);
   if(npcs.length>=8)break;
  }
  if(fastCompassDirty){fastCompassDirty=false;updateCompassFromRings(fastRingRoot);}
  if(fastGeometryDirty){fastGeometryDirty=false;watchFastGeometry(fastRingRoot);}
  if(npcs.length)markNPCs(npcs);
  if(typeof syncFrontRings==='function')syncFrontRings(fastRingRoot);
  scheduleFastRings();
 }
 function scheduleFastRings(){
  if(fastRingFrame||(!fastItems.size&&!fastNpcs.size&&!fastCompassDirty&&!hasFrontMotion())||!active())return;
  fastRingFrame=true;
  if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(()=>safeTask('Fast map rings',flushFastRings));
  else setTimeout(()=>safeTask('Fast map rings',flushFastRings),16);
 }
 function fastRingMutations(records){
  if(!active())return;
  for(const m of records){
   if(m.type==='attributes'){
    // Observe identity changes only; never native movement styles/transforms.
    collectFastRingNodes(m.target,m.attributeName==='class'&&m.target.matches?.('.items-layer'));
   }else if(m.type==='characterData'){
    collectFastRingNodes(m.target);
   }else if(m.type==='childList'){
    const added=Array.from(m.addedNodes||[]),removed=Array.from(m.removedNodes||[]);
    if(m.target.closest?.('[data-bftd-front-ring-layer]'))continue;
    // React can replace the native viewport's children. Repair our owned
    // absolute overlay in the existing next-frame compass path.
    if(removed.includes(compass))fastCompassDirty=true;
    if(removed.some(n=>n.nodeType===1&&(n.matches?.('[data-bftd-npc-type]')||n.querySelector?.('[data-bftd-npc-type]')||(typeof frontRingLayers!=='undefined'&&[...frontRingLayers.values()].some(layer=>n===layer||n.contains?.(layer))))))fastCompassDirty=true;
    // Ignore our own attached ring. A native removal is eligible for repair.
    if(added.length&&added.every(n=>n.nodeType===1&&n.matches?.('[data-bftd-npc-ring]'))&&!removed.length)continue;
    // A collected/removed marked item must also update the pointer even when
    // no replacement marker is inserted. Ignore unrelated native removals.
    if(removed.some(n=>n.nodeType===1&&(n.matches?.('[data-bftd-ct-type]')||n.querySelector?.('[data-bftd-ct-type]')))){fastCompassDirty=true;fastGeometryDirty=true;}
    const geometrySelector='.items-layer,.ct-user:not(.npc),.ct-user.npc';
    if([...added,...removed].some(n=>n.nodeType===1&&(n.matches?.(geometrySelector)||n.querySelector?.(geometrySelector)))){fastGeometryDirty=true;fastCompassDirty=true;}
    collectFastRingNodes(m.target);
    for(const node of added)if(node.nodeType===1)collectFastRingNodes(node,true);
   }
  }
  scheduleFastRings();
 }
 function fastRingImageLoaded(e){if(!active()||!e.target?.matches?.('img'))return;collectFastRingNodes(e.target);scheduleFastRings();}
 function watchFastRingRoot(seed=false){
  const root=onRoute()?gameRoot():null;
  if(root!==fastRingRoot){
   if(typeof clearFrontRings==='function')clearFrontRings();
   fastRingObserver?.disconnect();fastRingObserver=null;watchFastGeometry(null);
   fastRingRoot?.removeEventListener?.('load',fastRingImageLoaded,true);
   for(const event of ['transitionrun','transitionstart','transitionend','transitioncancel'])fastRingRoot?.removeEventListener?.(event,frontMotionEvent,true);
   frontMotion.clear();
   fastItems.clear();fastNpcs.clear();fastCompassDirty=!!root;fastGeometryDirty=!!root;fastRingRoot=root;seed=true;
   if(root){
    try{
     fastRingObserver=new MutationObserver(fastRingMutations);
     fastRingObserver.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','src','srcset','data-src','data-srcset','alt','title','data-name','aria-label','npctype','data-type','data-item-type','fill']});
     root.addEventListener?.('load',fastRingImageLoaded,{capture:true,passive:true});
     for(const event of ['transitionrun','transitionstart','transitionend','transitioncancel'])root.addEventListener?.(event,frontMotionEvent,{capture:true,passive:true});
    }catch(_){fastRingObserver=null;}
   }
  }
  if(root&&seed&&active()){
   fastCompassDirty=true;fastGeometryDirty=true;
   for(const el of root.querySelectorAll(fastRingSelector))queueFastRingMarker(el);
   scheduleFastRings();
  }
 }
 function syncOrnaments(){if(!active())return;const node=town.querySelector('#'+ID+'-bonuses');if(!townPrefs.showStatus){node.textContent='';return;}const text=[...document.querySelectorAll('.rateBonus')].map(x=>x.textContent.trim()).filter(Boolean)[0];node.textContent=text||'Bonus indicators will appear when Torn exposes them.';}
 // Inline chest assistance shares the same location as minigame answers.
 runtime.phase='chest helper';
 const chestInline=document.createElement('section');chestInline.id=ID+'-chest-inline';chestInline.hidden=true;
 chestInline.setAttribute('aria-label','Combination chest hints');
 chestInline.innerHTML='<div class="ct-chest-line"><strong>Combination chest:</strong><span class="ct-next-code"></span><small class="ct-chest-count"></small><button class="ct-chest-refresh" type="button" aria-label="Refresh combination chest checks" title="Recheck visible chest results">↻ Refresh</button></div><div class="ct-chest-checks" role="log" aria-live="polite"></div><div class="ct-chest-note" role="status"></div>';
 helperSlot.appendChild(chestInline);
 chestInline.querySelector('.ct-chest-refresh')?.addEventListener('click',refreshChestHints);
 const decColors={red:'#8c4140',orange:'#b47a25',green:'#308754'};
 const validChestCode=digits=>Array.isArray(digits)&&digits.length===3&&digits.every(d=>Number.isInteger(d)&&d>=1&&d<=9)&&new Set(digits).size===3;
 const allChestCodes=()=>{const out=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)if(a!==b&&a!==c&&b!==c)out.push([a,b,c]);return out;};
 function codeFeedback(answer,guess){return guess.map((digit,i)=>answer[i]===digit?'green':answer.includes(digit)?'orange':'red');}
 let chestCodes=allChestCodes(),guessHistory=[],autoChestNode=null,autoChestSeen=false;
 // A fresh shuffled pool per chest. Only actual submitted digits are consumed;
 // ignored recommendations do not reduce the available discovery pool.
 let chestDiscoveryOrder=[],chestDiscoverySuggestion=null,chestDiscoveryAttempt=-1;
 function shuffleChestDigits(){
  const digits=[1,2,3,4,5,6,7,8,9];
  for(let i=digits.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[digits[i],digits[j]]=[digits[j],digits[i]];}
  return digits;
 }
 function knownChestDigits(){
  const found=new Set();
  for(const rec of guessHistory)if(validChestCode(rec.guess))rec.feedback.forEach((f,i)=>{if(f==='green'||f==='orange')found.add(rec.guess[i]);});
  return found;
 }
 function chestNeedsReview(){return guessHistory.some(g=>!g.pending&&!g.unlocked&&(!validChestCode(g.guess)||!g.feedback.every(Boolean)));}
 function uncheckedChestDigits(){
  const checked=new Set(guessHistory.filter(g=>validChestCode(g.guess)).flatMap(g=>g.guess));
  return [1,2,3,4,5,6,7,8,9].filter(d=>!checked.has(d));
 }
 function chestDiscoveryDigits(){
  if(knownChestDigits().size>=3||chestCodes.length<=1)return [];
  return chestDiscoveryOrder.filter(d=>uncheckedChestDigits().includes(d));
 }
 function chooseChestGuess(){
  if(guessHistory.some(g=>g.unlocked||g.feedback.every(f=>f==='green')))return null;
  if(!chestCodes.length||guessHistory.some(g=>g.pending)||chestNeedsReview())return null;
  if(chestCodes.length===1||knownChestDigits().size>=3)return null;
  if(chestDiscoveryAttempt===guessHistory.length&&(!chestDiscoverySuggestion||chestDiscoverySuggestion.every(d=>uncheckedChestDigits().includes(d))))return chestDiscoverySuggestion;
  const pool=chestDiscoveryDigits();
  if(chestDiscoverySuggestion){const previous=chestDiscoverySuggestion;pool.sort((a,b)=>Number(previous.includes(a))-Number(previous.includes(b)));}
  chestDiscoveryAttempt=guessHistory.length;
  chestDiscoverySuggestion=pool.length>=3?pool.slice(0,3):null;
  return chestDiscoverySuggestion;
 }
 function chestPossibleCodes(){return chestCodes.filter(c=>!guessHistory.some(g=>validChestCode(g.guess)&&g.guess.every((d,i)=>d===c[i])));}
 function setChestNote(text){chestInline.querySelector('.ct-chest-note').textContent=text||'';}
 let chestHintCacheKey=null,chestHintCache=null;
 function updateChest(){
  const hintKey=guessHistory.map(g=>g.guess.join('')+':'+g.feedback.join(',')+':'+g.pending+':'+!!g.unlocked).join('|')+'/'+chestCodes.length;
  if(chestHintCacheKey!==hintKey){chestHintCacheKey=hintKey;chestHintCache=chooseChestGuess();}
  const proposed=chestHintCache,suggestion=validChestCode(proposed)?proposed:null,n=chestCodes.length;const opened=guessHistory.some(g=>g.unlocked||g.feedback.every(f=>f==='green'));
  const pending=guessHistory.some(g=>g.pending);
  const possible=chestPossibleCodes();
  const list=possible.map(code=>code.join('')).join(' · ');
  chestInline.querySelector('.ct-next-code').textContent=opened?'Chest unlocked':pending?'Waiting for result...':chestNeedsReview()?'Waiting for readable native result':suggestion?'Try: '+suggestion.join(' · '):possible.length===1?'Code: '+list:possible.length?'Possible codes: '+list:'No consistent code';
  chestInline.querySelector('.ct-chest-count').textContent=n+' possible';
  const log=chestInline.querySelector('.ct-chest-checks');clearChildren(log);
  for(const [i,rec] of guessHistory.entries()){
   const row=document.createElement('div');row.className='ct-check-row';
   const label=document.createElement('span');label.textContent='Check '+(i+1)+':';row.append(label);
   for(let j=0;j<3;j++){
    // Freeze a paint-only snapshot, not the live wheel's positioned/clipped DOM.
    const b=document.createElement('div');
    b.className='ct-native-number-copy ct-number-unavailable';
    b.textContent=rec.guess[j]??'–';
    const paint=rec.visuals?.[j]?.styles;
    if(paint){for(const [key,value] of Object.entries(paint))if(value&&key!=='opacity')b.style.setProperty(key,value);}
    if(rec.feedback[j]&&!paint){b.style.setProperty('background-color',decColors[rec.feedback[j]]);b.style.setProperty('color','#fff');}
    if(!rec.feedback[j]){b.style.setProperty('background-color','var(--ct-theme-field,#444)');b.style.setProperty('background-image','none');b.style.setProperty('color','#fff');}
    if(rec.feedback[j]&&paint&&!rec.visuals[j].feedbackPaint){b.style.setProperty('background-color',decColors[rec.feedback[j]]);b.style.setProperty('background-image','none');b.style.setProperty('color','#fff');}
    b.title=rec.feedback[j]||'Native result not yet confirmed';b.setAttribute('aria-label',String(rec.guess[j]??'Unknown')+', '+(rec.feedback[j]||'unconfirmed'));
    row.append(b);
   }
   const status=document.createElement('small');status.textContent=rec.unlocked?'Unlocked':rec.pending?'Waiting for result…':rec.feedback.every(Boolean)?(rec.inferred?'Colours deduced from confirmed clues':''):'Result unconfirmed';row.append(status);log.append(row);

  }
 }
 function resetChest(){if(typeof runtime!=='undefined')runtime.chestClue='';chestCodes=allChestCodes();guessHistory=[];chestDiscoveryOrder=shuffleChestDigits();chestDiscoverySuggestion=null;chestDiscoveryAttempt=-1;chestHintCacheKey=null;chestHintCache=null;nativePending=null;setChestNote('');updateChest();}
 // Keep the temporary helper immediately after the visible main launcher.
 function syncHelperSlot(){
  if(onRoute()&&!active())return;
  const host=panel.parentElement;
  if(!onRoute()||!host||!panel.isConnected){helperSlot.hidden=true;if(helperSlot.parentElement)helperSlot.remove();return;}
  if(helperSlot.parentElement!==host||panel.nextElementSibling!==helperSlot)host.insertBefore(helperSlot,panel.nextElementSibling);
  if(visualPageActive()){safeTask('Daily checklist display',renderDailyChecklist);helperSlot.hidden=chestInline.hidden&&liveHints.hidden&&dailyPanel.hidden;}
 }
 function showInlineChest(show){if(show&&typeof holdWordCards==='function'&&holdWordCards()){chestInline.hidden=true;liveHints.hidden=false;syncHelperSlot();return;}chestInline.hidden=!show;if(show)liveHints.hidden=true;syncHelperSlot();}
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
  if(autoChestSeen&&autoChestNode?.isConnected&&isDrawn(autoChestNode)&&/successfully opened the chest/i.test(autoChestNode.innerText||'')&&nativeDigitNodes(autoChestNode).length===3)return autoChestNode;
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
 let currentChestLocation=null,chestMapEpoch=0,chestRestoreWaiting=false;
 const unfinishedChests=new Map(),CHEST_HISTORY_ROOT='northstar-chest-history-v1:';
 function chestLocation(node=null){
  const root=gameRoot();if(!root?.querySelectorAll)return null;
  const owner=typeof accountId==='string'?accountId:'';
  const positionNodes=[...root.querySelectorAll('.status-title,.map-header,.map-title,.coordinates,[class*="coordinate" i],[class*="coords" i],[class*="mapHeader" i],[class*="statusTitle" i],#ct-wrap *')];
  // Only match exact displayed coordinate text, or a coordinate at the end of
  // a header title. Ignore all hidden nodes and our own helper DOM.
  const coords=new Set();
  for(const el of positionNodes){
   if(el.closest?.('#'+ID+'-panel,#'+ID+'-hints-panel,#world,.items-layer')||!isDrawn(el))continue;
   const txt=(el.innerText||'').trim();
   const m=txt.match(/^(-?\d{1,5})\s*,\s*(-?\d{1,5})$/)||(/(?:status-title|map-header|map-title|mapHeader|statusTitle)/i.test(el.className||'')&&txt.match(/(?:^|\s)(-?\d{1,5})\s*,\s*(-?\d{1,5})$/));
   if(m)coords.add(Number(m[1])+','+Number(m[2]));
  }
  if(coords.size!==1)return null;
  const selected=root.querySelector?.('tr[aria-current="true"],tr[aria-current="page"],tr[aria-selected="true"],tr.current-map,tr.active-map,tr.selected,tr.active,tr.current,tr[class*="selected___"],tr[class*="active___"],tr[class*="current___"],tr[class*="selectedMap" i],tr[class*="currentMap" i],tr[class*="selected-map" i],tr[class*="current-map" i],tr[class*="active-map" i],[class*="mapRow"][class*="selected"],[class*="mapRow"][class*="active"]');
  let row=selected&&isDrawn(selected)?selected:null;
  if(!row){
   const rows=[...root.querySelectorAll('table tr')].filter(tr=>{
    if(!isDrawn(tr))return false;
    const table=tr.closest?.('table'),headers=table?.querySelectorAll('thead th')||[];
    const i=[...headers].findIndex(h=>/^join$/i.test((h.innerText||'').trim()));
    const cell=i>=0?tr.querySelectorAll('td')[i]:null;
    return !!cell&&!!cell.querySelector('button:disabled,[role="button"][aria-disabled="true"],[aria-current="true"]');
   });
   if(rows.length===1)row=rows[0];
  }
  const name=row?(row.querySelector?.('td:first-child')?.innerText||'').trim():'';
  const creator=row?(row.querySelector?.('td:nth-child(3)')?.innerText||'').trim():'';
  const shownMap=root.querySelector?.('.map-overview[data-map-id],.user-map-container[data-map-id]');
  const mapId=row?.getAttribute?.('data-map-id')||(shownMap&&isDrawn(shownMap)?shownMap.getAttribute('data-map-id'):'')||'';
  const identityNode=node?.closest?.('[data-chest-id],[data-combination-chest-id]')||node;
  const chestId=String(identityNode?.getAttribute?.('data-chest-id')||identityNode?.getAttribute?.('data-combination-chest-id')||'');
  return JSON.stringify([owner,chestMapEpoch,name,[...coords][0],mapId,creator,chestId]);
 }
 function diskChestLocation(location){
  try{
   const [owner,,name,coords,mapId,creator,chestId]=JSON.parse(location);
   // Do not persist a coordinate-only identity across page loads. Require
   // an identified account and a native map identity or explicit chest ID.
   if(!/^\d{1,12}$/.test(owner)||typeof accountId!=='string'||owner!==accountId||
      (typeof identityFromPage==='function'&&identityFromPage()?.id!==owner)||!/^[-]?\d+,[-]?\d+$/.test(coords)||!(name||mapId||chestId))return null;
   return {owner,key:JSON.stringify([mapId||name,creator,coords,chestId])};
  }catch(_){return null;}
 }
 function readChestHistory(owner){
  try{
   const raw=JSON.parse(localStorage.getItem(CHEST_HISTORY_ROOT+owner)||'{}'),out={};
   const now=Date.now();
   for(const [key,value] of Object.entries(raw||{})){
    // Expire old event-day snapshots; never load unvalidated stored data.
    if(value?.day===new Date(now).toISOString().slice(0,10)&&Number.isFinite(value.at)&&value.at<=now&&now-value.at<24*3600000&&Array.isArray(value.history)&&value.history.length>=1&&value.history.length<=4&&(value.history.length<4||value.history.at(-1)?.pending))out[key]=value;
   }
   return out;
  }catch(_){return {};}
 }
 function safeChestRecord(record){
  if(!validChestCode(record?.guess)||!Array.isArray(record.feedback)||record.feedback.length!==3||!record.feedback.every(f=>f===null||['red','orange','green'].includes(f))||record.unlocked)return null;
  return {guess:[...record.guess],feedback:[...record.feedback],colors:[],visuals:[],pending:!!record.pending,inferred:!!record.inferred};
 }
 function saveChestHistory(location){
  const disk=diskChestLocation(location);if(!disk)return;
  try{
   const saved=readChestHistory(disk.owner),history=guessHistory.map(safeChestRecord);
   if(history.some(g=>!g))return;
   if(!history.length||history.length>=4&&!history.at(-1)?.pending||history.some(g=>g.feedback.every(f=>f==='green')))delete saved[disk.key];
   else saved[disk.key]={day:new Date().toISOString().slice(0,10),at:Date.now(),history,order:[...chestDiscoveryOrder],suggestion:chestDiscoverySuggestion,attempt:chestDiscoveryAttempt};
   const bounded=Object.fromEntries(Object.entries(saved).sort((a,b)=>a[1].at-b[1].at).slice(-100));
   localStorage.setItem(CHEST_HISTORY_ROOT+disk.owner,JSON.stringify(bounded));
  }catch(_){}
 }
 function deleteChestHistory(location){
  const disk=diskChestLocation(location);if(!disk)return;
  try{const saved=readChestHistory(disk.owner);delete saved[disk.key];localStorage.setItem(CHEST_HISTORY_ROOT+disk.owner,JSON.stringify(saved));}catch(_){}
 }
 function loadChestHistory(location){
  const disk=diskChestLocation(location);if(!disk)return null;
  const saved=readChestHistory(disk.owner)[disk.key];if(!saved)return null;
  const history=saved.history.map(safeChestRecord);
  if(history.some(g=>!g)||history.some(g=>g.feedback.every(f=>f==='green'))||!Array.isArray(saved.order)||saved.order.length!==9||new Set(saved.order).size!==9||!saved.order.every(d=>Number.isInteger(d)&&d>=1&&d<=9))return null;
  return {history,order:saved.order,suggestion:validChestCode(saved.suggestion)?saved.suggestion:null,attempt:Number.isInteger(saved.attempt)?saved.attempt:-1,pending:null,fromDisk:true};
 }
 function rememberChest(){
  if(!currentChestLocation)return;
  saveChestHistory(currentChestLocation);
  if(!guessHistory.length||guessHistory.some(g=>g.unlocked)||guessHistory.length>=4){unfinishedChests.delete(currentChestLocation);return;}
  unfinishedChests.set(currentChestLocation,{history:guessHistory,order:chestDiscoveryOrder,suggestion:chestDiscoverySuggestion,attempt:chestDiscoveryAttempt,pending:nativePending});
  if(unfinishedChests.size>100)unfinishedChests.delete(unfinishedChests.keys().next().value);
 }
 function restoreChest(location,node){
  const saved=location&&(unfinishedChests.get(location)||loadChestHistory(location));if(!saved)return false;
  const snap=chestSnapshot(node);
  // A full allotment indicates a fresh native chest, even at the same tile.
  // Refuse a conflicting attempt count rather than merge different chests.
  if(snap.count==null){chestRestoreWaiting=true;return false;}
  chestRestoreWaiting=false;
  // A click awaiting acceptance may have been saved immediately before reload.
  // If Torn confirms it was not consumed, discard only that pending row.
  if(saved.fromDisk&&saved.history.at(-1)?.pending&&snap.count===5-saved.history.length)saved.history.pop();
  if(!saved.history.length||snap.count!==4-saved.history.length){unfinishedChests.delete(location);deleteChestHistory(location);return false;}
  const last=saved.history.at(-1);
  // Where the submitted digits and their feedback are still shown, reject
  // a visibly conflicting result rather than use stale clues from this tile.
  if(snap.colors.every(c=>c.state)&&last.feedback.every(Boolean)&&(!snap.digits.every((d,i)=>d===last.guess[i])||!snap.colors.every((c,i)=>c.state===last.feedback[i]))){unfinishedChests.delete(location);deleteChestHistory(location);return false;}
  guessHistory=saved.history;chestDiscoveryOrder=saved.order;chestDiscoverySuggestion=saved.suggestion;chestDiscoveryAttempt=saved.attempt;
  nativePending=saved.pending;
  if(saved.fromDisk&&!last.feedback.every(Boolean)){
   last.pending=false;
   // Only reread native result if the already consumed guess is still shown.
   nativePending={record:last,before:{count:snap.count+1,colors:[]},time:performance.now(),sawDisabled:false,resultObserved:false,lastVisualKey:'',candidateKey:'',partialKey:'',sawClear:false,requestSeen:true};
  }
  chestHintCacheKey=null;recomputeChestCodes();updateChest();saveChestHistory(location);
  return true;
 }
 function leaveChest(){
  if(!chestRestoreWaiting)rememberChest();showInlineChest(false);autoChestSeen=false;autoChestNode=null;nativePending=null;currentChestLocation=null;chestRestoreWaiting=false;
 }
 // A native map join makes any coordinate-only identity obsolete.
 document.addEventListener('click',e=>{
  if(!e.isTrusted||!active())return;
  const target=e.target?.closest?.('button,a,[role="button"],[title],[aria-label]');
  const cell=e.target?.closest?.('td'),table=cell?.closest?.('table');
  const header=table?.querySelectorAll('thead th')[cell?.cellIndex];
  const joinCell=cell&&gameRoot()?.contains(table)&&/^join$/i.test((header?.innerText||'').trim());
  if(joinCell||target&&/^(?:join|join map)$/i.test((target.getAttribute('aria-label')||target.getAttribute('title')||target.innerText||'').trim())){
   if(autoChestSeen)leaveChest();unfinishedChests.clear();chestMapEpoch++;currentChestLocation=null;
  }
 },true);
 const NATIVE_DIGIT_SELECTOR='[class^="number___"],[class*=" number___"],[class^="digit___"],[class*=" digit___"]';
 function nodeDigit(el){
  const visibleText=(el.innerText||el.textContent||'').trim();
  const value=el.matches('input,select')?el.value:/^[0-9]$/.test(visibleText)?visibleText:el.getAttribute('aria-valuenow')??visibleText;
  return /^[0-9]$/.test(String(value).trim())?Number(value):null;
 }
 // The wheel contains rendered digits outside its clipping window. A nonzero
 // bounding box alone does not mean that digit is selected.
 function nativeNumberGeometry(el,scope){
  const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let left=r.left,right=r.right,top=r.top,bottom=r.bottom,clipCenter=null;
  for(let e=el.parentElement;e;e=e.parentElement){
   const st=getComputedStyle(e),box=e.getBoundingClientRect();
   if(st.display==='none'||st.visibility==='hidden'||Number(st.opacity)===0||e.getAttribute('aria-hidden')==='true')return null;
   const clipX=/hidden|clip|scroll|auto/.test(st.overflowX||st.overflow||''),clipY=/hidden|clip|scroll|auto/.test(st.overflowY||st.overflow||'');
   if(clipX){left=Math.max(left,box.left);right=Math.min(right,box.right);}
   if(clipY){
    top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);
    if(clipCenter===null&&box.height<=r.height*3.5)clipCenter=box.top+box.height/2;
   }
   if(e===scope)break;
  }
  const fraction=Math.max(0,right-left)*Math.max(0,bottom-top)/Math.max(1,r.width*r.height);
  if(fraction<.45||cx<left||cx>right||cy<top||cy>bottom)return null;
  let hit=false;
  try{const stack=document.elementsFromPoint?.(cx,cy)||[];const top=stack.map(n=>n.matches?.(NATIVE_DIGIT_SELECTOR)?n:n.closest?.(NATIVE_DIGIT_SELECTOR)).find(Boolean);hit=top===el;}catch(_){}
  const raw=[el.getAttribute('aria-selected'),el.getAttribute('data-selected')];
  const selected=raw.includes('true')||/(?:^|\s)(?:selected|active|current)(?:___[^\s]+)?(?:\s|$)/i.test(String(el.className));
  return {el,r,cx,cy,hit,selected,clipCenter,fraction};
 }
 function selectedNativeNumbers(nodes,scope){
  const valid=nodes.map(e=>nativeNumberGeometry(e,scope)).filter(Boolean);
  if(valid.length===3){
   const row=valid.sort((a,b)=>a.cx-b.cx);
   if(row.some((x,i)=>i>0&&x.cx-row[i-1].cx<Math.min(x.r.width,row[i-1].r.width)*.5)||Math.max(...row.map(x=>x.cy))-Math.min(...row.map(x=>x.cy))>Math.max(8,Math.max(...row.map(x=>x.r.height))*.65))return [];
   return row.map(x=>x.el);
  }
  if(valid.length<3)return [];
  const columns=[];
  for(const x of valid.sort((a,b)=>a.cx-b.cx)){
   let col=columns.find(c=>Math.abs(c[0].cx-x.cx)<=Math.max(3,Math.min(c[0].r.width,x.r.width)*.45));
   if(!col){col=[];columns.push(col);}col.push(x);
  }
  if(columns.length!==3)return [];
  const winners=[];
  for(const col of columns){
   const center=(Math.min(...col.map(x=>x.cy))+Math.max(...col.map(x=>x.cy)))/2;
   const rank=x=> (x.selected?1000:0)+(x.hit?15:0)+x.fraction*10-Math.abs(x.cy-(x.clipCenter??center))/Math.max(1,x.r.height)*30;
   col.sort((a,b)=>rank(b)-rank(a));
   if(col.length>1&&Math.abs(rank(col[0])-rank(col[1]))<.5)return [];
   winners.push(col[0]);
  }
  if(Math.max(...winners.map(x=>x.cy))-Math.min(...winners.map(x=>x.cy))>Math.max(8,Math.max(...winners.map(x=>x.r.height))*.65))return [];
  return winners.map(x=>x.el);
 }
 function nativeDigitNodes(node){
  if(!node)return [];
  const native=[...node.querySelectorAll(NATIVE_DIGIT_SELECTOR)].filter(el=>!el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,.ct-native-number-copy,.items-layer')&&isDrawn(el)&&nodeDigit(el)!==null);
  if(native.length)return selectedNativeNumbers(native,node);
  const query='input,select,[role="spinbutton"],[aria-valuenow],button,span,div,b,strong';
  const btn=unlockControl(node),br=btn?.getBoundingClientRect();
  const eligible=[...node.querySelectorAll(query)].filter(el=>{
   if(el.closest('#'+ID+'-decoder,#'+ID+'-hints-panel,#'+ID+'-panel,.items-layer')||!isDrawn(el)||nodeDigit(el)===null)return false;
   const r=el.getBoundingClientRect();return !!nativeNumberGeometry(el,node)&&r.width>=9&&r.width<=130&&r.height>=9&&r.height<=130&&(!br||r.bottom<=br.top+12);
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
  const src=String(value||'').trim().toLowerCase();
  if(/^(?:red|green|orange|yellow)$/.test(src))return src==='yellow'?'orange':src;
  const image=src.match(/url\([^)]*?[/_-](red|green|orange|yellow)(?=[_.\-/]|\))[^)]*\)/);
  if(image)return image[1]==='yellow'?'orange':image[1];
  // Recognise result-specific native image filenames when no CSS colour is used.
  const resultImage=src.match(/url\([^)]*?[/_-](wrong[ _-]?position|incorrect[ _-]?position|misplaced|incorrect|wrong|correct)(?=[_.\-/]|\))[^)]*\)/);
  if(resultImage)return /position|misplaced/.test(resultImage[1])?'orange':resultImage[1]==='correct'?'green':'red';
  const hits=[];
  for(const m of src.matchAll(/rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?/g)){
   if(m[4]!==undefined&&Number(m[4])<.15)continue;
   const [r,g,b]=m.slice(1,4).map(Number),hi=Math.max(r,g,b),lo=Math.min(r,g,b);
   if(hi<30||hi-lo<20)continue;
   const hue=((hi===r?60*(g-b)/(hi-lo):hi===g?60*(2+(b-r)/(hi-lo)):60*(4+(r-g)/(hi-lo)))+360)%360;
   if(hue>65&&hue<=165&&g>r&&g>b*1.08)hits.push('green');
   else if(hue>=18&&hue<=65&&r>=g*.9&&b<Math.min(r,g)*.88)hits.push('orange');
   else if((hue<18||hue>345)&&r>g*1.1&&r>b*1.1)hits.push('red');
  }
  for(const m of src.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/g)){
   const h=m[1].length===3?m[1].split('').map(x=>x+x).join(''):m[1];
   const state=classifyNativeColor('rgb('+[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).join(',')+')');if(state)hits.push(state);
  }
  const unique=[...new Set(hits)];return unique.length===1?unique[0]:null;
 }
 function captureNumberVisual(el){
  const style=getComputedStyle(el),rect=el.getBoundingClientRect();
  const props=['background-color','background-image','background-position','background-size','background-repeat','background-origin','background-clip','color','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-shadow','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-style','border-right-style','border-bottom-style','border-left-style','border-top-width','border-right-width','border-bottom-width','border-left-width','border-radius','box-shadow','box-sizing','padding-top','padding-right','padding-bottom','padding-left','opacity','filter','outline-color','outline-style','outline-width'];
  const styles={};for(const key of props){const value=style.getPropertyValue(key);if(value)styles[key]=value;}
  styles.width=rect.width+'px';styles.height=rect.height+'px';styles['box-sizing']='border-box';
  return {className:typeof el.className==='string'?el.className:'number___UcBnj',styles};
 }
 function chestSemanticState(e){
  const raw=[e.getAttribute('data-state'),e.getAttribute('data-feedback'),e.getAttribute('data-result'),e.getAttribute('aria-label'),e.title,String(e.className)].filter(Boolean).join(' ').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
  if(/misplaced|wrong[ _-]?position|incorrect[ _-]?position|part(?:ial|ly)[ _-]?correct|(?:^|[ _-])(?:orange|yellow|misplaced)(?:___|[ _-]|$)/.test(raw))return 'orange';
  if(/incorrect|not[ _-]?in[ _-]?code|wrong[ _-]?number|number[ _-]?wrong|absent|(?:^|[ _-])(?:red|wrong|incorrect|absent)(?:___|[ _-]|$)/.test(raw))return 'red';
  if(/(?:^|[ _-])(?:correct|green)(?:___|[ _-]|$)|correct[ _-]?position|right[ _-]?position/.test(raw))return 'green';
  return null;
 }
 // A result tile may be a separate sibling or an opaque CSS image/sprite.
 // Decode only artwork already displayed by Torn (cache-only, never request
 // unknown assets or retry over the network). The visible tile is the clue.
 const chestArtworkCache=new Map();
 function chestCachedArtwork(raw){
  if(typeof URL!=='function'||typeof fetch!=='function'||typeof createImageBitmap!=='function'||typeof location==='undefined')return null;
  let url;try{url=new URL(raw,location.href);}catch(_){return null;}
  if(url.origin!==location.origin||!/^\/images\/.*(?:christmas|chest)/i.test(url.pathname)||url.search||url.hash)return null;
  if(chestArtworkCache.has(url.href))return chestArtworkCache.get(url.href);
  if(chestArtworkCache.size>=32)return null;
  chestArtworkCache.set(url.href,null);
  fetch(url.href,{mode:'same-origin',cache:'only-if-cached',credentials:'same-origin',redirect:'error'}).then(r=>r.ok?r.blob():null).then(b=>b?createImageBitmap(b):null).then(img=>{if(img){chestArtworkCache.set(url.href,img);scheduleChestScan();}}).catch(()=>{});
  return null;
 }
 function chestPixelState(data){
  const votes={red:0,orange:0,green:0};let total=0;
  for(let i=0;i<data.length;i+=4){const [r,g,b,a]=data.slice(i,i+4);if(a<100||Math.max(r,g,b)<65)continue;total++;
   if(g>=r*.99&&g>b*1.18&&g-b>=18)votes.green++;
   else if(r-g>=15&&r>b*1.14&&g-b<=19)votes.red++;
   else if(r-g>=13&&g-b>=24&&r>b*1.35)votes.orange++;
  }
  const ranked=Object.entries(votes).sort((a,b)=>b[1]-a[1]);
  return total>=8&&ranked[0][1]>=total*.24&&ranked[0][1]>ranked[1][1]*1.5?ranked[0][0]:null;
 }
 function chestImageSize(value,bw,bh,iw,ih){
  if(value==='cover'||value==='contain'){const scale=(value==='cover'?Math.max:Math.min)(bw/iw,bh/ih);return [iw*scale,ih*scale];}
  const parts=String(value||'auto').trim().split(/\s+/),len=(v,base)=>/^-?[\d.]+px$/.test(v)?parseFloat(v):/^-?[\d.]+%$/.test(v)?parseFloat(v)*base/100:null;
  let w=len(parts[0],bw),h=len(parts[1]||'auto',bh);if(w===null&&h===null)return [iw,ih];if(w===null)w=h*iw/ih;if(h===null)h=w*ih/iw;return [w,h];
 }
 function chestImageOffset(v,space){if(v==='left'||v==='top')return 0;if(v==='right'||v==='bottom')return space;if(v==='center')return space/2;if(/^-?[\d.]+%$/.test(v))return parseFloat(v)*space/100;if(/^-?[\d.]+px$/.test(v))return parseFloat(v);return 0;}
 function chestArtworkState(e,style,rect,digitRect){
  if(!style||!rect.width||!rect.height)return null;
  const image=String(style.backgroundImage&&style.backgroundImage!=='none'?style.backgroundImage:style.content||''),match=image.match(/^url\(["']?([^"')]+)["']?\)$/i);
  const nativeImage=e.tagName==='IMG'&&e.complete&&e.naturalWidth>0;
  const asset=nativeImage?(e.currentSrc||e.src):match?.[1];if(!asset)return null;
  const key=[asset,style.backgroundPosition,style.backgroundSize,style.filter,style.opacity].join('|');
  const img=nativeImage?e:chestCachedArtwork(asset);if(!img)return {key,state:null};
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return {key,state:null};
  let [w,h]=nativeImage?[rect.width,rect.height]:chestImageSize(style.backgroundSize,rect.width,rect.height,iw,ih);
  if(w<=0||h<=0)return {key,state:null};
  const pos=String(style.backgroundPosition||'0% 0%').split(/\s+/),ox=nativeImage?0:chestImageOffset(pos[0],rect.width-w),oy=nativeImage?0:chestImageOffset(pos[1]||'50%',rect.height-h);
  // The bottom centre of each displayed tile carries the red/orange/green
  // tint; avoid borders, glyphs and neighbouring digit artwork.
  const x1=Math.max(rect.left+ox,digitRect.left+digitRect.width*.15),x2=Math.min(rect.left+ox+w,digitRect.right-digitRect.width*.15),y1=Math.max(rect.top+oy,digitRect.top+digitRect.height*.48),y2=Math.min(rect.top+oy+h,digitRect.bottom-digitRect.height*.10);
  if(x2<=x1||y2<=y1)return {key,state:null};
  try{const c=document.createElement('canvas');c.width=24;c.height=16;const g=c.getContext('2d',{willReadFrequently:true});if(!g)return {key,state:null};if(style.filter&&style.filter!=='none'&&'filter' in g)g.filter=style.filter;g.drawImage(img,(x1-rect.left-ox)*iw/w,(y1-rect.top-oy)*ih/h,(x2-x1)*iw/w,(y2-y1)*ih/h,0,0,24,16);return {key,state:chestPixelState(g.getImageData(0,0,24,16).data),sampled:true};}catch(_){return {key,state:null};}
 }
 function digitFeedback(el,scope,index){
  const candidates=[],artworkKeys=[],artworkSamples=[];
  // Keep the raw pre-submit sample for each position, even if it was neutral
  // or not accepted as result feedback. A reused image can change pixels
  // without changing its URL, background position or native element class.
  const before=nativePending?.before?.colors?.[index];
  const addArtwork=(art,rank)=>{
   if(!art)return;
   artworkKeys.push(art.key);artworkSamples.push({key:art.key,state:art.state,sampled:!!art.sampled});
   if(!art.state||!before)return;
   const previous=before.artworkSamples?.filter(x=>x.key===art.key)||[];
   const changed=previous.some(x=>x.sampled&&x.state!==art.state)&&!previous.some(x=>x.state===art.state);
   if(!before.artworkKeys?.includes(art.key)||changed)candidates.push({state:art.state,color:decColors[art.state],paint:null,styles:{},rank,pixel:true});
  };
  const add=(e,style,rank,semantic=null)=>{
   if(!style||style.display==='none'||style.visibility==='hidden'||Number(style.opacity)===0)return;
   // The native result can be a wheel background, a gradient, an outline,
   // or a pseudo-element rather than a colour on the number itself.
   const entries=[['background-image',style.backgroundImage],['background-color',style.backgroundColor],['box-shadow',style.boxShadow],['outline-color',style.outlineColor],['border-top-color',style.borderTopColor]];
   for(const [paint,color] of entries){
    if(paint==='outline-color'&&(!style.outlineStyle||style.outlineStyle==='none'))continue;
    if(paint==='border-top-color'&&(!style.borderTopStyle||style.borderTopStyle==='none'))continue;
    const state=classifyNativeColor(color);
    if(!state)continue;
    const styles={};
    for(const prop of ['background-color','background-image','background-position','background-size','background-repeat','background-origin','background-clip','box-shadow','filter']){
     const value=style.getPropertyValue?.(prop)||style[prop.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())];if(value)styles[prop]=value;
    }
    candidates.push({state,semantic:!!semantic&&semantic===state,color,paint,styles,rank:rank+(semantic===state?50:0)+(paint==='background-image'?3:paint==='background-color'?2:0)});
   }
   if(semantic)candidates.push({state:semantic,semantic:true,color:decColors[semantic],paint:null,styles:{},rank:rank+40});
   const art=chestArtworkState(e,style,e.getBoundingClientRect(),el.getBoundingClientRect());
   addArtwork(art,rank+1);

  };
  for(let e=el,i=0;e&&e!==scope&&i<5;i++,e=e.parentElement){
   if(e!==el){
    const local=[...e.querySelectorAll(NATIVE_DIGIT_SELECTOR)].filter(n=>isDrawn(n)&&nodeDigit(n)!==null);
    if(local.length>1){const x=el.getBoundingClientRect();if(local.some(n=>{const r=n.getBoundingClientRect();return Math.abs(r.left+r.width/2-x.left-x.width/2)>Math.max(3,x.width*.55);}))break;}
   }
   const semantic=chestSemanticState(e),style=getComputedStyle(e);
   add(e,style,10+i,semantic);
   for(const pseudo of ['::before','::after'])try{const ps=getComputedStyle(e,pseudo);if(ps.content&&ps.content!=='none'&&ps.content!=='normal')add(e,ps,30+i,semantic);}catch(_){}
   // A separate, visible overlay within this wheel can carry its result.
   for(const child of Array.from(e.children||[])){
    if(child===el||child.contains?.(el)||child.matches?.(NATIVE_DIGIT_SELECTOR)||child.querySelectorAll?.(NATIVE_DIGIT_SELECTOR).length||!isDrawn(child))continue;
    const cr=child.getBoundingClientRect(),r=el.getBoundingClientRect();
    if(cr.right<=r.left||cr.left>=r.right||cr.bottom<=r.top||cr.top>=r.bottom)continue;
    const state=chestSemanticState(child);
    if(state||/feedback|result|overlay|highlight|status/i.test(String(child.className)))add(child,getComputedStyle(child),25+i,state);
   }
  }
  // The common three-wheel wrapper may contain independent coloured layers
  // as siblings of the digit columns, not descendants of a number.
  const r=el.getBoundingClientRect();
  for(const layer of Array.from(scope.querySelectorAll('*')).slice(0,240)){
   if(layer===el||layer.contains(el)||el.contains(layer)||layer.matches(NATIVE_DIGIT_SELECTOR)||layer.querySelectorAll(NATIVE_DIGIT_SELECTOR).length||!isDrawn(layer))continue;
   const b=layer.getBoundingClientRect(),overlap=Math.max(0,Math.min(b.right,r.right)-Math.max(b.left,r.left))*Math.max(0,Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top));
   if(overlap<r.width*r.height*.22)continue;
   const st=getComputedStyle(layer),local=b.width<=r.width*1.35&&b.height<=r.height*2;
   if(local){add(layer,st,36,chestSemanticState(layer));for(const pseudo of ['::before','::after'])try{const ps=getComputedStyle(layer,pseudo);if(ps.content&&ps.content!=='none'&&ps.content!=='normal')add(layer,ps,38,chestSemanticState(layer));}catch(_){}}
   else {const art=chestArtworkState(layer,st,b,r);addArtwork(art,32);}
  }
  // A shared ancestor can paint a single three-digit sprite. Sample its
  // rendered artwork per digit instead of assigning one colour to all three.
  for(let e=el.parentElement;e;e=e.parentElement){const b=e.getBoundingClientRect();if(b.width>r.width*1.35){for(const st of [getComputedStyle(e),...['::before','::after'].map(p=>{try{return getComputedStyle(e,p);}catch(_){return null;}})]){if(!st||st.content==='none')continue;const art=chestArtworkState(e,st,b,r);addArtwork(art,31);}}if(e===scope)break;}
  candidates.sort((a,b)=>b.rank-a.rank);
  const best=candidates[0];if(!best)return {state:null,color:'',artworkKeys,artworkSamples};
  // Conflicting explicit result labels are not safe colour evidence.
  if(candidates.some(c=>c.semantic&&best.semantic&&c.state!==best.state))return {state:null,color:''};
  return {...best,artworkKeys,artworkSamples};
 }
 function chestSnapshot(node){
  const els=nativeDigitNodes(node);
  let digits,colors,visuals=[];
  if(els.length===3){digits=els.map(nodeDigit);colors=els.map((e,i)=>digitFeedback(e,node,i));visuals=els.map(captureNumberVisual);}
  else {
   const full=[...node.querySelectorAll('input')].find(e=>isDrawn(e)&&/^\d{3}$/.test(e.value||''));
   digits=full?String(full.value).split('').map(Number):[null,null,null];colors=digits.map(()=>({state:null,color:''}));
  }
  const txt=(node.innerText||'').replace(/\s+/g,' ');
  const rootTxt=(gameRoot()?.innerText||'').replace(/\s+/g,' ').slice(0,1800);
  const attempt=(txt+' '+rootTxt).match(/(\d+)\s*attempts?\s*(?:remaining|left)|attempts?\s*(?:remaining|left)\s*:?\s*(\d+)/i);
  const btn=unlockControl(node);
  return {digits,colors,visuals,count:attempt?Number(attempt[1]??attempt[2]):null,disabled:!!(btn&&(btn.disabled||btn.getAttribute('aria-disabled')==='true')),key:colors.map((c,i)=>[c.state,c.color,visuals[i]?.styles['background-color'],visuals[i]?.styles['background-image'],visuals[i]?.className,JSON.stringify(c.styles||{})].join(':')).join('|')};
 }
 function beginChest(node){
  if(!autoChestSeen){autoChestSeen=true;resetChest();chestRestoreWaiting=false;currentChestLocation=chestLocation(node);restoreChest(currentChestLocation,node);}
  else if(chestRestoreWaiting&&!guessHistory.length)restoreChest(currentChestLocation,node);
  autoChestNode=node;chestMissingAt=0;
  showInlineChest(true);
 }
 function logNativeUnlock(e){
  if(!e.isTrusted||!active())return;
  const node=findVisibleComboChest();if(!node)return;
  const btn=unlockControl(node);if(!btn||!btn.contains(e.target)||btn.disabled||btn.getAttribute('aria-disabled')==='true')return;
  beginChest(node);
  if(!currentChestLocation||(!guessHistory.length&&!diskChestLocation(currentChestLocation))){const next=chestLocation(node);if(next&&next!==currentChestLocation){currentChestLocation=next;restoreChest(next,node);}}
  const snap=chestSnapshot(node);
  if(nativePending?.record.pending&&performance.now()-nativePending.time<350&&snap?.digits.every((d,i)=>d===nativePending.record.guess[i]))return;
  startChestAttempt(node,snap);
 }
 function startChestAttempt(node,snap,digits=null){
  if(nativePending){
   syncNativeChest(node);
   if(nativePending){nativePending.record.pending=false;nativePending=null;}
  }
  const guess=validChestCode(digits)?digits:validChestCode(snap?.digits)?snap.digits:[null,null,null];
  const record={guess:[...guess],feedback:[null,null,null],colors:[],visuals:snap?.visuals||[],pending:true};
  guessHistory.push(record);
  nativePending={record,before:snap,time:performance.now(),sawDisabled:!!snap?.disabled,resultObserved:false,lastVisualKey:snap?.key||'',candidateKey:'',partialKey:'',sawClear:false,requestSeen:false};
  setChestNote(validChestCode(record.guess)?'':'Could not identify all three selected digits. Waiting for native submission.');
  updateChest();saveChestHistory(currentChestLocation);
  if(typeof scheduleChestScan==='function')scheduleChestScan();
  return nativePending;
 }
 function captureNativeChestSubmission(digits){
  if(!active())return null;
  const node=findVisibleComboChest();
  // Never create a combination check from a keyed chest or unrelated request.
  if(!node)return null;
  beginChest(node);
  if(!currentChestLocation||(!guessHistory.length&&!diskChestLocation(currentChestLocation))){const next=chestLocation(node);if(next&&next!==currentChestLocation){currentChestLocation=next;restoreChest(next,node);}}
  let p=nativePending;
  if(p?.resultObserved||p&&performance.now()-p.time>=350)p=null;
  if(p?.requestSeen){
   // Ignore a repeated notification of the same in-flight request.
   if(!p.resultObserved&&performance.now()-p.time<350&&(!validChestCode(digits)||digits.every((d,i)=>d===p.record.guess[i])))return p;
   p=null;
  }
  if(!p){
   if(!validChestCode(digits))return null;
   p=startChestAttempt(node,chestSnapshot(node),digits);
  }
  p.requestSeen=true;
  if(validChestCode(digits))confirmSubmittedChestDigits(p,digits);
  saveChestHistory(currentChestLocation);
  if(typeof scheduleChestScan==='function')scheduleChestScan();
  return p;
 }
 function refreshChestHints(){
  if(!active())return;
  const node=findVisibleComboChest();if(!node)return;
  beginChest(node);
  if(!currentChestLocation||(!guessHistory.length&&!diskChestLocation(currentChestLocation))){const next=chestLocation(node);if(next&&next!==currentChestLocation){currentChestLocation=next;restoreChest(next,node);}}
  // Failed/late cache-only artwork decodes can be retried on explicit refresh.
  for(const [key,image] of chestArtworkCache)if(!image)chestArtworkCache.delete(key);
  syncNativeChest(node);
  chestHintCacheKey=null;
  recomputeChestCodes();updateChest();
  if(typeof scheduleChestScan==='function')scheduleChestScan();
 }
 document.addEventListener('click',logNativeUnlock,true);
 function readSubmittedChestDigits(body){
  let data;try{data=typeof body==='string'?JSON.parse(body):body instanceof URLSearchParams?fromEntries(body):body;}catch(_){try{const params=new URLSearchParams(body);data=fromEntries(params);for(const key of ['combination','code','digits','numbers','guess','combination[]','numbers[]'])if(params.getAll(key).length===3)data[key]=params.getAll(key);}catch(_){}}
  if(!data||typeof data!=='object')return null;
  const decode=raw=>{
   const values=Array.isArray(raw)?raw:typeof raw==='string'||typeof raw==='number'?String(raw).trim().split(/[,;\s-]+|(?=\d)/):[];
   const digits=values.map(Number);return validChestCode(digits)&&values.every(v=>/^[1-9]$/.test(String(v)))?digits:null;
  };
  for(const source of [data,data.data,data.payload,data.chest,data.combination]){
   if(!source||typeof source!=='object')continue;
   for(const field of ['combination','code','digits','numbers','guess','combination[]','numbers[]']){
    const digits=decode(source[field]);if(digits)return digits;
   }
   for(const prefix of ['number','digit','code','combination']){
    const values=[1,2,3].map(i=>source[prefix+i]??source[prefix+'_'+i]);const digits=decode(values);if(digits)return digits;
   }
  }
  return null;
 }
 function confirmSubmittedChestDigits(p,digits){
  if(!p||p!==nativePending||!validChestCode(digits))return;
  if(!digits.every((d,i)=>d===p.record.guess[i])){
   chestDiscoveryAttempt=-1;chestHintCacheKey=null;p.record.guess=[...digits];p.record.feedback=[null,null,null];p.record.colors=[];p.record.visuals=[];p.record.pending=true;p.resultObserved=false;p.candidateKey='';p.partialKey='';p.sawClear=false;recomputeChestCodes();updateChest();
  }
 }
 function readChestResultFeedback(data){
  // Never decode solution/code/combination fields, numeric status values or
  // a response to anything except the player's already submitted attempt.
  for(const source of [data,data?.result,data?.data,data?.data?.result]){
   if(!source||typeof source!=='object')continue;
   for(const field of ['feedback','colors','colours','digitColors','digitColours','numberColors','numberColours']){
    const raw=source[field];if(!Array.isArray(raw)||raw.length!==3)continue;
    const out=raw.map(x=>{const v=typeof x==='string'?x:x?.color??x?.colour??x?.feedback;return typeof v==='string'&&/^(red|green|orange|yellow)$/i.test(v.trim())?(v.trim().toLowerCase()==='yellow'?'orange':v.trim().toLowerCase()):null;});
    if(out.every(Boolean))return out;
   }
  }
  return null;
 }
 function recomputeChestCodes(){
  chestCodes=allChestCodes().filter(code=>guessHistory.every(rec=>!validChestCode(rec.guess)||!rec.feedback.every(f=>f==='red'||f==='orange'||f==='green')||codeFeedback(code,rec.guess).every((f,i)=>f===rec.feedback[i])));
  setChestNote(chestCodes.length?'':'The observed clues conflict; no code can be recommended reliably.');
 }
 function nativeFeedbackVisual(v,c){
  const styles={...(v?.styles||{})};
  // Apply the actual colour-bearing layer over the number's native paint.
  // Use the detected native gradient/sprite or background when available;
  // a semantic-only result receives the corresponding readable fallback.
  if(c.paint==='background-image'||c.paint==='background-color'){
   for(const [key,value] of Object.entries(c.styles||{}))if(value)styles[key]=value;
   styles[c.paint]=c.color;
   if(c.paint==='background-color'&&!(c.styles||{})['background-image'])styles['background-image']='none';
  }else if(c.paint==='box-shadow'){styles['box-shadow']=c.color;styles['background-color']=decColors[c.state];}
  else {styles['background-color']=decColors[c.state];styles['background-image']='none';styles.color='#fff';}
  return {className:v?.className||'',styles,feedbackPaint:true};
 }
 function commitChestResult(p,colors,visuals){
  if(!p||nativePending!==p||!validChestCode(p.record.guess)||colors.length!==3||!colors.every(c=>c.state))return;
  p.record.feedback=colors.map(c=>c.state);p.record.colors=colors.map(c=>c.color||'');
  p.record.visuals=colors.map((c,i)=>nativeFeedbackVisual(visuals?.[i]||p.record.visuals?.[i],c));
  p.record.pending=false;p.resultObserved=true;recomputeChestCodes();updateChest();saveChestHistory(currentChestLocation);
 }
 function markChestUnlocked(p){
  if(!p||nativePending!==p||p.record.unlocked)return;
  const current=findVisibleComboChest(),snap=current&&chestSnapshot(current);
  if(validChestCode(p.record.guess)){
   const same=snap&&snap.digits.every((d,i)=>d===p.record.guess[i]);
   const visibleGreen=same&&snap.colors.every(c=>c.state==='green');
   commitChestResult(p,visibleGreen?snap.colors:[0,1,2].map(()=>({state:'green',color:decColors.green})),same?snap.visuals:p.record.visuals);
  }
  p.record.pending=false;p.record.unlocked=true;
  // Torn confirmed an actual successful Unlock. A missed earlier result can
  // now be reconstructed exactly from the verified answer, not guessed.
  if(validChestCode(p.record.guess)){
   for(const rec of guessHistory){
    if(rec===p.record||!validChestCode(rec.guess)||rec.feedback.every(Boolean))continue;
    const feedback=codeFeedback(p.record.guess,rec.guess);
    rec.feedback=feedback;rec.colors=feedback.map(state=>decColors[state]);
    rec.visuals=feedback.map((state,i)=>nativeFeedbackVisual(rec.visuals?.[i],{state,color:decColors[state]}));
    rec.pending=false;rec.inferred=true;
   }
   recomputeChestCodes();
  }
  updateChest();deleteChestHistory(currentChestLocation);
 }
 function chestColorChanged(c,old){
  return !!c?.state&&(!old?.state||old.state!==c.state||old.color!==c.color||(!old.semantic&&c.semantic)||JSON.stringify(old.styles||{})!==JSON.stringify(c.styles||{}));
 }
 function resolvePartialChest(p,snap){
  // With a consumed, matching submission, one or two reliably changed
  // colours may suffice. Ignore stale unchanged paint; require two stable
  // reads and only deduce missing colours if every surviving code agrees.
  const fresh=snap.colors.map((c,i)=>chestColorChanged(c,p.before?.colors?.[i])?c:null);
  if(!fresh.some(Boolean)){p.partialKey='';return false;}
  const key=fresh.map(c=>c?.state||'?').join('/');
  if(p.partialKey!==key){p.partialKey=key;if(typeof scheduleChestScan==='function')scheduleChestScan();return false;}
  const candidates=chestCodes.filter(code=>codeFeedback(code,p.record.guess).every((state,i)=>!fresh[i]||fresh[i].state===state));
  if(!candidates.length)return false;
  const expected=codeFeedback(candidates[0],p.record.guess);
  if(!candidates.every(code=>codeFeedback(code,p.record.guess).every((state,i)=>state===expected[i])))return false;
  p.record.inferred=true;
  commitChestResult(p,expected.map((state,i)=>fresh[i]||{state,color:decColors[state]}),snap.visuals);
  return true;
 }
 function syncNativeChest(node){
  const p=nativePending;if(!p)return;
  const now=performance.now(),snap=chestSnapshot(node);
  if(snap){
   if(snap.disabled)p.sawDisabled=true;
   const consumed=snap.count!==null&&p.before?.count!=null&&snap.count<p.before.count;
   const settled=consumed||(p.sawDisabled&&!snap.disabled);
   if(!validChestCode(p.record.guess)&&validChestCode(snap.digits)&&settled&&snap.colors.every(c=>c.state)){
    p.record.guess=[...snap.digits];p.record.visuals=snap.visuals;updateChest();
   }
   const same=validChestCode(p.record.guess)&&snap.digits.every((d,i)=>d===p.record.guess[i]);
   const complete=snap.colors.every(c=>c.state);
   if(same&&settled&&!p.resultObserved&&p.visibleFeedback&&(!complete||snap.colors.some(c=>!c.state))&&snap.colors.every((c,i)=>!c.state||c.state===p.visibleFeedback[i])){
    // Only explicit per-digit result colours returned by the player's own
    // completed Unlock action, after Torn displays that consumed attempt.
    commitChestResult(p,p.visibleFeedback.map(state=>({state,color:decColors[state]})),snap.visuals);return;
   }
   if(same&&complete){
    const known=guessHistory.some(r=>r!==p.record&&r.guess.every((d,i)=>d===p.record.guess[i])&&r.feedback.every((f,i)=>f&&f===snap.colors[i]?.state));
    const changed=snap.colors.map((c,i)=>chestColorChanged(c,p.before?.colors?.[i]));
    const fresh=changed.some(Boolean),allFresh=changed.every(Boolean);
    const explicit=snap.colors.every(c=>c.semantic);
    // A complete new result can share colours with the prior attempt.
    // Require a native consumption/disabled cycle plus observed feedback,
    // never treat the counter decrement alone as a result.
    const cycleFinished=p.sawDisabled&&!snap.disabled;
    const eligible=settled&&(fresh||known||p.sawClear||cycleFinished&&explicit);
    if(!p.resultObserved&&eligible){
     // Mixed changed/unchanged colours may briefly be an animation frame.
     // Capture the exact final visual after one stable subsequent frame;
     // wholly new feedback and known repeats can be committed immediately.
     if(allFresh||known||explicit||p.candidateKey===snap.key){
      const consistent=chestCodes.some(code=>codeFeedback(code,p.record.guess).every((state,i)=>state===snap.colors[i].state));
      if(consistent){p.record.inferred=false;commitChestResult(p,snap.colors,snap.visuals);p.lastVisualKey=snap.key;return;}
      if(resolvePartialChest(p,snap))return;
     }
     p.candidateKey=snap.key;
     if(typeof scheduleChestScan==='function')scheduleChestScan();
    }else if(p.resultObserved&&p.lastVisualKey!==snap.key&&snap.colors.every((c,i)=>c.state===p.record.feedback[i])){
     p.lastVisualKey=snap.key;p.record.inferred=false;commitChestResult(p,snap.colors,snap.visuals);
    }
   }else{
    if(same&&!complete){p.sawClear=true;if(settled&&!p.resultObserved&&resolvePartialChest(p,snap))return;}else p.partialKey='';
    p.candidateKey='';
    if(!same&&p.resultObserved){nativePending=null;return;}
   }
  }
  // Do not demand manual entry or abandon a slow native animation.
  // Keep trying while this attempt is active, then retain an unconfirmed
  // history row if Torn never exposes readable feedback.
  if(!p.resultObserved&&snap&&typeof runtime!=='undefined'){runtime.chestClue=snap.digits.join('')+' · '+snap.colors.map(c=>c.state||'?').join('/')+' · '+snap.colors.map(c=>c.artworkKeys?.length||0).join('/')+' rendered art layers · '+snap.visuals.map(v=>String(v.className||'').slice(0,80)).join(' / ');}
  if(p.record.pending&&now-p.time>12000){
   p.record.pending=false;setChestNote('Native result not readable yet. Waiting for Torn feedback; no colours have been guessed.');updateChest();if(snap?.count===4-guessHistory.length)saveChestHistory(currentChestLocation);
  }
 }
 function updateAutoChest(){
  if(!visualPageActive())return;
  const current=findVisibleComboChest();
  if(current){beginChest(current);if(nativePending&&/successfully opened the chest/i.test(current.innerText||''))markChestUnlocked(nativePending);else syncNativeChest(current);return;}
  if(!autoChestSeen){showInlineChest(false);return;}
  if(!chestMissingAt)chestMissingAt=performance.now();
  if(nativePending&&/you successfully opened the chest/i.test(gameRoot()?.innerText||''))markChestUnlocked(nativePending);
  if(performance.now()-chestMissingAt>(nativePending?.record.pending?1800:700)){leaveChest();}
 }
 document.addEventListener('input',scheduleChestScan,true);
 document.addEventListener('change',scheduleChestScan,true);
 document.addEventListener('keyup',e=>{if(autoChestNode||e.target?.closest?.(NATIVE_DIGIT_SELECTOR))scheduleChestScan();},true);
 // Process native mutation batches immediately. No fixed result delay or polling
 // is needed for ordinary React updates; the timer is only a recovery fallback.
 let chestScanPending=false;
 function scheduleChestScan(){if(!active()||chestScanPending)return;chestScanPending=true;
  const run=()=>{chestScanPending=false;if(active())safeTask('Chest',updateAutoChest);};
  if(autoChestSeen||nativePending){if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(run);else setTimeout(run,16);}
  else defer(()=>{chestScanPending=false;idleVisual('Chest',updateAutoChest);});
 }
 let chestObsRoot=null,chestObserver=null;
 function watchChestRoot(){const root=document.body;if(root===chestObsRoot)return;
  if(chestObserver)chestObserver.disconnect();chestObserver=null;chestObsRoot=root;
  if(root){chestObserver=new MutationObserver(changes=>{
   if(!active())return;
   if(runtime.ready&&lastGameSignature==='hang'&&hangmanFeedbackChanged(changes))scheduleMiniGameRefresh();
   const relevant=changes.some(m=>{
    const el=m.target.nodeType===1?m.target:m.target.parentElement;
    if(!el||el.closest('#'+ID+'-hints-panel,#'+ID+'-panel,#'+ID+'-compass,#world,.items-layer,.ct-item,.ct-user'))return false;
    return !!(autoChestNode?.contains(el)||el.closest(NATIVE_DIGIT_SELECTOR)||el.closest('#christmastownroot')||el.closest('[role="dialog"],[aria-modal="true"],[class*="chest" i]')||[...(m.addedNodes||[])].some(n=>n.nodeType===1&&!n.closest?.('#'+ID+'-hints-panel,#'+ID+'-panel')&&(n.matches?.(NATIVE_DIGIT_SELECTOR)||n.querySelector?.(NATIVE_DIGIT_SELECTOR))));
   });
   if(relevant){
    scheduleChestScan();
    // Chest observer already filters native non-map mutations; reuse it rather
    // than attach a second broad observer to the moving map.
    if(runtime.ready&&(lastGameSignature||changes.some(m=>{
     const e=m.target.nodeType===1?m.target:m.target.parentElement;
     return !!(e?.closest?.('.status-title,[class*="statusTitle" i],'+miniWrapperSelector)||[...(m.addedNodes||[])].some(n=>n.nodeType===1&&(n.matches?.(miniWrapperSelector)||n.querySelector?.(miniWrapperSelector))));
    })))scheduleMiniGameRefresh();
   }
  });chestObserver.observe(root,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','style','aria-hidden','open','disabled','aria-disabled','aria-valuenow','aria-selected','aria-label','value','data-selected','data-state','data-feedback','data-result','src','srcset']});}
 }
 setInterval(()=>safeTask('Chest observer',()=>{watchChestRoot();if(visualPageActive())scheduleChestScan();}),500);
 safeTask('Chest observer',watchChestRoot);scheduleChestScan();
 document.addEventListener('transitionend',e=>{if((autoChestNode?.contains(e.target)||e.target.closest?.(NATIVE_DIGIT_SELECTOR))&&!e.target.closest('#'+ID+'-hints-panel,#'+ID+'-panel'))scheduleChestScan();},true);
 window.addEventListener('scroll',scheduleChestScan,{passive:true,capture:true});
 window.addEventListener('resize',scheduleChestScan,{passive:true});

 const mapShortcut=panel.querySelector('#'+ID+'-map-shortcut');
 function updateMapButton(){mapShortcut.setAttribute('aria-pressed',String(!!townPrefs.wideMap));mapShortcut.textContent=townPrefs.wideMap?'🏞️ Normal Map':'🏞️ Bigger Map';}
 mapShortcut.addEventListener('click',()=>{townPrefs.wideMap=!townPrefs.wideMap;saveTools();updateTownAppearance(true);for(const el of town.querySelectorAll('[data-pref="wideMap"]'))el.checked=townPrefs.wideMap;updateMapButton();});
 updateMapButton();
 safeTask('Chest renderer',resetChest);
 window.addEventListener('pagehide',e=>{if(!e.persisted){chestInline.hidden=true;liveHints.hidden=true;helperSlot.hidden=true;}});
 runtime.phase='minigame hints';
 const winterWords=`holly and ivy|elf|eve|fir|ham|icy|ivy|joy|pie|toy|gift|gold|list|love|nice|sled|star|wish|wrap|xmas|yule|angel|bells|cider|elves|goose|holly|merry|myrrh|party|skate|visit|candle|cookie|eggnog|family|frosty|icicle|joyful|manger|season|spirit|tinsel|turkey|unwrap|wonder|winter|wreath|charity|chimney|festive|holiday|krampus|mittens|naughty|package|pageant|rejoice|rudolph|scrooge|snowman|sweater|tidings|firewood|reindeer|shopping|snowball|stocking|toboggan|trimming|vacation|workshop|yuletide|chestnuts|christmas|fruitcake|greetings|mince pie|mistletoe|ornaments|snowflake|tradition|candy cane|decoration|ice skates|jack frost|north pole|nutcracker|saint nick|yule log|card|jolly|hope|scarf|candy|sleigh|parade|snowy|blizzard|noel|partridge|give|carols|tree|fireplace|socks|lights|kings|goodwill|bonus|coal|snow|happy|presents|pinecone`.split('|');
 const sortedLetters=v=>v.replace(/[^a-z]/gi,'').toLowerCase().split('').sort().join('');
 const matchResults={word:{words:[],message:'Type the letters from Word Fixer.'},hang:{words:[],message:'Enter a pattern with underscores for unknown letters.'},typo:{words:[],message:'Waiting for visible Typocalypse words.'}};
 function renderMatchCards(out,result,kind){
  const signature=JSON.stringify([kind,result]);
  if(out.dataset.matchSignature===signature)return;
  out.dataset.matchSignature=signature;
  let markup='<div class="ct-match-caption">'+esc(result.message)+'</div>'+ (result.words.length?'<div class="ct-match-grid">'+result.words.map(w=>kind==='typo'?'<button type="button" class="ct-match-card ct-typo-card" data-typo-word="'+esc(w)+'">'+esc(w)+'</button>':'<div class="ct-match-card">'+esc(w)+'</div>').join('')+'</div>':'');
  if(kind==='hang'&&result.letters?.length)markup+='<div class="ct-hang-letters-title">Suggested letters</div><div class="ct-hang-letter-grid">'+result.letters.map(({letter,chance})=>'<div class="ct-match-card ct-hang-letter-card">'+esc(letter.toUpperCase())+'<span class="ct-hang-letter-chance">'+esc(String(chance))+'%</span></div>').join('')+'</div>';
  out.innerHTML=markup;
 }
 function updateMatchResult(type,words,message,letters=[]){
  matchResults[type]={words:[...new Set(words)],message};
  if(type==='hang')matchResults[type].letters=letters;
  renderMatchCards(town.querySelector('#'+ID+'-'+({word:'word-answer',hang:'hang-answer',typo:'typo'}[type])),matchResults[type],type);
 }
 function updateWordHint(){
  if(!townPrefs.wordHints){updateMatchResult('word',[],'Word hints are disabled.');return;}
  const raw=town.querySelector('#'+ID+'-jumble').value.trim();if(!raw){updateMatchResult('word',[],'Type the letters from Word Fixer.');return;}
  // Additional Word Fixer answers reported in Torn's community word list.
  const sig=sortedLetters(raw),words=[...new Set([...winterWords,'jesus','creche','eulogy','wassail','nativity','wise men','sugarplum'].filter(w=>sortedLetters(w)===sig))];
  updateMatchResult('word',words,words.length?words.length+' possible answer'+(words.length===1?'':'s'):'Unknown word');
 }
 // Hangman vocabulary additions from the supplied MIT-licensed helper 3.1.9.
 const hangmanWords=[...winterWords,...["jesus", "creche", "nativity", "wise men", "wassail", "sugarplum"]];
 // Probability means the fraction of still-possible words containing the
 // letter at least once, not the fraction of individual character slots.
 function suggestHangmanLetters(words,input,wrong){
  const candidates=[...new Set(words.map(w=>w.toLowerCase()))];
  if(!candidates.length)return [];
  const guessed=new Set((input+wrong).toLowerCase().match(/[a-z]/g)||[]);
  const counts=new Map();
  for(const word of candidates)for(const letter of new Set(word.match(/[a-z]/g)||[])){
   if(!guessed.has(letter))counts.set(letter,(counts.get(letter)||0)+1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5).map(([letter,count])=>({letter,chance:Math.round(count/candidates.length*10000)/100}));
 }
 function updateHangHint(){
  if(!townPrefs.hangmanHints){updateMatchResult('hang',[],'Hangman hints are disabled.');return;}
  const input=town.querySelector('#'+ID+'-hang-pattern').value.toLowerCase().replace(/[^a-z_? ]/g,'').trim();if(!input){updateMatchResult('hang',[],'Enter a pattern with underscores for unknown letters.');return;}
  const rx=new RegExp('^'+input.replace(/[?_]/g,'[a-z]').replace(/ +/g,'\\s+')+'$','i');const wrong=town.querySelector('#'+ID+'-hang-wrong').value.toLowerCase().replace(/[^a-z]/g,'');
  // Hangman reveals every occurrence of a correctly guessed letter.
  // The positional regex alone still permits extra copies in blank slots.
  const revealedCounts=new Map();
  for(const letter of input)if(/[a-z]/.test(letter))revealedCounts.set(letter,(revealedCounts.get(letter)||0)+1);
  const words=[...new Set(hangmanWords.filter(w=>rx.test(w)&&![...wrong].some(c=>w.includes(c))&&[...revealedCounts].every(([letter,count])=>w.toLowerCase().split(letter).length-1===count)))];
  updateMatchResult('hang',words,words.length?words.length+' matching word'+(words.length===1?' or phrase':'s or phrases'):'No matches in the built-in word list.',suggestHangmanLetters(words,input,wrong));
 }
 // Read-only mini-game intelligence. Scope all probes to the visible active CT root.
 let lastGameSignature='',responseGameType='',responseGameFinished=false,hangResponsePattern=null,responseGameAt=0;
 const miniWrapperSelector='[class*="ctMiniGameWrapper" i],[class*="miniGameWrapper" i],[class*="miniGame" i],[class*="gameWrapper" i],[class^="game"] [class^="board"],[class*="fixedSizeBoard" i]';
 const miniNativeExclude='#'+ID+'-panel,#'+ID+'-hints-panel,#'+ID+'-compass,#world,.items-layer,.ct-user,[hidden],[aria-hidden="true"],[inert]';
 function visibleMiniNode(node){
  if(!node||node.closest?.(miniNativeExclude)||!isDrawn(node))return false;
  const r=node.getBoundingClientRect();
  return r.bottom>0&&r.right>0&&r.top<window.innerHeight&&r.left<window.innerWidth;
 }
 function miniTitleType(value){
  const t=String(value||'').toLowerCase();
  if(/word[ _-]*fixer/.test(t))return 'word';
  if(/hangman/.test(t))return 'hang';
  if(/typocalypse/.test(t))return 'typo';
  if(/garland/.test(t))return 'garland';
  if(/santa(?:['\u2019]s)?[ _-]*claw/.test(t))return 'claw';
  return '';
 }
 function visibleGameText(node){return String(node?.innerText||'').replace(/\s+/g,' ').trim().slice(0,350);}
 function nativeMiniTitle(root=gameRoot()){
  if(!root)return '';
  for(const status of root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i]')){
   if(visibleMiniNode(status)){const type=miniTitleType(visibleGameText(status));if(type)return type;}
  }
  return '';
 }
 // PDA scrolling can move the native heading above the viewport while its
 // answer row or keyboard is still visible. Recognise the mounted Hangman
 // title only for session identity; clue and guess reads use native rendered controls.
 function mountedHangmanTitle(){
  const root=gameRoot();if(!root)return false;
  return [...root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i]')].some(status=>!status.closest?.(miniNativeExclude)&&isDrawn(status)&&miniTitleType(visibleGameText(status))==='hang');
 }
 function mountedWordFixerTitle(){
  const root=gameRoot();if(!root)return false;
  return [...root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i]')].some(status=>!status.closest?.(miniNativeExclude)&&isDrawn(status)&&miniTitleType(visibleGameText(status))==='word');
 }
 function gameWidget(){
  const root=gameRoot();if(!root||!visualPageActive())return null;
  const title=nativeMiniTitle(root);
  const nodes=[...root.querySelectorAll(miniWrapperSelector)].filter(n=>{const r=n.getBoundingClientRect();return r.width>80&&r.height>45&&visibleMiniNode(n);});
  const specific=nodes.find(n=>miniTitleType(String(n.className||'')+' '+visibleGameText(n.querySelector('[class*="title" i],h1,h2,h3,h4')))===title&&title);
  // The native header can identify a game even when Torn uses a different wrapper.
  if(title){const left=gameLeftPanel();if(left&&left!==root&&visibleMiniNode(left))return specific||nodes.find(n=>left.contains(n))||left;return specific||nodes[0]||root;}
  return nodes.find(n=>miniTitleType(String(n.className||'')+' '+visibleGameText(n.querySelector('[class*="title" i],h1,h2,h3,h4'))))||nodes[0]||null;
 }
 function getActiveTitle(node){
  const native=nativeMiniTitle();if(native)return native;
  if(mountedTypocalypseTitle())return 'typo';
  const t=[visibleGameText(node?.querySelector('[class*="title" i],h1,h2,h3,h4')),String(node?.className||'')].join(' ');
  return miniTitleType(t)||(node&&!responseGameFinished?responseGameType:'');
 }
 // The player-visible native controls observed in Torn:
 // Word Fixer: li[aria-roledescription="sortable"]; Hangman: li.cell___...
 function puzzleScopes(node){
  return [...new Set([node,gameLeftPanel(),gameRoot()].filter(n=>n&&visibleMiniNode(n)))];
 }
 function visiblePuzzleCell(el){
  if(!visibleMiniNode(el))return false;
  const r=el.getBoundingClientRect(),v=window.visualViewport;
  const left=v?.offsetLeft||0,top=v?.offsetTop||0,right=left+(v?.width||window.innerWidth),bottom=top+(v?.height||window.innerHeight);
  if(r.left<left-1||r.right>right+1||r.top<top-1||r.bottom>bottom+1)return false;
  for(let p=el.parentElement;p;p=p.parentElement){
   const st=getComputedStyle(p);if(st.display==='none'||st.visibility==='hidden'||Number(st.opacity)===0)return false;
   const clip=p.getBoundingClientRect();
   if(/hidden|clip|scroll|auto/.test(st.overflowX||st.overflow||'')&&(r.left<clip.left-1||r.right>clip.right+1))return false;
   if(/hidden|clip|scroll|auto/.test(st.overflowY||st.overflow||'')&&(r.top<clip.top-1||r.bottom>clip.bottom+1))return false;
  }
  return true;
 }
 // PDA lays out the same native Hangman board and keyboard in a scrollable
 // document. Their already rendered feedback is player-accessible by scrolling,
 // even when the helper or native footer moves it outside the viewport.
 // Do not use this exception for hidden elements or PC. Word Fixer also
 // uses the same rendered-cell safety checks for its own native board.
 function pdaHangmanClues(){return isPDA;}
 function renderedHangmanCell(el){
  if(!el||el.closest?.(miniNativeExclude)||!isDrawn(el))return false;
  const root=gameRoot();if(!root?.contains(el))return false;
  const r=el.getBoundingClientRect();
  for(let p=el.parentElement;p;p=p.parentElement){
   const st=getComputedStyle(p);
   if(st.display==='none'||st.visibility==='hidden'||st.visibility==='collapse'||Number(st.opacity)===0||st.contentVisibility==='hidden')return false;
   // The document viewport is scrollable. Reject content concealed by native
   // non-scrollable clipping containers; ordinary scrolling is not concealment.
   if(p===document.body||p===document.documentElement)continue;
   const clip=p.getBoundingClientRect();
   if(/^(hidden|clip)$/.test(st.overflowX||st.overflow||'')&&(r.left<clip.left-1||r.right>clip.right+1))return false;
   if(/^(hidden|clip)$/.test(st.overflowY||st.overflow||'')&&(r.top<clip.top-1||r.bottom>clip.bottom+1))return false;
  }
  return true;
 }
 function hangmanPuzzleScopes(node){
  if(!pdaHangmanClues())return puzzleScopes(node);
  return [...new Set([node,gameLeftPanel(),gameRoot()].filter(n=>n&&!n.closest?.(miniNativeExclude)&&isDrawn(n)))];
 }
 function nativePuzzleLists(node,selector,hangman=false){
  const pda=hangman&&pdaHangmanClues(),cellVisible=pda?renderedHangmanCell:visiblePuzzleCell;
  const groups=new Map();
  for(const scope of (pda?hangmanPuzzleScopes(node):puzzleScopes(node)))for(const cell of scope.querySelectorAll(selector)){
   if(!cellVisible(cell)||!cell.parentElement||cell.closest?.('[class*="keyboard" i],[class*="alphabet" i],.map-overview,#world,.items-layer'))continue;
   const parent=cell.parentElement; if(groups.has(parent))continue;
   // Count only complete rendered sibling lists; desktop remains viewport-gated.
   const siblings=[...parent.children].filter(n=>n.matches?.(selector));
   if(siblings.length<1||siblings.length>35||siblings.some(n=>!cellVisible(n)))continue;
   const ordered=siblings.map(n=>({n,r:n.getBoundingClientRect()})).sort((a,b)=>a.r.left-b.r.left);
   const r=ordered[0].r;
   if(ordered.some((x,i)=>Math.abs(x.r.top-r.top)>Math.max(4,r.height*.30)||i&&x.r.left<ordered[i-1].r.right-3))continue;
   groups.set(parent,{parent,cells:ordered.map(x=>x.n),left:r.left,top:r.top,height:r.height,width:r.width,right:ordered[ordered.length-1].r.right});
  }
  return [...groups.values()];
 }
 function wordFixerScopes(node){
  // Prefer the complete left-side game region so a phrase in separate
  // sortable lists (or wrapped rows) is not mistaken for a single word.
  return [...new Set([gameLeftPanel(),node,gameRoot()].filter(n=>n&&(isPDA?renderedHangmanCell(n):visibleMiniNode(n))))];
 }
 function wordFixerCellVisible(el){return isPDA?renderedHangmanCell(el):visiblePuzzleCell(el);}
 function nativeWordFixerClue(node){
  wordReadNodes=[];
  const selector='li[aria-roledescription="sortable"],[role="button"][aria-roledescription="sortable"]';
  for(const scope of wordFixerScopes(node)){
   const cells=[...new Set(scope.querySelectorAll(selector))].filter(n=>!n.closest?.(miniNativeExclude+', [class*="keyboard" i],[class*="alphabet" i],.map-overview'));
   if(!cells.length)continue;
   // Ignore invisible duplicates, but never solve a clipped/incomplete list.
   const drawn=cells.filter(n=>isDrawn(n));
   if(!drawn.length||drawn.length>35||drawn.some(n=>!wordFixerCellVisible(n)))return '';
   const glyphs=drawn.map(n=>{
    const t=visibleGameText(n);
    if(/^[a-z]$/i.test(t))return t;
    if(/^[ _-]$/.test(t)||/^\s*$/.test(n.textContent||''))return '_';
    return null;
   });
   if(glyphs.some(g=>g===null)||glyphs.filter(g=>/^[a-z]$/i.test(g)).length<3)return '';
   // The solver compares exact letter multiplicities, so DOM order does not
   // matter; include every rendered letter across all rows and sibling lists.
   wordReadNodes=drawn;return glyphs.join('');
  }
  return null; // no sortable board; allow the legacy visible text fallback
 }
 function nativeHangmanPattern(node){
  const selector='li[class^="cell"],li[class*=" cell"]';
  const groups=nativePuzzleLists(node,selector,true).map(row=>{
   const glyphs=row.cells.map(n=>{const t=visibleGameText(n);return /^[a-z]$/i.test(t)?t:/^[_? -]*$/.test(t)?'_':null;});
   return {...row,glyphs,pattern:glyphs.join(''),blanks:glyphs.filter(g=>g==='_').length};
  }).filter(r=>r.glyphs.every(Boolean));
  // Alphabet controls are normally buttons; additionally reject ordered
  // alphabet rows and prefer a row containing unrevealed answer slots.
  const valid=groups.filter(r=>r.glyphs.length>=1&&(!/^[a-z]+$/i.test(r.pattern)||!('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.includes(r.pattern.toUpperCase())&&r.pattern.length>=3)));
  const prior=town.querySelector('#'+ID+'-hang-pattern').value;
  const ranked=valid.filter(r=>r.blanks>0||r.glyphs.length>=3&&(/word|answer|pattern/i.test(String(r.parent.className||''))||prior&&extendsHangmanPattern(prior,r.pattern))).sort((a,b)=>b.blanks-a.blanks||b.glyphs.length-a.glyphs.length||a.top-b.top);
  const best=ranked[0];if(!best)return '';
  const aligned=valid.filter(r=>Math.abs(r.top-best.top)<Math.max(4,best.height*.3)&&Math.abs(r.width-best.width)<Math.max(5,best.width*.35)&&Math.abs(r.height-best.height)<Math.max(5,best.height*.35)).sort((a,b)=>a.left-b.left);
  const nonoverlap=[];for(const r of aligned)if(!nonoverlap.some(p=>r.left<p.right-2&&r.right>p.left+2))nonoverlap.push(r);
  return nonoverlap.map(r=>r.pattern).join(' ');
 }
 let wordDragActive=false,wordDragUntil=0,wordDragAwaitBoard=false,wordDragRound='',wordDragKind='',wordNativeDragging=false;
 let wordRoundLoading=false,wordLastLevel='',wordLevelLocked=false,wordTitleSeenAt=0,wordReadNodes=[],wordLockedNodes=[],wordPendingOldBoard=false;
 function wordRoundTransitionVisible(node){
  // Torn removes the puzzle during the visible inter-level countdown.
  // Do not interpret its absence (or the countdown text) as an unknown word.
  return wordFixerScopes(node).some(scope=>/\b(?:ready for the next level|next level starts in)\b/i.test(visibleGameText(scope)));
 }
 function showWordRoundLoading(field){
  wordRoundLoading=true;wordLevelLocked=false;wordPendingOldBoard=false;wordLockedNodes=[];field.value='';
  updateMatchResult('word',[],'Loading next word…');
  runtime.minigameClue='Waiting for the next visible Word Fixer puzzle';
 }
 function visibleWordLevel(){
  const root=gameRoot();if(!root)return '';
  // Read the native level counter independently of the letter tiles. The
  // counter may be beside the title, not inside the puzzle's DOM subtree.
  const labels=[...root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i],[class*="level" i]')].filter(el=>!el.closest?.(miniNativeExclude)&&isDrawn(el));
  for(const node of [...labels,...labels.map(el=>el.parentElement).filter(Boolean),root]){
   const m=visibleGameText(node).match(/\blevel\s*:?\s*(\d{1,2})\s*\/\s*(\d{1,2})\b/i);
   if(m&&Number(m[1])>0&&Number(m[1])<=Number(m[2]))return m[1]+'/'+m[2];
  }
  return '';
 }
 function wordLevelAdvanced(){
  const level=visibleWordLevel();return !!(wordLastLevel&&level&&level!==wordLastLevel);
 }
 function wordStatusStillMounted(){
  if(mountedWordFixerTitle()){wordTitleSeenAt=Date.now();return true;}
  const root=gameRoot();if(!root)return false;
  const labels=[...root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i]')].filter(el=>!el.closest?.(miniNativeExclude)&&isDrawn(el));
  // An explicit replacement header means the player has left Word Fixer.
  // A briefly absent header, however, is just another React remount.
  if(labels.some(el=>visibleGameText(el)&&miniTitleType(visibleGameText(el))!=='word'))return false;
  return wordLevelLocked&&Date.now()-wordTitleSeenAt<1500;
 }
 function wordDragRoundAdvanced(){
  const level=visibleWordLevel();return !!(wordDragRound&&level&&level!==wordDragRound);
 }
 function beginWordDrag(e){
  if(lastGameSignature!=='word'||!townPrefs.wordHints||!e.isTrusted)return;
  const tile=e.target?.closest?.('li[aria-roledescription="sortable"],[role="button"][aria-roledescription="sortable"]');
  if(!wordDragActive&&!(tile&&gameRoot()?.contains(tile)))return;
  if(!wordDragActive){wordDragRound=visibleWordLevel();wordDragKind=e.pointerType||'';}
  if(wordPendingOldBoard&&matchResults.word.words.length){wordPendingOldBoard=false;wordLevelLocked=true;}
  if(e.type==='touchstart')wordDragKind='touch';
  if(e.type==='dragstart')wordNativeDragging=true;
  wordDragActive=true;wordDragAwaitBoard=true;wordDragUntil=0;
 }
 function endWordDrag(e){
  if(!wordDragActive)return;
  // Native HTML drag starts with pointercancel; compatibility mouse events
  // can also arrive during a touch drag. Neither is a physical release.
  if(e&&(e.type==='pointercancel'||e.type==='blur'||wordNativeDragging&&e.type!=='dragend'||wordDragKind==='touch'&&e.type==='mouseup'))return;
  wordDragActive=false;wordNativeDragging=false;wordDragKind='';wordDragUntil=Date.now()+120;scheduleMiniGameRefresh();
 }
 function resetWordDrag(){
  wordDragActive=false;wordDragUntil=0;wordDragAwaitBoard=false;wordDragRound='';wordDragKind='';wordNativeDragging=false;
 }
 function holdWordCards(){
  if(lastGameSignature!=='word'||!townPrefs.wordHints||!townPrefs.autoGameHints||responseGameFinished||wordLevelAdvanced()||wordDragRoundAdvanced())return false;
  if(!wordLevelLocked&&!wordDragActive&&!wordDragAwaitBoard)return false;
  if(/\b(?:you (?:successfully completed|have completed|won|lost)|congratulations[! ]|game over|you ran out of time)\b/i.test(visibleGameText(gameLeftPanel())))return false;
  const title=nativeMiniTitle();if(title&&title!=='word')return false;
  return wordStatusStillMounted()||!wordLevelLocked&&(wordDragActive||Date.now()<wordDragUntil);
 }
 function observeWordGame(node){
  const field=town.querySelector('#'+ID+'-jumble');
  const level=visibleWordLevel(),levelAdvanced=!!(wordLastLevel&&level&&level!==wordLastLevel);
  if(level)wordLastLevel=level;
  if(mountedWordFixerTitle())wordTitleSeenAt=Date.now();
  if(wordRoundTransitionVisible(node)){resetWordDrag();showWordRoundLoading(field);return;}
  if(levelAdvanced){wordPendingOldBoard=wordLevelLocked;wordLevelLocked=false;resetWordDrag();}
  // Once a known answer is rendered, the entire level owns it, regardless
  // of pointer events, React tile removal, reorder, clone or delayed release.
  if(wordLevelLocked&&!responseGameFinished){runtime.minigameClue=field.value;return;}
  if(responseGameFinished){wordLevelLocked=false;wordPendingOldBoard=false;}
  if(wordDragActive&&!wordDragRoundAdvanced()&&!wordRoundLoading)return;
  if(wordDragRoundAdvanced()){wordDragActive=false;wordNativeDragging=false;wordDragKind='';wordDragUntil=0;wordDragRound='';}
  let candidate=nativeWordFixerClue(node);
  if(candidate===null)for(const scope of wordFixerScopes(node)){
   const values=[...scope.querySelectorAll('[class*="scrambl" i],[class*="jumbl" i],[class*="word" i]')].filter(n=>wordFixerCellVisible(n)&&!n.querySelector('input,button')&&!n.children.length).map(n=>({node:n,text:visibleGameText(n)})).filter(v=>/^[a-z_ -]{3,35}$/i.test(v.text)&&!/^(?:word fixer|scrambled word|enter word|you |drag |level |time )/i.test(v.text));
   if(values.length){const best=values.sort((a,b)=>b.text.length-a.text.length)[0];candidate=best.text;wordReadNodes=[best.node];break;}
  }
  // During drag settlement, ignore transiently missing or partial rows.
  // Outside that short grace window, an unreadable/new unknown puzzle must
  // replace the previous answer rather than indefinitely retaining its cards.
  if(wordPendingOldBoard&&candidate&&sortedLetters(candidate)===sortedLetters(field.value)&&wordReadNodes.length===wordLockedNodes.length&&wordReadNodes.every(n=>wordLockedNodes.includes(n))){
   runtime.minigameClue=field.value;return;
  }
  if(!candidate&&(wordRoundLoading||wordPendingOldBoard||levelAdvanced&&!wordDragAwaitBoard)){
   showWordRoundLoading(field);return;
  }
  if(candidate&&wordRoundLoading){
   // A complete freshly rendered clue immediately replaces loading, even
   // if its text is identical to the previous level's puzzle.
   wordRoundLoading=false;wordPendingOldBoard=false;resetWordDrag();field.value=candidate;updateWordHint();wordLevelLocked=matchResults.word.words.length>0;wordLockedNodes=wordLevelLocked?wordReadNodes.slice():[];runtime.minigameClue=candidate;return;
  }
  if(Date.now()<wordDragUntil&&(!candidate||sortedLetters(candidate)!==sortedLetters(field.value))){runtime.minigameClue=field.value||'No visible sortable letter cards';return;}
  if(!candidate&&wordDragAwaitBoard){runtime.minigameClue=field.value||'No visible sortable letter cards';return;}
  if(!candidate){field.value='';updateMatchResult('word',[],'Unknown word');runtime.minigameClue='No visible sortable letter cards';return;}
  // Reordering the same letters is not a new round. Keep the latch until
  // the next distinct complete board or visible level change.
  if(wordDragAwaitBoard&&sortedLetters(candidate)===sortedLetters(field.value)){runtime.minigameClue=candidate;return;}
  if(wordDragAwaitBoard&&wordDragRound&&visibleWordLevel()===wordDragRound){runtime.minigameClue=field.value;return;}
  wordDragAwaitBoard=false;
  if(field.value!==candidate){field.value=candidate;updateWordHint();}
  wordLevelLocked=matchResults.word.words.length>0;wordPendingOldBoard=false;wordLockedNodes=wordLevelLocked?wordReadNodes.slice():[];
  runtime.minigameClue=candidate;
 }
 // Torn marks a failed guess on its visible keyboard using
 // li.wrong-letter___... (with an optional decorative cross-letter child).
 // Do not infer failure from a disabled or clicked key: only the native
 // wrong-letter marker is positive evidence.
 function nativeHangmanWrongLetters(node){
  const selector='li[class^="wrong-letter"],li[class*=" wrong-letter"]';
  const letters=new Set();
  const pda=pdaHangmanClues();
  for(const scope of hangmanPuzzleScopes(node))for(const key of scope.querySelectorAll(selector)){
   if(!(pda?renderedHangmanCell(key):visibleMiniNode(key))||key.closest?.('.map-overview,#world,.items-layer'))continue;
   // On a narrow PDA viewport a key can be partly clipped although its
   // letter is completely visible. Reuse the rendered-glyph check in that
   // case on desktop; PDA accepts rendered scroll-accessible letters.
   const letter=(pda||visiblePuzzleCell(key)?visibleGameText(key):typoWordText(key)).toLowerCase();
   if(/^[a-z]$/.test(letter))letters.add(letter);
  }
  return letters;
 }
 // Direct native feedback dispatch: only Hangman answer/keyboard mutations,
 // including React replacing a whole row, and never our own card updates.
 const hangFeedbackSelector='li[class^="cell"],li[class*=" cell"],li[class^="wrong-letter"],li[class*=" wrong-letter"],[class*="keyboard" i],[class*="alphabet" i],[class*="letterTile" i],[class*="position" i]';
 function hangmanFeedbackChanged(records){
  const root=gameRoot(),region=gameLeftPanel();
  if(!root)return false;
  return records.some(m=>{
   const el=m.target.nodeType===1?m.target:m.target.parentElement;
   if(!el||el.closest?.(miniNativeExclude)||!(region?.contains(el)||root.contains(el)))return false;
   if(el.closest?.(hangFeedbackSelector))return true;
   return [...(m.addedNodes||[]),...(m.removedNodes||[])].some(n=>n.nodeType===1&&(n.matches?.(hangFeedbackSelector)||n.querySelector?.(hangFeedbackSelector)));
  });
 }
 // A confirmed Hangman answer can only gain letters during the same round.
 // Reject a transient blank/shorter/replaced row rather than widening cards.
 function extendsHangmanPattern(previous,next){
  if(!previous)return !!next;
  const a=previous.toLowerCase(),b=next.toLowerCase();
  return a.length===b.length&&[...a].every((ch,i)=>ch==='_'||ch==='?'?/[a-z_?]/.test(b[i]):ch===b[i]);
 }
 // Apply only the same feedback the native Hangman board displays.
 // The existing passive response observer never makes a game request.
 function acceptHangmanFeedback(data,body){
  if(body.action==='start'){
   hangResponsePattern=null;
   if(body.gameType!=='gameHangman')return;
   const lengths=data.progress?.words;
   if(!Array.isArray(lengths)||!lengths.length||lengths.length>8||!lengths.every(n=>Number.isInteger(n)&&n>0&&n<=35)||lengths.reduce((a,b)=>a+b,0)>60)return;
   hangResponsePattern={pattern:lengths.map(n=>'_'.repeat(n)).join(' '),wrong:''};return;
  }
  if(responseGameType!=='hang'&&lastGameSignature!=='hang')return;
  if(!mountedHangmanTitle()&&lastGameSignature!=='hang')return;
  const letter=body.result?.character,positions=data.positions;
  if(typeof letter!=='string'||!(/^[a-z]$/i.test(letter))||!Array.isArray(positions))return;
  const ch=letter.toLowerCase(),field=town.querySelector('#'+ID+'-hang-pattern'),wrongField=town.querySelector('#'+ID+'-hang-wrong');
  const current=hangResponsePattern||{pattern:field.value.toLowerCase(),wrong:wrongField.value.toLowerCase()};
  if(!current.pattern||positions.some(i=>!Number.isInteger(i)||i<0||i>=current.pattern.length||current.pattern[i]===' ')||new Set(positions).size!==positions.length)return;
  const p=current.pattern.toLowerCase().split('');
  if(!positions.length){
   if(p.includes(ch))return;
   current.wrong=[...new Set(current.wrong+ch)].sort().join('');
  }else{
   const set=new Set(positions);
   if(p.some((v,i)=>v===ch&&!set.has(i))||positions.some(i=>p[i]!=='_'&&p[i]!=='?'&&p[i]!==ch))return;
   for(const i of positions)p[i]=ch;
   current.pattern=p.join('');current.wrong=current.wrong.replaceAll(ch,'');
  }
  hangResponsePattern=current;
 }
 function observeHangman(node){
  let pattern=nativeHangmanPattern(node);
  // Legacy named slots remain supported, but never count alphabet controls.
  if(!pattern)for(const scope of hangmanPuzzleScopes(node)){
   const slots=[...scope.querySelectorAll('[class*="letter" i],[class*="position" i]')].filter(n=>(pdaHangmanClues()?renderedHangmanCell(n):visiblePuzzleCell(n))&&!n.children.length&&!n.closest?.('button,[role="button"],[class*="keyboard" i],[class*="alphabet" i],li[class*="wrong-letter"], [class*="cross-letter"]'));
   const chars=slots.map(n=>{const t=visibleGameText(n);return /^[a-z]$/i.test(t)?t:/^[?_]*$/.test(t)?'_':null;});
   if(chars.length>=3&&chars.length<=35&&chars.every(Boolean)&&chars.includes('_')){pattern=chars.join('');break;}
  }
  const field=town.querySelector('#'+ID+'-hang-pattern'),wrongField=town.querySelector('#'+ID+'-hang-wrong');
  // DOM fallback may lag behind a response or be outside the desktop viewport.
  // Only merge a native pattern that extends the confirmed response pattern.
  if(hangResponsePattern){
   const confirmed=hangResponsePattern.pattern;
   if(!pattern||!extendsHangmanPattern(confirmed,pattern))pattern=confirmed;
   else hangResponsePattern.pattern=pattern.toLowerCase();
  }
  if(pattern&&!extendsHangmanPattern(field.value,pattern))pattern='';
  // Keep previously confirmed misses even when the keyboard scrolls away.
  // A visible revealed letter takes precedence over any inconsistent marker.
  const revealed=(pattern||field.value).toLowerCase();
  const wrong=[...new Set([...wrongField.value.toLowerCase().replace(/[^a-z]/g,''),...nativeHangmanWrongLetters(node),...(hangResponsePattern?.wrong||'')])].filter(letter=>!revealed.includes(letter)).sort().join('');
  let changed=false;
  if(wrongField.value!==wrong){wrongField.value=wrong;changed=true;}
  // Retain the last confirmed clue if the native board is temporarily absent.
  // PDA reads already rendered, scroll-accessible feedback even offscreen.
  if(pattern&&field.value!==pattern){field.value=pattern;changed=true;}
  if(changed)updateHangHint();
  runtime.minigameClue=pattern||(field.value?field.value+' (last visible; waiting for answer row)':'No visible Hangman answer cells');
 }
 // UI-only FIFO: keep the oldest still-visible word first. A clicked word
 // is suppressed while its native glyph remains visible, then can be offered
 // again if it genuinely leaves the screen and returns. Nothing auto-enters.
 let typoWordQueue=[],typoConsumed=new Map();
 function resetTypocalypseQueue(){typoWordQueue=[];typoConsumed.clear();}
 function reconcileTypocalypseQueue(words){
  const visible=new Set(words),now=Date.now();
  for(const [word,absentAt] of typoConsumed){
   if(visible.has(word))typoConsumed.set(word,null);
   else if(absentAt===null)typoConsumed.set(word,now);
   else if(now-absentAt>=250)typoConsumed.delete(word);
  }
  typoWordQueue=typoWordQueue.filter(w=>visible.has(w)&&!typoConsumed.has(w));
  for(const word of visible)if(!typoConsumed.has(word)&&!typoWordQueue.includes(word))typoWordQueue.push(word);
  return typoWordQueue[0]||'';
 }
 function renderSingleTypoCard(out,result){
  const word=result.words[0]||'',signature=JSON.stringify(['single-typo',word]);
  if(out.dataset.matchSignature===signature)return;
  out.dataset.matchSignature=signature;
  out.innerHTML=word?'<button type="button" class="ct-match-card ct-typo-card" data-typo-word="'+esc(word)+'">'+esc(word)+'</button>':'<span class="ct-typo-waiting">Waiting for visible words...</span>';
 }
 function mountedTypocalypseTitle(){
  const root=gameRoot();if(!root)return false;
  return [...root.querySelectorAll('.status-title,[class*="statusTitle" i],[class*="status-title" i]')].some(status=>!status.closest?.(miniNativeExclude)&&isDrawn(status)&&miniTitleType(visibleGameText(status))==='typo');
 }
 function prepareSingleTypoPanel(){
  // Reserve one row before sampling native glyph rectangles, so displayed
  // words never change the height of their own visibility window.
  const content=liveHints.lastElementChild;
  if(liveHints.dataset.typoStable!=='true'){
   liveHints.dataset.typoStable='true';liveHints.dataset.cardMode='true';liveHints.dataset.wordInline='false';
   liveHints.firstElementChild.textContent='Typocalypse:';
   renderSingleTypoCard(content,{words:[]});
  }
  if(liveHints.hidden){liveHints.hidden=false;syncHelperSlot();}
 }
 function typoGameScope(node){
  return node?.closest?.('[class*="ctMiniGameWrapper"],[class*="miniGameWrapper"]')||node;
 }
 const typoInputSelector='input[type="text"],input:not([type]),input[type="search"],textarea';
 const typoGiftSelector='div[class^="gift"],div[class*=" gift"],[class^="gift___"],[class*=" gift___"]';
 function usableTypoInput(n){if(!n||n.disabled||n.readOnly||!isDrawn(n)||n.closest?.('[hidden],[aria-hidden="true"]'))return false;const r=n.getBoundingClientRect();return r.right>0&&r.bottom>0&&r.left<window.innerWidth&&r.top<window.innerHeight;}
 function nativeTypoBoard(node){
  // Locate the actual game > board > gift structure independently of the
  // generic minigame widget. The latter can be an unrelated sibling.
  const selector='div[class^="game"] div[class^="board"],div[class*=" game"] div[class*=" board"],[class^="game___"] [class^="board"],[class*=" game___"] [class^="board"]';
  const root=typeof gameRoot==='function'?gameRoot():null;
  const regions=[root,typeof document!=='undefined'?document:null].filter(Boolean);
  const candidates=[];
  for(const region of regions)for(const board of region.querySelectorAll(region===root?selector+',div[class^="board"],div[class*=" board___"]':selector)){
   if(candidates.includes(board)||!isDrawn(board)||board.closest?.('.items-layer,[hidden],[aria-hidden="true"],#'+ID+'-panel,#'+ID+'-hints-panel'))continue;
   if(!board.querySelectorAll(typoGiftSelector).length)continue;
   candidates.push(board);
  }
  if(candidates.length===1)return candidates[0];
  if(candidates.length>1){const local=candidates.filter(b=>node?.contains?.(b));if(local.length===1)return local[0];const withInput=candidates.filter(b=>[...b.querySelectorAll(typoInputSelector)].filter(usableTypoInput).length===1);if(withInput.length===1)return withInput[0];}
  return null;
 }
 function typoWordText(n,native=false){
  // Test real rendered text rectangles, not gift wrapper geometry or textContent
  // from the off-screen queue. Every non-space glyph range must fit within
  // the visible viewport, the board and every clipping ancestor.
  if(!active()||!n||n.closest?.('[hidden],[aria-hidden="true"]'))return '';
  const viewport=window.visualViewport;
  const bound={left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,right:(viewport?.offsetLeft||0)+(viewport?.width||window.innerWidth),bottom:(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight)};
  if(!Number.isFinite(bound.right)||!Number.isFinite(bound.bottom)||!document.createRange||!document.createTreeWalker)return '';
  const walker=document.createTreeWalker(n,4);let t,parts=[];
  while((t=walker.nextNode())){
   const raw=String(t.nodeValue||'');if(!raw.trim())continue;
   const parent=t.parentElement;if(!parent)return '';
   let clip={...bound};
   for(let el=parent;el&&el.nodeType===1;el=el.parentElement){
    const style=getComputedStyle(el);
    if(style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse'||Number(style.opacity)===0||el.hidden||el.getAttribute('aria-hidden')==='true')return '';
    const isBoard=el.matches?.('[class^="board"],[class*=" board___"]');
    if(isBoard||/(hidden|clip|scroll|auto)/.test(style.overflowX||style.overflow||'')){const r=el.getBoundingClientRect();clip.left=Math.max(clip.left,r.left);clip.right=Math.min(clip.right,r.right);}
    if(isBoard||/(hidden|clip|scroll|auto)/.test(style.overflowY||style.overflow||'')){const r=el.getBoundingClientRect();clip.top=Math.max(clip.top,r.top);clip.bottom=Math.min(clip.bottom,r.bottom);}
   }
   const range=document.createRange();range.setStart(t,raw.search(/\S/));range.setEnd(t,raw.trimEnd().length);
   const rects=[...range.getClientRects()];if(!rects.length)return '';
   if(rects.some(r=>r.width<=0||r.height<=0||r.left<clip.left-0.5||r.right>clip.right+0.5||r.top<clip.top-0.5||r.bottom>clip.bottom+0.5))return '';
   parts.push(raw.trim());
  }
  const label=parts.join(' ').replace(/\s+/g,' ').trim();
  return /^[a-z][a-z0-9'\u2019 -]{0,59}$/i.test(label)?label:'';
 }
 function visibleTypocalypseWords(node){
  if(!active())return [];
  const board=nativeTypoBoard(node);
  if(board){
   const words=[...board.querySelectorAll(typoGiftSelector)].map(n=>typoWordText(n,true)).filter(Boolean);
   return [...new Set(words.reverse())].slice(0,30);
  }
  const scope=typoGameScope(node);
  if(!scope)return [];
  const candidates=[...scope.querySelectorAll('[class*="gift" i],[class*="word" i]')];
  return [...new Set(candidates.filter(n=>!n.querySelector('input,button')).map(n=>typoWordText(n)).filter(Boolean))].slice(0,30);
 }
 function observeTypocalypse(node){
  if(!townPrefs.typoHints){updateMatchResult('typo',[],'Disabled');return;}
  const word=reconcileTypocalypseQueue(visibleTypocalypseWords(node));
  updateMatchResult('typo',word?[word]:[],word?'Tap a word to enter it into Torn\u2019s Typocalypse box. One word per click.':nativeTypoBoard(node)?'Native board found; waiting for rendered word labels.':'Waiting for the native Typocalypse word board.');
 }
 const handledTypoClicks=new WeakSet();
 function enterTypocalypseWord(event){
  const button=event.target?.closest?.('button[data-typo-word]');
  if(!button||!event.isTrusted||handledTypoClicks.has(event)||!active()||!townPrefs.typoHints||!townPrefs.autoGameHints)return;
  let node=gameWidget();
  if(!node&&(nativeMiniTitle()==='typo'||mountedTypocalypseTitle()||responseGameType==='typo'&&!responseGameFinished))node=nativeTypoBoard(null);
  if(!node||getActiveTitle(node)!=='typo'||responseGameFinished&&responseGameType==='typo'&&(miniFinishedRegion===node||!nativeMiniTitle()))return;
  const word=button.getAttribute('data-typo-word');
  if(word!==typoWordQueue[0]||!visibleTypocalypseWords(node).includes(word))return;
  const scope=typoGameScope(node);
  const board=nativeTypoBoard(node)||(node.matches('[class^="board"]')?node:node.querySelector('[class^="board"]'));
  const boardFields=board?[...board.querySelectorAll(typoInputSelector)].filter(usableTypoInput):[];
  const nativeScope=board?.closest?.('[class^="game"],[class*=" game___"],[class*="ctMiniGameWrapper"],[class*="miniGameWrapper"]');
  const nativeFields=nativeScope?[...nativeScope.querySelectorAll(typoInputSelector)].filter(usableTypoInput):[];
  const fields=scope?[...scope.querySelectorAll(typoInputSelector)].filter(usableTypoInput):[];
  const field=boardFields.length===1?boardFields[0]:nativeFields.length===1?nativeFields[0]:fields.length===1?fields[0]:null;
  if(!field||!usableTypoInput(field))return;
  // One trusted, deliberate click enters one visible word. No synthetic submit,
  // key presses, queued words, or extra requests. Torn handles its own input.
  const proto=field.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
  const setter=Object.getOwnPropertyDescriptor(proto,'value')?.set;
  if(!setter)return;
  handledTypoClicks.add(event);
  setter.call(field,word);
  typoConsumed.set(word,null);typoWordQueue=typoWordQueue.filter(w=>w!==word);
  field.dispatchEvent(new Event('input',{bubbles:true}));
  // Recheck actual visible words after this manual input and replace the one
  // card immediately. The next word still needs its own trusted click.
  if(active()&&townPrefs.typoHints&&townPrefs.autoGameHints){observeTypocalypse(node);renderSingleTypoCard(liveHints.lastElementChild,matchResults.typo);}
 }
 liveHints.addEventListener('click',enterTypocalypseWord);
 town.addEventListener('click',enterTypocalypseWord);
 // Known non-target PNG header fingerprints from the original MIT reference.
 // No image payloads, hidden game state, game requests, or automated clicks.
 const clawPngHead='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGQAAABkCAMAAABHPGVmAA';
 const clawNonTargets=["ADAFBMVEUAAADuy","ADAFBMVEUAAADu4","ADAFBMVEUAAADms","ADAFBMVEUAAADjr","ADAFBMVEUAAADj4","ADAFBMVEUAAADSx","ADAFBMVEUAAADPy","ADAFBMVEUAAADOx","ADAFBMVEUAAADLx","ADAFBMVEUAAADKq","ADAFBMVEUAAADCS","ADAFBMVEUAAAD03","ADAFBMVEUAAACun","ADAFBMVEUAAACnk","ADAFBMVEUAAACmg","ADAFBMVEUAAACSe","ADAFBMVEUAAACGL","ADAFBMVEUAAAC1U","ADAFBMVEUAAAC0w","ADAFBMVEUAAAByX","ADAFBMVEUAAABsX","ADAFBMVEUAAAB7g","ACzVBMVEUAAACTM","AC9FBMVEUAAADlw","AC9FBMVEUAAAD67","AC9FBMVEUAAACnR","AC91BMVEUAAADy2","AC91BMVEUAAADrw","AC91BMVEUAAADlt","AC91BMVEUAAADl5","AC91BMVEUAAADgp","AC91BMVEUAAADgo","AC91BMVEUAAADak","AC91BMVEUAAADKx","AC91BMVEUAAADJn","AC91BMVEUAAAD9+","AC91BMVEUAAAD57","AC91BMVEUAAAD16","AC91BMVEUAAAClR","AC91BMVEUAAACdN","AC91BMVEUAAAC0R","AC91BMVEUAAABxW","AC8VBMVEUAAADKe","AC8VBMVEUAAADKc","AC7lBMVEUAAACXN","AC/VBMVEUAAADy1","AC/VBMVEUAAADw7","AC/VBMVEUAAADvz","AC/VBMVEUAAADu6","AC/VBMVEUAAADsx","AC/VBMVEUAAADrx","AC/VBMVEUAAADr1","AC/VBMVEUAAADpv","AC/VBMVEUAAADnt","AC/VBMVEUAAADe6","AC/VBMVEUAAADc2","AC/VBMVEUAAADVg","AC/VBMVEUAAADOv","AC/VBMVEUAAADLh","AC/VBMVEUAAADFV","AC/VBMVEUAAADEx","AC/VBMVEUAAAD68","AC/VBMVEUAAAD28","AC/VBMVEUAAACup","AC/VBMVEUAAACQN","AC/VBMVEUAAAC0p","AC/VBMVEUAAAC0l","AC/VBMVEUAAABsX","AC/VBMVEUAAABpe","AC/VBMVEUAAAB2V","AC/VBMVEUAAAB/e","AC+lBMVEUAAADy1","AC+lBMVEUAAADt5","AC+lBMVEUAAADj4","AC+lBMVEUAAADf0","AC+lBMVEUAAADcr","AC+lBMVEUAAADal","AC+lBMVEUAAADLv","AC+lBMVEUAAADJx","AC+lBMVEUAAAD9+","AC+lBMVEUAAACnl","AC+lBMVEUAAACWM","AC+lBMVEUAAACMh","AC+lBMVEUAAAC+Y"];
 let clawMarked=new Set(),clawLegacySeen=false,clawScopeNode=null,clawSlots=new Map(),clawClicked=new Map();
 function clearClawGuide(reset=false){
  for(const img of clawMarked)img.removeAttribute('data-northstar-claw-target');
  clawMarked.clear();clawSlots.clear();if(reset){clawLegacySeen=false;clawScopeNode=null;clawClicked.clear();}
 }
 function clawImageLabel(img){
  const src=img.getAttribute('src')||'';
  const label=[img.getAttribute('alt'),img.getAttribute('title'),img.getAttribute('aria-label'),/^data:/i.test(src)?'':src.split('/').pop()?.split('?')[0]].filter(Boolean).join(' ').toLowerCase();
  if(/\b(?:not|no|non)[ _-]?(?:cat|dog)\b/.test(label))return 'other';
  if(/(?:^|[^a-z])(?:cat|cats|kitten|kittens|dog|dogs|puppy|puppies)(?:[^a-z]|$)/.test(label))return 'target';
  if(/(?:^|[^a-z])(?:bird|fish|rabbit|hamster|horse|pig|cow|sheep|mouse|rat|insect|reptile|snake|frog|bear|fox|deer|animal-other)(?:[^a-z]|$)/.test(label))return 'other';
  return '';
 }
 function markClawClicked(event){
  if(!event?.isTrusted||!townPrefs.clawHints||!active()||!clawScopeNode)return;
  const target=event.target;let img=clawMarked.has(target)?target:null;
  if(!img){const cell=target?.closest?.('[class^="cell"],[class*=" cell___"],[class*=" cell "]');if(cell){const matches=[...clawMarked].filter(n=>cell.contains(n));if(matches.length===1)img=matches[0];}}
  if(!img||img.getAttribute('data-northstar-claw-target')!=='pending')return;
  const slot=clawSlots.get(img);if(!slot||slot.src!==(img.getAttribute('src')||''))return;
  clawClicked.set(slot.index,slot.src);img.setAttribute('data-northstar-claw-target','clicked');
  // Passive feedback for the actual user's click. No game events are generated.
 }
 function observeClaw(node){
  if(!visualPageActive())return;
  if(!townPrefs.clawHints||!node){clearClawGuide(true);return;}
  const scope=node.closest?.('[class*="ctMiniGameWrapper"],[class*="miniGameWrapper"]')||node;
  if(scope!==clawScopeNode){clearClawGuide(true);clawScopeNode=scope;}
  const selector='[class^="cell"] img,[class*=" cell___"] img,[class*=" cell "] img';
  const images=[...new Set(scope.querySelectorAll(selector))];
  const records=images.map((img,index)=>{const src=img.getAttribute('src')||'';return {img,index,src,label:clawImageLabel(img),known:src.startsWith(clawPngHead)&&clawNonTargets.some(id=>src.startsWith(clawPngHead+id))};});
  if(records.some(x=>x.known))clawLegacySeen=true;
  for(const [index,src] of clawClicked)if(records[index]?.src!==src)clawClicked.delete(index);
  const next=new Set();clawSlots.clear();
  for(const r of records){
   const clicked=clawClicked.get(r.index)===r.src&&clawClicked.has(r.index);
   if(!isDrawn(r.img)||r.img.closest?.('[hidden],[aria-hidden="true"],.items-layer')||(!clicked&&r.img.closest?.('[disabled],[aria-disabled="true"]')))continue;
   if(r.label!=='target'&&(r.label||!clawLegacySeen||!r.src.startsWith(clawPngHead)||r.known))continue;
   next.add(r.img);clawSlots.set(r.img,{index:r.index,src:r.src});const state=clicked?'clicked':'pending';if(r.img.getAttribute('data-northstar-claw-target')!==state)r.img.setAttribute('data-northstar-claw-target',state);
  }
  for(const img of clawMarked)if(!next.has(img))img.removeAttribute('data-northstar-claw-target');
  clawMarked=next;
 }
 document.addEventListener('click',markClawClicked,true);
 let miniGameRegion=null,miniFinishedRegion=null,miniRefreshQueued=false;
 function scheduleMiniGameRefresh(){
  if(miniRefreshQueued||!active())return;miniRefreshQueued=true;
  const run=()=>{miniRefreshQueued=false;if(active())safeTask('Minigames',refreshMiniGame);};
  if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(run);else setTimeout(run,16);
 }
 function resetMiniHintText(){
  if(liveHints.dataset.typoStable)delete liveHints.dataset.typoStable;resetTypocalypseQueue();
  resetWordDrag();wordRoundLoading=false;wordLastLevel='';wordLevelLocked=false;wordTitleSeenAt=0;wordReadNodes=[];wordLockedNodes=[];wordPendingOldBoard=false;
  town.querySelector('#'+ID+'-jumble').value='';town.querySelector('#'+ID+'-hang-pattern').value='';town.querySelector('#'+ID+'-hang-wrong').value='';
  updateWordHint();updateHangHint();updateMatchResult('typo',[],'Waiting for visible Typocalypse words.');
 }
 function refreshMiniGame(){
  if(!onRoute()){clearClawGuide(true);clearGarlandGuide();liveHints.hidden=true;syncHelperSlot();return;}
  if(!visualPageActive())return; // Retain highlights and panel state during suspension.
  if((wordLevelLocked||wordDragActive)&&holdWordCards()&&!wordRoundTransitionVisible(gameLeftPanel())){
   // Adopt an initially delayed visible level counter without rematching.
   const level=visibleWordLevel();if(level&&!wordLastLevel)wordLastLevel=level;
   chestInline.hidden=true;liveHints.hidden=false;syncHelperSlot();return;
  }
  if(!chestInline.hidden){
   // A stale chest panel must never block the active native minigame.
   if(!nativeMiniTitle()&&findVisibleComboChest()&&!holdWordCards()){clearClawGuide(true);clearGarlandGuide();liveHints.hidden=true;syncHelperSlot();return;}
   showInlineChest(false);
  }
  if(!townPrefs.autoGameHints){clearClawGuide(true);clearGarlandGuide();liveHints.hidden=true;syncHelperSlot();return;}
  let node=gameWidget(),type=getActiveTitle(node);
  // If scrolling hides only the Hangman title, keep the current game and
  // confirmed clues rather than clearing them before processing visible keys.
  if(!type&&mountedHangmanTitle()){type='hang';node=gameLeftPanel()||gameRoot();}
  if(!type&&(isPDA||wordLevelLocked)&&mountedWordFixerTitle()){type='word';node=gameLeftPanel()||gameRoot();}
  if(!type&&mountedTypocalypseTitle()){type='typo';node=nativeTypoBoard(null)||gameLeftPanel()||gameRoot();}
  if(!node&&(type==='typo'||responseGameType==='typo'&&!responseGameFinished)){node=nativeTypoBoard(null);if(node)type='typo';}
  if(!node&&type)node=gameLeftPanel()||gameRoot();
  const status=town.querySelector('#'+ID+'-game-status');
  runtime.minigameClue='';runtime.minigame=(type||'not detected')+'; native region '+(node?'found':'not found')+'; enabled '+(type?!!townPrefs[{word:'wordHints',hang:'hangmanHints',typo:'typoHints',garland:'garlandHints',claw:'clawHints'}[type]]:false);
  status.textContent=type?('Detected: '+({word:'Word Fixer',hang:'Hangman',typo:'Typocalypse',garland:'Garland Assemble',claw:'Santa Clawz'}[type])):'No supported minigame visible.';
  const pref={word:'wordHints',hang:'hangmanHints',typo:'typoHints',garland:'garlandHints',claw:'clawHints'}[type];
  const terminal=node&&/\b(?:you (?:successfully completed|have completed|won|lost)|congratulations[! ]|game over|you ran out of time)\b/i.test(visibleGameText(node));
  if((!node||!type)&&holdWordCards()){liveHints.hidden=false;syncHelperSlot();return;}
  if(!node||!type||!townPrefs[pref]||terminal||responseGameFinished&&responseGameType===type&&(miniFinishedRegion===node||!nativeMiniTitle())){
   if(!node||!type){if(lastGameSignature==='hang')hangResponsePattern=null;if(lastGameSignature||miniGameRegion)resetMiniHintText();lastGameSignature='';miniGameRegion=null;miniFinishedRegion=null;if(!responseGameAt||Date.now()-responseGameAt>2500||responseGameFinished){responseGameType='';responseGameFinished=false;responseGameAt=0;}}else if(terminal||!townPrefs[pref]||responseGameFinished){if(type==='hang')hangResponsePattern=null;wordDragActive=false;lastGameSignature='';}
   clearClawGuide(true);clearGarlandGuide();liveHints.hidden=true;syncHelperSlot();return;
  }
  if(lastGameSignature!==type){if(lastGameSignature==='hang'&&type!=='hang')hangResponsePattern=null;wordDragActive=false;resetMiniHintText();}miniGameRegion=node;

  if(type!=='claw')clearClawGuide(true);
  if(type!=='garland'){clearGarlandGuide();if(lastGameSignature==='garland')resetGarlandGuide();}lastGameSignature=type;
  if(type==='word'&&townPrefs.wordHints)observeWordGame(node);
  if(type==='hang'&&townPrefs.hangmanHints)observeHangman(node);
  if(type==='typo'){prepareSingleTypoPanel();observeTypocalypse(node);}
  if(type==='claw'){observeClaw(node);liveHints.hidden=true;syncHelperSlot();return;}
  if(type==='garland'){const grid=renderedGarlandGrid(node);if(grid){const topology=JSON.stringify([grid.ends,grid.tails.map(row=>row.map(t=>t?.imageName||null))]);if(topology!==lastGarlandTopology){lastGarlandTopology=topology;void solveGarlandData(grid);}else if(lastGarlandSolution){seedGarlandRotations(grid);refreshGarlandGuide(node);}}else {clearGarlandGuide();}runtime.garlandStatus=garlandView().textContent;liveHints.hidden=true;syncHelperSlot();return;}
  const field={word:'word-answer',hang:'hang-answer',typo:'typo',garland:'garland',claw:'claw'}[type];
  const answer=town.querySelector('#'+ID+'-'+field)?.textContent||'Waiting for visible game clues…';
  const label={word:'Word Fixer',hang:'Hangman',typo:'Typocalypse',garland:'Garland Assemble',claw:'Santa Clawz'}[type];
  if(liveHints.firstElementChild.textContent!==label+':')liveHints.firstElementChild.textContent=label+':';
  const content=liveHints.lastElementChild,cardMode=type==='word'||type==='hang'||type==='typo';
  liveHints.dataset.cardMode=String(cardMode);
  const wordInline=String(type==='word'&&matchResults.word.words.length>0);
  if(liveHints.dataset.wordInline!==wordInline)liveHints.dataset.wordInline=wordInline;
  if(type==='typo'){content.removeAttribute('title');renderSingleTypoCard(content,matchResults.typo);}
  else {if(liveHints.dataset.typoStable)delete liveHints.dataset.typoStable;
  if(cardMode){content.removeAttribute('title');renderMatchCards(content,matchResults[type],type);}
  else {delete content.dataset.matchSignature;const line=answer.replace(/\s+/g,' ').trim();if(content.textContent!==line)content.textContent=line;content.title=line;}}
  liveHints.hidden=false;syncHelperSlot();
 }
 function refreshHangmanViewport(){if(lastGameSignature==='hang'&&townPrefs.hangmanHints||lastGameSignature==='typo'&&townPrefs.typoHints)scheduleMiniGameRefresh();}
 for(const selector of ['jumble'])town.querySelector('#'+ID+'-'+selector).addEventListener('input',updateWordHint);
 for(const selector of ['hang-pattern','hang-wrong'])town.querySelector('#'+ID+'-'+selector).addEventListener('input',updateHangHint);
 updateWordHint();updateHangHint();
 for(const event of ['pointerdown','mousedown','touchstart','dragstart'])document.addEventListener(event,beginWordDrag,{capture:true,passive:true});
 for(const event of ['pointerup','pointercancel','mouseup','touchend','touchcancel','dragend','blur'])window.addEventListener(event,endWordDrag,{capture:true,passive:true});
 window.addEventListener('scroll',refreshHangmanViewport,{passive:true,capture:true});
 window.addEventListener('resize',refreshHangmanViewport,{passive:true});
 window.visualViewport?.addEventListener('scroll',refreshHangmanViewport,{passive:true});
 window.visualViewport?.addEventListener('resize',refreshHangmanViewport,{passive:true});

 /*
  * Adapted Garland Assemble logic and Santa Claws image fingerprints: Hardy [2131687] and zstorm [2268511].
  * Copyright (c) Hardy and zstorm. Licensed under the MIT License.
  *
  * Permission is hereby granted, free of charge, to any person obtaining a copy
  * of this software and associated documentation files (the "Software"), to deal
  * in the Software without restriction, including without limitation the rights
  * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  * copies of the Software, and to permit persons to whom the Software is
  * furnished to do so, subject to the following conditions:
  *
  * The above copyright notice and this permission notice shall be included in all
  * copies or substantial portions of the Software.
  *
  * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  * SOFTWARE.
  */
 // Adapted garland logic is a read-only advisory feature; it never clicks tiles.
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
 let lastGarlandData=null,garlandBusy=false,lastGarlandKey='',lastGarlandSolution=null,garlandGeneration=0;
 let guideRow=null,guideTile=null,guideBoard=null,guideSamples=new Map(),guideRotations=new Map();
 const garlandInternalStatus={textContent:''};
 const garlandView=()=>garlandInternalStatus;
 let lastGarlandTopology='';
 function renderedGarlandGrid(node){
  if(!active())return null;
  const m=mapGarlandBoard(node);if(!m){garlandView().textContent='Native 5×5 board not located';return null;}
  const visible=el=>isDrawn(el)&&!el.closest('[hidden],[aria-hidden="true"],[inert]');
  const label=el=>[el.className?.baseVal||el.className,el.getAttribute('src'),el.getAttribute('alt'),el.getAttribute('title'),getComputedStyle(el).backgroundImage].join(' ').toLowerCase();
  const shape=tile=>{
   const nodes=[tile,...tile.querySelectorAll('img,svg,[style]')].filter(visible);
   const kinds=new Set();for(const el of nodes){const t=label(el);for(const k of ['angle','straight','cross'])if(new RegExp('(?:^|[^a-z])'+k+'(?:[^a-z]|$)').test(t))kinds.add(k);}
   return kinds.size===1?[...kinds][0]:null;
  };
  const connections=(k,a)=>k==='cross'?['t','r','b','l']:k==='straight'?(a%180===0?['r','l']:['t','b']):[['r','t'],['b','r'],['b','l'],['t','l']][a/90];
  const tails=[];
  for(const row of m.cells){const cells=[];for(const tile of row){
   if(!visible(tile))return null;const k=shape(tile);
   if(!k){if(/(?:empty|blank|blocked)/i.test([tile,...tile.querySelectorAll('img,svg,[style]')].filter(visible).map(label).join(' '))||(!tile.querySelector('img,svg')&&getComputedStyle(tile).backgroundImage==='none'&&!tile.textContent.trim()&&!tile.children.length)){cells.push(null);continue;}garlandView().textContent='Unrecognised visible tile at row '+(tails.length+1)+', column '+(cells.length+1);return null;}
   const a=k==='cross'?0:readGarlandRotation(tile);if(a===null){garlandView().textContent='Waiting for visible tile rotation';return null;}
   cells.push({imageName:k,rotation:a,connections:connections(k,a)});
  }tails.push(cells);}
  const board=m.board.getBoundingClientRect(),ends=[];
  // Torn renders entrance.png INSIDE a regular rotating tile, in addition
  // to its angle/straight image. Keep that tile in tails and attach the
  // visible entrance to its actual boundary, exactly as the legacy solver
  // expects. The entrance image is not a separate blank or piece.
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
   const tile=m.cells[row][col];
   const markers=[...tile.querySelectorAll('img')].filter(el=>visible(el)&&/(?:^|\/)entrance(?:[_-][a-z0-9]+)?\.(?:png|gif|webp|svg)(?:[?#]|$)/i.test(el.getAttribute('src')||''));
   if(!markers.length)continue;
   if(markers.length!==1||!tails[row][col]){garlandView().textContent='Ambiguous entrance tile '+(row+1)+','+(col+1);return null;}
   const sides=[...(row===0?['t']:[]),...(row===4?['b']:[]),...(col===0?['l']:[]),...(col===4?['r']:[])];
   let side=sides.length===1?sides[0]:null;
   // Confirm corners only when the visible entrance rotation identifies an
   // outward edge. Base entrance points left (270° is the observed bottom).
   if(!side&&sides.length===2){const im=markers[0],st=getComputedStyle(im),angle=rotationDegrees(st.transform)??rotationDegrees(im.style?.transform);if(angle!==null&&Math.abs(angle-Math.round(angle/90)*90)<2){const d=['l','t','r','b'][((Math.round(angle/90)%4)+4)%4];if(sides.includes(d))side=d;}}
   if(!side){garlandView().textContent='Entrance is not on a confirmed board edge';return null;}
   ends.push({position:[row,col],side});
  }
  const endpointNodes=[...m.board.parentElement.querySelectorAll('img,svg,[class]')].filter(el=>visible(el)&&!m.cells.some(row=>row.some(tile=>tile.contains(el)))&&/(?:^|[^a-z])(?:end(?:point)?|start(?:point)?|plug|socket)(?:[^a-z]|$)/i.test(label(el)));
  const seen=new Set(ends.map(e=>e.position.join(',')+e.side));
  for(const el of ends.length===2?[]:endpointNodes){
   const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   const sides=[['l',Math.abs(x-board.left)],['r',Math.abs(x-board.right)],['t',Math.abs(y-board.top)],['b',Math.abs(y-board.bottom)]].sort((a,b)=>a[1]-b[1]),side=sides[0][0];
   const col=Math.max(0,Math.min(4,Math.floor((x-board.left)/board.width*5))),row=Math.max(0,Math.min(4,Math.floor((y-board.top)/board.height*5)));
   if(sides[0][1]>Math.max(board.width,board.height)/5||r.width>board.width/2||r.height>board.height/2)continue;
   const position=side==='l'?[row,0]:side==='r'?[row,4]:side==='t'?[0,col]:[4,col],key=position.join(',')+side;
   if(!seen.has(key)){seen.add(key);ends.push({position,side});}
  }
  if(ends.length!==2)garlandView().textContent='Visible board: expected two entrances, found '+ends.length;
  return ends.length===2?{tails,ends}:null;
 }
 function isGarlandGrid(g){return !!(g&&Array.isArray(g.tails)&&g.tails.length===5&&g.tails.every(r=>Array.isArray(r)&&r.length===5)&&Array.isArray(g.ends)&&g.ends.length===2);}
 function clearGarlandGuide(){
  if(guideRow)guideRow.removeAttribute('data-northstar-garland-row');
  if(guideTile)guideTile.removeAttribute('data-northstar-garland-tile');
  guideRow=null;guideTile=null;
 }
 function resetGarlandGuide(){lastGarlandTopology='';clearGarlandGuide();garlandGeneration++;lastGarlandData=null;lastGarlandSolution=null;lastGarlandKey='';garlandBusy=false;guideBoard=null;guideSamples.clear();guideRotations.clear();}
 function mapGarlandBoard(node){
  if(!node)return null;
  const boardSelector='[class^="fixedSizeBoard"],[class*=" fixedSizeBoard"]',rowSelector='[class^="tileRow"],[class*=" tileRow"]',tileSelector='div[class^="tile"],div[class*=" tile"]';
  const scopes=[...new Set([node,typeof gameLeftPanel==='function'?gameLeftPanel():null,typeof gameRoot==='function'?gameRoot():null].filter(Boolean))];
  const boards=[];
  for(const scope of scopes){if(scope.matches?.(boardSelector))boards.push(scope);boards.push(...scope.querySelectorAll(boardSelector));}
  for(const board of [...new Set(boards)]){
   if(!isDrawn(board)||board.closest?.('[hidden],[aria-hidden="true"],#world,.items-layer'))continue;
   const rows=[...board.querySelectorAll(rowSelector)].filter(isDrawn);
   if(rows.length!==5)continue;
   const cells=rows.map(row=>[...row.querySelectorAll(tileSelector)].filter(el=>{
    if(el===row||el.closest(rowSelector)!==row)return false;
    const parent=el.parentElement?.closest(tileSelector);return !parent||parent===row||!row.contains(parent);
   }));
   if(cells.every(row=>row.length===5))return {board,rows,cells};
  }
  return null;
 }
 function rotationDegrees(value){
  const text=String(value??'').trim();if(!text||text==='none')return null;
  if(/^[-+]?\d+(?:\.\d+)?(?:deg)?$/i.test(text))return Number.parseFloat(text);
  const rotate=text.match(/rotate(?:Z)?\(\s*([-+]?\d+(?:\.\d+)?)deg\s*\)/i);
  if(rotate)return Number(rotate[1]);
  const matrix=text.match(/^matrix(?:3d)?\(([^)]+)\)$/i);
  if(matrix){const values=matrix[1].split(',').map(Number);if((values.length===6||values.length===16)&&values.every(Number.isFinite))return Math.atan2(values[1],values[0])*180/Math.PI;}
  return null;
 }
 function readGarlandRotation(tile){
  if(!tile||!isDrawn(tile))return null;
  // Prefer actual rotation on the garland image/inner element; a tile wrapper
  // may itself have an unrelated translate() or identity transform.
  const nodes=[...tile.querySelectorAll('img,[style]'),tile].filter(n=>!/(?:^|\/)entrance(?:[_-][a-z0-9]+)?\.(?:png|gif|webp|svg)(?:[?#]|$)/i.test(n.getAttribute('src')||''));
  let hasImage=false,unreadable=false;
  const angles=[];
  for(const el of nodes){
   const computed=getComputedStyle(el);
   if(el.matches('img')||/url\(/i.test(computed.backgroundImage||''))hasImage=true;
   const inline=rotationDegrees(el.style?.transform)??rotationDegrees(el.style?.rotate);
   const transform=rotationDegrees(computed.transform)??rotationDegrees(computed.rotate);
   const degree=transform??inline;
   if(degree!==null){const snap=Math.round(degree/90)*90;if(Math.abs(degree-snap)>2)return null;angles.push(((snap%360)+360)%360);}
   else if((computed.transform&&computed.transform!=='none')||(computed.rotate&&computed.rotate!=='none'))unreadable=true;
  }
  const nonzero=[...new Set(angles.filter(Boolean))];
  if(nonzero.length>1)return null;
  if(nonzero.length===1)return nonzero[0];
  if(angles.length)return 0;
  return hasImage&&!unreadable?0:null;
 }
 function garlandTurns(current,target,img){
  if(!Number.isFinite(current)||!Number.isFinite(target)||!/(angle|straight)/i.test(img))return null;
  const period=/straight/i.test(img)?180:360;
  const delta=((target-current)%period+period)%period;
  return Number.isInteger(delta/90)?delta/90:null;
 }
 // The server-supplied board gives the starting orientation even when the
 // native artwork uses rotated assets rather than exposed CSS transforms.
 function seedGarlandRotations(grid){
  guideRotations.clear();
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
   const t=grid?.tails?.[row]?.[col];
   if(!t||!/(straight|angle)/i.test(t.imageName))continue;
   const angle=rotationDegrees(t.rotation);
   if(Number.isFinite(angle)&&angle%90===0)guideRotations.set(row+','+col,((angle%360)+360)%360);
  }
 }
 function refreshGarlandGuide(node){
  const out=garlandView(),mapping=mapGarlandBoard(node);
  const message=text=>{if(out.textContent!==text)out.textContent=text;};
  if(!lastGarlandSolution||!mapping){clearGarlandGuide();message('Waiting for the visible 5×5 garland board.');return;}
  if(guideBoard!==mapping.board){clearGarlandGuide();guideBoard=mapping.board;guideSamples.clear();}
  const moves=[];let unreadable=false;
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
   const target=lastGarlandSolution.tails[row][col];
   if(!target||!/(straight|angle)/i.test(target.imageName))continue;
   const tile=mapping.cells[row][col],key=row+','+col;
   let angle=guideRotations.get(key);
   if(!Number.isFinite(angle)){
    // Only use DOM orientation as a fallback if the native grid has no
    // starting value. Unreadable unrelated cells cannot block known moves.
    const observed=readGarlandRotation(tile),previous=guideSamples.get(key);
    if(observed===null){unreadable=true;continue;}
    const sample=previous&&previous.angle===observed?{angle:observed,count:Math.min(2,previous.count+1)}:{angle:observed,count:1};
    guideSamples.set(key,sample);
    if(sample.count<2){
     if(previous?.count>=2)angle=previous.angle;
     else if(previous&&Number.isFinite(previous.confirmed))angle=previous.confirmed;
     else {unreadable=true;continue;}
     sample.confirmed=angle;
    }else{angle=observed;sample.confirmed=angle;}
   }
   const turns=garlandTurns(angle,target.rotation,target.imageName);
   if(turns===null){unreadable=true;continue;}
   if(turns>0)moves.push({row,col,turns,tile,rowEl:mapping.rows[row]});
  }
  const next=moves[0];
  if(!next){clearGarlandGuide();message(unreadable?'No readable remaining moves. Check the native board.':'All suggested rotations complete. Finish the puzzle yourself if needed.');return;}
  if(guideTile!==next.tile||guideRow!==next.rowEl){clearGarlandGuide();guideRow=next.rowEl;guideTile=next.tile;guideRow.setAttribute('data-northstar-garland-row','true');guideTile.setAttribute('data-northstar-garland-tile','true');}
  message('Row '+(next.row+1)+', column '+(next.col+1)+' — rotate '+next.turns+' more time'+(next.turns===1?'':'s')+'. '+moves.length+' tile'+(moves.length===1?'':'s')+' remaining.');
 }
 async function solveGarlandData(grid,force=false){
  if(!active()||!isGarlandGrid(grid)||!townPrefs.garlandHints)return;
  const key=JSON.stringify(grid);
  if(key===lastGarlandKey){if(force&&lastGarlandSolution)refreshMiniGame();if(!force||lastGarlandSolution||garlandBusy)return;}
  const generation=++garlandGeneration;lastGarlandKey=key;lastGarlandData=JSON.parse(key);lastGarlandSolution=null;garlandBusy=true;clearGarlandGuide();guideSamples.clear();seedGarlandRotations(lastGarlandData);
  const out=garlandView();out.textContent='Calculating tile rotations…';
  try{
   const solution=await new GarlandSolver(grid).solve();
   if(generation!==garlandGeneration||!active()){lastGarlandTopology='';return;}
   lastGarlandSolution=solution;
   const clicks=calculateClicks(lastGarlandData,solution);
   out.textContent=clicks.length?'Solution ready. Follow the green tile and rotate it manually.':'The garland is already connected.';
   refreshMiniGame();
  }catch(e){if(generation===garlandGeneration)out.textContent='Could not solve this grid: '+String(e?.message||e).slice(0,140);}
  finally{if(generation===garlandGeneration)garlandBusy=false;}
 }
 // No estimated rotations from input events: follow rendered tile orientations only.
 function acceptGameResponse(url,data,init){
  if(!active()||!url.includes('christmas_town.php')||!data||typeof data!=='object')return;
  if(url.includes('q=miniGameAction')){
   const progress=data.progress||{};
   let body={};try{body=typeof init?.body==='string'?JSON.parse(init.body):{};}catch(_){}
   if(body.action==='start'){
    responseGameAt=Date.now();responseGameType={gameWordFixer:'word',gameHangman:'hang',gameTypocalypse:'typo',gameGarlandAssemble:'garland',gameSantaClawz:'claw'}[body.gameType]||'';
    responseGameFinished=false;hangResponsePattern=null;lastGameSignature='';miniGameRegion=null;miniFinishedRegion=null;resetMiniHintText();clearClawGuide(true);
    if(responseGameType==='hang'){town.querySelector('#'+ID+'-hang-pattern').value='';town.querySelector('#'+ID+'-hang-wrong').value='';}
    resetGarlandGuide();
   }
   if(data.finished===true||data.mistakes===6||/^Congratulations/i.test(String(data.message||''))){responseGameFinished=true;miniFinishedRegion=gameWidget();resetGarlandGuide();}
   // Only native Hangman length/guess feedback, never a private answer.
   if(data.success!==false&&!data.error&&!/^(?:error|fail|failed|failure|denied|invalid)$/i.test(String(data.status||''))&&!responseGameFinished)acceptHangmanFeedback(data,body);
   refreshMiniGame();
  }
 }
 // Passive read of responses to requests Torn itself makes during the active game.
 // No extra requests, automated clicks, or changing game responses.
 const handledRewardResponses=new WeakSet();
 function capturePrizeResponse(url,data,request={}){
  if(!rewardContext()||request.account!==accountId||!data||typeof data!=='object')return;
  const route=String(url).match(/christmas_town\.php\?q=([a-z0-9_]+)/i)?.[1]?.toLowerCase()||'';
  const status=String(data.status||'').toLowerCase();
  if(data.success===false||data.error||/^(?:error|fail|failed|failure|denied|invalid)$/.test(status))return;
  const map=data.mapData,trigger=map?.trigger,cell=map?.cellEvent;
  const movement=route==='move',chest=route==='openchest',mini=route==='minigameaction';
  const purchaseRoute=/purchase|buy|coupon|exchange|redeem|santagift|spinwheel|presentpick/i.test(route);
  const success=status==='success'||data.success===true;
  const action=String(request.body?.action||'').toLowerCase();
  if(!movement&&!mini&&!chest&&!purchaseRoute)return;
  if((chest||purchaseRoute)&&!success)return;
  if(/^(?:preview|quote|list|init|status|cancel)$/.test(action)||(action==='start'&&!success))return;
  const tier=request.body?.chestType??data.chestType;
  const explicitTier=typeof tier==='string'&&/^(?:bronze|silver|gold(?:en)?|combination|combo)$/i.test(tier)?tier+' chest':'';
  const kind=rewardKind([route,request.body?.gameType,explicitTier,tier,request.chestLabel,cell?.type,cell?.name,data.rewardType,data.gameType].filter(Boolean).join(' '),chest?'Unclassified chest':movement?'Mystery gift':'Other reward');
  const groups=[];
  function collect(list,type){
   if(!Array.isArray(list)||list.length>1000)return;
   const rows=new Map(),rowIds=new Set();
   for(const prize of list){
    if(!prize||prize.category!=='tornItems')continue;
    const id=String(prize.type??prize.itemId??prize.id??'');if(!/^\d{1,8}$/.test(id))continue;
    const qty=positiveRewardQty(prize.amount??prize.quantity??prize.qty??1);
    const r=rewardItem(prize.name,id,qty,type);if(!r)continue;
    const rowId=String(prize.rewardId??prize.prizeId??'');if(rowId&&rowIds.has(rowId))continue;if(rowId)rowIds.add(rowId);
    const old=rows.get(id);if(old)old.qty+=qty;else rows.set(id,r);
   }
   groups.push(rows);
  }
  if(movement){
   if(trigger?.item&&/^you (?:find|found|received|receive|collected|obtained)\b/i.test(String(trigger.message||''))){
    const item=trigger.item, id=String(item.image?.url||'').match(/\/images\/items\/(\d+)\//)?.[1]||String(item.itemId||'');
    const r=rewardItem(item.name,id,positiveRewardQty(item.amount??item.quantity??item.qty??1),rewardKind(trigger.message,kind));
    if(r)groups.push(new Map([[r.itemId,r]]));
   }
   collect(cell?.prizes,kind);
  }
  collect(data.prizes,kind);
  // Only explicitly granted prize lists on successful reward routes; never catalog items or offered prices.
  if(success&&purchaseRoute){collect(data.awardedItems,kind);collect(data.rewards,kind);}
  // Mirror arrays within one response represent overlapping evidence, not separate collections.
  const combined=new Map();
  for(const group of groups)for(const [id,r] of group)if(positiveRewardQty(r.qty)&&(!combined.has(id)||combined.get(id).qty<r.qty))combined.set(id,r);
  const paidClaim=[data.message,data.text,trigger?.message].map(christmasRewardClaim).find(c=>c?.type==='Christmas Bucks purchase');
  const cost=kind==='Christmas Bucks purchase'&&purchaseRoute&&success?bucksCost(data,false,paidClaim?.bucks):{value:0};
  const spend=cost.value>0?spendMarker(cost.value):null;
  if(!combined.size&&!spend)return;
  const serverId=String(data.transactionId??data.rewardId??cell?.rewardId??trigger?.rewardId??'');
  const transaction=/^[a-z0-9_-]{1,120}$/i.test(serverId)?'server:'+serverId:'request:'+request.token;
  if(!request.token)return;
  const owner=accountId,now=Date.now();
  return queueRewardWork(()=>{
   if(!ledgerAccountMatches(owner)||recordedTransactions.has(transaction))return;
   let creditsBefore=null;
   return inventoryResult(()=>inventoryAccess(owner,rows=>{
    if(rows.some(e=>e.id.startsWith('auto:reward:'+transaction+':')))return {value:0};
    pruneRewardEvidence(now);
    const staged=[];creditsBefore=rewardCredits.map(x=>({...x}));
    if(spend&&consumeRewardCredit(spend,'text',now)){
     staged.push({...spend,id:'auto:reward:'+transaction+':spend',date:new Date(now).toISOString(),source:'auto'});
     addRewardCredit(spend,'response',now);
    }
    for(const r of combined.values()){
     const qty=consumeRewardCredit(r,'text',now);
     if(qty)staged.push({itemId:r.itemId,id:'auto:reward:'+transaction+':'+r.itemId,date:new Date(now).toISOString(),type:r.type,name:r.name,qty,bucks:0,source:'auto'});
     if(qty){addRewardCredit({...r,qty},'response',now);}
    }
    if(rows.length+staged.length>10000)throw Error('Inventory record limit reached.');
    return staged.length?{rows:rows.concat(staged),value:{items:staged.filter(r=>!isSpendMarker(r)).reduce((n,r)=>n+r.qty,0),spent:staged.reduce((n,r)=>n+r.bucks,0)}}:{value:0};
   }),count=>{
    if(!ledgerAccountMatches(owner))return;
    if(count){renderLedger();refreshAfterReward();message('Recorded '+(count.items?count.items+' confirmed Christmas Town item(s)':'')+(count.items&&count.spent?' and ':'')+(count.spent?count.spent+' Christmas Bucks spent':'')+'.');}
    recordedTransactions.set(transaction,now);
   },e=>{if(ledgerAccountMatches(owner)&&creditsBefore)rewardCredits=creditsBefore;reportInventoryStorage(e);});
  });
 }
 responseHandler=(args,responsePromise)=>{
  if(!active())return;
  const request={account:identityFromPage()?.id||'',token:rewardRun+':'+(++rewardSeq),body:{},dailyAt:Date.now()};
  try{if(typeof args[1]?.body==='string')request.body=JSON.parse(args[1].body)||{};}catch(_){}
  let requestUrl='';const first=args[0];
  requestUrl=typeof first==='string'?first:(first?.url||'');
  if(/q=openChest(?:&|$)/i.test(requestUrl))request.chestLabel=gameRoot()?.querySelector('.status-title')?.textContent||'';
  const submittedChest=/christmas_town\.php\?[^#]*\bq=openChest(?:&|$)/i.test(requestUrl)?captureNativeChestSubmission(readSubmittedChestDigits(args[1]?.body)||readSubmittedChestDigits(requestUrl.split('?')[1]||'')):null;
  if(/christmas_town\.php\?q=/.test(requestUrl)&&responsePromise&&typeof responsePromise.then==='function'){
   responsePromise.then(response=>{
    if(!active()||!response?.ok||typeof response.clone!=='function')return;
    // Clone before the native consumer reads its body, then yield to the
    // game's own response/render callback. Never await or change native fetch.
    let copy;try{copy=response.clone();}catch(_){return;}
    setTimeout(()=>{if(!active())return;copy.json().then(data=>{
     if(active()){
      if(submittedChest&&data?.status==='success')safeTask('Chest response',()=>markChestUnlocked(submittedChest));
      if(submittedChest&&submittedChest===nativePending){submittedChest.visibleFeedback=readChestResultFeedback(data);scheduleChestScan();}
      safeTask('Daily checklist response',()=>captureDailyResponse(requestUrl,data,request));
      safeTask('Minigame response',()=>acceptGameResponse(requestUrl,data,args[1]));
      safeTask('Owned ornament response',()=>captureOwnedOrnaments(data,request));
      safeTask('Owned currency response',()=>captureNativeCurrencies(data,request));
      if(!handledRewardResponses.has(response)){handledRewardResponses.add(response);safeTask('Inventory response',()=>capturePrizeResponse(requestUrl,data,request));}
     }
    }).catch(()=>{});},0);
   }).catch(()=>{});
  }
 };
 // Optional automatic, read-only reconciliation; key acceptance is explicit and account scoped.
 let logBusy=false,logSyncQueued=false,logRejectedAccount='',logRejectedKey='',pageLoadLogPending=true;
 const LOG_PAGE_DELAY=2000,LOG_LEASE=90*1000;
 function logPageVisible(){return active();}
 function tryPageLoadLogSync(){
  if(!pageLoadLogPending||!runtime.ready||!logPageVisible()||!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
  pageLoadLogPending=false;void maybeSyncLogs();
 }
 const logStatus=(s)=>{try{const el=$('log-progress');if(el)el.textContent=s;}catch(_){}};
 async function apiLogRequest(path,params,key,version=2,requestGuard=()=>{}){
  const legacy=version===1;
  if(legacy&&path!=='torn/')throw Error('Unsupported legacy API request.');
  if(!legacy&&!/^(?:key\/info|user\/log|torn\/(?:[0-9,]+\/)?items)$/.test(path))throw Error('Unsupported Torn API request.');
  const pda=isPDA||detectPDA(),base=new URL('https://api.torn.com/'+(legacy?'torn/':'v2/'+path));
  for(const [k,v] of Object.entries(params))base.searchParams.set(k,String(v));
  base.searchParams.set('comment','Christmas Town NorthStar');
  const decode=r=>{
   const status=Number(r?.status),raw=r?.responseText??r?.response;
   let data;try{data=typeof raw==='string'?JSON.parse(raw.replace(/^\uFEFF/,'')):raw;}catch(_){data=null;}
   if(status===429||Number(data?.error?.code)===5){try{localStorage.setItem('northstar-api-cooldown-v148',String(Date.now()+30*60000));}catch(_){}}
   if(data?.error){const error=Error('Torn API error '+Number(data.error.code)+'. Check key permissions and rate limits.');error.apiCode=Number(data.error.code);error.httpStatus=status;throw error;}
   if(!Number.isFinite(status)||status<200||status>=300||!data){const error=Error('Torn API request failed (HTTP '+status+').');error.httpStatus=status;throw error;}
   return data;
  };
  const request=async(auth,transport)=>{
   await requestGuard();
   const now=Date.now(),budgetKey='northstar-api-budget-v148';
   let budget=[];try{if(Number(localStorage.getItem('northstar-api-cooldown-v148'))>now)throw Object.assign(Error('Torn API cooldown is active.'),{syncCancelled:true});budget=JSON.parse(localStorage.getItem(budgetKey)||'[]');if(!Array.isArray(budget))budget=[];budget=budget.filter(t=>Number.isFinite(t)&&t>now-60000&&t<=now);if(budget.length>=30)throw Object.assign(Error('NorthStar local API budget reached. Retry after one minute.'),{syncCancelled:true});budget.push(now);localStorage.setItem(budgetKey,JSON.stringify(budget));}catch(e){throw Object.assign(Error(e?.message||'Could not reserve API budget.'),{syncCancelled:true});}

   const target=new URL(base.href),headers={Accept:'application/json'};
   if(auth==='query')target.searchParams.set('key',key);else headers.Authorization='ApiKey '+key;
   let timer;
   const pending=async()=>{
    if(transport==='PDA'){
     const get=typeof PDA_httpGet==='function'?PDA_httpGet:typeof pageWindow.PDA_httpGet==='function'?pageWindow.PDA_httpGet.bind(pageWindow):null;
     return decode(await (get?get(target.href,headers):pageWindow.flutter_inappwebview.callHandler('PDA_httpGet',target.href,headers)));
    }
    if(transport==='GM')return new Promise((resolve,reject)=>{
     GM_xmlhttpRequest({method:'GET',url:target.href,headers,anonymous:true,redirect:'error',timeout:16000,onload:r=>{try{if(r.finalUrl&&new URL(r.finalUrl).origin!=='https://api.torn.com')throw Error('Unexpected Torn API response origin.');resolve(decode(r));}catch(e){reject(e);}},onerror:()=>reject(Error('Torn API GM connection failed.')),ontimeout:()=>reject(Error('Torn API GM request timed out.')),onabort:()=>reject(Error('Torn API request cancelled.'))});
    });
    const r=await fetch(target.href,{headers,mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});return decode({status:r.status,responseText:await r.text()});
   };
   try{return await Promise.race([pending(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Torn API request timed out.')),18000);})]);}
   finally{clearTimeout(timer);}
  };
  const native=pda&&(typeof PDA_httpGet==='function'||typeof pageWindow.PDA_httpGet==='function'||pageWindow.flutter_inappwebview?.callHandler);
  const gm=typeof GM_xmlhttpRequest==='function';
  const preferred=native?'PDA':gm?'GM':'fetch',auth=legacy||!native?'query':'header';
  try{return await request(auth,preferred);}
  catch(e){
   // Do not retry actual Torn API errors or rate limits; exception: missing header key.
   const missingHeader=auth==='header'&&e?.apiCode===1;
   if(e?.syncCancelled||e?.httpStatus===429||(!missingHeader&&Number.isFinite(e?.apiCode)))throw e;
   // One alternate official request: desktop fetch avoids a rejected GM bridge,
   // PDA query authentication avoids a missing Authorization header.
   if(native&&!legacy)return request('query','PDA');
   if(preferred==='GM'&&typeof fetch==='function')return request('query','fetch');
   if(!legacy&&auth==='query'&&preferred==='GM')return request('header','GM');
   throw e;
  }
 }
 function readSavedLogKey(account){
  if(!accountValid(account)||identityFromPage()?.id!==account)return '';
  const key=readLocal(LOG_KEY_ROOT+account);
  return /^[a-z0-9]{16}$/i.test(key)?key:'';
 }
 function syncSavedLogKey(force=false){
  const account=identityFromPage()?.id||'',field=$('log-key'),status=$('log-key-state');
  if(!field||!status)return;
  const valid=account===accountId&&accountValid(account),id=valid?account:'';
  if(force||logKeyAccount!==id){field.value=id?readSavedLogKey(id):'';logKeyAccount=id;}
  $('log-save-key').disabled=!valid;$('log-forget-key').disabled=!valid;
  status.textContent=!valid?'Log in to a verified Torn account first.':readSavedLogKey(id)?'Key saved locally. Automatic log sync enabled.':'No saved key. Live tracking enabled; cached official prices only.';
 }
 function verifyLogKeyInfo(info,account,requireItems=false){
  if(String(info?.user?.id)!==account)throw Object.assign(Error('This API key does not belong to the logged-in Torn account.'),{keyRejected:true});
  if(!info?.selections?.user?.includes('log'))throw Object.assign(Error('The API key needs user log access.'),{keyRejected:true});
  if(requireItems&&!info?.selections?.torn?.includes('items'))throw Object.assign(Error('The API key needs torn → items access for official market values. Create a new custom key.'),{keyRejected:true});
  const permissions=info?.access?.log;
  if(permissions?.custom_permissions&&!permissions.available?.some(x=>Number(x.category_id)===210))throw Object.assign(Error('Allow the Christmas town log category on your custom key.'),{keyRejected:true});
 }
 async function saveLogKey(){
  const account=identityFromPage()?.id||'',field=$('log-key'),key=String(field.value||'').trim(),status=$('log-key-state');
  if(!accountValid(account)||account!==accountId||!/^[a-z0-9]{16}$/i.test(key)){status.textContent='Enter a valid key for your logged-in Torn account.';return;}
  const button=$('log-save-key');if(button.disabled)return;
  button.disabled=true;status.textContent='Checking key ownership and permissions…';
  try{
   const info=(await apiLogRequest('key/info',{},key)).info;
   if(identityFromPage()?.id!==account||accountId!==account||String(field.value||'').trim()!==key||!onRoute())return;
   verifyLogKeyInfo(info,account,true);
   const changed=readSavedLogKey(account)!==key;
   if(changed){logSyncEpoch++;activeLogLease?.wake?.();try{localStorage.removeItem('northstar-official-price-message-v5:'+account);localStorage.removeItem('northstar-official-price-attempt-v5:'+account);}catch(_){}}
   localStorage.setItem(LOG_KEY_ROOT+account,key);
   logRejectedAccount='';logRejectedKey='';
   field.value=key;syncSavedLogKey(false);syncHelperSlot();priceModeChanged();status.textContent='Key accepted. Automatic log sync, official item values and available artwork references enabled.';
   void maybeSyncLogs(changed,info);
   void maybeRefreshOfficialCatalog(info);
  }catch(e){if(identityFromPage()?.id===account&&accountId===account)status.textContent=String(e?.message||'Unable to save key.').split(key).join('[KEY]').replace(/https?:\/\/\S+/g,'[URL]').slice(0,180);}
  finally{if(identityFromPage()?.id===account&&accountId===account)button.disabled=false;}
 }
 function forgetLogKey(){
  const account=identityFromPage()?.id||'';
  if(!accountValid(account)||account!==accountId){syncSavedLogKey(true);return;}
  try{localStorage.removeItem(LOG_KEY_ROOT+account);logSyncEpoch++;activeLogLease?.wake?.();syncSavedLogKey(true);syncHelperSlot();priceModeChanged();$('log-key-state').textContent='Saved key removed from this browser.';logStatus('Automatic log sync off. Live reward tracking continues.');void maybeRefreshCatalog();}
  catch(_){$('log-key-state').textContent='Could not remove saved key; check browser storage.';}
 }
 function decemberBounds(year,now=Date.now()){
  if(!Number.isInteger(year)||year<2004||year>new Date(now).getUTCFullYear())return null;
  const from=Date.UTC(year,11,19,9,0,0)/1000,to=Math.min(Date.UTC(year,11,31,17,0,0)/1000,Math.floor(now/1000));
  return to>=from?{from,to}:null;
 }
 function decodeChristmasLog(log){
  const title=String(log.details?.title||'').trim().toLowerCase().replace(/\s+/g,' '),category=String(log.details?.category||'').trim().toLowerCase();
  if(category!=='christmas town'&&category!=='210')return {unsupported:true,rows:[]};
  const id=String(log.id||''),date=Number(log.timestamp);
  if(!/^[a-z0-9_-]{1,160}$/i.test(id)||!Number.isSafeInteger(date)||date<=0)return {unsupported:true,rows:[]};
  const d=log.data||{};
  // Category 210 includes separate reward, currency, cosmetic and outgoing
  // actions. Item IDs in non-reward logs must never become market-valued gains.
  const exact=title.replace(/^christmas town\s+/,'');
  if(exact==='find key'||exact==='key found'){
   const raw=[d.key_color,d.key_colour,d.keyColor,d.keyColour].filter(v=>v!==undefined&&v!==null);
   const colors=raw.map(v=>String(v).trim().toLowerCase().replace(/^golden$/,'gold')).filter(v=>/^(gold|silver|bronze)$/.test(v));
   const color=colors.length&&new Set(colors).size===1?colors[0]:'';
   const type=color?color[0].toUpperCase()+color.slice(1)+' key':'Unclassified key';
   return {rows:[],keyRows:[{id:'auto:log:'+id+':key',date:new Date(date*1000).toISOString(),itemId:'',name:'',type,qty:1,bucks:0,source:'auto'}]};
  }
  if(Number(log.details?.id)===8931||/(?:fail|lost|missed|unsuccessful|attempt|used key|key used|item (?:use|sell|send|spent)|purchase (?:failed|cancelled))/.test(title))return {rows:[]};
  const texts=[d.message,d.text,d.description,log.message,log.text,log.details?.description,log.details?.title].filter(x=>typeof x==='string');
  const claim=texts.map(christmasRewardClaim).find(Boolean);
  const costClaim=claim?.type==='Christmas Bucks purchase'?claim.bucks:undefined;
  const spendResult=cost=>cost.invalid?{unsupported:true,rows:[]}:cost.value>0?{rows:[],spendRows:[{...spendMarker(cost.value),id:'auto:log:'+id+':spend',date:new Date(date*1000).toISOString(),source:'auto'}]}:{rows:[]};
  if(/^(?:purchase ornaments?|ornaments? purchase|buy ornaments?|ornaments? bought)(?: \(legacy\))?$/.test(exact)){const cost=bucksCost(d,true,costClaim);return cost.known?spendResult(cost):{unsupported:true,rows:[]};}
  const nonGrant=['coupon receive','hat','money','ornament','pot deposit item'];
  const grant=['chest open (legacy)','coupon exchange','find item','items','purchase item','reward (legacy)'];
  if(nonGrant.includes(exact)||/\b(?:pot deposit|deposit.*pot|purchase ornaments?|ornaments? purchase|find keys?|keys? found|receive coupons?|coupons? received)\b/.test(exact))return {rows:[]};
  const supported=grant.includes(exact)||!!claim||/gift|chest|coupon|buck|santa|spin|wheel|present|item|find|found|pick|reward|prize/.test(title);
  const explicitTier=[d.chest_type,d.chestType,d.chest].find(v=>typeof v==='string'&&/^(?:bronze|silver|gold(?:en)?|combination|combo)$/i.test(v));
  const kind=claim?.type||rewardKind([title,explicitTier?explicitTier+' chest':'',d.chest_type,d.chestType,d.chest,d.source,d.game,d.gameType,d.minigame,d.type,d.activity,d.action,d.reward_type,d.rewardType].filter(v=>typeof v==='string').join(' '),/\bchest\b/.test(title)||/^(?:chest|openChest)$/i.test(String(d.minigame||''))?'Unclassified chest':/item|gift|find|found/.test(title)?'Mystery gift':'Other reward');
  const cost=kind==='Christmas Bucks purchase'?bucksCost(d,true,costClaim):{value:0};
  if(cost.invalid)return {unsupported:true,rows:[]};
  const rowMap=new Map();
  function add(item,qty){
   const itemId=String(item);qty=positiveRewardQty(qty);if(!/^\d{1,8}$/.test(itemId)||Number(itemId)<1||!qty)return false;
   const r=rewardItem('',itemId,qty,kind);if(!r)return false;
   const prev=rowMap.get(itemId);if(prev){prev.qty+=qty;if(!positiveRewardQty(prev.qty))return false;}else rowMap.set(itemId,r);return true;
  }
  // Quantity fields vary between legacy and newer reward logs. Never default
  // an explicitly present but malformed quantity to one.
  const qtyKeys=['quantity','qty','amount','count','item_quantity','item_amount','item_count','itemQuantity','itemAmount','itemCount'];
  let conflictingQty=false;
  const quantity=(v,strict=false)=>{
   if(!v||typeof v!=='object')return undefined;
   const values=qtyKeys.map(k=>v[k]).filter(x=>x!==undefined&&x!==null);
   if(strict&&values.length>1&&values.some(x=>String(x)!==String(values[0])))conflictingQty=true;
   return values[0];
  };
  const nonItem=v=>/^(?:money|cash|christmasbucks|coupons?|ornaments?|snowglobes?|keys?|hats?)$/i.test(String(v?.category||v?.type||'').replace(/\s+/g,''));
  const itemRef=v=>{const id=v?.item_id??v?.itemId??v?.item??v?.id??(v?.category==='tornItems'?v.type:undefined);return id&&typeof id==='object'?id.id??id.item_id??id.itemId:id;};
  const decodeField=v=>{
   if(typeof v==='string'&&/^[\s]*[\[{]/.test(v))try{return JSON.parse(v);}catch(_){return v;}
   return v;
  };
  const hasContent=v=>v!==undefined&&v!==null&&v!==''&&(!Array.isArray(v)||v.length>0)&&(typeof v!=='object'||Object.keys(v).length>0);
  const candidates=[d.items,d.received_items,d.reward_items,d.rewards,d.prizes,d.item,d.item_id,d.itemId,
   d.reward&&typeof d.reward==='object'?(d.reward.items??(itemRef(d.reward)!==undefined?d.reward:undefined)):undefined].map(decodeField);
  const raw=candidates.find(hasContent);
  let valid=true,parsedMessage=null,explicitNonItem=false;
  const amounts=d.quantities??d.amounts??d.counts??d.item_quantities??d.item_amounts??quantity(d);
  if(raw!==undefined&&raw!==null){
   if(Array.isArray(raw)){
    if(Array.isArray(amounts)&&amounts.length!==raw.length)valid=false;
    for(let i=0;i<raw.length;i++){
     const v=raw[i],separate=Array.isArray(amounts)?amounts[i]:raw.length===1?amounts:undefined;
     if(Array.isArray(v))valid=v.length===2&&add(v[0],v[1])&&valid;
     else if(v&&typeof v==='object'){
      if(nonItem(v)){explicitNonItem=true;continue;}
      valid=add(itemRef(v),quantity(v,true)??quantity(v.item,true)??separate??1)&&valid;
     }else valid=add(v,separate??(amounts===undefined||Array.isArray(amounts)?1:raw.length>1&&Number(amounts)===1?1:0))&&valid;
    }
   }else if(typeof raw==='object'){
    if(nonItem(raw))explicitNonItem=true;
    else if(itemRef(raw)!==undefined)valid=add(itemRef(raw),quantity(raw,true)??quantity(raw.item,true)??quantity(d)??1);
    else for(const [k,v] of Object.entries(raw))valid=add(k,typeof v==='object'?quantity(v,true):v)&&valid;
   }else valid=add(raw,quantity(d,true)??1);
  }else if(claim){parsedMessage=parseClaimItems(claim);if(parsedMessage===null)valid=false;else for(const r of parsedMessage)valid=add(r.itemId,r.qty)&&valid;}
  else if(typeof d.message==='string'){const rows=parseRewardText(d.message);for(const r of rows)if(r.itemId)valid=add(r.itemId,r.qty)&&valid;}
  if(claim&&raw!==undefined&&raw!==null){
   const textRows=parseClaimItems(claim);
   if(textRows!==null){
    if(textRows.length!==rowMap.size||textRows.some(r=>rowMap.get(r.itemId)?.qty!==r.qty))return {unsupported:true,rows:[]};
   }else if(!rowMap.size)return {unsupported:true,rows:[]};
  }
  if(conflictingQty||!valid||rowMap.size&&!supported)return {unsupported:true,rows:[]};
  if(!rowMap.size){
   if(kind==='Christmas Bucks purchase'&&cost.value>0&&(explicitNonItem||claim&&nonItemRewardText(claim.body)))return spendResult(cost);
   // Cash, currencies, ornament counts, keys, and activity-only entries are not item grants.
   const nonItemFields=['money','cash','christmas_bucks','christmasBucks','bucks','coupons','ornaments','snow_globes','snowglobes'].some(k=>Object.prototype.hasOwnProperty.call(d,k)&&d[k]!==null&&d[k]!==undefined);
   const nonItemTitle=/\b(?:ornaments?|snow\s*globes?|keys?)\b|(?:coupon|bucks?) (?:earn|find|receive|collect)|(?:earn|find|receive|collect) (?:coupon|bucks?)|game (?:start|play)|map (?:join|visit)|\bmovement\b/.test(title);
   if(parsedMessage!==null&&!parsedMessage.length||claim&&nonItemRewardText(claim.body)||explicitNonItem||nonItemTitle)return {rows:[]};
   // A coupon cost or Christmas Bucks spent is not proof that the reward was
   // non-item. Fail closed on grant-only titles so a partial scan cannot erase
   // existing confirmed pickups.
   if(['find item','purchase item','coupon exchange','chest open (legacy)'].includes(exact))return {unsupported:true,rows:[]};
   if(nonItemFields)return {rows:[]};
   if(supported||!title)return {unsupported:true,rows:[]};
   return {rows:[]};
  }
  const bucks=cost.value;
  let first=true;
  return {rows:[...rowMap.values()].sort((a,b)=>a.itemId.localeCompare(b.itemId,'en',{numeric:true})).map(r=>{const row={...r,id:'auto:log:'+id+':'+r.itemId,date:new Date(date*1000).toISOString(),source:'auto',bucks:first&&Number.isSafeInteger(bucks)&&bucks>=0&&bucks<=999999?bucks:0};first=false;return row;})};
 }
 // Reward-only audit: retain numeric item IDs and quantities, not arbitrary log text, user IDs or credentials.
 function logRewardDiagnostic(log,result){
  const keys=['items','received_items','reward_items','rewards','prizes','item','item_id','itemId','reward','quantity','qty','amount','count','item_quantity','item_amount','item_count','itemQuantity','itemAmount','itemCount','quantities','amounts','counts','item_quantities','item_amounts','minigame','game','gameType','chest_type','chestType','chest','type','source','activity','reward_type','rewardType','bucks','coupons','bucks_spent','christmas_bucks_spent','bucksSpent','christmasBucksSpent','christmas_bucks','christmasBucks','bucksCost','christmasBucksCost','bucks_cost','christmas_bucks_cost','ornament'];
  const nested=new Set([...keys,'id','type','category','name']);
  const safe=(v,depth=0)=>{
   if(depth>5)return '[depth limit]';
   if(typeof v==='number')return Number.isFinite(v)?v:null;
   if(typeof v==='string'){
    if(/^\d{1,9}$/.test(v))return v;
    if(/^[\s]*[\[{]/.test(v)){try{return safe(JSON.parse(v),depth+1);}catch(_){}}
    return (typeof dailyTask==='function'&&(dailyTask(v)||dailyGame(v)))?v.slice(0,80):/^(?:tornItems|items?|money|cash|christmasbucks|coupons?|ornaments?|keys?|hats?|bronze|silver|gold|combination|bronzeChest|silverChest|goldChest|combinationChest|santa|presentPick|spinTheWheel)$/i.test(v)?v:'[text omitted]';
   }
   if(Array.isArray(v))return v.slice(0,100).map(x=>safe(x,depth+1));
   if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v).slice(0,100))if(nested.has(k)||/^\d{1,8}$/.test(k))o[k]=safe(x,depth+1);return o;}
   return null;
  };
  const fields={};for(const k of keys)if(Object.prototype.hasOwnProperty.call(log.data||{},k))fields[k]=safe(log.data[k]);
  const title=String(log.details?.title||'').toLowerCase().replace(/[^a-z0-9 ()_-]/g,'').slice(0,100);
  return {ts:Number(log.timestamp),title,fields,rows:result.rows.map(r=>[String(r.itemId),r.qty]),bucks:result.rows.concat(result.spendRows||[]).reduce((n,r)=>n+r.bucks,0),unsupported:!!result.unsupported};
 }
 function logDiagnosticItemName(id){
  const name=typeof itemCatalog==='object'&&itemCatalog?String(itemCatalog[String(id)]?.name||'').replace(/[\r\n\t]+/g,' ').trim().slice(0,120):'';
  return (name&&name!=='Item #'+id?name:'Unknown item')+' (#'+id+')';
 }
 function rewardDiagnosticText(audit){
  if(!audit||!Array.isArray(audit.rewardDetails))return 'Open Inventory or refresh Christmas Town to scan. No extra API requests are made.';
  const stamp=t=>new Date(t*1000).toISOString().replace('T',' ').slice(0,19)+' TCT';
  const lines=['NorthStar reward log diagnostics','Scan: '+stamp(audit.from)+' to '+stamp(audit.to),'Unique logs: '+audit.logs+' | Counted units: '+audit.items+(audit.bucks!==undefined?' | Christmas Bucks spent: '+audit.bucks:''),'Only reward data is included; no API key or account ID.'];
  const totals=new Map();
  for(const r of audit.rewardDetails)for(const [id,qty] of r.rows)totals.set(String(id),(totals.get(String(id))||0)+Number(qty));
  lines.push('',audit.rewardDetailsTruncated?'Item totals (shown log entries only)':'Item totals (all shown reward logs)');
  for(const [id,qty] of [...totals].sort((a,b)=>logDiagnosticItemName(a[0]).localeCompare(logDiagnosticItemName(b[0]))))lines.push('  '+qty+'x '+logDiagnosticItemName(id));
  lines.push('','Individual rewards (newest first)');
  for(const [i,r] of audit.rewardDetails.entries()){
   lines.push((i+1)+'. '+stamp(r.ts)+' | '+r.title+' | '+r.rows.reduce((n,x)=>n+x[1],0)+' units'+(r.bucks?' | Christmas Bucks spent: '+r.bucks:'')+(r.unsupported?' | UNRECOGNISED':''),
     '  Counted: '+(r.rows.map(([id,qty])=>qty+'x '+logDiagnosticItemName(String(id))).join(', ')||'None'),'  Source fields: '+JSON.stringify(r.fields));
  }
  if(audit.rewardDetailsTruncated)lines.push('Diagnostic truncated after 500 reward logs. Counts still include every verified log.');
  if([...totals.keys()].some(id=>logDiagnosticItemName(id).startsWith('Unknown item (#')))lines.push('Unknown item names will fill in when the existing item catalog becomes available; numeric IDs remain visible.');
  return lines.join('\n');
 }
 // Refresh names for stored diagnostics without rescanning logs or requesting prices.
 function refreshLogDiagnosticNames(){
  try{
   if(!accountValid(accountId)||identityFromPage()?.id!==accountId)return;
   const detail=$('log-details');if(!detail)return;
   const audit=readLogSyncMeta(accountId).audit;
   if(!audit||!Array.isArray(audit.rewardDetails)||new Date(audit.from*1000).getUTCFullYear()!==selectedLogYear())return;
   const value=rewardDiagnosticText(audit);if(detail.value!==value)detail.value=value;
  }catch(_){}
 }
 function rebuildLogInventory(old,confirmed,from,to,confirmedKeys=null,confirmedSpend=null){
  const inWindow=e=>Date.parse(e.date)>=from*1000&&Date.parse(e.date)<=to*1000+999;
  const isKey=e=>!e.itemId&&!e.name&&/^(?:Bronze|Silver|Gold|Unclassified) key$/.test(e.type);
  const syncKeys=Array.isArray(confirmedKeys)&&confirmedKeys.length>0;
  const affected=e=>((e.itemId||e.name)||(syncKeys&&isKey(e))||(Array.isArray(confirmedSpend)&&isSpendMarker(e)))&&inWindow(e);
  const verified=new Map();
  for(const r of confirmed){
   if(!inWindow(r)||!r.itemId||!positiveRewardQty(r.qty)||!/^auto:log:/.test(r.id)||isOrnamentCount(r.name))return null;
   const prior=verified.get(r.id);
   if(prior){if(prior.itemId!==r.itemId||prior.qty!==r.qty||prior.date!==r.date||prior.type!==r.type||prior.bucks!==r.bucks)return null;continue;}
   const clean={...r};delete clean.removedQty;delete clean.removals;verified.set(r.id,clean);
  }
  if(syncKeys)for(const r of confirmedKeys){
   if(!isKey(r)||!inWindow(r)||r.qty!==1||!/^auto:log:[a-z0-9_-]+:key$/i.test(r.id))return null;
   const prior=verified.get(r.id);if(prior&&(prior.type!==r.type||prior.date!==r.date))return null;
   verified.set(r.id,{...r,bucks:0});
  }
  if(Array.isArray(confirmedSpend))for(const r of confirmedSpend){
   if(!isSpendMarker(r)||!inWindow(r)||r.qty!==1||!/^auto:log:[a-z0-9_-]+:spend$/i.test(r.id)||!Number.isSafeInteger(r.bucks)||r.bucks>999999)return null;
   const prior=verified.get(r.id);if(prior&&(prior.bucks!==r.bucks||prior.date!==r.date))return null;
   verified.set(r.id,{...r});
  }
  const retained=[],seen=new Set(verified.keys());
  for(const r of old){if(affected(r)||isOrnamentCount(r.name)||seen.has(r.id))continue;seen.add(r.id);const clean={...r};delete clean.removedQty;delete clean.removals;retained.push(clean);}
  const replaced=old.filter(affected),newRows=[...verified.values()];
  const combined=retained.concat(newRows);if(combined.length>10000)return null;
  const total=newRows.filter(r=>!isKey(r)&&!isSpendMarker(r)).reduce((n,r)=>n+r.qty,0);
  return {entries:combined,previous:replaced.filter(r=>!isKey(r)&&!isSpendMarker(r)).reduce((n,r)=>n+r.qty,0),confirmed:total,net:total};
 }
 function priceModeChanged(){
  catalogError='';refreshCatalogFromLocal();renderLedger();catalogStatus();
  // Saving and forgetting a key invoke the appropriate independent price scheduler.
 }
 function officialImageReference(raw,id){
  if(raw&&typeof raw==='object')raw=raw.url||raw.src||raw.image_url;
  if(typeof raw!=='string'||raw.length>2048)return '';
  try{const u=new URL(raw,'https://www.torn.com/');if(u.protocol!=='https:'||!['www.torn.com','torn.com','staticfiles.torn.com'].includes(u.hostname)||u.username||u.password||u.port)return '';const m=u.pathname.match(/^\/images\/items\/(\d{1,8})\/[a-z0-9_.-]+\.(?:png|jpe?g|webp|gif)$/i);return m&&m[1]===String(id)?u.origin+u.pathname:'';}catch(_){return '';}
 }
 function mergeOfficialRows(first,second){
  const result={...first};for(const [id,row] of Object.entries(second)){const previous=result[id];result[id]={...previous,...row,image:row.image||previous?.image||''};}return result;
 }
 function officialPriceRows(payload,ids,now){
  if(!payload?.items||typeof payload.items!=='object')return {};
  const rows=Array.isArray(payload.items)?payload.items:Object.entries(payload.items).map(([id,r])=>({...r,id:r?.id??id}));
  const selected=ids?new Set(ids.map(String)):null,items={};
  for(const r of rows){
   const id=String(r?.id??''),name=String(r?.name||'').trim();
   if(!/^\d{1,8}$/.test(id)||Number(id)<=0||(selected&&!selected.has(id))||!name)continue;
   // Official v2 TornItem.value.market_price; legacy API shapes accepted for compatibility.
   const raw=r?.value?.market_price??r?.value?.market_value??r?.market_price??r?.market?.value??r?.market?.market_value??r?.market_value;
   if(raw===null||raw===undefined||raw===''||typeof raw==='boolean')continue;
   const value=Number(raw);if(Number.isSafeInteger(value)&&value>=0)items[id]={name:name.slice(0,120),value,at:now,image:officialImageReference(r.image??r.image_url??r.imageUrl??r.images?.medium,id)};
  }
  return items;
 }
 function officialCache(){
  try{const stored=JSON.parse(readLocal(directCatalogKey)||'null');return officialSessionCatalog&&(!stored||officialSessionCatalog.fetchedAt>=stored.fetchedAt)?officialSessionCatalog:stored;}catch(_){return officialSessionCatalog;}
 }
 function officialWanted(){
  const ids=new Set(),names=new Set();
  for(const r of ledger){if(!(r.name||r.itemId)||r.qty<=0)continue;const id=catalogItemId(r.name,r.itemId);if(/^\d{1,8}$/.test(id)&&Number(id)>0)ids.add(id);else if(r.name)names.add(String(r.name).trim().toLowerCase());}
  return {ids:[...ids],names:[...names]};
 }
 function officialCatalogDue(now=Date.now()){
  const c=officialCache(),wanted=officialWanted();
  if(!c||c.schema!==5||!c.items||!Object.keys(c.items).length||!Number.isFinite(c.fetchedAt)||c.fetchedAt>now||now-c.fetchedAt>=15*60*1000)return true;
  const checked=new Set(c.checkedIds||[]),checkedNames=new Set(c.checkedNames||[]);
  return wanted.ids.some(id=>!Object.prototype.hasOwnProperty.call(c.items,id)&&!checked.has(id))||wanted.names.some(n=>!checkedNames.has(n));
 }
 function officialPriceError(e,key){
  return ('Official prices: '+String(e?.message||'lookup unavailable')).split(key).join('[KEY]').replace(/https?:\/\/\S+/g,'[URL]').slice(0,220);
 }
 function priceRateLimited(e){return [5,8,14].includes(e?.apiCode)||e?.httpStatus===429;}
 async function refreshOfficialRewardPrices(info,key,guard){
  if(!officialCatalogDue())return;
  guard();
  const wanted=officialWanted();let result={},source='v2 IDs',firstError=null;const old=officialCache();
  if(!wanted.ids.length&&!wanted.names.length)return;
  // Query real item IDs directly; the response is small and independent of log paging.
  if(wanted.ids.length){
   try{
    for(let i=0;i<Math.min(wanted.ids.length,100);i+=25){
     const ids=wanted.ids.slice(i,i+25);guard();
     const data=await apiLogRequest('torn/'+ids.join(',')+'/items',{},key,2,guard);guard();
     Object.assign(result,officialPriceRows(data,ids,Date.now()));
    }
   }catch(e){guard();if(priceRateLimited(e))throw e;firstError=e;}
  }
  // A full catalog resolves name-only rewards and supplements any missing IDs.
  if(wanted.names.length||wanted.ids.some(id=>!result[id])||firstError){
   try{guard();const data=await apiLogRequest('torn/items',{cat:'All'},key,2,guard);guard();
    const full=officialPriceRows(data,null,Date.now());if(!Object.keys(full).length)throw Error('Torn v2 returned no usable item values.');
    result=mergeOfficialRows(full,result);source='v2 IDs + catalog';
   }catch(e){guard();if(priceRateLimited(e))throw e;firstError=e;}
  }
  const matchedNames=()=>new Set(Object.values(result).map(r=>String(r.name).trim().toLowerCase()));
  if(wanted.ids.some(id=>!result[id])||wanted.names.some(n=>!matchedNames().has(n))||!Object.keys(result).length){
   try{guard();const data=await apiLogRequest('torn/',{selections:'items'},key,1,guard);guard();
    const fallback=officialPriceRows(data,null,Date.now());if(!Object.keys(fallback).length)throw Error('Torn v1 returned no usable market values.');
    source=Object.keys(result).length?'v2 + v1':'v1';result=mergeOfficialRows(fallback,result);
   }catch(e){guard();if(priceRateLimited(e)||!Object.keys(result).length)throw e;firstError=e;}
  }
  guard();
  const covered=wanted.ids.filter(id=>result[id]).length+wanted.names.filter(n=>matchedNames().has(n)).length;
  if(!covered)throw Error('Torn returned no market values for the '+(wanted.ids.length+wanted.names.length)+' collected item types.');
  const merged=mergeOfficialRows(old?.items||{},result);
  officialSessionCatalog={schema:5,source,items:merged,checkedIds:wanted.ids,checkedNames:wanted.names,fetchedAt:Date.now()};
  try{localStorage.setItem(directCatalogKey,JSON.stringify(officialSessionCatalog));}catch(_){}
  catalogError='';refreshCatalogFromLocal();renderLedger();catalogStatus();
 }
 async function maybeRefreshOfficialCatalog(acceptedInfo=null){
  const account=accountId,key=readSavedLogKey(account);
  if(!key||officialBusy||!pricePageActive()||identityFromPage()?.id!==account)return;
  const now=Date.now(),attemptKey='northstar-official-price-attempt-v5:'+account,messageKey='northstar-official-price-message-v5:'+account;
  if(!officialCatalogDue(now)||Number(readLocal(attemptKey))>now)return;
  const meta=readLogSyncMeta(account);if(Number(meta.rateUntil)>now){catalogError='Torn API rate limit; waiting before retry';catalogStatus();return;}
  if(!ledger.some(r=>(r.name||r.itemId)&&r.qty>0))return;
  try{localStorage.setItem(attemptKey,String(now+retryInterval));}catch(_){catalogError='Price retry storage unavailable';catalogStatus();return;}
  officialBusy=true;catalogError='';catalogStatus();
  const epoch=logSyncEpoch,guard=()=>{if(!onRoute()||document.hidden||identityFromPage()?.id!==account||accountId!==account||readSavedLogKey(account)!==key||logSyncEpoch!==epoch)throw Error('Price lookup paused.');};
  try{
   guard();
   // The saved key was already verified on Save Key. The items endpoint is public-data only;
   // do not make it depend on a new key/info or log scan request every time.
   await refreshOfficialRewardPrices(acceptedInfo,key,guard);
   guard();try{localStorage.removeItem(messageKey);localStorage.setItem(attemptKey,String(Date.now()+10000));}catch(_){}
  }catch(e){
   if(accountId===account&&readSavedLogKey(account)===key&&logSyncEpoch===epoch){
    catalogError=officialPriceError(e,key);try{localStorage.setItem(messageKey,catalogError);}catch(_){}
    if(priceRateLimited(e))try{const until=Date.now()+30*60*1000;localStorage.setItem(attemptKey,String(until));const m=readLogSyncMeta(account);localStorage.setItem(LOG_SYNC_ROOT+account,JSON.stringify({...m,rateUntil:Math.max(Number(m.rateUntil)||0,until),rateSource:'Official item prices'}));}catch(_){}
   }
  }finally{officialBusy=false;catalogStatus();}
 }
 function readLogSyncMeta(account){
  try{const m=JSON.parse(readLocal(LOG_SYNC_ROOT+account)||'{}');return m&&typeof m==='object'?m:{};}catch(_){return {};}
 }
 // Retire the previous periodic schedule. Preserve real rate limits, verified data and active request leases.
 function recoverLogSchedule(account,meta,now){
  if(meta.scheduleVersion===4&&!Object.prototype.hasOwnProperty.call(meta,'nextAt'))return meta;
  const recovered={...meta,scheduleVersion:4};delete recovered.nextAt;delete recovered.recovery;
  try{localStorage.setItem(LOG_SYNC_ROOT+account,JSON.stringify(recovered));}catch(_){return meta;}
  return recovered;
 }
 function logSyncSummary(text){try{const el=$('log-summary-state');if(el)el.textContent=text;}catch(_){}}
 function renderLogAudit(meta){
  const node=$('log-audit');if(!node)return;
  const stamp=t=>Number.isFinite(Number(t))&&Number(t)>0?new Date(Number(t)*1000).toISOString().replace('T',' ').slice(0,19)+' TCT':'Not yet';
  const selected=selectedLogYear(),audit=meta?.audit&&new Date(meta.audit.from*1000).getUTCFullYear()===selected?meta.audit:null,attempt=meta?.attempt&&(meta.attempt.year??(meta.audit?new Date(meta.audit.from*1000).getUTCFullYear():new Date(meta.attempt.at).getUTCFullYear()))===selected?meta.attempt:null;
  const lines=[];
  if(Number(meta?.through)>0&&new Date(meta.through*1000).getUTCFullYear()===selected)lines.push('Last verified through: '+stamp(meta.through));
  if(meta?.recovery)lines.push(meta.recovery);
  if(Number(meta?.rateUntil)>Date.now())lines.push('Torn API rate cooldown until '+stamp(meta.rateUntil/1000)+(meta.rateSource?' ('+meta.rateSource+')':''));
  if(attempt){lines.push('Last attempt: '+stamp(attempt.at/1000)+' · '+attempt.phase+' · '+(attempt.pages||0)+' page(s)'+(attempt.logRequests!==undefined?' · '+attempt.logRequests+' log request(s)':'')+(attempt.previousPhase?' · stopped at '+attempt.previousPhase:''));if(attempt.error)lines.push(attempt.error);}
  if(audit&&Array.isArray(audit.types)){
   lines.push((audit.complete?(attempt?.phase==='Failed or interrupted'?'Logs read; inventory not committed':'Completed'):'Incomplete')+' scan: '+stamp(audit.from)+' to '+stamp(audit.to),audit.logs+' unique logs · '+audit.items+' item units'+(audit.bucks!==undefined?' · '+audit.bucks+' Christmas Bucks spent':''));
   for(const t of audit.types)lines.push(t.title+': '+t.logs+' logs, '+t.qty+' item units'+(t.bucks?' · '+t.bucks+' Bucks spent':'')+(t.unknown?' ('+t.unknown+' unrecognised)':'')+(t.fields?' · fields: '+t.fields:''));
  }else lines.push('No completed log breakdown yet.');
  node.textContent=lines.join('\n');
  const detail=$('log-details');if(detail){const value=rewardDiagnosticText(audit);if(detail.value!==value)detail.value=value;}
 }
 function interruptedLogMeta(meta,reason){
  if(meta.dailyRefresh){const updated={...meta,token:'',leaseUntil:0};delete updated.dailyRefresh;return updated;}
  const updated={...meta,token:'',leaseUntil:0,lastError:reason,attempt:{...(meta.attempt||{}),at:meta.attempt?.at||Date.now(),previousPhase:meta.attempt?.phase==='Interrupted'?meta.attempt?.previousPhase:meta.attempt?.phase,phase:'Interrupted',error:reason}};
  delete updated.nextAt;return updated;
 }
 function releaseLogLease(){
  const owner=activeLogLease;if(!owner)return;
  try{const m=readLogSyncMeta(owner.account);if(m.token===owner.token)localStorage.setItem(LOG_SYNC_ROOT+owner.account,JSON.stringify(interruptedLogMeta(m,'Log scan interrupted by page navigation or reload. Inventory unchanged.')));}catch(_){}
 }
 function syncDropdownPreference(){
  const section=$('log-refresh');section.open=readLocal(LOG_DROPDOWN_KEY)!=='closed';
  section.addEventListener('toggle',()=>{try{localStorage.setItem(LOG_DROPDOWN_KEY,section.open?'open':'closed');}catch(_){}});
 }
 function autoLogError(e){return !!e?.keyRejected||[1,2,10,13,16,18].includes(e?.apiCode);}
 async function maybeSyncLogs(force=false,acceptedInfo=null){
  // Called only by an explicit Inventory opening, initial page load or Save Key. No periodic scan.
  if(logBusy){if(force){logSyncQueued=true;activeLogLease?.wake?.();}return;}
  const scanTime=Date.now(),year=selectedLogYear(),account=identityFromPage()?.id||'',bounds=decemberBounds(year,scanTime);
  $('log-from').value=String(year);
  if(!accountValid(account)||account!==accountId){renderLogAudit(null);logSyncSummary('Waiting for account');return;}
  const key=readSavedLogKey(account);
  if(!key){renderLogAudit(null);logSyncSummary('Live tracking only');logStatus('No API key needed for live tracking; fresh official prices require a saved key.');return;}
  if(logRejectedAccount===account&&logRejectedKey===key){logSyncSummary('Key rejected');return;}
  if(!bounds){logSyncSummary('Outside event');logStatus('The selected event scan starts December 19 at 09:00 TCT.');return;}
  if(!logPageVisible()){logSyncSummary('Open Inventory on a visible Christmas Town page to sync');return;}
  let meta=readLogSyncMeta(account);const end=Date.UTC(year,11,31,17)/1000;
  if(meta.token&&Number(meta.leaseUntil)>scanTime){renderLogAudit(meta);logSyncSummary('Sync in progress');logStatus('A log scan is already running on this browser.');return;}
  if(meta.token){meta=interruptedLogMeta(meta,'Previous log scan did not finish. Inventory unchanged.');try{localStorage.setItem(LOG_SYNC_ROOT+account,JSON.stringify(meta));}catch(_){}}
  meta=recoverLogSchedule(account,meta,scanTime);

  renderLogAudit(meta);
  if(Number(meta.rateUntil)>scanTime){logSyncSummary('Torn API rate cooldown');logStatus('Torn API rate cooldown until '+new Date(Number(meta.rateUntil)).toLocaleString()+'. Reopen Inventory or refresh the page after the cooldown. Last verified inventory retained.');return;}
  const token=String(scanTime)+':'+Math.random().toString(36).slice(2),epoch=logSyncEpoch;
  const lease={...meta,scheduleVersion:4,token,leaseUntil:scanTime+LOG_LEASE,attempt:{at:scanTime,year,phase:'Starting',pages:0,logRequests:0,error:''}};
  try{if(!writeLogSyncMeta(account,lease))throw Error('Storage unavailable');if(readLogSyncMeta(account).token!==token)return;}
  catch(_){logSyncSummary('Storage unavailable');logStatus('Automatic sync needs browser storage. Live tracking continues.');return;}
  logBusy=true;activeLogLease={account,token};
  let outcome={attempt:lease.attempt},pages=0,logRequests=0;
  const guard=()=>{
   const stop=reason=>{throw Object.assign(Error(reason+' Inventory unchanged.'),{syncCancelled:true});};
   if(!onRoute())stop('Christmas Town was left.');
   if(identityFromPage()?.id!==account||accountId!==account)stop('The active Torn account changed or could not be verified.');
   if(selectedLogYear()!==year)stop('The selected event year changed.');
   if(logSyncEpoch!==epoch||readSavedLogKey(account)!==key)stop('The saved key or inventory changed.');
   const m=readLogSyncMeta(account);
   if(m.token!==token)stop('This scan no longer owns its browser lock.');
   // A suspended WebView can outlive the lease. Renew only our exact token.
   if(Number(m.leaseUntil)<=Date.now()+10000){
    try{localStorage.setItem(LOG_SYNC_ROOT+account,JSON.stringify({...m,leaseUntil:Date.now()+LOG_LEASE}));}
    catch(_){stop('Browser storage is unavailable.');}
    if(readLogSyncMeta(account).token!==token)stop('Another scan took ownership.');
   }
  };
  const requestGuard=async()=>{
   guard();
   if(logPageVisible())return;
   checkpoint('Waiting for visible Christmas Town page');
   logSyncSummary('Waiting for visible page');
   logStatus('Scan will resume when Christmas Town is visible again. No requests are sent while hidden.');
   await new Promise((resolve,reject)=>{
    let done=false;
    const finish=(error)=>{
     if(done)return;done=true;
     document.removeEventListener?.('visibilitychange',wake);
     for(const type of ['pageshow','pagehide','storage','popstate','hashchange'])window.removeEventListener?.(type,wake);
     if(activeLogLease?.token===token)delete activeLogLease.wake;
     if(error)reject(error);else resolve();
    };
    const wake=()=>{try{guard();if(logPageVisible())finish();}catch(e){finish(e);}};
    activeLogLease.wake=wake;
    document.addEventListener('visibilitychange',wake);
    for(const type of ['pageshow','pagehide','storage','popstate','hashchange'])window.addEventListener(type,wake);
    wake();
   });
   guard();if(!logPageVisible())return requestGuard();logSyncSummary('Syncing…');
  };
  const checkpoint=(phase,error='')=>{
   outcome.attempt={at:scanTime,year,phase,pages,logRequests,error};
   try{const m=readLogSyncMeta(account);if(m.token===token)writeLogSyncMeta(account,{...m,leaseUntil:Date.now()+LOG_LEASE,attempt:outcome.attempt,...(outcome.audit?{audit:compactLogAudit({audit:outcome.audit}).audit}:{})});}catch(_){}
   try{if(identityFromPage()?.id===account&&accountId===account)renderLogAudit({...readLogSyncMeta(account),...outcome});}catch(_){}
  };
  try{
   try{logSyncSummary('Syncing…');renderLogAudit(lease);}catch(_){}
   await requestGuard();checkpoint('Requesting key verification');logStatus('Verifying API key ownership and permissions…');
   const info=acceptedInfo||(await apiLogRequest('key/info',{},key,2,requestGuard)).info;guard();verifyLogKeyInfo(info,account);
   checkpoint('Key verified');guard();
   const dailyEnabled=typeof townPrefs!=='undefined'&&townPrefs.dailyChecklist;
   if(dailyEnabled){
    startDailyLogAudit(account,scanTime);
    if(year!==new Date(scanTime).getUTCFullYear()){
     const todayFrom=Math.floor(Date.parse(dailyDay(scanTime)+'T00:00:00Z')/1000),todayTo=Math.floor(scanTime/1000),dailyCursors=new Set();let dailyCursor='';
     for(let page=0;page<60;page++){
      await requestGuard();logRequests++;checkpoint('Checking today TCT checklist');logStatus('Checking today TCT Christmas Town rewards…');
      const params={cat:210,limit:100,from:todayFrom,timestamp:Math.floor(Date.now()/1000)};if(dailyCursor)params.nanostamp=dailyCursor;else params.to=todayTo;
      const response=await apiLogRequest('user/log',params,key,2,requestGuard);guard();
      if(!Array.isArray(response.log))throw Error('Unexpected daily log format.');
      consumeDailyLogPage(account,response.log,scanTime);
      if(!response._metadata?.links||!Object.hasOwn(response._metadata.links,'prev'))throw Error('Missing daily log pagination metadata.');
      if(!response._metadata.links.prev){finishDailyLogAudit(account,scanTime);break;}
      const next=String(response._metadata.nanostamp||'');
      if(!response.log.length||!/^\d{1,30}$/.test(next)||dailyCursors.has(next))throw Error('Daily log pagination incomplete.');
      dailyCursors.add(next);dailyCursor=next;await new Promise(resolve=>setTimeout(resolve,LOG_PAGE_DELAY));
     }
    }
   }

   const found=new Map(),foundKeys=new Map(),foundSpend=new Map(),unknown=new Set(),cursors=new Set(),seenLogs=new Map(),byType=new Map(),rewardDetails=[];let rewardDetailsTruncated=false;let cursor='',complete=false;
   for(let page=0;page<60;page++){
    await requestGuard();logRequests++;checkpoint('Requesting page '+(page+1));logStatus('Scanning '+year+' Dec 19 09:00–Dec 31 17:00 TCT logs · page '+(page+1)+'…');
    const params={cat:210,limit:100,from:bounds.from,timestamp:Math.floor(Date.now()/1000)};if(cursor)params.nanostamp=cursor;else params.to=bounds.to;
    const response=await apiLogRequest('user/log',params,key,2,requestGuard);guard();pages++;
    if(!Array.isArray(response.log))throw Error('Unexpected Torn API log format.');
    if(dailyEnabled&&year===new Date(scanTime).getUTCFullYear())consumeDailyLogPage(account,response.log,scanTime);
    for(const log of response.log){
     if(!log||typeof log!=='object')throw Error('Malformed log record. Inventory unchanged.');
     const ts=Number(log.timestamp);if(!Number.isSafeInteger(ts)||ts<=0)throw Error('Malformed log timestamp. Inventory unchanged.');if(ts<bounds.from||ts>bounds.to||new Date(ts*1000).getUTCFullYear()!==year)continue;
     const result=decodeChristmasLog(log);if(result.unsupported)unknown.add(String(log.details?.title||'Unrecognised log').slice(0,100));
     const fingerprint=JSON.stringify([ts,log.details?.id,log.details?.title,result.rows.concat(result.keyRows||[],result.spendRows||[]).map(r=>[r.id,r.qty,r.type,r.bucks])]);
     if(seenLogs.has(String(log.id))&&seenLogs.get(String(log.id))!==fingerprint)throw Error('Conflicting duplicate log ID. Inventory unchanged.');
     if(!seenLogs.has(String(log.id))){
      const title=String(log.details?.title||'Unknown').slice(0,100),t=byType.get(title)||{title,logs:0,qty:0,unknown:0,fields:''};
      t.logs++;t.qty+=result.rows.reduce((n,r)=>n+r.qty,0);t.bucks=(t.bucks||0)+result.rows.concat(result.spendRows||[]).reduce((n,r)=>n+r.bucks,0);if(result.unsupported)t.unknown++;
      if(result.unsupported||!result.rows.length){const keys=Object.keys(log.data||{}).filter(k=>/^[a-zA-Z_][a-zA-Z0-9_]{0,40}$/.test(k)).slice(0,20).join(', ');if(keys)t.fields=keys;}
      byType.set(title,t);
      if(result.rows.length||result.spendRows?.length||result.unsupported){if(rewardDetails.length<500)rewardDetails.push(logRewardDiagnostic(log,result));else rewardDetailsTruncated=true;}
     }
     seenLogs.set(String(log.id),fingerprint);for(const r of result.rows)found.set(r.id,r);for(const r of result.keyRows||[])foundKeys.set(r.id,r);for(const r of result.spendRows||[])foundSpend.set(r.id,r);
    }
    outcome.audit={complete:false,from:bounds.from,to:bounds.to,logs:seenLogs.size,items:[...found.values()].reduce((n,r)=>n+r.qty,0),bucks:[...found.values(),...foundSpend.values()].reduce((n,r)=>n+r.bucks,0),types:[...byType.values()].slice(0,100)};checkpoint('Read page '+pages);
    if(!response._metadata?.links||!Object.prototype.hasOwnProperty.call(response._metadata.links,'prev'))throw Error('Missing pagination metadata. Inventory unchanged.');
    if(!response._metadata.links.prev){complete=true;if(dailyEnabled&&year===new Date(scanTime).getUTCFullYear())finishDailyLogAudit(account,scanTime);break;}
    if(!response.log.length)throw Error('Empty page with a remaining cursor. Inventory unchanged.');
    const next=String(response._metadata.nanostamp||'');
    if(!/^\d{1,30}$/.test(next)||cursors.has(next))throw Error('Pagination cursor missing or repeated. No inventory changes made.');
    cursors.add(next);cursor=next;await new Promise(resolve=>setTimeout(resolve,LOG_PAGE_DELAY));
   }
   outcome.audit={complete:complete&&!unknown.size,from:bounds.from,to:bounds.to,logs:seenLogs.size,items:[...found.values()].reduce((n,r)=>n+r.qty,0),bucks:[...found.values(),...foundSpend.values()].reduce((n,r)=>n+r.bucks,0),types:[...byType.values()].slice(0,100),rewardDetails,rewardDetailsTruncated};
   checkpoint('Validating complete scan'); // persist incomplete scan too
   if(!complete)throw Error('Scan limit reached; inventory unchanged.');if(unknown.size)throw Error('Unrecognised reward logs: '+[...unknown].slice(0,5).join('; ')+'. Inventory unchanged.');
   if(year<new Date(scanTime).getUTCFullYear()&&!seenLogs.size)throw Error('No logs returned for '+year+'. Torn may not make this period available. Saved history retained.');
   await requestGuard();guard();
   const result=await inventoryAccess(account,rows=>{
    guard();const rebuilt=rebuildLogInventory(rows,[...found.values()],bounds.from,bounds.to,[...foundKeys.values()],[...foundSpend.values()]);
    if(!rebuilt)throw Error('The rebuild exceeds storage limits. Inventory unchanged.');
    return {rows:rebuilt.entries,value:rebuilt};
   });
   if(ledgerAccountMatches(account))for(const [k,v] of pendingRewards)if(v.at<=bounds.to*1000+999)pendingRewards.delete(k);
   outcome={...outcome,lastError:'',logDecoder:5,lastSuccess:Date.now(),through:bounds.to,finalYear:bounds.to===end&&scanTime>=end*1000+60000?year:0};
   checkpoint('Completed');if(!ledgerAccountMatches(account)||selectedLogYear()!==year)return;renderLedger();void maybeRefreshCatalog();logSyncSummary('Synced');logStatus('Updated '+year+' from '+seenLogs.size+' Christmas Town logs: '+result.confirmed+' confirmed items. Reopen Inventory or refresh the page to check again.');


  }catch(e){
   const error=String(e?.message||'Log sync failed.').split(key).join('[KEY]').replace(/https?:\/\/\S+/g,'[URL]').slice(0,350);
   outcome.lastError=error;checkpoint('Failed or interrupted',error);
   if([5,8,14].includes(e?.apiCode)||e?.httpStatus===429){outcome.rateUntil=Date.now()+30*60*1000;outcome.rateSource='Christmas Town logs';}
   if(identityFromPage()?.id===account&&accountId===account&&readSavedLogKey(account)===key&&logSyncEpoch===epoch){
    if(autoLogError(e)){logRejectedAccount=account;logRejectedKey=key;try{localStorage.removeItem(LOG_KEY_ROOT+account);}catch(_){}logSyncEpoch++;activeLogLease?.wake?.();syncSavedLogKey(true);priceModeChanged();logSyncSummary('Key rejected');logStatus('Saved key rejected; automatic sync stopped. Save a valid key. Live tracking continues.');}
    else{logSyncSummary(outcome.rateUntil?'Torn API rate cooldown':e?.syncCancelled?'Scan cancelled':'Scan incomplete');logStatus(error+(outcome.rateUntil?' Retry by reopening Inventory after '+new Date(outcome.rateUntil).toLocaleString()+'.':' Reopen Inventory or refresh the page to try again.'));}
   }
  }finally{
   try{const m=readLogSyncMeta(account);if(m.token===token)writeLogSyncMeta(account,{...m,...outcome,leaseUntil:0,token:'',rateUntil:Math.max(Number(outcome.rateUntil)||0,Number(m.rateUntil)||0)});}catch(_){}
   activeLogLease=null;logBusy=false;if(logSyncQueued){logSyncQueued=false;void maybeSyncLogs(true);}
  }
 }
 // A manual checklist refresh reads today's category-210 activity only.
 // Share the normal log lease, transport, key checks and API budgets without
 // resetting or rebuilding the inventory or changing its selected year.
 async function refreshDailyChecklistLogs(){
  const owner=dailyOwner(),key=owner&&readSavedLogKey(owner),at=Date.now(),day=dailyDay(at),epoch=logSyncEpoch;
  if(!owner||!key||!townPrefs.dailyChecklist||!logPageVisible())return 'Open Christmas Town with a saved key to refresh.';
  if(logBusy)return 'A log scan is already running. The checklist will update when results arrive.';
  let meta=readLogSyncMeta(owner);
  if(meta.token&&Number(meta.leaseUntil)>at)return 'A log scan is already running. Try again when it finishes.';
  if(meta.token)meta=interruptedLogMeta(meta,'Previous log scan did not finish. Inventory unchanged.');
  if(Number(meta.rateUntil)>at)return 'Torn API cooldown is active. Try again later.';
  const token=String(at)+':daily:'+Math.random().toString(36).slice(2);
  if(!writeLogSyncMeta(owner,{...meta,token,leaseUntil:at+LOG_LEASE,dailyRefresh:true})||readLogSyncMeta(owner).token!==token)return 'Could not reserve log sync. Try again.';
  logBusy=true;activeLogLease={account:owner,token};let rateUntil=0;
  const guard=()=>{
   if(!logPageVisible()||dailyOwner()!==owner||readSavedLogKey(owner)!==key||logSyncEpoch!==epoch||dailyDay()!==day||!townPrefs.dailyChecklist)throw Error('Checklist refresh paused. Try again on the visible page.');
   const m=readLogSyncMeta(owner);if(m.token!==token)throw Error('Another log scan took ownership. Try again.');
   if(Number(m.leaseUntil)<=Date.now()+10000&&(!writeLogSyncMeta(owner,{...m,leaseUntil:Date.now()+LOG_LEASE})||readLogSyncMeta(owner).token!==token))throw Error('Could not renew log sync. Try again.');
  };
  try{
   guard();const info=(await apiLogRequest('key/info',{},key,2,guard)).info;guard();verifyLogKeyInfo(info,owner);
   startDailyLogAudit(owner,at);
   const from=Math.floor(Date.parse(day+'T00:00:00Z')/1000),to=Math.floor(at/1000),cursors=new Set();let cursor='';
   for(let page=0;page<60;page++){
    guard();const params={cat:210,limit:100,from,timestamp:Math.floor(Date.now()/1000)};if(cursor)params.nanostamp=cursor;else params.to=to;
    const response=await apiLogRequest('user/log',params,key,2,guard);guard();
    if(!Array.isArray(response.log))throw Error('Unexpected daily log format.');
    consumeDailyLogPage(owner,response.log,at);syncHelperSlot();
    if(!response._metadata?.links||!Object.hasOwn(response._metadata.links,'prev'))throw Error('Missing daily log pagination metadata.');
    if(!response._metadata.links.prev){finishDailyLogAudit(owner,at);return '';}
    const next=String(response._metadata.nanostamp||'');if(!response.log.length||!/^\d{1,30}$/.test(next)||cursors.has(next))throw Error('Daily log pagination incomplete.');
    cursors.add(next);cursor=next;await new Promise(resolve=>setTimeout(resolve,LOG_PAGE_DELAY));
   }
   return 'Daily log scan incomplete. Try again.';
  }catch(e){
   if([5,8,14].includes(e?.apiCode)||e?.httpStatus===429){rateUntil=Date.now()+30*60000;return 'Torn API cooldown is active. Try again later.';}
   return String(e?.message||'Could not refresh checklist.').split(key).join('[KEY]').replace(/https?:\/\/\S+/g,'[URL]').slice(0,180);
  }finally{
   try{const m=readLogSyncMeta(owner);if(m.token===token){const next={...m,token:'',leaseUntil:0};delete next.dailyRefresh;if(rateUntil){next.rateUntil=Math.max(Number(m.rateUntil)||0,rateUntil);next.rateSource='Christmas Town daily checklist';}writeLogSyncMeta(owner,next);}}catch(_){}
   activeLogLease=null;logBusy=false;if(logSyncQueued){logSyncQueued=false;void maybeSyncLogs(true);}
  }
 }
 // Restore the selected event year before scanning.
 restoreSelectedLogYear();
 $('log-from').addEventListener('change',()=>{
  if(!accountValid(accountId)||identityFromPage()?.id!==accountId){restoreSelectedLogYear();return;}
  const year=selectedLogYear();$('log-from').value=String(year);
  try{localStorage.setItem(LOG_YEAR_ROOT+accountId,String(year));}catch(_){}
  logSyncEpoch++;activeLogLease?.wake?.();renderLedger();renderLogAudit(readLogSyncMeta(accountId));void maybeSyncLogs(true);void maybeRefreshCatalog();
 });
 syncDropdownPreference();syncSavedLogKey(true);
 $('log-save-key').addEventListener('click',()=>{void saveLogKey();});
 $('log-forget-key').addEventListener('click',forgetLogKey);
 $('daily-log-copy').addEventListener('click',async()=>{const el=$('daily-log-details'),btn=$('daily-log-copy');try{await navigator.clipboard.writeText(el.value);btn.textContent='Copied daily log diagnostics';}catch(_){try{el.focus();el.select();}catch(_){}btn.textContent='Select and copy daily diagnostics';}});
 $('log-copy-details').addEventListener('click',async()=>{const el=$('log-details'),btn=$('log-copy-details');if(!el)return;try{await navigator.clipboard.writeText(el.value);btn.textContent='Copied item log diagnostics';}catch(_){try{el.focus();el.select();}catch(_){}btn.textContent='Select and copy the diagnostic text';}});
 window.addEventListener('storage',e=>{if(e.key===LOG_KEY_ROOT+accountId){logSyncEpoch++;activeLogLease?.wake?.();syncSavedLogKey(true);priceModeChanged();void maybeRefreshCatalog();}});
 window.addEventListener('pagehide',e=>{if(!e.persisted)releaseLogLease();});
 // A page initially hidden may perform its single load scan once it becomes visible.
 window.addEventListener('pageshow',tryPageLoadLogSync);
 document.addEventListener('visibilitychange',tryPageLoadLogSync);
 installResponseObserver();
 // Published version notice: only the public repository metadata, never game data.
 const updateInstallUrl='https://github.com/campbell996/Christmas_Town_NorthStar/raw/refs/heads/main/Christmas_Town_NorthStar.user.js';
 const updateRawUrl='https://raw.githubusercontent.com/campbell996/Christmas_Town_NorthStar/refs/heads/main/Christmas_Town_NorthStar.user.js';
 const versionCheckKey='northstar-published-version-v2';
 const versionCheckSuccess=5*60000,versionCheckCurrent=60000,versionCheckFailure=2*60000;
 const versionUpdateButton=panel.querySelector('#'+ID+'-version-update');
 let versionCheckBusy=false,versionCheckNext=0,versionCheckLast=0,versionCheckError='';
 function parseReleaseVersion(value){
  return typeof value==='string'&&/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(value)?value.split('.').map(Number):null;
 }
 function isNewRelease(candidate,installed){
  const a=parseReleaseVersion(candidate),b=parseReleaseVersion(installed);if(!a||!b)return false;
  for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]>b[i];}return false;
 }
 function readReleaseHeader(body){
  if(typeof body!=='string')return '';
  const marker=body.slice(0,4096).match(/^\uFEFF?\s*\/\/ ==UserScript==[ \t]*\r?\n([\s\S]*?)^\/\/ ==\/UserScript==/m);
  if(!marker||marker.index!==0)return '';
  const read=key=>{const lines=[...marker[1].matchAll(new RegExp('^//[ \t]+@'+key+'[ \t]+([^\r\n]+)$','gm'))];return lines.length===1?lines[0][1].trim():'';};
  const version=read('version');
  return read('name')==='Christmas Town NorthStar'&&read('namespace')==='BFTD.ChristmasTownItemCompass'&&parseReleaseVersion(version)?version:'';
 }
 function nativePdaUpdate(){
  return typeof PDA_httpGet==='function'||typeof window.PDA_httpGet==='function'||!!window.__PDA_platformReadyPromise||!!window.flutter_inappwebview?.callHandler||/torn\s*pda|tornpda/i.test(String(navigator.userAgent||''))||typeof GM_info!=='undefined'&&/pda/i.test(String(GM_info?.scriptHandler||''));
 }
 function displayPublishedVersion(version){
  const newer=isNewRelease(version,VERSION);versionUpdateButton.hidden=!newer;
  versionUpdateButton.title=newer?'Version '+version+' is available (installed '+VERSION+'). '+(nativePdaUpdate()?'Open in Torn PDA userscript editor. If shown an add dialog, cancel and update the existing entry in Userscripts settings.':'Open the userscript in a new tab.'):'';
 }
 function versionCheckDelay(version){return !version?versionCheckFailure:isNewRelease(version,VERSION)?versionCheckSuccess:versionCheckCurrent;}
 function versionCheckStatus(message){runtime.versionNotice=message;updateDiagnostics();}
 function readVersionCheckCache(){
  try{const c=JSON.parse(localStorage.getItem(versionCheckKey)||'null'),now=Date.now();
   if(c&&c.installed===VERSION&&Number.isFinite(c.checkedAt)&&c.checkedAt>0&&c.checkedAt<=now&&(!c.version||parseReleaseVersion(c.version)))return c;
  }catch(_){}return null;
 }
 function cacheVersionCheck(version,error=''){
  const checkedAt=Date.now();versionCheckNext=checkedAt+versionCheckDelay(version);
  try{localStorage.setItem(versionCheckKey,JSON.stringify({checkedAt,installed:VERSION,version,error}));}catch(_){}
 }
 async function requestPublishedVersion(){
  // A minute-bucket cache buster avoids stale CDN responses after publishing.
  // This public request carries no Torn identifiers or credentials.
  const headers={Range:'bytes=0-4095'},url=updateRawUrl+'?northstar_check='+Math.floor(Date.now()/60000);
  versionCheckError='';
  const decode=r=>{
   const status=Number(r?.status);
   if(![200,206].includes(status)){versionCheckError=Number.isFinite(status)?'GitHub HTTP '+status:'No readable HTTP response';return '';}
   if(r?.finalUrl&&new URL(r.finalUrl).origin!=='https://raw.githubusercontent.com'){versionCheckError='Unexpected response origin';return '';}
   const version=readReleaseHeader(r.responseText??r.response);
   if(!version)versionCheckError='GitHub returned an invalid NorthStar version header';
   return version;
  };
  let timeout,controller=null;
  try{
   const request=async()=>{
    if(nativePdaUpdate()){
     const get=typeof PDA_httpGet==='function'?PDA_httpGet:typeof window.PDA_httpGet==='function'?window.PDA_httpGet.bind(window):null;
     if(get||window.flutter_inappwebview?.callHandler){
      const nativeGet=get||((u,h)=>window.flutter_inappwebview.callHandler('PDA_httpGet',u,h));
      try{const r=await nativeGet(url,headers);return decode(Number(r?.status)===416?await nativeGet(url,{}):r);}catch(_){versionCheckError='PDA HTTP request failed';}
      // The native bridge may reject a public external host. Fall through to
      // the manager/browser transport if available.
     }
    }
    if(typeof GM_xmlhttpRequest==='function')return new Promise(resolve=>{
     GM_xmlhttpRequest({method:'GET',url,headers,anonymous:true,redirect:'error',timeout:12000,onload:r=>{try{resolve(decode(r));}catch(_){versionCheckError='Invalid GitHub response';resolve('');}},onerror:()=>{versionCheckError='GitHub request blocked or failed';resolve('');},ontimeout:()=>{versionCheckError='GitHub request timed out';resolve('');},onabort:()=>{versionCheckError='GitHub request cancelled';resolve('');}});
    });
    if(typeof fetch!=='function'){versionCheckError=versionCheckError||'No available update transport';return '';}
    if(typeof AbortController==='function')controller=new AbortController();
    const response=await fetch(url,{headers,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:controller?.signal});
    return decode({status:response.status,responseText:await response.text()});
   };
   return await Promise.race([request(),new Promise(resolve=>{timeout=setTimeout(()=>{versionCheckError='GitHub request timed out';controller?.abort();resolve('');},15000);})]);
  }catch(_){versionCheckError=versionCheckError||'GitHub request blocked or failed';return '';}finally{clearTimeout(timeout);}
 }
 function displayVersionResult(version,error=''){
  displayPublishedVersion(version);
  versionCheckStatus(version?'Published '+version+(isNewRelease(version,VERSION)?' — update available':' — no newer version'):(error||'Could not check GitHub')+' — retry available in Compatibility diagnostics');
 }
 async function checkPublishedVersion(force=false){
  const now=Date.now();
  if(versionCheckBusy||!active()||(!force&&now<versionCheckNext)||(force&&versionCheckLast&&now-versionCheckLast<10000))return;
  const cached=readVersionCheckCache();
  if(!force&&cached&&now-cached.checkedAt<versionCheckDelay(cached.version)){
   versionCheckNext=cached.checkedAt+versionCheckDelay(cached.version);displayVersionResult(cached.version,cached.error);return;
  }
  versionCheckBusy=true;versionCheckLast=now;versionCheckStatus('Checking GitHub…');
  try{const version=await requestPublishedVersion();cacheVersionCheck(version,versionCheckError);displayVersionResult(version,versionCheckError);}
  finally{versionCheckBusy=false;}
 }
 versionUpdateButton.addEventListener('click',e=>{
  if(!e.isTrusted||versionUpdateButton.hidden)return;
  if(nativePdaUpdate()||(typeof isPDA!=='undefined'&&isPDA))window.location.assign(updateInstallUrl);
  else window.open(updateInstallUrl,'_blank','noopener,noreferrer');
 });
 function refreshTownFeatures(){
  if(!active()){releaseDirection();finishDpadDrag();if(lastGameSignature==='typo')liveHints.hidden=true;if(!onRoute()){syncHelperSlot();hideDpad();}return;}
  void checkPublishedVersion();
  safeTask('Hints placement',syncHelperSlot);
  if(active()&&panel.classList.contains('cti-open'))safeTask('Held currencies',updateNativeCurrencyCards);
  if(!active()){releaseDirection();finishDpadDrag();}
  if(!visualPageActive()){if(!onRoute()||document.hidden)hideDpad();if(!onRoute())safeTask('Minigame cleanup',refreshMiniGame);return;}
  safeTask('Map appearance',updateTownAppearance);
  safeTask('Minigames',refreshMiniGame);
  safeTask('NPC rings',markNPCs);
  if(active()&&panel.classList.contains('cti-open'))safeTask('Owned ornaments',readNativeOrnaments);
  if(panel.classList.contains('ct-town-open')){
   safeTask('Bonus indicators',syncOrnaments);
  }
 }
 setInterval(()=>{if(!active())refreshTownFeatures();else idleVisual('Town visuals',refreshTownFeatures);},650);
 function resumeVisuals(){if(!visualPageActive())return;watchFastRingRoot(true);safeTask('Account',refreshIdentity);tryPageLoadLogSync();safeTask('Compass',scan);safeTask('Chest',updateAutoChest);safeTask('Town visuals',refreshTownFeatures);}
 document.addEventListener('visibilitychange',resumeVisuals);
 window.addEventListener('pageshow',resumeVisuals);
 window.addEventListener('focus',resumeVisuals);
 window.addEventListener('blur',()=>{if(lastGameSignature==='typo')liveHints.hidden=true;});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&lastGameSignature==='typo')liveHints.hidden=true;});
 // A short read-only sampler keeps the guide responsive after real rotations,
 // including React's native tile replacement. It sends no events or requests.
 setInterval(()=>{if(lastGameSignature||lastGarlandSolution||guideTile)scheduleMiniGameRefresh();},180);
 window.addEventListener('pagehide',e=>{if(!e.persisted)clearGarlandGuide();});
 window.addEventListener('pagehide',e=>{if(!e.persisted)clearClawGuide(true);});

 window.addEventListener('pagehide',()=>{releaseDirection();hideDpad();});
 refreshArtwork=()=>{if(active()&&panel.classList.contains('cti-open'))renderLedger();};
 window.addEventListener('storage',e=>{if(e.key===ART_STORE)refreshArtwork();});
 runtime.phase='ready';runtime.ready=true;watchFastRingRoot(true);void maybeRefreshCatalog();tryPageLoadLogSync();
 recoverPanel=()=>{if(!onRoute())return;mountPanel();safeTask('Compass',scan);safeTask('Town tools',refreshTownFeatures);updateDiagnostics();
  if(panel.isConnected&&isDrawn(panel)){if(bootNotice)bootNotice.remove();bootNotice=null;}
  else if(!document.hidden)showBootNotice('Christmas Town NorthStar '+VERSION+' is running but the inline panel is not visible. Screenshot this message for diagnosis.');
 };
 safeTask('Panel recovery',recoverPanel);
 }
 return {start:start,refreshArtwork:()=>refreshArtwork()};
 } // createChristmasTownEngine
})();
