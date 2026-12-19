// ==UserScript==
// @name         Christmas Town PDA Execution Probe (Temporary)
// @namespace    BFTD.ChristmasTown.PDAProbe
// @version      1.0.0
// @description  Local-only diagnostic for custom userscript execution. Remove after testing.
// @match        https://www.torn.com/*
// @match        https://torn.com/*
// @grant        none
// ==/UserScript==
(function(){
 'use strict';
 function show(){
  if(!/^(www\.)?torn\.com$/i.test(location.hostname)||!/\/christmas_town\.php\/?$/i.test(location.pathname)||!document.body||document.getElementById('ct-pda-probe'))return;
  var b=document.createElement('button');
  b.id='ct-pda-probe';b.type='button';b.textContent='Christmas Town PDA probe active — tap';
  b.style.cssText='position:fixed!important;top:40%!important;left:8px!important;right:8px!important;z-index:2147483647!important;background:#25465f!important;color:white!important;padding:10px!important;border:2px solid white!important;border-radius:6px!important;font:bold 12px Arial!important';
  b.addEventListener('click',function(){
   b.textContent='Probe active | '+location.hostname+' | '+(document.getElementById('christmastownroot')?'Map root found':'Map root not found')+' | '+(typeof window.PDA_httpGet==='function'?'PDA HTTP ready':'PDA HTTP unavailable');
  });
  document.body.appendChild(b);
 }
 show();document.addEventListener('DOMContentLoaded',show);document.addEventListener('flutterInAppWebViewPlatformReady',show);window.addEventListener('pageshow',show);
 setTimeout(show,500);setTimeout(show,3000);setTimeout(show,8000);
})();
