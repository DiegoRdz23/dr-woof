# Dr. Woof — Plan de trabajo para Claude Code

**Proyecto:** plataforma web de orientación veterinaria asistida por IA
**Equipo C · FIME UANL · Administración de Proyectos de Software · Grupo 006**
**Fecha del plan:** 20 de septiembre de 2026 · **Sesión objetivo:** lunes 21 de septiembre de 2026
**Versión del plan:** v1.2 (21 sep 2026) · **Entorno de trabajo:** Windows con PowerShell

> **Cambios de la v1.1 respecto de la v1.0.** Se corrigieron cuatro inconsistencias entre contratos
> (CORS, campos de `consultas`, convención de nombres, ruta `/api/me`), se agregó el flujo explícito
> de registro (6.2.1), la red de seguridad clínica y el reintento del modelo (6.5), el control de
> consumo de la API (6.6), y una sección de riesgos con disparadores y plan B (sección 11). T0 se
> resecuenció y T5 se partió en T5a y T5b.

---

## 1. Cómo usar este archivo

Este plan se deriva de la lista de entregables del proyecto. La documentación ya está entregada; lo
que falta es **todo el código**. El objetivo de la sesión del 21 de septiembre es levantar el
esqueleto funcional que desbloquea a las cuatro áreas técnicas.

Reglas para el asistente:

1. No inventar alcance: solo lo que está en la sección 7 (tareas) de este archivo.
2. Respetar los contratos de la sección 6. Si algo no está definido ahí, preguntar antes de decidir.
3. Trabajar rama por rama y commit por commit según la sección 5.
4. Al terminar cada tarea, verificar su criterio de aceptación antes de pasar a la siguiente.
5. Nunca subir `.env`, llaves de servicio de Firebase ni llaves de la API del modelo.
6. La red de seguridad clínica de la sección 6.5 no se omite ni se «deja para después»: va desde la
   primera versión del servicio de consultas.
7. Todo lo que valide el navegador se valida otra vez en el servidor (ver 6.2).

---

## 2. Estado de los entregables

Los quince entregables comprometidos con el cliente, con su estado al 20 de septiembre de 2026.

| # | Entregable | Fecha comprometida | Estado |
|---|---|---|---|
| 1 | Acta constitutiva del proyecto (v2.1) | 28 ago 2026 | Concluido |
| 2 | Carta patrocinadora firmada (rev. 3) | 30 ago 2026 | Concluido |
| 3 | Especificación de requisitos y casos de uso | 8 sep 2026 | Concluido |
| 4 | Arquitectura del sistema y modelo de datos | 13 sep 2026 | Concluido |
| 5 | Diseño UX/UI de las seis interfaces | 13 sep 2026 | Concluido |
| 6 | Base de datos operativa con reglas de seguridad | 25 sep 2026 | **Pendiente — arranca hoy** |
| 7 | Servicios de backend (API) | 5 oct 2026 | **Pendiente — arranca hoy** |
| 8 | Interfaz web de seis pantallas | 7 oct 2026 | **Pendiente — arranca hoy** |
| 9 | Motor de orientación asistida por IA | 13 oct 2026 | **Pendiente — arranca hoy** |
| 10 | Prototipo integrado v1 | 18 oct 2026 | Pendiente |
| 11 | Acta de congelamiento del alcance | 19 oct 2026 | Pendiente |
| 12 | Documentación técnica y manuales | 23 oct 2026 | Pendiente |
| 13 | Expediente de pruebas y aceptación | 26 oct 2026 | Pendiente |
| 14 | Entrega digital del PIA | 27 oct 2026 | Pendiente |
| 15 | Presentación y demostración final | 1 nov 2026 | Pendiente |

Documentos de gestión ya entregados y vigentes: acta constitutiva v2.1, carta sponsor rev. 3, EDT,
cronograma con diagrama de Gantt, ruta crítica y costos v2.0, asignación de planes de gestión v1.1,
deck de funciones del equipo y esta lista de entregables.

---

## 3. Objetivo de la sesión del 21 de septiembre

Terminar el día con un **esqueleto funcional end-to-end**, aunque todavía sin lógica de negocio
completa:

- Repositorio creado, con los ocho integrantes dentro y la estructura de carpetas definitiva.
- Servidor Express corriendo en local y respondiendo `GET /api/health`.
- Firebase operativo: Firestore con sus tres colecciones y Firebase Auth con correo y contraseña.
- Frontend con las seis pantallas navegables y una llamada real al servidor.
- Script de IA que clasifica un síntoma de prueba y devuelve JSON válido.

Esto cubre las actividades **J**, **K**, **M** y **R** de la red y deja iniciadas **O**, **P** y **L**.

---

## 4. Stack y decisiones técnicas

| Capa | Tecnología | Responsable |
|---|---|---|
| Frontend | HTML, CSS y JavaScript sin framework (ES modules) | Diego Rodríguez |
| Backend | Node.js 20 + Express | José F. Arturo Arizpe |
| Backend de apoyo | Servicios de mascotas e historial, variables de entorno | Bernardo Gutiérrez |
| Base de datos | Firebase Firestore + Firebase Auth | Daniel González |
| IA | API de un modelo de lenguaje con salida JSON | Ana Clara Rocha |
| Calidad | Casos de prueba y bitácoras | Alan Ochoa |
| UX | Guía de estilo y recursos gráficos | Roberto Cruz |
| Coordinación | Tablero, ramas y revisión | Mario Yahir Martínez |

**Decisión de arquitectura — CERRADA.** El frontend se autentica con el SDK cliente de Firebase Auth
y envía el `idToken` al backend; **Firestore se lee y se escribe únicamente desde el backend** con
`firebase-admin`. Las reglas de seguridad de Firestore bloquean el acceso directo desde el navegador
y se prueban con el emulador. El aislamiento por usuario se refuerza en el backend filtrando siempre
por el `uid` del token verificado.

Esta decisión **no se debate en la junta de arranque; se comunica**. T1, T2 y T3 se construyen encima
de ella y reabrirla el día 21 obliga a rehacer las tres. Si alguien quiere cambiarla, se levanta como
solicitud de cambio formal después del esqueleto, no antes.

**Servido del frontend.** El frontend es HTML plano sin bundler. Se sirve con la extensión *Live
Server* de VS Code en `http://127.0.0.1:5500`. **No se abre con `file://`**: ese origen se reporta
como `null` y CORS lo rechaza siempre, lo que rompería el criterio de aceptación de la sección 8.

