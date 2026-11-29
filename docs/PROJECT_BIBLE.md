# NICOL LIFE MAKER — Biblia del Proyecto (`PROJECT_BIBLE.md`)

**Nombre de trabajo:** NICOL LIFE MAKER  
**Subtítulo narrativo:** Crónicas de una Vida (configurable en `src/config/gameConstants.ts`)  
**Idioma obligatorio:** Español (100 % de interfaz, menús, diálogos, notificaciones, eventos y documentación jugable).  
**Versión de especificación:** 1.0 (Fase 1 implementada con arquitectura modular para Fases 2–8).

---

## 1. Visión y Concepto Central

**NICOL LIFE MAKER** es un simulador de vida, crianza, gestión temporal, economía, formación, narrativa interactiva y aventura RPG por turnos protagonizado por **Nicol**. Combina la profundidad estratégica de planificación mensual por tres períodos con una capa moderna de progresión vital, vínculos con memoria, escenarios ilustrados, exploración regional y finales múltiples.

### Originalidad y Propiedad Intelectual
- Todo el universo, personajes secundarios, ciudad (**Valverde del Alba**), academias, comercios, regiones, criaturas, competencias, música, eventos, diálogos, código y sistema de finales son **100 % originales**.
- Se inspira únicamente en patrones de género clásicos (planificación mensual en 3 períodos, gestión de atributos/estrés, formación, trabajos, festivales y evaluación final), sin copiar textos, nombres, gráficos, música, trucos ni datos de ninguna obra externa.
- El logo «Princess Maker 2 Style Pack» presente en una de las hojas de referencia adjuntas (`file_0000000078b4820e92a3e510ffb522a7_d4d5062e.png`) queda **estrictamente prohibido** en la interfaz y en los recursos exportados.

---

## 2. Identidad Visual de Nicol (Biblia Visual)

Nicol mantiene continuidad facial y estética reconocible a lo largo de todas sus etapas de vida:
- **Cabello:** Negro azabache, largo, abundante y ondulado (en infancia puede llevar horquilla rosa/lila; en etapas posteriores peinados intercambiables).
- **Ojos:** Oscuros, grandes y expresivos de forma almendrada; cejas definidas.
- **Tono de piel:** Medio cálido uniforme en todas las etapas (el vestuario jamás altera rostro ni piel).
- **Estilo artístico:** Anime semi-realista luminoso con trazo limpio, sombreado suave y paleta cálida/nocturna (violeta profundo, azul noche, marfil cálido y dorado suave).
- **Accesorios característicos (etapa adulta):** Gafas de montura fina oscura, aros discretos y cadena fina; nunca se transfieren elementos sugestivos a las etapas infantil o adolescente.

---

## 3. Etapas de Vida y Reglas Innegociables de Seguridad

El juego ofrece dos modos de inicio desde la pantalla de Nueva Partida:
1. **Modo Historia Completa (6 a 18 años + continuación adulta):**
   - **Infancia (6–9 años):** Juegos educativos, lectura, dibujo, música inicial, jardinería doméstica, paseos familiares y amistades infantiles. Sin trabajo adulto, sin combate peligroso, sin romance.
   - **Preadolescencia (10–13 años):** Primeros cursos de academia, clubes, descubrimiento de talentos, encargos supervisados y excursiones seguras.
   - **Adolescencia (14–17 años):** Formación avanzada, trabajos juveniles seguros, torneos, mayor autonomía y vínculos de amistad/rivalidad. Sin contenido sexual ni rutas románticas adultas.
   - **Evaluación Final (18 años):** Cierre narrativo determinista basado en atributos, habilidades, reputaciones, historial y decisiones, seguido del modo **Continuación Vida Adulta (18+)**.
2. **Modo Clásico (10 a 18 años + continuación adulta):**
   - Comienza a los 10 años con el ritmo clásico de planificación en 3 períodos por mes hasta los 18 años.

