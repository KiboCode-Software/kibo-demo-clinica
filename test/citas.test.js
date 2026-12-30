import test from 'node:test';
import assert from 'node:assert/strict';
import { hora, jornada, libres, masPronto, mensaje, ocupados, opciones, pesos } from '../src/citas.js';

const dia = '2027-01-12'; // martes: atienden los tres
const ahora = { dia: '2027-01-08', minuto: 600 };
/** Agenda sin ejemplos: todo libre ese día. */
const vacia = () => ({ inicio: ahora.dia, citas: [], cambios: Object.fromEntries(['ines', 'tomas', 'lucia'].flatMap((p) => jornada(p, dia).map((m) => [`${p}|${dia}|${m}`, false]))) });
const cita = (x) => ({ id: 1, estado: 'nueva', servicio: 'limpieza', pro: 'ines', dia, inicio: 540, nombre: 'Ana', nota: '', ...x });

test('no atiende domingos, festivos ni días que no le tocan', () => {
  assert.deepEqual(jornada('ines', '2027-01-10'), []);
  assert.deepEqual(jornada('ines', '2027-01-11'), []);
  assert.deepEqual(jornada('tomas', '2027-01-13'), []);
  assert.equal(jornada('ines', dia).length, 16);
});
test('una cita larga no se monta sobre el almuerzo ni el cierre', () => {
  const h = libres('ines', dia, 90, vacia(), ahora);
  assert.equal(h.includes(630), true);
  assert.equal(h.includes(660), false);
  assert.equal(h.at(-1), 990);
});
test('una solicitud aparta su hora completa y rechazarla la libera', () => {
  const e = vacia();
  e.citas.push(cita());
  assert.deepEqual([...ocupados('ines', dia, e)], [540, 570]);
  assert.equal(libres('ines', dia, 60, e, ahora).includes(510), false);
  assert.equal(libres('ines', dia, 60, e, ahora).includes(600), true);
  e.citas[0].estado = 'rechazada';
  assert.equal(ocupados('ines', dia, e).size, 0);
});
test('con cualquiera, pasa al siguiente profesional que tenga espacio', () => {
  const e = vacia();
  e.citas.push(cita());
  assert.equal(opciones('limpieza', '', dia, e, ahora).find((o) => o.inicio === 540).pro, 'lucia');
  assert.equal(opciones('limpieza', 'ines', dia, e, ahora).some((o) => o.inicio === 540), false);
});
test('hoy no ofrece horas pasadas ni con menos de una hora', () => {
  assert.equal(libres('ines', dia, 30, vacia(), { dia, minuto: 610 })[0], 690);
  assert.deepEqual(libres('ines', dia, 30, vacia(), { dia: '2027-01-13', minuto: 0 }), []);
});
test('lo más pronto da días distintos y en orden', () => {
  const l = masPronto('ortodoncia', vacia(), ahora);
  assert.equal(l.length, 3);
  assert.ok(l[0].dia < l[1].dia && l[1].dia < l[2].dia);
  assert.ok(l.every((x) => x.pro === 'tomas'));
});
test('el panel puede bloquear una hora', () => {
  const e = vacia();
  e.cambios[`ines|${dia}|480`] = true;
  assert.equal(libres('ines', dia, 30, e, ahora).includes(480), false);
});
test('los ejemplos dejan una mezcla de horas libres y ocupadas', () => {
  let todas = 0; let llenas = 0;
  for (let d = 1; d <= 28; d++) {
    const x = `2027-02-${String(d).padStart(2, '0')}`;
    todas += jornada('ines', x).length;
    llenas += ocupados('ines', x, { citas: [], cambios: {} }).size;
  }
  assert.ok(llenas / todas > 0.25 && llenas / todas < 0.55, String(llenas / todas));
});
test('el mensaje lleva todos los datos', () => {
  const m = mensaje(cita({ servicio: 'resina' }));
  assert.match(m, /Hora: 9:00 a\. m\./);
  assert.match(m, /desde \$160\.000/);
  assert.doesNotMatch(m, /Nota/);
  assert.equal(hora(720), '12:00 p. m.');
  assert.equal(pesos(55000), '$55.000');
});
