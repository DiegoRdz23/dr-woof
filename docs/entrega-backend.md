# Dr. Woof · Entrega de los servicios de backend (API)

**Entregable 7** · Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006

| Campo | Valor |
| --- | --- |
| Fecha comprometida | 5 de octubre de 2026 |
| Versión entregada | `dr-woof-backend` 0.1.0 · rama `develop`, commit `439c7eb` |
| Contrato | `docs/PLAN-DrWoof-21sep.md`, secciones 6.1 a 6.8 (contrato v2) |
| Código | `backend/src/` |

---

## 1. Resumen

El backend es una API REST en Node.js que atiende a la interfaz web de Dr. Woof. Registra
usuarios, administra las mascotas de cada usuario, genera orientaciones veterinarias con un modelo
de lenguaje y guarda el historial de consultas.

Es el **único componente que lee y escribe en Firestore**. El navegador nunca toca la base de
datos: se autentica con Firebase Auth, manda su token al backend, y el backend decide qué datos
devolver después de verificar a quién pertenecen.

## 2. Arquitectura

```
Navegador                      Backend (Express)                      Servicios
──────────                     ─────────────────                      ─────────
SDK cliente de Auth ─────────────────────────────────────────────►   Firebase Auth
        │ idToken
        ▼
fetch + Authorization ──►  middleware/auth.js   (verifica el token)
     Bearer <idToken>         │
                              ▼
                          routes/            (auth, mascotas, consultas, health)
                              │
                              ▼
                          services/          validaciones, límites, IA,      ──►  Firestore
                                             red clínica, serialización      ──►  API de Anthropic
                              │
                              ▼
                          middleware/error.js (formato uniforme de error)
```

| Capa | Archivos | Responsabilidad |
| --- | --- | --- |
| Arranque | `src/index.js` | Middleware general, CORS, montaje de rutas y manejadores de error |
| Configuración | `src/config/firebase.js`, `src/config/entorno.js` | Inicializar `firebase-admin`; cargar `backend/.env` |
| Middleware | `src/middleware/auth.js`, `src/middleware/error.js` | Verificar el token; traducir errores al catálogo |
| Rutas | `src/routes/*.js` | Recibir la petición y delegar en los servicios |
| Servicios | `src/services/*.js` | Reglas de negocio, validación, límites, IA y serialización |

### Dependencias

| Paquete | Versión | Uso |
| --- | --- | --- |
| `express` | ^4.21.2 | Servidor HTTP |
| `cors` | ^2.8.5 | Restringir el origen permitido |
| `dotenv` | ^16.4.5 | Variables de entorno |
| `firebase-admin` | ^13.0.2 | Auth y Firestore del lado del servidor |
| `@anthropic-ai/sdk` | ^0.127.0 | Llamadas al modelo de lenguaje |
| `zod` | ^4.6.5 | Esquema de la respuesta del modelo |

Requiere Node.js 20 o superior.

## 3. Autenticación

1. **Registro.** `POST /api/auth/register` crea el usuario en Firebase Auth y su documento en
   `usuarios/{uid}`. Devuelve `{ uid }`, nunca un token. Si falla la escritura en Firestore, el
   usuario recién creado en Auth se borra para no dejar cuentas sin perfil.
2. **Inicio de sesión.** Lo hace el navegador con el SDK cliente de Firebase; el backend no
   participa.
3. **Peticiones.** Las rutas protegidas exigen el encabezado `Authorization: Bearer <idToken>`.
   `middleware/auth.js` verifica el token con `firebase-admin` y coloca `req.uid`.
4. **Cierre de sesión.** Lo hace el navegador. El backend no guarda sesión.

Si Firebase no está configurado, las rutas protegidas responden `401`: el sistema falla cerrado,
nunca abierto.

## 4. Catálogo de endpoints

Todas las rutas cuelgan de `/api`. Los cuerpos son JSON, con un máximo de 100 KB.

### 4.1 Salud

