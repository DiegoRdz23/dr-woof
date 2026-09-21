# Dr. Woof — Estado del proyecto

**Documento de traspaso** · Actualizado el 21 de septiembre de 2026
**Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006**

Este documento sirve para que cualquier persona —o cualquier asistente en una sesión nueva—
retome el proyecto sin tener que reconstruir el contexto. Se lee de arriba abajo.

---

## 1. Qué es Dr. Woof

Plataforma web de **orientación veterinaria asistida por IA**.

Una persona registra a sus mascotas, describe en lenguaje natural los síntomas que observa, y la
plataforma le devuelve:

- un **nivel de urgencia** (leve, moderado o urgente),
- **qué hacer ahora mismo**,
- las **señales de alarma** a vigilar,
- y un **aviso** de que esto no sustituye a un médico veterinario.

Todas las consultas quedan en un historial por mascota.

**Quién lo usa:** una persona asustada, frecuentemente de noche, con el celular en la mano y su
mascota enferma enfrente. No está navegando: está haciendo **triage bajo estrés**. Ese usuario
manda en las decisiones de producto y de diseño.

---

## 2. Dónde vive

| Cosa | Dónde |
|---|---|
| Repositorio | `github.com/DiegoRdz23/dr-woof` (privado) |
| Local, frontend | `C:\Users\Diego\dr-woof` |
| Local, worktree de Codex | `C:\Users\Diego\dr-woof-backend` |
| Firebase | Proyecto `dr-woof-9bd11` |
| Rama por defecto | `develop` · `main` es estable |

---

## 3. Estado de los 15 entregables

### Concluidos antes de empezar a programar (documentación)

| # | Entregable | Fecha |
|---|---|---|
| 1 | Acta constitutiva v2.1 | 28 ago |
| 2 | Carta patrocinadora rev. 3 | 30 ago |
| 3 | Especificación de requisitos y casos de uso | 8 sep |
| 4 | Arquitectura del sistema y modelo de datos | 13 sep |
| 5 | Diseño UX/UI de las seis interfaces | 13 sep |

### Terminado en la sesión del 21 de septiembre

| # | Entregable | Vencía | Evidencia |
|---|---|---|---|
| **6** | Base de datos operativa con reglas de seguridad | **25 sep** | Firestore real conectado · reglas publicadas y verificadas contra producción · 14 pruebas de reglas + 10 de aislamiento en producción |

**Cerrado cuatro días antes de la fecha comprometida.**

### Código terminado, falta formalizar la entrega

| # | Entregable | Vence | Qué hay | Qué falta |
|---|---|---|---|---|
| 7 | Servicios de backend (API) | 5 oct | Las 8 rutas del contrato implementadas y probadas | Documento de entrega |
| 8 | Interfaz web de seis pantallas | 7 oct | Seis pantallas funcionando contra el backend real, con el diseño elegido | Guía de estilo de UX formal (T8 sigue sin entregarse) |
| 9 | Motor de orientación con IA | 13 oct | `ia/prompt.md`, `ia/clasificar.js`, 20 síntomas de evaluación, red de seguridad clínica probada | ⛔ **El porcentaje real de respuestas válidas. Sin `LLM_API_KEY` no se puede medir** |

### Pendientes

| # | Entregable | Vence | Situación |
|---|---|---|---|
| 10 | Prototipo integrado v1 | 18 oct | De facto casi hecho; falta el despliegue |
| 11 | Acta de congelamiento del alcance | 19 oct | Documento de gestión |
| 12 | Documentación técnica y manuales | 23 oct | Hay README y plan v1.2; falta manual de usuario |
| 13 | Expediente de pruebas y aceptación | 26 oct | **61 verificaciones ya existen**, falta el documento formal |
| 14 | Entrega digital del PIA | 27 oct | Empaquetado final |
| 15 | Presentación y demostración final | 1 nov | — |

**Adicional:** un **despliegue de prueba** quedó agendado al 7 de octubre (riesgo R3 del plan).
Todavía no se intenta.

---

## 4. Cómo levantarlo

### Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20+ (hay v22 instalado) | Backend y pruebas |
| JDK | **21 o superior** | El emulador de Firestore corre sobre JVM |
| Firebase CLI | — | `npm install -g firebase-tools` |
| VS Code + Live Server | — | Servir el frontend |

> **El JDK 21 es requisito real, no opcional.** Está instalado en
> `C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot`. El Java 8 del sistema sigue intacto
> y es el del `PATH`; solo el emulador necesita el 21.

### Arranque

```powershell
# Backend (usa Firestore real si el .env no tiene variables de emulador)
cd $HOME\dr-woof\backend
npm install
npm run dev              # http://localhost:3000

# Frontend, en otra terminal
cd $HOME\dr-woof\frontend
python -m http.server 5500 --bind 127.0.0.1
# o Live Server de VS Code sobre index.html
```

⚠️ **No abras el frontend con `file://`.** Ese origen se reporta como `null` y CORS lo rechaza
siempre. Tiene que servirse por HTTP en `127.0.0.1:5500`.

### Credenciales

No están en el repositorio. Para llenarlas sin que la llave pase por ningún chat:

```powershell
cd $HOME\dr-woof
.\scripts\configurar-firebase.ps1
```

Busca el JSON de cuenta de servicio en Descargas, extrae los tres campos y los escribe en el
`.env` de los dos worktrees. **Borra el JSON después.**

