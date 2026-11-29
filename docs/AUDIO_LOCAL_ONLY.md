# AUDIO 100% LOCAL — NICOL LIFE MAKER v2.0

## 1. Política Estricta de Audio Local
- **Cero APIs de pago en tiempo de ejecución:** El juego NO realiza llamadas a Gemini API, Lyria API, Imagen API ni a servicios externos de pago.
- **Motor local (`src/services/audioService.ts`):** Sintetizador multicapa Web Audio API (acordes pad, arpegio, melodía, bajo suave, pulso rítmico para combate/torneo y colchón ambiental contextual) + importador local persistido en IndexedDB (MP3/WAV/OGG).

## 2. Activación por Defecto y Autoplay
- Valores iniciales: `musicVolume: 0.28`, `ambientVolume: 0.32`, `sfxVolume: 0.55`, `muted: false`, `musicEnabled: true`, `ambientEnabled: true`.
- Al primer toque, clic o pulsación de teclado del usuario, el `AudioContext` se desbloquea automáticamente e inicia la música en bucle del escenario activo.
- Mientras el navegador mantenga suspendido el audio, la barra superior muestra el botón claro **«Tocar para activar sonido»**.
