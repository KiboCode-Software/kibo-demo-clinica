import { profesionales, servicios } from './datos.js';
import { aFecha, ahoraMismo, enPalabras, hora, masPronto, mensaje, opciones, pesos, profesional, servicio, sumar } from './citas.js';
import { alCambiar, guardar, leer } from './memoria.js';

const $ = (id) => document.getElementById(id);
const POR_VISTA = 7;
const LIMITE = 63; // nueve semanas
const r = { servicio: 'valoracion', pro: '', dia: '', inicio: null, con: '', desde: 0 };
const precio = (s) => `${s.desde ? 'Desde ' : ''}${pesos(s.precio)}`;
const duracion = (m) => (m < 60 ? `${m} min` : m === 60 ? '1 hora' : `1 h ${m - 60} min`);

// La crema de la portada: la misma curva con cuatro grosores da las rayas.
$('tira').innerHTML = [['#0f7f77', 104], ['#fff', 92], ['#e8394c', 62], ['#fff', 30], ['#3cc4b8', 12]].map(([c, w]) => `<path d="M548 326C500 430 440 556 300 540C170 524 210 400 84 392" stroke="${c}" stroke-width="${w}"/>`).join('');

$('lista-servicios').innerHTML = servicios.map((s) => `<li><div><h3>${s.nombre}</h3><p>${s.detalle}</p></div><p class="dura"><span class="bloques" aria-hidden="true">${'<i></i>'.repeat(s.dura / 30)}</span>${duracion(s.dura)}</p><b>${precio(s)}</b><a class="boton claro chico" href="#cita" data-servicio="${s.id}" aria-label="Pedir cita: ${s.nombre}">Pedir cita</a></li>`).join('');
$('lista-equipo').innerHTML = profesionales.map((p) => `<li><svg viewBox="0 0 120 132" aria-hidden="true"><path d="M30 6C10 6 2 24 7 46c4 18 9 21 12 40 3 17 5 40 16 40 14 0 9-40 25-40s11 40 25 40c11 0 13-23 16-40 3-19 8-22 12-40 5-22-3-40-23-40-13 0-18 8-30 8S43 6 30 6z"/><text x="60" y="64" text-anchor="middle">${p.iniciales}</text></svg><h3>${p.nombre}</h3><p>${p.hace}</p><p class="cuando">${p.cuando}</p></li>`).join('');
$('servicio').innerHTML = servicios.map((s) => `<option value="${s.id}">${s.nombre} (${duracion(s.dura)}, ${precio(s).toLowerCase()})</option>`).join('');

const cerca = (dia, hoy) => (dia === hoy ? 'Hoy' : dia === sumar(hoy, 1) ? 'Mañana' : enPalabras(dia));
const pintarPronto = () => {
  const ahora = ahoraMismo();
  $('pronto').innerHTML = masPronto('valoracion', leer(), ahora).map((o) => `<a href="#cita" class="hueco" data-dia="${o.dia}" data-inicio="${o.inicio}" data-con="${o.pro}"><strong>${cerca(o.dia, ahora.dia)}</strong><span>${hora(o.inicio)}, ${profesional(o.pro).corto}</span></a>`).join('');
};