---

## 5. Repositorio y convenciones

```
dr-woof/
├─ backend/
│  ├─ src/
│  │  ├─ index.js              # arranque de Express
│  │  ├─ config/firebase.js    # inicialización de firebase-admin
│  │  ├─ middleware/auth.js    # verifica el idToken y coloca req.uid
│  │  ├─ middleware/error.js   # manejador central de errores
│  │  ├─ routes/               # health.js, auth.js, mascotas.js, consultas.js
│  │  └─ services/             # mascotasService.js, consultasService.js, llmService.js
│  ├─ .env.example
│  └─ package.json
├─ frontend/
│  ├─ index.html               # inicio
│  ├─ pages/                   # registro.html, perfil.html, sintomas.html, resultado.html, historial.html
│  ├─ css/                     # tokens.css, base.css, componentes.css
│  ├─ js/                      # api.js, auth.js, validaciones.js, y un archivo por pantalla
│  └─ assets/
├─ ia/
│  ├─ prompt.md                # prompt de clasificación versionado
│  └─ clasificar.js            # script de prueba del modelo
├─ firebase/
│  ├─ firestore.rules
│  └─ pruebas-reglas/
├─ docs/                       # guía de estilo, diagramas, bitácoras de prueba
└─ README.md
```

**Ramas:** `main` (estable) y `develop` (integración). Cada tarea se trabaja en
`feat/<area>-<tarea>`, por ejemplo `feat/frontend-base` o `feat/backend-entorno`, y se integra a
`develop` mediante pull request con un revisor.

**Commits:** `tipo(area): descripción en imperativo`. Tipos: `feat`, `fix`, `docs`, `test`, `chore`.
Ejemplo: `feat(backend): agregar ruta de salud y manejador de errores`.

**Variables de entorno** (`backend/.env`, nunca en el repositorio):

```
PORT=3000
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
LLM_API_KEY=
LLM_MODEL=
CORS_ORIGIN=http://127.0.0.1:5500
LLM_MAX_REINTENTOS=1
LLM_CONSULTAS_POR_HORA=20
```

`FIREBASE_PRIVATE_KEY` se guarda entre comillas dobles y con los saltos de línea escapados como
`\n`; al leerla hay que hacer `.replace(/\\n/g, '\n')` o `firebase-admin` falla con un error de
formato PEM que no dice nada útil.

Arranque en PowerShell:

```powershell
git clone <url-del-repo> dr-woof
cd dr-woof\backend
npm install
Copy-Item .env.example .env
npm run dev
```

Frontend, en una segunda terminal: abrir la carpeta `frontend\` en VS Code y arrancar *Live Server*
(clic derecho sobre `index.html` → «Open with Live Server»). Debe quedar en `http://127.0.0.1:5500`.

---

## 6. Contratos

### 6.1 Modelo de datos (Firestore)

```
usuarios/{uid}          { nombre, email, creadoEn }
mascotas/{mascotaId}    { ownerId, nombre, especie, raza, edadMeses, antecedentes, creadoEn }
consultas/{consultaId}  { ownerId, mascotaId, sintomas, urgencia, orientacion,
                          justificacion, senalesAlarma, aviso, modelo,
                          urgenciaForzada, creadoEn }
```

> **Actualizado el 21 de octubre de 2026.** `consultas` guarda además `zonas`, `duracion`,
> `senales`, `factores` y `recomendaciones`. Ver la sección 6.8.

`ownerId` siempre es el `uid` del dueño. Ningún documento se lee ni se escribe sin filtrar por él.

**Convención de nombres:** todos los campos en `camelCase`, sin excepción — tanto en Firestore como
en el JSON de la API y en el del modelo de lenguaje.

`senalesAlarma` y `aviso` se guardan porque la pantalla de Resultado (6.4, punto 4) debe poder
mostrarlos también cuando la consulta se relee desde el Historial. Si no se persisten, el historial
queda incompleto.

`urgenciaForzada` es booleano: vale `true` cuando la red de seguridad clínica de la sección 6.5
elevó la urgencia por encima de lo que clasificó el modelo. Sirve para auditar el motor en el
entregable 9.

`creadoEn` se escribe siempre con `FieldValue.serverTimestamp()`, nunca con la hora del cliente:
el historial se ordena por este campo y las computadoras del equipo no están sincronizadas.

### 6.2 API REST

| Método | Ruta | Cuerpo / parámetros | Respuesta |
|---|---|---|---|
| GET | `/api/health` | — | `{ ok: true, version }` |
| POST | `/api/auth/register` | `{ email, password, nombre }` | `{ uid }` y crea `usuarios/{uid}` |
| GET | `/api/auth/me` | token | `{ uid, nombre, email }` |
| GET | `/api/mascotas` | token | `{ mascotas: [] }` del usuario |
| POST | `/api/mascotas` | `{ nombre, especie, raza, edadMeses, antecedentes }` | `{ id }` |
| GET | `/api/mascotas/:id` | token | mascota o `404` |
| POST | `/api/consultas` | `{ mascotaId, sintomas }` | consulta con la orientación del modelo |
| GET | `/api/consultas?mascotaId=` | token | `{ consultas: [] }` |

> **Actualizado el 21 de octubre de 2026.** Se agregaron `PUT /api/mascotas/:id` y
> `POST /api/consultas/rapida`, y `POST /api/consultas` acepta campos nuevos. Ver la sección 6.8.

Autenticación: encabezado `Authorization: Bearer <idToken>`. Sin token o con token vencido: `401`.
Recurso de otro usuario: `404`, nunca `403` con datos.

Formato de error uniforme: `{ error: { codigo, mensaje } }`. El `mensaje` va en español y es apto
para mostrarse al usuario tal cual; el detalle técnico se registra en el servidor, nunca se devuelve.

**Catálogo de códigos de error.** Cerrado: si se necesita uno nuevo, se agrega aquí primero.

| Código | HTTP | Cuándo |
|---|---|---|
| `NO_AUTENTICADO` | 401 | Falta el encabezado `Authorization` o el token no es válido |
| `TOKEN_VENCIDO` | 401 | El `idToken` expiró; el frontend debe refrescarlo y reintentar una vez |
| `DATOS_INVALIDOS` | 400 | El cuerpo no pasó la validación del servidor |
| `NO_ENCONTRADO` | 404 | El recurso no existe **o** es de otro usuario |
| `LIMITE_EXCEDIDO` | 429 | Se superó el tope de consultas de la sección 6.6 |
| `IA_NO_DISPONIBLE` | 502 | El modelo falló o devolvió algo que no cumple el contrato 6.3 |
| `ERROR_INTERNO` | 500 | Cualquier otra cosa |

