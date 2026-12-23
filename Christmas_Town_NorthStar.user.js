// ==UserScript==
// @name         Christmas Town NorthStar
// @namespace    BFTD.ChristmasTownItemCompass
// @version      2.0.6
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
 var VERSION='2.0.6',ID='bftd-ct-v1747',STORE='bftd-ct-inline-v110';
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
  silverChest:['Silver chest','#383838'],goldChest:['Gold chest','#fbd700'],
  comboChest:['Combination chest','#fc01ac'],bronzeKey:['Bronze key','#f99901'],
  silverKey:['Silver key','#7a7776'],goldKey:['Gold key','#f9ff01']
 };
 const keys=Object.keys(defs);
 const defaultItemSounds={gift:'sparkle',bronzeChest:'treasure',silverChest:'bubble',goldChest:'beacon',comboChest:'sci-fi',bronzeKey:'triple',silverKey:'wood',goldKey:'coin'};
 const defaults={colors:fromEntries(keys.map(k=>[k,defs[k][1]])),filters:{gift:true,bronzeChest:true,silverChest:true,goldChest:true,comboChest:true,bronzeKey:true,silverKey:true,goldKey:true},ringSize:5,showCompass:true,showRings:true,soundEnabled:true,soundVolume:100,soundPreset:"classic",itemSounds:{...defaultItemSounds},open:false};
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
 settings.showCompass=typeof stored.showCompass==="boolean"?stored.showCompass:stored.enabled!==false;
 settings.showRings=typeof stored.showRings==="boolean"?stored.showRings:stored.enabled!==false;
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
 #${ID}-compass{position:absolute;left:5px;top:4px;z-index:10002;pointer-events:none;width:43px;height:43px;display:none;align-items:center;justify-content:center;border:2px solid var(--bftd-compass-color,#ffffff);border-radius:50%;background:var(--ct-theme-panel,#101b27e8);box-shadow:0 2px 8px #0009;color:var(--bftd-compass-color,#ffffff)}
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
 #${ID}-compass .bftd-compass-label{display:none;max-width:50px;flex:none;text-align:center;font:700 10px/11px Arial,sans-serif;white-space:normal;overflow-wrap:normal;color:var(--ct-theme-text,#fff);text-shadow:0 1px 2px #000;pointer-events:none}
 #${ID}-compass[data-target-labels="true"]{width:66px;height:66px;box-sizing:border-box;flex-direction:column;gap:1px}
 #${ID}-compass[data-target-labels="true"] .bftd-search-logo{width:64px;height:64px;flex-basis:64px}
 #${ID}-compass[data-target-labels="true"][data-compass-state="target"] .bftd-needle{width:26px;height:26px;flex:none}
 #${ID}-compass[data-target-labels="true"][data-compass-state="target"] .bftd-compass-label:not(:empty){display:block}
 .items-layer .ct-item[data-bftd-ct-type]{--bftd-item-color:#ff63c3;--bftd-ring-offset:5px;}
 .items-layer .ct-item[data-bftd-ct-type]:not([data-bftd-ct-ring-hidden])::after,#christmastownroot .ct-user[data-bftd-npc-type] [data-bftd-npc-ring]{display:block!important;position:absolute!important;box-sizing:border-box!important;border:3px solid var(--bftd-item-color)!important;border-radius:50%!important;box-shadow:0 0 8px 1px var(--bftd-item-color),inset 0 0 4px var(--bftd-item-color)!important;opacity:1!important;pointer-events:none!important;animation:none!important;transition:none!important;z-index:3!important}
 .items-layer .ct-item[data-bftd-ct-type]:not([data-bftd-ct-ring-hidden])::after{content:""!important;inset:calc(-1 * var(--bftd-ring-offset))!important;transform:none!important}
 #christmastownroot .ct-user[data-bftd-npc-type]{overflow:visible!important}
 #christmastownroot .ct-user[data-bftd-npc-position]{outline:3px solid var(--bftd-npc-color,#fff)!important;outline-offset:var(--bftd-ring-offset,5px)!important}
 #christmastownroot .ct-user[data-bftd-npc-position] [data-bftd-npc-ring]{display:none!important}
 #christmastownroot .ct-user[data-bftd-npc-type] [data-bftd-npc-ring]{left:var(--bftd-npc-x,50%)!important;top:var(--bftd-npc-y,50%)!important;right:auto!important;bottom:auto!important;width:calc(var(--bftd-npc-width,30px) + 2 * var(--bftd-ring-offset,5px))!important;height:calc(var(--bftd-npc-height,30px) + 2 * var(--bftd-ring-offset,5px))!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;transform:translate(-50%,-50%)!important;background:none!important}
 .items-layer .ct-item[data-bftd-ct-nearest="true"]:not([data-bftd-ct-ring-hidden])::after{border-width:4px!important;box-shadow:0 0 13px 2px var(--bftd-item-color)!important}
 `;
 (document.head||document.documentElement).appendChild(css);
 const panel=ensureLauncher();if(!panel)throw Error('Native page anchor missing');panel.style.cssText='';
 panel.innerHTML=`<div class="bftd-top"><strong class="northstar-brand"><img class="northstar-logo" src="data:image/png;base64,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" alt="" width="44" height="44">Your NorthStar <small class="northstar-version" title="Running userscript version">v${VERSION}</small></strong><button type="button" id="${ID}-version-update" hidden>New Version available</button><button type="button" id="${ID}-inventory-toggle" aria-expanded="false">📦 Inventory ▾</button><button type="button" id="${ID}-map-shortcut" title="Toggle bigger map" aria-label="Toggle bigger map">🏞️ Bigger Map</button><button type="button" id="${ID}-toggle" aria-expanded="false">⚙ Settings ▾</button></div><div class="bftd-body"><div class="bftd-colour-settings"><h4>Highlight colours</h4><div class="bftd-grid" id="${ID}-colors"></div></div><div class="bftd-map-settings"><h4>Show item types</h4><div class="bftd-filters" id="${ID}-filters"></div><div class="bftd-actions"><label><input type="checkbox" id="${ID}-show-compass"> Show compass</label><label><input type="checkbox" id="${ID}-show-rings"> Show rings</label><label><input type="checkbox" data-pref="compassTargetLabels"> Show compass target name</label><label>Ring spacing <input type="range" min="2" max="12" step="1" id="${ID}-ringsize"> <span id="${ID}-sizevalue"></span>px</label><label><input type="checkbox" id="${ID}-sound"> Alert on new target</label><label>Sound volume <input type="range" min="0" max="100" step="5" id="${ID}-volume"> <span id="${ID}-volumevalue"></span>%</label><button type="button" id="${ID}-reset">Reset colours</button></div><p class="bftd-note">Scans all item layers already loaded on the active map, including off-screen elements. Does not reveal hidden or unloaded objects, make extra requests, or move/collect for you.</p></div></div>`;
 const compassArrowMarkup='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M 25 16 L 7 7 L 12 16 L 7 25 Z" fill="currentColor" stroke="#06141a" stroke-width="1.3"/></svg>';
 const compass=document.createElement('div');compass.id=ID+'-compass';compass.innerHTML='<div class="bftd-needle">'+compassArrowMarkup+'</div><span class="bftd-compass-label"></span>';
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
 function applyColors(){if(!active())return;const root=gameRoot();if(root)root.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');compass.style.setProperty('--bftd-compass-color',(settings.showCompass&&priorTarget&&settings.colors[priorTarget.dataset.bftdCtType])||'#ffffff');document.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]').forEach(el=>{const k=el.dataset.bftdCtType;if(settings.colors[k])el.style.setProperty('--bftd-item-color',settings.colors[k]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');});}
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
  let x=5-(host.clientLeft||0),y=4-(host.clientTop||0);
  // The usual Torn map viewport is already positioned. For a static map
  // wrapper, translate into its existing absolute containing block instead
  // of changing the native wrapper's position or using a fixed overlay.
  if(parent!==host){
   const initial=!parent||parent===document.documentElement||parent===document.body&&getComputedStyle(parent).position==='static';
   if(initial){x=r.left+(window.scrollX||0)+5;y=r.top+(window.scrollY||0)+4;}
   else{const p=parent.getBoundingClientRect();x=r.left-p.left-(parent.clientLeft||0)+(parent.scrollLeft||0)+5;y=r.top-p.top-(parent.clientTop||0)+(parent.scrollTop||0)+4;}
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
  if(!active()||!settings.showCompass)return;
  if(!compassHost?.isConnected||!isDrawn(compassHost))bindCompassHost(minimapAnchor(compassLayer));
  const display=positionCompassOverlay()?'flex':'none';
  if(compass.style.display!==display)compass.style.display=display;
 }
 // Size/layout changes only. Scrolling requires no JS coordinate updates.
 window.addEventListener('resize',followCompassViewport,{passive:true});
 window.visualViewport?.addEventListener('resize',followCompassViewport,{passive:true});
 function clearRing(el){el.removeAttribute('data-bftd-ct-type');el.removeAttribute('data-bftd-ct-nearest');delete el.dataset.bftdCtRingHidden;el.style.removeProperty('--bftd-item-color');el.style.removeProperty('--bftd-ring-offset');}
 function scan(){if(!onRoute()){panel.hidden=true;compass.style.display='none';priorTarget=null;return;}if(!visualPageActive())return;if(!panel.isConnected)mountPanel();
  const root=gameRoot();if(!root){compass.style.display='none';return;}const layers=[...root.querySelectorAll('.items-layer')];
  if(!layers.length){compass.style.display='none';priorTarget=null;return;}
  // Scan every .items-layer .ct-item in the active map DOM; do not
  // restrict the compass to the first layer or viewport.
  const layer=layers.find(el=>el.querySelector('.ct-item'))||layers[0];
  const candidates=[],ringUpdates=[];
  for(const el of root.querySelectorAll('.items-layer .ct-item')){const type=itemType(el),show=!!((settings.showCompass||settings.showRings)&&type&&settings.filters[type]!==false);if(!show){if(el.hasAttribute('data-bftd-ct-type'))ringUpdates.push({el,type:null});continue;}
   ringUpdates.push({el,type});
   // getBoundingClientRect also measures off-screen DOM nodes; no viewport/radius cap.
   if(isDrawn(el)){const p=center(el);candidates.push({el,type,...p});}
  }
  if(!settings.showCompass&&!settings.showRings){for(const r of ringUpdates)clearRing(r.el);compass.style.display='none';priorTarget=null;return;}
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
  const label=compass.querySelector('.bftd-compass-label');
  if(label&&label.textContent!==name)label.textContent=name;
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
 const TOOLS_KEY='ct-compass-town-tools-v125';
 const toolsDefault={dailyChecklist:true,autoGameHints:true,garlandHints:true,typoHints:true,clawHints:true,showNPCs:true,showSanta:true,showGrinch:true,wideMap:false,clearMapShading:true,compassTargetLabels:true,joystick:!!isPDA,dpadMode:"inline",dpadLocked:true,dpadPosition:null,dpadStyle:"rounded",dpadSize:100,dpadOpacity:100,wordHints:true,hangmanHints:true,cleanWreath:true,cleanSnowball:true,showStatus:true,gingerbreadHints:true,presentPickHints:true,spinWheelHints:true,couponHints:true,giftShopHints:true,grinchHints:true,npcColor:'#03b1ff',santaColor:'#ff0100',grinchColor:'#58e16f'};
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
 for(const key of ['hideFog','compassSize'])if(Object.prototype.hasOwnProperty.call(townPrefs,key)){delete townPrefs[key];saveTools();}
 const dpadStyles=['rounded','round','octagon','bevel','shield','arcade','wide','tall','compact','large'];
 if(!dpadStyles.includes(townPrefs.dpadStyle))townPrefs.dpadStyle='rounded';
 if(!['inline','floating'].includes(townPrefs.dpadMode))townPrefs.dpadMode='inline';
 townPrefs.compassTargetLabels=townPrefs.compassTargetLabels===true;
 function applyCompassAppearance(){
  const labels=String(townPrefs.compassTargetLabels);
  if(compass.dataset.targetLabels!==labels)compass.dataset.targetLabels=labels;
 }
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
 <p>Rings surround loaded items and NPCs. Santa, Grinch and other NPCs have rings only, not compass directions. The arrow and searching logo stay attached to the map in both map sizes.</p>
 <p><strong>Default highlight colours</strong> (your saved colours may differ):</p>
 <ul class="ct-help-colours">${[...keys.map(k=>defs[k]),['Santa',toolsDefault.santaColor],['Grinch',toolsDefault.grinchColor],['Other NPCs',toolsDefault.npcColor]].map(([label,colour])=>'<li><span class="ct-help-swatch" style="background:'+colour+'" aria-hidden="true"></span><span>'+esc(label)+'</span></li>').join('')}</ul>
 <p>Open <strong>Colours</strong> to customise the rings, select item alert sounds and reset the default colours. Under <strong>Map &amp; controls</strong>, choose which item and NPC types to show, adjust ring spacing, independently show the compass or rings, optionally show the target name under the arrow, or switch off the item compass and rings. Alerts notify you when a new eligible target is detected.</p>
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
  const owned='#'+ID+'-compass,#'+ID+'-hints-panel,#'+ID+'-panel,[data-bftd-npc-ring]';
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
 function mountDpadMode(root,show){
  if(townPrefs.dpadMode!=='inline'){
   if(joystick.parentElement!==document.body){releaseDirection();finishDpadDrag();document.body.appendChild(joystick);for(const side of ['left','top','right','bottom'])joystick.style[side]='';applyAppearance();}
   inlineDpadPanel.hidden=true;inlineDpadPanel.remove();
   return show;
  }
  const point=show?inlineDpadPoint(root,isPDA?true:isMobileOrPdaView()?'responsive':false):null;
  if(!point){inlineDpadPanel.hidden=true;releaseDirection();return false;}
  if(inlineDpadPanel.parentElement!==point.host||point.after.nextElementSibling!==inlineDpadPanel||joystick.parentElement!==inlineDpadPanel){
   releaseDirection();finishDpadDrag();
   point.host.insertBefore(inlineDpadPanel,point.after.nextElementSibling);
   if(joystick.parentElement!==inlineDpadPanel)inlineDpadPanel.appendChild(joystick);
   applyAppearance();
  }
  inlineDpadPanel.hidden=false;
  return true;
 }
 function hideDpad(){joystick.style.display='none';inlineDpadPanel.hidden=true;}
 let lastDpadAppearance='';
 function updateTownAppearance(force=false){if(!active())return;const root=gameRoot();if(root){refreshMapShading(root,force);for(const [name,value] of [['bftd-map-wide',!!townPrefs.wideMap],['bftd-map-fogless',false],['bftd-clean-wreath',!!townPrefs.cleanWreath],['bftd-clean-snowball',!!townPrefs.cleanSnowball]])if(root.classList.contains?.(name)!==value){root.classList.toggle(name,value);if(name==='bftd-map-wide'&&typeof followCompassViewport==='function')followCompassViewport();}}
  const show=mountDpadMode(root,!!(townPrefs.joystick&&onRoute()&&!document.hidden));
  if(!show){releaseDirection();finishDpadDrag();}
  const key=JSON.stringify([show,townPrefs.dpadMode,townPrefs.dpadStyle,townPrefs.dpadSize,townPrefs.dpadOpacity,townPrefs.dpadLocked,townPrefs.dpadPosition]);
  if(key!==lastDpadAppearance||joystick.style.display!==(show?'grid':'none')){
   lastDpadAppearance=key;joystick.style.display=show?'grid':'none';refreshDpadPosition();
  }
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
    const color=santa?townPrefs.santaColor:grinch?townPrefs.grinchColor:townPrefs.npcColor;
    if(npc.style.getPropertyValue('--bftd-npc-color')!==color)npc.style.setProperty('--bftd-npc-color',color);
   }else if(npc.hasAttribute?.('data-bftd-npc-position')){npc.removeAttribute('data-bftd-npc-position');npc.style.removeProperty('--bftd-npc-color');}
   const anchor=npcRingAnchor(npc,sprite,tile);
   let ring=npc.querySelector('[data-bftd-npc-ring]');
   if(!ring){ring=document.createElement('span');ring.setAttribute('data-bftd-npc-ring','');ring.setAttribute('aria-hidden','true');npc.appendChild(ring);}
   const type=santa?'santa':grinch?'grinch':'npc';if(npc.dataset.bftdNpcType!==type)npc.dataset.bftdNpcType=type;
   for(const [key,val] of [['--bftd-item-color',santa?townPrefs.santaColor:grinch?townPrefs.grinchColor:townPrefs.npcColor],['--bftd-npc-width',tile.w+'px'],['--bftd-npc-height',tile.h+'px'],['--bftd-npc-x',anchor.x],['--bftd-npc-y',anchor.y]])if(ring.style.getPropertyValue(key)!==val)ring.style.setProperty(key,val);
  }
 }
 // Render new highlights in the next visual frame, independent of idle
 // scans. The compass refreshes in the same frame as newly painted item rings.
 // This only uses markers Torn has inserted into its DOM.
 const fastItemSelector='.items-layer .ct-item,[data-bftd-ct-type]';
 const fastNpcSelector='.ct-user.npc,[data-bftd-npc-type]';
 const fastRingSelector=fastItemSelector+','+fastNpcSelector;
 let fastRingRoot=null,fastRingObserver=null,fastRingFrame=false,fastCompassDirty=false,fastGeometryDirty=false;
 let fastGeometryObserver=null,fastGeometryNodes=new Set();
 function nativeGeometryStyle(raw){return String(raw||'').split(';').map(v=>v.trim()).filter(v=>v&&!/^--bftd-/i.test(v)).join(';');}
 function watchFastGeometry(root){
  const nodes=new Set();
  if(root){
   for(const layer of root.querySelectorAll('.items-layer')){
    for(let el=layer;el&&el!==root;el=el.parentElement)nodes.add(el);
   }
   for(const el of root.querySelectorAll('.items-layer .ct-item,.ct-user:not(.npc)')){
    nodes.add(el);
    if(el.matches('.ct-user:not(.npc)'))for(let parent=el.parentElement;parent&&parent!==root;parent=parent.parentElement)nodes.add(parent);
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
  if(!el||el.closest?.('[data-bftd-npc-ring]'))return;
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
  scheduleFastRings();
 }
 function scheduleFastRings(){
  if(fastRingFrame||(!fastItems.size&&!fastNpcs.size&&!fastCompassDirty)||!active())return;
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
    // React can replace the native viewport's children. Repair our owned
    // absolute overlay in the existing next-frame compass path.
    if(removed.includes(compass))fastCompassDirty=true;
    // Ignore our own attached ring. A native removal is eligible for repair.
    if(added.length&&added.every(n=>n.nodeType===1&&n.matches?.('[data-bftd-npc-ring]'))&&!removed.length)continue;
    // A collected/removed marked item must also update the pointer even when
    // no replacement marker is inserted. Ignore unrelated native removals.
    if(removed.some(n=>n.nodeType===1&&(n.matches?.('[data-bftd-ct-type]')||n.querySelector?.('[data-bftd-ct-type]')))){fastCompassDirty=true;fastGeometryDirty=true;}
    const geometrySelector='.items-layer,.ct-user:not(.npc)';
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
   fastRingObserver?.disconnect();fastRingObserver=null;watchFastGeometry(null);
   fastRingRoot?.removeEventListener?.('load',fastRingImageLoaded,true);
   fastItems.clear();fastNpcs.clear();fastCompassDirty=!!root;fastGeometryDirty=!!root;fastRingRoot=root;seed=true;
   if(root){
    try{
     fastRingObserver=new MutationObserver(fastRingMutations);
     fastRingObserver.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','src','srcset','alt','title','data-name','aria-label','npctype','data-type','fill']});
     root.addEventListener?.('load',fastRingImageLoaded,{capture:true,passive:true});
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
 chestInline.innerHTML='<div class="ct-chest-line"><strong>Combination chest:</strong><span class="ct-next-code"></span><small class="ct-chest-count"></small></div><div class="ct-chest-checks" role="log" aria-live="polite"></div><div class="ct-chest-note" role="status"></div>';
 helperSlot.appendChild(chestInline);
 const decColors={red:'#8c4140',orange:'#b47a25',green:'#308754'};
 const validChestCode=digits=>Array.isArray(digits)&&digits.length===3&&digits.every(d=>Number.isInteger(d)&&d>=1&&d<=9)&&new Set(digits).size===3;
 const allChestCodes=()=>{const out=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)if(a!==b&&a!==c&&b!==c)out.push([a,b,c]);return out;};
 function codeFeedback(answer,guess){return guess.map((digit,i)=>answer[i]===digit?'green':answer.includes(digit)?'orange':'red');}
 let chestCodes=allChestCodes(),guessHistory=[],autoChestNode=null,autoChestSeen=false;
 // A fresh shuffled pool for every chest; recommendations are stable until
 // an attempt consumes them. No discovery digit is recommended twice.
 let chestDiscoveryOrder=[],chestRecommended=new Set(),chestDiscoverySuggestion=null,chestDiscoveryAttempt=-1;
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
  return chestDiscoveryOrder.filter(d=>uncheckedChestDigits().includes(d)&&!chestRecommended.has(d));
 }
 function chooseChestGuess(){
  if(guessHistory.some(g=>g.unlocked||g.feedback.every(f=>f==='green')))return null;
  if(!chestCodes.length||guessHistory.some(g=>g.pending)||chestNeedsReview())return null;
  if(chestCodes.length===1||knownChestDigits().size>=3)return null;
  if(chestDiscoveryAttempt===guessHistory.length)return chestDiscoverySuggestion;
  const pool=chestDiscoveryDigits();
  chestDiscoveryAttempt=guessHistory.length;
  chestDiscoverySuggestion=pool.length>=3?pool.slice(0,3):null;
  if(chestDiscoverySuggestion)for(const d of chestDiscoverySuggestion)chestRecommended.add(d);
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
   const status=document.createElement('small');status.textContent=rec.unlocked?'Unlocked':rec.pending?'Waiting for result…':rec.feedback.every(Boolean)?'':'Result unconfirmed';row.append(status);log.append(row);

  }
 }
 function resetChest(){if(typeof runtime!=='undefined')runtime.chestClue='';chestCodes=allChestCodes();guessHistory=[];chestDiscoveryOrder=shuffleChestDigits();chestRecommended=new Set();chestDiscoverySuggestion=null;chestDiscoveryAttempt=-1;chestHintCacheKey=null;chestHintCache=null;nativePending=null;setChestNote('');updateChest();}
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
  try{const c=document.createElement('canvas');c.width=24;c.height=16;const g=c.getContext('2d',{willReadFrequently:true});if(!g)return {key,state:null};if(style.filter&&style.filter!=='none'&&'filter' in g)g.filter=style.filter;g.drawImage(img,(x1-rect.left-ox)*iw/w,(y1-rect.top-oy)*ih/h,(x2-x1)*iw/w,(y2-y1)*ih/h,0,0,24,16);return {key,state:chestPixelState(g.getImageData(0,0,24,16).data)};}catch(_){return {key,state:null};}
 }
 function digitFeedback(el,scope){
  const candidates=[],artworkKeys=[];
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
   if(art){artworkKeys.push(art.key);const idx=nativePending?.record.guess.indexOf(nodeDigit(el))??-1;const before=idx>=0?nativePending?.before?.colors?.[idx]?.artworkKeys:null;
    if(art.state&&before&&!before.includes(art.key))candidates.push({state:art.state,color:decColors[art.state],paint:null,styles:{},rank:rank+1,pixel:true});}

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
   else {const art=chestArtworkState(layer,st,b,r);if(art){artworkKeys.push(art.key);const idx=nativePending?.record.guess.indexOf(nodeDigit(el))??-1;const before=idx>=0?nativePending?.before?.colors?.[idx]?.artworkKeys:null;if(art.state&&before&&!before.includes(art.key))candidates.push({state:art.state,color:decColors[art.state],paint:null,styles:{},rank:32,pixel:true});}}
  }
  // A shared ancestor can paint a single three-digit sprite. Sample its
  // rendered artwork per digit instead of assigning one colour to all three.
  for(let e=el.parentElement;e;e=e.parentElement){const b=e.getBoundingClientRect();if(b.width>r.width*1.35){for(const st of [getComputedStyle(e),...['::before','::after'].map(p=>{try{return getComputedStyle(e,p);}catch(_){return null;}})]){if(!st||st.content==='none')continue;const art=chestArtworkState(e,st,b,r);if(!art)continue;artworkKeys.push(art.key);const idx=nativePending?.record.guess.indexOf(nodeDigit(el))??-1;const before=idx>=0?nativePending?.before?.colors?.[idx]?.artworkKeys:null;if(art.state&&before&&!before.includes(art.key))candidates.push({state:art.state,color:decColors[art.state],paint:null,styles:{},rank:31,pixel:true});}}if(e===scope)break;}
  candidates.sort((a,b)=>b.rank-a.rank);
  const best=candidates[0];if(!best)return {state:null,color:'',artworkKeys};
  // Conflicting explicit result labels are not safe colour evidence.
  if(candidates.some(c=>c.semantic&&best.semantic&&c.state!==best.state))return {state:null,color:''};
  return {...best,artworkKeys};
 }
 function chestSnapshot(node){
  const els=nativeDigitNodes(node);
  let digits,colors,visuals=[];
  if(els.length===3){digits=els.map(nodeDigit);colors=els.map(e=>digitFeedback(e,node));visuals=els.map(captureNumberVisual);}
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
  if(nativePending){
   if(nativePending.record.pending&&performance.now()-nativePending.time<350&&snap?.digits.every((d,i)=>d===nativePending.record.guess[i]))return;
   syncNativeChest(node);
   if(nativePending){nativePending.record.pending=false;nativePending=null;}
  }
  const record={guess:snap&&validChestCode(snap.digits)?[...snap.digits]:[null,null,null],feedback:[null,null,null],colors:[],visuals:snap?.visuals||[],pending:true};
  guessHistory.push(record);
  nativePending={record,before:snap,time:performance.now(),sawDisabled:false,resultObserved:false,lastVisualKey:snap?.key||'',candidateKey:'',sawClear:false};
  setChestNote(validChestCode(record.guess)?'':'Could not identify all three selected digits. Waiting for native submission.');
  updateChest();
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
   p.record.guess=[...digits];p.record.feedback=[null,null,null];p.record.colors=[];p.record.visuals=[];p.record.pending=true;p.resultObserved=false;p.candidateKey='';p.sawClear=false;recomputeChestCodes();updateChest();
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
  p.record.pending=false;p.resultObserved=true;recomputeChestCodes();updateChest();
 }
 function markChestUnlocked(p){
  if(!p||nativePending!==p||p.record.unlocked)return;
  const current=findVisibleComboChest(),snap=current&&chestSnapshot(current);
  if(validChestCode(p.record.guess)){
   const same=snap&&snap.digits.every((d,i)=>d===p.record.guess[i]);
   const visibleGreen=same&&snap.colors.every(c=>c.state==='green');
   commitChestResult(p,visibleGreen?snap.colors:[0,1,2].map(()=>({state:'green',color:decColors.green})),same?snap.visuals:p.record.visuals);
  }
  p.record.pending=false;p.record.unlocked=true;updateChest();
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
    const changed=snap.colors.map((c,i)=>{
     const old=p.before?.colors?.[i];
     return !old?.state||old.state!==c.state||old.color!==c.color||(!old.semantic&&c.semantic)||JSON.stringify(old.styles||{})!==JSON.stringify(c.styles||{});
    });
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
      commitChestResult(p,snap.colors,snap.visuals);p.lastVisualKey=snap.key;return;
     }
     p.candidateKey=snap.key;
     if(typeof scheduleChestScan==='function')scheduleChestScan();
    }else if(p.resultObserved&&p.lastVisualKey!==snap.key&&snap.colors.every((c,i)=>c.state===p.record.feedback[i])){
     p.lastVisualKey=snap.key;commitChestResult(p,snap.colors,snap.visuals);
    }
   }else{
    if(same&&!complete)p.sawClear=true;
    p.candidateKey='';
    if(!same&&p.resultObserved){nativePending=null;return;}
   }
  }
  // Do not demand manual entry or abandon a slow native animation.
  // Keep trying while this attempt is active, then retain an unconfirmed
  // history row if Torn never exposes readable feedback.
  if(!p.resultObserved&&snap&&typeof runtime!=='undefined'){runtime.chestClue=snap.digits.join('')+' · '+snap.colors.map(c=>c.state||'?').join('/')+' · '+snap.colors.map(c=>c.artworkKeys?.length||0).join('/')+' rendered art layers · '+snap.visuals.map(v=>String(v.className||'').slice(0,80)).join(' / ');}
  if(p.record.pending&&now-p.time>12000){
   p.record.pending=false;setChestNote('Native result not readable yet. Waiting for Torn feedback; no colours have been guessed.');updateChest();
  }
 }
 function updateAutoChest(){
  if(!visualPageActive())return;
  const current=findVisibleComboChest();
  if(current){beginChest(current);if(nativePending&&/successfully opened the chest/i.test(current.innerText||''))markChestUnlocked(nativePending);else syncNativeChest(current);return;}
  if(!autoChestSeen){showInlineChest(false);return;}
  if(!chestMissingAt)chestMissingAt=performance.now();
  if(nativePending&&/you successfully opened the chest/i.test(gameRoot()?.innerText||''))markChestUnlocked(nativePending);
  if(performance.now()-chestMissingAt>(nativePending?.record.pending?1800:700)){showInlineChest(false);autoChestSeen=false;autoChestNode=null;nativePending=null;}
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
  const submittedChest=/christmas_town\.php\?[^#]*\bq=openChest(?:&|$)/i.test(requestUrl)?nativePending:null;
  if(submittedChest){
   const confirmedDigits=readSubmittedChestDigits(args[1]?.body)||readSubmittedChestDigits(requestUrl.split('?')[1]||'');
   if(confirmedDigits)confirmSubmittedChestDigits(submittedChest,confirmedDigits);
  }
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
