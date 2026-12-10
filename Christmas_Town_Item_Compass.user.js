// ==UserScript==
// @name         Christmas Town Item Compass
// @namespace    https://www.torn.com/
// @version      1.1.7
// @description  Inline Christmas Town settings, eight customizable item-ring colors, per-item selectable alert sounds, and nearest available map-item compass. Passive active-page display only.
// @author       BFTD
// @match        https://www.torn.com/christmas_town.php*
// @match        https://torn.com/christmas_town.php*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
 'use strict';
 const ID='bftd-ct-v117', STORE='bftd-ct-inline-v110';
 if (window.__BFTD_CT_COMPASS_V117__) return;
 window.__BFTD_CT_COMPASS_V117__=true;
 // No network calls, background work, auto-movement, auto-pickup or game control.
 const defs={
  gift:['Mystery gift','#06ff00'],bronzeChest:['Bronze chest','#fd7501'],
  silverChest:['Silver chest','#393738'],goldChest:['Gold chest','#fed600'],
  comboChest:['Combination chest','#fd00ae'],bronzeKey:['Bronze key','#fe9601'],
  silverKey:['Silver key','#7a7778'],goldKey:['Gold key','#faff01']
 };
 const keys=Object.keys(defs);
 const defaults={colors:Object.fromEntries(keys.map(k=>[k,defs[k][1]])),filters:{gift:true,bronzeChest:true,silverChest:true,goldChest:true,comboChest:true,bronzeKey:true,silverKey:true,goldKey:true},ringSize:5,enabled:true,soundEnabled:true,soundVolume:100,soundPreset:"classic",itemSounds:{},open:false};
 let stored={};try{stored=JSON.parse(localStorage.getItem(STORE)||'{}')||{};}catch(_){ }
 const oldDefaultColors={gift:'#ff63c3',bronzeChest:'#d68b46',silverChest:'#d7e3f3',goldChest:'#ffd044',comboChest:'#a578ff',bronzeKey:'#ff965b',silverKey:'#7ec4ef',goldKey:'#ffef72'};
 const migratedColors={...stored.colors};
 if(!stored.screenshotColorDefaultsApplied){for(const key of keys){if(!migratedColors[key]||migratedColors[key].toLowerCase()===oldDefaultColors[key])migratedColors[key]=defs[key][1];}}
 delete migratedColors.compass;
 const settings={...defaults,...stored,colors:{...defaults.colors,...migratedColors},filters:{...defaults.filters,...(stored.filters||{})},itemSounds:Object.fromEntries(keys.map(k=>[k,(stored.itemSounds&&stored.itemSounds[k])||stored.soundPreset||"classic"])),screenshotColorDefaultsApplied:true};
 try{localStorage.setItem(STORE,JSON.stringify(settings));}catch(_){}
 function persist(){try{localStorage.setItem(STORE,JSON.stringify(settings));}catch(_){ }}
 const css=document.createElement('style');css.id=ID+'-style';css.textContent=`
 #${ID}-panel{box-sizing:border-box;width:100%;margin:6px 0 9px;background:var(--ct-panel-bg,#1b2630);color:#e8f4fb;border:1px solid #536d7c;border-radius:7px;font:12px Arial,system-ui,sans-serif;overflow:hidden;clear:both}
 #${ID}-panel *{box-sizing:border-box}
 #${ID}-panel button{font:inherit;cursor:pointer;border:1px solid #547187;border-radius:5px;color:#ecf7ff;background:#2b4456;padding:5px 9px}
 #${ID}-panel button:focus-visible,#${ID}-panel input:focus-visible,#${ID}-panel select:focus-visible{outline:2px solid #8bddff;outline-offset:1px}
 #${ID}-panel .bftd-top{display:flex;align-items:center;gap:8px;padding:8px 10px;min-height:34px;flex-wrap:wrap}
 #${ID}-panel .bftd-top strong{font-size:13px;white-space:nowrap}
 #${ID}-panel .bftd-top small{color:#adc8d6;flex:1;min-width:110px}
 #${ID}-panel .bftd-body{border-top:1px solid #445b69;padding:10px;display:none}
 #${ID}-panel.bftd-open .bftd-body{display:block}
 #${ID}-panel .bftd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:8px 0 12px}
 #${ID}-panel label.bftd-color{background:#263a49;border:1px solid #3e5263;border-radius:5px;padding:5px 7px;display:flex;align-items:center;justify-content:space-between;gap:7px;min-height:33px}
 #${ID}-panel input[type=color]{appearance:auto;border:0;background:transparent;padding:0;width:38px;height:27px;cursor:pointer;flex-shrink:0}
 #${ID}-panel .bftd-item-setting{background:#223340;border:1px solid #3e5263;border-radius:6px;padding:5px;min-width:0}
 #${ID}-panel .bftd-item-setting label.bftd-color{border:0;background:transparent;padding:3px 3px 6px}
 #${ID}-panel .bftd-item-sound{display:block;width:100%;padding:7px 5px!important;text-align:left;font-weight:600}
 #${ID}-panel .bftd-sound-list{display:none;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px;padding:7px 2px 3px}
 #${ID}-panel .bftd-item-setting.bftd-sound-open{grid-column:1/-1}
 #${ID}-panel .bftd-item-setting.bftd-sound-open .bftd-sound-list{display:grid}
 #${ID}-panel .bftd-sound-card{min-width:0;background:#294152;border:1px solid #45647a;border-radius:5px;display:flex;align-items:center;gap:5px;padding:5px}
 #${ID}-panel .bftd-sound-card.bftd-selected{border-color:#83d9a2;background:#254b47}
 #${ID}-panel .bftd-sound-title{flex:1;min-width:0;overflow-wrap:anywhere;font-size:11px}
 #${ID}-panel .bftd-sound-card button{min-width:30px;min-height:30px;padding:4px!important;font-size:16px;font-weight:700}
 #${ID}-panel .bftd-sound-card button.bftd-selected-btn{color:#a9ffbd;border-color:#6ccf9a}
 #${ID}-panel .bftd-filters{display:flex;gap:7px;flex-wrap:wrap}
 #${ID}-panel .bftd-filters label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
 #${ID}-panel .bftd-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px}
 #${ID}-panel select{background:#263a49;color:#e8f4fb;border:1px solid #547187;border-radius:5px;padding:6px;max-width:220px}
 #${ID}-panel .bftd-note{color:#afc4cf;margin:9px 0 0;line-height:1.4}
 #${ID}-compass{position:absolute;left:5px;top:4px;z-index:10002;pointer-events:none;width:43px;height:43px;display:none;align-items:center;justify-content:center;border:2px solid var(--bftd-compass-color,#ffffff);border-radius:50%;background:#101b27e8;box-shadow:0 2px 8px #0009;color:var(--bftd-compass-color,#ffffff)}
 #${ID}-compass .bftd-needle{display:block;width:28px;height:28px;transform:rotate(0deg);transition:transform .09s linear}
 #${ID}-compass svg{display:block;width:100%;height:100%}
 .items-layer .ct-item[data-bftd-ct-type]{--bftd-item-color:#ff63c3;--bftd-ring-offset:5px;}
 .items-layer .ct-item[data-bftd-ct-type]::after{content:""!important;display:block!important;position:absolute!important;inset:calc(-1 * var(--bftd-ring-offset))!important;box-sizing:border-box!important;border:3px solid var(--bftd-item-color)!important;border-radius:50%!important;box-shadow:0 0 8px 1px var(--bftd-item-color),inset 0 0 4px var(--bftd-item-color)!important;opacity:1!important;pointer-events:none!important;transform:none!important;animation:none!important;transition:none!important;z-index:3!important}
 .items-layer .ct-item[data-bftd-ct-nearest="true"]::after{border-width:4px!important;box-shadow:0 0 13px 2px var(--bftd-item-color)!important}
 `;
 document.documentElement.appendChild(css);
 const panel=document.createElement('section');panel.id=ID+'-panel';panel.setAttribute('aria-label','Christmas Town compass settings');
 panel.innerHTML=`<div class="bftd-top"><strong>🎄 Christmas Town Item Compass</strong><small id="${ID}-status">Waiting for game map…</small><button type="button" id="${ID}-toggle" aria-expanded="false">⚙ Settings ▾</button></div><div class="bftd-body"><strong>Highlight colours</strong><div class="bftd-grid" id="${ID}-colors"></div><strong>Show item types</strong><div class="bftd-filters" id="${ID}-filters"></div><div class="bftd-actions"><label>Ring spacing <input type="range" min="2" max="12" step="1" id="${ID}-ringsize"> <span id="${ID}-sizevalue"></span>px</label><label><input type="checkbox" id="${ID}-enabled"> Show compass and rings</label><label><input type="checkbox" id="${ID}-sound"> Alert on new target</label><label>Sound volume <input type="range" min="0" max="100" step="5" id="${ID}-volume"> <span id="${ID}-volumevalue"></span>%</label><button type="button" id="${ID}-reset">Reset colours</button></div><p class="bftd-note">Scans all item layers already loaded on the active map, including off-screen elements. Does not reveal hidden or unloaded objects, make extra requests, or move/collect for you.</p></div>`;
 const compass=document.createElement('div');compass.id=ID+'-compass';compass.innerHTML='<div class="bftd-needle"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M 25 16 L 7 7 L 12 16 L 7 25 Z" fill="currentColor" stroke="#06141a" stroke-width="1.3"/></svg></div>';
 document.body.appendChild(compass);
 const status=panel.querySelector('#'+ID+'-status'),colorsBox=panel.querySelector('#'+ID+'-colors'),filtersBox=panel.querySelector('#'+ID+'-filters');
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
  updateLabel();refreshSelections();wrap.append(toggleSound,soundGrid);colorsBox.append(wrap);
  input.addEventListener('input',()=>{settings.colors[key]=input.value;persist();applyColors();});
 }
 for(const key of keys.filter(k=>k!=='compass')){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=settings.filters[key]!==false;input.dataset.filter=key;label.append(input,document.createTextNode(defs[key][0]));filtersBox.append(label);input.addEventListener('change',()=>{settings.filters[key]=input.checked;persist();scan();});}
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
 for(const key of keys){if(!soundPresets.some(([id])=>id===settings.itemSounds[key]))settings.itemSounds[key]='classic';}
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
 document.addEventListener('pointerdown',unlockAudio,{passive:true});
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
 function ding(type){playAlert(false,settings.itemSounds[type]||settings.soundPreset||'classic');}
 function applyColors(){compass.style.setProperty('--bftd-compass-color','#ffffff');document.querySelectorAll('.items-layer .ct-item[data-bftd-ct-type]').forEach(el=>{const k=el.dataset.bftdCtType;if(settings.colors[k])el.style.setProperty('--bftd-item-color',settings.colors[k]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');});}
 function gameRoot(){return document.querySelector('#christmastownroot');}
 function mountPanel(){const root=gameRoot();if(!root)return false;const host=root.querySelector('[class^="appCTContainer"]')||root.querySelector('[class*="appCTContainer"]')||root; if(panel.parentElement!==host)host.insertBefore(panel,host.firstChild);return true;}
 function active(){return !document.hidden&&document.hasFocus()&&location.pathname.endsWith('christmas_town.php');}
 function itemType(el){const img=el.querySelector('img');if(!img)return null;const raw=(img.currentSrc||img.getAttribute('src')||'').toLowerCase();const extra=[img.alt,img.title,el.title,el.getAttribute('data-type')].filter(Boolean).join(' ').toLowerCase();const s=raw+' '+extra;
  if(/\/combinationchest\/|combination.?chest|combo.?chest/.test(s))return 'comboChest';
  if(/\/keys\/|(?:bronze|silver|gold(?:en)?)\s*key|key\s*(?:bronze|silver|gold)/.test(s)){if(/bronze/.test(s))return 'bronzeKey';if(/silver/.test(s))return 'silverKey';if(/gold/.test(s))return 'goldKey';return null;}
  if(/\/chests\/|\b(?:bronze|silver|gold)\s*chest/.test(s)){if(/(?:\/chests\/[^?#]*\/)?1\.gif(?:[?#]|\s|$)|gold.{0,8}chest/.test(s))return 'goldChest';if(/(?:\/chests\/[^?#]*\/)?2\.gif(?:[?#]|\s|$)|silver.{0,8}chest/.test(s))return 'silverChest';if(/(?:\/chests\/[^?#]*\/)?3\.gif(?:[?#]|\s|$)|bronze.{0,8}chest/.test(s))return 'bronzeChest';return null;}
  // Item-layer entries that are neither keys nor chests are normal ground gifts.
  return 'gift';
 }
 function center(el){const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}
 function isDrawn(el){const r=el.getBoundingClientRect();const style=getComputedStyle(el);return r.width>1&&r.height>1&&style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity)!==0;}
 function playerPosition(layer){const scope=layer?.parentElement?.parentElement||gameRoot();if(!scope)return null;
  const selectors=['.ct-user.player','.ct-user.self','.ct-user.me','.ct-user.current','.ct-user:not(.npc):not([npctype])','[class*="playerMarker" i]','[class*="playerIcon" i]','[data-player="true"]'];
  for(const selector of selectors){for(const el of scope.querySelectorAll(selector)){if(!isDrawn(el))continue;if(el.closest('.items-layer')||el.closest('#'+ID+'-panel'))continue;const p=center(el);if(p.w>100||p.h>100)continue;return p;}}
  return null;
 }
 function minimapAnchor(layer){const root=gameRoot();if(!root)return null;
  const mapSelectors=['[class*="miniMap" i]','[class*="mini-map" i]','[class*="radar" i]','[class*="compass" i]'];
  for(const sel of mapSelectors){for(const el of root.querySelectorAll(sel)){if(el.id===ID+'-compass'||el.closest('#'+ID+'-panel'))continue;const r=el.getBoundingClientRect();if(r.width>200&&r.width<700&&r.height>190&&r.height<700)return el;}}
  // The Torn CT minimap contains the items-layer; use a local square-ish map container.
  if(layer){let el=layer;for(let i=0;i<5&&el;i++,el=el.parentElement){const r=el.getBoundingClientRect();if(r.width>220&&r.width<700&&r.height>220&&r.height<700&&Math.abs(r.width-r.height)<110)return el;}}
  return null;
 }
 // Keep the compass in the minimap's own coordinate system. No viewport coordinates,
 // scrolling listeners, timed re-positioning or snap-back correction is required.
 let compassHost=null, originalHostPosition='';
 function placeCompass(layer){
  const host=minimapAnchor(layer);
  if(!host){compass.style.display='none';return false;}
  if(host!==compassHost){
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
 function scan(){if(!active()){compass.style.display='none';priorTarget=null;return;}
  if(!mountPanel())return;
  const root=gameRoot();const layers=[...root.querySelectorAll('.items-layer')];
  if(!layers.length){status.textContent='Waiting for item layer…';compass.style.display='none';priorTarget=null;return;}
  // Christmas Town Helper highlights every .items-layer .ct-item in the active
  // map DOM; do not silently restrict our compass to the first layer or viewport.
  const layer=layers.find(el=>el.querySelector('.ct-item'))||layers[0];
  const candidates=[];let counts=0;
  for(const el of root.querySelectorAll('.items-layer .ct-item')){const type=itemType(el),show=!!(settings.enabled&&type&&settings.filters[type]!==false);if(!show){if(el.hasAttribute('data-bftd-ct-type'))clearRing(el);continue;}
   el.dataset.bftdCtType=type;el.style.setProperty('--bftd-item-color',settings.colors[type]);el.style.setProperty('--bftd-ring-offset',settings.ringSize+'px');el.removeAttribute('data-bftd-ct-nearest');counts++;
   // getBoundingClientRect also measures off-screen DOM nodes; no viewport/radius cap.
   if(isDrawn(el)){const p=center(el);candidates.push({el,type,...p});}
  }
  if(!settings.enabled){status.textContent='Highlights paused';compass.style.display='none';priorTarget=null;return;}
  const position=playerPosition(layer);
  let nearest=null;
  if(position){let best=Infinity;for(const item of candidates){const d=Math.hypot(item.x-position.x,item.y-position.y);if(d<best){best=d;nearest=item;}}}
  status.textContent=counts+' loaded item'+(counts===1?'':'s')+' across '+layers.length+' map layer'+(layers.length===1?'':'s')+(position?'':' · player not detected');
  const placed=placeCompass(layer);compass.style.display=placed?'flex':'none';
  if(nearest){if(nearest.el!==priorTarget)ding(nearest.type);priorTarget=nearest.el;nearest.el.dataset.bftdCtNearest='true';const deg=Math.atan2(nearest.y-position.y,nearest.x-position.x)*180/Math.PI;compass.querySelector('.bftd-needle').style.transform=`rotate(${deg}deg)`;compass.style.setProperty('--bftd-compass-color',settings.colors[nearest.type]||'#ffffff');compass.style.opacity='1';compass.title='';}
  else{priorTarget=null;compass.style.setProperty('--bftd-compass-color','#ffffff');compass.style.opacity='.85';}
 }
 applyColors();scan();
 // Poll only local, active-page DOM; no outside-range network queries, game requests, or off-tab alerts.
 // The native game determines how far away objects enter its loaded map DOM.
 const timer=setInterval(scan,350);
 window.addEventListener('pagehide',()=>{clearInterval(timer);compass.remove();if(compassHost?.dataset.bftdCtPositionOwned==='1'){compassHost.style.position=originalHostPosition;delete compassHost.dataset.bftdCtPositionOwned;}panel.remove();css.remove();},{once:true});
})();