**La validación del servidor no es opcional.** `js/validaciones.js` (T4) valida en el navegador para
dar buena experiencia, pero el backend **vuelve a validar todo**: cualquiera puede llamar la API con
PowerShell y saltarse el formulario. Reglas mínimas en el servidor: `email` con formato válido,
`password` de 8 caracteres o más, `nombre` de 2 a 60 caracteres, `sintomas` de 20 a 1000 caracteres,
`edadMeses` entero entre 0 y 360, `especie` dentro de `{perro, gato, otro}`.

#### 6.2.1 Flujo de registro e inicio de sesión

Hay dos SDK de Firebase en juego y es la parte donde más fácil se desalinea el equipo. El reparto es:

1. **Registro.** El frontend hace `POST /api/auth/register` con `{ email, password, nombre }`. El
   backend crea el usuario con `admin.auth().createUser()` y, en la misma operación, el documento
   `usuarios/{uid}`. Devuelve `{ uid }` — **nunca** un token.
2. **Inicio de sesión.** Inmediatamente después, el frontend llama
   `signInWithEmailAndPassword(auth, email, password)` del **SDK cliente**. De ahí sale el `idToken`.
3. **Llamadas posteriores.** `js/api.js` obtiene el token con `await auth.currentUser.getIdToken()`
   antes de cada petición y lo manda en `Authorization: Bearer <idToken>`. No se cachea el token a
   mano: el SDK ya lo refresca solo.
4. **Cierre de sesión.** `signOut(auth)` del SDK cliente. El backend no guarda sesión: es sin estado.

La contraseña viaja al backend **solo** en el paso 1 y no se guarda ni se registra en ningún log.

El frontend necesita la configuración pública de Firebase (`apiKey`, `authDomain`, `projectId`) en
`frontend/js/firebase-config.js`. **Esa configuración es pública y sí va en el repositorio** — no es
un secreto, es un identificador de proyecto. Lo que nunca se sube es la llave de servicio del backend
(`FIREBASE_PRIVATE_KEY`). Daniel entrega ambas por separado y deja claro cuál es cuál.

### 6.3 Contrato del modelo de lenguaje

> **Actualizado el 21 de octubre de 2026.** La salida del modelo agrega `factores` y
> `recomendaciones` (prompt v2). Lo de esta sección sigue vigente; la sección 6.8 dice qué se suma.

El servicio de IA debe devolver **solo** este JSON, sin texto adicional:

```json
{
  "urgencia": "leve | moderado | urgente",
  "orientacion": "qué puede hacer el dueño ahora",
  "justificacion": "por qué se clasificó así",
  "senalesAlarma": ["señal 1", "señal 2"],
  "aviso": "Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario."
}
```

**Validación del backend.** Una respuesta se acepta solo si cumple **todo** lo siguiente:

- Es JSON válido.
- `urgencia` existe y es exactamente `leve`, `moderado` o `urgente` (minúsculas, sin acentos).
- `orientacion` y `justificacion` son cadenas no vacías.
- `senalesAlarma` es un arreglo de cadenas (puede venir vacío).
- `aviso` está presente. Si falta o fue alterado, el backend lo **sobrescribe** con el texto oficial:
  no se depende del modelo para que el aviso legal aparezca.

**Reintento (obligatorio, no opcional).** Si la validación falla, el backend reintenta **una sola
vez** (`LLM_MAX_REINTENTOS`), reenviando el mismo prompt más un mensaje que dice qué regla se
incumplió y repite el esquema exigido. Si el segundo intento también falla, responde `502` con
`IA_NO_DISPONIBLE`.

> Esto no es un adorno. El entregable 9 exige **más del 90 % de respuestas válidas** al 13 de
> octubre. Un solo intento, por bien redactado que esté el prompt, no llega ahí de forma estable;
> con un reintento que reporta el error concreto, sí. Es la diferencia entre cumplir y no cumplir.

El backend **nunca** muestra texto crudo del modelo al usuario, ni siquiera en el mensaje de error.

**Registro de llamadas.** Cada llamada al modelo se registra en `docs/bitacora-ia.md` (o en consola
con formato fijo) con: fecha, modelo, si fue válida al primer intento, si hubo reintento y si la red
de seguridad de 6.5 elevó la urgencia. De aquí sale el porcentaje que se reporta en el entregable 9;
sin registro, ese número se inventa el día de la entrega.

### 6.4 Las seis pantallas

1. **Registro e inicio de sesión** — correo, contraseña y nombre; validación de formato y longitud.
2. **Perfil de mascota** — alta y listado de mascotas del usuario.
3. **Síntomas** — selección de mascota y descripción en lenguaje natural (mínimo 20 caracteres).
4. **Resultado** — nivel de urgencia con color, orientación, señales de alarma y aviso de
   responsabilidad siempre visible.
5. **Historial** — consultas por mascota, ordenadas de la más reciente a la más antigua.
6. **Inicio** — resumen: mascotas registradas, última consulta y acceso rápido a síntomas.

Todas deben funcionar en celular y en computadora, con los tokens de color y tipografía de la guía
de estilo de UX (`docs/guia-de-estilo.md`).

**El color nunca es el único indicador de urgencia.** Cada nivel se muestra con color *y* con texto
*y* con un ícono distinto. Un usuario con daltonismo (alrededor del 8 % de los hombres) no debe
depender del color para saber si el caso es urgente:

| Urgencia | Color (token) | Texto visible | Ícono |
|---|---|---|---|
| `leve` | `--color-leve` (verde) | «Atención en casa» | ● |
| `moderado` | `--color-moderado` (ámbar) | «Consultar pronto» | ▲ |
| `urgente` | `--color-urgente` (rojo) | «Atención veterinaria inmediata» | ■ |

El aviso de responsabilidad va **siempre visible sin necesidad de desplazarse** en la pantalla de
Resultado, no al pie de la página.

### 6.5 Red de seguridad clínica

El nivel de urgencia **no lo decide el modelo solo**. Antes de responder, el backend revisa la
descripción de síntomas contra una lista fija de señales críticas en `backend/src/services/`:

