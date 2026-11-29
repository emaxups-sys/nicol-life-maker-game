# VESTUARIO MODULAR POR CAPAS — NICOL LIFE MAKER v2.0

## 1. Modelo de Capas y Metadatos
Definido en `src/data/wardrobeLayers.ts` y renderizado mediante `src/components/WardrobeOverlaySvg.tsx` sobre los sprites base en `NicolStage` y `WardrobeWindow`:
- **Ranuras soportadas:** `head` (cabeza/cabello), `neck` (cuello/bufanda) y `badge` (insignia/broche).
- **Metadatos explícitos por pieza:** `assetId`, `slot`, `allowedStages`, `compatiblePoses`, `anchorX`, `anchorY`, `scale`, `zIndex` y `exclusions`.

## 2. Protección de Integridad Visual
- `checkWardrobeLayerCompatibility(save, layerId, poseKey)` valida etapa vital y pose antes de acoplar o dibujar cualquier accesorio.
- Si una capa es incompatible con la pose actual (por ejemplo, pose de descanso `sueno` o accesorio reservado a etapas superiores), el motor rechaza el acople con un mensaje claro en español y evita distorsiones sobre el sprite base.