function pintar(foco) {
  const estado = leer();
  const ahora = ahoraMismo();
  const s = servicio(r.servicio);
  $('servicio').value = r.servicio;
  $('pro').innerHTML = [...(s.con.length > 1 ? [['', 'Quien esté libre']] : []), ...s.con.map((id) => [id, profesional(id).corto])].map(([id, t]) => `<label><input type="radio" name="pro" value="${id}" ${id === r.pro || s.con.length === 1 ? 'checked' : ''}><span>${t}</span></label>`).join('');

  const dias = Array.from({ length: POR_VISTA }, (_, i) => sumar(ahora.dia, r.desde + i));
  $('dias').innerHTML = dias.map((d) => {
    const n = opciones(r.servicio, r.pro, d, estado, ahora).length;
    const f = aFecha(d);
    const nota = n ? (n === 1 ? '1 hora' : `${n} horas`) : 'Sin cupo';
    return `<button type="button" class="dia" data-dia="${d}" aria-pressed="${d === r.dia}" aria-label="${enPalabras(d)}, ${n ? `${nota} libres` : 'sin cupo'}" ${n ? '' : 'disabled'}><span>${f.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '')}</span><b>${f.getDate()}</b><span>${f.toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}</span><small>${nota}</small></button>`;
  }).join('');
  $('antes').disabled = r.desde === 0;
  $('despues').disabled = r.desde + POR_VISTA >= LIMITE;

  const horas = r.dia ? opciones(r.servicio, r.pro, r.dia, estado, ahora) : [];
  if (r.inicio !== null && !horas.some((o) => o.inicio === r.inicio)) r.inicio = null;
  const grupo = (titulo, lista) => (lista.length ? `<div class="grupo"><h4>${titulo}</h4><div class="opciones">${lista.map((o) => `<button type="button" class="hora" data-inicio="${o.inicio}" data-con="${o.pro}" aria-pressed="${o.inicio === r.inicio}">${hora(o.inicio)}</button>`).join('')}</div></div>` : '');
  $('horas').innerHTML = r.dia ? grupo('En la mañana', horas.filter((o) => o.inicio < 720)) + grupo('En la tarde', horas.filter((o) => o.inicio >= 720)) : '<p class="vacio">Primero elige un día.</p>';

  $('resumen').innerHTML = r.inicio === null ? `${s.nombre}<br><b>${precio(s)}</b>` : `${s.nombre} con ${profesional(r.con).corto}, ${enPalabras(r.dia)} a las ${hora(r.inicio)}<br><b>${precio(s)}</b>`;
  pintarPronto();
  if (foco) document.querySelector(foco)?.focus({ preventScroll: true });
}
/** Mueve la franja de días para que se vea el elegido, o el primero con cupo. */
function mostrarDia(dia) {
  const n = Math.round((aFecha(dia) - aFecha(ahoraMismo().dia)) / 864e5);
  r.desde = Math.max(0, Math.floor(n / POR_VISTA) * POR_VISTA);
}
function elegirServicio(id) {
  Object.assign(r, { servicio: id, dia: '', inicio: null });
  if (!servicio(id).con.includes(r.pro)) r.pro = '';
  const [o] = masPronto(id, leer(), ahoraMismo(), 1);
  if (o) mostrarDia(o.dia);
  $('error').textContent = '';
  pintar();
}

$('formulario').addEventListener('change', (e) => {
  if (e.target.id === 'servicio') elegirServicio(e.target.value);
  if (e.target.name === 'pro') { Object.assign(r, { pro: e.target.value, inicio: null }); pintar(`[name=pro][value="${r.pro}"]`); }
});
$('nombre').addEventListener('input', () => { $('error').textContent = ''; });
$('dias').addEventListener('click', (e) => {
  const dia = e.target.closest('[data-dia]')?.dataset.dia;
  if (!dia) return;
  Object.assign(r, { dia, inicio: null });
  $('error').textContent = '';
  pintar(`#dias [data-dia="${dia}"]`);
});
$('horas').addEventListener('click', (e) => {
  const b = e.target.closest('[data-inicio]');
  if (!b) return;
  Object.assign(r, { inicio: Number(b.dataset.inicio), con: b.dataset.con });
  $('error').textContent = '';
  pintar(`#horas [data-inicio="${r.inicio}"]`);
});
$('antes').addEventListener('click', () => { r.desde -= POR_VISTA; pintar(); });
$('despues').addEventListener('click', () => { r.desde += POR_VISTA; pintar(); });
$('pronto').addEventListener('click', (e) => {
  const b = e.target.closest('.hueco');
  if (!b) return;
  Object.assign(r, { servicio: 'valoracion', pro: '', dia: b.dataset.dia, inicio: Number(b.dataset.inicio), con: b.dataset.con });
  mostrarDia(r.dia);
  pintar();
});
$('lista-servicios').addEventListener('click', (e) => {
  const id = e.target.closest('[data-servicio]')?.dataset.servicio;
  if (id) elegirServicio(id);
});
$('formulario').addEventListener('submit', (e) => {
  e.preventDefault();
  const falta = (texto, donde) => { $('error').textContent = texto; donde?.focus(); };
  const nombre = $('nombre').value.trim();
  if (!r.dia) return falta('Elige un día con cupo.');
  if (r.inicio === null) return falta('Elige la hora de tu cita.');
  if (!nombre) return falta('Escribe tu nombre para la cita.', $('nombre'));
  const estado = leer();
  // Se revisa otra vez: otra persona pudo apartar la hora mientras tanto.
  const o = opciones(r.servicio, r.pro, r.dia, estado, ahoraMismo()).find((x) => x.inicio === r.inicio);
  if (!o) { r.inicio = null; pintar(); return falta('Esa hora se acaba de ocupar. Elige otra.'); }
  const cita = { id: Date.now(), estado: 'nueva', servicio: r.servicio, pro: o.pro, dia: r.dia, inicio: r.inicio, nombre, nota: $('nota').value.trim() };
  estado.citas.unshift(cita);
  guardar(estado);
  $('mensaje').textContent = mensaje(cita);
  $('listo').showModal();
  Object.assign(r, { dia: '', inicio: null });
  $('nota').value = '';
  pintar();
});
$('cerrar').addEventListener('click', () => $('listo').close());
alCambiar(() => pintar());
elegirServicio(r.servicio);
