# DISEÑO DE INTERFAZ APAISADA — NICOL LIFE MAKER v2.0

## 1. Pantalla Fija Horizontal (`100dvw × 100dvh`)
- `html, body, #root` bloqueados a `100dvw × 100dvh` con `overflow: hidden` para eliminar completamente el desplazamiento vertical de página y las tarjetas apiladas tipo blog.
- Composición clásica de simulador de vida:
  1. **Barra Superior (`TopHudBar`):** Identidad de Nicol, etapa vital, año/mes/estación, monedas, aviso de festival activo, botón de desbloqueo de sonido, silencio, guardar y menú.
  2. **Panel Izquierdo (`LeftStatusPanel`):** Ánimo, barras de Salud/Energía/Felicidad/Estrés, atributos clave, certificados, arma/equipo y acceso al Guardarropa.
  3. **Escenario Central (`NicolStage`):** Fondo anime completo, selector rápido de habitaciones, sprite de Nicol con capas modulares activas y caja de diálogo Nine-Slice con retrato NPC.
  4. **Panel Derecho (`RightCommandPanel`):** Comandos directos hacia Calendario, Academias, Mapa, Comercios (8), Guardarropa, Festivales, Exploración, Inventario, Atributos y Finales, Vínculos y Audio.

## 2. Guardia de Orientación Móvil (`OrientationGuard`)
- En pantallas móviles verticales (`innerHeight > innerWidth && innerWidth < 768`), se muestra una pantalla dedicada **«Girá el dispositivo para jugar»** con ícono SVG animado y botón de activación horizontal/pantalla completa con respaldo manual.