```
convulsion / convulsiones / ataque         sangrado / hemorragia / sangre
no respira / dificultad para respirar      envenenamiento / veneno / intoxicacion
atropellado / atropello / golpe fuerte     no reacciona / inconsciente / desmayo
vientre hinchado / abdomen duro            no puede orinar
chocolate / uvas / xilitol / cebolla       parto / no puede parir
```

Si aparece cualquiera de estas señales y el modelo clasificó `leve` o `moderado`, el backend
**eleva la urgencia a `urgente`** y marca `urgenciaForzada: true` en el documento. La orientación
del modelo se conserva, pero encabezada por la indicación de acudir a un veterinario de inmediato.

La lista se compara sobre el texto normalizado: minúsculas y sin acentos, para que «convulsión» y
«convulsion» den lo mismo.

> **Por qué.** Esto es una plataforma de orientación veterinaria: clasificar «leve» una intoxicación
> por chocolate tiene consecuencias reales para un animal. El aviso de responsabilidad protege al
> equipo en lo legal, pero no protege a la mascota. La regla dura solo puede equivocarse hacia el
> lado seguro: a lo mucho manda a alguien al veterinario sin necesidad.

La lista la validan Ana y Alan con las veinte descripciones de T8 y queda versionada en
`docs/senales-criticas.md` con la fecha de última revisión.

### 6.6 Control de consumo de la API del modelo

La llave del modelo es una sola y la pagan entre todos. Un bucle mal escrito en desarrollo puede
agotar el crédito y tumbar el entregable 9.

- **Tope por usuario:** `LLM_CONSULTAS_POR_HORA` (20 por defecto) llamadas por `uid` por hora.
  Al excederlo: `429` con `LIMITE_EXCEDIDO`. Contador en memoria basta para el prototipo.
- **Tope de entrada:** `sintomas` se corta a 1000 caracteres antes de mandarse al modelo.
- **Modo sin gasto:** si `LLM_API_KEY` está vacía, `llmService.js` devuelve una respuesta simulada
  fija que cumple el contrato 6.3. Así el frontend y las pruebas de integración corren sin quemar
  crédito, y el equipo no queda bloqueado si la llave se retrasa.

### 6.7 Aclaraciones del contrato (v1.2 — 21 sep 2026)

Tres puntos que la v1.1 dejó abiertos y que bloqueaban al backend. **Quedan cerrados.**

#### 6.7.1 Proveedor y modelo de IA

| Concepto | Decisión |
|---|---|
| SDK | `@anthropic-ai/sdk` (oficial, compatible con Node 22 y ES modules) |
| Modelo | El de `LLM_MODEL`. Por omisión: **`claude-haiku-4-5`** |
| Llave | `LLM_API_KEY` del `.env`, pasada explícitamente al construir el cliente |
| Dependencias nuevas | `@anthropic-ai/sdk` y `zod` |

**El cambio importante: salidas estructuradas.** No se le pide el JSON al modelo en el prompt y
se cruzan los dedos. Se usa `client.messages.parse()` con `output_config.format`, que **obliga a la
API a responder conforme al esquema**:

```js
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

const EsquemaOrientacion = z.object({
  urgencia: z.enum(['leve', 'moderado', 'urgente']),
  orientacion: z.string(),
  justificacion: z.string(),
  senalesAlarma: z.array(z.string()),
});

const cliente = new Anthropic({ apiKey: process.env.LLM_API_KEY });

const respuesta = await cliente.messages.parse({
  model: process.env.LLM_MODEL || 'claude-haiku-4-5',
  max_tokens: 2000,
  system: PROMPT_DE_CLASIFICACION,       // ia/prompt.md
  messages: [{ role: 'user', content: sintomas }],
  output_config: { format: zodOutputFormat(EsquemaOrientacion) },
});

// parsed_output es null si el análisis falló: hay que comprobarlo, no asumirlo.
const datos = respuesta.parsed_output;
```

> **Por qué cambia el proyecto.** El entregable 9 exige más del 90 % de respuestas válidas al 13 de
> octubre. Con esto, la validez del JSON deja de depender de la redacción del prompt y pasa a
> garantizarla la API. El reintento de la sección 6.3 **se queda** como red de seguridad para fallos
> de red y rechazos del modelo, pero ya no es lo que sostiene el número.

Notas de implementación:

- `aviso` **no va en el esquema**: lo escribe el backend (6.3, punto 5). No se le pide al modelo un
  texto legal que debe ser idéntico siempre.
- `parsed_output` puede venir `null`. Si viene null, es un fallo de validación: aplica el reintento
  y, si insiste, `502 IA_NO_DISPONIBLE`.
- Revisar `stop_reason` antes de leer el contenido. Si es `refusal`, tratarlo como `502`.
- El `max_tokens` de 2000 alcanza de sobra para esta respuesta y acota el gasto.

**Costo, para decidir con números.** Una consulta gasta aproximadamente 500 tokens de entrada y 300
de salida:

| Modelo | Entrada / salida por millón | Costo por consulta | 200 consultas de prueba |
|---|---|---|---|
| **`claude-haiku-4-5`** (elegido) | $1 / $5 | ~$0.002 | ~$0.40 |
| `claude-opus-5` | $5 / $25 | ~$0.010 | ~$2.00 |

**Decisión (Diego, 21 sep 2026): `claude-haiku-4-5`.** Es un proyecto escolar con crédito limitado
y el margen alcanza de sobra para las pruebas del entregable 9.

Cambiar de modelo es editar `LLM_MODEL` en el `.env`; **no se toca una línea de código**.

> **Criterio para reconsiderar.** Si al 6 de octubre la bitácora de IA muestra que Haiku se queda
> por debajo del 85 % de clasificaciones correctas contra el conjunto de veinte síntomas de T8
> —o si falla en casos de urgencia real—, se sube a `claude-opus-5` para el entregable 9. La
> diferencia son menos de dos dólares y el criterio es la seguridad de la clasificación, no el
> costo. Esto es el disparador del riesgo R2; queda anotado ahí también.

**Nota de implementación para Haiku 4.5:** a diferencia de los modelos Opus y Sonnet actuales,
Haiku 4.5 no usa razonamiento adaptativo. Para este clasificador **se omite el parámetro `thinking`
por completo** — la tarea no lo necesita y agregarlo solo encarece la llamada.

#### 6.7.2 Todos los objetos devueltos incluyen `id`

