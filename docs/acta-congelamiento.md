# Dr. Woof · Acta de congelamiento del alcance

**Entregable 11** · Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006

| Campo | Valor |
| --- | --- |
| Fecha comprometida | 19 de octubre de 2026 |
| Fecha de firma | 28 de octubre de 2026 |
| Versión congelada | Rama `develop`, commit `b23af28`, publicada en https://dr-woof.vercel.app |
| Docente | Ing. Leticia Amalia Neira Tovar |
| Documentos de referencia | `docs/PLAN-DrWoof-21sep.md` (secciones 6.1 a 6.8), `docs/interfaz/DrWoof-Interfaz.md`, `docs/expediente-pruebas.md`, `docs/bitacora-ia.md` |

---

## 1. Propósito

Fijar el alcance con el que Dr. Woof se entrega y se demuestra el 1 de noviembre de 2026. A partir
de la firma de esta acta, el alcance no crece: lo que no esté en la sección 2 queda fuera de esta
versión, y cualquier cambio sigue el procedimiento de la sección 5.

> **Nota sobre la fecha.** El congelamiento estaba comprometido para el 19 de octubre. Se firma el
> 28 para registrar la versión que efectivamente se entrega y se demuestra, que además del alcance
> comprometido incluye una mejora de interfaz incorporada el 21 de octubre (sección 3). Esa mejora
> **no amplía el alcance**: la aceptación se mide contra la sección 2.

## 2. Línea base del alcance congelado

Es el alcance comprometido en el PLAN (secciones 6.2 y 6.4). Contra él se evalúan los entregables
y la aceptación del producto.

### 2.1 Interfaz web: seis pantallas

| # | Pantalla | Funcionalidad comprometida | Código EDT |
| --- | --- | --- | --- |
| 1 | Registro e inicio de sesión | Correo, contraseña y nombre, con validación de formato y longitud | 1.5.2.1 |
| 2 | Perfil de mascota | Alta y listado de las mascotas del usuario | 1.5.2.2 |
| 3 | Síntomas | Selección de mascota y descripción en lenguaje natural (mínimo 20 caracteres) | 1.5.2.3 |
| 4 | Resultado | Nivel de urgencia con color, orientación, señales de alarma y aviso de responsabilidad siempre visible | 1.5.2.4 |
| 5 | Historial | Consultas por mascota, de la más reciente a la más antigua | 1.5.2.5 |
| 6 | Inicio | Mascotas registradas, última consulta y acceso rápido a síntomas | 1.5.2.6 |

Reglas de interfaz que forman parte del alcance:

- La urgencia se comunica siempre con color, texto e ícono; nunca solo con color.
- El aviso de responsabilidad está siempre visible en la pantalla de resultado.
- Funciona en celular y en computadora.

