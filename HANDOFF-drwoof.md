# Dr. Woof — Estado del proyecto

**Documento de traspaso** · Actualizado el 28 de octubre de 2026
**Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006**

Este documento sirve para que cualquier persona —o cualquier asistente en una sesión nueva—
retome el proyecto sin tener que reconstruir el contexto. Se lee de arriba abajo.

> **Si vienes a terminar los manuales**, lee las secciones 1 a 3 y después la sección 8.

---

## 1. Qué es Dr. Woof

Plataforma web de **orientación veterinaria asistida por IA**.

Una persona señala en un mapa del cuerpo dónde le duele a su mascota, describe en lenguaje natural
lo que observa y revisa cinco señales de alarma. La plataforma le devuelve:

- un **nivel de urgencia** (leve, moderado o urgente),
- **por qué**: la justificación y los factores que lo elevan o lo reducen,
- **qué hacer**: ahora, en las próximas 24 horas y si empeora,
- una **ficha** para llevar al veterinario,
- y un **aviso** de que esto no sustituye a un médico veterinario.

Funciona sin cuenta (**consulta rápida**, no se guarda) o con cuenta (**cartilla digital**: perfil
de cada mascota, historial y detección de síntomas que se repiten).

**Quién lo usa:** una persona asustada, frecuentemente de noche, con el celular en la mano y su
mascota enferma enfrente. No está navegando: está haciendo **triaje bajo estrés**. Ese usuario
manda en las decisiones de producto y de diseño.

---

## 2. Dónde vive

| Cosa | Dónde |
|---|---|
| Aplicación en línea | **https://dr-woof.vercel.app** |
| Repositorio | `github.com/DiegoRdz23/dr-woof` (privado) |
| Rama de trabajo | **`develop`**: tiene todo lo terminado |
| Rama estable | `main`. Vercel publica producción desde aquí (ver 5.8) |
| Firebase | Proyecto `dr-woof-9bd11` (Firestore y Auth) |
| Vercel | Proyecto `dr-woof` en la cuenta de Diego |
| Modelo de IA | `claude-haiku-4-5`, consola de Anthropic en la cuenta de Diego |
| Copia local de Diego | `C:\Users\Diego\Documents\GitHub\dr-woof` |

> La carpeta `C:\Users\Diego\dr-woof-backend` (antiguo worktree de Codex) quedó desconectada de
> git y no tiene trabajo pendiente. Se puede borrar.

---

## 3. Estado de los 15 entregables

| # | Entregable | Fecha | Estado | Evidencia o qué falta |
|---|---|---|---|---|
| 1 | Acta constitutiva v2.1 | 28 ago | ✅ | — |
| 2 | Carta patrocinadora rev. 3 | 30 ago | ✅ | — |
| 3 | Especificación de requisitos y casos de uso | 8 sep | ✅ | — |
| 4 | Arquitectura del sistema y modelo de datos | 13 sep | ✅ | — |
| 5 | Diseño UX/UI de las seis interfaces | 13 sep | ✅ | Superado por `docs/interfaz/DrWoof-Interfaz.md` (21 oct) |
| 6 | Base de datos con reglas de seguridad | 25 sep | ✅ | Reglas publicadas; 14 pruebas en emulador y 15 contra producción |
| 7 | Servicios de backend (API) | 5 oct | ✅ | `docs/entrega-backend.md` |
| 8 | Interfaz web | 7 oct | ✅ | Siete pantallas en producción |
| 9 | Motor de orientación con IA | 13 oct | ✅ | **100 % de respuestas válidas** (meta: >90 %), `docs/bitacora-ia.md` |
| 10 | Prototipo integrado v1 | 18 oct | ✅ | Desplegado en Vercel el 28 oct |
| 11 | Acta de congelamiento del alcance | 19 oct | 🟡 | `docs/acta-congelamiento.md`. **Faltan las firmas** |
| 12 | Documentación técnica y manuales | 23 oct | 🟡 | Hay README, manual de usuario y documento de la API. **Ver sección 8** |
| 13 | Expediente de pruebas y aceptación | 26 oct | 🟡 | `docs/expediente-pruebas.md`. Faltan firmas y repetir las pruebas contra producción |
| 14 | Entrega digital del PIA | 27 oct | ⛔ | Falta saber el formato que pide la profesora |
| 15 | Presentación y demostración final | 1 nov | 🟡 | Guion (`docs/guion-demo.md`) y diapositivas listos. Faltan reparto, ensayo y video de respaldo |

