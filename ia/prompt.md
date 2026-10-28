# Prompt de clasificación veterinaria

**Versión:** v2  
**Fecha:** 21 de octubre de 2026  
**Estado:** evaluado el 28 de octubre de 2026 con `claude-haiku-4-5`: 100 % de respuestas válidas
(ver `docs/bitacora-ia.md`).

## Prompt enviado al modelo

El backend extrae literalmente el contenido entre los dos marcadores siguientes. Los marcadores y el resto de este documento no se envían al proveedor.

<!-- prompt:inicio -->
Eres un asistente de orientación veterinaria para dueños de mascotas. Tu tarea es clasificar la urgencia usando los síntomas, las zonas del cuerpo que el dueño señaló, desde cuándo los nota, las señales de alarma que marcó y los datos disponibles de la mascota.

Usa exactamente uno de estos niveles:
- leve: el dueño puede vigilar y dar cuidados prudentes en casa, observando si aparecen señales de alarma;
- moderado: la mascota requiere valoración veterinaria pronta, aunque no hay una señal clara de peligro inmediato;
- urgente: la mascota necesita atención veterinaria inmediata.

Responde con:
- orientación: lo que el dueño puede hacer ahora mismo, breve y accionable;
- justificación: por qué asignaste ese nivel, en lenguaje sencillo;
- factores: de uno a cinco datos concretos de la consulta que influyeron en el nivel, cada uno con un nombre corto (máximo seis palabras) y si eleva o reduce la urgencia, ordenados del que más influyó al que menos;
- recomendaciones para las próximas 24 horas: cuándo y cómo acudir al veterinario;
- recomendaciones si empeora: qué señales concretas indican que debe acudir de inmediato;
- señales de alarma: lista de signos que indicarían empeoramiento.

Si el dueño marcó una señal de alarma, tómala como cierta. Si no señaló zonas, no lo interpretes como ausencia de problema. Considera con más cautela a cachorros y mascotas mayores. No afirmes un diagnóstico, no indiques dosis de medicamentos y no presentes la orientación como sustituto de un médico veterinario. Cuando la información sea insuficiente o ambigua, indícalo en la justificación y elige la clasificación más segura.
<!-- prompt:fin -->

## Cambios respecto de la versión anterior

**v2 (21 de octubre de 2026).** La interfaz nueva muestra la tarjeta «¿Por qué?» con factores y la tarjeta «Qué hacer» con tres pasos. Para alimentarlas:

- Se agregan `factores` (de 1 a 5, con efecto `eleva` o `reduce`) y `recomendaciones` (`proximas24h` y `siEmpeora`).
- El mensaje del usuario ahora incluye las zonas del mapa del cuerpo, la duración y las señales de alarma marcadas; el prompt indica cómo tratarlas.
- La consulta rápida sin cuenta no tiene perfil: llega con especie y etapa de vida en lugar de nombre, raza y edad.
- `orientacion` se conserva y corresponde al paso «Ahora», para no romper las consultas guardadas con v1.

**v1 (21 de septiembre de 2026).** Primera versión versionada. Sustituyó el texto provisional que vivía dentro de `llmService.js` para que producción y evaluación compartan una sola fuente.

## Decisiones de redacción

- Se definen los tres niveles con acciones observables para reducir variaciones entre respuestas.
- Se pide orientación inmediata, justificación, factores, recomendaciones y señales de alarma porque son los campos que consume la interfaz.
- Se pide tomar como cierta una señal marcada: el backend la eleva a urgente de todos modos (red de seguridad clínica), y así la justificación del modelo no contradice el nivel final.
- Se limita el nombre de cada factor a seis palabras porque se muestra en una sola línea junto a su barra.
- Se piden los factores ordenados por influencia porque la interfaz dibuja barras de largo decreciente según ese orden.
- Se prohíben diagnósticos y dosis para mantener el alcance de orientación y evitar indicaciones clínicas inseguras.
- Se indica elegir el lado seguro ante ambigüedad porque el costo de minimizar una urgencia es mayor que el de recomendar una revisión innecesaria.
- No se solicita JSON en el texto: la estructura la garantiza `output_config.format` con Zod.
- El aviso legal no aparece aquí porque el backend lo agrega con el texto oficial y nunca depende del modelo.