### 2.2 Servicios de backend

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/health` | Público |
| POST | `/api/auth/register` | Público |
| GET | `/api/auth/me` | Con sesión |
| GET, POST | `/api/mascotas` | Con sesión |
| GET | `/api/mascotas/:id` | Con sesión |
| GET, POST | `/api/consultas` | Con sesión |

Detalle completo en `docs/entrega-backend.md`, que documenta además las rutas de la mejora de la
sección 3.

### 2.3 Base de datos

Firestore con tres colecciones (`usuarios`, `mascotas`, `consultas`). Las reglas niegan todo acceso
desde el navegador; solo el backend lee y escribe, y siempre filtra por el `uid` del token.

### 2.4 Motor de orientación con IA

| Elemento | Valor congelado |
| --- | --- |
| Modelo | `claude-haiku-4-5` |
| Prompt | `ia/prompt.md` v2 (21 de octubre de 2026) |
| Formato | Salidas estructuradas (`output_config.format`) con un reintento |
| Resultado medido | 100 % de respuestas válidas (`docs/bitacora-ia.md`, 28 de octubre) |

### 2.5 Red de seguridad clínica

- Lista fija de palabras críticas que elevan la consulta a «urgente».
- El aviso de responsabilidad lo escribe el backend, no el modelo.

### 2.6 Control de consumo

- 20 consultas por usuario por hora.

## 3. Mejoras entregadas fuera del alcance comprometido

### ME-01 · Rediseño de la interfaz (21 de octubre de 2026)

| Campo | Detalle |
| --- | --- |
| Tipo | **Mejora fuera del alcance comprometido** |
| Fecha | 21 de octubre de 2026 |
| Sustituye a | Estilo «Compañía» (ciruela, Fraunces y Outfit), aprobado el 21 de septiembre |
| Fuente | `docs/interfaz/DrWoof-Interfaz.md` y capturas en `docs/interfaz/pantallas/` |
| Integración | Pull request #5, fusionado en `develop` el 28 de octubre de 2026 |

**Tratamiento.** La mejora se entrega y se demuestra porque ya está integrada y probada, pero no
forma parte del compromiso:

- No modifica la línea base de la sección 2 ni los criterios de aceptación.
- Un defecto que afecte solo a la mejora no bloquea la aceptación del producto.
- Las pantallas de la mejora cumplen la funcionalidad comprometida de la sección 2.1; la
  correspondencia está en la sección 15 de `docs/interfaz/DrWoof-Interfaz.md`.

**Qué incluye**

- Nueva identidad visual: paleta teal, tipografías Bricolage Grotesque y Plus Jakarta Sans.
- Se agrega la pantalla 0 (página pública) con consulta rápida sin cuenta.
- La pantalla de síntomas pasa a ser un triaje visual con mapa del cuerpo, duración y señales de
  alarma.
- El resultado agrega factores, recomendaciones en tres momentos y ficha para el veterinario.
- El historial agrega la franja de 30 días y la detección de patrones.
- El backend pasa al contrato v2: `PUT /api/mascotas/:id`, `POST /api/consultas/rapida` y los
  campos `zonas`, `duracion`, `senales`, `factores` y `recomendaciones` (PLAN, sección 6.8). Solo
  se agregaron campos; las consultas guardadas con el contrato anterior se siguen leyendo.

**Justificación**

- La especificación de octubre entrega la interfaz de alta fidelidad que el entregable 5 dejó
  pendiente (la guía de estilo formal de UX de la tarea T8 no está en el repositorio), así que el entregable 8 queda
  alineado con un diseño documentado.
- El triaje visual reduce lo que una persona asustada tiene que escribir, y las señales de alarma
  marcadas refuerzan la red de seguridad clínica.
- La consulta rápida sin cuenta atiende al usuario que necesita una respuesta en ese momento y no
  quiere registrarse.

**Impacto verificado:** 36 pruebas unitarias, 9 verificaciones de integración, 11 de aislamiento y
14 de reglas aprobadas sobre la versión que incluye la mejora (`docs/expediente-pruebas.md`).

## 4. Fuera del alcance de esta versión

| ID | Elemento | Motivo |
| --- | --- | --- |
| FA-01 | Código QR en la ficha para el veterinario | Opcional según la especificación; la ficha se descarga o se comparte como texto |
| FA-02 | Foto de la mascota | Requiere almacenamiento de archivos, no contemplado en la arquitectura |
| FA-03 | Mapa del cuerpo para gato | Las zonas son las mismas; el dibujo de perro sirve como referencia |
| FA-04 | Pruebas automatizadas del frontend | Cubiertas por los recorridos en navegador del expediente (nivel N5) |
| FA-05 | Tratamiento de negaciones en la red clínica («no ha sangrado») | La red es conservadora por diseño; cambiarla antes de la entrega arriesga falsos negativos (`docs/bitacora-ia.md`) |

Estos elementos pueden proponerse para una versión posterior mediante el procedimiento de la
sección 5.

## 5. Control de cambios a partir del congelamiento

1. **No se agrega funcionalidad nueva** hasta la presentación y demostración final del 1 de
   noviembre de 2026.
2. **Solo se admiten correcciones de defectos**: algo que no funciona como describe la línea base
   de la sección 2. Cada corrección:
   - se registra en la tabla de defectos de `docs/expediente-pruebas.md`;
   - llega por pull request hacia `develop`;
   - no se fusiona si alguna de las pruebas de N1 a N3 falla.
3. Ajustes de despliegue y configuración necesarios para publicar la versión congelada se
   consideran parte de la entrega, no cambios de alcance.
4. Cualquier otra solicitud se documenta como solicitud de cambio, con impacto en tiempo y
   riesgo, y requiere la aprobación del líder del proyecto y del docente antes de iniciar.

## 6. Firmas

| Rol | Nombre | Firma | Fecha |
| --- | --- | --- | --- |
| Líder del proyecto | Mario Yahir Martínez | | |
| Responsable de frontend | Diego Rodríguez | | |
| Responsable de backend | Bernardo Gutiérrez | | |
| Responsable de base de datos | Daniel González | | |
| Responsable de IA | Ana Clara Rocha | | |
| Responsable de calidad y pruebas | Alan Ochoa | | |
| Responsable de UX | Roberto Cruz | | |
| Docente | Ing. Leticia Amalia Neira Tovar | | |