| | |
| --- | --- |
| **Ruta** | `GET /api/health` |
| **Acceso** | Público |
| **Respuesta 200** | `{ ok: true, version, servicios: { firebase, modelo } }` |

`servicios.firebase` vale `"conectado"` o `"apagado (motivo)"`; `servicios.modelo` vale
`"con llave"` o `"modo sin gasto"`. No expone ningún dato sensible.

### 4.2 Sesión

| Método y ruta | Acceso | Cuerpo | Respuesta | Errores |
| --- | --- | --- | --- | --- |
| `POST /api/auth/register` | Público | `{ email, password, nombre }` | `201 { uid }` | `400 DATOS_INVALIDOS` (formato, longitud o correo ya registrado) |
| `GET /api/auth/me` | Con sesión | — | `200 { uid, nombre, email }` | `401`, `404` si no existe el perfil |

### 4.3 Mascotas

Todas exigen sesión y solo operan sobre mascotas del usuario del token.

| Método y ruta | Cuerpo | Respuesta | Errores |
| --- | --- | --- | --- |
| `GET /api/mascotas` | — | `200 { mascotas: [ Mascota ] }`, de la más reciente a la más antigua | `401` |
| `POST /api/mascotas` | `{ nombre, especie, raza?, edadMeses?, antecedentes? }` | `201 { id }` | `400`, `401` |
| `GET /api/mascotas/:id` | — | `200 Mascota` | `401`, `404` |
| `PUT /api/mascotas/:id` | Igual que el alta | `200 Mascota` actualizada | `400`, `401`, `404` |

**Forma pública de una mascota:**

```
{ id, nombre, especie, raza, edadMeses, antecedentes, creadoEn }
```

`ownerId` nunca se devuelve. En el alta y la edición, el dueño se toma del token aunque el cuerpo
traiga un `ownerId`; `PUT` tampoco acepta `creadoEn` del cuerpo.

### 4.4 Consultas

| Método y ruta | Acceso | Cuerpo | Respuesta | Errores |
| --- | --- | --- | --- | --- |
| `POST /api/consultas` | Con sesión | `{ mascotaId, sintomas, zonas?, duracion?, senales? }` | `201 Consulta` | `400`, `401`, `404`, `429`, `502` |
| `GET /api/consultas?mascotaId=` | Con sesión | — | `200 { consultas: [ Consulta ] }`, de la más reciente a la más antigua; filtra por mascota si se envía `mascotaId` | `401`, `404` si la mascota no es del usuario |
| `POST /api/consultas/rapida` | Público | `{ sintomas, zonas?, duracion?, senales?, especie?, etapa? }` | `200 Consulta` con `id` y `mascotaId` en `null`; **no se guarda** | `400`, `429`, `502` |

En la consulta rápida, `especie` vale `perro` si no se envía.

**Forma pública de una consulta** (orden incluido):

```
{ id, mascotaId, sintomas, zonas, duracion, senales, urgencia, orientacion, justificacion,
  factores, recomendaciones, senalesAlarma, aviso, modelo, urgenciaForzada, creadoEn }
```

| Campo | Contenido |
| --- | --- |
| `urgencia` | `leve`, `moderado` o `urgente` |
| `orientacion` | Qué hacer ahora |
| `justificacion` | Por qué se asignó el nivel |
| `factores` | De 1 a 5 `{ nombre, efecto }`, con `efecto` igual a `eleva` o `reduce` |
| `recomendaciones` | `{ proximas24h, siEmpeora }` |
| `senalesAlarma` | Lista de señales a vigilar |
| `aviso` | Texto oficial de responsabilidad, escrito por el backend |
| `modelo` | Modelo que respondió, o `simulado` en modo sin gasto |
| `urgenciaForzada` | `true` si la red de seguridad clínica elevó el nivel |
| `creadoEn` | Fecha en ISO-8601 |

