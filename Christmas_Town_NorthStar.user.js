// ==UserScript==
// @name         Christmas Town NorthStar
// @namespace    BFTD.ChristmasTownItemCompass
// @version      2.0.8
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
 var VERSION='2.0.8',ID='bftd-ct-v1747',STORE='bftd-ct-inline-v110';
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
 // Custom local artwork: independent saved appearance choices, no native map changes.
 const northstarLogos=[['original','Original',logoSrc],...[["aurora","Aurora","data:image/png;base64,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"],["royal","Royal Gold","data:image/png;base64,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"],["frost","Frost Crystal","data:image/png;base64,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"],["ember","Crimson Ember","data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIQAAACECAYAAABRRIOnAABCNElEQVR42u2deYBdRZn2f1V1zrlb9+2+vaazL2SHAAESFJIOSkRkka2jggourOroOOM4fuoX4/I5jo4zrqCggguONJsCOghKFrYECBDICtnX3pfbdztL1ffHvbfTnXSSTtJpcOT8laQ7955T9Zynnvd9n3oL3rreut663rreug5zGRBm8WL51kj8vQNh8WL5RH291fv3hgZlGhqUAfHW6Pw9scEBk956zTXx7ZddNqnv7z1RX2/9PbKG+Htig6VLl8rzli3zi//WfcUV03JCXO/De/1Aj7KV/D3G3FFbVbVM/PSnXpE1GoGGxkYtwLwFiL9xNqChQdJnMl9auDA2Mh6/KBfo620l6ytDIds3Gk9rYpZNl+uS03qDMvJ2V3sPj37wwU19lxT+lwND/N2xgeHiMsee4khJp+eyvSftP7Jzj2zLueKCkbV6VkVCVoVDQgnBvkwmZQvxCHD7gawBIBobg7cA8SZmg8aGBtlwGDaoCIVsg2FXTyp4sa2Tx/Y2yzXtnSLl+xjAkZJxsSgLR9XqudWVenK81Ipaik7Xw9d6o6/1j4wxd49+8MG2QzHQW4D4G2KDbcm0/+juvXJVa7vc0p3CkoKwUiiRHwZtDK7WZIKAqlCI2VUJc35djT61MiGrQiERGEO357UJw92Ope6tuOee5f2Wk/8FrCH+ptmgzwSYhganKQjmGyE+L42ZnwiHnYHYoMfzCSlJWClMAQQHDogUAt8YUr6PIyVjYlEuGTNSz6utMnXRiIpaFh25HIExy32t7/3fxBrib50Ndl122RRH2hcHQl/vSDktbtt0eS5bkyn/z7v3DcgG2pgjzlQRGNoYclrja0Nl2GFebZWZX1utT64ol5UhR+QCfUjWeKK+3lqwYIEWS5botwBxItnghhvsptbWeuB6z5iLRkQiscAYWrJZs7ajS9+3fbd8taPriGxQvJSSaG0wh/i5ECAQeFqTDQJsKTklUca5tVXB/NpqiqzR5bqkPP/xkJK37+nufuS0xx5L/a2xhvhbZYOQlNPKHJu0H/Bad9Jf2dImH9vdJLen0gTaELEGxwbGQE8yQyTqYNvWIUFxIGukgwBjOJg1HEe4WtPlepsswcMhY26P33//ht7vq6+3eBOzxpsOEPc0NKjBsUHOrGnv0I/vbZarWztEay5HRCkcJRGIQ7JBfzAYLEtR/86TefXl7eze1Y7jHB4UxUsWhGiRNZQQzKmuZGFdTXB6ZTmjS2JKIGjP5Twv0MsOYo03acLrTQGIgSh1sGzgak3MsrAGqQ32LwMC3w8ojYd5fO13+LfP/ppf/fwJKipLCQJ9VANYZI1MEOBrw8R4jDlVFfqCUXV6fGnUKrcdiqxhC27LBsEjfRNebyat8YYCYqBQrfWKK873B8sGUvZORhEI2hTX/MEBIlYS5s9PLeGJx17hH2+6g0RFyaAAMdD3SCEQQDYIyAWaEttiVkW5WVhXo4usITl8wqsRWPQGhq7iTcIGlUKIqy0pr1JCzE+EnGNiAwOEZH6yvCOULIuAiJdFeGzl13nqr+u4+bofU1YeGxQgQjIfmvoDfE+RNQJjyPZhjQtH1ek51RW9Ca8u1xswTf5GilDxRrJB+6JF810/uMoIro7bdmVISTpyrlnV0jYoNui/pkPKN7xvbAhHCn6zPUtECbQ5NCC01iil+N1D/0xFZSmXvOPrJJMZLEsdUkdoA1ELbpwU5ZE9OdZ2+USsQ39PX9Y4MOE1qyIhqw9Ik1twe9X99z/+RiW8rGFjg8ID9WUDrfX86kiYtO+zO5UOlje18GRTq3qlo0sV2SDhOL0gCI4g9gSwuSfgvBqHmCVwgzxQDicoO9p7eH3TPurfUYkfBAhxOCEJucAwOpIftl2ZAFseGgz0CXUdmQ9/c1rz+J4msXxfizogTR6LWmpRR85d1HTllb0JL9HYOKwJrxPGEGbxYtlXJA3EBm0517za3qmXN7XIFU2toi3rIgREleqlXNFnORjsAzlK4AaHF5i9orI0zL1/+gKlI8r41NU/4OkVGygpiaC1PhTIsQRYQpDT5qgGuvjbxXB4oDT5nOpKmThCwuvAsX3TA6Kgt8y6yy6rLBXiGkfKK/PaIETa99mbzvRlAzytCSuFLWW/t0oArgaDISTFoEGhzaGZoS8gPC+gqrqU/77/n4hPreOL193K7xufPaKwNIX8hTyK0fMNqANE6EBp8oESXsU0uav1fUljfjPjwQfbimM81HOnTkQe4eR16/TOK674QoVl/TZmWVfEHXtcKgjMqpY2/dutO8SPN2yWS/e2yKZslohShJXqfYNMn8HyDYyPScbFFHsyGksMbgYG82tKSVI9GeadN5P3nHYSgfB55fktrFmzk1DIPmKCapC3ggEkkHAEgYHggLew+PNIIa2+M51hZUu7/Ou+Zrk7nTbGGF0dCYvKcGi8JeSFUSk//slp01TZ+vUr7mloUI3r1g0pKKwhZgZJY6Pe29AwQWq9xIDdlsv5j29pEk8257VBkQ1KbKuXDQbUBgL8wBC1BFeOCbMvm6Y5a7Dl0L0WxoD2AwSC3PYmpk2qwQiR/8EQXFJAxjdMiysuGx3mji0Zcq7BOuDV7quPYlZ+XHo8nwe27xYP79yrTkmUcW5NVXD+qFpTatsVjhBL9jY0/PeIxsZtBaIasuVjSD2DS+vrpQATeN7lpbZtZ33f/eILr1r/sXaTerm9k5CUxG27N2w8XDbRGAgrwatdPi91eIyKKDRDaH81IGzFrIkjMNs7yOmAkNGUlEbQgR4ywEkBZ1fZbEr6NGX1EQFdHBdLCOK2TUhKXm7v5D/WblJffOFVK+P7bqlt277vXybALK2vH9I5HLIPE8CCZcuC52+4wQ7gZoPh5Y4ua11nF1Uhh6hl9b4JZvBzhiMFD+52eanTz+sIM3Q3rLWhpq4cYVt07+tgRERRNSKB5wUIIYYCc9hS8Mgel8ebPMJHiEgYgDUMELUsqkIOazu7WNvZZRXKcJ/a3NBQtnTZMj2ULvEhA8TvGhqUADO6qWl+1LImBobgsT1NsvhQ+jhmUgkOotnjwoIQeG5AVV05Y8Jhci09qJBFEATIoxCvg706XEPWN0clQg9kjeI93bttt0z7QVDhhCY4rnv+EtBL6+vVmw4Q1c3NAsAV4uYy25abk0mzurWDqGUdbEIRAinlUb9tQ3npQOOEbSqiYXTKxfMDzN4WZs0eTzaTQ8qhC8AsMXgRCiClPIihAmOIKMXaji629/QIKUALcbNZvFi21NSYNxUgDMgFy5YFexsaJthSnu8arZ9tblNtuRy26P/GCSHIZHIkkxmUemO2PQghcF2PqdNGEmnP4Gudr5C6HuGwPXTL0jGAWSlJMpkhk8kdBAolBEnf59E9zSrAGFvK+TtXr564qLExMEM0l0PyIUUx6fv+ZQknVNbpuvqx3c0ipFQ/dhBCkEnnmPv2qVx21Rxa27rfEFAIAb4fUF5ZQtg1BJ6PFXZo3bCD06fXIW2LIUfFIMHQ2tbNZVfNYe7bp5JJ9weFMYaQlKxqbqclkwsSjmMLy7q5OAdvCkAYEEuXLdObGxrKDHwqQJu1HV1yeypFWKl+8ZAQgkAbqmvLWPKzm1h09bm0vRGgMCAtxcyJI8jt6UIUPRDaIJXMZynF8IOhra2bRVefy5Kf3UR1bRmBNv0AoYGwUmxJ9rC6rV2S11WX77744uhQiUs5BOygloB2XPf8Cic0Ie0Hwb3bdsu+aefeB9KaeDzCvb99ksUf/wlL7riRqz5wLt3dmaPWFMd7BcZQU1WK7s6BAGVbdDd3UhOS1I6sxHOHJtIYrGbo7s5w1QfOZckdN7L44z/h3t8+STx+cArdAJYUPLanWSY9369wQhOMbV83VOLyuGehpabGmMWLpRbiZilge0+PWNvRRUSpARNOQaCprIxzz91Psvhjt9HS1IWSYlAupSGLMLyA6rpyxkTCZNpTSFshpSSbzFIaUoSizpDlIgaXrzAoKWhp6mLxx27jnrufpLIyPmD6XBtD1LJY1dLGq+2dwlaCAD44VOJSHi/zLmpsDHauXj3RlnJ+gDGP7mlWSd/v3esw4NsZaKoq4zx47ypWPr2RSDQ0bIDYH2E4VETD+D05hMwnzo2A5Na9VFXlXVPDRBAYY4hEQ6x8eiMP3ruKqkOAoW/OJzCG5U2tKu0HQVSpubvWrJmzqLExuKdQLn9DAFEUMsKybk44jt2SyQWrmtsJSXnECQ4CTWlphEhkeMEgRAGQ1XFUykWLvrkJj4gwTJpaRzbnDtuS0QuKSIjS0sgRDTraGMJKsWJfC63ZrCmxLAl82IAohv/DDogDxOTlCFjd1i63JHsOEpOHfDCthxUMxYnP5VwmTRlBPOnju36hbmiQliLb2UNFPIKUiuG+jDGHLLsfnMGVtOZyLG9qUUE+sL16S0ND/Lxly/zjEZfyONihn5hMer7/2J5maZ2ATN+JEHE1iRK87ixY+eKCMQZlW3Ru28v0k2oRSr4hoefR5DaEEKzY1ypygfbjthMPed7VxbkZdkAcKCZ39PSINe2d+U0xb+KBxEAgYMbkOvw93QhL9Z94IdCBzkc9b+LH0MYQsyxe6ehiZUurtKUQAXzu+RtusBcsWxaI4QTEocRkT0FMmoLwGYoVWAhREH1DJyhL4hHiSuFnvd7PNgbskEP7zhZGxyR1Y6twXW/IdISQYkg+60CDjas1j+1plr4xQdSyxo1uapovwPzuGMXlMQHicGJSF/IProasNscFCiEEuaxHLuthWWpIwOV5AWWVpUyMl5JpTiIP+FwdaKTWhEI2Wg8NRViW6n2OYwVF3l2VNw2ZA1hidWsHm5NJU2bb0hXiZthfWzrhgDiSmKQAhsmlilPKLLLaHBPz5sWfxzn105kwqZam1g6kFMeV1dwfYZSi0vsjjL6j7nsBendzvsiV9Y6ryKWUREpBU2sHEybVck79dHK5owdF0T3W4xvKHYEt9rvLbCFoy+V4trlNuUZrW8rz9zY0TFiwbNkx1TfkMbDD4cWkyHsgq0OSRWPDfGhc+JhoSBT8Cp0dPdx218189MYLyGU9urvSWEoe0zJSjDCmzhhFvKcYYRwAeJ2nd8SxJ8uEFFiWorsrTS7r8dEbL+C2u26ms6MHrc1R5TfyOQeI24KGMWFuPilCTVjiFT5HG0NIKR7b3Sw6XVcnnFDZ8Zhnjvo/HElMGpPfxPJkq8uPX8vwWjI4Jn+X1oaSkjCrVr7G7361gs/fdgM/vusWzlkwg/bONNl0DqXkUSePhJQYN8BLZuFAtjEGFbLo3LKX6ROr88vJUYBCiDwr5NIube09vH3BdH581y18/rYb+N2vVrBq5WuUlISPeikKDMQsQYUjuGdHjr0ZjVMwCxXrG9tTKdZ2dMkgX048ZvOMdZTLhRSNjcUy9/zA7BeTZbbdm6o2QFgKmnOavdmA0DHSbhBoysti/PrOZbz74tmcdekZnDJzJPf9+kkeenw9r67aRElpBNuxBrcf0wBKMPe0CfibuhC2gqzXf1KVJNfZQ1VFCUczb0pJPNenK5lm2pkTuOrdp7Pog/OQE6rY8tc1/ObOZZSXxY5q32jxlm0JTVnNz7ZkMRgcKQ4Sl4Ex3Lttt5xdWeFXOKEJHdnM+UvgvgX19RZ9dtAPKUMsra+XBoTv+58rsx273XUPmZnMr295YBxPosayFD3dWf7z3x/C3dEGQjJvTIyvXTuHT37xSpxoiK72HqQUR17vDUgpiIQdjBjo+0DZimRrNxWWoXbkke10xe/tbk9hRxxu+sKl/OxTl/D+GRPxdUB6WxP/9e2HSXYffkfYYJaOkMz7TMVBDDJ05hl5FEgV5y1b5m9paIgDVyMMj+3epw6Xmexrqz/WKwg08bIITy3fwJoVGwitaWbEu99G+6YdnNG0g5/+6Dreefkc0qkc6VQOZQ28jBRNMTWjK5kWLyG1pwvlWAfdYL7IlaE0rAhFQ4cscgkBypJkCt87/9LZ3PWTG/k4pZhtnbhvG0vTUy+zZsVGnlq+nnhZ9KjZYcDxPMSA9jPPmLx5Zt+6deOO1jwjj4IdFEDI866O20487Qf+k02tYngykwKhNf9xx19I2ZC+8znmfu0jZKVi3Td+wafOm8g3/+taJk4fTUdrD4GvB4xGtDaEQjY24rDVTCMgSKapPESRSylJ4Gs623oYO7WOb37vWr57xXxiP3+BbjTl/3geq//jd5hYlB/f+SQmCDjRBou+5pl21w3KbMf2ff9zBsTRiMtB/2JRTPrw4YglxZr2TvFKR9eAnskhz8ppTawkzJqnN/HHbXsI24rmbz7GvO/ezKgFp7P8W78lumIl3/3cu/jE59+LEw3R2d6DFPuXESkFuazLrNPGEW/P4nqH2McpBL4bYFramTp9VL8il5QCKfYvDzd87mJ+9ZWrOWdjkt23PYV11mhqvnQBK/75NsK24vmmLM8/ufawWwOHbIzYb555bPc+hTi2+sagAHFPQ4Na1NgY7FqzZk7Msuak/CBY0dSqPK2HzVgUaEO8NMoPvvUHOs8ZC6820fbdJ5j7lWs55erz2frMep77r3s5x+/ktu99iIVXzCWd80j3ZAvRSF6VRyIOwguOOCpGGzAGgdi/PPTkSGdd5r93Nnf9+HpuLK8h+cvnaX1+B2WXzqTy0/Ws/NIvaHl+A1UXncv3vvV74qVRAj08OfCieebJplaR9oNjqm8MChDVzc2igLAPl1iWbM1mzYp9LXntMEx1C2MMlqPoak5y2y+XUfGROXT/cR0dP36SM77wAWZcVY+XyrL2sdVs++kDXH/mCH70w+s4ee4U2tqSBJ6PDFmcefJY3G0dyEO1DtIay3Fo27CD02eOwgrZBJ6mvTXJ1LMmcNut1/Otd51N/MH17FuxGT/tUnbhdBI3ncPz/+9u1v3uCc7+xwZ+8dtnaW/qxB5ki6Khqm9EC/WNNe2dImJJ4cOHj0ZcykGgrp+YDDAsb2pRrbkcjpS9+kEKkCeYLoJAE09Euf9XK1gTZKmpP4muP62j49anOPOLVzPpwrlIrclmXFbf+Sjuw8tY/KGz+Mq/XUM4HqUnlyYastFecHgCleB7PmHHIpXLYpU6fPnfPsBtN1/C9FVNtN7/ErmMizSGkvmTSNySB8Pae5Yx/YIz2RsuofGupZQlYsctJI+lvuFpzYqmVpXygyBmWXN2v/zy3MGaZ44IiAPFZMYP/BX7WoXoY6835Jt1pPzheBMEjlJ8+zsPIc6fTKg8Ss/S1+n40ZOc9eUPMvGCObidKUpGJNi3rYnnv3cfk/ds53tfvZxb/uVKxiuH9L7uASOMYuhphWy6dreRCHLc9LnLufPfPszlbpjkr1+gc0cbdlUJpsclNm8iiU+ey3Nf/w2v/fFZYhUlTLxyAf/53T9iK8lwOHWL3XL61jf6mmdKLUsG8MHB1jeOCIhDiclYQUxqAxEpWFDjMDthI09wDxytNdHSEGtWvs5DL71O1TunYJQktWILHT9cwVlfvoZJF80l3dxJKBbGKY+x/i8vseUnD/LecVHqpozA84PDBsTC5GP7UZNH8ulTp1Jy/3r2PbUZUeJgRR2CjgzROWNJ3HwOz339N2z5n1WgFDMveRvLNzSz+pkNxErDJ1xIQj4vUR2SOHJ/mN/XPOMZrR2prtvb0DChIC7lMQNiMGKymGuvC0tOT1iEjmL/4rEvHXmB+cPvPEzrzCpiiSgi6tCzbDMdP3ySs750DSdddDaZ1i5AECmP4RlY9f3f0+X3UDJnPDrtHVwPKZTa3VSWmjMnU11ZxZ5fPEvOaOzScH4/aMpFVceo+OR8XvnJw7z2h6exS6PEK0qJvW0WP/jOw3khGZgTzgxhKfjw+DBXjg6h2L/v1RiDJSUP7dgrujxflzt2NPC8y4vJxWMGxGDEpBDgGcPdO7LctTVLNjCoE8yUfQXmT36zgrLLTyHoyWFVRA8CRba9GxBISyJti21PrKZ03kSMH+x3RRUiivy/5esXY+afSvbFPQhLIJXMF+3SHrIiQt03LmbnshfZcM9SorXl5LrTnHbtBdx1z3PDJiSFgADDfbty/HJblqzev3e0GILuTKVZ094hNYYAbh6MeUYer5gsXiWW6KWtYQlD+wpMXCqn1eL15FAVkQFBIYTAiYbY+8x6MlFDZEIVXnMSLIkIWQilcErCZFo7CVeUMuqUySSf3oIM2/nKZ9pDJiLUfe1idj23lme+9mtU2CaXzDJq5lj2lZQNu5B0NbTkNNkB2KiveSYwBFHLmjgY84x1WDG5bJkf8ryrS51QUUxaQgycmdRvgN1MCIECfnbnUv7rlosQP2oB36DK86AAOOtL1wDw+iPPEq1J0LWtidf/8hwzPng24Z1tRE8dhSyPEAs0VzR+hb3PbUQrgb+hDXdXJ6oyhskUwPD1i9n1/FqeXvIrrFgIISUYzdRF7+Abd65AUtxpNUx7TAr1InOIELRonnk9mTQnl5Wpfb5/M/CXw4lL63BiEsCHD4ctKZ7f19pPTL4ZriDQlJbHeOKR1Txy4WlcMv8kdv51E048fBAohJRsfGAF4+pPZdK75mJPHYk1oQzv9TZkRwavVNH5+m5GzJ6CLI9hejKUNZ1M8n82oqqijPjaxex67tU8GKIhpKVItSeZ9Z45PNec5bGHV1FdVYbvD28zWnO4KqkQtOZyrGppV9PipdoqmGcO13lGHU5M7nvve98Zsu1/BaHv2bZTvdLR1dtZ/o2+hBCFtgICWyk2rd/NBR+fj72+Bd8PEFIgwza5jc2Y9jQTPvYOopVxTv/0VZisS/fWPbC6mT3ffAyrLEZHJMfDH/kWbi5LXdUIvH3dxK48FRW1KLtoJnvWbuLpr+aZQdqKwPWJlkaZdO17+NpXH8DP+aheO96bo4W4Id/UrCmTE+fWVgW1kUi0O5fT5Rs2PLqgvl7dtX27HpSGGKjXw+O7m94QdiiabIt2NJm3CeHlPNysS2dnCtfXrNm4nZ8+9DzVl51K0J5Gp1wINFZllOSfN5J64nVOuv5C0nvbeOTj3+b5Ox6CiiixRAxnRweJJ5s5e/ps6saPI/3MdpqWPEb64bXELp1Fxs+y8v/9FisaQiiJ250h1drJKVefxy/+tIbnN7yO6wd0dKbIpNy8E8sYlBAoKXvvPQ/i4QXE/s3BHVJjDEJcdjjzjBrgQ+SE7duDvQ0NExT8u6Wk88ede+XyphYRsyz0CZl0et/2fLOMQl9HbfA9Hy/nk864uJ7GR+DEwlTWlVNWFefssyYyZWodH1h4CvF0ippT6qg45yRsx8Hd3YnfmiJ6xmjKPnwmwfZ2VMSmp6ObknVJqna6bMlmeOb1PWze3IwoKWNSpyTY1Qlj4pRfOJP03lZKThqNY1ts+8tqpKUYWX8yp3/sIqpGjMLf1MKF80+hpLqEyZPrsEpD+EqQ8zXJdI5cziOb9TB+IZIxYBXBLYul+hMHFFHo95nTRpxTWxXEbafSy+Wef+/GjesW1NdbB7KENYCYlCxbpgPPu7wqHClrdXP+Y7ubrdAQ1C2KVcMiAIzJD5LnBRhtcL38GRTCkgjLIhYLUVEWpbqqhJqKGCMqY9REFImITUkuDb4mnM2Q6+rGW7sHtyfDky+uJT55JJPePZfaM8/GbGonMm88QWsPzV95lMjccZw2ehrbXvT4zovr+Ou+Zrp9Pw9IYzg9Uc77Ro/knDFT2PH8WlZ+/17mfvoqTrqqnkx3D1UnjaFclpJZsYWOzRuYa1uoqMN5NaMRlqRnxklkgd34tKazbOlKsqctya7mLprbuvFzPm2tSYQ24GukEIRsC6EEdnHJKWT3iuN9PCGsKWQu17R3sqOnR8woLy+aZx4YqKWhOPAvGsQLN9xgVTc3r6sKh05atq9Zf3n1Wnk0hazecnExIjH5Nlmem3dyHTjxlVUlWCGHk8ZX4tiSGeMqkZkM1eUxopkUjtbo9i501iXbmcRzfdycDxgCBEJKhJJIpfLxeSaHCQzh2jJO/uBCJl4xD72uifY7n8Pf1UF71uVfXlnL9lSasBF4GReEQFkSwjaB1nzllBnMLgnxQnYb09+/gGnXvAuztY3221eSeb0JLIkM2/kURqB7cxnK5J/bCVlYtoWMhxEhRU/cIZPzSZfavNbaRVJo1mxtIpVz2bi1GT/n0daaRALGzVdjw7aFkALbtvIMUqDOond1sEBRQtDlebx/4lj+Yfpkk/Q8Xyg1ta6xceuB4rIfQ/yuoUGJxsZgX1PTfGXbhcZhzcrVmohSB036QJY1A3iuj9GGXKEHpHQslG1RO66CAJg8vgrblswYW4n0coxLRAg6uigRkGvpQG/bSq6rh0AbunJevnysJAiBtBTCsrBsu/cBegemsEPILokglCK1qxU8DSmXl/+8gqo5I6nK+Nz6/CtsT6Up0YKK2jgfvnkh1dWl3PfrJ3l2xUacqM0dW7bxk7mzOe9dFyEzCm/dHmRpmOzuDlQ8kp+YYjJIKigcw2QKiaGMMRjPwzTleoESFoKYpRjtWIjSEJeNHY9fHqZzdkCP77Elm0XGHFZt3UvO9Vm7ZR9u1qOluRvta4wXgDY4lkIpiWWpgefAmH5G3n7mmUluUOWE7HY39zkDnyiuCAMCoigmc0LcXOfYcl1nt7+6teMgMSmEwM15pNLZfiQjC83EqmvihMIOU8ZVYNuKGSPjEPiMjSgynUlKrYBscwv6pV3kulK0uD7aD2gygJIImX/bEex/YM/Pb8MbbIAeGJRjM+rs6bSv2cJzP3yAUyZNp71iLE/sbSZiBBUjyrj9v/+BkTNGgevzjkvO4P/ceAePPrSaPcbwx737WPSMomVzMxU5l8QnzsUeXUb2lb2IiD245Evh9gMhCAA355FOGkxzN2iNMPnwsMqSjHJsCOWYF6tAVIRoHzUaE7VZ39mNLwSbOrrY15ZkV0sXzW1Jkl0Z0qnsfs9nQXDbjkU0tn9XfV/zzON79qn3TxgLcHVzQ8O/nNfY2NO3TbLVV0yKZcv8PZdeOkNKdX4u0HrZvmbVlstR7ji9jmopBT09Wd4+bzof+cyF6J5s76SlUzmssMMI2+CmM0Rcl1wqjdeTIcjkyOZ8SuIOgTY4oyoQQiKs/LEHFI4R2E+Dx6NXBCbQWBGHUEUpqeZOpl+7kMnJOE+8vIvuIICMx0dvOp+RM0bh7unIU3NJhM98/lKeXr6e9nSWte1diCnjqWyYTWh8BfgB8fknERlVgQipock/FWeiqBm0gUBjDNSI/HI4fkxNfnziIVCCZNQiYzT78GjtyfLaKzvZsa0Fy1ZgK5p2tvHCqs39josqmmee2NsiLho90o/bTjzp5m4AvltMQvZniIYGQWMj2rJGhpSMBxjdkfOkHIT8NQYsWzJvwQywFdINoD2Tz62m8zb3oOBe9jH7zRNC5Cm3AAb6Uv/xpvBMQZz5mkRtNW+7+F0Ej21E+9uRUqCBqqpStOsjpEQpQZDzCj0rHHRPBolAKEnP5DB6hEMkZ8jUWqTtMNKSx705vHdoi38ogMJogw7ym/xFEIDxUZbEkVlC8Ri2Lakpi1NdEUdow+mzxpKoLMlvQ0zE+GvjSp5atp5w2O4tsplCGNztemSCgLhtCw1TD5mpFAUDxejGxse3X/7eZ+si0bfNH1EVPLRzjzL9ys+GWCzMc89sYulf1vSum1IIakaUo41h+kkjiIYcTp1QS6kPVeUxxhiF8DWJQGB6cvk8QS4g53oEfv5cTFOsill5y5vsjT/7oMQMfskQEZvR37+c3LY29nzlUeLVpVSURlAGhC255+6nqL/0DGRJGHIejCjn999+iKa9naiIRWU0TKqtk0dvuY9pV9Vzzn99gld/+We2Pb4aJx7DDLK8feDEa503MOggwGidZ7PCixEO2VjREKF4LF+Qq64gnfNQVQm2d2TQToh1W1uxHYt1m5vxcj65rEc4Yvd+R+AHlBzQeEQJQSYImFtTQXU4JDtd19VB8G8AC46kIZQRv8r4+uxTEuXmlEQZL7d39jPTGmNwQjbhiNPvwVM9WQCefW4zgTE8/swGjBREYyHKK0qwLMXMSSMIORZzptShUy6TRySI9PiUK4XVkc1HJF1ZPC/AzeXZxSs2jRYCofKJquLuhEIzoH5AEUKAEgSdWTKv7CE8YwSJhdOwRpdxxvItnJYoZ7Xp4NnlG/jijXdw0+cvpTwe4eFvP8T3/v0PhKIhlBJcOrIOc0oN42rnMuEdp2OaOujauo+SUVUIJfOAKAjZ3rsR+1nTGIPRGh3kJ10VfjkUtlBSEiorQYZtwtUJkr4hkihlRzoAy2Ll7i78QLNnWw8tbT34uVba2pIYP8D4On9khK16xX1PMru/Kinp18RNFMawKhTiwlEjAoVQntZPj5s9e/s94bDqe1pPP0AsWLYsAMjZ9t3Gc79ZEXLKzq2tMi+0dhy0cBhjDqr5F3do24UbzY8KBFmf9u1tAOxYvweA3zv5vRyVVaVYIZupE2qI2TYja8uYWFNCVTTGGGEhfE1FgVWMpzHJXC+raGPwi+FYL6tAkHHB19jlMexwCFEWJZg/kpf/sIyx3YJrxo7hudZ2nKjNnx56gaeXrycccWja20k4GqLNc7l2zFjGWBa+tnn7u84nPHcs6c5uNIZcRxIVdlBhpxACGrSfjwDQ+dyCsiRhJ5+jcEqjhMpiZMMRUJKeSIzmzhQ6EmHd9ja8rWle29qKEtDU1EXg+mjPz7coUPksrZCCqK0gZCFC+88qL6Kgfxc/0285k0KQ9DzeNrKWk+JxUr6vpTFLxJIl2hxQ+bQO1DdP1NdbExsbu3ddfvndGHHzwlEjgod27LV2p9P57f5HSILslwL9m3DYoTylhcJOIeGR/3m2I40JDE9ta80/oBQYJYmWFFlFMmvySAI34NTJdZRELSZXVRJNekRCFmXdLiYXoLuzaD8g5fpEp9YRmjMGt0yyfvVLzJxSReB7bH9kFcEZMzh72in8XzfHz7ftYLfWtKVz6J4MVsRCWZKPjBnP9WfMIKiNkVr2OqosRHThZMQL3cz79AdobWlm219X07VhF2FHoRyLcE05MmyjqhKkcz5WdYJtzT2ES6O8uqsTv0OzcdsefD+gs62HdNrF+D7Gz+/7cOz8vIQcK1+OD1uAyJ8AUBhP3btTxxxFmWu/i2rhyBqtBCrl+68nHefpxYWtmYdMTPVGG6D3NjRMMEGwsdS2re+vf03895Yd/fZvDmXaupi6FcXgxxgCrfELdvlsIaGFkhglCqxiUVMZZ3RNGXWVpUypKMNyA+ZdfBrtXe1sf2oNLS++Rs/uNk697kJO+cLV7PztXymbNhrr9STpXz5PVgn+3NLGK+3tCAOJSIhLR9QyyrZpnugw5bMXkXtqO7ELpuJuaqH5G49jxcNEZ43GmlVDt8ny+O9XQdhmb4/PvrYUze0pWlp78F2PttYehNEErp/PBRSY07IUUhWWwELGtq/baSgvCWS1Zkwsyg/fNtuvdByrLZv9p9EPPvjdJ+rrrfMO2PdpDaDH9D0NDWrEjBnbd7z88nIlxDsvGFkTPLxjjyo2Ix3KWy6yyaBYpbAEZTvSGG3o2NHBK36AHbJoSXdz0z9cxtStm1n+7/cQLolhRWxK6qpY17iUsnG1jH3/AvS6Pez55V+xR5YRO2ME5z+S5arJYxAFzRGtP4nVr7/Kq42PED65lokfezf++j203/o0MmwReD5dT76G/vM6xt00j+2xUu74/sNURGN4roetZC/Fx2wFWIjCc/TVYId/24e2luFrzSVj60yZbclO10sr237gQDF5xGqnWLJES2Nu1QbGlpSYWRXlZINg2Fv1mQJbBIEm0PnTd5QlsRyLSMwhkYjhKMkZ0ybykQtn8cpvniBWXY5dGkZYFm5PmtK6SsqnjcFbuwc5pozEh88kseh0tqf28aen/sK6mhTOotNo3dlGuivDpPeezZkfv4SJV84ns3YHImQRnl5LkHIRSqFKQqiKKC0PvsyNl5zJyVNH4yhBeXmMSCyEHbKxbJWXFMX7L3TcG9YWjAXXVFUoxPza6sAWUro6uLOusXHrE/X11qD9EHdu324AefKsWbtdz3tfIuRUBkbrJ/a2iDeLH6LILlIK2juT/OtX34+z+lV2rtmCE80bYr1UlpLqBO+49R+wd2dp+fZfULYi9o7JqAmVOMomGo9RflId1SeNgUATOWMUZaeNZ8T5s2l78XWWf+nndO9qZtLn34velyS3sRkZthFCkO3KUBsOEZs3iT8+uIpoNDws9rnBXkoIUr7Pu0fX8Y6RtSYbBGitP/PdDRt2XTRnjhiouDUgIJYAX6mvV7P/+MfMZ6dPHxtV1ttKbTtY1dIuO1z3oCMPeINsIUpJkl0p3vGeM3n/OeN57hf/Q6g0ipCyHxjEpk5avr8UGbJJPbMNuzxC2mQpKY8z+r3nUDl9AiIiiZ4/FSsehkxAy0ub+Otnb8UYQ9u67WR2tzHpcxejm3vyoIjYKMeie3MLs991Mhu7eti8dhfhiPOm6cJXLH3fMGViMCleojpc79kxp576tZk1NfJQx0kf0kJXXF+M79/aIcSnqiMha05NBf+9pdBL6oCH1oVuJkoMHzCMMWgE1147j433/BmDQFmKXDK9HwyvddL8/WWoaF6HWJUxnKnVPPmtu+jZ2Ur5hDrGvusMJs6cSvv3luPt6MSpKiG8aDqh8hjaDwgnSnn9j8+C2O/R7Fm2GVURwQiB++hGPnbdAlY8umb4G7HuL2H01wJCkPZ95lRXcnJFufECg4JfiyVL9BP19dbhROihvkjf09CgxsyevcXTerlCiAtG1gSlljVgpHHghpHhYIeujhQN1y5gRE8Xu1/dRqQsSqa9m5KaBO+4Lc8Mzd8rgEFJgrRL7OSRdHZ30rVlH8JS7HluA63rtmC6XVJPbwdfk9rQRLRLMPGSs3F78l1bwhVxXn/kWZ77+m9IfPJcSuonEbRnsEtCtG1oYhYOV3xoHt0d6WE77qHovO7xB3Zd+9qwcGSNLrUtq93NbRWed+fiwmE3Rw2IgcTluJISMzNRRiYIepubH27DyImkQs/1qagt59pFZ/HSXY/ixKPkOlPUnTGF877/SVjfQfMP8mAQlkT7AcYNKF04hQ0PrMgfz6gkdiyCFckXjWSJA1IgbUXPs1sZ87aZaM9H+xoOAQq/PY0qCdH1wCvceM08ympK8YfhaIWgcGrhtRPCXD02nF/GzX4wZIOAiaUlzK6sKB5m+MCohx9OLygcdnNMgFiwbFmwGKTrOI+3u7mtUUupq8aP0qqPhjjchpETxw6C7mSaT/3zxaSeWUN3exK/J8OEhWdS//1P4T60kZbvL0PF8hPtdmUICcnIj76N1u529j61Fqc0ggl0vpZQqC2g84UlGbVJvbybqOcw5x/eiy0g05kCDJGqsoNAYdIuqY40VWtb+eQ/X0x3Mo06wbuVpICcNrzY4bM3q1Gi/1HSmSBgTnWCmkhIdriua3z/1kOFmoMGhACzoL5eTmps7BLwA4UUMxNlelwsRjYIkBx5w8iQD4SUpJJZZr9tGvOn1bD2oWcgCJj47jmc9eUP0vHDFXQ/ugErESXI+ZhkjhHnTKLniul876WN7Nq0B0tJjnSsvK0k+zY38fvtaSbeeBnT33kabmeKXCpLtKaczY+s5Lmv/YbEJ+cRmzcREWha/7KJS047iVlzTyKdzJ3QQ2GKyd7VHR5Lm10yhRexX91i9IhAIaSn9dNjZs/eck/+5MRjB0QRUQaEZVkPdri5rnLHkQtH1ZhcEFAsjRc3jMhhUZMGL9D842ffw5b7lpJq72Hye87mrC9dQ8cPV5BasQVZFsZrS1E+poLSD57JA06W6/71l9z27QfoUCHKRlXi57xDdJAhb7EfEWeb7/Ljf7+PT//fB3ht5DjO/PSVjBhfS8++DpzyGFseXcVzX/s1iU+cS8mCk8h1pjGPv8bn/vkS3CBgONRUzBLErP2NyGQh1JxdlTiobtEwyMzmkZCol9bXq7rGxq2e1o87QsqzayqDylAIr88xSsMtJOuyPax/9HlmLqrnzP9zNR0/foqe5ZvRUhCKOFRdcSrr59Ry060P8bV//S1+0iUWCpPN+ViOffj3xIC0FemcR0koSrY7zVf+9Tcs+dVzOBfXM/u6CwhHHLSUbP7TSp7/xt0kbj6Hsgtn0LzsdWap8LAJTG36RxgD1C22dB2ibnFMgID9u7gcY27t8jw9qbRUzK5KkPJ95DBlLvsKyY984Gye/c9GZrzvvDwYbnuKrj+tx4o6jJg3ie7LpvP5Pz/LTTffzsbntlJRVYqyJX7O4+UNe6icOho/58IAlC6EQHs+9oQKVq3Zjs75KFtRWVnKqys38YlP3sntz+9j/A2XM3PhbOxYmHX3LuOFb/6WxC3nEn/PDNp/sYqbPlw/bAKzX90iCBgTizKrIqElAgW3ntzY6C4YZOOxQf3S+/Kt7cSu2trlad/fogRq4cgaPdCm3xPGDjIvJD/9+ffS+siTVJ85jblf/wht31tG1x/WUnXmWEo/fCY/6Wzm2ltuZ/nvVxMNO0RKQgR+3pImBGSyHsKxj/DaFRzj+2ttBIEmWhImGrJ57P6V3PTpX/GUVc5Zn7mKCW+bzit3P87Kr9xF5WfPg5NrKX9qB5/6/KV5gSmH76U5mrrFMQPCkN/8e+ZPf+opuFUimFWR6CcuT7SQ7OnJcOa5MzmzNkzWC5j3nZto/vqj+M/tYtRN5/DU1FI+9JW7+em3H8bLuMQrYvmGJgU+1doQDod45cXtyLpqbHvgtsXG5P0cyTKHTet3EwrZ+82qOn9Qe3lFCW46x4++9Xs+++0/k543l/mf/wC7l77Iis/eSs0XFpL1At4zfiSz3j6FVE/2hJ86eCx1i2MGRF+EKdt+oMP10uWOfZC4PJFCUijFLdedi0ilmf1P76PzP58gjiT10TP47P3L+cKn72LHxr2UV5agLDlgTUFKyOU8tJT5ng+HGZQgYtPakkSpg72TQaBRliRRVcKW9bv4wmfu4gdPbGHGFz9CWAes/PIviF53FjEP/unj78RIecJVlhSCbBAwb0Q1VeGwSPq+VvDrvkv+kAJCgH6ivt7Ki8vgzqK4TDhOP3HZn8KOP42tlKS7K80586cza95Uas85FeeZHYjx5dxBkmtv/AnL/7CaaCxEJLZ/eRgoze04Nnt3tLIrpakYU403QKRhtMEqCdGeyeJm3UMCxxgIfE00FiIaC/GXB1Zxwyfu5IXasVRMGcu+/3mG3KwaZs2bxjnzp9HddfxHWx/uUJp8T2zJvNqqIGYplfL9VaNOPXVlceP2kAOiL9IU/LooLs8fVTuguDRANjDk9LG/G0IIfD+gNB7hM5+7mOj4Wiyp+O91W/jYDx7itm/+Yf/yoM2Ru8yLfI8qeajztARoPyBSEWNHNkvL3k5s+/D9qYvfW1ZYRn74jfv48l2rWLEzBUbjjK3kH//lEkri4fyu9ONg06w2eAPs0C3WLU5JlDGrotxkfG0s+KVYskQf7UEqRwWIYmu7UaeeujLl+6tCSqpzayqDgcSlBKaWWnxsYpjasMQ7htOTlZJ0dqW45rp6Jr5jFs/94QU+8ck7+Nr/e4Btr+4icZjl4RAIwwSa9a83UT6hjqB4It8BcZwsDdHSljyqpbB3Gaks5bU1W/nmtx7ms//wS577wwtMfMcsPnhdPZ1dqWNmCQOcXWFTE5IHnVRUrFucW1tlopayuj23O2fbdxezzScMEH3rGxb8MutrM6siYU5JlPWyhBDgakNdRLJobIh2N9+u8GgzucUNQXPmTuZ9H5rHt276Kbdc+2OeXrqeyooSQlGHINBHXTfROqC9O0O4vCRvjD0QMG6AM7qMV17bA/7RobgYjYSjISrKozy1dB23XPtjvnXTT3nfh+YxZ+5kevpsbDraiZpcqrhlcoRzqxxyhQNUZJ+6xcJRI4JCm/+7JzY2dhfE5FGNkHW0N3agMzsRcsrmjagyL7blndnagC0FzVnNra9naMpqQlJwtHdWNL+UJ0q46dpbWfPKVqoryghHHHw/OLa3zBjCIYfNG/fCqadhO1a+iemBy4YxCMMxb9E32uBjiJdFMcbw8588yvNPb2LkqAqkPLbinwZ+tT3LKWUWrs7vI8UUTgnSmjk1FVQ4juryXM+yrG8LMGaQoeZxMURfZzZwt0Iwv7Y6qAqFcAvtCvP5dOh0DSXW0YOhOHmhkM1Ty9azdXMTtVUJtDbH5UgyJr8MtbYmUfHYgA5jx7HorAjz4gtbCYdDx3UQWxBotDbUViXYurmJp5at7xfGHq2gDEvBK10+ryWDXptBYAyllsUFI2sCJYTwtF4+YsaM7YOpWwwJIIrisjDHv+zxfV0VDot5I6rzOYk+9Q2rYNwwxzyBhlDYJhS2j5kVDvw821Z0NHexL+VTNiJB4Pn9tLvRBqVkHghDFE37ftD7HMfV66EAiiIYilXNmYkyxpWUGG1AGnPrsYjJ4wJEUVyOnjVrVToIVkYtpebXVgXqAGvdUETeprDXccjidSVJdmfIGYkTcfZ3my1EGNGaUjYne2hrOnKEcbTLyFB8Vl+fdhEUV40fpaOWUu1ubqvrOI8fyQQz5IDoKy4V/NoLDCdXlJs51ZWkh7G+cexJHGhp6yFUXpLfjif65CDCNt1BQCqZPWzy6g1/hoKYHBeLMTNRplV+1H8wqbGx60gmmBMCiKJ5Rnjene1ubmupbVkLR9Zo/zgPbx2GhD+B7/PajlbKx40olMELxzL6AdbIOOte24sy8GZ+ECkEuSBg4agaU+44ssPNdVmW9aABseAYxORxA6Jonhn18MNpAQ9gYHZlhZ5YWjLo+ka+6dbwjrox+T2oHa09mHBofyvBfDCPHQ/T3NEzLI3LB0rEDabmUTTBJByHs2sqA0dI6Wn9eF1j49al9fXHJCaPGxB96xvG92/tcF2vOhJSc2oqyGl9xIlWSpJMZshkcsO++Sfk2GzauAd7RCVK7K9VSCXJOpLO9h4spRhOA7UQgkwmRzJ55BR30QRz/qhaJpWWii7P044xtx5t3WLIAXEoZ3ZJwZktDgOG1rZuLrtqDnPfPpVMenhBIZUkl87RnfUJl0byvsoCc6QSITas241znBHBUYMhnWPu26dy2VVzaG3rPiwoiiaYc2sqg5CSKuX7q0b8/vd/Odq6xZADoq+4HOy2P6UkbW3dLLr6XJb87Caqa8sItBk2QBRDz6Y9HbT7gtKqUgLPz+dPpCDwdT6TOMzsEGhDdW0ZS352E4uuPpe2Q4Cif90iYbKFukVxLo73Xqzj/YADndnV4dCEhSNr9NNNrQclaKWUdHdnuOoD57LkjhtZ/PGfcO9vn6SyMj7sW+CkgNb2HurKSzCBQXsBsboyXuruYd+OVuLRCIEZnnvSWhOPR7j3t08iBCy540aMgd/fu5LS0v4n+h1Yt2jPuV3uMdYtTghDHODMPkhcigPeTiUFLU1dLP7Ybdxz9xsDBoRA+wHrt7RSPnEkgecB+f0YGddHB2bYI4wg0FRWxrnn7idZ/LHbaGnqQsn+B9IPdd3ihDDEQeJSiE/WRELWnOoEd29JElEKv882+Eg0xMqnNxIEhqo3Agx9aJpC0ktIgXbzPsqVa7ZBoN+QkDMINFWVcR68dxVKCSLRUD9ADHXd4oQwxADi8mmFkBeOHhFUHeDM7gVFJETpAU2xBhNqDR1FG8JhmzWrt6FG1WLZ+fZ9vT7KN3CvbhDoQie80EGidqjrFicMEAANQEFcLkn5vj4pHmd2VWLAzGW+0+rg798YGOoD/6QUBTtdPva3rIF9lEP0why1pjjw+09E3eKEAkI0NgaLQXY5ztOpXmd2rVaFHpTHms7WBsKWIOEMHUcU7XT7drayO61JjK5Euz465hzSR3k8YPBNfi/m8WQli08/lHWLEwoIgAX19fLkxkZXwa0CwamJMn9GeRmtOZe0nw/tVJ+HG0wkkNWG82ttLhrp4A1lWlxAEATk/AClFDJq057O4ma9IathiML+y9PKLS4b5eAexf33Hau079Oac5lZXsbM8jI/35nq+OsWJx4QhW1/yrYfSHqeF7Ys5xtnnOz/08wpwakV5eS0psvzCn0kDg+M/Am1UBuWTCm1eLbVQx+HaeVQkcZLa/dQPmkUVsxhZy5L694hrHIakAh2ZwJOS9icXGaRDcxhn6EIBA10eR45rTm1opx/mjkl+MYZJ/sRy3KSnucNRd3ihANCgG5saJB1jY1bXWMWC2ivDIWs66ZMUN8661TzrTNnBVeOH21sIeh0vV5DzUDgKHYmzviGn2/JsC2lcdTQngmaX4hFfhBKHFraeoZ0f2reCQ1NWc19O7OkfYN1iPdZCoESAldrOlyXkJScP7LWfPX0mcG3zzrVXDdlgqoMhSwB7a4xi+saG7c2NjTIoRKTJ0K89x0IIcCsu+yyylIhrnGkvFIJMT8Rckj7Aa91J/2VLW3ysd1Ncnsqjas1McvCEiLf6/mAQQ1M3mxzNLrjSFsApBRkMx4nTa3j1h9dR2LWOP71utt45P7nKK848lGLBSwNepBz2iDof5RlUVsFxpANAnxtmBiPceGoOj2nukJPjpdaUUvRkXMJjFnuan1f0pjfzHjwwba+HeyH8rJOBCAEGLN4sRRLlrQB3we+375o0fyWbO4qjPnoKYny2IzyMi4eM8qsae/Qj+9tlqtbO0RrLkdEqd6D3nQhZLWP8skjSuAbg3+Y/JIxoCxJa0s3TkUcExiEMQg5uAmOWAI3MIO6LwOECugxfURiNgjIBZoS22JOdaVZWFejT68sZ3RJTEmE3JfJpFKeeMSC22vvv//x3s/Lj60+QXN34i4DgoYGSWOjLs7prssum+JI++JA6OtDUk4rc+xe1vjTrr1yVWu73NKdwpKCsFL59dQMbuC1gagFN06K8sieHGu7fCLWoZcZIQSu6/Oz33ySk08bx4Xzl9DRnjqshtAGHAU3TYrwRLPLC+0+UevIS1mRDbQxZPqwwZyqCn3BqDo9vjRqldsOrtZ0ud4mW3BbNggeGf3gg5sONZYn4rJOJCAEGArVt3saGlRDPjzdBHzX3HDDD5paW+tbMsH1njEXnZIoj81MlLGrJxW82NbJY3ub5Zr2TtHteYSVwi74BA51zJMUkAsMoyP5R9qVCbCPcA65lIJUKktnZxopBZ7nH1G0WhJSvmFfVjOpRPF8uz8oIPjGkPQ8HCk5taKcc2qqgoUja6iLRpUQQrbnct7edGZZSMnbm5Ldj5z22GMpANPQoBoLYT3HWcl8wxliQNZYvFguXbpU9m2pu+uyy6aELOsmX5uLyhx7iiMlHZ7L9mQqeGjnHrmiqVW0ZV2EgKhSvW+aGYCaLQGWEOQGoT6VknS093DLZ97DLf94Ie88+8v0JLNY1uGjDMP+Bim5Q2S58+eNGdxAkw00CcfmnaNqzbk1VfqUinJZ6TiiyAaW4OGQMbfH779/Q+931NdbLFigT9TS8KYBRN/lpLGhQTYU0Q+8tHBhbGQ8flEu0NfbStZXhEJ2LgjYm84Ey5taeLKpVb3S0XVEEWoGKfiKgLj0ijl87TvX8K5zFg8KEIf6nr4iMeMHKCkYF4uycFStnltd2U8k+sYsF0Lcu7er6+e9bDBMy8KbEhAHsgZLl0rRhzW6GhqmZrT+hIGr47ZdGVKSjpxrVrW0HSRCHSURiN7lZLD9uJWStLcl+cC19Xzpex/m/Jn/TLJ7cIAYKJPYVySenCgzV44bpWcmymR1OCyUELRlsymE+Lmj1L0V99yzvPj/n6ivtxa8AWzwpgXEEURopRDiakvKqw4XugbaELGOToRKKUj1ZJl7zlQWXXMOX/3i78hmvELq2hxx4A4lEt81aoSeUBqzymyHbs/D1XqDMvJ2V3sPD7dI/JsGxEGssW6d6NsXqX3RovluEFyFMR+tDIdjgTG0ZLNmbUeXvm/7bvlqR5fo8XxCSvYLXQ+fsMxHGtmMS0lp5Iiisq9ITPk+jpSckig7UCTSkc26Wojlwphv1Sq1XDQ2un1F4qJhEIj/qwAx2NDVkXJa3Lbp8ly2JlP+n3fv6xe6Rg4jQvuCQkpxyGRUXzZw9bGJxDfTsvA3DYi+V5/QNSi8bU5TEMw3QnxeGjM/EQ47BtM3dFWrWtoICscdHyl0HQwbHK1IbGxokA1vsmXhfw0gDhe6dl9xxbScENf7houLoWub65pX2zv18qaWQYeuB4rETBBQFQoxuyphzq+r0bMqErI6HPqbEYl/F4A4KHTt8wb2DV1jtnV+meOQ9v0jhq4cRiReOLqulw26XI/c35BI/LsCxJFYo33RovmuH1xlxJFD16IjSQnBnOpKFtbVBH3qCuzLZFK2EI8At9dWVS0TP/2p97cgEv9uAXGsoeuqlnb5P7v3yS7Xo35EtZlXW6VPPlAkSvFIzvdvK7LB3/qy8HcFiH7gKJxJ2Td0bb3iivN9uN4z5qIRkUhMY9iTzhhP66AuErGilkWX65Ly/MdDSt6+p/vgukLD3/iy8HcLiMGGrmElp4WkotvzWjH81rH6i8Q3qq7wFiDeiND1hhvsltbWhVmtJ5po9Dfj7r6743+TSHzrOgoROtDZU6ahQR14/PFb198TMECYhgb1RH29Zf4OGfOt663rreuta/DX/wf8D+dcU1BCeAAAAABJRU5ErkJggg=="],["evergreen","Evergreen","data:image/png;base64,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"],["celestial","Celestial","data:image/png;base64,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"],["silver","Silver Navigator","data:image/png;base64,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"],["copper","Copper Voyager","data:image/png;base64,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"],["midnight","Midnight Star","data:image/png;base64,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"]]];
 const compassFrames=[['original','Original circle',''],...[["bezel","Double Bezel","<circle cx=\"32\" cy=\"32\" r=\"30\"/><circle cx=\"32\" cy=\"32\" r=\"25\" opacity=\".45\"/>"],["octagon","Octagonal","<path d=\"M20 2H44L62 20V44L44 62H20L2 44V20Z\"/>"],["rounded","Rounded Square","<rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\"/>"],["hex","Hexagonal","<path d=\"M17 2H47L62 32L47 62H17L2 32Z\"/>"],["shield","Shield","<path d=\"M3 3H61V36Q61 52 32 62Q3 52 3 36Z\"/>"],["navigation","Navigation Dial","<circle cx=\"32\" cy=\"32\" r=\"30\"/><path d=\"M32 2V8M32 56V62M2 32H8M56 32H62M11 11L15 15M49 49L53 53M53 11L49 15M15 49L11 53\" stroke-width=\"2.5\"/>"],["radar","Radar","<circle cx=\"32\" cy=\"32\" r=\"30\" stroke-dasharray=\"5 3\"/><circle cx=\"32\" cy=\"32\" r=\"26\" opacity=\".4\"/>"],["ornate","Crown Bezel","<path d=\"M32 2L43 7L54 10L57 21L62 32L57 43L54 54L43 57L32 62L21 57L10 54L7 43L2 32L7 21L10 10L21 7Z\"/><circle cx=\"32\" cy=\"32\" r=\"23\" opacity=\".35\"/>"],["brackets","Tactical Brackets","<path d=\"M2 19V2H19M45 2H62V19M62 45V62H45M19 62H2V45\" stroke-width=\"3\"/>"],["halo","Halo","<circle cx=\"32\" cy=\"32\" r=\"30\" opacity=\".45\" stroke-width=\"4\"/><circle cx=\"32\" cy=\"32\" r=\"27\" stroke-width=\"2\"/>"]]];
 const compassArrows=[['original','Original',compassArrowMarkup],...[["spear","Spear","<path d=\"M30 16L15 6L17 13L3 13V19H17L15 26Z\"/>"],["chevron","Chevron","<path d=\"M8 4L28 16L8 28L3 21L16 16L3 11Z\"/>"],["kite","Kite","<path d=\"M30 16L8 5L12 16L8 27Z\"/><path d=\"M12 16H30\" fill=\"none\" stroke=\"#06141a\"/>"],["needle","Needle","<path d=\"M30 16L13 10L2 16L13 22Z\"/><path d=\"M13 10L13 22\" stroke=\"#06141a\"/>"],["triangle","Triangle","<path d=\"M28 16L5 4V28Z\"/>"],["rocket","Rocket","<path d=\"M30 16L17 8H10L13 12H4L8 16L4 20H13L10 24H17Z\"/>"],["blade","Blade","<path d=\"M30 16L21 9L4 5L11 16L4 27L21 23Z\"/>"],["bolt","Lightning","<path d=\"M29 16L13 3L16 12H3L19 29L16 20H29Z\"/>"],["double","Double Chevron","<path d=\"M13 5L28 16L13 27V20L19 16L13 12Z M3 5L12 12V20L3 27V20L8 16L3 12Z\"/>"],["pointer","Location Pointer","<path d=\"M30 16L5 3L10 16L5 29Z\"/><circle cx=\"14\" cy=\"16\" r=\"3\" fill=\"#06141a\" stroke=\"none\"/>"]].map(([id,name,shape])=>[id,name,'<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor" stroke="#06141a" stroke-width="1.1" stroke-linejoin="round">'+shape+'</svg>'])];
 const compassStyleGroups=[['northstarLogo','NorthStar icon',northstarLogos],['compassFrame','Compass icon',compassFrames],['compassArrow','Compass arrow',compassArrows]];
 function compassStyleChoice(list,id){return list.find(entry=>entry[0]===id)||list[0];}
 function frameArtwork(shape){return shape?'<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">'+shape+'</svg>':'';}
 const TOOLS_KEY='ct-compass-town-tools-v125';
 const toolsDefault={dailyChecklist:true,northstarLogo:'original',compassFrame:'original',compassArrow:'original',autoGameHints:true,garlandHints:true,typoHints:true,clawHints:true,showNPCs:true,showSanta:true,showGrinch:true,wideMap:false,clearMapShading:true,compassTargetLabels:true,joystick:!!isPDA,dpadMode:"inline",dpadLocked:true,dpadPosition:null,dpadStyle:"rounded",dpadSize:100,dpadOpacity:100,wordHints:true,hangmanHints:true,cleanWreath:true,cleanSnowball:true,showStatus:true,gingerbreadHints:true,presentPickHints:true,spinWheelHints:true,couponHints:true,giftShopHints:true,grinchHints:true,npcColor:'#03b1ff',santaColor:'#ff0100',grinchColor:'#58e16f'};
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

 #${ID}-compass .bftd-compass-frame{position:absolute;inset:-2px;pointer-events:none;display:none}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"]{border-color:transparent;box-shadow:none;background:var(--ct-theme-panel,#101b27e8);border-radius:12px}
 #${ID}-compass[data-compass-state="target"][data-custom-frame="true"] .bftd-compass-frame{display:block}
 #${ID}-compass .bftd-needle,#${ID}-compass .bftd-compass-label{position:relative}
 #${ID}-panel .ct-artwork-group{margin:10px 0;padding:8px;border:1px solid var(--ct-theme-border,#526c7b);border-radius:6px}
 #${ID}-panel .ct-artwork-group summary{cursor:pointer;font-weight:700;padding:5px;display:block}
 #${ID}-panel .ct-artwork-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px;margin-top:8px}
 #${ID}-panel button.ct-artwork-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:84px;padding:6px;font-size:11px;text-align:center}
 #${ID}-panel button.ct-artwork-card[aria-pressed="true"]{border:2px solid var(--ct-theme-accent,#8bddff);box-shadow:inset 0 0 0 1px var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-artwork-preview{position:relative;display:flex;align-items:center;justify-content:center;width:44px;height:44px;pointer-events:none;color:var(--ct-theme-accent,#8bddff)}
 #${ID}-panel .ct-artwork-preview img,#${ID}-panel .ct-artwork-preview svg{display:block;width:100%;height:100%;object-fit:contain}
 #${ID}-panel .ct-artwork-preview.ct-frame-default{border:2px solid currentColor;border-radius:50%;background:var(--ct-theme-panel,#101b27e8)}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview{background:var(--ct-theme-panel,#101b27e8);border-radius:12px}
 #${ID}-panel .ct-artwork-preview.ct-frame-preview .ct-mini-needle,#${ID}-panel .ct-artwork-preview.ct-frame-default .ct-mini-needle{position:absolute;width:26px;height:26px;inset:0;margin:auto}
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
 <p>Open <strong>Colours</strong> to customise the rings, select item alert sounds and reset the default colours. Under <strong>Map &amp; controls</strong>, choose which item and NPC types to show, adjust ring spacing, independently show the compass or rings, optionally show the target name under the arrow, or switch off the item compass and rings. Alerts notify you when a new eligible target is detected. The Compass Settings section contains Show compass and Show compass target name, and lets you independently choose your matching header/searching logo, compass frame and directional arrow. Each selection is saved locally.</p>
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
 for(const [key,,list] of compassStyleGroups)townPrefs[key]=compassStyleChoice(list,townPrefs[key])[0];
 const compassFrameNode=document.createElement('div');compassFrameNode.className='bftd-compass-frame';
 compassFrameNode.setAttribute('aria-hidden','true');compass.insertBefore(compassFrameNode,compass.firstChild);
 function applyCustomCompassArtwork(){
  const logo=compassStyleChoice(northstarLogos,townPrefs.northstarLogo)[2];
  const header=panel.querySelector('.northstar-logo');
  if(header&&header.getAttribute('src')!==logo)header.setAttribute('src',logo);
  if(searchLogo.getAttribute('src')!==logo)searchLogo.setAttribute('src',logo);
  const frame=compassStyleChoice(compassFrames,townPrefs.compassFrame);
  compass.dataset.customFrame=String(frame[0]!=='original');
  const frameHtml=frameArtwork(frame[2]);
  if(compassFrameNode.innerHTML!==frameHtml)compassFrameNode.innerHTML=frameHtml;
  const needle=compass.querySelector('.bftd-needle'),arrow=compassStyleChoice(compassArrows,townPrefs.compassArrow)[2];
  if(needle&&needle.innerHTML!==arrow)needle.innerHTML=arrow;
 }
 const compassStylePanel=document.createElement('section');compassStylePanel.className='ct-control-group';
 const artHeading=document.createElement('h4');artHeading.textContent='Compass Settings';compassStylePanel.appendChild(artHeading);
 // Reparent the native NorthStar checkbox labels, preserving their IDs, state and event wiring.
 for(const selector of ['#'+ID+'-show-compass','[data-pref="compassTargetLabels"]']){
  const row=town.querySelector(selector)?.closest?.('label');if(row)compassStylePanel.appendChild(row);
 }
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
   else if(key==='compassFrame'){preview.className+=' '+(id==='original'?'ct-frame-default':'ct-frame-preview');preview.innerHTML=frameArtwork(art)+'<span class="ct-mini-needle">'+compassArrowMarkup+'</span>';}
   else preview.innerHTML=art;
   const label=document.createElement('span');label.textContent=name;
   button.append(preview,label);grid.appendChild(button);cards.push([id,button]);
   button.addEventListener('click',()=>{townPrefs[key]=id;saveTools();applyCustomCompassArtwork();refresh();});
  }
  refresh();compassStylePanel.appendChild(group);
 }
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
