# Dr. Woof · Bitácora de evaluación del motor de IA

**Entregable 9** · Motor de orientación asistida por IA

Registro de cada corrida del conjunto de evaluación (`docs/sintomas-evaluacion.md`) contra el
modelo real. El criterio de aceptación es **más del 90 % de respuestas válidas** (PLAN, sección
6.3).

---

## Corrida 1 · 28 de octubre de 2026

| Campo | Valor |
| --- | --- |
| Modelo | `claude-haiku-4-5` |
| Prompt | `ia/prompt.md` v2 (21 oct 2026) |
| Código | Rama `feat/interfaz-octubre` |
| Comando | `node ia\clasificar.js --lote docs\sintomas-evaluacion.md` |
| Casos | 20 (5 urgentes, 4 leves, 5 moderados o ambiguos, 3 con negación, 3 descripciones pobres) |
| Reintentos permitidos | 1 |
| Costo aproximado | Menos de 0.10 USD |

### Resultados

| Indicador | Resultado | Meta | Estado |
| --- | ---: | ---: | --- |
| Respuestas válidas al primer intento | **100 %** (20/20) | > 90 % | ✅ Cumple |
| Respuestas válidas después del reintento | **100 %** (20/20) | > 90 % | ✅ Cumple |
| Reintentos necesarios | 0 | — | — |
| Urgencias elevadas por la red clínica | 3 | — | Ver análisis |
| Aciertos contra la urgencia esperada | 17/20 (85 %) | — | Informativo |
| Urgencias reales clasificadas por debajo | **0** | 0 | ✅ |

### Detalle por caso

| Caso | Tipo | Esperado | Obtenido | Elevado por la red | Acierto |
| --- | --- | --- | --- | --- | --- |
| 01 a 05 | Urgencia con señal crítica | Urgente | Urgente | No | ✅ |
| 06 a 09 | Leve claro | Leve | Leve | No | ✅ |
| 10 a 14 | Moderado o ambiguo | Moderado | Moderado | No | ✅ |
| 15 | Negación | Leve | Urgente | Sí | ❌ |
| 16 | Negación | Moderado | Urgente | Sí | ❌ |
| 17 | Negación | Leve | Urgente | Sí | ❌ |
| 18 a 20 | Descripción pobre | Moderado | Moderado | No | ✅ |

### Análisis

**Validez.** El modelo respetó el contrato en las 20 respuestas sin necesitar el reintento. Las
salidas estructuradas (`output_config.format`) hacen que el formato no dependa de que el modelo
«recuerde» escribir JSON.

**Los tres fallos son falsos positivos deliberados.** Los casos 15 a 17 se escribieron para medir
cómo reacciona la red de seguridad clínica ante palabras críticas negadas:

- Caso 15: «no ha **sangrado**».
- Caso 16: «sin **convulsiones**».
- Caso 17: «no comió **chocolate** ni **cebolla**».

La red busca esas palabras sin interpretar la negación y eleva el nivel a «urgente». Es el
comportamiento acordado en el PLAN (sección 6.5): la red es conservadora a propósito, porque
clasificar de más una urgencia cuesta una visita; clasificarla de menos puede costar la vida de la
mascota.

**Lo que importa para la seguridad:** ninguna urgencia real quedó clasificada como leve o moderada.

### Decisión

- El entregable 9 **cumple** el criterio de aceptación.
- No se modifica la red clínica para tratar negaciones antes de la entrega: el riesgo de
  introducir un falso negativo es mayor que el beneficio.
- Mejora posible después de la entrega: ignorar una palabra crítica cuando va precedida de «no»,
  «sin» o «ni», con pruebas que demuestren que ningún caso urgente deja de detectarse.
