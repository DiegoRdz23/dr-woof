# Dr. Woof

Plataforma web de orientación veterinaria asistida por IA.

**Equipo C** · FIME, UANL · Administración de Proyectos de Software · Grupo 006

> ⚠️ **Aviso.** Dr. Woof ofrece orientación informativa. **No sustituye el diagnóstico de un
> médico veterinario.** Ante cualquier señal de urgencia, acude a una clínica de inmediato.

---

## Qué es

El usuario registra a sus mascotas, describe los síntomas que observa en lenguaje natural, y la
plataforma le devuelve un nivel de urgencia, una orientación sobre qué hacer ahora y las señales de
alarma a vigilar. Todas las consultas quedan en un historial por mascota.

---

## En línea

**https://dr-woof.vercel.app** · salud de la API: https://dr-woof.vercel.app/api/health

Frontend y API son un solo proyecto de Vercel (`vercel.json`): `/api/*` va al backend de Express y
todo lo demás se sirve como archivos estáticos desde `frontend/`. Al compartir dominio, en
producción no interviene CORS.

| Dato | Valor |
|---|---|
| Rama de producción | `main` (un push ahí publica producción) |
| Variables de entorno | En el proyecto de Vercel, cifradas. **Nunca** en archivos del repositorio |
| Publicar a mano | `vercel deploy --prod` desde la raíz (requiere `vercel login`) |
| Versión de prueba | `vercel deploy --target=preview` (protegida con el inicio de sesión de Vercel) |

> `.vercelignore` impide que los `.env` locales se suban al desplegar desde la terminal.

---

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20 o superior | Backend |
| Git | 2.40 o superior | Control de versiones |
| VS Code + extensión *Live Server*, o Python | — | Servir el frontend en `127.0.0.1:5500` |
| Cuenta de Firebase | — | Firestore y Auth |

Verifica lo que tienes instalado:

```powershell
node --version
git --version
```

---

## Arranque

### 1. Clonar

```powershell
git clone https://github.com/DiegoRdz23/dr-woof.git
cd dr-woof
git checkout develop
```

### 2. Backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Abre `backend\.env` y llena los valores. **Las credenciales no están en el repositorio**, hay que
pedirlas:

- `FIREBASE_*` → **Daniel González** (llave de servicio)
- `LLM_API_KEY` → **Diego Rodríguez** (cuenta de la consola de Anthropic). `LLM_MODEL` es
  `claude-haiku-4-5`

> Puedes arrancar **sin** `LLM_API_KEY`: el servicio entra en modo sin gasto y devuelve una
> respuesta simulada válida. Sirve para trabajar el frontend sin consumir crédito.

> `.env.example` trae `FIRESTORE_EMULATOR_HOST` y `FIREBASE_AUTH_EMULATOR_HOST` con valor. Si
> quieres usar el **Firebase real** y no el emulador, borra esas dos líneas de tu `.env`.

Levanta el servidor:

```powershell
npm run dev
```

Comprueba que responde:

```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/health
# Esperado: ok = True, y el numero de version
```

### 3. Frontend

En una **segunda terminal**, o desde VS Code:

1. Abre la carpeta `frontend\`
2. Clic derecho sobre `index.html` → **Open with Live Server**
3. Debe quedar en `http://127.0.0.1:5500`

Sin VS Code, desde la raíz del repositorio:

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

`frontend/js/api.js` llama a `http://localhost:3000/api` solo cuando la página se sirve en el puerto
5500; en cualquier otro lugar usa `/api`.

> **No abras el HTML con doble clic.** Con `file://` el origen se reporta como `null` y CORS
> rechaza todas las llamadas al backend. Tiene que ser por Live Server.

---

## Estructura

```
dr-woof/
├─ backend/        API REST con Express. Unico que toca Firestore.
│  └─ src/
│     ├─ config/       inicializacion de firebase-admin
│     ├─ middleware/   verificacion del token y manejo de errores
│     ├─ routes/       health, auth, mascotas, consultas
│     └─ services/     logica de negocio y llamada al modelo
├─ frontend/       HTML, CSS y JS sin framework (ES modules)
│  ├─ index.html      pagina publica con consulta rapida sin cuenta
│  └─ pages/          registro · inicio · perfil · sintomas (triaje) · resultado · historial
├─ ia/             prompt versionado y evaluador del modelo
├─ firebase/       reglas de Firestore y pruebas de aislamiento
├─ docs/           plan, especificacion de interfaz, manuales y entregables
└─ vercel.json     despliegue: frontend en / y API en /api
```

---

## Arquitectura

Decisión **cerrada** (sección 4 del plan). Reabrirla obliga a rehacer backend, base de datos y
reglas de seguridad:

```
Navegador                  Backend (Express)            Firebase
─────────                  ─────────────────            ────────
SDK cliente de Auth  ──────────────────────────────►  Firebase Auth
   │  idToken                                              │
   ▼                                                       │
fetch con                  verifica el idToken  ◄───────────┘
Authorization:  ─────────► filtra por req.uid
Bearer <token>             firebase-admin       ─────────►  Firestore
                                                            ▲
                                                            │
                        El navegador NUNCA llega aqui ──────┘
                        (bloqueado por firestore.rules)
```

- El frontend se autentica con el **SDK cliente** y manda el `idToken` al backend.
- **Firestore se lee y se escribe únicamente desde el backend** con `firebase-admin`.
- Las reglas de Firestore bloquean el acceso directo desde el navegador.
- El aislamiento por usuario se refuerza en el backend filtrando siempre por el `uid` del token.

---

## Cómo trabajamos

**Ramas**

| Rama | Para qué |
|---|---|
| `main` | Estable. Vercel publica producción desde aquí. Solo por pull request desde `develop`. |
| `develop` | Integración. De aquí salen todas las ramas de trabajo. |
| `feat/<area>-<tarea>` | Una por tarea. Ejemplo: `feat/frontend-base`. |

```powershell
git checkout develop
git pull
git checkout -b feat/frontend-base
# ... trabajar ...
git push -u origin feat/frontend-base
```

Después se abre pull request hacia `develop` con un revisor.

**Commits:** `tipo(area): descripción en imperativo`

Tipos: `feat`, `fix`, `docs`, `test`, `chore`

```
feat(backend): agregar ruta de salud y manejador de errores
fix(frontend): corregir validacion de correo en el registro
docs(plan): actualizar riesgos a la version 1.1
```

**Convención de nombres:** todo en `camelCase` — campos de Firestore, JSON de la API y respuestas
del modelo. Componentes de interfaz en `PascalCase`. Comentarios del código en español.

---

## Reglas que no se rompen

1. **Ningún secreto en el repositorio.** Ni `.env`, ni llaves de servicio, ni llaves de API.
   Si algo se filtra, **se rota la llave** — borrarla en un commit nuevo no sirve, el historial
   ya la tiene.
2. **Todo lo que valide el navegador se valida otra vez en el servidor.** Cualquiera puede llamar
   la API con PowerShell y saltarse el formulario.
3. **La red de seguridad clínica no se omite.** Hay una lista fija de señales críticas
   (convulsiones, hemorragia, no respira, intoxicación…) que fuerza urgencia máxima sin importar
   lo que clasifique el modelo, y cualquier señal de alarma marcada en el triaje hace lo mismo.
4. **El aviso de responsabilidad siempre visible** en la pantalla de resultado, sin necesidad de
   desplazarse.
5. **Nunca se muestra texto crudo del modelo al usuario.** Si la respuesta no cumple el contrato,
   se reintenta una vez y, si falla, se responde `502`.

---

## Documentación

| Documento | Contenido |
|---|---|
| [HANDOFF-drwoof.md](HANDOFF-drwoof.md) | **Empieza aquí:** estado del proyecto, decisiones y pendientes |
| [docs/PLAN-DrWoof-21sep.md](docs/PLAN-DrWoof-21sep.md) | Plan de trabajo, contratos de API y del modelo, tareas y riesgos |
| [docs/interfaz/DrWoof-Interfaz.md](docs/interfaz/DrWoof-Interfaz.md) | Especificación de interfaz de octubre, con capturas |
| [docs/manual-usuario.md](docs/manual-usuario.md) | Manual de usuario (entregable 12) |
| [docs/entrega-backend.md](docs/entrega-backend.md) | Documentación de la API y del despliegue (entregable 7) |
| [docs/acta-congelamiento.md](docs/acta-congelamiento.md) | Alcance congelado y mejoras fuera de alcance (entregable 11) |
| [docs/expediente-pruebas.md](docs/expediente-pruebas.md) | Casos de prueba, resultados y defectos (entregable 13) |
| [docs/bitacora-ia.md](docs/bitacora-ia.md) | Evaluación del modelo real: % de respuestas válidas (entregable 9) |
| [docs/guion-demo.md](docs/guion-demo.md) | Guion de la presentación y la demostración (entregable 15) |
| [docs/senales-criticas.md](docs/senales-criticas.md) | Lista de señales de alarma versionada |
| [docs/sintomas-evaluacion.md](docs/sintomas-evaluacion.md) | Los 20 casos con los que se evalúa el modelo |

---

## Equipo

| Integrante | Área |
|---|---|
| Diego Rodríguez | Frontend |
| Bernardo Gutiérrez | Backend |
| Daniel González | Base de datos |
| Ana Clara Rocha | IA |
| Alan Ochoa | Calidad |
| Roberto Cruz | UX |
| Mario Yahir Martínez | Coordinación |
