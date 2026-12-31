// Solo presentación: si este archivo faltara, la página seguiría funcionando igual.
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El encabezado es transparente sobre la portada y se vuelve sólido al bajar. */
export function encabezado(cabeza) {
  const mirar = () => cabeza.classList.toggle('arriba', scrollY < 40);
  addEventListener('scroll', mirar, { passive: true });
  mirar();
}
/** Muestra cada bloque al llegar a él. Lo que ya está en pantalla no se esconde. */
export function revelar(selector) {
  if (quieto || !('IntersectionObserver' in window)) return;
  const ojo = new IntersectionObserver((vistos) => vistos.filter((v) => v.isIntersecting).forEach((v, i) => {
    v.target.style.transitionDelay = `${i * 90}ms`;
    v.target.classList.add('visto');
    ojo.unobserve(v.target);
    // Al terminar se quitan las clases para no estorbar a las demás transiciones.
    setTimeout(() => { v.target.classList.remove('espera', 'visto'); v.target.style.transitionDelay = ''; }, 1000 + i * 90);
  }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll(selector).forEach((e) => {
    if (e.getBoundingClientRect().top < innerHeight) return;
    e.classList.add('espera');
    ojo.observe(e);
  });
}
/** La boca enseña el servicio que se señala; en pantallas táctiles, el que va pasando. */
export function vitrina(lista, inicial) {
  let actual = inicial; let avisar = () => {};
  const elegir = (fila) => {
    if (!fila || fila.dataset.id === actual) return;
    actual = fila.dataset.id;
    lista.querySelector('.activa')?.classList.remove('activa');
    fila.classList.add('activa');
    avisar(actual);
  };
  lista.addEventListener('focusin', (e) => elegir(e.target.closest('li')));
  if (matchMedia('(hover: hover)').matches) lista.addEventListener('pointerover', (e) => elegir(e.target.closest('li')));
  else {
    const ojo = new IntersectionObserver((v) => v.forEach((x) => x.isIntersecting && elegir(x.target)), { rootMargin: '-62% 0px -37% 0px' });
    [...lista.children].forEach((li) => ojo.observe(li));
  }
  return (fn) => { avisar = fn; fn(actual); };
}
