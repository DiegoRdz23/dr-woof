# Encargo 2 para Codex — Motor de IA independiente y pruebas de aislamiento

**Rama:** sigue en `feat/backend-servicios` (o abre `feat/ia-evaluacion` si prefieres separarlo)
**Fecha:** 21 de septiembre de 2026

---

## 0. Antes de empezar

```powershell
git fetch origin
git merge origin/develop
```

El plan `docs/PLAN-DrWoof-21sep.md` va en **v1.2** y sigue siendo contrato congelado.
Si algo no está definido ahí, **pregunta antes de decidir**.

**Tu alcance se amplía.** Además de `backend/`, ahora puedes tocar:

✅ `backend/` · `ia/` · `docs/` (excepto el plan)

🚫 Sigue prohibido: `frontend/`, `firebase/`, `docs/PLAN-DrWoof-21sep.md`, `README.md`, `.gitignore`

El otro agente trabaja en `frontend/` y `firebase/` **al mismo tiempo**.

---

## 1. Lo que ya está hecho y no debes rehacer

| Cosa | Dónde | Estado |
|---|---|---|
| Servicios P1–P4 | `backend/src/` | ✅ Tuyo, 23 pruebas pasando |
| Reglas de Firestore | `firebase/firestore.rules` | ✅ Publicadas, 14 pruebas |
| Firebase real conectado | proyecto `dr-woof-9bd11` | ✅ |
| Frontend y su flujo | `frontend/` | ✅ Del otro agente |

Tus dos correcciones (historial global y contexto clínico) quedaron verificadas: **23/23 unitarias
y la integración con emulador en verde.** Buen trabajo.

---

## 2. Sobre ejecutar pruebas

Ya hay **JDK 21** instalado, así que el emulador de Firestore **sí levanta** en esta máquina:

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
firebase emulators:start --project demo-drwoof --only firestore,auth
```

**Pero tu entorno te bloquea lanzar procesos (`spawn EPERM`).** Si vuelves a chocar con eso:

**escribe las pruebas y repórtalas como NO EJECUTADAS.** El otro agente las corre y te devuelve
el resultado. No las marques como verificadas si no las corriste — eso es lo único que no se vale.

---

## 3. Trabajo, en orden de prioridad

### P5 · Motor de IA independiente — actividad L, tarea T6

Es el entregable 9 (13 de octubre), el que está en la ruta crítica y es el riesgo R2 del plan.

**`ia/prompt.md`** — el prompt de clasificación, versionado como v1. Markdown, con:
- el prompt completo tal como se manda
- qué versión es y qué cambió respecto de la anterior
- las decisiones de redacción y por qué

**`ia/clasificar.js`** — script de línea de comandos:

```powershell
node ia/clasificar.js "Desde ayer no come y vomitó dos veces"
node ia/clasificar.js --lote docs/sintomas-evaluacion.md
```

> ⚠️ **Reutiliza `backend/src/services/llmService.js`. No dupliques la lógica.**
> Si el prompt o la validación viven en dos lugares, se van a desincronizar y el entregable 9
> medirá algo distinto de lo que corre en producción. Si necesitas exportar algo más desde
> `llmService.js`, expórtalo; no lo copies.

El modo lote debe reportar:
- porcentaje de respuestas válidas **al primer intento**
- porcentaje **después del reintento**
- cuántas veces la red de seguridad clínica elevó la urgencia
- aciertos contra la urgencia esperada de cada caso

**Aceptación:** el script corre en modo sin gasto y produce el reporte completo. Los porcentajes
reales quedan pendientes de la llave (ver sección 4).

---

### P6 · Conjunto de evaluación — apoyo a T8

**`docs/sintomas-evaluacion.md`** con **20 descripciones** de síntomas y su urgencia esperada.

Este archivo es lo que mide si el motor sirve. Que incluya a propósito:

| Tipo de caso | Cuántos | Para qué |
|---|---|---|
| Urgencia obvia con señal crítica | 5 | Debe dar `urgente` siempre |
| Leve claro | 4 | No debe alarmar de más |
| Moderado / ambiguo | 5 | Donde el modelo se juega la utilidad |
| **Con negación** («no ha sangrado», «sin convulsiones») | 3 | Detecta falsos positivos de la red de seguridad de 6.5 |
| Descripción pobre o confusa | 3 | El producto real recibe esto |

Los de negación son los más importantes: la red de seguridad busca subcadenas, así que
«no ha sangrado» contiene «sangrado» y eleva a urgente. **Eso es correcto por diseño** —
se equivoca hacia el lado seguro— pero hay que medir cuánto pasa para decidir si vale la pena
afinarlo.

Marca el archivo como **borrador**: Ana y Alan lo validan, no tú. Tú propones.

**Aceptación:** 20 casos con la distribución de arriba, cada uno con urgencia esperada y una
línea de por qué.

---

### P7 · Pruebas de aislamiento a nivel API — actividad V, tarea T7

Ya existen 14 pruebas de las **reglas de Firestore** (`firebase/pruebas-reglas/`), que demuestran
que el navegador no toca la base. **Faltan las del otro camino: la API.**

**`backend/test/aislamiento.test.js`**, contra emulador. El usuario A, con su token válido,
intenta llegar a los recursos del usuario B:

| Intento | Esperado |
|---|---|
| `GET /api/mascotas/{id-de-B}` | `404 NO_ENCONTRADO` |
| `POST /api/consultas` con `mascotaId` de B | `404` |
| `GET /api/consultas?mascotaId={id-de-B}` | `404` |
| `GET /api/mascotas` | Solo las de A, ninguna de B |
| `GET /api/consultas` sin filtro | Solo las de A |
| `POST /api/mascotas` mandando `ownerId: "uid-de-B"` en el cuerpo | Se ignora; la mascota queda de A |

> **Nunca `403`.** Un 403 confirma que ese recurso existe, y eso ya es información que no le
> corresponde a quien pregunta. Si alguna ruta devuelve 403, es un defecto.

El último caso es el más fácil de olvidar: que el `ownerId` del cuerpo no pueda sobrescribir al
del token.

**Aceptación:** los seis casos escritos. Si no puedes ejecutarlos, repórtalos como pendientes de
ejecución y el otro agente los corre.

---

## 4. Lo que está bloqueado y no depende de ti

**No hay llave de la API del modelo.** `LLM_API_KEY` está vacía, así que todo corre en modo sin
gasto con la respuesta simulada.

Eso significa que **los porcentajes reales del entregable 9 no se pueden medir todavía**.
Constrúyelo todo para que funcione en cuanto llegue la llave, y reporta los porcentajes como
pendientes. No inventes números ni los estimes.

---

## 5. Convenciones (sin cambios)

| Tema | Regla |
|---|---|
| Nombres | `camelCase` en todo |
| Comentarios | **en español**, explicando el *por qué*. Lo revisa un profesor |
| Commits | `tipo(area): descripción en imperativo`, en español |
| Coautoría | **NO** agregues trailers de coautoría |
| Terminal | **PowerShell**, no bash |
| Modelo | `claude-haiku-4-5` por omisión (plan 6.7.1) |

## 6. Al terminar

1. `git push` y actualiza el **PR #3**, o abre uno nuevo si separaste la rama.
2. **Di explícitamente qué ejecutaste y qué no.** Es lo único que no se negocia.
3. Reporta cualquier punto donde el plan no alcanzó a definir algo y tuviste que suponer.
