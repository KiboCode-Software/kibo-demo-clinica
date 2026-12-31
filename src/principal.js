import { festivos, profesionales, servicios } from './datos.js';
import { aFecha, ahoraMismo, enPalabras, hora, masPronto, mensaje, opciones, pesos, profesional, servicio, sumar } from './citas.js';
import { alCambiar, guardar, leer } from './memoria.js';
import { lista } from './lista.js';
import { encabezado, revelar, vitrina } from './efectos.js';

const $ = (id) => document.getElementById(id);
const POR_VISTA = 7;
const LIMITE = 63; // nueve semanas
const r = { servicio: 'valoracion', pro: '', dia: '', inicio: null, con: '', desde: 0 };
const precio = (s) => `${s.desde ? 'Desde ' : ''}${pesos(s.precio)}`;
const duracion = (m) => (m < 60 ? `${m} min` : m === 60 ? '1 hora' : `1 h ${m - 60} min`);

$('lista-servicios').innerHTML = servicios.map((s, i) => `<li data-id="${s.id}" class="${i ? '' : 'activa'}"><div><h3>${s.nombre}</h3><p>${s.detalle}</p></div><p class="dura"><span class="bloques" aria-hidden="true">${'<i></i>'.repeat(s.dura / 30)}</span>${duracion(s.dura)}</p><b>${precio(s)}</b><a class="boton claro chico" href="#cita" data-servicio="${s.id}" aria-label="Pedir cita: ${s.nombre}">Pedir cita</a></li>`).join('');
const retratos = import.meta.glob('./equipo/*.webp', { eager: true, query: '?url', import: 'default' });
$('lista-equipo').innerHTML = profesionales.map((p) => `<li><div class="retrato"><img src="${retratos[`./equipo/${p.id}.webp`]}" alt="Retrato de ${p.nombre}" width="810" height="900" loading="lazy"></div><h3>${p.nombre}</h3><p>${p.hace}</p><p class="cuando">${p.cuando}</p></li>`).join('');
$('servicio').innerHTML = servicios.map((s) => `<option value="${s.id}">${s.nombre} (${duracion(s.dura)}, ${precio(s).toLowerCase()})</option>`).join('');

const ponerServicio = lista($('servicio'), (id) => { const s = servicio(id); return `<b>${s.nombre}</b><small>${duracion(s.dura)}, ${precio(s).toLowerCase()}</small>`; });

const cerca = (dia, hoy) => (dia === hoy ? 'Hoy' : dia === sumar(hoy, 1) ? 'Mañana' : enPalabras(dia));
const pintarPronto = () => {
  const ahora = ahoraMismo();
  $('pronto').innerHTML = masPronto('valoracion', leer(), ahora).map((o) => `<a href="#cita" class="hueco" data-dia="${o.dia}" data-inicio="${o.inicio}" data-con="${o.pro}"><strong>${cerca(o.dia, ahora.dia)}</strong><span>${hora(o.inicio)}, ${profesional(o.pro).corto}</span></a>`).join('');
};

/** Repite una animación de entrada, solo cuando el contenido de verdad cambió. */
const claves = {};
function entrar(id, clave) {
  if (claves[id] === clave) return;
  claves[id] = clave;
  $(id).classList.remove('entra');
  void $(id).offsetWidth;
  $(id).classList.add('entra');
}
/** La boleta del costado: los mismos datos del resumen, para leerlos de un vistazo. */
let anterior = [];
function pintarBoleta(s) {
  const con = r.inicio !== null ? r.con : r.pro || (s.con.length === 1 ? s.con[0] : '');
  const filas = [['Servicio', s.nombre], ['Con', con ? profesional(con).corto : 'Quien esté libre'], ['Día', r.dia && enPalabras(r.dia)], ['Hora', r.inicio !== null && hora(r.inicio)]];
  $('boleta').innerHTML = `<dl>${filas.map(([t, v], i) => `<div><dt>${t}</dt><dd class="${v ? '' : 'falta'} ${anterior.length && v && v !== anterior[i] ? 'cambia' : ''}">${v || 'Por elegir'}</dd></div>`).join('')}</dl><p class="valor"><span>Valor</span><b>${precio(s)}</b></p>`;
  anterior = filas.map(([, v]) => v);
  pintarAvance();
}
function pintarAvance() {
  const hechos = [true, !!r.dia, r.inicio !== null, !!$('nombre').value.trim()];
  document.querySelectorAll('.avance i').forEach((e, i) => e.classList.toggle('hecho', hechos[i]));
}

function pintar(foco) {
  const estado = leer();
  const ahora = ahoraMismo();
  const s = servicio(r.servicio);
  $('servicio').value = r.servicio;
  ponerServicio();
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
  pintarBoleta(s);
  entrar('dias', `${r.servicio}|${r.desde}`);
  entrar('horas', `${r.servicio}|${r.pro}|${r.dia}`);
  pintarPronto();
  const elegido = foco && document.querySelector(foco);
  if (elegido) { elegido.focus({ preventScroll: true }); elegido.classList.add('recien'); }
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
$('nombre').addEventListener('input', () => { $('error').textContent = ''; pintarAvance(); });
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

// Marca en el horario la fila de hoy.
const hoy = ahoraMismo().dia;
const semana = aFecha(hoy).getDay();
$('horario').children[festivos.includes(hoy) || semana === 0 ? 2 : semana === 6 ? 1 : 0].classList.add('hoy');

encabezado(document.querySelector('.cabeza'));
revelar('main h2:not(.portada h2), #lista-equipo li, .paso, .cierre, #horario > div');

// La boca en 3D llega después: la página ya se lee y se usa sin ella.
const tratamiento = vitrina($('lista-servicios'), servicios[0].id);
import('./boca.js').then(({ crearBoca }) => {
  crearBoca($('boca'));
  const boca = crearBoca($('tratamiento'), { modo: 'tratamiento' });
  tratamiento((id) => boca.mostrar(id));
}).catch(() => document.body.classList.add('sin-3d')); // sin WebGL queda una imagen fija
