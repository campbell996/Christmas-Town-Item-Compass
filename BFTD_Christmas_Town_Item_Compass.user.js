// ==UserScript==
// @name         BFTD Christmas Town Item Compass
// @namespace    https://www.torn.com/
// @version      1.0.1
// @description  Visually highlights detected Christmas Town gifts, chests and keys and points to the closest detectable item; no automated movement/collection.
// @author       BFTD
// @match        https://www.torn.com/christmas_town.php*
// @match        https://www.torn.com/*christmas*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  if (window.__BFTD_CT_COMPASS__) return;
  window.__BFTD_CT_COMPASS__ = true;

  // Passive DOM-only helper. No fetch/XHR/API calls, clicking or movement.
  const TYPES = [ 'gift', 'chest', 'key' ];
  const COLORS = {gift:'#f57ac6',chest:'#f7cb4f',key:'#65bdff'};
  const LABELS = {gift:'Gifts',chest:'Chests',key:'Keys'};
  let filter = 'all', currentTarget = null, player = null;
  const root = document.createElement('div');
  root.id='bftd-ct-compass';
  root.innerHTML = `<div class="ct-head"><strong>🎄 Christmas Town Compass</strong><button id="ct-hide" type="button" aria-label="Minimise">−</button></div><div class="ct-row"><span class="ct-arrow" id="ct-arrow">➤</span><div><div id="ct-status">Looking for visible map items…</div><small id="ct-count">Read-only map overlay</small></div></div><div class="ct-filters"><button data-filter="all" class="active">All</button><button data-filter="gift">🎁 Gifts</button><button data-filter="chest">🧰 Chests</button><button data-filter="key">🗝 Keys</button></div>`;
  const style = document.createElement('style');
  style.textContent = `#bftd-ct-compass{position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:2147483000;width:min(335px,calc(100vw - 18px));box-sizing:border-box;color:#edf3fa;background:rgba(14,21,35,.96);border:1px solid #50718b;border-radius:12px;box-shadow:0 6px 25px #0009;padding:10px;font:12px system-ui,Arial,sans-serif}#bftd-ct-compass button{cursor:pointer;background:#29394d;color:#fff;border:1px solid #526577;border-radius:6px;padding:5px 8px;font:inherit}#bftd-ct-compass .ct-head,#bftd-ct-compass .ct-row{display:flex;align-items:center;justify-content:space-between;gap:10px}#bftd-ct-compass .ct-head{margin-bottom:8px}#bftd-ct-compass .ct-row{justify-content:flex-start}#bftd-ct-compass .ct-arrow{font-size:32px;color:#f7cb4f;display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;transform:rotate(0deg);transition:transform .2s;opacity:.3}#bftd-ct-compass small{color:#a9bdcd}#bftd-ct-compass .ct-filters{display:flex;gap:5px;flex-wrap:wrap;margin-top:10px}#bftd-ct-compass .ct-filters .active{background:#416b83;border-color:#81c6e9}#bftd-ct-compass.ct-collapsed .ct-row,#bftd-ct-compass.ct-collapsed .ct-filters{display:none}.bftd-ct-item-marker{position:fixed;z-index:2147482000;pointer-events:none;border:3px solid var(--bftd-color);border-radius:50%;box-shadow:0 0 9px var(--bftd-color),inset 0 0 6px var(--bftd-color);box-sizing:border-box;transform:translate(-50%,-50%)}.bftd-ct-item-marker.bftd-ct-nearest{border-width:4px;box-shadow:0 0 17px 4px var(--bftd-color)}`;
  document.documentElement.appendChild(style);
  document.body.appendChild(root);
  root.querySelector('#ct-hide').addEventListener('click',() => {root.classList.toggle('ct-collapsed');root.querySelector('#ct-hide').textContent=root.classList.contains('ct-collapsed')?'+':'−';});
  root.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter;root.querySelectorAll('[data-filter]').forEach(b=>b.classList.toggle('active',b===button));scan();}));
  const overlays=[];
  function clearMarkers(){for(const el of overlays)el.remove();overlays.length=0;}
  function nearbyMap(el){return !!el.closest('[class*="map" i],[id*="map" i],canvas,[class*="town" i]');}
  function classify(el){
    const attrs=[el.getAttribute('src'),el.getAttribute('alt'),el.getAttribute('title'),el.getAttribute('aria-label'),el.getAttribute('data-type'),el.getAttribute('data-item-type'),el.getAttribute('class'),el.getAttribute('style')].filter(Boolean).join(' ').toLowerCase();
    if(/(?:christmas[_ -]?)?(?:gift|present|parcel)/.test(attrs))return 'gift';
    if(/(?:treasure[_ -]?)?chest|combo[_ -]?chest/.test(attrs))return 'chest';
    if(/(?:golden[_ -]?)?key(?:[_ .-]|$)|key[_ -]?(?:gold|silver|bronze)/.test(attrs))return 'key';
    return null;
  }
  function center(el){const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height};}
  function visible(el){const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>4&&r.height>4&&r.width<160&&r.height<160&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&s.visibility!=='hidden'&&s.display!=='none'&&Number(s.opacity)!==0;}
  function findPlayer(){
    const selectors=['[data-player="true"]','[data-type="player"]','[class*="playerIcon" i]','[class*="playerMarker" i]','img[alt*="player" i]','[class*="currentPlayer" i]'];
    for(const selector of selectors){for(const el of document.querySelectorAll(selector)){if(el.closest('#bftd-ct-compass'))continue;if(visible(el)&&nearbyMap(el))return center(el);}}
    return null;
  }
  function scan(){
    if(document.hidden)return;
    clearMarkers();
    const all=[], seen=new Set();
    for(const el of document.querySelectorAll('img,[style*="background"],[data-type],[data-item-type],[title],[aria-label]')){
      if(el.closest('#bftd-ct-compass')||!nearbyMap(el)||!visible(el))continue;
      const type=classify(el);if(!type||(filter!=='all'&&filter!==type))continue;
      const p=center(el), key=`${type}:${Math.round(p.x/6)}:${Math.round(p.y/6)}`;
      if(seen.has(key))continue;seen.add(key);all.push({...p,type});
    }
    player=findPlayer();
    let nearest=null, min=Infinity;
    if(player)for(const item of all){const d=Math.hypot(item.x-player.x,item.y-player.y);if(d<min){min=d;nearest=item;}}
    for(const item of all){const dot=document.createElement('div');dot.className='bftd-ct-item-marker'+(item===nearest?' bftd-ct-nearest':'');dot.style.setProperty('--bftd-color',COLORS[item.type]);dot.style.left=item.x+'px';dot.style.top=item.y+'px';dot.style.width=Math.max(20,item.w+8)+'px';dot.style.height=Math.max(20,item.h+8)+'px';document.body.appendChild(dot);overlays.push(dot);}
    const arrow=root.querySelector('#ct-arrow'),status=root.querySelector('#ct-status'),count=root.querySelector('#ct-count');
    count.textContent=`Visible: ${all.filter(i=>i.type==='gift').length} gifts · ${all.filter(i=>i.type==='chest').length} chests · ${all.filter(i=>i.type==='key').length} keys`;
    if(nearest){const angle=Math.atan2(nearest.y-player.y,nearest.x-player.x)*180/Math.PI;arrow.style.transform=`rotate(${angle}deg)`;arrow.style.opacity='1';arrow.style.color=COLORS[nearest.type];status.textContent=`Nearest: ${LABELS[nearest.type].slice(0,-1)} (on-screen direction)`;}
    else{arrow.style.opacity='.3';status.textContent=!all.length?'No recognised visible items': 'Items found — player position not detected';}
  }
  // Only while the active page is visible; no network or gameplay interaction.
  const timer=setInterval(()=>{if(!document.hidden)scan();},1200);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)scan();});
  window.addEventListener('pagehide',()=>{clearInterval(timer);clearMarkers();},{once:true});
  scan();
})();