Los entregables 7 a 13 se cerraron después de su fecha; el atraso se explica en la diapositiva de
gestión y en la nota de fecha del acta de congelamiento.

---

## 4. Cómo levantarlo

### Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20+ (hay v22 instalado) | Backend y pruebas |
| JDK | **21 o superior** | Solo para el emulador de Firestore |
| Firebase CLI | 15+ | `npm install -g firebase-tools` |
| Vercel CLI | 47+ | Solo para desplegar a mano |
| VS Code + Live Server, o Python | — | Servir el frontend |

> **El JDK 21 es requisito real para las pruebas.** En la máquina de Diego está en
> `C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot`. El Java 8 del sistema sigue en el
> `PATH`; solo el emulador necesita el 21.

### Arranque local

```powershell
# Backend (usa Firestore real si el .env no tiene variables de emulador)
cd backend
npm install
Copy-Item .env.example .env   # y llenar los valores (ver «Credenciales»)
npm run dev                   # http://localhost:3000/api/health

# Frontend, en otra terminal, desde la raíz del repositorio
python -m http.server 5500 --bind 127.0.0.1 --directory frontend
# o Live Server de VS Code sobre frontend\index.html
```

⚠️ **No abras el frontend con `file://`.** Ese origen se reporta como `null` y CORS lo rechaza.
Tiene que servirse por HTTP en `127.0.0.1:5500`.

> Sin `LLM_API_KEY` el backend entra en **modo sin gasto** y devuelve respuestas simuladas
> válidas. Sirve para trabajar sin consumir crédito.

> `.env.example` trae las variables del emulador con valor. Para usar el Firebase real, borra
> `FIRESTORE_EMULATOR_HOST` y `FIREBASE_AUTH_EMULATOR_HOST` de tu `.env`. Para escribir los
> manuales no hace falta levantar nada: basta la aplicación en línea.

### Credenciales

No están en el repositorio y nunca deben entrar.

- `FIREBASE_*`: llave de servicio. Se llena con `.\scripts\configurar-firebase.ps1`, que busca el
  JSON en Descargas y escribe los tres campos en el `.env`. **Borra el JSON después.**
- `LLM_API_KEY`: la pide Diego desde su consola. Hay un tope de gasto mensual de USD 5.

### Desplegar

Producción vive en Vercel. Las variables de entorno están cifradas en el proyecto (Production y
Preview), no en archivos.

```powershell
vercel login                        # una vez por máquina
vercel deploy --target=preview      # versión de prueba
vercel deploy --prod                # producción
```