Una consulta guardada con el contrato anterior sale con `zonas: []`, `duracion: null`,
`senales: []`, `factores: []` y `recomendaciones: { proximas24h: "", siEmpeora: "" }`.

### 4.5 Orden de procesamiento de una consulta

1. Validar `sintomas` (20 a 1000 caracteres), `zonas`, `duracion` y `senales`.
2. Con cuenta: comprobar que `mascotaId` pertenece al usuario; si no, `404`.
3. Consumir el cupo de consumo. Solo se gasta con datos válidos y mascota propia.
4. Llamar al modelo y validar su respuesta; un reintento indicando la regla incumplida. Si ambos
   intentos fallan: `502 IA_NO_DISPONIBLE`.
5. Aplicar la red de seguridad clínica (sección 7.3).
6. Con cuenta: guardar en Firestore con fecha del servidor y releer el documento para devolverlo.

## 5. Validación de datos en el servidor

El servidor valida todo de nuevo, aunque el navegador ya lo haya hecho
(`src/services/validaciones.js`). Cualquier incumplimiento responde `400 DATOS_INVALIDOS` con un
mensaje que indica el campo.

| Campo | Regla |
| --- | --- |
| `email` | Formato de correo válido |
| `password` | 8 caracteres o más |
| `nombre` (usuario) | 2 a 60 caracteres |
| `nombre` (mascota) | 1 a 60 caracteres |
| `especie` | `perro`, `gato` u `otro` |
| `raza` | Opcional, hasta 60 caracteres; `""` si no se envía |
| `edadMeses` | Opcional, entero de 0 a 360; `null` si no se envía |
| `antecedentes` | Opcional, hasta 500 caracteres; `""` si no se envía |
| `sintomas` | 20 a 1000 caracteres |
| `zonas` | Lista opcional de `cabeza`, `ojos`, `pecho`, `abdomen`, `patas`, `piel`; se eliminan repetidos |
| `senales` | Lista opcional de `resp`, `conv`, `sang`, `toxi`, `abd` |
| `duracion` | Opcional: `hoy`, `1-3` o `mas-3` |
| `etapa` | Opcional, solo consulta rápida: `cachorro`, `adulto` o `senior` |

Los catálogos cerrados viven en `src/services/catalogos.js` y coinciden con
`frontend/js/triaje-datos.js`.

## 6. Modelo de datos (Firestore)

```
usuarios/{uid}          { nombre, email, creadoEn }

mascotas/{mascotaId}    { ownerId, nombre, especie, raza, edadMeses, antecedentes,
                          creadoEn, actualizadoEn? }

consultas/{consultaId}  { ownerId, mascotaId, sintomas, zonas, duracion, senales,
                          urgencia, orientacion, justificacion, factores, recomendaciones,
                          senalesAlarma, aviso, modelo, urgenciaForzada, creadoEn }
```

- `ownerId` es siempre el `uid` del dueño, tomado del token.
- `creadoEn` y `actualizadoEn` se escriben con la hora del servidor
  (`FieldValue.serverTimestamp()`), nunca con la del cliente.
- `actualizadoEn` solo existe en mascotas editadas y no forma parte de la respuesta pública.
- Las consultas rápidas no se guardan.

## 7. Seguridad

### 7.1 Aislamiento entre usuarios

- Toda lectura y escritura filtra por el `uid` del token.
- Un recurso ajeno responde **`404 NO_ENCONTRADO`**, nunca `403`: un `403` confirmaría que el
  recurso existe.
- Las reglas de Firestore (`firebase/firestore.rules`) niegan todo acceso directo desde el
  navegador. `firebase-admin` se salta esas reglas, así que no limitan al backend.

### 7.2 Superficie expuesta

