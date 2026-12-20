(() => {
  // Measure the published website; keep local previews out of analytics.
  if (location.hostname !== 'natalimeru08-create.github.io' || !/^https?:$/.test(location.protocol)) return;

  (function(m,e,t,r,i,k,a) {
    m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (let j=0;j<document.scripts.length;j++) if (document.scripts[j].src===r) return;
    k=e.createElement(t);a=e.getElementsByTagName(t)[0];k.async=1;k.src=r;a.parentNode.insertBefore(k,a);
  })(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=115233466','ym');

  window.ym(115233466,'init',{
    clickmap:true,
    trackLinks:true,
    accurateTrackBounce:true,
    webvisor:false
  });
})();
