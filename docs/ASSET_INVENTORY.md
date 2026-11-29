# INVENTARIO DE RECURSOS — NICOL LIFE MAKER v2.2

Todos los archivos listados abajo existen físicamente en `/public/assets/` y están referenciados en `/public/assets/asset-manifest.json`.

## 1. Personaje principal: Nicol (29 sprites individuales originales preservados)
- **Infancia (`child`, 16 PNG):** `nicol_child_neutral.png`, `saludo`, `timida`, `pensativa`, `leyendo`, `dibujando`, `sueno`, `enojada`, `casual_rosa`, `alegre_violeta`, `timida_corazon`, `curiosa_azul`, `lectura_amarillo`, `dibujo_verde`, `pijama_gatito`, `deportiva_enojo`.
- **Preadolescencia / Adolescencia (`teen`, 3 PNG):** `nicol_teen_ninez_escolar.png`, `nicol_teen_preadolescente.png`, `nicol_teen_adolescente.png`.
- **Vida Adulta (`adult`, 10 PNG):** `nicol_adult_escritorio.png`, `leyendo`, `anotando`, `jardineria`, `cafe`, `compras`, `telefono`, `descanso`, `calendario`, `celebrando`.

## 2. Retratos individuales de NPC y Comerciantes (10/10 integrados en estilo anime semi-realista)
- `npc_mateo_navarro.jpg` — Mateo Navarro (Tutor y guardián)
- `npc_clara_mendoza.jpg` — Clara Mendoza (Amiga y compañera de expedición/combate)
- `npc_elena_valdes.jpg` — Profesora Elena Valdés (Directora de la Academia)
- `npc_tomas_herrera.jpg` — Don Tomás Herrera (Librería y Mercado)
- `npc_sofia_beltran.jpg` — Sofía Beltrán (Boutique del Alba) **[Nuevo v2.1]**
- `npc_ricardo_vega.jpg` — Maestro Ricardo Vega (Armería del Roble) **[Nuevo v2.1]**
- `npc_lucia_morales.jpg` — Lucía Morales (Herboristería Brisa Verde) **[Nuevo v2.1]**
- `npc_valeria_quiroga.jpg` — Maestra Valeria Quiroga (Taller de Artesanía) **[Nuevo v2.1]**
- `npc_carmen_posada.jpg` — Doña Carmen (Posada del Cerezo) **[Nuevo v2.1]**
- `npc_dr_salas.jpg` — Dr. Alejandro Salas (Clínica de Valverde) **[Nuevo v2.1]**

## 3. Objetos ilustrados individuales (30/30 SVG locales dedicados) **[Nuevo v2.1]**
- Ubicación: `/public/assets/items/item_<id>.svg` (30 archivos: consumibles, herboristería, libros, regalos, 3 armas, 2 escudos `escudo_roble` y `escudo_aurora`, 2 protecciones, 1 tesoro `cristal_alba`, 3 atuendos, 6 accesorios).
- Integrados en Tiendas (`ShopsWindow`), Mochila (`InventoryWindow`), Guardarropa (`WardrobeWindow`), Selector de objetos en Batalla (`BattleScene`) y Recompensas de combate.

## 4. Enemigos y Jefes de Combate (9/9 SVG estilo anime-fantasía) **[Nuevo v2.1]**
- Ubicación: `/public/assets/enemies/enemy_<id>.svg`:
  `enemy_brote_luci.svg`, `enemy_fuego_fatuo.svg`, `enemy_guardian_musgo.svg`, `enemy_ondina_bruma.svg`, `enemy_sirena_eco.svg`, `enemy_escorpion_cuarzo.svg`, `enemy_coloso_ambar.svg`, `enemy_lobo_escarcha.svg`, `enemy_espiritu_aurora.svg`.

## 5. Exploración Top-Down y Animación de Caminata (24 frames PNG) **[Actualizado v2.2]**
- **Spritesheet de caminata infantil de Nicol (6×4 · 1536×1024 px · 256×256 por celda · RGBA transparente):**
  - Hoja original preservada: `/public/assets/characters/nicol/topdown/nicol_child_walk_sheet.png`
  - Hoja alineada de pies a ras del suelo para reproducción continua (sin saltos ni recortes): `/public/assets/characters/nicol/topdown/nicol_child_walk_aligned.png`
  - 24 fotogramas recortados individualmente por cuadrícula estricta (`walk_down_0..5.png`, `walk_left_0..5.png`, `walk_right_0..5.png`, `walk_up_0..5.png`):
    - Fila 1 (`down`): caminata frontal (6 frames).
    - Fila 2 (`left`): caminata izquierda (6 frames).
    - Fila 3 (`right`): caminata derecha (6 frames).
    - Fila 4 (`up`): caminata posterior (6 frames).
- Terrenos pintados SVG (`TopDownSprites.tsx`): hierba, tierra, piedra, arena, nieve, agua, puente, árbol, roca, acantilado, ruinas, campamento, cofre, hierbas, salida.
- Compañera Clara Mendoza y tokens de enemigos patrullando/persiguiendo con alertas `!` / `?`.

## 6. Fondos, Mapas, Marcos y Audio
- **Fondos:** 20 fondos ilustrados en `/public/assets/backgrounds/`.
- **Mapa:** `/public/assets/maps/map_valverde_alba.jpg`.
- **Marcos UI Nine-Slice:** `frame_ornate.svg`, `frame_dialog.svg`.
- **Audio:** Sintetizador Web Audio 100% local (`src/services/audioService.ts`) ampliado en v2.1 con temas `cueva`, `jefe`, `victoria`, `derrota` y SFX `step`, `chest`, `pickup`, `defend`, `detect`. Cero llamadas a APIs externas de pago.

## 7. Recursos pendientes para futuras expansiones (declaración honesta)
- Retratos dedicados individuales para los 4 rivales de festival (Sofía Morales, Julián Alarcón, Camila Ríos y Leonardo Paredes — actualmente diferenciados por monograma y memoria de rivalidad).
- Spritesheets de caminata top-down de 24 fotogramas para las etapas superiores de Nicol (preadolescente, adolescente y adulta) y para la compañera Clara Mendoza.
- Ilustraciones rasterizadas pintadas por separado para cada jefe de mazmorra y nuevas escenas interiores específicas de cada academia/taller.
- Pistas musicales grabadas en `.ogg`/`.mp3` (el juego ya permite importarlas localmente desde el Estudio Musical).