**Sí, siempre.** Firestore no guarda el id dentro del documento, así que el backend lo agrega de
forma explícita al construir la respuesta. Sin esto, el frontend no puede enlazar a una mascota ni
mandar `mascotaId` en una consulta.

| Ruta | Forma exacta de la respuesta |
|---|---|
| `GET /api/mascotas` | `{ mascotas: [ { id, nombre, especie, raza, edadMeses, antecedentes, creadoEn }, ... ] }` |
| `GET /api/mascotas/:id` | El objeto directo: `{ id, nombre, especie, raza, edadMeses, antecedentes, creadoEn }` |
| `POST /api/mascotas` | `{ id }` |
| `POST /api/consultas` | `{ id, mascotaId, sintomas, urgencia, orientacion, justificacion, senalesAlarma, aviso, modelo, urgenciaForzada, creadoEn }` |
| `GET /api/consultas` | `{ consultas: [ { …lo mismo que arriba }, ... ] }` |

Dos reglas que acompañan:

- **`ownerId` NO se devuelve.** Siempre es el `uid` de quien pregunta, así que no aporta nada y
  ensucia la respuesta.
- **`creadoEn` se serializa como cadena ISO-8601** (`"2026-09-21T03:14:00.000Z"`), no como el
  objeto `Timestamp` de Firestore. Ese objeto se convierte en `{"_seconds":...}` al pasar por JSON
  y el frontend no puede ordenarlo ni mostrarlo. Conversión: `doc.creadoEn.toDate().toISOString()`.

#### 6.7.3 `raza` y `antecedentes` son opcionales

**Ninguno de los dos es obligatorio.**

| Campo | Obligatorio | Longitud | Valor si no se envía |
|---|---|---|---|
| `nombre` | Sí | 1 a 60 | — |
| `especie` | Sí | `perro`, `gato` u `otro` | — |
| `raza` | **No** | 0 a 60 | `""` |
| `edadMeses` | **No** | entero 0 a 360 | `null` |
| `antecedentes` | **No** | 0 a 500 | `""` |

> **Por qué opcionales.** Una parte grande de las mascotas en México son rescatadas: su dueño no
> sabe la raza ni la edad, y muchas veces tampoco los antecedentes médicos. Volverlos obligatorios
> deja fuera del producto justo a esos usuarios, y el modelo clasifica bien sin esos datos.

Se guardan como cadena vacía, **no como `null` ni ausentes**, para que el frontend no tenga que
comprobar tres formas distintas del mismo campo. `edadMeses` sí es `null` porque es numérico.

### 6.8 Contrato v2 (21 oct 2026)

Cambios que pide la especificación de interfaz del 21 de octubre
(`docs/interfaz/DrWoof-Interfaz.md`). **Solo se agregan campos**: nada de lo anterior se quita, y
las consultas guardadas con el contrato v1 se siguen leyendo.

#### 6.8.1 Rutas nuevas y cambiadas

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| PUT | `/api/mascotas/:id` | `{ nombre, especie, raza, edadMeses, antecedentes }` | la mascota actualizada, o `404` si es de otro usuario |
| POST | `/api/consultas` | `{ mascotaId, sintomas, zonas?, duracion?, senales? }` | consulta (forma de 6.8.3) |
| POST | `/api/consultas/rapida` | `{ sintomas, zonas?, duracion?, senales?, especie?, etapa? }` | consulta con `id` y `mascotaId` en `null` |

`PUT` aplica las mismas reglas que el alta (6.7.3) y nunca toma `ownerId` ni `creadoEn` del cuerpo.

`/api/consultas/rapida` es **pública** (sin token) y **no guarda nada**: es la consulta rápida sin
cuenta de la página pública. Para proteger el crédito del proveedor de IA tiene dos topes por hora:

| Variable | Por omisión | Qué limita |
|---|---|---|
| `LLM_RAPIDAS_POR_IP_HORA` | 5 | consultas rápidas por dirección IP |
| `LLM_RAPIDAS_GLOBAL_HORA` | 100 | consultas rápidas de todas las IPs juntas |

Al desplegar detrás de un proxy hay que poner `TRUST_PROXY=1`; si no, todas las peticiones parecen
venir de la misma IP. CORS ahora permite también `PUT`.

#### 6.8.2 Catálogos cerrados

El backend rechaza con `DATOS_INVALIDOS` cualquier valor fuera de estas listas
(`backend/src/services/catalogos.js`, igual que `frontend/js/triaje-datos.js`):

| Campo | Valores |
|---|---|
| `zonas` (lista, opcional) | `cabeza`, `ojos`, `pecho`, `abdomen`, `patas`, `piel` |
| `senales` (lista, opcional) | `resp`, `conv`, `sang`, `toxi`, `abd` |
| `duracion` (opcional) | `hoy`, `1-3`, `mas-3` |
| `etapa` (opcional, solo rápida) | `cachorro`, `adulto`, `senior` |

#### 6.8.3 Salida del modelo y forma pública de la consulta

El modelo devuelve, además de lo de 6.3:

```json
{
  "factores": [
    { "nombre": "Vómito repetido", "efecto": "eleva" },
    { "nombre": "Sin señales de alarma", "efecto": "reduce" }
  ],
  "recomendaciones": {
    "proximas24h": "Cuándo y cómo acudir al veterinario.",
    "siEmpeora": "Señales para acudir de inmediato."
  }
}
```

- `factores`: de 1 a 5, ordenados del que más influyó al que menos; `efecto` es `eleva` o `reduce`.
- `recomendaciones.proximas24h` y `recomendaciones.siEmpeora`: cadenas no vacías.
- `orientacion` se conserva y es el paso «Ahora» de la tarjeta «Qué hacer».
- Si no se cumple, aplica el mismo reintento de 6.3.

Forma pública de una consulta (orden de los campos incluido):

```
{ id, mascotaId, sintomas, zonas, duracion, senales, urgencia, orientacion, justificacion,
  factores, recomendaciones, senalesAlarma, aviso, modelo, urgenciaForzada, creadoEn }
```

Una consulta v1 sale con `zonas: []`, `duracion: null`, `senales: []`, `factores: []` y
`recomendaciones: { proximas24h: "", siEmpeora: "" }`.

#### 6.8.4 Red de seguridad clínica ampliada

Además de las palabras críticas de 6.5, **cualquier señal marcada en `senales` eleva a `urgente`**
y marca `urgenciaForzada: true`. El motivo se agrega como primer factor
(«Señal de alarma marcada: …») para que la tarjeta «¿Por qué?» explique el nivel.

