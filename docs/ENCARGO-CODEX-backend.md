# Encargo para Codex — Servicios del backend

**Proyecto:** Dr. Woof · Equipo C · FIME UANL
**Rama de trabajo:** `feat/backend-servicios`
**Carpeta de trabajo:** `dr-woof-backend\` (worktree propio)
**Fecha:** 20–21 de septiembre de 2026

---

## 0. Lee esto primero

Antes de escribir una línea de código, lee **`docs/PLAN-DrWoof-21sep.md`**, en particular:

| Sección | Qué define |
|---|---|
| 6.1 | Modelo de datos de Firestore |
| 6.2 | Las ocho rutas de la API y el catálogo de códigos de error |
| 6.2.1 | Flujo de registro e inicio de sesión (dos SDK distintos) |
| 6.3 | Contrato del modelo de lenguaje y el reintento obligatorio |
| 6.5 | **Red de seguridad clínica** — no es opcional |
| 6.6 | Control de consumo de la API |

**Ese plan es el contrato y está congelado.** Si algo no está definido ahí, **pregunta a Diego**;
no lo decidas por tu cuenta. Hay otro agente trabajando el frontend contra ese mismo contrato: si
lo cambias sin avisar, las dos mitades dejan de embonar.

---

## 1. Qué ya existe

El esqueleto de Express ya está en `develop` y **funciona**. No lo reescribas, constrúyele encima.

```
backend/src/
├─ index.js                 arranque, CORS, montaje de rutas   [LISTO]
├─ config/firebase.js       version minima, arranca sin llaves [COMPLETAR]
├─ middleware/
│  ├─ auth.js               verifica idToken, coloca req.uid   [LISTO]
│  └─ error.js              catalogo de codigos y ErrorApi     [LISTO]
├─ routes/
│  ├─ health.js             GET /api/health                    [LISTO]
│  ├─ auth.js               register y me                      [501 - IMPLEMENTAR]
│  ├─ mascotas.js           listar, crear, obtener             [501 - IMPLEMENTAR]
│  └─ consultas.js          crear y listar                     [501 - IMPLEMENTAR]
└─ services/                                                    [VACIO - CREAR]
```

**Herramientas que ya tienes**, úsalas en vez de inventar las tuyas:

```js
import { ErrorApi } from '../middleware/error.js';
throw new ErrorApi('NO_ENCONTRADO');
throw new ErrorApi('DATOS_INVALIDOS', 'La edad debe ser un numero entre 0 y 360.');

