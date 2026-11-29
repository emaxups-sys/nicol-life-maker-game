# NICOL LIFE MAKER — Documento de Diseño de Juego (`GAME_DESIGN.md`)

## 1. Bucle Principal de Juego

```
PLANIFICAR (3 períodos) -> REVISAR COSTE/RIESGO -> CONFIRMAR MES (ejecución única idempotente)
-> RESOLVER ACTIVIDADES (atributos, habilidades, dinero, energía, estrés)
-> COMPROBAR BIENESTAR (agotamiento/enfermedad) -> DISPARAR EVENTOS Y DIÁLOGOS
-> RESUMEN MENSUAL -> GUARDADO AUTOMÁTICO -> SIGUIENTE MES (y cambio de estación / cumpleaños / etapa)
```

### Idempotencia Mensual (Prevención de Duplicaciones)
- Cada mes tiene un identificador de turno (`turnIndex`, año y mes).
- Al confirmar un mes, `calendarEngine.executeMonth(...)` produce de forma pura el nuevo `GameSave` con `turnIndex + 1`, registra el `MonthlyLog` y escribe inmediatamente el guardado automático.
- Refrescar la página o volver atrás jamás vuelve a ejecutar el mismo mes ni duplica salarios, costes ni eventos.

---

## 2. Calendario, Estaciones y Progresión Vital

- **12 meses por año** con 4 estaciones: Primavera (Mar–May), Verano (Jun–Ago), Otoño (Sep–Nov), Invierno (Dic–Feb).
- **3 períodos por mes:** `Inicio de mes`, `Mitad de mes`, `Final de mes`.
- **Cumpleaños de Nicol:** Configurado en Nueva Partida; al llegar ese mes, Nicol cumple un año más, se dispara evento de cumpleaños y si cruza un umbral (`10`, `14`, `18`), actualiza automáticamente su **etapa de vida**, sus sprites disponibles y las actividades desbloqueadas.
- **Dificultades configurables:**
  - **Relajada:** +25 % ingresos, -20 % costes de cursos, -20 % estrés ganado, +20 % recuperación.
  - **Normal:** Balance estándar 1.0×.
  - **Desafío:** -15 % ingresos, +15 % costes, +20 % estrés ganado, -15 % recuperación.

---

## 3. Sistema de Magnitudes Separadas

### A. Estado de Bienestar (`wellbeing`, 0–100)
- **Salud (`health`):** Baja ante sobrecarga extrema o estrés sostenido ≥ 85; por debajo de 30 provoca riesgo de reposo forzado.
- **Energía (`energy`):** Combustible para actividades; si cae por debajo de 20 reduce la probabilidad de éxito de las actividades.
- **Felicidad (`happiness`):** Mejora el rendimiento creativo/social y modula la expresión habitual de Nicol.
- **Estrés (`stress`):** Sube con estudio intensivo o trabajo; si supera 80 activa advertencia previa en el planificador y riesgo de fallo/rechazo de actividad.

### B. Atributos Base (`stats`, rango 0–999)
- `strength` (Fuerza), `constitution` (Resistencia), `intelligence` (Inteligencia), `creativity` (Creatividad), `charisma` (Carisma), `elegance` (Elegancia), `empathy` (Empatía), `discipline` (Disciplina), `courage` (Valentía), `morality` (Moralidad), `faith` (Afinidad Espiritual).

### C. Habilidades (`skills`, rango 0–999)
- `reading` (Lectura y Literatura), `science` (Ciencias), `math` (Matemática), `art` (Arte y Dibujo), `music` (Música), `cooking` (Cocina), `housekeeping` (Orden y Hogar), `conversation` (Conversación), `athletics` (Atletismo), `commerce` (Comercio), `magic` (Magia), `survival` (Exploración).

### D. Reputaciones (`reputations`, rango 0–999)
- `academic` (Académica), `artistic` (Artística), `social` (Social), `domestic` (Doméstica), `martial` (Marcial), `magical` (Mágica), `adventurer` (Aventurera), `professional` (Profesional).

---

## 4. Actividades, Fórmula de Éxito y Costes de Oportunidad