| Medida | Implementación |
| --- | --- |
| CORS restringido | Un solo origen permitido (`CORS_ORIGIN`); métodos `GET`, `POST`, `PUT`, `PATCH`, `DELETE`; encabezados `Content-Type` y `Authorization` |
| Tamaño del cuerpo | Máximo 100 KB; un JSON malformado o demasiado grande responde `400` |
| Errores | Formato uniforme; los errores inesperados se registran solo en el servidor y el cliente recibe un mensaje genérico, nunca la traza |
| Texto del modelo | Se valida contra un esquema con Zod antes de usarse; si no cumple, nunca se muestra |
| Proxy | Con `TRUST_PROXY=1`, Express toma la IP real del encabezado del proxy; sin ella, el límite por IP trataría a todos como una sola persona |

### 7.3 Red de seguridad clínica

`src/services/seguridadClinica.js` eleva la consulta a `urgente` y marca `urgenciaForzada: true`
cuando el modelo respondió `leve` o `moderado` y además:

- la descripción contiene una palabra crítica de la lista fija (convulsión, sangrado, no respira,
  intoxicación, chocolate, atropello, entre otras), comparada sin mayúsculas ni acentos; o
- la persona marcó al menos una señal de alarma en el triaje.

La orientación del modelo se conserva, encabezada por «Acude a un médico veterinario de
inmediato.», y el motivo se agrega como primer factor. El aviso de responsabilidad lo escribe
siempre el backend.

### 7.4 Control de consumo

`src/services/limiteConsultas.js` lleva una ventana de una hora por clave, en memoria.

| Variable | Por omisión | Qué limita |
| --- | --- | --- |
| `LLM_CONSULTAS_POR_HORA` | 20 | Consultas por usuario |
| `LLM_RAPIDAS_POR_IP_HORA` | 5 | Consultas rápidas por IP |
| `LLM_RAPIDAS_GLOBAL_HORA` | 100 | Consultas rápidas de todas las IP juntas |

Al exceder cualquiera: `429 LIMITE_EXCEDIDO`. Si una consulta rápida choca con un tope, no gasta el
otro. Los contadores se reinician si el proceso se reinicia.

## 8. Catálogo de errores

Todas las respuestas de error tienen la forma `{ error: { codigo, mensaje } }`, con el mensaje en
español y apto para mostrarse al usuario.

| Código | HTTP | Cuándo |
| --- | --- | --- |
| `NO_AUTENTICADO` | 401 | Falta el token, no es válido o Firebase no está configurado |
| `TOKEN_VENCIDO` | 401 | El token expiró |
| `DATOS_INVALIDOS` | 400 | El cuerpo no pasó la validación, no es JSON válido o excede 100 KB |
| `NO_ENCONTRADO` | 404 | El recurso no existe, es de otro usuario o la ruta no existe |
| `LIMITE_EXCEDIDO` | 429 | Se superó un tope de consumo |
| `IA_NO_DISPONIBLE` | 502 | El modelo falló o no cumplió el contrato en dos intentos |
| `NO_IMPLEMENTADO` | 501 | Reservado para rutas en construcción; ninguna ruta actual lo usa |
| `ERROR_INTERNO` | 500 | Cualquier otro error |

## 9. Motor de IA

| Elemento | Valor |
| --- | --- |
| Servicio | `src/services/llmService.js` |
| Modelo | `LLM_MODEL`, por omisión `claude-haiku-4-5` |
| Prompt | `ia/prompt.md` v2, cargado del documento versionado |
| Formato | Salidas estructuradas con `client.messages.parse()` y `output_config.format` |
| Reintentos | `LLM_MAX_REINTENTOS`, entre 0 y 1; por omisión 1 |
| Modo sin gasto | Sin `LLM_API_KEY`, responde una orientación simulada que cumple el contrato |
| Bitácora | Cada llamada registra en consola `[bitacora-ia]` con fecha, tipo, modelo, validez, reintento y elevación; sin datos del usuario |

## 10. Variables de entorno

Plantilla en `backend/.env.example`. El archivo real `backend/.env` no está en el repositorio.

