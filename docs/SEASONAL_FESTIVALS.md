# FESTIVALES ESTACIONALES Y RIVALES — NICOL LIFE MAKER v2.0

## 1. Calendario de Cuatro Estaciones
Implementado en `src/data/festivals.ts` y `src/engine/festivalEngine.ts`:
- **Primavera — Festival de los Cerezos** (`bg_primavera.png`): Arte, Creatividad y Elegancia. Rival: *Sofía Arancibia*.
- **Verano — Noche de Farolillos** (`bg_festival_verano.png`): Resistencia, Atletismo y Valentía. Rival: *Bruno Castellanos*.
- **Otoño — Feria de la Cosecha** (`bg_festival.png`): Empatía, Cocina e Inteligencia. Rival: *Ailín Benítez*.
- **Invierno — Gala de la Estrella Blanca** (`bg_invierno.png`): Elegancia, Música y Carisma. Rival: *Martín Salgado*.

## 2. Idempotencia y Memoria de Rivales
- Cada certamen se puede disputar **una sola vez por estación y año** (`${festivalId}_y${year}`), evitando duplicación de premios al recargar.
- Cada rival conserva su historial (`encounters`, `nicolWins`, `rivalWins`, `rememberedNote`) en `save.rivalStates` y evoluciona en dificultad con los años.
- Alcanzar el 1.º puesto otorga monedas, reputación y desbloquea la capa modular **Medalla de Campeona Estacional**.
