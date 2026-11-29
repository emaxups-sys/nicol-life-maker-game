# ACADEMIAS Y MAESTRÍA — NICOL LIFE MAKER v2.0

## 1. Rangos de Maestría (6 Niveles Independientes)
Cada una de las 10 disciplinas en `src/data/academies.ts` mantiene progresión independiente gestionada por `src/engine/academyEngine.ts`:
1. **Inicial** (Nivel 1)
2. **Básico** (Nivel 2)
3. **Intermedio** (Nivel 3)
4. **Avanzado** (Nivel 4)
5. **Experto** (Nivel 5)
6. **Maestro** (Nivel 6)

## 2. Disciplinas Disponibles
- Desde los 6 años: Estudios Generales, Matemática, Literatura, Ciencias, Arte y Pintura, Música, Cocina y Deportes.
- Desde los 10 años: Torre de Magia Elemental y Dojo de Defensa y Aventura.

## 3. Clases, Exámenes y Certificados
- **Clases:** Consumen coste en monedas y energía, aumentan estrés, otorgan XP de disciplina, atributos, habilidades, reputación y afinidad con el docente.
- **Exámenes de ascenso:** Validan determinísticamente XP, atributo principal, habilidad principal, energía y tasa de examen. Si falta un requisito, se bloquea con explicación clara en español. Al aprobar, Nicol asciende de rango, recibe beca en monedas y obtiene un **Certificado oficial** persistido en `save.certificates` que además bonifica festivales, combate y finales.