Cada actividad define de forma explícita:
- Categoría: `educacion`, `trabajo`, `infancia`, `descanso`, `social`.
- Rango de edad (`minAge`–`maxAge`) y requisitos de atributos/habilidades.
- Coste monetario (`cost`) o ingreso base (`pay`), consumo de energía, variación de estrés y felicidad.
- Escenario asociado (`backgroundId`) y pose de Nicol (`poseKey`).
- **Fórmula determinista con semilla PRNG (`mulberry32`):**
  - Probabilidad base de éxito `0.78` + bonificación por atributos/habilidades relevantes (hasta `+0.20`) + bonificación por experiencia previa en esa actividad (`+0.01` por ejecución, máx `+0.10`) - penalización por fatiga (`energy < 25` resta `0.22`) - penalización por estrés (`stress > 70` resta hasta `0.35`).
  - Resultado: **Éxito brillante** (`1.25×` ganancias), **Éxito** (`1.0×`) o **Tropiezo** (`0.45×` ganancias, `+4` estrés extra, pago reducido al `60%`).
  - **Criterio de economía:** No se puede confirmar un plan cuyo coste neto supere el saldo disponible (el planificador alerta y bloquea confirmación).

---

## 5. Tienda, Inventario y Vestuario

- **Tienda de Valverde:** Permite comprar consumibles (merienda, infusión relajante, tónico herbal), libros y cuadernos formativos (bonificación permanente al usar), regalos para NPCs y atuendos seguros por etapa.
- **Validación de compatibilidad:** Un objeto o atuendo verifica `allowedStages` antes de poder equiparse o usarse.
- **Historial financiero:** Registra cada ingreso y gasto (asignación, trabajos, cursos, compras y eventos) con mes y concepto.

---

## 6. Diálogos, Relaciones y Motor de Eventos Condicionados

- **Motor de eventos (`eventEngine.ts`):** Evalúa condiciones (`minAge`, `maxAge`, `month`, `season`, `minStats`, `minWellbeing`, `maxWellbeing`, `requiredFlags`, `forbiddenFlags`, `once`).
- Cada evento ofrece **2 a 3 decisiones** que aplican efectos reales sobre atributos, bienestar, dinero, afinidad con NPCs y flags narrativos persistentes.
- **Memoria de NPCs:** Cada personaje secundario registra afinidad (0–100), confianza (0–100) y lista de recuerdos/decisiones tomadas por el jugador.

---

## 7. Persistencia y Arquitectura Modular

- **Guardado dual robusto (`src/services/saveService.ts`):** IndexedDB (`nicol-life-maker-db`) con respaldo sincronizado en `localStorage`, versionado incremental con migración retrocompatible (`saveVersion: 1 → 2 → 3`), guardado automático al cerrar mes y **5 slots manuales** + exportar/importar JSON. No existe sistema paralelo ni Memory Card.
- **Arquitectura modular (`src/engine/` + `src/types/game.ts`):** Todos los cálculos críticos (calendario, economía, actividades, academias, festivales, exploración top-down, pathfinding BFS, combate y finales) están desacoplados en motores puros validados mediante pruebas unitarias (`src/engine/engine.test.ts`).

---

## 8. Sistemas Avanzados v2.1 (Exploración Top-Down, Combate, Equipo y Escenas)

- **Exploración top-down por casillas (10×14) (`src/engine/topDownEngine.ts`):** 4 regiones transitables con terrenos diferenciados (`grass`, `path`, `water`, `bridge`, `tree`, `rock`, `cliff`, `ruins`, `flowers`, `entrance`, `portal`), niebla de guerra con radio de visión 3, minimapa interactivo, acompañante Clara Mendoza siguiendo los pasos de Nicol, cofres/objetos recolectables y persistencia completa del estado del mapa en `GameSave.adventure.topDownMaps`.
- **Enemigos visibles y perseguidores:** Cada región ubica 3 enemigos patrulleros y 1 jefe visible. Al moverse Nicol, cada enemigo evalúa línea de visión (Bresenham) y distancia; al detectarla pasa a `persiguiendo` calculando la ruta más corta con BFS evitando obstáculos. El contacto abre el combate y al concluir conserva posición, cofres y enemigos derrotados sin reaparición duplicada.
- **Combate anime por turnos (`src/components/BattleScene.tsx`):** Escena independiente con fondo de región, Nicol + equipo equipado + Clara Mendoza a la izquierda y enemigo/jefe ilustrado grande a la derecha; barras PV/PM, orden de turno, 6 acciones (`Atacar`, `Defender`, `Habilidad`, `Magia`, `Objeto`, `Escapar`), animaciones CSS de impacto y botín de objetos reales.
- **Equipo visible y perfiles de vestuario por contexto:** Armas (`hand_right`), escudos (`hand_left`), armaduras/capas (`chest_center`) y accesorios calibrados por etapa/pose, con vista previa en vivo antes de confirmar y 6 conjuntos independientes (`Hogar`, `Ciudad`, `Academia`, `Trabajo`, `Aventura`, `Combate`).
- **Escenas animadas de actividades (`src/components/ActivitySceneModal.tsx`):** Al confirmar el mes, cada uno de los 3 períodos reproduce su escenario, sprite, utilería animada, calificación y contadores antes → después antes de mostrar el resumen final.
