# SISTEMA DE VENTANAS NINE-SLICE — NICOL LIFE MAKER v2.0

## 1. Marcos Escalables Locales
- `public/assets/ui/frame_ornate.svg` (`.nine-slice-ornate`): Marco principal ciruela/índigo y oro antiguo con esquinas ornamentales preservadas mediante `border-image-slice: 24 fill`.
- `public/assets/ui/frame_dialog.svg` (`.nine-slice-dialog`): Marco compacto para cajas de diálogo y eventos narrativos.
- Ningún marco contiene texto incrustado en la imagen SVG.

## 2. Comportamiento de `GameWindow` y Pila de Ventanas
- Todas las pantallas secundarias (Calendario, Academias, Mapa, Comercios, Guardarropa, Festivales, Exploración/Combate, Inventario, Atributos/Finales, Vínculos, Audio y Guardar/Cargar) se abren como superposiciones dentro del viewport fijo.
- Cierre consistente mediante botón **X**, botón **Volver** (navegación por pila `windowStack`) y tecla **Escape**.
- El estado del borrador del Calendario (`plan`) se conserva al cerrar y reabrir la ventana.
- El guardado existente en `src/services/saveService.ts` (IndexedDB + copia `localStorage` + exportación/importación JSON) se conserva como único sistema persistente, con migración transparente desde Fase 1 (`saveVersion: 1 -> 2`).
