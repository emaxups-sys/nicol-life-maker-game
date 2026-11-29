# ROADMAP — NICOL LIFE MAKER

## Fase 1 — Núcleo Jugable (Completada y Preservada)
- [x] Calendario mensual de 3 períodos idempotente, atributos, habilidades, bienestar y eventos narrativos.
- [x] Persistencia IndexedDB + copia `localStorage` + 5 ranuras manuales + autoguardado + JSON export/import (`src/services/saveService.ts`).
- [x] Extracción de 29 sprites individuales de Nicol (infancia, preadolescencia, adolescencia y adulta 18+) y 12 escenarios base.

## Fase 2 — Actualización Completa v2.0 (Implementada)
- [x] **Interfaz apaisada fija (`100dvw × 100dvh`)** sin scroll vertical de página y guardia de rotación móvil (`OrientationGuard`).
- [x] **Sistema de ventanas Nine-Slice** (`frame_ornate.svg`, `frame_dialog.svg`, `GameWindow`) con botón X, Volver por pila y tecla Escape.
- [x] **Academias visitables** (10 disciplinas, 6 rangos de maestría Inicial → Maestro, clases, exámenes deterministas y certificados).
- [x] **Ocho comercios dedicados en Valverde del Alba** con escenarios, comerciantes, catálogos propios, compra/venta y servicios directos.
- [x] **Vestuario modular por capas** con metadatos de anclaje, orden de dibujo (`zIndex`) y validación estricta de pose/etapa.
- [x] **Cuatro festivales estacionales** (Primavera, Verano, Otoño, Invierno) con competencias idempotentes y rivales persistentes.
- [x] **Retratos anime dedicados** para Mateo Navarro, Clara Mendoza, Profesora Elena Valdés y Don Tomás Herrera.
- [x] **Mapa interactivo, exploración por cuadrícula (4 regiones) y combate por turnos RPG.**
- [x] **Motor de finales múltiples y epílogos** (13 finales diferenciados).
- [x] **Audio 100% local siempre activo** (Web Audio multicapa + colchón ambiental + importador local, cero APIs de pago).

## Fase 2.1 — Actualización Incremental v2.1 (Implementada)
- [x] **Exploración top-down real (10×14)** en las 4 regiones con terreno ilustrado, obstáculos, puentes, cofres, objetos, niebla de guerra, minimapa en vivo, controles WASD/flechas + clic adyacente + D-pad táctil móvil y persistencia en partida (`saveVersion: 3`).
- [x] **Enemigos visibles y perseguidores en el mapa** con patrullaje, detección por línea de visión (Bresenham), persecución con pathfinding BFS (`src/engine/topDownEngine.ts`), estados de IA (`patrullando`, `vigilando`, `persiguiendo`, `buscando`, `derrotado`) y retorno al estado exacto del mapa tras combatir.
- [x] **Escena de combate anime independiente (`BattleScene`)** con Nicol + equipo visible + Clara Mendoza a la izquierda y monstruos/jefes ilustrados a la derecha, 6 comandos (`Atacar`, `Defender`, `Habilidad`, `Magia`, `Objeto`, `Escapar`), orden de turnos, animaciones de daño/magia/defensa y botín real.
- [x] **30 íconos ilustrados individuales (`public/assets/items/item_*.svg`) y 9 sprites de combate de enemigos/jefes (`public/assets/enemies/enemy_*.svg`)** integrados en tiendas, inventario, guardarropa, combate y botín.
- [x] **10/10 retratos anime dedicados** para los 4 NPC base y los 6 comerciantes restantes de Valverde del Alba.
- [x] **Equipo visible con anclajes calibrados, vista previa antes de equipar y 6 perfiles de vestuario independientes por contexto** (`Hogar`, `Ciudad`, `Academia`, `Trabajo`, `Aventura`, `Combate`).
- [x] **Escenas animadas de ejecución de actividades (`ActivitySceneModal`)** período por período con contadores antes → después y resumen mensual sin duplicación de efectos.
- [x] **Audio Web Audio local ampliado** con temas `cueva`, `jefe`, `victoria`, `derrota` y SFX de pasos, cofres, detección, recolección y defensa.

## Fase 3 — Expansiones Futuras Sugeridas
- [ ] Retratos ilustrados individuales adicionales para los 4 rivales de festivales estacionales.
- [ ] Animaciones cuadro a cuadro de sprites rasterizados y partículas climáticas estacionales en mapa.
- [ ] Rutas narrativas adultas (18+) ampliadas y galería desbloqueable de ilustraciones de finales.