#### 6.8.5 Decisiones de interfaz que afectan la lógica

- **Patrón detectado por zona**, no por síntoma: 3 o más consultas de la misma mascota en la misma
  zona en 30 días. Texto: «[Mascota]: 3 consultas en Abdomen en 30 días».
- **Medidor en vivo con estado «Sin datos aún»** cuando no hay zonas ni señales. Mostrar «Leve»
  ahí tranquilizaría a alguien sin motivo.

---

## 7. Tareas del 21 de septiembre

### Orden de la sesión

El riesgo más grande del día es que T0 depende de trámites externos que nadie del equipo controla
del todo. Por eso se separa en dos: **T0 se hace la noche del domingo 20**, y el lunes solo se
verifica. Las tareas que no necesitan credenciales (T1 y T4) arrancan en paralelo desde la primera
hora y no esperan a nadie.

```
Domingo 20, noche   T0  (Arturo, Daniel, Ana)         ← trámites, fuera de la sesión
Lunes 09:00–09:30   T0.1 verificación + junta corta   ← Mario comunica, no debate
Lunes 09:30 →       T1 (Arturo)   T4 (Diego)   T7 (Alan)   T8 (Roberto/Mario)   ← sin bloqueos
Lunes, al llegar la llave de Firebase   T2 (Bernardo) → T3 (Daniel)
Lunes, al llegar la llave del modelo    T6 (Ana)
Lunes, después de T4                    T5a → T5b (Diego, apoyo de Arturo)
```

### T0 · Preparación — **se hace el domingo 20 por la noche**

- [ ] Crear el repositorio `dr-woof` en GitHub, ramas `main` y `develop`, e invitar a los ocho integrantes. *(Arturo)*
- [ ] Proteger `main`: sin empujes directos, solo por pull request con un revisor. *(Arturo)*
- [ ] Subir a `develop` el `.gitignore` con `node_modules/`, `.env`, `*.log` y `serviceAccountKey.json` **antes que cualquier otra cosa**. *(Arturo)*
- [ ] Crear el proyecto de Firebase, activar Firestore en modo producción y Auth con correo y contraseña, y generar la llave de servicio. *(Daniel)*
- [ ] Repartir por separado la configuración **pública** del frontend y la llave **privada** del backend, dejando claro cuál es cuál (ver 6.2.1). *(Daniel)*
- [ ] Obtener la llave de la API del modelo de lenguaje; si aún no se junta la aportación, usar el nivel gratuito o crédito de prueba. *(Ana)*

**Aceptación:** los ocho integrantes pueden clonar el repositorio y tienen acceso a la consola de
Firebase **antes de que empiece la sesión del lunes**.

**Plan B si falta una llave el lunes a las 09:00:** T2, T3 y T6 se reprograman, pero la sesión
**no se detiene** — T1 arranca con `/api/health` y rutas en `501`, T4 y T5 avanzan completos, y T6
trabaja el prompt en seco usando el modo sin gasto de la sección 6.6. Nada de esto requiere
credenciales.

### T0.1 · Verificación y junta de arranque — lunes 09:00, 30 minutos *(Mario)*

- [ ] Cada integrante clona el repositorio y confirma que `git clone` funciona. Nadie dice «sí» sin haberlo corrido.
- [ ] Mario **comunica** la decisión de arquitectura de la sección 4. No se abre a debate (ver sección 4).
- [ ] Confirmar quién revisa los pull requests: Mario no puede ser el único revisor de ocho personas. Se nombran **dos revisores de respaldo**.
- [ ] Repartir las llaves y confirmar que nadie las pegó en el chat del equipo ni en el repositorio.

**Aceptación:** los ocho clonaron, la arquitectura está comunicada y hay tres revisores habilitados.

### T1 · Esqueleto del backend — actividad J *(Arturo)*

- [ ] `npm init`, instalar `express`, `cors`, `dotenv`, `firebase-admin`; script `dev` con `node --watch`.
- [ ] `src/index.js` con JSON, CORS restringido a `CORS_ORIGIN` y manejador central de errores.
- [ ] `GET /api/health` respondiendo `{ ok: true, version }`.
- [ ] Esqueletos de rutas de `auth`, `mascotas` y `consultas` que respondan `501` por ahora.
- [ ] `middleware/auth.js` que verifica el `idToken` con `firebase-admin` y coloca `req.uid`.
- [ ] `middleware/error.js` que traduce al catálogo de códigos de la sección 6.2 y **nunca** devuelve el stack trace al cliente.

**Aceptación:** `npm run dev` levanta el servidor y `GET /api/health` responde 200; las rutas protegidas responden 401 sin token; un error provocado a propósito devuelve `{ error: { codigo, mensaje } }` y no un stack trace.

**Verificación en PowerShell:**

```powershell
# debe responder 200 con { ok: true, version }
Invoke-RestMethod -Uri http://localhost:3000/api/health

# debe responder 401 con codigo NO_AUTENTICADO
try { Invoke-RestMethod -Uri http://localhost:3000/api/mascotas } catch { $_.Exception.Response.StatusCode }
```

### T2 · Variables de entorno y conexión a Firebase — actividad J *(Bernardo)*

- [ ] `.env.example` con las llaves de la sección 5 y `.env` en `.gitignore`.
- [ ] `config/firebase.js` inicializando `firebase-admin` con la llave de servicio.
- [ ] Script de verificación que escribe y lee un documento de prueba en Firestore.

**Aceptación:** el script escribe y lee sin error; ninguna credencial aparece en el repositorio.

### T3 · Colecciones y reglas de seguridad — actividades M y R *(Daniel)*

- [ ] Crear las colecciones `usuarios`, `mascotas` y `consultas` con un documento de ejemplo cada una.
- [x] Escribir `firebase/firestore.rules`: **denegar todo acceso del cliente**, a cualquier colección y a cualquier profundidad.

> **Corrección del 21 de septiembre.** La versión anterior de esta tarea pedía dos cosas
> incompatibles: «negar todo acceso directo del cliente» **y** «permitir leer el propio documento
> cuando `request.auth.uid == resource.data.ownerId`». No se puede a la vez. Manda la decisión de
> arquitectura de la sección 4, que está CERRADA: **el navegador no toca Firestore, ni siquiera
> para leer lo suyo**.
>
> Esto no le quita ninguna operación al backend: `firebase-admin` usa credenciales de cuenta de
> servicio y **se salta las reglas por completo**. Denegar todo solo cierra la puerta que da a la
> calle.
>
> Si alguien necesita lectura directa desde el cliente, eso reabre la sección 4 y se levanta como
> solicitud de cambio formal, no como un ajuste de una línea.
- [ ] Publicar las reglas y dejar preparado el emulador para las pruebas de aislamiento.

