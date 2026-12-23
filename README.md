# Dashboard Casa

Panel familiar para el marco de fotos de la cocina (1280×800, táctil) y para los móviles.

- Web: https://jliriom.github.io/dashboard-casa/
- Datos: Google Sheet "Dashboard Casa - Datos", leída y escrita a través del puente de Apps Script "Dashboard Casa - Puente" (protegido con clave).
- Tiempo: Open-Meteo, sin clave.

## Archivos

- `index.html`: la página.
- `app.js`: toda la lógica. Escrita en JavaScript antiguo (ES5, XMLHttpRequest) para que funcione en navegadores Android viejos.
- `sw.js`: guarda la web en el móvil para que abra sin cobertura (el marco no lo usa: su navegador es demasiado antiguo).
- `estilo.css`: estilos. Sin variables CSS, sin grid y sin `gap` en flex, por el mismo motivo.

## Primer uso en cada aparato

La web pide la clave del puente y, después, de quién es el aparato. Lo guarda en ese navegador y no lo vuelve a preguntar.
En el marco también se puede abrir una vez con `https://jliriom.github.io/dashboard-casa/#clave=LA_CLAVE&quien=Pantalla`: la web guarda los datos y borra el enlace del historial.

La clave no se guarda nunca en este repositorio. Tampoco los nombres de la familia ni la ciudad: están en la pestaña Config de la hoja (filas «Nombre…», «Color …» y «Ciudad»). No los escribas en el código ni en los mensajes de los commits.

## Pantallas

Inicio (reloj, tiempo, próximos días, compra y tareas), Compra, Tareas, Agenda, Abuelos (quién viene, turnos y quién duerme), Recetas en modo cocina, salvapantallas de fotos y modo noche.
En una pantalla ancha (el marco) se ve la versión de marco; en un móvil, la versión con pestañas abajo.

## Publicar cambios

Cada vez que se cambie la web, sube a la vez el número de `VERSION` en `app.js`, el de `version.txt` y los `?v=` de `index.html`. Los aparatos miran `version.txt` cada 5 minutos (y al volver a abrir la app) y se recargan solos.
