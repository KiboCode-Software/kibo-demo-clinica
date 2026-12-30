// Reglas de la agenda, sin tocar la pantalla: se prueban solas en test/.
import { festivos, negocio, profesionales, servicios, turnos } from './datos.js';

export const BLOQUE = 30;
const dos = (n) => String(n).padStart(2, '0');
export const aIso = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
// Mediodía: así un cambio de hora nunca mueve el día.
export const aFecha = (iso) => new Date(`${iso}T12:00:00`);
export const sumar = (iso, dias) => {
  const d = aFecha(iso);
  d.setDate(d.getDate() + dias);
  return aIso(d);
};
export const pesos = (n) => `$${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;
export const enPalabras = (iso) => aFecha(iso).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
export const hora = (m) => {
  const h = Math.floor(m / 60);
  return `${h > 12 ? h - 12 : h}:${dos(m % 60)} ${h >= 12 ? 'p. m.' : 'a. m.'}`;
};
export const ahoraMismo = () => {
  const d = new Date();
  return { dia: aIso(d), minuto: d.getHours() * 60 + d.getMinutes() };
};
export const servicio = (id) => servicios.find((s) => s.id === id);
export const profesional = (id) => profesionales.find((p) => p.id === id);

/** Medias horas en que atiende un profesional ese día. */
export function jornada(pro, dia) {
  const n = aFecha(dia).getDay();
  if (festivos.includes(dia) || !profesional(pro).dias.includes(n)) return [];
  return turnos[n].flatMap(([a, b]) => Array.from({ length: (b - a) / BLOQUE }, (_, i) => a + i * BLOQUE));
}
/** Horas ocupadas de ejemplo: siempre las mismas para el mismo día, para que la agenda no salga vacía. */
export function deEjemplo(pro, dia, minuto) {
  let h = 2166136261;
  for (const c of `${pro}${dia}${Math.floor(minuto / 60)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) % 10 < 4;
}
export const bloques = (cita) => Array.from({ length: servicio(cita.servicio).dura / BLOQUE }, (_, i) => cita.inicio + i * BLOQUE);

/** Una solicitud nueva ya aparta la hora: dos personas no pueden pedir la misma. */
export function ocupados(pro, dia, estado) {
  const lista = new Set(jornada(pro, dia).filter((m) => estado.cambios[`${pro}|${dia}|${m}`] ?? deEjemplo(pro, dia, m)));
  for (const c of estado.citas) if (c.pro === pro && c.dia === dia && c.estado !== 'rechazada') bloques(c).forEach((m) => lista.add(m));
  return lista;
}
/** Horas de inicio en que cabe el servicio entero. Hoy se pide con una hora de anticipación. */
export function libres(pro, dia, dura, estado, ahora) {
  if (dia < ahora.dia) return [];
  const abre = new Set(jornada(pro, dia));
  const lleno = ocupados(pro, dia, estado);
  return [...abre].filter((m) => {
    if (dia === ahora.dia && m < ahora.minuto + 60) return false;
    for (let x = m; x < m + dura; x += BLOQUE) if (!abre.has(x) || lleno.has(x)) return false;
    return true;
  });
}
/** Horas para un servicio con un profesional, o con cualquiera (pro vacío). */
export function opciones(idServicio, pro, dia, estado, ahora) {
  const s = servicio(idServicio);
  const mapa = new Map();
  for (const p of pro ? [pro] : s.con) for (const m of libres(p, dia, s.dura, estado, ahora)) if (!mapa.has(m)) mapa.set(m, p);
  return [...mapa].sort((a, b) => a[0] - b[0]).map(([inicio, quien]) => ({ inicio, pro: quien }));
}
/** La primera hora de cada uno de los próximos días con espacio. */
export function masPronto(idServicio, estado, ahora, cuantas = 3) {
  const lista = [];
  for (let i = 0; i < 60 && lista.length < cuantas; i++) {
    const dia = sumar(ahora.dia, i);
    const [o] = opciones(idServicio, '', dia, estado, ahora);
    if (o) lista.push({ dia, ...o });
  }
  return lista;
}
export function mensaje(c) {
  const s = servicio(c.servicio);
  const lineas = [`Hola, ${negocio}. Quiero pedir una cita.`, '', `Servicio: ${s.nombre}`, `Con: ${profesional(c.pro).nombre}`, `Día: ${enPalabras(c.dia)}`, `Hora: ${hora(c.inicio)}`, `Valor: ${s.desde ? 'desde ' : ''}${pesos(s.precio)}`];
  if (c.nota) lineas.push(`Nota: ${c.nota}`);
  return [...lineas, '', `A nombre de: ${c.nombre}`].join('\n');
}