import { requiereAuth } from '../middleware/auth.js';   // ya deja req.uid listo
import { obtenerFirestore } from '../config/firebase.js';
```

Códigos disponibles: `NO_AUTENTICADO`, `TOKEN_VENCIDO`, `DATOS_INVALIDOS`, `NO_ENCONTRADO`,
`LIMITE_EXCEDIDO`, `IA_NO_DISPONIBLE`, `NO_IMPLEMENTADO`, `ERROR_INTERNO`.

---

## 2. Archivos que puedes tocar

✅ **Todo dentro de `backend/`**, excepto lo señalado abajo.

🚫 **Prohibido sin avisar a Diego:**

- `frontend/` — completo. Ahí trabaja el otro agente **al mismo tiempo**.
- `docs/PLAN-DrWoof-21sep.md` — es el contrato congelado.
- `README.md`, `.gitignore`, `.gitattributes` — compartidos.
- `backend/src/index.js` — solo si necesitas montar algo nuevo. Avisa qué cambiaste.
- `firebase/firestore.rules` — es de otra tarea.

---

## 3. Cómo desarrollar sin credenciales

**No tenemos la llave de servicio de Firebase todavía** y no podemos esperarla. Usa el
**emulador de Firebase**, que corre sin credenciales reales:

```powershell
npm install -g firebase-tools
cd dr-woof-backend
firebase emulators:start --project demo-drwoof --only firestore,auth
```

En `backend\.env`, agrega:

```
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIREBASE_PROJECT_ID=demo-drwoof
```

Adapta `config/firebase.js` para que, **cuando esas variables existan**, inicialice
`firebase-admin` contra el emulador sin pedir `clientEmail` ni `privateKey`. Cuando lleguen las
credenciales reales, el mismo código debe funcionar sin cambios.

> Esto es lo que desbloquea todo el trabajo de hoy. Si te quedas esperando la llave, no avanzas.

**Para el modelo de lenguaje:** si `LLM_API_KEY` está vacía, `llmService.js` devuelve una
respuesta simulada fija que cumple el contrato 6.3. Así se prueba sin quemar crédito.

---

## 4. Trabajo, en orden de prioridad

Si no te alcanza el tiempo para todo, **respeta este orden**. Lo de arriba desbloquea al frontend.

### P1 · Validaciones del servidor — `services/validaciones.js`

El frontend valida para dar buena experiencia, pero **cualquiera puede llamar la API con
PowerShell y saltarse el formulario**. Todo se revalida aquí.

| Campo | Regla |
|---|---|
| `email` | formato válido |
| `password` | 8 caracteres o más |
| `nombre` | de 2 a 60 caracteres |
| `sintomas` | de 20 a 1000 caracteres |
| `edadMeses` | entero de 0 a 360 |
| `especie` | uno de `perro`, `gato`, `otro` |

Al fallar: `throw new ErrorApi('DATOS_INVALIDOS', '<qué campo y por qué>')`.

**Aceptación:** una petición con `password` de 3 caracteres devuelve `400 DATOS_INVALIDOS`, aunque
venga con un token válido.

---

### P2 · Autenticación — `routes/auth.js`

**`POST /api/auth/register`** — pública, sin token.

1. Valida `{ email, password, nombre }`.
2. Crea el usuario: `admin.auth().createUser({ email, password, displayName: nombre })`.
3. Crea `usuarios/{uid}` con `{ nombre, email, creadoEn: FieldValue.serverTimestamp() }`.
4. Devuelve `{ uid }`. **Nunca un token** — el token lo obtiene el frontend con el SDK cliente.
5. Si el correo ya existe (`auth/email-already-exists`): `400 DATOS_INVALIDOS`.

La contraseña **no se guarda en Firestore ni aparece en ningún `console.log`**.

**`GET /api/auth/me`** — con token. Lee `usuarios/{req.uid}` y devuelve `{ uid, nombre, email }`.

**Aceptación:** registrar un usuario crea el documento en Firestore; registrar el mismo correo dos
veces devuelve `400`, no `500`.

---

### P3 · Mascotas — `services/mascotasService.js` + `routes/mascotas.js`

Las tres rutas exigen token y **todas filtran por `req.uid`**.

| Ruta | Comportamiento |
|---|---|
| `GET /api/mascotas` | `{ mascotas: [] }` — solo las del usuario, ordenadas por `creadoEn` descendente |
| `POST /api/mascotas` | valida, escribe `ownerId: req.uid` y `creadoEn` de servidor, devuelve `{ id }` |
| `GET /api/mascotas/:id` | la mascota, o **`404`** si no existe **o es de otro usuario** |

> **La regla del 404.** Pedir la mascota de otro usuario devuelve `404`, **nunca `403`**. Un `403`
> confirma que ese recurso existe, y eso ya es información que no le corresponde a quien pregunta.

`ownerId` lo pone **siempre el servidor** desde `req.uid`. Si viene en el cuerpo de la petición, se
ignora — si no, cualquiera crearía mascotas a nombre de otro.

**Aceptación:** con el token del usuario A, pedir una mascota del usuario B devuelve `404`.

---

### P4 · Motor de consultas — `services/llmService.js` + `services/consultasService.js`

La parte más delicada del sistema. `POST /api/consultas` hace esto **en este orden**:

1. **Validar** `sintomas` (20–1000) y que `mascotaId` sea del usuario del token. Si no: `404`.
2. **Revisar el tope de consumo** (`LLM_CONSULTAS_POR_HORA`, 20 por defecto, por `uid`).
   Al excederlo: `429 LIMITE_EXCEDIDO`. Un contador en memoria basta.
3. **Llamar al modelo** y validar la respuesta contra el contrato 6.3:
   - JSON válido
   - `urgencia` exactamente `leve`, `moderado` o `urgente`
   - `orientacion` y `justificacion` no vacías
   - `senalesAlarma` arreglo de cadenas
4. **Si falla la validación, reintentar UNA vez** (`LLM_MAX_REINTENTOS`), reenviando el prompt más
   un mensaje que diga **qué regla se incumplió**. Si el segundo intento también falla:
   `502 IA_NO_DISPONIBLE`.
5. **Red de seguridad clínica (sección 6.5).** Normaliza la descripción a minúsculas y sin acentos,
   y búscale estas señales:

   ```
   convulsion, convulsiones, ataque, sangrado, hemorragia, sangre,
   no respira, dificultad para respirar, envenenamiento, veneno,
   intoxicacion, atropellado, atropello, golpe fuerte, no reacciona,
   inconsciente, desmayo, vientre hinchado, abdomen duro, no puede orinar,
   chocolate, uvas, xilitol, cebolla, parto, no puede parir
   ```

   Si aparece alguna **y** el modelo clasificó `leve` o `moderado`: **eleva a `urgente`** y marca
   `urgenciaForzada: true`. Conserva la orientación del modelo, pero encabezada por la indicación
   de acudir al veterinario de inmediato. La lista va en `docs/senales-criticas.md`, versionada.

6. **Sobrescribir `aviso`** con el texto oficial. No se depende del modelo para que el aviso legal
   aparezca:
   `"Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario."`
7. **Guardar** en `consultas` con todos los campos de 6.1 y
   `creadoEn: FieldValue.serverTimestamp()`.
8. **Registrar** en `docs/bitacora-ia.md`: fecha, modelo, si fue válida al primer intento, si hubo
   reintento, si se forzó la urgencia. De ahí sale el porcentaje del entregable 9.

**`GET /api/consultas?mascotaId=`** devuelve `{ consultas: [] }` del usuario, de la más reciente a
la más antigua.

> **Nunca se muestra texto crudo del modelo al usuario**, ni siquiera dentro de un mensaje de error.

**Aceptación:**
- Una descripción con «mi perro tuvo convulsiones» sale como `urgente` **aunque el modelo simulado
  diga `leve`**, con `urgenciaForzada: true`.
- 25 consultas seguidas del mismo usuario terminan en `429`.
- Una respuesta del modelo con `urgencia: "grave"` (valor no permitido) provoca un reintento y,
  si insiste, un `502`.

---

## 5. Convenciones

| Tema | Regla |
|---|---|
| Nombres | `camelCase` en todo: Firestore, JSON de la API y respuestas del modelo |
| Comentarios | **en español**, explicando el *por qué*, no el *qué*. Lo revisa un profesor |
| Commits | `tipo(area): descripción en imperativo` **en español**. Ej: `feat(backend): implementar alta de mascotas` |
| Coautoría | **NO agregues trailers de coautoría** (`Co-Authored-By`, `Generated with…`). Diego lo pidió explícitamente |
| Módulos | ES modules (`import`/`export`), el proyecto ya está en `"type": "module"` |
| Puerto | Usa **3000**. El agente del frontend consume tu servidor, no levanta otro |

---

## 6. Cómo probar (PowerShell, no bash)

```powershell
# Levantar
cd dr-woof-backend\backend
npm run dev

