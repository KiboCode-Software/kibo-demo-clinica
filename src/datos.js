// Todo lo que el negocio cambiaría: servicios, profesionales y horarios.
export const negocio = 'Muelario';
export const profesionales = [
  { id: 'ines', nombre: 'Dra. Inés Valdelamar', corto: 'Dra. Inés', iniciales: 'IV', hace: 'Odontología general y estética', dias: [1, 2, 3, 4, 5, 6], cuando: 'Lunes a sábado' },
  { id: 'tomas', nombre: 'Dr. Tomás Arizala', corto: 'Dr. Tomás', iniciales: 'TA', hace: 'Ortodoncia', dias: [2, 4, 6], cuando: 'Martes, jueves y sábado' },
  { id: 'lucia', nombre: 'Dra. Lucía Pantano', corto: 'Dra. Lucía', iniciales: 'LP', hace: 'Odontología general y para niños', dias: [1, 2, 3, 4, 5], cuando: 'Lunes a viernes' },
];
// `dura` en minutos, siempre en bloques de media hora.
export const servicios = [
  { id: 'valoracion', nombre: 'Valoración', detalle: 'Revisión completa y plan con precios', dura: 30, precio: 60000, con: ['ines', 'lucia'] },
  { id: 'limpieza', nombre: 'Limpieza', detalle: 'Retiro de sarro, pulido y flúor', dura: 60, precio: 130000, con: ['ines', 'lucia'] },
  { id: 'resina', nombre: 'Resina', detalle: 'Para una caries o un borde partido', dura: 60, precio: 160000, desde: true, con: ['ines', 'lucia'] },
  { id: 'blanqueamiento', nombre: 'Blanqueamiento', detalle: 'En una sola visita, con valoración previa', dura: 90, precio: 420000, con: ['ines'] },
  { id: 'ortodoncia', nombre: 'Control de ortodoncia', detalle: 'Ajuste mensual de brackets', dura: 30, precio: 95000, con: ['tomas'] },
  { id: 'ninos', nombre: 'Primera visita de niños', detalle: 'Conocer la silla y contar los dientes', dura: 30, precio: 55000, con: ['lucia'] },
];
// Turnos en minutos desde medianoche. 0 es domingo.
const semana = [[480, 720], [840, 1080]];
export const turnos = { 0: [], 1: semana, 2: semana, 3: semana, 4: semana, 5: semana, 6: [[480, 720]] };
// Festivos de Colombia en 2027: en una web real se cargan cada año.
export const festivos = ['2027-01-01', '2027-01-11', '2027-03-22', '2027-03-25', '2027-03-26', '2027-05-01', '2027-05-10', '2027-05-31', '2027-06-07', '2027-07-05', '2027-07-20', '2027-08-07', '2027-08-16', '2027-10-18', '2027-11-01', '2027-11-15', '2027-12-08', '2027-12-25'];
