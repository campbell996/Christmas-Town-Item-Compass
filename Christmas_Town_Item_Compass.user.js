// ==UserScript==
// @name         Christmas Town Item Compass
// @namespace    https://www.torn.com/
// @version      1.3.4
// @description  Inline Christmas Town settings, eight customizable item-ring colors, per-item alert sounds, item compass, account-locked inventory, and Town Tools, in-place three-digit chest decoder and active-page reward capture, Garland, Typocalypse and Santa Clawz guidance. Active page only.
// @author       BFTD
// @match        https://www.torn.com/*
// @match        https://torn.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
 'use strict';
 const offSeasonTest=new URLSearchParams(location.search).get('ct_compass_test')==='1';
 if(!location.pathname.endsWith('/christmas_town.php')&&!offSeasonTest)return;
 const ID='bftd-ct-v134', STORE='bftd-ct-inline-v110';
 if (window.__BFTD_CT_COMPASS_V134__) return;
 window.__BFTD_CT_COMPASS_V134__=true;
 // Inventory stored per-account locally; optional user-clicked public catalog lookup. No Torn game requests or game automation.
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
 #${ID}-panel .cti-drawer{display:none;border-top:1px solid #445b69;padding:11px;background:#1c2a35;line-height:1.5}
 #${ID}-panel.cti-open .cti-drawer{display:block}
 #${ID}-panel .cti-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:7px;margin:9px 0}
 #${ID}-panel .cti-card{border:1px solid #466378;border-radius:6px;background:#263b49;padding:9px}
 #${ID}-panel .cti-card b{font-size:17px;display:block;margin-top:4px}
 #${ID}-panel .cti-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:8px 0}
 #${ID}-panel .cti-controls input,#${ID}-panel .cti-controls select{max-width:230px;min-width:75px;background:#253c4b;color:#eff;border:1px solid #547187;padding:6px;border-radius:5px}
 #${ID}-panel .cti-controls input[type=number]{width:95px}
 #${ID}-panel .cti-table-wrap{overflow:auto;max-height:320px;border:1px solid #425c6c;border-radius:5px}
 #${ID}-panel .cti-table{border-collapse:collapse;width:100%;min-width:600px;font-size:12px}
 #${ID}-panel .cti-table th,#${ID}-panel .cti-table td{padding:7px 8px;text-align:left;border-bottom:1px solid #405463}
 #${ID}-panel .cti-table th{position:sticky;top:0;background:#263b49}
 #${ID}-panel .cti-muted{color:#b7d0dc;font-size:11px;line-height:1.5}
 #${ID}-panel .cti-alert{margin:7px 0;font-size:12px;color:#bfe7bf}
 #${ID}-panel .cti-alert[data-error=true]{color:#ffc6c6}
 #${ID}-panel .cti-heading{display:block;margin:12px 0 5px}
 #${ID}-panel .cti-rows td:last-child button{white-space:nowrap}
 #${ID}-panel .cti-clear-zone{border-top:1px solid #445b69;padding-top:12px;margin-top:12px;display:flex;flex-direction:column;align-items:flex-start;gap:9px}
 #${ID}-panel .cti-clear-zone .cti-danger{border-color:#d47b7b;background:#5a2730;color:#fff}
 #${ID}-panel .cti-confirm{border:1px solid #b66b6b;border-radius:6px;padding:10px;background:#422832;width:100%}
 #${ID}-panel .cti-confirm[hidden]{display:none}
 #${ID}-panel .cti-confirm-actions{display:flex;gap:8px;margin-top:8px}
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
 panel.innerHTML=`<div class="bftd-top"><strong>🎄 Christmas Town Item Compass</strong><small id="${ID}-status">Waiting for game map…</small><button type="button" id="${ID}-inventory-toggle" aria-expanded="false">📦 Inventory ▾</button><button type="button" id="${ID}-chest-shortcut" title="Open chest decoder" aria-label="Open chest decoder">🗃️</button><button type="button" id="${ID}-map-shortcut" title="Toggle bigger map" aria-label="Toggle bigger map">🏞️ Bigger Map</button><button type="button" id="${ID}-toggle" aria-expanded="false">⚙ Settings ▾</button></div><div class="bftd-body"><strong>Highlight colours</strong><div class="bftd-grid" id="${ID}-colors"></div><strong>Show item types</strong><div class="bftd-filters" id="${ID}-filters"></div><div class="bftd-actions"><label>Ring spacing <input type="range" min="2" max="12" step="1" id="${ID}-ringsize"> <span id="${ID}-sizevalue"></span>px</label><label><input type="checkbox" id="${ID}-enabled"> Show compass and rings</label><label><input type="checkbox" id="${ID}-sound"> Alert on new target</label><label>Sound volume <input type="range" min="0" max="100" step="5" id="${ID}-volume"> <span id="${ID}-volumevalue"></span>%</label><button type="button" id="${ID}-reset">Reset colours</button></div><p class="bftd-note">Scans all item layers already loaded on the active map, including off-screen elements. Does not reveal hidden or unloaded objects, make extra requests, or move/collect for you.</p></div>`;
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
 function mountPanel(){const root=gameRoot();if(!root){const host=document.querySelector('#mainContainer, #mainContainerWrapper, .content-wrapper, main')||document.body;if(panel.parentElement!==host)host.insertBefore(panel,host.firstChild);return true;}const map=root.querySelector('#ct-wrap,.ct-wrap');const host=map?.parentElement||root.querySelector('[class*="appCTContainer"]')||root;const anchor=map||host.children[1]||null;if(panel.parentElement!==host||(map&&panel.nextElementSibling!==map))host.insertBefore(panel,anchor);return true;}
 function active(){return !document.hidden&&document.hasFocus()&&(location.pathname.endsWith('christmas_town.php')||offSeasonTest);}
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
  const mapSelectors=['.map-overview','[class*="miniMap" i]','[class*="mini-map" i]','[class*="radar" i]'];
  for(const sel of mapSelectors){for(const el of root.querySelectorAll(sel)){if(el.id===ID+'-compass'||el.closest('#'+ID+'-panel'))continue;const r=el.getBoundingClientRect();if(r.width>200&&r.width<=1200&&r.height>190&&r.height<=900&&(!el.matches('.map-overview')||el.contains(layer)))return el;}}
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
  const root=gameRoot();if(!root){status.textContent='Off-season inventory testing available';compass.style.display='none';return;}const layers=[...root.querySelectorAll('.items-layer')];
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
 const inv=document.createElement('div'); inv.className='cti-drawer';inv.innerHTML=`
 <strong>🎁 Collected items, chests & Christmas Bucks purchases</strong>
 <p class="cti-muted">Records survive browser restarts and are locked to the active Torn account detected from this page. This is an earned-rewards history, not a snapshot of current inventory. Only explicit reward confirmations are auto-recorded; merely seeing an item never counts as collecting it.</p>
 <div class="cti-controls"><strong id="${ID}-account-state" class="cti-muted">Detecting logged-in account…</strong></div>
 <div class="cti-cards" id="${ID}-stats"></div>
 <strong class="cti-heading">Automatically recorded rewards</strong><p class="cti-muted">Reads visible pickup messages on the left side of Christmas Town (including “You find a…”), chest completion text and reward popups while this tab is active. If Torn does not display an unambiguous confirmation, the event remains unrecorded. Manual corrections can still be entered below.</p><strong class="cti-heading">Add a missed reward (optional correction)</strong>
 <div class="cti-controls"><select id="${ID}-kind" aria-label="Source of reward">${TYPES.map(t=>`<option>${esc(t)}</option>`).join('')}</select><input id="${ID}-reward" placeholder="Item name (optional for key/chest)" maxlength="100" aria-label="Item name"><input id="${ID}-qty" type="number" min="1" max="9999" value="1" aria-label="Quantity"><button id="${ID}-add" type="button">+ Record</button></div>
 <div class="cti-controls"><label>Christmas Bucks spent <input id="${ID}-bucks" type="number" min="0" max="999999" value="0"></label><label>Manual unit value $ <input id="${ID}-manual" type="number" min="0" step="1" placeholder="Optional"></label><button id="${ID}-saveprice" type="button">Save item price</button></div>
 <p class="cti-muted">Example: select “Christmas Bucks purchase,” type “Bottle of Beer,” quantity 3, and total Bucks spent 9. A chest's pickup/opening is recorded separately from its contents. Record the chest once without an item name, then record each reward with its chest type and item name.</p>
 <strong class="cti-heading">Torn item values</strong>
 <p class="cti-muted">Item-ID-based finds page, like Helper+: image, name, amount, unit price and total value. Uses an existing Helper+ item catalog when available, or an optional manually refreshed public catalog. Catalog prices are snapshots, not guaranteed live quotes. Unknown items remain Unpriced. Manual overrides are preserved.</p>
 <div class="cti-controls"><button id="${ID}-refresh-catalog" type="button">Refresh item value catalog</button><span id="${ID}-catalog-state" class="cti-muted">Item values: local catalog / manual overrides</span></div>
 <div class="cti-table-wrap"><table class="cti-table" id="${ID}-finds-table"><thead><tr><th>Image</th><th data-sort="name" tabindex="0">Item name ↕</th><th data-sort="qty" tabindex="0">Amount ↕</th><th data-sort="unit" tabindex="0">Price ↕</th><th data-sort="total" tabindex="0">Total ↕</th></tr></thead><tbody id="${ID}-finds-rows"></tbody></table></div>
 <div class="cti-cards" id="${ID}-finds-summary"></div>
 <div class="cti-table-wrap"><table class="cti-table"><thead><tr><th>Type / item</th><th>Qty</th><th>Bucks spent</th><th>MV per item</th><th>Combined MV</th></tr></thead><tbody id="${ID}-rows" class="cti-rows"></tbody></table></div>
 <strong class="cti-heading">Collection history (this browser only)</strong><div class="cti-table-wrap"><table class="cti-table"><thead><tr><th>Time</th><th>Type</th><th>Item / quantity</th><th>Bucks</th><th></th></tr></thead><tbody id="${ID}-history" class="cti-rows"></tbody></table></div>
 <div class="cti-controls"><button id="${ID}-export" type="button">Export account backup (JSON)</button><label class="cti-card">Import same-account backup <input id="${ID}-import" type="file" accept=".json,application/json" style="max-width:210px"></label></div>
 <p class="cti-muted">Only account-separated local browser storage is used. No cloud or credentials. An optional button requests public item-price metadata from the Helper+ catalog; no additional Torn requests. Export/import transfers a backup manually; only records matching the currently logged-in Torn ID are accepted. Backups are not proof of account ownership.</p>
 <div class="cti-card" id="${ID}-test-zone"><strong>Off-season inventory test</strong><p class="cti-muted">You can test collection counting even when Christmas Town is closed. Simulated rewards are marked TEST, remain separate from genuine auto-detected events, and are included in the displayed totals until deleted. Tests use no Torn requests.</p><div class="cti-controls"><button type="button" id="${ID}-test-gift">Test mystery gift</button><button type="button" id="${ID}-test-chest">Test bronze chest</button><button type="button" id="${ID}-test-key">Test silver key</button><button type="button" id="${ID}-test-pickup">Test cocktail pickup</button><button type="button" id="${ID}-test-purchase">Test Bucks purchase</button></div><div class="cti-controls"><input id="${ID}-test-message" type="text" maxlength="240" placeholder="You find a Bottle of Christmas Cocktail" aria-label="Simulated Torn reward message"><button type="button" id="${ID}-test-custom">Test this reward message</button></div><div class="cti-controls"><button type="button" id="${ID}-test-clear">Remove TEST entries only</button></div></div><div id="${ID}-notice" class="cti-alert" role="status"></div>
 <div class="cti-clear-zone"><button id="${ID}-clear" class="cti-danger" type="button">Clear Inventory</button><div id="${ID}-clear-confirm" class="cti-confirm" hidden role="group" aria-label="Confirm clearing inventory"><strong>Are you sure?</strong><p class="cti-muted">This will permanently clear the collected items and reward history for your currently logged-in Torn account on this browser. This cannot be undone. Saved item prices, compass settings and alert sounds will stay unchanged.</p><div class="cti-confirm-actions"><button id="${ID}-clear-yes" class="cti-danger" type="button">Yes, clear inventory</button><button id="${ID}-clear-no" type="button">No, keep inventory</button></div></div></div>`;
 panel.append(inv);
 const $=suffix=>panel.querySelector('#'+ID+'-'+suffix);
 const accountState=$('account-state'),rows=$('rows'),history=$('history'),stats=$('stats');
 const notice=$('notice');
 const catalogKey='ct-compass-items-catalog-v131';
 function refreshCatalogFromLocal(){
  for(const key of [catalogKey,'ctHelperItemInfo']){
   try{
    const data=JSON.parse(localStorage.getItem(key)||'null');
    const items=data?.items;
    if(items&&typeof items==='object'&&!Array.isArray(items)){
     for(const [id,row] of Object.entries(items)){
      if(!/^\d{1,8}$/.test(id)||!row||typeof row!=='object')continue;
      const value=Number(row.value);
      itemCatalog[id]={name:String(row.name||'Item #'+id).slice(0,120),value:Number.isFinite(value)&&value>=0?Math.round(value):null};
     }
     if(data.fetchedAt)catalogFetchedAt=Number(data.fetchedAt)||0;
    }
   }catch(_){}
  }
  const status=$('catalog-state');if(status)status.textContent=Object.keys(itemCatalog).length+' catalog item IDs'+(catalogFetchedAt?' · updated '+new Date(catalogFetchedAt).toLocaleDateString():' · update time unknown');
 }
 refreshCatalogFromLocal();
 $('refresh-catalog').addEventListener('click',()=>{
  if(!accountValid(accountId)){message('Account identity unavailable. Cannot update catalog.',true);return;}
  const btn=$('refresh-catalog');btn.disabled=true;btn.textContent='Refreshing…';
  const finish=()=>{btn.disabled=false;btn.textContent='Refresh item value catalog';};
  const url='https://script.google.com/macros/s/AKfycbyRfg1Cx2Jm3IuCWASUu8czKeP3wm5jKsie4T4bxwZHzXTmPbaw4ybPRA/exec?key=getItems';
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),18000);
  fetch(url,{mode:'cors',credentials:'omit',signal:controller.signal}).then(res=>{
   if(!res.ok)throw Error('Catalog unavailable (HTTP '+res.status+')');
   return res.json();
  }).then(data=>{
    if(!Array.isArray(data.items)||data.items.length<1)throw Error('No item values returned');
    const items={};
    for(const record of data.items){const [id,name,value]=record;if(!/^\d{1,8}$/.test(String(id)))continue;const n=Number(value);if(!Number.isFinite(n)||n<0)continue;items[id]={name:String(name).slice(0,120),value:Math.round(n)};}
    if(!Object.keys(items).length)throw Error('No usable item entries');
    const fetchedAt=Date.now();localStorage.setItem(catalogKey,JSON.stringify({items,fetchedAt}));
    refreshCatalogFromLocal();renderLedger();message('Updated '+Object.keys(items).length+' public catalog values.');
  }).catch(e=>message('Catalog refresh unavailable (possibly blocked by browser CORS): '+e.message+'. Existing prices retained.',true))
   .finally(()=>{clearTimeout(timer);finish();});
 });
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
 function getPrice(name){
  const key=String(name).trim().toLowerCase();if(!key)return null;
  if(Object.prototype.hasOwnProperty.call(customPrices,key)){
   const n=Number(customPrices[key]);if(Number.isFinite(n)&&n>=0)return {value:n,source:'manual'};
  }
  return null;
 }
 function renderLedger(){
  const group=new Map();let spent=0,prized=0,unknown=0,received=0;
  const typeCounts=Object.fromEntries(TYPES.map(t=>[t,0]));
  for(const r of ledger){
   spent+=r.bucks||0;
   // A chest with its item name records chest contents, not a second chest.
   if(!r.name&&typeCounts[r.type]!==undefined)typeCounts[r.type]+=r.qty;
   if(r.name){received+=r.qty;const k=r.type+'|'+r.name.toLowerCase();let g=group.get(k);
    if(!g){g={type:r.type,name:r.name,qty:0,bucks:0};group.set(k,g);}g.qty+=r.qty;g.bucks+=r.bucks;
   }
  }
  const summary=[['Gifts',typeCounts['Mystery gift']],['Chests',typeCounts['Bronze chest']+typeCounts['Silver chest']+typeCounts['Gold chest']+typeCounts['Combination chest']],['Keys',typeCounts['Bronze key']+typeCounts['Silver key']+typeCounts['Gold key']],['Reward items',received],['Christmas Bucks spent',spent],['Test entries',ledger.filter(e=>e.source==='test').length]];
  const output=[];
  for(const t of TYPES.slice(0,8))if(typeCounts[t])output.push({type:t,name:'',qty:typeCounts[t],bucks:0});
  for(const g of group.values())output.push(g);
  output.sort((a,b)=>(a.type+a.name).localeCompare(b.type+b.name));
  rows.innerHTML=output.map(g=>{
   const price=getPrice(g.name);if(g.name){if(price)prized+=price.value*g.qty;else unknown+=g.qty;}
   return `<tr><td>${esc(g.type)}${g.name?' — '+esc(g.name):''}</td><td>${g.qty}</td><td>${g.bucks||'—'}</td><td>${g.name?(price?money(price.value):'Unpriced'):'—'}</td><td>${g.name?(price?money(price.value*g.qty):'Unpriced'):'—'}</td></tr>`;
  }).join('')||'<tr><td colspan="5">No entries yet. Add a test reward or wait for a confirmed pickup.</td></tr>';
  summary.push(['Known market value',money(prized)]);
  stats.innerHTML=summary.map(([label,val])=>`<div class="cti-card">${esc(label)}<b>${esc(val)}</b></div>`).join('');
  if(unknown)stats.insertAdjacentHTML('beforeend',`<div class="cti-card">Unpriced rewards<b>${unknown}</b></div>`);
  // Helper+-style Items Found table: aggregate by actual Torn item ID wherever available.
  const finds=new Map();
  for(const event of ledger){
   if(!event.name&&!event.itemId)continue;
   const cat=event.itemId?itemCatalog[event.itemId]:null;
   const name=String(cat?.name||event.name||('Item #'+event.itemId));
   const key=event.itemId?'id:'+event.itemId:'name:'+name.toLowerCase();
   let row=finds.get(key);
   if(!row){row={id:event.itemId||'',name,qty:0,unit:null,total:null};finds.set(key,row);}
   row.qty+=event.qty;
  }
  let findsTotal=0,findsPriced=0,findsItems=0,findsUnknown=0;
  for(const row of finds.values()){
   findsItems+=row.qty;
   const override=getPrice(row.name);
   const catalog=row.id?itemCatalog[row.id]:null;
   row.unit=override?override.value:(typeof catalog?.value==='number'?catalog.value:null);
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

  const latest=ledger.slice(-40).reverse();
  history.replaceChildren();
  for(const entry of latest){
   const tr=document.createElement('tr');const when=new Date(entry.date);
   tr.innerHTML=`<td>${esc(Number.isFinite(when.getTime())?when.toLocaleString():entry.date)}</td><td>${esc(entry.type)}</td><td>${esc(entry.name||'Collection')} ×${entry.qty}${entry.source==='auto'?' (auto)':entry.source==='test'?' (TEST)':''}</td><td>${entry.bucks||'—'}</td><td><button type="button">Undo</button></td>`;
   tr.querySelector('button').addEventListener('click',()=>{if(!confirm('Remove this inventory entry?'))return;ledger=ledger.filter(x=>x.id!==entry.id);if(saveLedger())renderLedger();});history.append(tr);
  }
 }
 $('inventory-toggle').addEventListener('click',()=>{const open=panel.classList.toggle('cti-open');$('inventory-toggle').textContent='📦 Inventory '+(open?'▴':'▾');$('inventory-toggle').setAttribute('aria-expanded',String(open));});
 
 $('add').addEventListener('click',()=>{
  if(!accountValid(accountId)){message('Logged-in account could not be detected.',true);return;}
  const type=$('kind').value,name=$('reward').value.trim().replace(/\s+/g,' '),qty=Number($('qty').value),bucks=Number($('bucks').value)||0;
  if(!TYPES.includes(type)||!Number.isInteger(qty)||qty<1||qty>9999){message('Select a type and quantity from 1 to 9999.',true);return;}
  if(!Number.isInteger(bucks)||bucks<0||bucks>999999){message('Enter a valid total Christmas Bucks amount.',true);return;}
  if((type==='Other reward'||type==='Christmas Bucks purchase')&&!name){message('Enter the item name for this reward or shop purchase.',true);return;}
  if(type==='Christmas Bucks purchase'&&bucks===0){message('Enter the Christmas Bucks spent for this purchase.',true);return;}
  if(ledger.length>=10000){message('10,000-entry limit reached; remove older entries before recording more.',true);return;}
  ledger.push({id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),date:new Date().toISOString(),type,name,qty,bucks,source:'manual'});
  if(saveLedger()){$('reward').value='';$('qty').value='1';$('bucks').value='0';renderLedger();message('Recorded for account #'+accountId+'.');}
 });
 $('saveprice').addEventListener('click',()=>{
  if(!accountValid(accountId)){message('Logged-in account could not be detected.',true);return;}
  const name=$('reward').value.trim().toLowerCase(),value=Number($('manual').value);
  if(!name||$('manual').value.trim()===''||!Number.isFinite(value)||value<0){message('Enter the item name and a valid manual value.',true);return;}
  customPrices[name]=Math.round(value);
  try{localStorage.setItem(PRICE_ROOT+accountId,JSON.stringify(customPrices));renderLedger();message('Saved manual value for '+name+'.');}catch(_){message('Could not save item value.',true);}
 });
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
  cancelClear();
  identity=next;accountId=next?.id||'';
  loadAccount();
  if(!accountId)message('Cannot verify your current Torn account from #torn-user. Inventory capture/import disabled.',true);
  else message('Using the logged-in Torn account ['+accountId+'].');
 }
 refreshIdentity();
 const identityTimer=setInterval(refreshIdentity,2500);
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
 function recordTestMessage(raw){
  const current=identityFromPage();
  if(!current||!accountValid(accountId)||current.id!==accountId){message('Cannot verify the logged-in Torn account. Test reward not added.',true);return false;}
  const parsed=parseRewardText(raw);
  if(!parsed||!TYPES.includes(parsed.type)){message('That message is not a recognized reward confirmation.',true);return false;}
  if(ledger.length>=10000){message('10,000-entry limit reached.',true);return false;}
  const entry={id:'test:'+current.id+':'+Date.now()+':'+(crypto.randomUUID?.()||Math.random()),date:new Date().toISOString(),type:parsed.type,name:parsed.name,qty:parsed.qty,bucks:parsed.bucks,source:'test'};
  ledger.push(entry);
  if(saveLedger()){renderLedger();message('TEST recorded: '+parsed.type+(parsed.name?' — '+parsed.name:'')+'.');return true;}
  ledger.pop();return false;
 }
 const testSamples={gift:'You found a mystery gift',chest:'You found a bronze chest',key:'You found a silver key',pickup:'You find a Bottle of Christmas Cocktail',purchase:'You purchased a Bottle of Christmas Cocktail for 15 Christmas Bucks'};
 for(const [label,raw] of Object.entries(testSamples))$('test-'+label).addEventListener('click',()=>recordTestMessage(raw));
 $('test-custom').addEventListener('click',()=>recordTestMessage($('test-message').value.trim()));
 $('test-clear').addEventListener('click',()=>{
  const current=identityFromPage();
  if(!current||current.id!==accountId){message('Logged-in Torn account could not be verified.',true);return;}
  const n=ledger.filter(e=>e.source==='test').length;
  if(!n){message('There are no TEST entries to remove.');return;}
  if(!confirm('Remove '+n+' TEST entries? Your genuine and manually recorded rewards will remain.'))return;
  const backup=ledger;ledger=ledger.filter(e=>e.source!=='test');
  if(saveLedger()){renderLedger();message('Removed '+n+' TEST entries.');}else ledger=backup;
 });
 function candidateVisible(el){
  if(!(el instanceof HTMLElement)||!el.isConnected||el.closest('#'+ID+'-panel'))return false;
  const style=getComputedStyle(el);if(style.display==='none'||style.visibility==='hidden')return false;
  const rect=el.getBoundingClientRect();return rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight;
 }
 const validRewardSelector='[role="alert"], [role="status"], [class*="toast" i], [class*="notification" i], [class*="reward" i], [class*="popup" i], [class*="modal" i]';
 function inspectRewards(root){
  if(!accountId||document.hidden||!document.hasFocus()||!document.querySelector('.items-layer'))return;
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
 let visibleRewardSignature='',visibleRewardClearAt=0;
 function gameLeftPanel(){
  const root=gameRoot();if(!root)return null;
  const rr=root.getBoundingClientRect();
  const nodes=[...root.querySelectorAll('[class*="left" i],[class*="game" i],[class*="screen" i],[class*="panel" i],[class*="stage" i]')].filter(el=>{
   if(el.closest('#'+ID+'-panel,#'+ID+'-decoder'))return false;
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
   const el=node.parentElement;if(!el||el.closest('#'+ID+'-panel,#'+ID+'-decoder'))continue;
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
  if(!accountId||document.hidden||!document.hasFocus())return;
  const current=visibleGameReward();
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
 try{const initial=visibleGameReward();if(initial){const r=initial.parsed;visibleRewardSignature=[accountId,r.type,r.name,r.qty,r.bucks,initial.text].join('|').toLowerCase();}}catch(_){}
 const activeRewardTimer=setInterval(scanActiveReward,450);
 // Mark initially present messages as already displayed to avoid recording stale history.
 if(document.querySelector('.items-layer'))document.querySelectorAll(validRewardSelector).forEach(el=>{
  const raw=(el.innerText||el.textContent||'').trim();if(raw.length<=280){const result=parseRewardText(raw);if(result)seenMessages.add([accountId,result.type,result.name,result.qty,result.bucks,raw].join('|').toLowerCase());}
 });
 const rewardObserver=new MutationObserver(changes=>{
  if(document.hidden||!document.hasFocus())return;
  for(const change of changes){for(const node of change.addedNodes){if(node.nodeType===1)inspectRewards(node);}}
 });
 rewardObserver.observe(document.body,{childList:true,subtree:true});
 $('export').addEventListener('click',()=>{
  if(!identity||!accountValid(accountId)){message('Account identity unavailable.',true);return;}
  const data={format:'ChristmasTownCompassInventory',version:1,playerId:accountId,playerName:identity.name,exportedAt:new Date().toISOString(),entries:ledger,prices:customPrices};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='Christmas_Town_Inventory_'+accountId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
 });
 $('import').addEventListener('change',async event=>{
  const file=event.target.files?.[0];event.target.value='';if(!file)return;
  if(!identity||!accountValid(accountId)){message('Account identity unavailable.',true);return;}
  if(file.size>3_000_000){message('Backup too large (3 MB maximum).',true);return;}
  try{
   const data=JSON.parse(await file.text());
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
 });

 applyColors();scan();
 // Poll only local, active-page DOM; no outside-range network queries, game requests, or off-tab alerts.
 // The native game determines how far away objects enter its loaded map DOM.
 const timer=setInterval(scan,350);
 window.addEventListener('pagehide',()=>{clearInterval(identityTimer);clearInterval(activeRewardTimer);rewardObserver.disconnect();clearInterval(timer);compass.remove();if(compassHost?.dataset.bftdCtPositionOwned==='1'){compassHost.style.position=originalHostPosition;delete compassHost.dataset.bftdCtPositionOwned;}panel.remove();css.remove();},{once:true});
 // Town Tools (v1.2.5): independent design informed by feature comparison with
 // Christmas Town Helper+ (MIT). No source code from that script is embedded.
 // Active document only, no new fetch/XHR, no automatic game actions.
 const TOOLS_KEY='ct-compass-town-tools-v125';
 const toolsDefault={autoGameHints:true,garlandHints:true,typoHints:true,clawHints:true,showNearby:true,showNPCs:true,showSanta:true,showGrinch:true,wideMap:false,clearMapShading:true,hideFog:false,joystick:false,wordHints:true,hangmanHints:true,cleanWreath:false,cleanSnowball:false,showStatus:true,gingerbreadHints:true,presentPickHints:true,spinWheelHints:true,couponHints:true,giftShopHints:true,grinchHints:true,npcColor:'#ff7d45',santaColor:'#ffdf60',grinchColor:'#58e26e'};
 let toolsStored={};try{toolsStored=JSON.parse(localStorage.getItem(TOOLS_KEY)||'{}')||{};}catch(_){}
 const townPrefs={...toolsDefault,...toolsStored};
 function saveTools(){try{localStorage.setItem(TOOLS_KEY,JSON.stringify(townPrefs));}catch(_){}}
 const toolCss=document.createElement('style');toolCss.id=ID+'-town-css';toolCss.textContent=`
 #${ID}-panel .ct-town{display:none;border-top:1px solid #455d6c;padding:10px;background:#202f3c;color:#e9f3fa}
 #${ID}-panel.ct-town-open .ct-town{display:block}
 #${ID}-panel .ct-town-toolbar{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}
 #${ID}-panel .ct-town-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
 #${ID}-panel .ct-town-card{border:1px solid #526c7b;background:#283e4e;padding:10px;border-radius:7px;min-width:0}
 #${ID}-panel .ct-town-card h4{font-size:13px;margin:0 0 7px;color:#d6edf8}
 #${ID}-panel .ct-town-card label{display:flex;align-items:center;gap:5px;margin:5px 0}
 #${ID}-panel .ct-town-card input:not([type=checkbox]),#${ID}-panel .ct-town-card select{width:100%;min-width:0;border-radius:5px;background:#192b38;color:#fff;border:1px solid #607c8d;padding:6px}
 #${ID}-panel .ct-town-card input[type=color]{width:34px;min-width:34px;height:25px;padding:0}
 #${ID}-panel .ct-town-solver{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 #${ID}-panel .ct-town-solver select{font-size:12px}
 #${ID}-panel .ct-town-pills{display:flex;gap:4px;flex-wrap:wrap}
 #${ID}-panel .ct-town-pill{border:1px solid #526f84;padding:3px 6px;border-radius:8px;background:#1e3443;font-size:11px}
 #${ID}-panel .ct-town-result{padding:7px;border-radius:5px;background:#1b3441;min-height:27px;overflow-wrap:anywhere;margin:7px 0}
 #${ID}-panel .ct-town-scroll{max-height:180px;overflow:auto;font-size:12px;line-height:1.55}
 #${ID}-panel .ct-town-note{font-size:11px;color:#b4ccdb}
 #${ID}-panel .ct-town-smallbuttons{display:flex;gap:5px;flex-wrap:wrap}
 #${ID}-panel button[disabled]{opacity:.45;cursor:not-allowed}
 #${ID}-joystick{position:fixed;right:17px;bottom:23px;z-index:9999;width:135px;height:135px;border-radius:50%;background:#142a38df;border:2px solid #7096ad;display:none;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:5px;gap:3px;touch-action:none;user-select:none}
 #${ID}-joystick button{background:#254457;color:white;border:1px solid #89aabd;border-radius:9px;font-size:20px;touch-action:none}
 #${ID}-joystick button[data-dir=up]{grid-column:2;grid-row:1}
 #${ID}-joystick button[data-dir=left]{grid-column:1;grid-row:2}
 #${ID}-joystick button[data-dir=right]{grid-column:3;grid-row:2}
 #${ID}-joystick button[data-dir=down]{grid-column:2;grid-row:3}
 #${ID}-joystick button[data-dir=close]{grid-column:2;grid-row:2;font-size:13px}
 #christmastownroot .ct-user[data-bftd-npc-type]::after{content:'';position:absolute;inset:-5px;border-radius:50%;border:3px solid var(--bftd-npc-color);box-shadow:0 0 8px var(--bftd-npc-color);pointer-events:none;z-index:30}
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
 #${ID}-panel .ct-live-hints{display:flex;align-items:center;gap:8px;white-space:nowrap;border-top:1px solid #445b69;padding:7px 10px;background:#1b3441;color:#d8f5e1;min-width:0}
 #${ID}-panel .ct-live-hints[hidden]{display:none!important}
 #${ID}-panel .ct-live-hints span{overflow-x:auto;white-space:nowrap;flex:1;min-width:0;scrollbar-width:thin}
 #${ID}-panel .ct-live-hints strong{flex-shrink:0}
 /* Cosmetic compass vignette only. Never hide the map, world, items or input controls. */
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="surface"]{background-image:none!important;background-color:transparent!important;box-shadow:none!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="image"]{visibility:hidden!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="svg"] :is(circle,path,ellipse,rect,polygon):not([data-bftd-keep-direction]){fill:transparent!important;stroke:transparent!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-before]::before,
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-after]::after{background-image:none!important;background-color:transparent!important;box-shadow:none!important;border-color:transparent!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade="host"]{box-shadow:none!important;background-image:var(--bftd-map-clean-background,none)!important}
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-before-image]::before,
 #christmastownroot.bftd-map-clear [data-bftd-map-shade-after-image]::after{visibility:hidden!important}
 #christmastownroot.bftd-map-fogless .wb_fog{display:none!important}
 #christmastownroot.bftd-clean-wreath img[alt='christmas wreath']{opacity:.15!important}
 #christmastownroot.bftd-clean-snowball div[class^='moving-block'] img[alt^='santa']{opacity:.2!important}
 `;
 document.head.appendChild(toolCss);
 const town=document.createElement('section');town.className='ct-town';town.id=ID+'-town';
 town.innerHTML=`<div class="ct-town-toolbar"><b>Town Tools</b><button type="button" data-tab="near">Nearby</button><button type="button" data-tab="chest">Chest code</button><button type="button" data-tab="games">Mini-game hints</button><button type="button" data-tab="display">Map & controls</button></div>
 <div class="ct-town-grid">
 <div class="ct-town-card" data-section="near"><h4>📍 Nearby objects</h4><div id="${ID}-nearby" class="ct-town-scroll">Waiting for Christmas Town map…</div><p class="ct-town-note">Only objects already drawn on the active map. Coordinates are relative to your character.</p><div id="${ID}-bonuses" class="ct-town-note"></div></div>
 <div class="ct-town-card" data-section="chest" hidden><h4>🗃️ Combination Chest Decoder</h4><p class="ct-town-note">The decoder can automatically open beside a visible combination-chest popup. Move it by dragging the title bar, or open it manually.</p><button type="button" id="${ID}-open-decoder">Open chest decoder</button> <label class="ct-town-note" style="display:inline-flex;align-items:center;gap:4px"><input type="checkbox" id="${ID}-chest-auto" checked> Auto-open beside combination chests</label><p class="ct-town-note">Change the digits and press Unlock in Torn itself. The decoder mirrors the displayed digits and records confirmed feedback. Standalone mode retains manual entry. The tool never submits guesses.</p></div>
 <div class="ct-town-card" data-section="games" hidden><h4>🎮 Mini-game hints</h4><label><input type="checkbox" data-pref="autoGameHints"> Read visible game details automatically</label><div id="${ID}-game-status" class="ct-town-result" aria-live="polite">No active minigame detected.</div><label><input type="checkbox" data-pref="wordHints"> Word Fixer</label><input id="${ID}-jumble" placeholder="Type scrambled word"><div id="${ID}-word-answer" class="ct-town-result"></div><label><input type="checkbox" data-pref="hangmanHints"> Hangman suggestions</label><input id="${ID}-hang-pattern" placeholder="Pattern e.g. _ A _ _ A"><input id="${ID}-hang-wrong" placeholder="Wrong letters e.g. B C D"><div id="${ID}-hang-answer" class="ct-town-result"></div><h4>⏱️ Typocalypse</h4><label><input type="checkbox" data-pref="typoHints"> Live word queue</label><div id="${ID}-typo" class="ct-town-result"></div><h4>🎁 Santa Clawz</h4><label><input type="checkbox" data-pref="clawHints"> Santa Clawz helper</label><div id="${ID}-claw" class="ct-town-result"></div><h4>🎄 Garland Assemble</h4><label><input type="checkbox" data-pref="garlandHints"> Live 5×5 solver and board guide</label><div id="${ID}-garland" class="ct-town-result"></div><button type="button" id="${ID}-garland-solve">Recalculate visible garland</button><h4>🎯 Other Christmas Town minigames</h4><label><input type="checkbox" data-pref="gingerbreadHints"> Gingerbread Men</label><label><input type="checkbox" data-pref="presentPickHints"> Present Pick / Pick your present</label><label><input type="checkbox" data-pref="spinWheelHints"> Spin The Wheel</label><label><input type="checkbox" data-pref="couponHints"> Coupon Exchange</label><label><input type="checkbox" data-pref="giftShopHints"> Gift Shop</label><p class="ct-town-note">These additional switches reserve separate per-game preferences. Assistive displays for these games are not yet fully implemented.</p><p class="ct-town-note">Read-only assistance from the currently visible game. No automatic play, clicks, answer submissions or extra requests. Puzzle suggestions may need checking when the game changes its markup.</p></div>
 <div class="ct-town-card" data-section="display" hidden><h4>🗺️ Display & manual controls</h4><label><input type="checkbox" data-pref="wideMap"> Expand map layout</label><label><input type="checkbox" data-pref="clearMapShading"> Clear circular map shading</label><label><input type="checkbox" data-pref="hideFog"> Hide helper fog overlays</label><label><input type="checkbox" data-pref="joystick"> Show touch D-pad</label><label><input type="checkbox" data-pref="cleanWreath"> Reduce wreath decoration opacity</label><label><input type="checkbox" data-pref="cleanSnowball"> Reduce Snowball Shooter visual clutter</label><label><input type="checkbox" data-pref="showNearby"> Show nearby object list</label><label><input type="checkbox" data-pref="showStatus"> Show ornament bonuses if visible</label><p class="ct-town-note">The D-pad only sends directional key events while physically held. No unattended movement.</p></div>
 </div>`;
 const settingsBody=panel.querySelector('.bftd-body');
 const liveHints=document.createElement('div');liveHints.className='ct-live-hints';liveHints.hidden=true;liveHints.setAttribute('role','status');liveHints.innerHTML='<strong></strong><span tabindex="0"></span>';panel.insertBefore(liveHints,settingsBody);
 settingsBody.appendChild(town);
 panel.classList.add('ct-town-open');
 for(const tab of town.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{for(const el of town.querySelectorAll('[data-section]'))el.hidden=el.dataset.section!==tab.dataset.tab;});
 // All ring colour controls share one settings grid; NPC colours use the Town Tools storage key.
 for(const [pref,label,visible] of [['santaColor','Santa','showSanta'],['grinchColor','Grinch','showGrinch'],['npcColor','Other NPCs','showNPCs']]){
  const box=document.createElement('div');box.className='bftd-item-setting';
  const row=document.createElement('label');row.className='bftd-color';row.textContent=label+' ring';
  const pick=document.createElement('input');pick.type='color';pick.dataset.npcColor=pref;pick.value=townPrefs[pref];
  pick.setAttribute('aria-label',label+' ring colour');
  pick.addEventListener('input',()=>{townPrefs[pref]=pick.value;saveTools();markNPCs();});
  row.append(pick);box.append(row);colorsBox.append(box);
  const labelToggle=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=!!townPrefs[visible];
  labelToggle.append(checkbox,document.createTextNode(label+' NPC ring'));
  checkbox.addEventListener('change',()=>{townPrefs[visible]=checkbox.checked;saveTools();markNPCs();});
  filtersBox.append(labelToggle);
 }
 for(const el of town.querySelectorAll('[data-pref]')){
  const key=el.dataset.pref;if(!(key in townPrefs))continue;
  if(el.type==='checkbox')el.checked=!!townPrefs[key];else el.value=townPrefs[key];
  el.addEventListener('change',()=>{townPrefs[key]=el.type==='checkbox'?el.checked:el.value;saveTools();updateTownAppearance();if(key==='wideMap')updateMapButton();});
 }
 const joystick=document.createElement('div');joystick.id=ID+'-joystick';joystick.innerHTML='<button data-dir="up" aria-label="Move up">▲</button><button data-dir="left" aria-label="Move left">◀</button><button data-dir="close" aria-label="Hide D-pad">×</button><button data-dir="right" aria-label="Move right">▶</button><button data-dir="down" aria-label="Move down">▼</button>';
 document.body.appendChild(joystick);
 let pressedDir=null,pressedPointer=null;
 const dirKeys={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
 function sendKey(name,down){const code=dirKeys[name];if(!code)return;const n={ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39}[code];document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:code,code,keyCode:n,which:n,bubbles:true}));}
 function releaseDirection(){if(pressedDir){sendKey(pressedDir,false);pressedDir=null;pressedPointer=null;}}
 joystick.addEventListener('pointerdown',e=>{const btn=e.target.closest('button[data-dir]');if(!btn)return;e.preventDefault();const dir=btn.dataset.dir;if(dir==='close'){townPrefs.joystick=false;saveTools();for(const el of town.querySelectorAll('[data-pref=joystick]'))el.checked=false;updateTownAppearance();return;}releaseDirection();pressedDir=dir;pressedPointer=e.pointerId;try{btn.setPointerCapture(e.pointerId);}catch(_){}sendKey(dir,true);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,releaseDirection);
 window.addEventListener('blur',releaseDirection);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseDirection();});
 // Match viewport-sized decorative compass overlays without changing game visibility,
 // map loading, loaded tiles, movement targets or item detection.
 function mapShadeImage(bg){return /radial-gradient\(|(?:compass|vignette|map[-_]?overlay)[^/]*\.(?:png|svg|webp|gif)/i.test(String(bg||''));}
 function splitMapBackground(value){
  const result=[];let start=0,depth=0,quote='';
  for(let i=0;i<value.length;i++){const c=value[i];if(quote){if(c===quote&&value[i-1]!=='\\')quote='';continue;}if(c==='"'||c==="'"){quote=c;continue;}if(c==='(')depth++;else if(c===')')depth--;else if(c===','&&depth===0){result.push(value.slice(start,i).trim());start=i+1;}}
  result.push(value.slice(start).trim());return result;
 }
 function mapShadeStyle(style){
  const bg=String(style.backgroundImage||'');
  const shadow=String(style.boxShadow||'');
  return mapShadeImage(bg)
   ||(shadow.includes('inset')&&/\b(?:[5-9]\d|[1-9]\d{2,})px\b/.test(shadow));
 }
 function isMapDecorationName(name){
  return /(?:^|[^a-z])(?:map[-_]?compass|compass(?:[-_]?(?:overlay|mask|rose|background|shade|circle|ring))?|vignette|map[-_]?shading|map[-_]?shade)(?:[^a-z]|$)/i.test(name)
   ||/^(?:compass|mapCompass|compassOverlay|compassRose|compassMask|mapVignette)/i.test(name);
 }
 function updateMapShading(root){
  root.classList.toggle('bftd-map-clear',!!townPrefs.clearMapShading);
  if(!townPrefs.clearMapShading){
   for(const el of root.querySelectorAll('[data-bftd-map-shade],[data-bftd-map-shade-before],[data-bftd-map-shade-after],[data-bftd-map-shade-before-image],[data-bftd-map-shade-after-image]')){
    el.removeAttribute('data-bftd-map-shade');el.removeAttribute('data-bftd-map-shade-before');el.removeAttribute('data-bftd-map-shade-after');el.removeAttribute('data-bftd-map-shade-before-image');el.removeAttribute('data-bftd-map-shade-after-image');el.style.removeProperty('--bftd-map-clean-background');
   }
   return;
  }
  const maps=[...root.querySelectorAll('.map-overview')];
  for(const map of maps){
   const mr=map.getBoundingClientRect();if(mr.width<140||mr.height<140)continue;
   const candidates=[map,...map.querySelectorAll(':scope > *, :scope > * > *, [class*="compass" i], [id*="compass" i], [class*="vignette" i], [class*="overlay" i], img[src*="compass" i], svg')];
   for(const el of new Set(candidates)){
    if(el.id===ID+'-compass'||el.closest('#'+ID+'-compass,#'+ID+'-panel,.items-layer,.ct-item,.ct-user')||el.matches('button,input,select,textarea,a,[role="button"]'))continue;
    const r=el.getBoundingClientRect(),big=r.width>=mr.width*.65&&r.height>=mr.height*.65;
    if(!big)continue;
    const isHost=el===map||el.matches('#world,.user-map-container')||el.contains(map.querySelector('#world'))||!!el.querySelector('.items-layer,.ct-user');
    const cls=(typeof el.className==='string'?el.className:el.getAttribute('class')||'');
    const name=[el.id,cls,el.getAttribute('src'),el.getAttribute('aria-label')].join(' ');
    const named=isMapDecorationName(name),style=getComputedStyle(el);
    for(const side of ['before','after']){
     const attr='data-bftd-map-shade-'+side;
     if(el.hasAttribute(attr))continue;
     const pseudo=getComputedStyle(el,'::'+side);
     if(pseudo.content!=='none'&&pseudo.content!=='normal'&&(mapShadeStyle(pseudo)||named))el.setAttribute(attr,'');
     if(mapShadeImage(pseudo.content))el.setAttribute(attr+'-image','');
    }
    if(el.hasAttribute('data-bftd-map-shade'))continue;
    if(isHost){
     // On the viewport itself only strip a confirmed decorative inset shadow.
     if((el===map&&mapShadeImage(style.backgroundImage))||(String(style.boxShadow).includes('inset')&&mapShadeStyle(style))){
      const layers=splitMapBackground(style.backgroundImage||'none').filter(bg=>!mapShadeImage(bg));
      el.style.setProperty('--bftd-map-clean-background',layers.join(', ')||'none');
      el.setAttribute('data-bftd-map-shade','host');
     }
     continue;
    }
    if(el.querySelector('button,input,select,textarea,a,[role="button"],#world,.items-layer,.ct-user'))continue;
    // Named compass images/graphics are decoration; leave cardinal text nodes intact.
    if(named&&el.matches('img'))el.setAttribute('data-bftd-map-shade','image');
    else if(named&&el.matches('svg'))el.setAttribute('data-bftd-map-shade','svg');
    else if((named||mapShadeStyle(style))&&(style.position==='absolute'||style.position==='fixed'||named)){
     el.setAttribute('data-bftd-map-shade','surface');
     for(const graphic of el.querySelectorAll('svg,img')){
      if(graphic.getBoundingClientRect().width>=mr.width*.65&&graphic.getBoundingClientRect().height>=mr.height*.65){
       graphic.setAttribute('data-bftd-map-shade',graphic.matches('svg')?'svg':'image');
      }
     }
    }
   }
  }
 }
 function updateTownAppearance(){const root=gameRoot();if(root){updateMapShading(root);root.classList.toggle('bftd-map-wide',townPrefs.wideMap);root.classList.toggle('bftd-map-fogless',townPrefs.hideFog);root.classList.toggle('bftd-clean-wreath',townPrefs.cleanWreath);root.classList.toggle('bftd-clean-snowball',townPrefs.cleanSnowball);}
  joystick.style.display=townPrefs.joystick?'grid':'none';
 }
 function markNPCs(){const root=gameRoot();if(!root)return;for(const npc of root.querySelectorAll('.ct-user.npc')){
  const svg=npc.querySelector('svg');const colors=[svg?.getAttribute('fill'),svg?.querySelector('[fill]')?.getAttribute('fill')].filter(Boolean).map(x=>x.toLowerCase());
  const santa=colors.some(x=>x==='#fa5b27');const identity=(npc.getAttribute('data-name')||npc.getAttribute('title')||npc.getAttribute('aria-label')||npc.textContent||'').toLowerCase();const grinch=!santa&&(/grinch/.test(identity)||npc.className.toString().toLowerCase().includes('grinch'));const enabled=santa?townPrefs.showSanta:grinch?townPrefs.showGrinch:townPrefs.showNPCs;
  if(enabled){npc.dataset.bftdNpcType=santa?'santa':grinch?'grinch':'npc';npc.style.setProperty('--bftd-npc-color',santa?townPrefs.santaColor:grinch?townPrefs.grinchColor:townPrefs.npcColor);}else{delete npc.dataset.bftdNpcType;npc.style.removeProperty('--bftd-npc-color');}
 }}
 function nearestObjects(){const root=gameRoot();if(!root||!townPrefs.showNearby)return;
  const list=town.querySelector('#'+ID+'-nearby');const layer=root.querySelector('.items-layer');const pos=playerPosition(layer);
  const items=[];for(const node of root.querySelectorAll('.items-layer .ct-item')){
   const k=itemType(node);if(!k)continue;const pt=center(node);const dist=pos?Math.hypot(pt.x-pos.x,pt.y-pos.y):NaN;
   items.push({k,dist,x:pt.x,y:pt.y});
  }
  items.sort((a,b)=>(a.dist||Infinity)-(b.dist||Infinity));list.replaceChildren();
  if(!items.length){list.textContent='No items loaded in the active map.';return;}
  for(const rec of items.slice(0,30)){const row=document.createElement('div');row.className='ct-town-pill';row.style.marginBottom='4px';row.style.borderLeft='3px solid '+settings.colors[rec.k];row.textContent=defs[rec.k][0]+(Number.isFinite(rec.dist)?' · '+Math.round(rec.dist)+'px from character':' · currently loaded');list.append(row);}
 }
 function syncOrnaments(){const node=town.querySelector('#'+ID+'-bonuses');if(!townPrefs.showStatus){node.textContent='';return;}const text=[...document.querySelectorAll('.rateBonus')].map(x=>x.textContent.trim()).filter(Boolean)[0];node.textContent=text||'Bonus indicators will appear when Torn exposes them.';}
 // Combination chest decoder: independent floating UI, user-controlled clues.
 // Codes are permutations of 3 different digits in [1..9], hence 9*8*7=504.
 const DECODER_KEY='ct-compass-decoder-v127';
 let decoderSaved={};try{decoderSaved=JSON.parse(localStorage.getItem(DECODER_KEY)||'{}')||{};}catch(_){}
 const decoderState={minimized:false,left:null,top:null,...decoderSaved};
 const DECODER_AUTO_KEY='ct-compass-auto-chest-v128';
 let decoderAutoEnabled=true;try{decoderAutoEnabled=localStorage.getItem(DECODER_AUTO_KEY)!=='false';}catch(_){}
 const decoderAutoCheck=town.querySelector('#'+ID+'-chest-auto');
 if(decoderAutoCheck){decoderAutoCheck.checked=decoderAutoEnabled;decoderAutoCheck.addEventListener('change',()=>{decoderAutoEnabled=decoderAutoCheck.checked;try{localStorage.setItem(DECODER_AUTO_KEY,String(decoderAutoEnabled));}catch(_){ }if(!decoderAutoEnabled&&autoDecoderShown)hideAutoDecoder();});}
 const decoder=document.createElement('section');decoder.id=ID+'-decoder';
 decoder.setAttribute('aria-label','Combination chest decoder');
 decoder.innerHTML=`<div class="ct-dec-head" id="${ID}-decoder-head"><span id="${ID}-candidate-count">CHEST HELPER</span><div class="ct-dec-head-actions"><button type="button" id="${ID}-decoder-min" title="Minimize or expand">↕</button><button type="button" id="${ID}-decoder-close" title="Close">×</button></div></div>
 <div class="ct-dec-content"><button type="button" class="ct-dec-suggestion" id="${ID}-chest-hint" title="Put this suggestion in the entry boxes">TRY: 1 5 9</button>
 <div class="ct-dec-lock" id="${ID}-lock"><div class="ct-dec-reel">1</div><div class="ct-dec-reel">5</div><div class="ct-dec-reel">9</div></div>
 <div class="ct-dec-entry"><input id="${ID}-digit1" aria-label="First digit" maxlength="1" inputmode="numeric" autocomplete="off"><input id="${ID}-digit2" aria-label="Second digit" maxlength="1" inputmode="numeric" autocomplete="off"><input id="${ID}-digit3" aria-label="Third digit" maxlength="1" inputmode="numeric" autocomplete="off"></div>
 <div class="ct-dec-feedback" aria-label="Feedback controls"><button type="button" data-dec-fb="0" data-state="red" aria-label="First digit feedback red">R</button><button type="button" data-dec-fb="1" data-state="red" aria-label="Second digit feedback red">R</button><button type="button" data-dec-fb="2" data-state="red" aria-label="Third digit feedback red">R</button></div>
 <div class="ct-dec-actions"><button type="button" id="${ID}-reset-guess">RESET</button><button type="button" id="${ID}-check-guess">CHECK</button></div>
 <div class="ct-dec-error" id="${ID}-chest-error" role="status" aria-live="polite"></div>
 <div class="ct-dec-check-label">Checks</div><div class="ct-dec-history" id="${ID}-guess-log"></div>
 <p class="ct-dec-help">R = not in code · O = wrong position · G = correct position. Tap each colour to cycle R → O → G. Enter the feedback shown by Torn, then CHECK.</p></div>`;
 document.body.appendChild(decoder);
 const decoderCss=document.createElement('style');decoderCss.id=ID+'-decoder-style';decoderCss.textContent=`
 #${ID}-decoder{position:fixed;z-index:99998;left:18px;top:110px;width:230px;max-width:calc(100vw - 16px);border:1px solid #324d5f;border-radius:8px;background:linear-gradient(160deg,#34424e,#202c38);color:#d8e9f4;box-shadow:0 10px 26px #0008;padding:10px;font:12px Arial,system-ui,sans-serif;box-sizing:border-box;display:none;touch-action:auto}
 #${ID}-decoder *{box-sizing:border-box}
 #${ID}-decoder .ct-dec-head{display:flex;align-items:center;justify-content:space-between;min-height:23px;margin-bottom:8px;cursor:move;touch-action:none;color:#8bdaff;font-weight:bold}
 #${ID}-decoder .ct-dec-head-actions{display:flex;gap:7px}
 #${ID}-decoder button{cursor:pointer;color:white;border-radius:5px;border:1px solid #455766;font-weight:bold;font:inherit}
 #${ID}-decoder .ct-dec-head-actions button{background:#346788;border:0;width:27px;height:27px;border-radius:50%;font-size:16px}
 #${ID}-decoder #${ID}-decoder-close{background:#a83944;font-size:21px;line-height:1}
 #${ID}-decoder .ct-dec-suggestion{width:100%;padding:7px 3px;background:#1c3837;color:#7ded92;font-size:14px;font-weight:800;border:0;box-shadow:inset 0 0 8px #0006;margin-bottom:7px;min-height:30px}
 #${ID}-decoder .ct-dec-suggestion.ct-dec-solved{color:#faff85;box-shadow:0 0 7px #fcda4d88}
 #${ID}-decoder .ct-dec-lock{height:72px;display:flex;gap:2px;align-items:center;justify-content:center;padding:6px 8px;border-radius:4px;margin-bottom:5px;background:repeating-linear-gradient(90deg,#343027 0px,#4b4434 6px,#29291e 10px,#4b4536 14px);border:4px solid #1b2020;box-shadow:inset 0 0 17px #000b}
 #${ID}-decoder .ct-dec-reel{width:43px;height:52px;display:flex;align-items:center;justify-content:center;font:27px Georgia,serif;color:#ddd1b6;border-left:2px solid #090b0a80;border-right:2px solid #c7b9a03b;background:linear-gradient(#4e4737,#716753 35%,#5c5445 54%,#403b31);text-shadow:1px 1px 2px #000}
 #${ID}-decoder .ct-dec-entry{display:flex;gap:5px;margin-bottom:5px}
 #${ID}-decoder .ct-dec-entry input{width:33.333%;text-align:center;background:#1c2b36;border:1px solid #4f697d;border-radius:4px;color:#fff;height:26px;font-size:17px}
 #${ID}-decoder .ct-dec-feedback{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px}
 #${ID}-decoder .ct-dec-feedback button{height:33px;font-size:14px;font-weight:800;text-shadow:0 1px 2px #0008}
 #${ID}-decoder [data-state=red]{background:#8c4140}
 #${ID}-decoder [data-state=orange]{background:#b47a25}
 #${ID}-decoder [data-state=green]{background:#308754}
 #${ID}-decoder .ct-dec-actions{display:grid;grid-template-columns:1fr 2.25fr;gap:6px}
 #${ID}-decoder .ct-dec-actions button{height:33px;background:#217bad;font-weight:700}
 #${ID}-decoder #${ID}-reset-guess{border:1px solid #ac5255;color:#df7777;background:transparent;font-size:10px}
 #${ID}-decoder .ct-dec-error{font-size:11px;color:#ffafab;margin:4px 0;min-height:0}
 #${ID}-decoder .ct-dec-history{max-height:135px;overflow-y:auto;margin-top:5px;border-top:1px solid #465360}
 #${ID}-decoder .ct-dec-logrow{padding:4px 2px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #5a66703b}
 #${ID}-decoder .ct-dec-logdigits{display:flex;gap:3px}
 #${ID}-decoder .ct-dec-logdigits b{display:inline-flex;width:25px;height:25px;align-items:center;justify-content:center;color:white;border-radius:3px}
 #${ID}-decoder .ct-dec-help{font-size:10px;line-height:1.35;color:#a8b9c5;margin:8px 0 0}
 #${ID}-decoder.ct-dec-native .ct-dec-entry,#${ID}-decoder.ct-dec-native .ct-dec-feedback,#${ID}-decoder.ct-dec-native .ct-dec-actions,#${ID}-decoder.ct-dec-native .ct-dec-help{display:none!important}
 #${ID}-decoder.ct-dec-native .ct-dec-lock{height:44px;background:#182733;border:0;padding:2px;box-shadow:none}
 #${ID}-decoder.ct-dec-native .ct-dec-reel{height:36px;width:44px;border:1px solid #627681;border-radius:4px;font:700 23px Arial;color:#fff}
 #${ID}-decoder .ct-dec-check-label{font-weight:700;color:#dcebf1;margin-top:5px}
 #${ID}-decoder.ct-dec-minimized .ct-dec-content{display:none}
 #${ID}-decoder.ct-dec-minimized{width:230px;padding-bottom:3px}
 @media(max-width:480px){#${ID}-decoder{top:75px;left:8px;width:222px}}

 #${ID}-decoder.ct-dec-inplace{max-width:none;background:transparent;border:0;box-shadow:none;overflow:visible;padding:5px;pointer-events:none;display:flex;flex-direction:column;z-index:99998}
 #${ID}-decoder.ct-dec-inplace .ct-dec-head,#${ID}-decoder.ct-dec-inplace .ct-dec-suggestion,#${ID}-decoder.ct-dec-inplace .ct-dec-feedback,#${ID}-decoder.ct-dec-inplace .ct-dec-actions,#${ID}-decoder.ct-dec-inplace .ct-dec-history,#${ID}-decoder.ct-dec-inplace .ct-dec-error{pointer-events:auto;background-color:#233442e8;border-radius:5px;padding:4px}
 #${ID}-decoder.ct-dec-inplace .ct-dec-content{display:flex;flex:1;flex-direction:column;min-height:0}
 #${ID}-decoder.ct-dec-inplace .ct-dec-lock,#${ID}-decoder.ct-dec-inplace .ct-dec-entry{display:none!important}
 #${ID}-decoder.ct-dec-inplace .ct-dec-suggestion{align-self:center;max-width:240px}
 #${ID}-decoder.ct-dec-inplace .ct-dec-feedback{margin-top:auto;align-self:center;width:min(230px,95%)}
 #${ID}-decoder.ct-dec-inplace .ct-dec-actions{align-self:center;width:min(230px,95%)}
 #${ID}-decoder.ct-dec-inplace .ct-dec-history{max-height:60px;align-self:stretch;overflow:auto}
 #${ID}-decoder.ct-dec-inplace .ct-dec-help{display:none}
 #${ID}-decoder.ct-dec-inplace .ct-dec-head{flex-shrink:0}
 `;document.head.appendChild(decoderCss);
 const decInput=[1,2,3].map(n=>decoder.querySelector('#'+ID+'-digit'+n));
 const decReels=[...decoder.querySelectorAll('.ct-dec-reel')];
 const decColors={red:'#8c4140',orange:'#b47a25',green:'#308754'};
 let chestCodes=[],guessHistory=[],suggestion=null;
 function allChestCodes(){const arr=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)for(let c=1;c<=9;c++)if(a!==b&&a!==c&&b!==c)arr.push([a,b,c]);return arr;}
 function codeFeedback(answer,guess){return guess.map((digit,i)=>answer[i]===digit?'green':answer.includes(digit)?'orange':'red');}
 function chooseChestGuess(){
  if(!chestCodes.length)return null;
  if(!guessHistory.some(g=>g.feedback.every(Boolean)))return [1,5,9];
  if(chestCodes.length===1)return [...chestCodes[0]];
  const locked=[null,null,null],known=new Set();
  for(let i=0;i<3;i++){
   const val=chestCodes[0][i];
   if(chestCodes.every(p=>p[i]===val)){locked[i]=val;known.add(val);}
  }
  const confirmed=guessHistory.filter(g=>g.feedback.every(Boolean));
  const guessed=new Set(confirmed.flatMap(g=>g.guess));
  // Match the Helper+ third-turn three-untested-digit scan.
  if(confirmed.length===2){
   const candidates=[1,2,3,4,5,6,7,8,9].filter(x=>!known.has(x));
   candidates.sort((a,b)=>Number(guessed.has(a))-Number(guessed.has(b)));
   if(candidates.length>=3)return candidates.slice(0,3);
  }
  let best=chestCodes[0],bestScore=-Infinity;
  for(const code of chestCodes){
   let score=0;
   code.forEach((d,i)=>{if(locked[i]===d)score+=100;if(!guessed.has(d))score+=50;});
   if(score>bestScore){bestScore=score;best=code;}
  }
  return [...best];
 }
 function saveDecoderGeometry(){try{localStorage.setItem(DECODER_KEY,JSON.stringify({left:decoderState.left,top:decoderState.top,minimized:decoderState.minimized}));}catch(_){}}
 function placeDecoder(){if(Number.isFinite(decoderState.left)&&Number.isFinite(decoderState.top)){
  decoder.style.left=Math.max(0,Math.min(innerWidth-60,decoderState.left))+'px';
  decoder.style.top=Math.max(0,Math.min(innerHeight-35,decoderState.top))+'px';
 }}
 let autoDecoderShown=false,autoChestNode=null,autoChestSeen=false,manualDecoderPosition=false;
 function showDecoder(options={}){
  const auto=options.auto===true;
  if(!auto){autoDecoderShown=false;manualDecoderPosition=true;decoder.classList.remove('ct-dec-inplace');decoder.style.width='230px';decoder.style.height='auto';}
  else autoDecoderShown=true;
  decoder.style.display='block';
  if(auto&&decoderState.minimized){decoder.classList.remove('ct-dec-minimized');}
  else decoder.classList.toggle('ct-dec-minimized',decoderState.minimized);
  if(auto&&options.anchor)placeNearChest(options.anchor);
  else placeDecoder();
 }
 function hideAutoDecoder(){if(autoDecoderShown){decoder.style.display='none';autoDecoderShown=false;autoChestNode=null;manualDecoderPosition=false;}}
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
   if(!el.isConnected||el.closest('#'+ID+'-panel,#'+ID+'-decoder,.items-layer,.ct-item'))continue;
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
 function unlockControl(node){
  return [...(node?.querySelectorAll('button,[role="button"],input[type="submit"],a')||[])].find(e=>isDrawn(e)&&/^unlock(?: the chest| chest)?!?$/i.test((e.innerText||e.value||e.getAttribute('aria-label')||'').trim()))||null;
 }
 function findVisibleComboChest(){
  const root=gameRoot();if(!root)return null;
  const btn=unlockControl(root);
  if(btn){let el=btn.parentElement;for(let i=0;el&&i<12;i++,el=el.parentElement){
   if(nativeDigitNodes(el).length===3&&(/combination|attempts? remaining|unlock/i.test(el.innerText||'')||/chest|lock/i.test(el.className||'')))return el;
   if(el===root)break;
  }}
  const left=gameLeftPanel();if(left&&/combination\s+chest/i.test(left.innerText||'')&&unlockControl(left))return left;
  return chestPopupCandidates().find(x=>unlockControl(x.el))?.el||null;
 }
 function placeNearChest(anchor){
  if(!anchor?.isConnected||decoder.style.display==='none')return;
  const r=anchor.getBoundingClientRect(),w=230,margin=8;
  decoder.classList.remove('ct-dec-inplace');decoder.style.width=w+'px';decoder.style.height='auto';
  const h=decoder.offsetHeight||220;
  // Prefer a non-overlapping side, then above/below the native chest on narrow screens.
  let x,y;
  if(innerWidth-r.right>=w+margin){x=r.right+margin;y=r.top;}
  else if(r.left>=w+margin){x=r.left-w-margin;y=r.top;}
  else {x=r.left+(r.width-w)/2;y=r.top>=h+margin?r.top-h-margin:r.bottom+margin;}
  decoder.style.left=Math.round(Math.max(4,Math.min(innerWidth-w-4,x)))+'px';
  decoder.style.top=Math.round(Math.max(4,Math.min(innerHeight-h-4,y)))+'px';
 }
 // Native code and colour feedback are read only. The helper never sets the
 // game's digit wheels or clicks its Unlock button.
 let nativePending=null,nativeLast=null,chestMissingAt=0;
 function nodeDigit(el){
  const value=el.matches('input,select')?el.value:el.getAttribute('aria-valuenow')??(el.innerText||el.textContent||'');
  return /^[0-9]$/.test(String(value).trim())?Number(value):null;
 }
 function nativeDigitNodes(node){
  if(!node)return [];
  const query='input,select,[role="spinbutton"],[aria-valuenow],button,span,div,b,strong';
  const btn=unlockControl(node),br=btn?.getBoundingClientRect();
  const eligible=[...node.querySelectorAll(query)].filter(el=>{
   if(el.closest('#'+ID+'-decoder,#'+ID+'-panel,.items-layer')||!isDrawn(el)||nodeDigit(el)===null)return false;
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
 function digitFeedback(el,scope){
  let e=el;
  for(let i=0;e&&e!==scope&&i<3;i++,e=e.parentElement){
   if(e!==el&&nativeDigitNodesShallow(e)>1)break;
   const style=getComputedStyle(e),bg=style.backgroundColor;
   const gradient=style.backgroundImage||'';const actual=classifyNativeColor(bg)||classifyNativeColor(gradient);
   const raw=[e.getAttribute('data-state'),e.getAttribute('data-feedback'),e.getAttribute('aria-label'),e.title,String(e.className)].filter(Boolean).join(' ').toLowerCase();
   const state=/incorrect|not.in.code|wrong.number|absent|\bred\b|red___/.test(raw)?'red':/misplaced|wrong.position|orange|yellow/.test(raw)?'orange':/\bcorrect\b|correct___|green|right.position/.test(raw)?'green':null;
   if(actual||state)return {state:state||actual,color:actual?(classifyNativeColor(bg)?bg:gradient):decColors[state]};
  }
  return {state:null,color:''};
 }
 function nativeDigitNodesShallow(el){return [...el.querySelectorAll('input,select,button,span,div,[role="spinbutton"]')].filter(x=>nodeDigit(x)!==null&&!x.children.length&&isDrawn(x)).length;}
 function chestSnapshot(node){
  const els=nativeDigitNodes(node);if(els.length!==3)return null;
  const digits=els.map(nodeDigit),colors=els.map(e=>digitFeedback(e,node));
  const txt=(node.innerText||'').replace(/\s+/g,' ');
  const rootTxt=(gameRoot()?.innerText||'').replace(/\s+/g,' ').slice(0,1800);
  const attempt=(txt+' '+rootTxt).match(/(\d+)\s*attempts?\s*(?:remaining|left)|attempts?\s*(?:remaining|left)\s*:?\s*(\d+)/i);
  const btn=unlockControl(node);
  return {digits,colors,count:attempt?Number(attempt[1]??attempt[2]):null,disabled:!!(btn&&(btn.disabled||btn.getAttribute('aria-disabled')==='true')),key:colors.map(c=>c.state+':'+c.color).join('|')};
 }
 function setNativeReels(snap){
  if(!snap)return;
  snap.digits.forEach((digit,i)=>{const value=String(digit);if(decInput[i].value!==value)decInput[i].value=value;if(decReels[i].textContent!==value)decReels[i].textContent=value;const bg=snap.colors[i].color;if(decReels[i].style.background!==bg)decReels[i].style.background=bg;});
 }
 function logNativeUnlock(e){
  if(!e.isTrusted||!active())return;
  const btn=e.target.closest?.('button,[role="button"],input[type="submit"],a');if(!btn||btn.disabled||btn.getAttribute('aria-disabled')==='true')return;
  const node=findVisibleComboChest();if(!node||unlockControl(node)!==btn)return;
  const snap=chestSnapshot(node);if(!snap)return;
  if(node!==autoChestNode&&!autoChestSeen){autoChestNode=node;autoChestSeen=true;resetChest();if(decoderAutoEnabled)showDecoder({auto:true,anchor:node});}
  // One row per real button press, digits frozen at click time.
  if(nativePending){nativePending.record.pending=false;nativePending=null;}
  const record={guess:[...snap.digits],feedback:[null,null,null],colors:[],pending:true};
  guessHistory.push(record);
  nativePending={record,before:snap,time:performance.now(),sawDisabled:false,changedAt:0};
  decoder.classList.add('ct-dec-native');updateChest();setNativeReels(snap);
 }
 document.addEventListener('click',logNativeUnlock,true);
 function syncNativeChest(node){
  const snap=chestSnapshot(node);if(!snap)return;
  decoder.classList.add('ct-dec-native');setNativeReels(snap);nativeLast=snap;
  const p=nativePending;if(!p)return;
  const now=performance.now();
  if(snap.disabled)p.sawDisabled=true;
  const same=snap.digits.every((d,i)=>d===p.record.guess[i]);
  const newResult=snap.key!==p.before.key||(snap.count!==null&&p.before.count!==null&&snap.count<p.before.count)||(p.sawDisabled&&!snap.disabled);
  if(newResult&&!p.changedAt)p.changedAt=now;
  if(same&&newResult&&!snap.disabled&&snap.colors.every(c=>c.state)&&now-p.changedAt>=120){
   p.record.feedback=snap.colors.map(c=>c.state);p.record.colors=snap.colors.map(c=>c.color);p.record.pending=false;
   const filtered=chestCodes.filter(code=>codeFeedback(code,p.record.guess).every((f,i)=>f===p.record.feedback[i]));
   if(filtered.length)chestCodes=filtered;
   else decoder.querySelector('#'+ID+'-chest-error').textContent='Result recorded; clues conflict with the solver.';
   nativePending=null;updateChest();setNativeReels(snap);
  }else if(now-p.time>8000){
   p.record.pending=false;nativePending=null;updateChest();setNativeReels(snap);
   decoder.querySelector('#'+ID+'-chest-error').textContent='Torn result not confirmed; check saved without guessed colours.';
  }
 }
 function updateAutoChest(){
  if(!active())return;
  const current=findVisibleComboChest();
  if(!current){
   // Keep the last submitted check available if Torn replaces the chest with success text.
   if(autoChestSeen){
    if(!chestMissingAt)chestMissingAt=performance.now();
    if(nativePending&&/you successfully opened the chest/i.test(gameRoot()?.innerText||'')){
     const rec=nativePending.record;rec.feedback=['green','green','green'];rec.colors=rec.feedback.map(c=>decColors[c]);rec.pending=false;chestCodes=[rec.guess];nativePending=null;updateChest();rec.guess.forEach((d,i)=>{decReels[i].textContent=String(d);decReels[i].style.background=rec.colors[i];});decoder.querySelector('#'+ID+'-chest-error').textContent='Chest opened successfully.';
    }
    if(performance.now()-chestMissingAt>1800){autoChestSeen=false;autoChestNode=null;if(nativePending){nativePending.record.pending=false;nativePending=null;updateChest();}decoder.classList.remove('ct-dec-native');for(const reel of decReels)reel.style.background='';if(!guessHistory.length)hideAutoDecoder();else {autoDecoderShown=false;manualDecoderPosition=true;}}
   }
   return;
  }
  chestMissingAt=0;
  if(!autoChestSeen){
   autoChestNode=current;autoChestSeen=true;manualDecoderPosition=false;nativePending=null;nativeLast=null;resetChest();
   if(decoderAutoEnabled)showDecoder({auto:true,anchor:current});
  }
  autoChestNode=current;
  if(autoDecoderShown&&!manualDecoderPosition)placeNearChest(current);
  syncNativeChest(current);
 }
 document.addEventListener('input',scheduleChestScan,true);
 document.addEventListener('change',scheduleChestScan,true);
 document.addEventListener('keyup',scheduleChestScan,true);
 // DOM observer is scoped to the active Christmas Town game and debounced to
 // avoid layout thrashing. Scroll/resize updates keep the panel beside the popup.
 let chestScanPending=false;
 function scheduleChestScan(){if(chestScanPending)return;chestScanPending=true;requestAnimationFrame(()=>{chestScanPending=false;updateAutoChest();});}
 let chestObsRoot=null,chestObserver=null;
 function watchChestRoot(){const root=gameRoot();if(root===chestObsRoot)return;
  if(chestObserver)chestObserver.disconnect();chestObserver=null;chestObsRoot=root;
  if(root){chestObserver=new MutationObserver(changes=>{if(changes.some(m=>!(m.target.nodeType===1?m.target:m.target.parentElement)?.closest('#'+ID+'-panel,#'+ID+'-decoder,.items-layer')))scheduleChestScan();});chestObserver.observe(root,{subtree:true,childList:true,attributes:true,characterData:true,attributeFilter:['class','style','aria-hidden','open','disabled','aria-disabled','aria-valuenow','value','data-state','data-feedback']});}
 }
 const chestWatchTimer=setInterval(()=>{watchChestRoot();if(autoChestSeen||active())scheduleChestScan();},250);
 watchChestRoot();scheduleChestScan();
 window.addEventListener('scroll',scheduleChestScan,{passive:true,capture:true});
 window.addEventListener('resize',scheduleChestScan,{passive:true});

 const chestShortcut=panel.querySelector('#'+ID+'-chest-shortcut');
 chestShortcut.addEventListener('click',()=>{showDecoder();});
 const mapShortcut=panel.querySelector('#'+ID+'-map-shortcut');
 function updateMapButton(){mapShortcut.setAttribute('aria-pressed',String(!!townPrefs.wideMap));mapShortcut.textContent=townPrefs.wideMap?'🏞️ Normal Map':'🏞️ Bigger Map';}
 mapShortcut.addEventListener('click',()=>{townPrefs.wideMap=!townPrefs.wideMap;saveTools();updateTownAppearance();for(const el of town.querySelectorAll('[data-pref="wideMap"]'))el.checked=townPrefs.wideMap;updateMapButton();});
 updateMapButton();
 town.querySelector('#'+ID+'-open-decoder').addEventListener('click',showDecoder);
 for(const tab of town.querySelectorAll('[data-tab="chest"]'))tab.addEventListener('click',showDecoder);
 decoder.querySelector('#'+ID+'-decoder-close').addEventListener('click',()=>{decoder.style.display='none';autoDecoderShown=false;manualDecoderPosition=true;});
 decoder.querySelector('#'+ID+'-decoder-min').addEventListener('click',()=>{decoderState.minimized=!decoderState.minimized;decoder.classList.toggle('ct-dec-minimized',decoderState.minimized);saveDecoderGeometry();});
 let pointerDrag=null;
 decoder.querySelector('.ct-dec-head').addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||decoder.classList.contains('ct-dec-inplace'))return;const rect=decoder.getBoundingClientRect();
  pointerDrag={id:e.pointerId,dx:e.clientX-rect.left,dy:e.clientY-rect.top};manualDecoderPosition=true;autoDecoderShown=false;
  try{e.currentTarget.setPointerCapture(e.pointerId);}catch(_){}
 });
 decoder.querySelector('.ct-dec-head').addEventListener('pointermove',e=>{
  if(!pointerDrag||pointerDrag.id!==e.pointerId)return;
  decoderState.left=Math.max(0,Math.min(innerWidth-50,e.clientX-pointerDrag.dx));
  decoderState.top=Math.max(0,Math.min(innerHeight-35,e.clientY-pointerDrag.dy));placeDecoder();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])decoder.querySelector('.ct-dec-head').addEventListener(event,()=>{if(pointerDrag){pointerDrag=null;saveDecoderGeometry();}});
 function resetFeedback(){for(const btn of decoder.querySelectorAll('[data-dec-fb]')){btn.dataset.state='red';btn.textContent='R';btn.setAttribute('aria-label','Feedback: red, click to change');}}
 for(const btn of decoder.querySelectorAll('[data-dec-fb]'))btn.addEventListener('click',()=>{
  const values=['red','orange','green'];const next=values[(values.indexOf(btn.dataset.state)+1)%3];
  btn.dataset.state=next;btn.textContent=next[0].toUpperCase();btn.setAttribute('aria-label','Feedback: '+next+', click to change');
 });
 for(let i=0;i<3;i++)decInput[i].addEventListener('input',()=>{
  decInput[i].value=decInput[i].value.replace(/[^1-9]/g,'').slice(-1);
  decReels[i].textContent=decInput[i].value||suggestion?.[i]||'-';
  if(decInput[i].value&&i<2)decInput[i+1].focus();
 });
 function updateChest(){
  const n=chestCodes.length;const counter=decoder.querySelector('#'+ID+'-candidate-count');
  counter.textContent=guessHistory.length?'Possibilities: '+n:'CHEST HELPER';
  suggestion=chooseChestGuess();
  const hint=decoder.querySelector('#'+ID+'-chest-hint');
  hint.textContent=suggestion?(n===1?'MUST BE: ':'TRY: ')+suggestion.join(' '):'NO VALID COMBINATIONS';
  hint.classList.toggle('ct-dec-solved',n===1);
  for(let i=0;i<3;i++)decReels[i].textContent=decInput[i].value||suggestion?.[i]||'-';
  const log=decoder.querySelector('#'+ID+'-guess-log');log.replaceChildren();
  for(let k=guessHistory.length-1;k>=0;k--){const rec=guessHistory[k],row=document.createElement('div');row.className='ct-dec-logrow';
   const label=document.createElement('strong');label.textContent='Check '+(k+1)+(rec.pending?' …':'');label.style.color=k?'#fb6571':'#a2acb8';row.append(label);
   const digits=document.createElement('div');digits.className='ct-dec-logdigits';
   for(let i=0;i<3;i++){const b=document.createElement('b');b.textContent=rec.guess[i];b.style.background=rec.colors?.[i]||decColors[rec.feedback[i]]||'#586370';b.title=rec.feedback[i]||'Unconfirmed';digits.append(b);}
   row.append(digits);log.append(row);
  }
 }
 function resetChest(){chestCodes=allChestCodes();guessHistory=[];nativePending=null;decInput.forEach(el=>el.value='');resetFeedback();decoder.querySelector('#'+ID+'-chest-error').textContent='';updateChest();}
 decoder.querySelector('#'+ID+'-chest-hint').addEventListener('click',()=>{
  if(!suggestion||decoder.classList.contains('ct-dec-native'))return;suggestion.forEach((d,i)=>decInput[i].value=String(d));updateChest();decInput[0].focus();
 });
 decoder.querySelector('#'+ID+'-check-guess').addEventListener('click',()=>{
  const values=decInput.map(el=>el.value.trim()),guess=values.map(Number),feedback=[...decoder.querySelectorAll('[data-dec-fb]')].map(el=>el.dataset.state);
  const error=decoder.querySelector('#'+ID+'-chest-error');error.textContent='';
  if(values.some(x=>!/^[1-9]$/.test(x))||new Set(guess).size!==3){error.textContent='Enter three different digits from 1 to 9.';return;}
  const valid=chestCodes.filter(code=>codeFeedback(code,guess).every((v,i)=>v===feedback[i]));
  if(!valid.length){error.textContent='These colours conflict with earlier clues. Check Torn’s feedback and try again.';return;}
  chestCodes=valid;guessHistory.push({guess,feedback});decInput.forEach(el=>el.value='');resetFeedback();updateChest();
 });
 decoder.querySelector('#'+ID+'-reset-guess').addEventListener('click',resetChest);
 resetChest();
 window.addEventListener('pagehide',()=>{clearInterval(chestWatchTimer);if(chestObserver)chestObserver.disconnect();window.removeEventListener('scroll',scheduleChestScan,true);window.removeEventListener('resize',scheduleChestScan);decoder.remove();decoderCss.remove();},{once:true});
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
  result.textContent='Manual timing helper: watch the claw align with the desired prize, then press Torn’s own control. '+(controls.length?'Visible controls: '+controls.join(' · '):'No labelled controls detected.')+(t?' | '+t.slice(0,120):'');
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
  if(!townPrefs.autoGameHints||!active()){liveHints.hidden=true;return;}
  const node=gameWidget(),type=getActiveTitle(node);
  const status=town.querySelector('#'+ID+'-game-status');
  status.textContent=type?('Detected: '+({word:'Word Fixer',hang:'Hangman',typo:'Typocalypse',garland:'Garland Assemble',claw:'Santa Clawz'}[type])):'No supported minigame visible.';
  const pref={word:'wordHints',hang:'hangmanHints',typo:'typoHints',garland:'garlandHints',claw:'clawHints'}[type];
  if(!node||!type||!townPrefs[pref]||responseGameFinished&&responseGameType===type){liveHints.hidden=true;return;}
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
  liveHints.lastElementChild.title=line;liveHints.hidden=false;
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
        #problemGrid;
        #tempGrid;
        #possible_rotations_obj;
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


                this.#problemGrid = grid;
                this.#possible_rotations_obj = {};
            } catch (error) {
                throw new Error(`Invalid grid structure: ${error.message}`);
            }
        }

        #getEnds(grid) {
            return { "end1_x": grid.ends[0].position[0], "end1_y": grid.ends[0].position[1], "end1_dir": grid.ends[0].side, "end2_x": grid.ends[1].position[0], "end2_y": grid.ends[1].position[1], "end2_dir": grid.ends[1].side }
        }
        #isEnd(ends, aa, bb) {
            if (ends.end1_x === aa && ends.end1_y === bb) return [ends.end1_dir, true];
            if (ends.end2_x === aa && ends.end2_y === bb) return [ends.end2_dir, true];
            return false;
        }
        #isNullOrOutOfBounds(grid, a, b) {
            if (a < 0 || a > 4 || b < 0 || b > 4) return true;
            return grid.tails[a][b] === null;
        }
        #removeDuplicates(array) {
            return array.filter((item, index, self) =>
                index === self.findIndex((t) =>
                    t.rot === item.rot && JSON.stringify(t.connections) === JSON.stringify(item.connections)
                )
            )
        }
        #getAdjacentCell(grid, a, b, direction) {
            switch (direction) {
                case "r":
                    if (this.#isNullOrOutOfBounds(grid, a, b + 1)) return null;
                    return grid.tails[a][b + 1];
                case "l":
                    if (this.#isNullOrOutOfBounds(grid, a, b - 1)) return null;
                    return grid.tails[a][b - 1];
                case "t":
                    if (this.#isNullOrOutOfBounds(grid, a - 1, b)) return null;
                    return grid.tails[a - 1][b];
                case "b":
                    if (this.#isNullOrOutOfBounds(grid, a + 1, b)) return null;
                    return grid.tails[a + 1][b];
            }
        }
        #getOppositeDir(direction) {
            const dir_obj = { "r": "l", "l": "r", "t": "b", "b": "t" };
            return dir_obj[direction];
        }
        #getAdjacentCords(a, b, direction) {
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
        #isSolved(gridData) {
            let a = 0;
            let b = 0;
            const ends = this.#getEnds(gridData);
            for (let i = 0; i < 25; i++) {
                if (!this.#isNullOrOutOfBounds(gridData, a, b)) {
                    const cell = gridData.tails[a][b];
                    const connections = cell.connections;
                    for (const connection of connections) {
                        const adjacentCell = this.#getAdjacentCell(gridData, a, b, connection);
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
                            if (!adjacentCellConnections.includes(this.#getOppositeDir(connection))) {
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
        #createPossibleOptions() {
            const gridData = this.#problemGrid;
            const ends = this.#getEnds(gridData);
            const matrix = gridData;
            this.#possible_rotations_obj = {};
            let a = 0;
            let b = 0;
            const addToPossibleRotations = (a, b, rot, connections) => {
                if (!this.#possible_rotations_obj[`${a}_${b}`]) {
                    this.#possible_rotations_obj[`${a}_${b}`] = [{ "rot": rot, "connections": connections }];
                } else {
                    this.#possible_rotations_obj[`${a}_${b}`].push({ "rot": rot, "connections": connections });
                }
            };

            ////the big boi loop
            for (let i = 0; i < 25; i++) {
                if (!this.#isNullOrOutOfBounds(gridData, a, b)) {
                    const img = matrix.tails[a][b].imageName;
                    if (!img.includes("cross")) {
                        if (img.includes("angle")) {
                            //top row. x=0
                            if (a === 0) {
                                if (!this.#isEnd(ends, a, b)) {
                                    // check left cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a, b - 1)) {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    }
                                    // check right cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a, b + 1)) {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === "t") {
                                        // check left cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a, b - 1)) {
                                            addToPossibleRotations(a, b, 270, ["l", "t"]);
                                        }
                                        // check right cell

                                        if (!this.#isNullOrOutOfBounds(gridData, a, b + 1)) {
                                            addToPossibleRotations(a, b, 0, ["r", "t"]);
                                        }
                                    } else if (endDir === "l") {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    } else if (endDir === "r") {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                }
                            } else if (a === 4) {
                                if (!this.#isEnd(ends, a, b)) {
                                    // check left cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a, b - 1)) {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    }
                                    // check right cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a, b + 1)) {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    }
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === "b") {
                                        // check left cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a, b - 1)) {
                                            addToPossibleRotations(a, b, 180, ["l", "b"]);
                                        }
                                        // check right cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a, b + 1)) {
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
                                if (!this.#isEnd(ends, a, b)) {
                                    // check top cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    }
                                    // check bottom cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === "l") {
                                        // check top cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                            addToPossibleRotations(a, b, 270, ["l", "t"]);
                                        }
                                        // check bottom cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                            addToPossibleRotations(a, b, 180, ["l", "b"]);
                                        }
                                    } else if (endDir === "t") {
                                        addToPossibleRotations(a, b, 0, ["r", "t"]);
                                    } else if (endDir === "b") {
                                        addToPossibleRotations(a, b, 90, ["r", "b"]);
                                    }
                                }
                            } else if (b === 4) {
                                if (!this.#isEnd(ends, a, b)) {
                                    // check top cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                        addToPossibleRotations(a, b, 270, ["l", "t"]);
                                    }
                                    // check bottom cell
                                    if (!this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                        addToPossibleRotations(a, b, 180, ["l", "b"]);
                                    }
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === 'r') {
                                        // check top cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                            addToPossibleRotations(a, b, 0, ["r", "t"]);
                                        }
                                        // check bottom cell
                                        if (!this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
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
                                if (!this.#isNullOrOutOfBounds(gridData, a, b - 1) && !this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                    addToPossibleRotations(a, b, 270, ["l", "t"]);
                                }
                                // left and bottom cells
                                if (!this.#isNullOrOutOfBounds(gridData, a, b - 1) && !this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 180, ["l", "b"]);
                                }
                                // right and top cells
                                if (!this.#isNullOrOutOfBounds(gridData, a, b + 1) && !this.#isNullOrOutOfBounds(gridData, a - 1, b)) {
                                    addToPossibleRotations(a, b, 0, ["r", "t"]);
                                }
                                // right and bottom cells
                                if (!this.#isNullOrOutOfBounds(gridData, a, b + 1) && !this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 90, ["r", "b"]);
                                }
                            }

                        } else if (img.includes("straight")) {
                            if (a === 0 || a === 4) {
                                if (!this.#isEnd(ends, a, b)) {
                                    addToPossibleRotations(a, b, 0, ["l", "r"]);
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === "b" || endDir === "t") {
                                        addToPossibleRotations(a, b, 90, ["b", "t"]);
                                    } else {
                                        addToPossibleRotations(a, b, 0, ["l", "r"]);
                                    }
                                }
                            }
                            if (b === 0 || b === 4) {
                                if (!this.#isEnd(ends, a, b)) {
                                    addToPossibleRotations(a, b, 90, ["b", "t"]);
                                } else {
                                    const endDir = this.#isEnd(ends, a, b)[0];
                                    if (endDir === "l" || endDir === "r") {
                                        addToPossibleRotations(a, b, 0, ["l", "r"]);
                                    } else {
                                        addToPossibleRotations(a, b, 90, ["b", "t"]);
                                    }
                                }
                            }
                            if (a !== 0 && a !== 4 && b !== 0 && b !== 4) {
                                //check top and bottom cells
                                if (!this.#isNullOrOutOfBounds(gridData, a - 1, b) && !this.#isNullOrOutOfBounds(gridData, a + 1, b)) {
                                    addToPossibleRotations(a, b, 90, ["b", "t"]);
                                }
                                // check left and right cells
                                if (!this.#isNullOrOutOfBounds(gridData, a, b - 1) && !this.#isNullOrOutOfBounds(gridData, a, b + 1)) {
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
            for (const key in this.#possible_rotations_obj) {
                if (this.#possible_rotations_obj[key].length > 1) {
                    this.#possible_rotations_obj[key] = this.#removeDuplicates(this.#possible_rotations_obj[key]);
                }
            }

        }
        #createAdjacents() {
            for (const key in this.#possible_rotations_obj) {
                if (this.#possible_rotations_obj[key].length === 1) {
                    for (const possible_rot of this.#possible_rotations_obj[key]) {
                        const a = Number(key.split("_")[0]);
                        const b = Number(key.split("_")[1]);
                        possible_rot.adj = this.#createLimitationsForAdjacentCells(this.#problemGrid, a, b, possible_rot.connections);
                    }
                }
            }
        }
        #createLimitationsForAdjacentCells(grid, a, b, connections) {
            const obj = {};
            for (const direction of connections) {
                const array = this.#possibleOptionsForAdjacentCell(grid, a, b, direction);
                if (array !== null) {
                    obj[direction] = array;
                } else {
                    obj[direction] = [];
                }
            }
            return obj;
        }
        #getConnection(img, rotation) {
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
        #possibleOptionsForAdjacentCell(grid, a, b, direction) {
            const cell = this.#getAdjacentCell(grid, a, b, direction);
            if (cell === null) {
                return null;
            } else {
                const img = cell.imageName;
                const array = [];
                if (img.includes("angle")) {
                    const possibleAngles = [0, 90, 180, 270];
                    for (const angle of possibleAngles) {
                        if (this.#getConnection("angle", angle).includes(this.#getOppositeDir(direction))) {
                            array.push(angle);
                        }
                    }
                } else if (img.includes('straight')) {
                    const possibleAngles = [0, 90];
                    for (const angle of possibleAngles) {
                        if (this.#getConnection("angle", angle).includes(this.#getOppositeDir(direction))) {
                            array.push(angle);
                        }
                    }

                }
                return array;
            }
        }
        #reducePossibilities() {
            const newObj = {};
            for (const key in this.#possible_rotations_obj) {
                if (this.#possible_rotations_obj[key].length === 1) {
                    for (const possible_rot of this.#possible_rotations_obj[key]) {
                        const a = Number(key.split("_")[0]);
                        const b = Number(key.split("_")[1]);
                        for (const dir in possible_rot.adj) {
                            const adj = possible_rot.adj[dir];
                            if (adj.length > 0) {
                                const adjCell_cords = this.#getAdjacentCords(a, b, dir);
                                if (this.#possible_rotations_obj[`${adjCell_cords[0]}_${adjCell_cords[1]}`]) {
                                    const adjCell = this.#possible_rotations_obj[`${adjCell_cords[0]}_${adjCell_cords[1]}`];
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
                this.#possible_rotations_obj[key] = newObj[key];
            }
        }
        #createAdjsNreducePossibilities(numOfTimes = 3) {
            for (let i = 0; i < numOfTimes; i++) {
                this.#createAdjacents();
                this.#reducePossibilities();
            }
        }
        #generateCombinations() {
            const keys = Object.keys(this.#possible_rotations_obj);
            const currentCombination = {};

            if (!this.#findSolution(keys, 0, currentCombination)) {
                console.log("No solution found.");
                return null;
            } else {
                return this.#tempGrid;
            }
        }
        #findSolution(keys, index, currentCombination) {
            if (index === keys.length) {
                if (this.#isSolution(currentCombination)) {
                    return true;
                }
                return false;
            }

            const key = keys[index];
            const values = this.#possible_rotations_obj[key];

            for (const value of values) {
                currentCombination[key] = value;

                if (this.#findSolution(keys, index + 1, currentCombination)) {

                    return true;
                }
                delete currentCombination[key];
            }
            return false;
        }

        #isSolution(combination) {
            const testCombination = JSON.parse(JSON.stringify(this.#problemGrid));
            for (const key in combination) {
                const [a, b] = key.split("_").map(Number);
                const value = combination[key];
                this.#updateProperty(testCombination, a, b, { "rotation": value.rot, "connections": value.connections });
            }
            if (this.#isSolved(testCombination)) {
                this.#tempGrid = testCombination;
                return true;
            }
            return false;
        }
        #updateProperty(grid, a, b, obj) {
            const cell = grid.tails[a][b];
            for (const key in obj) {
                cell[key] = obj[key];
            }
        }
        async solve() {
            
            return new Promise((resolve, reject) => {
                try {
                    this.#createPossibleOptions();
                    this.#createAdjsNreducePossibilities(3);
                    const solution = this.#generateCombinations();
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
  if(!accountValid(accountId)||!identity||document.hidden||!document.hasFocus()||!data||typeof data!=='object')return;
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
 try{
  const nativeFetch=window.fetch;
  if(typeof nativeFetch==='function'){
   window.fetch=function(...args){
    const responsePromise=Reflect.apply(nativeFetch,this,args);
    try{
     let requestUrl='';const first=args[0];
     requestUrl=typeof first==='string'?first:(first?.url||'');
     if(active()&&/christmas_town\.php\?q=(?:miniGameAction|move|initMap|openChest|.*)/.test(requestUrl)){
      responsePromise.then(response=>{
       if(active()&&response?.ok){response.clone().json().then(data=>{if(active()){acceptGameResponse(requestUrl,data,args[1]);capturePrizeResponse(requestUrl,data);}}).catch(()=>{});}
      }).catch(()=>{});
     }
    }catch(_){}
    return responsePromise;
   };
  }
 }catch(_){}

 const townTimer=setInterval(()=>{if(!active())return;updateTownAppearance();refreshMiniGame();if(!panel.classList.contains('ct-town-open'))return;markNPCs();nearestObjects();syncOrnaments();},650);
 updateTownAppearance();
 window.addEventListener('pagehide',()=>{clearInterval(townTimer);releaseDirection();joystick.remove();toolCss.remove();},{once:true});

})();