### Emulador (para pruebas)

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
firebase emulators:exec --project demo-drwoof --only firestore,auth "cd backend && npm run test:emulator && cd ..\firebase\pruebas-reglas && npm test"
```

---

## 5. Decisiones tomadas y por qué

Estas son las que cuesta caro reabrir. Los contratos están en `docs/PLAN-DrWoof-21sep.md`
(secciones 6.1 a 6.8) y el alcance congelado en `docs/acta-congelamiento.md`.

### 5.1 Arquitectura — CERRADA

**Firestore se lee y escribe únicamente desde el backend** con `firebase-admin`. El navegador se
autentica con el SDK cliente de Firebase Auth, manda el `idToken`, y el backend filtra por el
`uid` verificado.

Las reglas de Firestore **deniegan todo acceso de cliente**, a cualquier colección y profundidad.

> Dato que hace esto gratis: **`firebase-admin` se salta las reglas por completo.** Denegar todo
> no le quita ni una operación al servidor; solo cierra la puerta que da a la calle.

### 5.2 Red de seguridad clínica — no negociable

El nivel de urgencia **no lo decide el modelo solo**. El backend eleva a `urgente` y marca
`urgenciaForzada: true` si:

1. la descripción menciona una señal crítica de una lista fija (convulsión, sangrado, no respira,
   intoxicación, chocolate, atropello…), o
2. la persona marcó alguna de las cinco señales de alarma del triaje.

> **Por qué.** Clasificar «leve» una intoxicación por chocolate tiene consecuencias reales para un
> animal. El aviso de responsabilidad protege al equipo en lo legal; no protege a la mascota. La
> regla dura solo puede equivocarse hacia el lado seguro.

**Limitación conocida:** la lista no interpreta negaciones. «No ha sangrado» contiene «sangrado» y
sube a urgente. Se dejó así a propósito (acta, FA-05; bitácora de IA).

Cuando el nivel se eleva, la pantalla de resultado muestra pasos fijos de urgencia en «Ahora» y
«Próximas 24 h» en lugar del texto del modelo, que estaba escrito para un caso menos grave
(defecto D-06, corregido el 28 oct).

### 5.3 La urgencia se comunica por tres canales

Cada nivel se muestra con **palabra, color y posición** en una escala de tres segmentos. Cerca del
**8 % de los hombres** no distingue bien rojo de verde: si la urgencia se comunicara solo con
color, sería un defecto de seguridad, no de diseño.

### 5.4 Salidas estructuradas para la IA

Se usa el SDK oficial de Anthropic con `client.messages.parse()` y `output_config.format`, que
**obliga a la API a responder conforme al esquema**. No se le pide el JSON en el prompt. El
reintento único se queda como red para fallos de red y rechazos del modelo.

**Modelo:** `claude-haiku-4-5`. En la evaluación del 28 oct dio 100 % de respuestas válidas y
17 de 20 niveles iguales al esperado (85 %). El plan solo cambiaba de modelo por debajo de 85 %,
así que se queda. Cambiarlo es editar `LLM_MODEL`, cero líneas de código.

### 5.5 Aislamiento: 404, nunca 403

Pedir el recurso de otro usuario devuelve **404**. Un 403 confirma que ese recurso existe, y eso
ya es información que no le corresponde a quien pregunta. El `ownerId` lo pone **siempre el
servidor** desde el token; si viene en el cuerpo de la petición, se ignora.

### 5.6 Nada de `innerHTML` en el frontend

Todo se pinta con `createElement` y `textContent`: varios textos vienen del modelo o los escribió
el usuario. Conviene verificarlo antes de cada integración:

```powershell
Select-String -Path frontend\js\*.js -Pattern "\.innerHTML\s*=|insertAdjacentHTML"
```

### 5.7 Diseño: especificación de octubre

El 21 de octubre Diego entregó una especificación nueva (`docs/interfaz/DrWoof-Interfaz.md`, con
capturas en `docs/interfaz/pantallas/`) que sustituyó al estilo «Compañía» (ciruela, Fraunces).

- Paleta **teal** sobre blanco, tipografías **Bricolage Grotesque** y **Plus Jakarta Sans**.
- Siete pantallas: se agregó la **página pública** con consulta rápida sin cuenta.
- Triaje visual con mapa del cuerpo, medidor en vivo y señales de alarma.
- **Patrón detectado por zona:** 3 o más consultas de la misma mascota en la misma zona en
  30 días.
- El medidor muestra «Sin datos aún» cuando no hay nada marcado; nunca «Leve» por omisión.

En el acta de congelamiento el rediseño quedó como **mejora fuera del alcance comprometido**
(ME-01): se entrega, pero la aceptación se mide contra las seis pantallas del plan.

`frontend/css/tokens.css` es la única fuente de la paleta. Los nombres de los tokens no cambian,
solo sus valores.

### 5.8 Ramas, despliegue y convenciones

| Tema | Regla |
|---|---|
| Ramas | Ramas de trabajo → pull request hacia `develop`. `develop` → `main` para publicar |
| Producción | Vercel publica **desde `main`**. Hoy `main` sigue en el primer commit: **no hagas push a `main`** hasta fusionar `develop` (pendiente del entregable 14), o producción se reemplaza con código viejo. Mientras tanto se publica con `vercel deploy --prod` |
| Correcciones tras el congelamiento | Solo defectos, por pull request, registrados en el expediente, con las pruebas N1 a N3 en verde (acta, sección 5) |
| Nombres | `camelCase` en Firestore, JSON de la API y respuestas del modelo |
| Comentarios | **En español**, explicando el *por qué*. Los revisa la profesora |
| Commits | `tipo(area): descripción en imperativo`, **en español** |
| Coautoría | **No** se agregan líneas de atribución (`Co-Authored-By`, `Generated with…`) en commits ni en pull requests. Los commits del 21 al 28 oct quedaron en inglés y con esa línea; no se reescriben |
| Terminal | PowerShell 5.1 (ver trampas en la sección 9) |

---

## 6. Estructura de archivos

```
dr-woof/
├─ backend/                         API REST. Único componente que toca Firestore.
│  ├─ src/
│  │  ├─ index.js                   Arranque, CORS, montaje de rutas (app.listen; Vercel lo acepta)
│  │  ├─ config/                    firebase-admin y carga del .env
│  │  ├─ middleware/                auth (falla CERRADO) · error (nunca expone stack traces)
│  │  ├─ routes/                    health · auth · mascotas · consultas (+ /rapida)
│  │  └─ services/
│  │     ├─ validaciones.js         Revalidación del servidor
│  │     ├─ catalogos.js            Zonas, duraciones y señales: catálogos cerrados
│  │     ├─ mascotasService.js
│  │     ├─ consultasService.js     Orquesta una consulta
│  │     ├─ llmService.js           Salidas estructuradas + reintento + modo sin gasto
│  │     ├─ seguridadClinica.js     Lista dura de señales críticas
│  │     ├─ limiteConsultas.js      Topes por usuario, por IP y global
│  │     └─ serializacion.js        Agrega id, quita ownerId, fechas a ISO-8601
│  └─ test/                         Unitarias (npm test) e integración (npm run test:emulator)
│
├─ frontend/                        HTML, CSS y JS sin framework (ES modules)
│  ├─ index.html                    Página pública con consulta rápida
│  ├─ pages/                        registro · inicio · perfil · sintomas · resultado · historial
│  ├─ css/                          tokens · base · componentes · pantallas · animaciones
│  └─ js/                           20 módulos: api, auth, sesion, uno por pantalla, y apoyo
│                                   (triaje-datos, patrones, dictado, ilustraciones…)
│
├─ ia/
│  ├─ prompt.md                     Prompt de clasificación versionado (v2)
│  └─ clasificar.js                 Evaluador; --lote corre los 20 casos
│
├─ firebase/
│  ├─ firestore.rules               Deniega TODO acceso de cliente
│  └─ pruebas-reglas/               14 casos en emulador y 15 contra Firebase real
│
├─ docs/                            Plan, especificación de interfaz y entregables (ver README)
├─ diseno-claude/                   Maquetas antiguas (referencia, no se integran)
├─ scripts/configurar-firebase.ps1  Llena el .env sin exponer la llave
├─ vercel.json · .vercelignore      Despliegue
└─ README.md
```

---

## 7. Pruebas

| Suite | Casos | Última ejecución | Cómo correrla |
|---|---|---|---|
| Unitarias del backend | **36** | 28 oct | `cd backend; npm test` |
| Integración con emulador | 9 verificaciones | 28 oct | Incluida en el comando del emulador (sección 4) |
| Aislamiento de API | **11** | 28 oct | Incluida en el comando del emulador |
| Reglas de Firestore | **14** | 28 oct | Incluida en el comando del emulador |
| Reglas contra producción | **5** | 21 sep | `cd firebase\pruebas-reglas; node verificar-produccion.js` |
| Aislamiento contra producción | **10** | 21 sep | `node aislamiento-produccion.js` |
| Evaluación del modelo real | **20** casos | 28 oct | `node ia\clasificar.js --lote docs\sintomas-evaluacion.md` (gasta crédito) |

**70 verificaciones automatizadas sobre la versión entregada, 0 fallos.** Las de producción crean
usuarios temporales y **los borran al terminar**, incluso si fallan a la mitad.

**Lo que falta probar:** el frontend no tiene pruebas automatizadas propias, y no hay auditoría de
accesibilidad con herramienta. Ambas están registradas como limitaciones en el expediente.

---

## 8. Pendientes y próximos pasos

### Para terminar los manuales (entregable 12)

Lo que ya existe:

| Documento | Para quién | Estado |
|---|---|---|
| `docs/manual-usuario.md` | Dueño de la mascota | Texto completo, revisado contra el código real. **Sin capturas** |
| `README.md` | Quien instala o despliega | Al día al 28 oct |
| `docs/entrega-backend.md` | Quien mantiene la API | Completo, con la sección de despliegue |

Lo que falta:

1. **Capturas de pantalla reales** en el manual de usuario, tomadas de https://dr-woof.vercel.app,
   una por sección (consulta rápida, registro, perfil, triaje, resultado, historial). No usar las
   de `docs/interfaz/pantallas/`: son del diseño, no de la aplicación.
2. **Manual técnico consolidado**, si la profesora lo pide como documento aparte: hoy está
   repartido entre el README (instalación y despliegue), `docs/entrega-backend.md` (API) y el
   plan (contratos).
3. **Formato de entrega** (PDF, Word o liga al repositorio): depende de lo que pida la profesora
   para el PIA.

Reglas para editarlos: español, formato formal y estructurado; no cambiar comportamiento descrito
sin comprobarlo en la aplicación.

### Calendario hasta la demostración

| Cuándo | Pendiente | Quién |
|---|---|---|
| Jue 29 oct | Preguntar a la profesora el formato del PIA y la duración de la presentación | Diego |
| Jue 29 oct | Plantillas de correo de Firebase en español (Authentication → Templates) | Diego |
| Vie 30 oct | Fusionar `develop` en `main` (deja producción conectada al repositorio) | Diego |
| Vie 30 oct | Repetir las 15 pruebas contra Firebase real y anotarlas en el expediente | Diego |
| Vie 30 oct | Firmas del acta y del expediente; reparto de quién presenta | Equipo |
| Vie 30 oct | Terminar los manuales y armar el paquete del PIA | Equipo |
| Sáb 31 oct | Ensayo cronometrado, video de respaldo, diapositivas en PDF y PPTX | Equipo |
| Dom 1 nov | Presentación; lista previa en la sección 4 de `docs/guion-demo.md` | Equipo |

### Datos de la demostración

- Cuenta de demostración: la de Diego. La mascota **Veno** tiene 4 consultas en Abdomen, así que
  aparece «Veno: 4 consultas en Abdomen en 30 días».
- Diapositivas: artifact privado de Diego, «Dr. Woof · Presentación final».

---

## 9. Trampas encontradas, para no repetirlas

| Trampa | Qué pasa | Cómo se evita |
|---|---|---|
| **El atributo `hidden` no oculta nada** | Cualquier regla de clase con `display` le gana a la del navegador | Resuelto con `[hidden] { display: none !important }` en `base.css`. No lo quites |
| **Las rutas protegidas devuelven 401, no 501** | El middleware de autenticación corre antes que el de «no implementado» | Para distinguir un 401 real se pregunta si hay sesión iniciada |
| **La sesión no se conecta sola** | Si ninguna pantalla importa `auth.js`, `api.js` nunca manda el token | Toda pantalla importa `sesion.js` y **espera** a que Firebase restaure la sesión |
| **El `Timestamp` de Firestore se rompe en JSON** | Se convierte en `{"_seconds":...}` | `creadoEn` se serializa como cadena ISO-8601 |
| **`FIREBASE_PRIVATE_KEY` con `\n` literales** | `firebase-admin` falla con un error de PEM poco útil | `.replace(/\\n/g, '\n')` al leerla |
| **PowerShell 5.1 destroza los acentos** | `Get-Content` + `Set-Content` produce mojibake (`Â·`) | Editar con herramientas de edición, no con pipelines |
| **PowerShell 5.1 rompe mensajes con comillas** | `git commit -m` o `gh pr create --body` con comillas dobles parte el texto en argumentos | Escribir el mensaje en un archivo y usar `git commit -F` / `gh pr create --body-file` |
| **El emulador de Firestore exige JDK 21+** | Arranca y se muere con un mensaje sobre Java | Apuntar `JAVA_HOME` al Temurin 21 solo para el emulador |
| **`vercel link` conecta GitHub solo** | Además de enlazar el proyecto, conecta el repositorio con `main` como rama de producción | Ver 5.8: no hacer push a `main` hasta fusionar `develop` |
| **El servicio Express de Vercel pide `entrypoint`** | La compilación falla con «must specify an entrypoint» | `"entrypoint": "src/index.js"` en `vercel.json` |
| **`vercel env add … preview` pide una rama** | Sin tercer argumento la CLI se detiene | Pasar `""` como rama, desde `cmd /c` porque PowerShell 5.1 descarta argumentos vacíos |
| **Valores que empiezan con `-`** | La llave privada (`-----BEGIN…`) se lee como opción | Usar `--value=<valor>` con el signo igual |
| **Variables del emulador en producción** | `FIRESTORE_EMULATOR_HOST` haría que producción buscara un emulador | Nunca se suben a Vercel; solo viven en el `.env` local |

---

## 10. Cómo se trabajó

Hasta el 21 de octubre trabajaron dos agentes en paralelo (Codex y Claude Code), en worktrees
separados, con la frontera por carpeta. Desde el 21 de octubre **Codex ya no participa** y Claude
Code trabaja en todo el repositorio. Lo que se mantuvo constante:

- **`tokens.css` y `componentes.css` tienen un solo dueño.**
- **El plan es contrato.** Si algo no está definido ahí, se pregunta a Diego.
- **Nadie marca como verificado algo que no ejecutó.** Cada número de este documento sale de una
  ejecución real con su fecha.

El 28 de octubre se usaron subagentes para redactar en paralelo el acta, el documento del backend
y el guion de la demostración; cada uno escribió solo archivos nuevos en `docs/` y Claude Code
revisó e integró el resultado.

---

*Para el detalle completo de contratos, tareas y riesgos, ver `docs/PLAN-DrWoof-21sep.md`.*
