// Solo presentación: si este archivo faltara, la página seguiría funcionando igual.
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El encabezado es transparente sobre la portada y se vuelve sólido al bajar. */
export function encabezado(cabeza) {
  const mirar = () => cabeza.classList.toggle('sobre-foto', scrollY < 40);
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
    setTimeout(() => { v.target.classList.remove('espera', 'visto'); v.target.style.transitionDelay = ''; }, 1100 + i * 90);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll(selector).forEach((e) => {
    if (e.getBoundingClientRect().top < innerHeight) return;
    e.classList.add('espera');
    ojo.observe(e);
  });
}
/** La foto de los servicios sigue a la fila que se señala o se enfoca. */
export function vitrina(lista, marco) {
  const elegir = (e) => {
    const fila = e.target.closest('li');
    const foto = marco.querySelector(`[data-foto="${fila?.dataset.id}"]`);
    if (!foto || foto.classList.contains('actual')) return;
    marco.querySelector('.previa')?.classList.remove('previa');
    marco.querySelector('.actual')?.classList.replace('actual', 'previa');
    foto.classList.remove('previa');
    foto.classList.add('actual');
    lista.querySelector('.activa')?.classList.remove('activa');
    fila.classList.add('activa');
  };
  lista.addEventListener('pointerover', elegir);
  lista.addEventListener('focusin', elegir);
}
/** Brillo del metal: sigue al puntero sobre cada placa. */
export function brillo(placas) {
  if (quieto || !matchMedia('(hover: hover)').matches) return;
  placas.forEach((p) => p.addEventListener('pointermove', (e) => {
    const c = p.getBoundingClientRect();
    const x = (e.clientX - c.left) / c.width;
    const y = (e.clientY - c.top) / c.height;
    p.style.setProperty('--luz', `${x * 100}%`);
    p.style.setProperty('--gx', `${(x - 0.5) * 9}deg`);
    p.style.setProperty('--gy', `${(0.5 - y) * 9}deg`);
  }));
  placas.forEach((p) => p.addEventListener('pointerleave', () => ['--luz', '--gx', '--gy'].forEach((v) => p.style.removeProperty(v))));
}
