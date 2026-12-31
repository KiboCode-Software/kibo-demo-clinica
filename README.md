# Muelario

Demostración de [KiboCode](https://www.kibocode.lat): la web de una clínica dental **ficticia**, con servicios, precios y citas en línea.

- `index.html`: la web. Se elige servicio, profesional, día y hora; solo salen horas en las que el servicio cabe completo.
- `panel.html`: la agenda de la clínica. Se confirman, rechazan o cancelan citas y se bloquean horas.
- `src/datos.js`: servicios, precios, profesionales, turnos y festivos.
- `src/efectos.js`: las animaciones; no toca datos ni reglas.
- `src/fotos/`: fotos de Unsplash, con su origen en `ORIGEN.md`.
- `src/citas.js`: las reglas de la agenda, probadas en `test/`.

Todo se guarda solo en el navegador de quien prueba. No hay servidor ni datos reales.

```
npm install
npm run dev
npm test
npm run build
```
