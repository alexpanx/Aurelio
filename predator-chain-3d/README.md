# Predator Chain 3D (prototipo 0.4)

Juego de batallas animales basado en la cadena alimenticia. Eliges 4 animales de entre 12 (máximo 11 puntos), cazas para conseguir boosts y luchas en tres equipos de 4 animales cada uno.

## Reglas
- La partida acaba cuando un equipo llega a **10 bajas** (gana) o cuando tu equipo pierde **8 animales** (pierde).
- Si a un jugador se le mueren sus 4 animales, queda **eliminado** y no reaparece. Su equipo sigue jugando con los demás.
- Barras de vida:
  - Verde para todos los equipos.
  - Morada cuando un animal está envenenado.
  - Amarilla para los animales de caza.
- La comida se come **sola** si te quedas quieto con ella dentro de tu rango de ataque. Comer tarda un tiempo, y si te mueves se cancela.
- Cambiar de animal tarda 3 segundos.
- Las habilidades de escudo, invisibilidad o área se lanzan con un toque (botón estático); las de ataque se apuntan arrastrando.

## Animales
Cada animal tiene **2 habilidades**. Cada una es de un tipo: súper ataque 💥, ventaja táctica 🎯, escudo 🛡️ o escape 💨.

León, Elefante, Tiburón, Águila, Cobra, Cocodrilo, Mangosta, Búfalo, **Lobo**, **Oso**, **Hipopótamo** y **Murciélago** (los cuatro últimos son nuevos).

El lobo usa un modelo 3D detallado (Amberfang Wolf), reducido a 8000 triángulos con su textura. Como no trae esqueleto, sus patas, cabeza, mandíbula y cola se animan en el shader (`src/wolf.js`; los datos del modelo están en `src/wolf_data.js`).

## Mapa
El mapa es más grande que en la versión anterior. Tiene:
- 4 lagos, ríos y arroyos con vados
- cañones y rocas que forman recovecos
- 3 cuevas con techo, que se vuelve translúcido cuando estás dentro
- 19 zonas de caza, entre ellas la "Gran cacería" central, donde aparece el búfalo alfa

## Controles
- Al entrar en partida el juego pasa a **pantalla completa**. ⏸ pausa (con opción de salir al menú) y ✕ sale de la pantalla completa.
- **Mover:** WASD o flechas (relativo a la cámara), joystick, o clic/toque en el terreno.
- **Atacar:**
  - Teclado: Espacio ataca hacia el ratón.
  - Táctil: el botón Atacar funciona como joystick; arrástralo para apuntar y verás el alcance.
- **Habilidades:**
  - Teclado: mantén Q o E para ver el alcance y suéltala para lanzarla.
  - Táctil: arrastra el botón para apuntar y suéltalo para lanzarla.
- **Otras acciones:** Shift para sprint, 1–4 para cambiar de animal, Esc para pausar.
- **Cámara:**
  - Ratón: botón derecho + arrastrar para girar, rueda para el zoom.
  - Táctil: desliza un dedo para girar, pellizca para el zoom.

## Modificar
El código está en `src/`:
- `core.js`: datos y mapa
- `wolf.js` y `wolf_data.js`: modelo 3D del lobo
- `sim.js`: simulación e IA
- `render.js`: 3D y efectos
- `ui.js`: interfaz y controles
- `template.html`: HTML y CSS

Para regenerar `index.html`:

```
npm install
npm run build
```
