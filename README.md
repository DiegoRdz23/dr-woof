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

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20 o superior | Backend |
| Git | 2.40 o superior | Control de versiones |
| VS Code + extensión *Live Server* | — | Servir el frontend |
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
git clone https://github.com/<usuario>/dr-woof.git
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
- `LLM_API_KEY` y `LLM_MODEL` → **Ana Clara Rocha**

> Puedes arrancar **sin** `LLM_API_KEY`: el servicio entra en modo sin gasto y devuelve una
> respuesta simulada válida. Sirve para trabajar el frontend sin consumir crédito.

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
├─ ia/             prompt versionado y script de prueba del modelo
├─ firebase/       reglas de Firestore y pruebas de aislamiento
└─ docs/           plan de trabajo, guia de estilo, bitacoras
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
| `main` | Estable. Protegida: solo por pull request. |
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
   lo que clasifique el modelo. Va desde la primera versión.
4. **El aviso de responsabilidad siempre visible** en la pantalla de resultado, sin necesidad de
   desplazarse.
5. **Nunca se muestra texto crudo del modelo al usuario.** Si la respuesta no cumple el contrato,
   se reintenta una vez y, si falla, se responde `502`.

---

## Documentación

| Documento | Contenido |
|---|---|
| [docs/PLAN-DrWoof-21sep.md](docs/PLAN-DrWoof-21sep.md) | Plan de trabajo, contratos, tareas y riesgos |
| `docs/guia-de-estilo.md` | Tokens de color y tipografía (UX) |
| `docs/senales-criticas.md` | Lista de señales de alarma versionada |
| `docs/bitacora-ia.md` | Registro de llamadas al modelo y % de respuestas válidas |

---

## Equipo

| Integrante | Área |
|---|---|
| Diego Rodríguez | Frontend |
| José F. Arturo Arizpe | Backend |
| Bernardo Gutiérrez | Backend de apoyo |
| Daniel González | Base de datos |
| Ana Clara Rocha | IA |
| Alan Ochoa | Calidad |
| Roberto Cruz | UX |
| Mario Yahir Martínez | Coordinación |