### Reglas Éticas y de Contenido
- **Tutor / Guardián (Mateo Navarro):** Relación estrictamente familiar, de cuidado y mentoría. Jamás existe ruta romántica ni matrimonio con el tutor.
- **Vestuario por etapa:** Cada prenda y sprite declara `allowedStages`. Ropa íntima, de baño o atuendos nocturnos adultos pertenecen exclusivamente a la etapa `adult` (18+), sin desnudez explícita ni pornografía.
- **Sin juicio corporal:** No se penaliza peso ni medidas físicas; la apariencia es personalización estética libre.
- **Rutas románticas:** Exclusivamente en etapa adulta (18+), entre adultos con consentimiento mutuo y opción plena de permanecer soltera.

---

## 4. El Mundo: Valverde del Alba

- **Hogar de los Navarro:** Dormitorio de Nicol, sala luminosa, cocina familiar y jardín de hortensias.
- **Distrito Académico:** Aula central, Biblioteca del Saber, Laboratorio de Ciencias Naturales y Taller de Bellas Artes.
- **Plaza y Comercio:** Plaza de la Fuente, Parque del Cerezo, Calle Comercial (Boutique, Librería, Tienda General, Cafetería) y Explanada del Festival.
- **Regiones Futuras (arquitectura lista en Fases 3+):** Bosque de las Luciérnagas, Desierto de Cristal, Lago de los Susurros y Glaciares del Norte.

### Personajes Iniciales Originales (Fase 1)
- **Mateo Navarro** (Tutor / Guardián, 36 años): Profesor retirado y artesano de encuadernación que cría y orienta a Nicol.
- **Clara Mendoza** (Amiga de infancia, misma edad que Nicol): Curiosa, enérgica y apasionada por las ciencias y los insectos.
- **Profesora Elena Valdés** (Docente de la Academia, 34 años): Mentora exigente pero cálida en literatura, historia y protocolo.
- **Don Tomás Herrera** (Comerciante de la Tienda General y Librería, 52 años): Proveedor local que aconseja sobre ahorro y ofrece pequeños encargos seguros según edad.

---

## 5. Audio, Música e Investigación de Lyria

### Resultado de la Investigación Técnica (Catálogo Vigente de Gemini API / `@google/genai`)
- Al verificar el catálogo vigente de modelos en Google AI Studio / `@google/genai`, el identificador `lyria-3.5` **no está publicado como ID activo de API**.
- Los identificadores vigentes oficiales de generación musical Lyria en `@google/genai` son:
  - **`lyria-3-clip-preview`**: clips musicales cortos de hasta 30 segundos (salida MP3 `audio/mpeg`).
  - **`lyria-3-pro-preview`**: pistas musicales completas (salida MP3 `audio/mpeg`).
- **Requisitos de uso y costes:** Ambos modelos requieren una clave API de facturación habilitada (`GEMINI_API_KEY` en entorno de servidor, **nunca** en el navegador) y consumen cuota por generación.
- **Decisión de arquitectura en Fase 1:**
  1. Se preparó `src/data/audioCatalog.json` con los 20 temas musicales mínimos, prompts originales en español y catálogo de efectos sonoros, registrando los IDs vigentes (`lyria-3-clip-preview` / `lyria-3-pro-preview`) y estado `pendiente_api_pagada`.
  2. No se ejecutan llamadas de pago automáticas ni se expone ninguna clave API en el frontend.
  3. Se implementó un **motor de audio real en el navegador** (`src/services/audioService.ts`) con:
     - Efectos sonoros procedurales Web Audio API originales (clic, confirmación, cancelación, moneda, recompensa, cambio de página, alerta y logro).
     - Paisaje musical ambiental suave sintetizado opcional (activable tras interacción del usuario, respetando políticas de autoplay).
     - **Importador de archivos de audio externos** (`.mp3`, `.wav`, `.ogg`) persistidos en IndexedDB para asignar pistas personalizadas a cada escena (menú, hogar, escuela, ciudad, festival, etc.), con mezclador independiente de Música, Ambiente y Efectos.
