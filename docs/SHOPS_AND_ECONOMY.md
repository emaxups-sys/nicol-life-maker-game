# COMERCIOS Y ECONOMÍA — NICOL LIFE MAKER v2.0

## 1. Ocho Comercios Dedicados en Valverde del Alba
Definidos en `src/data/shops.ts` y conectados a `src/engine/economyEngine.ts`:
1. **Boutique del Alba** (Sofía Beltrán) — Atuendos por etapa y accesorios modulares.
2. **Armería del Roble** (Maestro Ricardo Vega) — Bastones, varas elementales, espadas ligeras y protecciones.
3. **Herboristería Brisa Verde** (Lucía Morales) — Infusiones, tónicos herbales y elixires.
4. **Librería de Don Tomás** (Don Tomás Herrera) — Fábulas, manuales, tratados científicos y gafas de estudio.
5. **Mercado de la Plaza** (Puesto vecinal) — Frutas, galletas, flores y regalos.
6. **Taller de Artesanía** (Maestra Valeria Quiroga) — Acuarelas, cuadernos, flautas y detalles artesanales.
7. **Posada y Cafetería del Cerezo** (Doña Carmen) — Meriendas y servicio directo de recuperación en salón.
8. **Clínica de Valverde** (Dr. Alejandro Salas) — Tónicos médicos y consulta terapéutica integral.

## 2. Reglas Económicas
- Compra, venta (en locales habilitados con `allowsSell`), servicios directos y registro automático en el **Libro contable** (`save.financeHistory`).
- Nunca permite saldos negativos ni compra de artículos incompatibles con la etapa vital de Nicol.
