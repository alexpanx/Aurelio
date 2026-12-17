# Predator Chain 3D (prototipo 0.3)

Juego de batallas animales basado en la cadena alimenticia: eliges 4 animales (máx. 11 puntos),
cazas para conseguir boosts y luchas en equipos de 3 contra 6 animales controlados por IA.

Esta versión pasa el prototipo 2D original a **perspectiva 3D** con Three.js:
terreno con relieve, lago y ríos con agua animada, meseta del acantilado, montañas que cierran el mapa,
árboles, rocas y juncos, animales low‑poly animados, sombras y cámara en tercera persona.

## Jugar
Abre `index.html` en el navegador (funciona sin conexión; Three.js va incluido).

- **Mover:** WASD / flechas (relativo a la cámara) o toca/clic en el terreno.
- **Combate:** Espacio atacar · Q/F/R habilidades · E comer · Shift sprint · 1–4 cambiar de animal.
- **iPad / táctil:** joystick a la izquierda, botones de acción a la derecha (Atacar se puede mantener), iconos arriba para cambiar de animal, desliza un dedo por el mapa para girar la cámara, pellizca para zoom y ⛶ para pantalla completa. El modo táctil se activa solo; el botón "🎮 Táctil" lo alterna.
- **Cámara:** botón derecho + arrastrar para girar e inclinar, rueda para zoom, Z/X girar, C distancia.
  En móvil, botones ⟲ ⟳ ＋ － ⌂.

## Modificar
`src/game.js` contiene todo el código (simulación + render 3D). Para regenerar `index.html`:

```
npm install
npm run build
```
