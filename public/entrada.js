// Antes de pintar: las puertas de la portada solo se abren en la primera visita y sin un destino en el enlace.
(function () {
  var raiz = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  raiz.classList.add('anima');
  try {
    if (location.hash || sessionStorage.getItem('muelario-entrada')) return;
    sessionStorage.setItem('muelario-entrada', '1');
  } catch (e) { return; }
  raiz.classList.add('entrada');
})();