**Aceptación:** reglas publicadas; un intento de lectura desde el navegador con otro `uid` es rechazado.

### T4 · Base del frontend — actividad K *(Diego)*

- [ ] Estructura de carpetas de `frontend/` según la sección 5.
- [ ] `css/tokens.css` con los colores, tipografías y espaciados de la guía de estilo de UX.
- [ ] Componentes base: encabezado, botón, campo de formulario, tarjeta y aviso de responsabilidad.
- [ ] `js/api.js` con la URL base del backend, el envío del `Authorization` y el manejo de errores.
- [ ] `js/validaciones.js`: correo, contraseña de 8 caracteres o más, campos obligatorios y longitud mínima de síntomas.

**Aceptación:** la pantalla de inicio llama a `GET /api/health` y muestra el resultado; el formulario de registro valida sin enviar datos inválidos.

### T5a · Flujo principal maquetado — actividad P *(Diego, con apoyo de Arturo)*

Prioridad alta. Son las tres pantallas que sostienen la demostración del producto.

- [ ] Crear los seis archivos HTML con su estructura y la navegación entre ellos.
- [ ] Maquetar con los componentes base: **registro**, **síntomas** y **resultado**.
- [ ] Resultado muestra urgencia con color, texto e ícono (tabla de 6.4) y el aviso siempre visible.

**Aceptación:** se recorre registro → síntomas → resultado en celular y en computadora, con datos
simulados mientras el backend responde `501`.

### T5b · Pantallas restantes — actividad P *(Diego)*

Prioridad media. Si el día se acaba, estas tres pueden quedar como HTML navegable sin maquetar y se
terminan el martes sin poner en riesgo ningún entregable.

- [ ] Maquetar **perfil de mascota**, **historial** e **inicio**.
- [ ] Datos simulados en las tres.

**Aceptación:** las seis pantallas navegan entre sí.

> **Por qué se partió.** T4 y T5 juntos (tokens, cinco componentes, `api.js`, `validaciones.js` y
> seis pantallas maquetadas) no caben en una sesión para una sola persona. Partirlo hace visible qué
> se sacrifica si el día se cierra, en vez de que el recorte lo decida el cansancio a las 8 de la
> noche.

### T6 · Preparación del modelo de IA — actividad L *(Ana)*

- [ ] `ia/prompt.md` con el prompt de clasificación versionado (v1).
- [ ] `ia/clasificar.js` que llama a la API, valida el JSON contra el contrato 6.3 y registra el resultado.
- [ ] Implementar el **reintento único** de la sección 6.3, reenviando la regla incumplida.
- [ ] Implementar el **modo sin gasto** de 6.6 para poder trabajar sin llave.
- [ ] Probar con al menos diez descripciones de síntomas y anotar el porcentaje de respuestas válidas **al primer intento** y **después del reintento**, por separado.
- [ ] Con Alan, revisar la lista de señales críticas de 6.5 contra las veinte descripciones de T8.

**Aceptación:** diez de diez respuestas cumplen el contrato después del reintento, o queda
documentado el ajuste pendiente del prompt. Los dos porcentajes quedan anotados en
`docs/bitacora-ia.md` — son la línea base del entregable 9.

### T7 · Casos de prueba de aislamiento — actividad V *(Alan)*

- [ ] Escribir los casos: el usuario A intenta leer, modificar y borrar mascotas y consultas del usuario B.
- [ ] Agregar los casos de **validación en el servidor**: mandar a la API, sin pasar por el formulario, una contraseña de 3 caracteres, síntomas de 5 caracteres y una `edadMeses` negativa. Los tres deben devolver `400`.
- [ ] Agregar el caso de **límite de consumo**: 25 consultas seguidas del mismo usuario deben acabar en `429`.
- [ ] Preparar la plantilla de bitácora de defectos en `docs/`.

**Aceptación:** casos listos para ejecutarse en cuanto Daniel publique las reglas.

> **Por qué se amplió.** El entregable 13 (expediente de pruebas, 26 de octubre) no se arma en una
> noche. Cada caso escrito hoy es uno que no hay que inventar en octubre.

### T8 · Apoyo de UX y coordinación *(Roberto y Mario)*

- [ ] Entregar a Diego la guía de estilo y los recursos exportados en `docs/`.
- [ ] Marcar como concluidas en Trello las tarjetas A a I y N, y actualizar el tablero al cierre del día.
- [ ] Junto con Alan, redactar veinte descripciones de síntomas con urgencia esperada para las pruebas de IA.

**Aceptación:** guía de estilo en el repositorio, tablero al día y conjunto de síntomas disponible para Ana.

Los tokens de color que entrega Roberto deben incluir `--color-leve`, `--color-moderado` y
`--color-urgente` con contraste suficiente sobre el fondo (relación 4.5:1 o mejor), porque son los
que usa la tabla de urgencia de 6.4.

### T9 · Cierre del día — última hora *(Mario, con Arturo)*

Media hora al final, con todo el equipo presente. Sin esto, el lunes siguiente se pierde en
«a mí no me corre».

- [ ] `README.md` con los pasos exactos de arranque en PowerShell: backend, frontend y qué variables hace falta pedir.
- [ ] **Prueba en máquina limpia:** alguien que no haya tocado el código clona el repositorio desde cero y lo levanta siguiendo únicamente el README. Lo que falle se corrige hoy, no mañana.
- [ ] `git log -p | Select-String "PRIVATE KEY|api[_-]?key"` sobre `develop` para confirmar que ningún secreto entró al historial.
- [ ] Anotar en el tablero qué quedó incompleto y quién lo retoma el martes.

**Aceptación:** una persona ajena al código levantó el proyecto siguiendo solo el README, y la
búsqueda de secretos en el historial no arrojó nada.

> Si un secreto sí entró al historial: **no basta con borrarlo en un commit nuevo**. Hay que rotar
> la llave en la consola de Firebase o del proveedor del modelo. El historial de Git es público para
> todo el equipo y ya no se puede des-ver.

