// Kingbreak legal pages: show English or Spanish. ?lang=es or ?lang=en wins, then the browser language.
(function(){
  var q=new URLSearchParams(location.search).get('lang');
  var l=q==='es'||q==='en'?q:((navigator.language||'en').toLowerCase().indexOf('es')===0?'es':'en');
  document.documentElement.lang=l;
  addEventListener('DOMContentLoaded',function(){
    document.querySelectorAll('header nav a').forEach(function(a){a.setAttribute('aria-current',String(a.dataset.v===l))});
    document.querySelectorAll('.links a,[data-keep]').forEach(function(a){var u=new URL(a.getAttribute('href'),location.href);if(u.origin===location.origin){u.searchParams.set('lang',l);a.setAttribute('href',u.pathname+u.search+u.hash)}});
    var h=document.querySelector('[data-l="'+l+'"] h1');if(h)document.title=h.textContent+' · Kingbreak';
  });
})();