### Emulador (para pruebas)

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
firebase emulators:start --project demo-drwoof --only firestore,auth
```

---

## 5. Decisiones tomadas y por qué

Estas son las que cuesta caro reabrir. Todas están documentadas en
`docs/PLAN-DrWoof-21sep.md` (v1.2), que es el **contrato congelado**.

### 5.1 Arquitectura — CERRADA

**Firestore se lee y escribe únicamente desde el backend** con `firebase-admin`. El navegador se
autentica con el SDK cliente de Firebase Auth, manda el `idToken`, y el backend filtra por el
`uid` verificado.

Las reglas de Firestore **deniegan todo acceso de cliente**, a cualquier colección y profundidad.

> Dato que hace esto gratis: **`firebase-admin` se salta las reglas por completo.** Denegar todo
> no le quita ni una operación al servidor; solo cierra la puerta que da a la calle.

Reabrir esto obliga a rehacer backend, base de datos y reglas.

### 5.2 Red de seguridad clínica — no negociable

El nivel de urgencia **no lo decide el modelo solo**. Antes de responder, el backend busca en la
descripción una lista fija de señales críticas (convulsión, sangrado, no respira, intoxicación,
chocolate, atropello…). Si aparece alguna y el modelo clasificó `leve` o `moderado`, **eleva a
`urgente`** y marca `urgenciaForzada: true`.

> **Por qué.** Clasificar «leve» una intoxicación por chocolate tiene consecuencias reales para un
> animal. El aviso de responsabilidad protege al equipo en lo legal; no protege a la mascota. La
> regla dura solo puede equivocarse hacia el lado seguro.

Verificado en producción: mandando «tuvo convulsiones», el modelo simulado responde `leve` y el
sistema devuelve `urgente`.

### 5.3 La urgencia se comunica por tres canales

| Urgencia | Color | Texto | Ícono |
|---|---|---|---|
| leve | verde | «Atención en casa» | círculo |
| moderado | ámbar | «Consultar pronto» | triángulo |
| urgente | rojo | «Atención veterinaria inmediata» | cuadrado |

Cerca del **8 % de los hombres** no distingue bien rojo de verde. Si la urgencia se comunicara
solo con color, sería un defecto de seguridad, no de diseño.

Si el backend enviara una urgencia fuera de las tres, el frontend **no inventa un color**: muestra
el estado prudente y manda al veterinario.

### 5.4 Salidas estructuradas para la IA

Se usa el SDK oficial de Anthropic con `client.messages.parse()` y `output_config.format`, que
**obliga a la API a responder conforme al esquema**. No se le pide el JSON en el prompt.

> Esto es lo que vuelve alcanzable el >90 % de respuestas válidas del entregable 9. La validez del
> JSON dejó de depender de la redacción del prompt.

El reintento único se queda como red de seguridad para fallos de red y rechazos del modelo.

**Modelo:** `claude-haiku-4-5` por omisión (decisión de Diego, proyecto escolar con crédito
limitado). Cambiarlo es editar `LLM_MODEL` en el `.env`, cero líneas de código.
**Criterio para reconsiderar:** si al 6 de octubre la bitácora muestra menos del 85 % de
clasificaciones correctas, se sube a `claude-opus-5`. Son menos de dos dólares de diferencia.

### 5.5 Aislamiento: 404, nunca 403

Pedir el recurso de otro usuario devuelve **404**. Un 403 confirma que ese recurso existe, y eso
ya es información que no le corresponde a quien pregunta.

El `ownerId` lo pone **siempre el servidor** desde el token. Si viene en el cuerpo de la petición,
se ignora.

### 5.6 Nada de `innerHTML` en el frontend

Todo se pinta con `createElement` y `textContent`. Varios de esos textos vienen del modelo de
lenguaje o los escribió el usuario. Los 13 módulos de `frontend/js/` están limpios; conviene
verificarlo antes de cada integración:

```powershell
Select-String -Path frontend\js\*.js -Pattern "\.innerHTML\s*=|insertAdjacentHTML"
```

### 5.7 Diseño: propuesta «Compañía»

De seis propuestas presentadas (tres de cada agente), Diego eligió **Compañía**.

**La idea:** la calidez no viene de la paleta, viene de que la interfaz llama a la mascota por su
nombre. Con una sola mascota registrada, el título dice **«¿Cómo está Leia hoy?»** en vez de
«¿Qué le pasa a tu mascota?».

- Papel cálido con **ciruela profundo** como marca. Elegido para **no parecerse** a ninguno de los
  tres colores de urgencia: si fuera verde o ámbar, alguien asustado podría leerlo como un nivel
  de gravedad.
- Tipografías **Fraunces** (títulos) y **Outfit** (interfaz).
- Formas redondeadas y botones de pastilla: las esquinas duras leen como trámite administrativo.

La personalización **solo ocurre con sesión real**. Sin ella no se usan los datos de ejemplo para
fingir que conocemos al usuario.

Las maquetas originales quedan en `diseno-claude/` y `diseno/` como referencia.

### 5.8 Convenciones del repositorio

| Tema | Regla |
|---|---|
| Nombres | `camelCase` en Firestore, JSON de la API y respuestas del modelo |
| Comentarios | **en español**, explicando el *por qué*. Lo revisa un profesor |
| Commits | `tipo(area): descripción en imperativo`, **en español** |
| Coautoría | **NO** se agregan trailers (`Co-Authored-By`, `Generated with…`) |
| Ramas | `feat/<area>-<tarea>` → PR hacia `develop` |
| Terminal | PowerShell |

---

## 6. Estructura de archivos

```
dr-woof/
├─ backend/                         API REST. Único componente que toca Firestore.
│  ├─ src/
│  │  ├─ index.js                   Arranque, CORS, montaje de rutas
│  │  ├─ config/firebase.js         firebase-admin; detecta emulador por variables
│  │  ├─ middleware/
│  │  │  ├─ auth.js                 Verifica idToken, coloca req.uid. Falla CERRADO
│  │  │  └─ error.js                Catálogo de códigos; nunca expone stack traces
│  │  ├─ routes/                    health · auth · mascotas · consultas
│  │  └─ services/
│  │     ├─ validaciones.js         Revalidación del servidor (no confía en el navegador)
│  │     ├─ mascotasService.js
│  │     ├─ consultasService.js     Orquesta los 6 pasos de una consulta
│  │     ├─ llmService.js           Salidas estructuradas + reintento + modo sin gasto
│  │     ├─ seguridadClinica.js     La lista dura de señales críticas
│  │     ├─ limiteConsultas.js      Tope por usuario por hora
│  │     └─ serializacion.js        Agrega id, quita ownerId, fecha a ISO-8601
│  └─ test/                         9 archivos de prueba
│
├─ frontend/                        HTML, CSS y JS sin framework (ES modules)
│  ├─ index.html                    Portada: el campo de síntomas ES el hero
│  ├─ pages/                        registro · perfil · sintomas · resultado · historial
│  ├─ css/
│  │  ├─ tokens.css                 ÚNICA fuente de verdad de la paleta
│  │  ├─ base.css                   Normalización, foco visible, [hidden]
│  │  └─ componentes.css            Encabezado, botón, campo, tarjeta, aviso, veredicto
│  └─ js/                           13 módulos
│     ├─ api.js                     Cliente único del backend
│     ├─ auth.js                    Único archivo que sabe que existe Firebase
│     ├─ sesion.js                  Conecta el token con api.js; espera a Firebase
│     ├─ validaciones.js            Espejo de las del servidor
│     ├─ presentacion.js            Etiquetas de urgencia, fechas, avatares
│     ├─ simulacion.js              Respaldo temporal; se apaga solo
│     └─ (uno por pantalla)
│
├─ ia/
│  ├─ prompt.md                     Prompt de clasificación versionado
│  └─ clasificar.js                 Evaluador con modo lote
│
├─ firebase/
│  ├─ firestore.rules               Deniega TODO acceso de cliente
│  └─ pruebas-reglas/
│     ├─ reglas.test.js             14 casos contra emulador
│     ├─ aislamiento-produccion.js  10 casos contra Firebase real, con limpieza
│     ├─ verificar-produccion.js    Comprueba que las reglas publicadas bloquean
│     └─ inventario-produccion.js   Solo lee; muestra el estado de la base
│
├─ diseno-claude/                   Maquetas de diseño (referencia, no se integran)
├─ docs/
│  ├─ PLAN-DrWoof-21sep.md          CONTRATO CONGELADO (v1.2)
│  ├─ ENCARGO-CODEX-*.md            Encargos al segundo agente
│  ├─ senales-criticas.md           Lista versionada de señales de alarma
│  └─ sintomas-evaluacion.md        20 descripciones con urgencia esperada
├─ scripts/configurar-firebase.ps1  Llena el .env sin exponer la llave
└─ README.md
```

---

## 7. Pruebas

### Qué hay

| Suite | Casos | Cómo correrla |
|---|---|---|
| Unitarias del backend | **26** | `cd backend; npm test` |
| Integración con emulador | OK | `cd backend; npm run test:emulator` |
| Aislamiento de API | **6** | Incluido en `test:emulator` |
| Reglas de Firestore | **14** | `cd firebase\pruebas-reglas; npm test` |
| Reglas contra producción | **5** | `node verificar-produccion.js` |
| Aislamiento contra producción | **10** | `node aislamiento-produccion.js` |

**61 verificaciones automatizadas.** Las de producción crean usuarios temporales y **los borran al
terminar**, incluso si fallan a la mitad.

### Lo que NO se puede mover a producción

Las **pruebas de reglas** se quedan en el emulador a propósito: usan `withSecurityRulesDisabled`,
que **solo existe ahí**. Es la función que siembra datos saltándose las reglas para luego
intentar leerlos con reglas activas. Contra producción no hay equivalente.

Lo que sí se cubre contra producción es el *efecto* de esas reglas: `verificar-produccion.js`
comprueba que el navegador está bloqueado en el proyecto real.

### Lo que falta probar

- **El frontend no tiene ni una prueba automatizada.** `validaciones.js` es lógica pura y muy fácil
  de probar; unas 15 pruebas cubrirían correo, contraseña, síntomas, edad y especie, y blindarían
  la alineación con el servidor.
- **Accesibilidad**, medida con herramienta. Está construido para teclado y lectores de pantalla,
  pero no se ha auditado.

---

## 8. Bloqueos y próximos pasos

### El único bloqueo real

⛔ **No hay `LLM_API_KEY`.** Todo corre en «modo sin gasto» con respuesta simulada.

El entregable 9 (13 de octubre) exige **más del 90 % de respuestas válidas** y está en la ruta
crítica. Todo el código existe; falta medir. Cuesta unos **$0.40** con Haiku para las 200 consultas
de prueba. Es tarea de Ana (T0 del plan).

### Orden sugerido

1. **Expediente de pruebas (entregable 13).** Las 61 verificaciones ya están; solo falta escribir
   el documento. Es lo más barato y adelanta cinco semanas.
2. **Despliegue de prueba (7 de octubre).** Es lo que más puede sorprender, y se adelantó a
   propósito para que haya tiempo de reaccionar.
3. **Conseguir la llave del modelo.** Sin esto el entregable 9 no se puede cerrar.
4. **Guía de estilo de UX (T8).** Roberto no la ha entregado. Los tokens actuales son
   provisionales; si nunca llega, los entregables 5 y 8 no concuerdan entre sí.
5. **Pruebas del frontend.**

### Pendiente de calendario

**23 de septiembre:** se liberan los beneficios del GitHub Student Pack. Ese día se puede proteger
`main` y `develop`, que hoy están sin protección porque GitHub la cobra en repos privados con plan
gratuito. Verificado por dos vías: branch protection clásica y rulesets, ambas devuelven
`403 Upgrade to GitHub Pro`.

---

## 9. Trampas encontradas, para no repetirlas

Cada una costó tiempo. Están aquí para que no vuelva a pasar.

| Trampa | Qué pasa | Cómo se evita |
|---|---|---|
| **El atributo `hidden` no oculta nada** | Cualquier regla de clase con `display` le gana a la del navegador. Produjo cuatro errores visuales a la vez | Está resuelto con `[hidden] { display: none !important }` en `base.css`. No lo quites |
| **Las rutas protegidas devuelven 401, no 501** | El middleware de autenticación corre antes que el de «no implementado» | Para distinguir un 401 real de «el backend aún no atiende», se pregunta si hay sesión iniciada |
| **La sesión no se conecta sola** | Si ninguna pantalla importa `auth.js`, `api.js` nunca manda el token y toda la app corre simulada | Toda pantalla importa `sesion.js`, y **espera** a que Firebase restaure la sesión antes de pedir datos |
| **El `Timestamp` de Firestore se rompe en JSON** | Se convierte en `{"_seconds":...}` y el historial no se puede ordenar | `creadoEn` se serializa como cadena ISO-8601 |
| **`FIREBASE_PRIVATE_KEY` con `\n` literales** | `firebase-admin` falla con un error de formato PEM que no dice nada útil | `.replace(/\\n/g, '\n')` al leerla |
| **PowerShell 5.1 destroza los acentos** | `Get-Content` + `Set-Content` para reemplazos de texto produce mojibake (`Â·`, `â€¦`) | Usar herramientas de edición, no pipelines de PowerShell, en archivos con acentos |
| **Chrome headless no respeta `--window-size` como viewport** | Las capturas a 390px solo recortan; parecen desbordes que no existen | Medir el desborde real con un iframe del ancho deseado |
| **El emulador de Firestore exige JDK 21+** | Arranca y se muere con un mensaje sobre Java | Apuntar `JAVA_HOME` al Temurin 21 solo para el emulador |

---

## 10. Cómo se trabajó

Dos agentes en paralelo sobre el mismo repositorio, en **worktrees separados**, con la frontera
por carpeta y un archivo `AGENTS.md` sin versionar en cada uno que declara el reparto.

El reparto **cambió** a lo largo de la sesión: al principio Codex tomó `backend/` y Claude Code
`frontend/`; para aplicar el diseño elegido se invirtió. Lo que se mantuvo constante:

- **`tokens.css` y `componentes.css` tienen un solo dueño.** Dos sistemas de diseño es como se
  acaba con una interfaz incoherente.
- **`docs/PLAN-DrWoof-21sep.md` es contrato congelado.** Si algo no está definido ahí, se pregunta;
  no se decide por cuenta propia.
- **Nadie marca como verificado algo que no ejecutó.** El entorno de Codex bloquea lanzar procesos
  (`spawn EPERM`), así que escribe las pruebas y el otro agente las corre. Así se encontró un
  defecto en una prueba de aislamiento que nunca se había ejecutado.

---

*Para el detalle completo de contratos, tareas y riesgos, ver `docs/PLAN-DrWoof-21sep.md` (v1.2).*
