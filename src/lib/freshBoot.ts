// The part of lib/fresh that runs in <head> before the app: kept apart, with no
// 'use client', so that the layout can write it into the page on the server.
export const PIN = 'crimson.pin'; // a build that didn't start here: not taken again
export const OK = 'crimson.ok'; // the newest build that has started fine here
const BUILD = process.env.NEXT_PUBLIC_BUILD ?? '';

/**
 * Runs in <head>, before anything else of the app. A build that has never
 * started on this phone gets 25 seconds of being on the screen; if the app hasn't
 * said by then that it is up, the page asks the worker for the last version that
 * did start, and the new one is left alone until a newer one is live. The first
 * version ever on a phone has nothing to go back to.
 */
export const freshBootScript = (build = BUILD) =>
  build
    ? `(function(){try{var b=${JSON.stringify(build)},ok=localStorage.getItem('${OK}');if(!ok||ok===b)return;window.__crimsonBack=function(){try{if(window.__crimsonUp===b&&!arguments.length)return false;if(sessionStorage.getItem('crimson.back'))return false;var w=navigator.serviceWorker&&navigator.serviceWorker.controller;if(!w)return false;sessionStorage.setItem('crimson.back','1');localStorage.setItem('${PIN}',b);w.postMessage({type:'pin',bad:b});setTimeout(function(){location.replace('/')},400);return true}catch(e){return false}};var n=0,t=setInterval(function(){if(window.__crimsonUp===b)return clearInterval(t);if(document.visibilityState!=='hidden'&&++n>=25){clearInterval(t);window.__crimsonBack()}},1000)}catch(e){}})();`
    : '';
