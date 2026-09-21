# Encargo 4 para Codex — Aplicar el estilo «Compañía» a las seis pantallas

**Rama:** `feat/estilo-compania` (nueva, desde `develop`)
**Fecha:** 21 de septiembre de 2026

---

## 0. Qué pasó

Se presentaron seis propuestas de diseño (tres tuyas, tres del otro agente). **Diego eligió la
opción «Compañía»** (`diseno-claude/a-compania.html`).

**El sistema de diseño ya está portado a los archivos reales.** No lo rehagas:

| Archivo | Qué ya trae |
|---|---|
| `frontend/css/tokens.css` | Paleta de papel cálido con ciruela, tipografías Fraunces + Outfit, radios redondeados |
| `frontend/css/componentes.css` | Botones de pastilla, `.avatar`, `.linea-contexto`, `.encabezado__huella`, pie claro |

**Tu trabajo es estructural, no de colores.** Si te dan ganas de cambiar un token, **no lo hagas**:
avísale a Diego. Un solo lugar define la paleta y así se queda.

⚠️ **Cambio de territorio:** para este encargo **sí trabajas en `frontend/`**. El otro agente se
sale de esa carpeta mientras dure. No toques `frontend/css/tokens.css` ni `componentes.css`.

---

## 1. Cómo ver el objetivo

Abre las dos, lado a lado, y compara:

```powershell
# Desde la raíz del repositorio
python -m http.server 5600
```

- **Objetivo:** `http://127.0.0.1:5600/diseno-claude/a-compania.html`
- **Estado actual:** `http://127.0.0.1:5600/frontend/index.html`

---

## 2. Lo que falta, pantalla por pantalla

### 2.1 Todas las pantallas

**El ícono de la marca va dentro de un círculo lleno.** Ya existe la clase; falta usarla:

```html
<a class="encabezado__marca" href="index.html">
  <span class="encabezado__huella">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">…</svg>
  </span>
  Dr. Woof
</a>
```

### 2.2 `index.html` — la portada

**Agregar la línea de contexto arriba del título.** Es lo que da la cercanía:

```html
<p class="linea-contexto">
  <span class="avatar avatar--chico">L</span>
  Consultando por <strong>Leia</strong> · perro, 2 años
</p>
```

**El título se personaliza.** En vez de «¿Qué le pasa a tu mascota?», debe decir
**«¿Cómo está Leia hoy?»** cuando hay una sola mascota registrada.

Reglas, en `frontend/js/inicio.js`:

| Situación | Título | Línea de contexto |
|---|---|---|
| Una mascota | «¿Cómo está Leia hoy?» | Visible, con sus datos |
| Varias mascotas | «¿Qué le pasa a tu mascota?» | Oculta; el selector ya pregunta cuál |
| Ninguna, o sin sesión | «¿Qué le pasa a tu mascota?» | Oculta |

> **Por qué importa.** Es el corazón de la propuesta elegida: la calidez no viene de la paleta,
> viene de que la interfaz conoce a la mascota por su nombre. Si esto no se hace, el rediseño
> queda en un cambio de color.

El nombre lo escribe el usuario: pínalo con `textContent`, **nunca** con `innerHTML`.

### 2.3 `pages/perfil.html` y `js/perfil.js` — Mis mascotas

Las fichas llevan **avatar con la inicial** del nombre, como en la maqueta:

```html
<span class="avatar">L</span>
```

Toma la inicial con `mascota.nombre.trim().charAt(0).toUpperCase()`. Si el nombre viniera vacío,
usa `?` en vez de dejar el círculo en blanco.

### 2.4 `js/historial.js` e `index.js` — entradas del historial

Cada entrada lleva el avatar de la mascota junto a la etiqueta de urgencia.

### 2.5 `pages/resultado.html`

La maqueta usa el nombre real en la orientación: «mantén a **Leia** abrigada». Eso lo redacta el
modelo, así que **no lo toques**. Lo que sí: que la línea de contexto de arriba (`#contexto`)
muestre el avatar junto al nombre.

### 2.6 `pages/registro.html` y `pages/sintomas.html`

Solo el encabezado con la huella y revisar que nada se vea roto con las formas redondeadas.

---

## 3. Lo que NO se toca

**El sistema de urgencia.** Color, palabra e ícono con forma distinta (círculo / triángulo /
cuadrado) se quedan exactamente como están. Cerca del 8 % de los hombres no distingue bien rojo de
verde: si la urgencia se comunicara solo con color, sería un defecto de seguridad, no de diseño.

**`frontend/css/tokens.css` y `frontend/css/componentes.css`.** Son la única fuente de verdad de la
paleta. Si algo te falta ahí, pídelo; no lo agregues por tu cuenta.

**El aviso de responsabilidad** sigue siempre visible en el resultado.

**Nada de `innerHTML`.** Todo el contenido se pinta con `createElement` y `textContent`: varios de
esos textos vienen del modelo de lenguaje o los escribió el usuario. Los doce módulos de
`frontend/js/` están limpios; que siga así.

---

## 4. Verificación antes de reportar

```powershell
# Sintaxis de los módulos
Get-ChildItem frontend\js\*.js | ForEach-Object {
  Copy-Item $_.FullName "$env:TEMP\$($_.BaseName).mjs" -Force
  node --check "$env:TEMP\$($_.BaseName).mjs"
}

# Que no se haya colado innerHTML
Select-String -Path frontend\js\*.js -Pattern "\.innerHTML\s*=|insertAdjacentHTML"
```

Y comprueba las seis pantallas a **375 px** de ancho. Si no puedes lanzar el navegador por la
restricción de procesos de tu entorno, **dilo**: el otro agente toma capturas y te reporta. No
marques como verificado algo que no corriste.

---

## 5. Convenciones

| Tema | Regla |
|---|---|
| Nombres | `camelCase` |
| Comentarios | **en español**, explicando el *por qué* |
| Commits | `tipo(area): descripción en imperativo`, en español |
| Coautoría | **NO** agregues trailers de coautoría |
| Terminal | PowerShell |

## 6. Al terminar

1. `git push -u origin feat/estilo-compania` y abre PR hacia `develop`
2. Di qué ejecutaste y qué no
3. Reporta cualquier punto donde la maqueta no alcanzó a definir algo y tuviste que suponer