| Variable | Ejemplo o valor por omisión | Uso |
| --- | --- | --- |
| `PORT` | `3000` | Puerto del servidor |
| `CORS_ORIGIN` | `http://127.0.0.1:5500` | Origen permitido del frontend |
| `FIREBASE_PROJECT_ID` | — | Proyecto de Firebase |
| `FIREBASE_CLIENT_EMAIL` | — | Cuenta de servicio |
| `FIREBASE_PRIVATE_KEY` | — | Llave de la cuenta de servicio, con `\n` escapados. **Secreto** |
| `FIRESTORE_EMULATOR_HOST` | `127.0.0.1:8080` | Solo desarrollo: usa el emulador |
| `FIREBASE_AUTH_EMULATOR_HOST` | `127.0.0.1:9099` | Solo desarrollo: usa el emulador |
| `LLM_API_KEY` | — | Llave del modelo. **Secreto.** Vacía activa el modo sin gasto |
| `LLM_MODEL` | `claude-haiku-4-5` | Modelo de lenguaje |
| `LLM_MAX_REINTENTOS` | `1` | Reintentos ante respuesta inválida |
| `LLM_CONSULTAS_POR_HORA` | `20` | Tope por usuario |
| `LLM_RAPIDAS_POR_IP_HORA` | `5` | Tope de consulta rápida por IP |
| `LLM_RAPIDAS_GLOBAL_HORA` | `100` | Tope global de consulta rápida |
| `TRUST_PROXY` | vacío | `1` al desplegar detrás de un proxy |

## 11. Pruebas y evidencia

Detalle completo en `docs/expediente-pruebas.md` y `docs/bitacora-ia.md`.

| Suite | Resultado | Comando |
| --- | --- | --- |
| Unitarias | 36 de 36 | `cd backend; npm test` |
| Integración con emulador | 9 de 9 verificaciones | `npm run test:emulator` |
| Aislamiento de la API | 11 de 11 | Incluido en `test:emulator` |
| Reglas de Firestore | 14 de 14 | `cd firebase\pruebas-reglas; npm test` |
| Evaluación del modelo real | 100 % de respuestas válidas (20 de 20) | `node ia\clasificar.js --lote docs\sintomas-evaluacion.md` |

## 12. Puesta en marcha local

```powershell
cd backend
npm install
Copy-Item .env.example .env   # y llenar los valores
npm run dev                   # http://localhost:3000/api/health
```

## 13. Despliegue en Vercel

| Campo | Valor |
| --- | --- |
| URL de producción | https://dr-woof.vercel.app |
| URL de salud | https://dr-woof.vercel.app/api/health |
| Configuración | `vercel.json`: servicio `frontend` (estático) en `/` y servicio `backend` (Express, `src/index.js`) en `/api/*`, en un solo proyecto |
| Variables configuradas | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_MAX_REINTENTOS`, `LLM_CONSULTAS_POR_HORA`, `LLM_RAPIDAS_POR_IP_HORA`, `LLM_RAPIDAS_GLOBAL_HORA`, `TRUST_PROXY` (Production y Preview, cifradas) |
| Rama de producción | `main` |
| Fecha de despliegue | 28 de octubre de 2026 |

Consideraciones para este entorno:

- `TRUST_PROXY=1`, para que el límite por IP de la consulta rápida funcione detrás del proxy.
- `CORS_ORIGIN` no se configura: frontend y API comparten dominio, así que el navegador no aplica
  CORS. En el frontend, `js/api.js` usa la ruta relativa `/api` fuera del entorno local.
- Los contadores de consumo viven en memoria: en funciones sin servidor cada instancia lleva su
  propia cuenta y se reinicia al apagarse, así que los topes son aproximados.
- Las variables de emulador (`FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`) **no** se
  configuran en producción.

## 14. Aceptación

| Rol | Nombre | Firma | Fecha |
| --- | --- | --- | --- |
| Responsable de backend | | | |
| Líder del proyecto | | | |
| Docente | Ing. Leticia Amalia Neira Tovar | | |
