/** Runs in <head>: the browser offers this only once, usually before the app has started. It also remembers whose card brought her here. */
export const homeBootScript = () =>
  `(function(){try{addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event('install-ready'))});if(/[?&]join\\b/.test(location.search))document.cookie='join=1; path=/; max-age=2592000; samesite=lax; secure'}catch(e){}})();`;