# Salud
Invoke-RestMethod -Uri http://localhost:3000/api/health

# Ver el cuerpo real de un error (Invoke-RestMethod se lo traga)
curl.exe -s http://localhost:3000/api/mascotas

# Registro
$cuerpo = @{ email="prueba@test.com"; password="12345678"; nombre="Prueba" } | ConvertTo-Json
Invoke-RestMethod -Uri http://localhost:3000/api/auth/register -Method Post -Body $cuerpo -ContentType "application/json"
```

---

## 7. Al terminar

1. Commits pequeños y en español, uno por bloque funcional.
2. `git push -u origin feat/backend-servicios`
3. Abre PR hacia **`develop`** (no hacia `main`), describiendo qué probaste y con qué resultado.
4. **Reporta a Diego** cualquier punto donde el plan no alcanzó a definir algo y tuviste que
   suponer. Eso es lo que rompe la integración con el frontend.

## 8. Las cinco reglas que no se rompen

1. Ningún secreto al repositorio. Ni `.env`, ni llaves de servicio, ni llaves de API.
2. Todo lo que valide el navegador se valida **otra vez** en el servidor.
3. La red de seguridad clínica va desde la primera versión. No se deja «para después».
4. Recurso de otro usuario: `404`, nunca `403`.
5. Nunca se devuelve un stack trace ni texto crudo del modelo al usuario.
