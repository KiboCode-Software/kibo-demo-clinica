// Lista desplegable con el estilo de la página. El <select> sigue siendo el dueño del valor:
// sin este archivo, el formulario funciona con la lista del navegador.
export function lista(select, dibujar) {
  const id = select.id;
  const rotulo = document.querySelector(`label[for="${id}"]`);
  rotulo.id = `${id}-rotulo`;
  rotulo.htmlFor = `${id}-boton`;
  const caja = document.createElement('div');
  caja.className = 'lista';
  caja.innerHTML = `<button type="button" id="${id}-boton" class="lista-boton" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-opciones" aria-labelledby="${id}-rotulo ${id}-boton"></button><ul id="${id}-opciones" role="listbox" aria-labelledby="${id}-rotulo" hidden></ul>`;
  const [boton, menu] = caja.children;
  menu.innerHTML = [...select.options].map((o, i) => `<li role="option" id="${id}-op-${i}" data-i="${i}">${dibujar(o.value)}</li>`).join('');
  select.after(caja);
  select.hidden = true;
  let marcada = 0; let letras = ''; let espera;
  const abierta = () => !menu.hidden;
  const marcar = (i) => {
    marcada = Math.max(0, Math.min(menu.children.length - 1, i));
    [...menu.children].forEach((li, n) => li.classList.toggle('marcada', n === marcada));
    boton.setAttribute('aria-activedescendant', `${id}-op-${marcada}`);
    const li = menu.children[marcada];
    if (li.offsetTop < menu.scrollTop) menu.scrollTop = li.offsetTop;
    if (li.offsetTop + li.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = li.offsetTop + li.offsetHeight - menu.clientHeight;
  };
  const abrir = (si) => {
    menu.hidden = !si;
    boton.setAttribute('aria-expanded', si);
    if (si) marcar(select.selectedIndex); else boton.removeAttribute('aria-activedescendant');
  };
  const poner = () => {
    boton.innerHTML = dibujar(select.value);
    [...menu.children].forEach((li, n) => li.setAttribute('aria-selected', n === select.selectedIndex));
  };
  const elegir = (i) => {
    abrir(false);
    boton.focus();
    if (i === select.selectedIndex) return;
    select.selectedIndex = i;
    poner();
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  boton.addEventListener('click', () => abrir(!abierta()));
  boton.addEventListener('keydown', (e) => {
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (paso) { e.preventDefault(); if (abierta()) marcar(marcada + paso); else abrir(true); }
    else if (abierta() && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); marcar(e.key === 'Home' ? 0 : Infinity); }
    else if (abierta() && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); elegir(marcada); }
    else if (abierta() && e.key === 'Escape') { e.preventDefault(); abrir(false); }
    else if (e.key.length === 1 && e.key !== ' ') { // escribir salta a la opción que empieza así
      letras += e.key.toLowerCase(); clearTimeout(espera); espera = setTimeout(() => { letras = ''; }, 700);
      const i = [...select.options].findIndex((o) => o.text.toLowerCase().startsWith(letras));
      if (i >= 0) { if (!abierta()) abrir(true); marcar(i); }
    }
  });
  menu.addEventListener('pointerdown', (e) => e.preventDefault()); // el foco no sale del botón
  menu.addEventListener('pointermove', (e) => { const li = e.target.closest('li'); if (li && Number(li.dataset.i) !== marcada) marcar(Number(li.dataset.i)); });
  menu.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) elegir(Number(li.dataset.i)); });
  boton.addEventListener('blur', () => abrir(false));
  poner();
  return poner;
}