---

## 8. Definición de terminado de la sesión

**Mínimo irrenunciable** — si algo de esto falta, la sesión no se da por cerrada:

- [ ] Todo integrado en `develop` y el repositorio clona y corre en una máquina limpia siguiendo solo el README (T9).
- [ ] `GET /api/health` responde desde el frontend servido en `127.0.0.1:5500`, sin errores de CORS.
- [ ] Firestore y Auth operativos, con las reglas publicadas.
- [ ] El flujo registro → síntomas → resultado se recorre completo (T5a).
- [ ] Ningún secreto en el historial de Git, verificado con la búsqueda de T9.

**Deseable** — si falta, se retoma el martes sin poner en riesgo ninguna fecha comprometida:

- [ ] Las seis pantallas maquetadas, no solo navegables (T5b).
- [ ] El script de IA devuelve JSON válido en la mayoría de las pruebas, con los dos porcentajes anotados.
- [ ] Casos de prueba de aislamiento y validación escritos (T7).

---

## 9. Fuera de alcance de hoy

- Diseño visual definitivo de las pantallas, que se afina con la guía de estilo durante la actividad P.
- Historial con paginación, búsqueda o filtros.
- Cualquier función que no esté en el alcance del producto del acta constitutiva.

**Cambio respecto de la v1.0:** el despliegue **ya no se pospone a la fase de cierre**. Ver el
riesgo R3 de la sección 11 — se adelanta un despliegue de prueba al 7 de octubre. El despliegue
siempre rompe algo, y con un día de holgura no hay margen para descubrirlo el 1 de noviembre.

---

## 10. Próximas fechas comprometidas

| Fecha | Compromiso |
|---|---|
| 25 sep 2026 | Base de datos operativa con reglas probadas (entregable 6) |
| 5 oct 2026 | Servicios de backend probados (entregable 7) |
| 7 oct 2026 | Interfaz web de seis pantallas (entregable 8) |
| 7 oct 2026 | **Despliegue de prueba en Vercel/Render funcionando** (nuevo, ver R3) |
| 13 oct 2026 | Motor de orientación con IA validado, más del 90 % de respuestas válidas (entregable 9) |
| 18 oct 2026 | Prototipo integrado v1 (entregable 10) |
| 19 oct 2026 | Congelamiento del alcance (entregable 11) |

La ruta crítica conserva un solo día de margen frente al cierre del 2 de noviembre: cualquier
retraso en la cadena de IA o en el cierre se traduce en un incumplimiento de la entrega.

---

## 11. Riesgos con disparador y plan B

Un riesgo sin disparador no sirve: nadie sabe cuándo actuar y se descubre tarde. Cada uno tiene una
condición observable y una respuesta decidida **de antemano**, para no negociarla bajo presión.

| # | Riesgo | Disparador (condición observable) | Plan B | Dueño |
|---|---|---|---|---|
| **R1** | Las llaves de Firebase o del modelo no llegan a tiempo | Lunes 21, 09:00, sin llave en mano | T1, T4, T5 y el prompt de T6 avanzan sin credenciales usando el modo sin gasto (6.6). T2, T3 y T6 se recorren al martes. La sesión **no se cancela** | Mario |
| **R2** | El motor de IA no alcanza el 90 % de respuestas válidas | 6 oct: la bitácora de IA va por debajo del 80 % tras el reintento | Con salidas estructuradas (6.7.1) la validez del JSON ya la garantiza la API. Si lo que falla es la **calidad** de la clasificación, subir `LLM_MODEL` de `claude-haiku-4-5` a `claude-opus-5`: es un cambio de `.env`, cuesta menos de dos dólares más en pruebas. Si aun así falla, congelar el prompt y pasar a clasificación asistida por reglas, donde la lista de 6.5 decide `urgente` y el modelo solo redacta la orientación | Ana |
| **R3** | El despliegue rompe en la semana de la demostración | 7 oct: no hay una URL pública funcionando | Se adelantó a propósito al 7 de octubre, con 25 días de colchón antes de la demostración. Si falla ese día, hay tiempo; si se descubriera el 30 de octubre, no lo habría | Arturo |
| **R4** | Diego queda como único cuello del frontend | Lunes 21, 16:00: T5a sin terminar | T5b se recorre al martes (ya está separado para eso). Arturo o Bernardo toman el maquetado de historial e inicio, que son las dos pantallas menos acopladas | Diego |
| **R5** | Mario es el único revisor de pull requests de ocho personas | Hay tres o más PR abiertos más de 24 horas | Dos revisores de respaldo nombrados en T0.1 pueden aprobar. Ningún PR espera más de un día | Mario |
| **R6** | Se filtra una llave al repositorio | La búsqueda de T9 encuentra algo, o alguien la pega en el chat del equipo | **Rotar la llave de inmediato** en la consola correspondiente. Borrarla del código no basta: el historial ya la tiene | Daniel |
| **R7** | Se agota el crédito de la API del modelo | El proveedor reporta más del 70 % consumido | Bajar `LLM_CONSULTAS_POR_HORA`, activar el modo sin gasto para desarrollo y reservar la llave real solo para las pruebas de validación del entregable 9 | Ana |

**Revisión de riesgos:** al cierre de cada sesión de trabajo, Mario revisa esta tabla y marca si
algún disparador se activó. Son dos minutos y es la diferencia entre gestionar un riesgo y
enterarse de un problema.

---

## 12. Nota sobre la holgura

La ruta crítica tiene un día de margen. Eso, en un equipo de ocho estudiantes con clases, exámenes y
otras materias encima, **no es holgura: es un déficit que todavía no se declara**. Conviene que el
equipo lo sepa y que quede asentado en la bitácora de la próxima reunión de seguimiento.

Las tres palancas realistas para recuperar margen, en orden de menor a mayor costo:

1. **Adelantar el despliegue** (ya hecho, R3): mueve el riesgo más volátil a una fecha donde sí hay
   tiempo de reaccionar. Costo: casi nulo.
2. **Recortar alcance visual, no funcional**, en el congelamiento del 19 de octubre. Una pantalla
   sencilla que funciona demuestra más que una bonita que no carga.
3. **Negociar con el patrocinador** una entrega parcial documentada, si para el 18 de octubre el
   prototipo integrado no está completo. Esta conversación se tiene el 18, **no el 30**: a un
   patrocinador se le avisa con margen, no se le informa del incumplimiento el día de la entrega.
