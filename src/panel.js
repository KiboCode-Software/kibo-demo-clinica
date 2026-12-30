import { profesionales } from './datos.js';
import { ahoraMismo, bloques, enPalabras, hora, jornada, ocupados, pesos, profesional, servicio, sumar } from './citas.js';
import { alCambiar, guardar, leer, reiniciar } from './memoria.js';

const $ = (id) => document.getElementById(id);
const hoy = ahoraMismo().dia;
const abre = (d) => profesionales.some((p) => jornada(p.id, d).length);
/** Salta domingos y festivos. */
const mover = (d, n) => { do d = sumar(d, n); while (!abre(d)); return d; };
let dia = abre(hoy) ? hoy : mover(hoy, 1);
let quien = profesionales[0].id;
// El nombre y la nota los escribe quien pide la cita: se muestran como texto, nunca como HTML.
const seguro = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

$('quien').innerHTML = profesionales.map((p) => `<label><input type="radio" name="quien" value="${p.id}" ${p.id === quien ? 'checked' : ''}><span>${p.corto}</span></label>`).join('');

function tarjeta(c) {
  const s = servicio(c.servicio);
  const boton = (hace, texto, claro) => `<button type="button" class="boton chico ${claro ? 'claro' : ''}" data-id="${c.id}" data-hace="${hace}">${texto}</button>`;
  const acciones = c.estado === 'nueva' ? boton('confirmada', 'Confirmar') + boton('rechazada', 'Rechazar', true) : c.estado === 'confirmada' ? boton('rechazada', 'Cancelar cita', true) : '';
  return `<article class="solicitud"><header><h3>${seguro(c.nombre)}</h3><span class="estado ${c.estado}">${c.estado[0].toUpperCase()}${c.estado.slice(1)}</span></header><p>${s.nombre} con ${profesional(c.pro).corto}, ${s.desde ? 'desde ' : ''}${pesos(s.precio)}</p><p>${enPalabras(c.dia)}, ${hora(c.inicio)}</p>${c.nota ? `<p>Nota: ${seguro(c.nota)}</p>` : ''}${acciones ? `<div class="acciones">${acciones}</div>` : ''}</article>`;
}
function columna(p, estado) {
  const citas = estado.citas.filter((c) => c.pro === p.id && c.dia === dia && c.estado !== 'rechazada');
  const lleno = ocupados(p.id, dia, estado);
  const suyas = jornada(p.id, dia);
  const tapadas = new Set(citas.flatMap(bloques));
  const fila = (m) => (m - 480) / 30 + 1;
  const horas = suyas.filter((m) => !tapadas.has(m)).map((m) => `<button type="button" class="casilla ${lleno.has(m) ? 'llena' : ''}" data-fila="${fila(m)}" data-pro="${p.id}" data-minuto="${m}" aria-pressed="${lleno.has(m)}" aria-label="${p.corto}, ${hora(m)}, ${lleno.has(m) ? 'ocupada' : 'libre'}">${lleno.has(m) ? 'Ocupada' : ''}</button>`);
  const puestas = citas.map((c) => `<div class="puesta ${c.estado}" data-fila="${fila(c.inicio)} / span ${bloques(c).length}"><b>${seguro(c.nombre)}</b> <span>${servicio(c.servicio).nombre}</span></div>`);
  return `<div class="columna" data-de="${p.id}"><h3>${p.corto}</h3><div class="rejilla">${suyas.length ? horas.join('') + puestas.join('') : '<p class="no-atiende">No atiende este día</p>'}</div></div>`;
}
function pintar(foco) {
  const estado = leer();
  $('solicitudes').innerHTML = estado.citas.map(tarjeta).join('') || '<div class="sin"><p>Todavía no hay solicitudes. Pide una cita en la web y aparecerá aquí.</p><a class="boton" href="/#cita">Pedir una cita de prueba</a></div>';
  $('fecha').textContent = enPalabras(dia);
  $('antes').disabled = dia <= hoy || mover(dia, -1) < hoy;
  const tarde = profesionales.some((p) => jornada(p.id, dia).some((m) => m >= 840));
  const marcas = Array.from({ length: tarde ? 10 : 4 }, (_, i) => `<span data-fila="${i * 2 + 1} / span 2">${hora(480 + i * 60)}</span>`).join('');
  $('tabla').className = tarde ? '' : 'corta';
  $('tabla').dataset.quien = quien;
  $('tabla').innerHTML = `<div class="marcas" aria-hidden="true"><h3>&nbsp;</h3><div class="rejilla">${marcas}</div></div>${profesionales.map((p) => columna(p, estado)).join('')}`;
  // La política de seguridad no admite style="" en el HTML: la fila se pone desde aquí.
  $('tabla').querySelectorAll('[data-fila]').forEach((e) => { e.style.gridRow = e.dataset.fila; });
  if (foco) document.querySelector(foco)?.focus({ preventScroll: true });
}

$('solicitudes').addEventListener('click', (e) => {
  const b = e.target.closest('[data-hace]');
  if (!b) return;
  const estado = leer();
  const c = estado.citas.find((x) => String(x.id) === b.dataset.id);
  if (!c) return pintar();
  c.estado = b.dataset.hace;
  guardar(estado);
  dia = c.dia;
  quien = c.pro;
  document.querySelector(`[name=quien][value=${quien}]`).checked = true;
  $('aviso').textContent = `Cita de ${c.nombre}: ${c.estado}.`;
  pintar(`[data-id="${c.id}"]`);
});
$('tabla').addEventListener('click', (e) => {
  const b = e.target.closest('[data-minuto]');
  if (!b) return;
  const { pro, minuto } = b.dataset;
  const estado = leer();
  estado.cambios[`${pro}|${dia}|${minuto}`] = !ocupados(pro, dia, estado).has(Number(minuto));
  guardar(estado);
  pintar(`[data-pro="${pro}"][data-minuto="${minuto}"]`);
});
$('quien').addEventListener('change', (e) => { quien = e.target.value; pintar(); });
$('antes').addEventListener('click', () => { dia = mover(dia, -1); pintar(); });
$('despues').addEventListener('click', () => { dia = mover(dia, 1); pintar(); });
$('reiniciar').addEventListener('click', () => { reiniciar(); $('aviso').textContent = 'Se borraron las pruebas.'; pintar(); });
alCambiar(() => pintar());
// Si hay solicitudes por revisar, abre el día de la más reciente.
const pendiente = leer().citas.find((c) => c.estado === 'nueva' && c.dia >= hoy);
if (pendiente) { dia = pendiente.dia; quien = pendiente.pro; document.querySelector(`[name=quien][value=${quien}]`).checked = true; }
pintar();
