# Muelario

Demostración de [KiboCode](https://www.kibocode.lat): la web de una clínica dental **ficticia**, con servicios, precios y citas en línea.

- `index.html`: la web. Se elige servicio, profesional, día y hora; solo salen horas en las que el servicio cabe completo.
- `panel.html`: la agenda de la clínica. Se confirman, rechazan o cancelan citas y se bloquean horas.
- `src/datos.js`: servicios, precios, profesionales, turnos y festivos.
- `src/citas.js`: las reglas de la agenda, probadas en `test/`.
- `src/boca.js`: la boca en 3D, modelada por código con three.js. Enseña cada tratamiento y se carga aparte; sin WebGL queda una imagen fija.
- `src/efectos.js`: el resto del movimiento; no toca datos ni reglas.
- `src/lista.js`: la lista desplegable de servicios, con teclado y lector de pantalla.
- `src/equipo/`: retratos ilustrativos de Unsplash, con su origen en `ORIGEN.md`.

Todo se guarda solo en el navegador de quien prueba. No hay servidor ni datos reales.

```
npm install
npm run dev
npm test
npm run build
```
