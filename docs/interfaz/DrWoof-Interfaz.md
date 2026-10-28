# Dr. Woof · Especificación de interfaz

Documento de referencia del diseño del sitio web de Dr. Woof, plataforma de orientación veterinaria asistida por inteligencia artificial. Reúne la identidad visual, los componentes, las siete pantallas con sus textos, la lógica de interacción, los datos que necesita cada pantalla y las animaciones.

| Dato | Detalle |
| --- | --- |
| Unidad de aprendizaje | Administración de Proyectos de Software |
| Grupo | 006 · Equipo C |
| Docente | Ing. Leticia Amalia Neira Tovar |
| Fecha | 21 de octubre de 2026 |
| Tecnología del frontend | HTML, CSS y JavaScript (EDT 1.5) |
| Backend y datos | Node.js con Express, Firebase Firestore y Firebase Auth |

## Índice

1. [Principios del diseño](#1-principios-del-diseño)
2. [Colores](#2-colores)
3. [Tipografía](#3-tipografía)
4. [Forma, espaciado y sombras](#4-forma-espaciado-y-sombras)
5. [Ilustraciones](#5-ilustraciones)
6. [Componentes](#6-componentes)
7. [Encabezados](#7-encabezados)
8. [Mapa de navegación](#8-mapa-de-navegación)
9. [Pantallas](#9-pantallas)
10. [Lógica de interacción](#10-lógica-de-interacción)
11. [Datos que consume la interfaz](#11-datos-que-consume-la-interfaz)
12. [Animaciones](#12-animaciones)
13. [Diseño adaptable](#13-diseño-adaptable)
14. [Accesibilidad](#14-accesibilidad)
15. [Correspondencia con el EDT](#15-correspondencia-con-el-edt)
16. [Marcadores y aviso de responsabilidad](#16-marcadores-y-aviso-de-responsabilidad)

---

## 1. Principios del diseño

- **Cercano, no clínico.** Mascotas ilustradas, colores cálidos y lenguaje sencillo; el usuario llega preocupado y la interfaz debe calmarlo.
- **La urgencia siempre visible.** Los tres niveles (leve, moderado, urgente) tienen color, posición y mensaje propios y se repiten igual en todas las pantallas.
- **Señalar antes que escribir.** El mapa del cuerpo y las respuestas rápidas reducen lo que el usuario tiene que redactar.
- **La IA explica.** Cada resultado muestra por qué se asignó el nivel y qué hacer.
- **Prudencia.** El aviso de responsabilidad aparece en todas las pantallas y las señales de alarma se revisan antes de enviar.

## 2. Colores

### 2.1 Paleta base

| Token | Valor | Uso |
| --- | --- | --- |
| `--teal` | `#0E6E7A` | Color principal: botones primarios, enlaces, resaltados, puntos activos |
| `--teal-hover` | `#0A5560` | Botón primario y enlaces al pasar el mouse |
| `--ink` | `#16211F` | Texto principal, botones oscuros, logotipo, burbuja del usuario |
| `--muted` | `#4F6366` | Texto secundario y descripciones |
| `--line` | `#E3ECEA` | Bordes de tarjetas, separadores |
| `--input-line` | `#D6E3E1` | Bordes de campos, chips y botones claros |
| `--mint-hl` | `#C6EEE4` | Franja de resaltado bajo palabras clave |
| `--mint` | `#D9F1EC` | Mancha del gato, anillo de enfoque de campos |
| `--mint-soft` | `#EEF7F5` | Fondos suaves, burbujas del asistente, banda de ejemplos |
| `--mint-chip` | `#E4F4F1` | Etiqueta superior, avatar de cuenta |
| `--peach` | `#FBE3CC` | Mancha del perro, bloque de cierre |
| `--peach-soft` | `#FFF6EC` | Fondo del mapa del cuerpo, tarjeta del paso 01 |
| `--rose-soft` | `#FDF0EE` | Tarjeta del paso 03 |
| `--lilac-soft` | `#F2F0FA` | Chip de zona Piel, avatar de especie Otro |
| `--accent` | `#5ED3C4` | Huella del logotipo, botón de cartilla, anillo del avatar |
| `--white` | `#FFFFFF` | Fondo general de todas las pantallas |

### 2.2 Niveles de urgencia

| Nivel | Texto de etiqueta | Fondo de etiqueta | Borde de etiqueta flotante | Color fuerte | Celda del historial |
| --- | --- | --- | --- | --- | --- |
| Leve | `#1F6B47` | `#EAF6EF` | `#7CC3A0` | `#2E8B5E` | `#7CC3A0` |
| Moderado | `#8A4F00` | `#FFF1DC` | `#E3A13C` | `#9A5B00` (resultado) / `#B36A00` (medidor) | `#E3A13C` |
| Urgente | `#A3221B` | `#FDECEA` | `#E58A83` | `#C8443B` | `#E58A83` |

Escala de tres segmentos inactiva: `#CDEBDB`, `#F8DDB0`, `#F5C3BE`. Segmento apagado en el resultado: `#E9EFEE`.

### 2.3 Variables CSS

```css
:root {
  --teal: #0E6E7A;
  --teal-hover: #0A5560;
  --ink: #16211F;
  --muted: #4F6366;
  --line: #E3ECEA;
  --input-line: #D6E3E1;
  --mint-hl: #C6EEE4;
  --mint: #D9F1EC;
  --mint-soft: #EEF7F5;
  --mint-chip: #E4F4F1;
  --peach: #FBE3CC;
  --peach-soft: #FFF6EC;
  --rose-soft: #FDF0EE;
  --lilac-soft: #F2F0FA;
  --accent: #5ED3C4;

  --leve-fg: #1F6B47;     --leve-bg: #EAF6EF;     --leve-strong: #2E8B5E;
  --mod-fg: #8A4F00;      --mod-bg: #FFF1DC;      --mod-strong: #9A5B00;
  --urg-fg: #A3221B;      --urg-bg: #FDECEA;      --urg-strong: #C8443B;

  --radius-card: 28px;
  --radius-block: 32px;
  --radius-field: 16px;
  --radius-pill: 999px;
}
```

## 3. Tipografía

```html
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
```

| Uso | Fuente | Peso | Tamaño | Interlineado |
| --- | --- | --- | --- | --- |
| Título de portada | Bricolage Grotesque | 800 | `clamp(48px, 6.4vw, 88px)` | 0.98 |
| Título de pantalla | Bricolage Grotesque | 800 | `clamp(44px, 6vw, 76px)` | 1.0 |
| Título de sección | Bricolage Grotesque | 800 | `clamp(40px, 5vw, 60px)` | 1.0 |
| Título de tarjeta | Bricolage Grotesque | 700 a 800 | 20 a 24 px | 1.1 |
| Nivel en resultado | Bricolage Grotesque | 800 | `clamp(80px, 11vw, 160px)` | 0.88 |
| Nivel en medidor | Bricolage Grotesque | 800 | 44 px | 1.0 |
| Número de paso | Bricolage Grotesque | 800, contorno teal de 2 px | 64 px | 1.0 |
| Texto | Plus Jakarta Sans | 400 a 500 | 15 a 18 px | 1.55 |
| Botones, chips y etiquetas | Plus Jakarta Sans | 600 a 700 | 13 a 15 px | 1.0 |
| Sobretítulo | Plus Jakarta Sans | 700, mayúsculas, `letter-spacing: 0.12em` | 12 px | 1.0 |
| Nota pequeña | Plus Jakarta Sans | 400 | 12 a 13 px | 1.5 |

Los títulos en Bricolage usan `letter-spacing: -0.025em` (el nivel del resultado, `-0.03em`).

**Palabra resaltada.** En casi todos los títulos una palabra va en teal con una franja menta bajo la mitad inferior:

```css
.hl { background: linear-gradient(transparent 56%, #C6EEE4 56%); color: #0E6E7A; padding: 0 4px; }
```

## 4. Forma, espaciado y sombras

| Elemento | Valor |
| --- | --- |
| Ancho máximo del contenido | 1280 px, centrado |
| Margen lateral | 32 px |
| Separación entre secciones | 48 a 88 px |
| Separación entre tarjetas | 16 a 24 px |
| Relleno de tarjetas | 22 a 36 px |
| Radio de tarjetas | 28 px |
| Radio de bloques de color | 32 a 36 px |
| Radio de campos | 16 px |
| Radio de botones, chips y etiquetas | 999 px |
| Altura de botones | 44 px (normal), 46 a 52 px (formulario), 56 px (acción principal) |
| Altura de chips | 40 px |
| Altura de campos | 52 px |
| Sombra de tarjeta destacada | `0 30px 60px -36px rgba(14,110,122,.5)` |
| Sombra de tarjeta al pasar el mouse | `0 24px 48px -24px rgba(14,110,122,.45)` |
| Sombra de etiqueta flotante | `0 10px 24px -12px rgba(0,0,0,.3)` |

## 5. Ilustraciones

Todas las ilustraciones son SVG propios, en estilo plano y redondeado. Son decorativas (`aria-hidden="true"`).

### 5.1 Logotipo

Cuadro de 40 px con radio 12 px en `--ink`, con una huella en `--accent`, seguido de "Dr. Woof" en Bricolage Grotesque 800 a 22 px.

```html
<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
  <g fill="#5ED3C4">
    <circle cx="6" cy="9" r="2.2"/><circle cx="10" cy="5.5" r="2.2"/>
    <circle cx="14" cy="5.5" r="2.2"/><circle cx="18" cy="9" r="2.2"/>
    <path d="M12 10.5c3 0 5.5 3.6 5.5 6 0 1.8-1.5 2.5-3 2.5-1 0-1.6-.5-2.5-.5s-1.5.5-2.5.5c-1.5 0-3-.7-3-2.5 0-2.4 2.5-6 5.5-6z"/>
  </g>
</svg>
```

La misma huella en blanco sobre círculo teal es el avatar de Dr. Woof IA.

### 5.2 Perro (vista frontal)

Cuerpo `#E3A15F`, orejas `#A8652E`, frente y pecho `#F3D9B5`, hocico `#F6E4C8`, mejillas `#F2A79B` al 60 %, lengua `#EF7A86`, collar teal con placa `#5ED3C4`. Los ojos llevan la clase `blink`.

```html
<svg viewBox="0 0 200 200" aria-hidden="true">
  <ellipse cx="50" cy="88" rx="20" ry="42" fill="#A8652E" transform="rotate(14 50 88)"/>
  <ellipse cx="150" cy="88" rx="20" ry="42" fill="#A8652E" transform="rotate(-14 150 88)"/>
  <path d="M52 200 Q56 142 100 140 Q144 142 148 200Z" fill="#E3A15F"/>
  <ellipse cx="100" cy="178" rx="18" ry="30" fill="#F3D9B5"/>
  <ellipse cx="100" cy="84" rx="54" ry="52" fill="#E3A15F"/>
  <ellipse cx="100" cy="62" rx="11" ry="30" fill="#F3D9B5"/>
  <ellipse cx="100" cy="106" rx="30" ry="22" fill="#F6E4C8"/>
  <g class="blink"><circle cx="78" cy="80" r="6" fill="#1E1E1E"/><circle cx="122" cy="80" r="6" fill="#1E1E1E"/></g>
  <circle cx="80" cy="78" r="2" fill="#fff"/><circle cx="124" cy="78" r="2" fill="#fff"/>
  <circle cx="68" cy="100" r="8" fill="#F2A79B" opacity="0.6"/><circle cx="132" cy="100" r="8" fill="#F2A79B" opacity="0.6"/>
  <ellipse cx="100" cy="97" rx="9" ry="6.5" fill="#2A2A2A"/>
  <path d="M88 108 Q100 118 112 108" fill="none" stroke="#2A2A2A" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M95 112 Q100 128 105 112Z" fill="#EF7A86"/>
  <rect x="62" y="136" width="76" height="14" rx="6" fill="#0E6E7A"/>
  <circle cx="100" cy="156" r="8" fill="#5ED3C4"/>
</svg>
```

### 5.3 Gato (vista frontal)

Pelaje `#858D96`, rayas `#6B727B`, orejas internas `#F4A9B4`, ojos `#9BD36B`, hocico y pecho `#F2F2F2`, nariz `#F08A9B`, collar `#E86A6A` con cascabel `#F2C14E`.

```html
<svg viewBox="0 0 200 200" aria-hidden="true">
  <path d="M60 200 Q62 136 100 132 Q138 136 140 200Z" fill="#858D96"/>
  <ellipse cx="100" cy="176" rx="20" ry="30" fill="#F2F2F2"/>
  <polygon points="48,72 58,18 92,48" fill="#858D96"/><polygon points="152,72 142,18 108,48" fill="#858D96"/>
  <polygon points="58,60 62,32 80,48" fill="#F4A9B4"/><polygon points="142,60 138,32 120,48" fill="#F4A9B4"/>
  <ellipse cx="100" cy="84" rx="54" ry="46" fill="#858D96"/>
  <path d="M92 44 L92 58 M100 42 L100 58 M108 44 L108 58" stroke="#6B727B" stroke-width="3" stroke-linecap="round"/>
  <g class="blink">
    <ellipse cx="78" cy="82" rx="9" ry="10" fill="#9BD36B"/><ellipse cx="122" cy="82" rx="9" ry="10" fill="#9BD36B"/>
    <ellipse cx="78" cy="83" rx="3" ry="7" fill="#1E1E1E"/><ellipse cx="122" cy="83" rx="3" ry="7" fill="#1E1E1E"/>
  </g>
  <ellipse cx="100" cy="104" rx="20" ry="13" fill="#F2F2F2"/>
  <path d="M95 97 L105 97 L100 103Z" fill="#F08A9B"/>
  <path d="M100 103 Q94 110 89 106 M100 103 Q106 110 111 106" fill="none" stroke="#2A2A2A" stroke-width="2" stroke-linecap="round"/>
  <path d="M78 102 L48 96 M78 107 L48 110 M122 102 L152 96 M122 107 L152 110" stroke="#2A2A2A" stroke-width="1.5" stroke-linecap="round" opacity="0.7"/>
  <rect x="68" y="126" width="64" height="11" rx="5" fill="#E86A6A"/>
  <circle cx="100" cy="143" r="6" fill="#F2C14E"/>
</svg>
```

### 5.4 Perro de perfil (mapa del cuerpo)

Mismos colores que el perro frontal; patas traseras en `#CF8A4C` para dar profundidad, panza `#F3D9B5`, collar teal en el cuello. La cola lleva la clase `wag`.

```html
<svg viewBox="0 0 400 260" aria-hidden="true">
  <path class="wag" d="M118 116 Q74 92 84 44" fill="none" stroke="#E3A15F" stroke-width="16" stroke-linecap="round"/>
  <rect x="128" y="160" width="26" height="80" rx="13" fill="#CF8A4C"/>
  <rect x="258" y="160" width="26" height="80" rx="13" fill="#CF8A4C"/>
  <rect x="160" y="160" width="26" height="82" rx="13" fill="#E3A15F"/>
  <rect x="290" y="160" width="26" height="82" rx="13" fill="#E3A15F"/>
  <rect x="108" y="92" width="214" height="98" rx="49" fill="#E3A15F"/>
  <ellipse cx="215" cy="168" rx="70" ry="20" fill="#F3D9B5"/>
  <rect x="282" y="104" width="34" height="14" rx="6" fill="#0E6E7A" transform="rotate(-62 299 111)"/>
  <circle cx="322" cy="80" r="48" fill="#E3A15F"/>
  <ellipse cx="364" cy="98" rx="30" ry="21" fill="#F6E4C8"/>
  <ellipse cx="300" cy="90" rx="16" ry="34" fill="#A8652E"/>
  <ellipse cx="388" cy="90" rx="8" ry="6" fill="#2A2A2A"/>
  <circle class="blink" cx="336" cy="68" r="6" fill="#1E1E1E"/>
  <path d="M360 110 Q372 118 384 110" fill="none" stroke="#2A2A2A" stroke-width="2.5" stroke-linecap="round"/>
</svg>
```

### 5.5 Manchas de fondo

Cada mascota va sobre una mancha de forma irregular que cambia lentamente: durazno `--peach` para el perro, menta `--mint` para el gato.

```css
.blob { border-radius: 46% 54% 52% 48% / 55% 45% 55% 45%; animation: morph 10s ease-in-out infinite; }
```

## 6. Componentes

### 6.1 Botones

| Variante | Fondo | Texto | Borde | Al pasar el mouse |
| --- | --- | --- | --- | --- |
| Primario | `--teal` | Blanco | Ninguno | Fondo `--teal-hover`, sube 2 px |
| Oscuro | `--ink` | Blanco | Ninguno | Fondo negro, sube 2 px |
| Claro | Blanco | `--ink` | `--input-line` | Borde teal, sube 2 px |
| Cartilla | `--accent` | `--ink` | Ninguno | Fondo `#7FDDD0` |
| Consultar a la IA | Degradado oscuro con brillo animado | Blanco, ícono ✦ | Ninguno | Sube 2 px |

```css
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px;
       min-height: 46px; padding: 0 22px; border-radius: 999px; font-weight: 600; font-size: 15px;
       text-decoration: none; border: 1px solid transparent; cursor: pointer; transition: transform .2s, background .2s; }
.btn:hover { transform: translateY(-2px); }
.btn-p { background: #0E6E7A; color: #fff; }  .btn-p:hover { background: #0A5560; }
.btn-d { background: #16211F; color: #fff; }  .btn-d:hover { background: #000; }
.btn-g { background: #fff; color: #16211F; border-color: #D6E3E1; }  .btn-g:hover { border-color: #0E6E7A; }
.shimmer { background: linear-gradient(90deg, #16211F 0%, #2C4A47 50%, #16211F 100%);
           background-size: 200% 100%; animation: shim 4s linear infinite; color: #fff; }
```

### 6.2 Chips y etiquetas

| Componente | Especificación |
| --- | --- |
| Chip | Altura 40 px, relleno 0 16 px, borde `--input-line`, fondo blanco, texto 14 px peso 600. Activo: fondo y borde `--ink`, texto blanco. |
| Chip de zona (portada e inicio) | Cabeza: fondo `#FFF1E2`, borde `#F3C99A`. Abdomen: fondo `--mint-chip`, borde `#9FD6CC`. Patas: fondo `#FDECEA`, borde `#F2C2BD`. Piel: fondo `--lilac-soft`, borde `#D3CDEB`. Activo: borde y texto teal. |
| Chip de zona (triaje) | Inactivo: blanco con borde `--input-line`. Activo: fondo y borde teal, texto blanco. |
| Etiqueta de nivel | Píldora con "● Nivel", 13 px peso 700, colores de la tabla 2.2. |
| Etiqueta flotante | Etiqueta de nivel con borde de 2 px, 15 px, sombra y animación `floaty`. Puede ir girada (por ejemplo, Leve a -8°). |
| Etiqueta superior | Píldora `--mint-chip` con texto teal y un punto teal pulsante a la izquierda. |
| Sobretítulo | 12 px, mayúsculas, peso 700, espaciado 0.12em, color `--muted` o el color de la sección. |

### 6.3 Tarjetas y bloques

| Componente | Especificación |
| --- | --- |
| Tarjeta | Fondo blanco, borde 1 px `--line`, radio 28 px. Con clase `lift`: sube 6 px y gana sombra teal al pasar el mouse. |
| Tarjeta destacada | Borde 2 px teal (bloque "Qué hacer"). |
| Tarjeta oscura | Fondo `--ink`, texto blanco, sobretítulo en `--accent` (cartilla digital). |
| Bloque de color | Radio 32 a 36 px, fondo `--peach`, `--peach-soft`, `--mint-soft`, `#FFF1DC` o `#FDECEA` según el contenido. |
| Tarjeta de aviso | Ícono cuadrado de 56 a 64 px con radio 18 a 20 px, sobretítulo de color, título Bricolage 22 px y enlace con flecha. |

### 6.4 Formularios

| Componente | Especificación |
| --- | --- |
| Etiqueta | 14 px, peso 600, 8 px sobre el campo. |
| Campo | Altura 52 px, radio 16 px, borde `--input-line`, texto 15 px. Al enfocar: borde teal y anillo `--mint` de 4 px. |
| Área de texto | Igual que el campo, altura mínima 120 a 130 px, relleno 14 px 16 px. |
| Selector segmentado | Botones redondeados de 48 px; el activo en `--ink` con texto blanco. |

### 6.5 Conversación

| Componente | Especificación |
| --- | --- |
| Burbuja del asistente | Fondo `--mint-soft`, radio `6px 22px 22px 22px`, ancho máximo 82 %, alineada a la izquierda. |
| Burbuja del usuario | Fondo `--ink`, texto blanco, radio `22px 6px 22px 22px`, alineada a la derecha. |
| Respuesta rápida | Píldora de 40 px con borde `--input-line`; la elegida con borde teal de 2 px y peso 700. |
| Indicador de análisis | Tres puntos teal de 7 px que saltan, seguidos de "Dr. Woof está analizando...". |
| Barra de mensaje | Píldora con borde `--line`, campo de texto, botón de micrófono (44 px, fondo `--mint-soft`) y botón de enviar (48 px, teal). |

### 6.6 Medidor de urgencia

Tres segmentos de 12 px de alto con separación de 6 px (`#CDEBDB`, `#F8DDB0`, `#F5C3BE`). Encima, un indicador circular de 26 px, fondo blanco y borde de 6 px del color del nivel. Se desplaza con `transition: left .6s cubic-bezier(.3,1.4,.5,1)` para dar un pequeño rebote. Bajo los segmentos, las palabras Leve, Moderado y Urgente en 12 px.

## 7. Encabezados

**Visitante (pantalla 0)**

| Izquierda | Centro | Derecha |
| --- | --- | --- |
| Logotipo | Consulta rápida · Cartilla digital · Ficha para tu veterinario | "Iniciar sesión" (texto) y botón oscuro "Crear cuenta gratis" |

**Usuario registrado (pantallas 2 a 6)**

| Izquierda | Derecha |
| --- | --- |
| Logotipo, enlaces Asistente IA · Mis mascotas · Historial | Avatar de cuenta (inicial) y botón "✦ Consultar a la IA" |

El enlace activo va en `--ink`, peso 700 y subrayado de 2 px. Los demás en `--muted`, peso 500.

## 8. Mapa de navegación

```
0 Página pública ──► 1 Inicio de sesión ──► 2 Inicio ──► 3 Perfil
       │                                     │  └──────► 6 Historial
       │ (consulta rápida sin registro)      ▼               ▲
       └───────────────────────────► 4 Triaje ──► 5 Resultado ┘
```

| # | Pantalla | Archivo de imagen | Código EDT |
| --- | --- | --- | --- |
| 0 | Página pública | `pantallas/0-pagina-publica.jpg` | Sin código |
| 1 | Registro e inicio de sesión | `pantallas/1-inicio-de-sesion.jpg` | 1.5.2.1 |
| 2 | Inicio con asistente de IA | `pantallas/2-inicio.jpg` | 1.5.2.6 |
| 3 | Perfil de la mascota | `pantallas/3-perfil.jpg` | 1.5.2.2 |
| 4 | Triaje visual de síntomas | `pantallas/4-triaje.jpg` | 1.5.2.3 |
| 5 | Resultado y orientación | `pantallas/5-resultado.jpg` | 1.5.2.4 |
| 6 | Historial de consultas | `pantallas/6-historial.jpg` | 1.5.2.5 |

---

## 9. Pantallas

Las medidas corresponden a una pantalla de escritorio de 1440 px de ancho.

### 0 · Página pública

![Página pública](pantallas/0-pagina-publica.jpg)

**Propósito.** Primer contacto con el sitio. Invita a señalar dónde le duele a la mascota y permite una consulta rápida sin crear cuenta.

**Estructura**

1. **Encabezado de visitante.**
2. **Sección principal**, dos columnas (texto 540 px mínimo, ilustración 460 px mínimo, separación 40 px).
   - **Columna de texto:**
     - Etiqueta superior: "Asistente veterinario con IA · gratis".
     - Título: "¿Dónde le duele a tu **mascota**?" (resaltada "mascota").
     - Subtítulo Bricolage 30 px gris `#5B6B6B`: "Señálalo y te decimos qué tan urgente es."
   - **Tarjeta "Consulta rápida"** (máximo 560 px, sombra destacada):
     - Encabezado: "Consulta rápida" a la izquierda, "Sin cuenta · en segundos" a la derecha.
     - Fila de chips: Perro (activo), Gato, Otro; separación de 12 px; Cachorro, Adulto (activo), Senior.
     - Fila de chips de zona: Cabeza, Abdomen (activo), Patas, Piel.
     - Área de texto con el texto de ejemplo "Describe lo que observas: qué hace, desde cuándo, si come o toma agua..."
     - Pie: "Esta consulta no se guarda." y botón primario "Consultar gratis →".
   - **Columna de ilustración** (alto mínimo 520 px):
     - Mancha durazno (78 % del ancho, arriba a la derecha) con el perro balanceándose.
     - Mancha menta (46 %, abajo a la izquierda) con el gato flotando.
     - Etiquetas flotantes: "● Leve" arriba a la izquierda (girada -8°), "● Moderado" arriba a la derecha y "● Urgente" abajo a la derecha.
     - Burbuja blanca con punto teal: "Señala dónde y te oriento."
3. **Banda de ejemplos.** Fondo `--mint-soft`.
   - Sobretítulo: "Puedes preguntar por cosas como".
   - Fila de chips que se desliza sola (`marquee`, 32 s): No quiere comer · Vomitó · Se rasca mucho · Cojea · Tose · Está decaído · Tiene diarrea · Le lloran los ojos · Bebe mucha agua. La lista se duplica para que el desplazamiento sea continuo.
4. **Tres pasos.**
   - Título: "Tres pasos, **menos de tres minutos**."
   - Tres tarjetas con número en contorno teal:

   | Número | Título | Texto | Fondo |
   | --- | --- | --- | --- |
   | 01 | Señala la zona | Toca en el mapa del cuerpo dónde notas el problema. | `--peach-soft` |
   | 02 | Cuéntale a Dr. Woof | Describe con tus palabras y revisa las señales de alarma. | `--mint-soft` |
   | 03 | Decide mejor | Leve, moderado o urgente, con el porqué de la recomendación. | `--rose-soft` |

5. **Dos formas de cuidar.**
   - Título: "Dos formas de cuidar, **tú eliges**."
   - Texto a la derecha: "Pregunta al momento cuando lo necesites, o crea una cuenta para llevar la cartilla de consultas de cada mascota."
   - **Tarjeta blanca "Consulta rápida"** (sobretítulo teal "Sin registro"):
     - Beneficios:
       - ✓ Señala la zona y recibe el nivel de urgencia al instante.
       - ✓ Justificación clara de cada recomendación.
       - ✓ Ideal para una duda puntual; no se guarda.
     - Botón claro "Hacer una consulta rápida".
   - **Tarjeta oscura "Cartilla digital"** (sobretítulo `--accent` "Con cuenta gratis"):
     - Beneficios:
       - ✓ Perfil de cada mascota.
       - ✓ Historial que detecta síntomas que se repiten.
       - ✓ Ficha lista para tu veterinario.
     - Botón "Crear mi cartilla →".
     - Mini cartilla blanca girada 3° y flotando: "Cartilla de [Mascota]", "Perro · [raza] · [edad]" y tres filas.
       - [fecha] · Abdomen, ● Moderado.
       - [fecha] · Piel, ● Leve.
       - [fecha] · Patas, ● Leve.
6. **Cierre.** Bloque `--peach`, radio 36 px.
   - Título: "Su salud, **en un solo lugar**."
   - Texto: "Registra a tus mascotas, lleva su cartilla y llega a la clínica con una ficha que resume síntomas, zona y nivel sugerido."
   - Botones: oscuro "Crear cuenta gratis" y claro transparente con borde oscuro "Solo quiero preguntar".
   - A la derecha, gato y perro juntos.
7. **Pie.** Logotipo y "ⓘ Dr. Woof ofrece orientación informativa y no sustituye el diagnóstico de un médico veterinario."

**Navegación**

| Acción | Destino |
| --- | --- |
| Consultar gratis / Hacer una consulta rápida / Solo quiero preguntar | 4 · Triaje |
| Iniciar sesión / Crear cuenta gratis / Crear mi cartilla | 1 · Inicio de sesión |
| Enlaces del encabezado | Desplazan a la sección correspondiente |

---

### 1 · Registro e inicio de sesión

![Registro e inicio de sesión](pantallas/1-inicio-de-sesion.jpg)

**Propósito.** Acceso a la cuenta para quien desea llevar la cartilla de sus mascotas.

**Estructura.** Dos columnas a toda la altura, separadas por una línea vertical `--line`.

- **Izquierda** (relleno 40 a 56 px):
  - Logotipo.
  - Escena de 340 px de alto: mancha durazno con el perro y mancha menta con el gato.
  - Burbuja flotante con punto teal pulsante: "¿Cómo está tu mascota hoy?"
  - Abajo:
    - Título: "Entiende a tu mascota **antes** de ir al veterinario."
    - Texto: "Señala dónde le duele, describe lo que observas y recibe en minutos una orientación clara: leve, moderado o urgente, con el porqué."
    - Aviso de responsabilidad.
- **Derecha** (formulario centrado, máximo 420 px):
  - Título Bricolage 40 px: "Bienvenido de nuevo".
  - Subtítulo: "Inicia sesión para hablar con Dr. Woof."
  - Campo "Correo electrónico" con el texto de ejemplo "tucorreo@ejemplo.com".
  - Campo "Contraseña" con el enlace "¿Olvidaste tu contraseña?" alineado a la derecha.
  - Botón oscuro de 52 px "Entrar →".
  - Separador con línea: "¿Primera vez aquí?"
  - Botón claro "Crear una cuenta gratis".
  - Enlace centrado "Solo quiero hacer una consulta rápida".

**Estados.** Los campos muestran el anillo de enfoque. Los errores (correo inválido, contraseña incorrecta) se muestran bajo el campo en `--urg-fg`, 13 px.

**Navegación**

| Acción | Destino |
| --- | --- |
| Entrar | 2 · Inicio |
| Crear una cuenta gratis | 3 · Perfil (alta de la primera mascota) |
| ¿Olvidaste tu contraseña? | Flujo de recuperación de Firebase Auth |
| Solo quiero hacer una consulta rápida | 4 · Triaje |

---

### 2 · Inicio con asistente de IA

![Inicio con asistente de IA](pantallas/2-inicio.jpg)

**Propósito.** Pantalla principal del usuario registrado. El asistente ocupa el centro: se elige la mascota, la zona y se describen los síntomas.

**Estructura**

1. **Encabezado de usuario.**
2. **Bloque central** (texto centrado, máximo 820 px):
   - **Fondo:**
     - Tres anillos concéntricos centrados detrás del título: 760 px (línea `#BFE3DD`), 560 px (punteado `#CFEAE5`, gira en 60 s) y 380 px.
     - Perro sobre mancha durazno de 260 px asomándose por la izquierda.
     - Gato sobre mancha menta de 240 px asomándose por la derecha.
   - **Texto:**
     - Etiqueta superior: "Hola, [Nombre] · tu asistente está listo".
     - Título: "¿Qué le pasa hoy a **tu mejor amigo**?"
     - Texto: "Elige la zona o cuéntale a Dr. Woof lo que observas. La IA analiza los síntomas y te dice qué tan urgente es buscar atención."
   - **Caja del asistente** (tarjeta con sombra destacada):
     - Arriba a la izquierda: avatar pulsante de Dr. Woof IA, "Dr. Woof IA" y "● En línea · responde en segundos" en verde.
     - Arriba a la derecha: selector de mascotas. Cada opción tiene avatar circular con inicial, nombre y especie. La activa lleva borde teal de 2 px y fondo `--mint-chip`.
     - Área de texto sin borde con el ejemplo "Ej. Desde ayer no quiere comer, está decaído y vomitó dos veces..."
     - Abajo: chips de zona "◉ Cabeza", "◉ Abdomen", "◉ Patas", "◉ Piel", botón de micrófono y botón primario "Analizar →".
   - Aviso de responsabilidad centrado.
3. **Tarjetas de aviso** (dos columnas):

   | Tarjeta | Fondo | Ícono | Sobretítulo | Título | Enlace |
   | --- | --- | --- | --- | --- | --- |
   | Patrón | `#FFF1DC` | Pulso blanco sobre `#E3A13C`, flotando | PATRÓN DETECTADO | [Mascota 1]: 3 consultas con vómito en 30 días | Ver en el historial → |
   | Emergencia | `#FDECEA` | Alerta blanca sobre `#C8443B`, pulsando | ¿ES UNA EMERGENCIA? | Dificultad para respirar, convulsiones o sangrado: acude de inmediato. | Revisar señales de alarma → |

   La tarjeta de patrón solo aparece si existe un patrón (ver 10.4).
4. **Últimas orientaciones.**
   - Título: "Últimas orientaciones". A la derecha, el enlace "Ver historial completo".
   - Cuadrícula de 4 columnas:
     - Tres tarjetas, cada una con avatar circular con inicial, etiqueta de nivel, nombre de la mascota y "Zona · [fecha]".
     - Una tarjeta con borde punteado `#BFE3DD`: "⊕ Agregar mascota".
   - Las tarjetas entran escalonadas.

**Estados**
- **Sin mascotas registradas:** la caja del asistente muestra "Agrega tu primera mascota" y lleva a 3 · Perfil.
- **Sin consultas:** la sección "Últimas orientaciones" muestra solo la tarjeta de agregar.

**Navegación**

| Acción | Destino |
| --- | --- |
| Analizar / chip de zona / Consultar a la IA | 4 · Triaje, con la mascota y zona elegidas |
| Revisar señales de alarma | 4 · Triaje |
| Mis mascotas / Agregar mascota | 3 · Perfil |
| Historial / Ver historial completo / Ver en el historial | 6 · Historial |
| Tarjeta de orientación | 5 · Resultado de esa consulta |

---

### 3 · Perfil de la mascota

![Perfil de la mascota](pantallas/3-perfil.jpg)

**Propósito.** Alta y edición de cada mascota. Sus datos permiten que la orientación considere especie, edad y antecedentes.

**Estructura**

1. **Encabezado de usuario** (Mis mascotas activo).
2. **Pestañas de mascota:** [Mascota 1] (activa, fondo `--ink`), [Mascota 2] y botón punteado "⊕" con `aria-label="Agregar mascota"`.
3. **Columna izquierda** (máximo 460 px):
   - **Avatar de 300 px:**
     - Anillo exterior `--accent` de 2 px.
     - Anillo punteado teal a 14 px hacia dentro, girando en 30 s.
     - Círculo interior con fondo según especie y la ilustración entrando con efecto `pop`:

       | Especie | Fondo | Ilustración |
       | --- | --- | --- |
       | Perro | `--peach` | Perro frontal |
       | Gato | `--mint` | Gato frontal |
       | Otro | `--lilac-soft` | Huella teal de 90 px |

     - Botón circular oscuro de 48 px con ícono de cámara y borde blanco de 4 px, abajo a la derecha (`aria-label="Cambiar foto"`).
   - Nombre de la mascota en Bricolage 56 px.
   - Nota del asistente (fondo `--mint-soft`, avatar pulsante): "Dr. Woof usará estos datos para que cada orientación considere la especie, la edad y los antecedentes de tu mascota. Solo tú puedes verlos."
4. **Columna derecha, formulario:**
   - Título Bricolage 32 px: "Perfil de la mascota".
   - Cuadrícula de dos columnas:
     - Nombre ("Nombre de tu mascota").
     - Especie: botones Perro, Gato, Otro.
     - Raza ("Ej. mestizo, labrador...").
     - Edad ("Años").
   - Antecedentes básicos ("Vacunas, alergias, enfermedades previas...").
   - Tres tarjetas informativas:

     | Tarjeta | Texto | Fondo |
     | --- | --- | --- |
     | Especie | Ajusta las preguntas y el mapa del cuerpo. | `--peach-soft` |
     | Edad | Cachorros y seniors se valoran con más cautela. | `--mint-soft` |
     | Antecedentes | Aparecen en la ficha para el veterinario. | `--lilac-soft` |

   - Botones a la derecha: claro "Cancelar" y oscuro "Guardar mascota".

**Validaciones.** Nombre y especie son obligatorios. Edad acepta números de 0 a 30. Antecedentes es opcional, máximo 500 caracteres.

**Navegación**

| Acción | Destino |
| --- | --- |
| Guardar mascota / Cancelar | 2 · Inicio |
| Pestaña de otra mascota | Carga su perfil en la misma pantalla |

---

### 4 · Triaje visual de síntomas

![Triaje visual de síntomas](pantallas/4-triaje.jpg)

**Propósito.** Pantalla central del servicio. El usuario señala la zona en el mapa del cuerpo, conversa con Dr. Woof y revisa las señales de alarma antes de enviar.

**Estructura.** Dos columnas: principal (640 px mínimo) y lateral (340 px mínimo), separación 24 px.

**Columna principal**

1. **Mapa del cuerpo.** Bloque `--peach-soft`, radio 32 px, dos columnas internas.
   - **Texto:**
     - Sobretítulo `#A8652E`: "Paso 1 · Mapa del cuerpo".
     - Título Bricolage 32 px: "¿Dónde notas el problema en [Mascota 1]?"
     - Indicación: "Toca uno o varios puntos. Si no estás seguro, déjalo vacío."
     - Chips de las seis zonas.
   - **Mapa** (proporción 400 × 260):
     - Mancha durazno detrás del perro de perfil, con la cola en movimiento.
     - Seis puntos numerados de 40 px sobre el cuerpo:

       | Punto | Zona | Posición (izquierda, arriba) |
       | --- | --- | --- |
       | 1 | Cabeza | 82 %, 22 % |
       | 2 | Ojos y boca | 93 %, 42 % |
       | 3 | Pecho | 72 %, 60 % |
       | 4 | Abdomen | 52 %, 52 % |
       | 5 | Patas | 42 %, 86 % |
       | 6 | Piel y cola | 22 %, 20 % |

     - Punto inactivo: fondo `--ink`, borde blanco de 3 px. Punto activo: fondo teal con anillo pulsante (`ring`). Crece 15 % al pasar el mouse.
   - **Selección:** cada punto y su chip se activan juntos.
2. **Conversación.** Tarjeta.
   - Encabezado: avatar de Dr. Woof IA con anillo menta, "Dr. Woof IA" y "● Consulta para [Mascota 1]".
   - Mensajes, que entran escalonados (0.2 s, 0.6 s, 1 s y 1.4 s):
     1. Asistente: "¡Hola! Soy Dr. Woof. Marcaste **[zonas]**. Cuéntame qué has notado." Las zonas se actualizan con la selección.
     2. Usuario: la descripción escrita.
     3. Asistente: "Gracias por contarme. ¿Desde cuándo notas estos síntomas?", con respuestas rápidas Hoy, 1 a 3 días, Más de 3 días.
     4. Indicador: "Dr. Woof está analizando..."
   - Barra de mensaje: "Agrega más detalles o responde a Dr. Woof...", botón de micrófono y botón de enviar.

**Columna lateral**

1. **Ficha de la mascota** (tarjeta centrada): avatar circular de 130 px con fondo durazno, nombre, "Perro · [raza] · [edad]" y enlace "Ver perfil".
2. **Medidor en vivo** (tarjeta):
   - Sobretítulo "Medidor en vivo".
   - Nivel en Bricolage 44 px con el color del nivel.
   - Escala de tres segmentos con indicador (ver 6.6).
   - Nota: "Estimación preliminar. El nivel final lo asigna Dr. Woof IA al enviar."
3. **¿Es una emergencia?** (bloque `#FDECEA`, radio 28 px):
   - Ícono rojo pulsante y título Bricolage 20 px.
   - Cinco casillas de señales de alarma:
     1. Dificultad para respirar
     2. Convulsiones o desmayo
     3. Sangrado abundante
     4. Comió algo tóxico
     5. Abdomen hinchado y duro
   - Casilla inactiva: fondo blanco, borde `#F2D3CF`, cuadro vacío con borde `#E58A83`.
   - Casilla activa: fondo `#C8443B`, texto blanco, cuadro blanco con palomita roja; se sacude una vez.
   - Si hay al menos una marcada, aparece debajo un recuadro `#A3221B`: "**Acude de inmediato a un veterinario.** Con esta señal no esperes la orientación completa."
4. **Envío:**
   - Botón primario de 56 px: "Ver mi orientación →".
   - Aviso de responsabilidad centrado.

**Navegación**

| Acción | Destino |
| --- | --- |
| Ver mi orientación | 5 · Resultado (después de recibir la respuesta del LLM) |
| Ver perfil | 3 · Perfil |

---

### 5 · Resultado y orientación

![Resultado y orientación](pantallas/5-resultado.jpg)

**Propósito.** Entrega el nivel de urgencia sugerido, su justificación legible y una ficha para llevar al veterinario.

**Estructura**

1. **Encabezado de usuario.**
2. **Bloque superior**, dos columnas.
   - **Izquierda:**
     - Avatar de Dr. Woof IA y "Dr. Woof analizó los síntomas de **[Mascota 1]** · [fecha y hora]".
     - Sobretítulo: "Nivel de urgencia sugerido".
     - Nivel en Bricolage 800 de hasta 160 px, con el color fuerte del nivel. Entra con `slam`.
     - Píldora oscura de 20 px con un círculo del color del nivel, un reloj y el mensaje del nivel.
   - **Derecha:**
     - Escena de 260 px: mancha con el color suave del nivel, perro balanceándose y etiqueta flotante blanca "✓ Análisis listo".
     - Escala de tres segmentos de 10 px: el del nivel activo pintado con su color, los demás `#E9EFEE`. Se llenan con `grow`.
     - Debajo, Leve, Moderado y Urgente; el activo con su color.
     - Botones: claro "⊕ Nueva consulta" y oscuro "Ver historial".
3. **Tres tarjetas** (cuadrícula de 3, entrada escalonada):

   | Tarjeta | Ícono | Contenido |
   | --- | --- | --- |
   | ¿Por qué? | "i" teal sobre `--mint-soft` | Justificación generada por la IA y lista de factores. Cada factor lleva nombre, etiqueta "Eleva" (rojo o ámbar) o "Reduce" (verde) y barra de 6 px que crece. |
   | Qué hacer (borde teal 2 px) | Estetoscopio blanco sobre teal | Tres pasos con punto de color: **Ahora** (teal), **Próximas 24 h** (ámbar), **Si empeora** (rojo): "Vomita sangre, no se levanta o le cuesta respirar: acude de inmediato." |
   | Lo que describiste | Documento `#A8652E` sobre `#FFF1E2` | Chips de zona y duración, y la descripción del usuario entre comillas. |

4. **Ficha para el veterinario.** Bloque `--mint-soft`, radio 36 px.
   - **Izquierda:**
     - Sobretítulo: "Nuevo · Para tu veterinario".
     - Título: "Lleva esta valoración **a la clínica**."
     - Texto: "Una ficha de una página con los datos de [Mascota 1], los síntomas, la zona y el nivel sugerido. Descárgala o deja que el veterinario escanee el código."
     - Botones: primario "Descargar PDF" y claro "Compartir".
   - **Derecha:** tarjeta blanca girada -2° y flotando.
     - Encabezado "Ficha de valoración" con etiqueta de nivel y línea inferior de 2 px `--ink`.
     - Avatar, nombre y "Perro · [raza] · [edad]".
     - Filas con separador punteado: Zona, Síntomas, Desde, Señales de alarma.
     - Recuadro con código QR y el texto "El veterinario escanea y ve la ficha en su pantalla."
5. **Pie:** aviso de responsabilidad a la izquierda y "✓ Guardado en el historial de [Mascota 1]" a la derecha.

**Variantes por nivel**

| Nivel | Color fuerte | Fondo suave | Mensaje de la píldora |
| --- | --- | --- | --- |
| Leve | `#2E8B5E` | `#EAF6EF` | Observa en casa y vigila cambios |
| Moderado | `#9A5B00` | `#FFF1DC` | Consulta pronto a tu veterinario |
| Urgente | `#C8443B` | `#FDECEA` | Acude de inmediato a un veterinario |

**Consulta rápida sin cuenta.** Se oculta "✓ Guardado en el historial" y "Ver historial" se reemplaza por "Crear cuenta para guardarla".

**Navegación**

| Acción | Destino |
| --- | --- |
| Nueva consulta | 4 · Triaje |
| Ver historial | 6 · Historial |
| Descargar PDF | Descarga la ficha |
| Compartir | Menú de compartir del navegador |

---

### 6 · Historial de consultas

![Historial de consultas](pantallas/6-historial.jpg)

**Propósito.** Cartilla de consultas por mascota, ordenada en línea de tiempo para dar seguimiento a síntomas recurrentes.

**Estructura.** Dos columnas: izquierda (340 a 440 px) y derecha (560 px mínimo), separación 48 px.

**Columna izquierda**
1. Título: "La historia de **su salud**." (`clamp(44px, 4.4vw, 58px)`).
2. Texto: "Cada orientación queda guardada con los síntomas, el nivel sugerido y la justificación de la IA, para dar seguimiento a lo que se repite."
3. Filtros: Todas (activo), [Mascota 1], [Mascota 2].
4. Escena de 240 px con perro y gato sobre manchas.
5. Tarjeta `--mint-soft`: avatar de Dr. Woof, "¿Notas algo nuevo o que se repite?" y el enlace "Consultar a Dr. Woof".

**Columna derecha**
1. **Patrón detectado** (bloque `#FFF1DC`):
   - Ícono de pulso de 56 px con anillo ámbar pulsante.
   - Sobretítulo "Patrón detectado".
   - Título: "[Mascota 1]: 3 consultas con vómito en 30 días".
   - Texto: "Un síntoma que se repite merece revisión, aunque cada vez haya sido leve."
   - Botón oscuro: "Generar ficha".
2. **Últimos 30 días** (tarjeta con borde):
   - Título y leyenda de colores (Leve, Moderado, Urgente).
   - Cuadrícula de 30 casillas cuadradas, 15 por fila, separación 6 px, radio 6 px.
   - Casilla sin consulta: `#F0F4F3`. Casilla con consulta: color de celda del nivel. Crece 30 % al pasar el mouse y muestra el nivel como título.
3. **Línea de tiempo:**
   - Agrupada por mes con sobretítulo [MES ACTUAL] o [MES ANTERIOR].
   - Cada fila tiene:
     - Fecha (60 px, alineada a la derecha).
     - Línea vertical `--line` con un círculo de 18 px y borde de 4 px del color del nivel.
     - Tarjeta con:
       - Avatar circular de 46 px con inicial (perro durazno, gato menta).
       - Nombre de la mascota.
       - "Zona · resumen del síntoma".
       - Etiqueta de nivel.
       - Flecha.
   - La tarjeta se desplaza 6 px a la derecha con borde teal al pasar el mouse. Las filas entran escalonadas cada 0.08 s.

**Estados**
- **Filtro activo:** la franja de 30 días, la línea de tiempo y el patrón muestran solo esa mascota.
- **Sin consultas:** mensaje "Aún no hay consultas para esta mascota" y botón "Consultar a Dr. Woof".
- **Sin patrón:** se oculta el bloque de patrón detectado.

**Navegación**

| Acción | Destino |
| --- | --- |
| Tarjeta de consulta | 5 · Resultado de esa consulta |
| Consultar a Dr. Woof | 4 · Triaje |
| Generar ficha | Descarga la ficha con las consultas del patrón |

---

## 10. Lógica de interacción

### 10.1 Zonas del cuerpo

```js
const ZONAS = [
  { id: 'cabeza',  etiqueta: 'Cabeza',      x: '82%', y: '22%' },
  { id: 'ojos',    etiqueta: 'Ojos y boca', x: '93%', y: '42%' },
  { id: 'pecho',   etiqueta: 'Pecho',       x: '72%', y: '60%' },
  { id: 'abdomen', etiqueta: 'Abdomen',     x: '52%', y: '52%' },
  { id: 'patas',   etiqueta: 'Patas',       x: '42%', y: '86%' },
  { id: 'piel',    etiqueta: 'Piel y cola', x: '22%', y: '20%' }
];
```

El usuario puede marcar varias zonas o ninguna. Las zonas elegidas se envían al backend junto con la descripción.

### 10.2 Señales de alarma

```js
const SENALES = [
  { id: 'resp', etiqueta: 'Dificultad para respirar' },
  { id: 'conv', etiqueta: 'Convulsiones o desmayo' },
  { id: 'sang', etiqueta: 'Sangrado abundante' },
  { id: 'toxi', etiqueta: 'Comió algo tóxico' },
  { id: 'abd',  etiqueta: 'Abdomen hinchado y duro' }
];
```

### 10.3 Medidor en vivo

Estimación preliminar en el navegador; el nivel final lo asigna el LLM.

```js
function nivelPreliminar(zonas, senales) {
  if (senales.length > 0) return { nivel: 'urgente',  posicion: '88%' };
  if (zonas.length === 0) return { nivel: 'leve',     posicion: '14%' };
  return { nivel: 'moderado', posicion: Math.min(42 + zonas.length * 6, 64) + '%' };
}
```

| Condición | Nivel | Posición del indicador |
| --- | --- | --- |
| Al menos una señal de alarma | Urgente | 88 % |
| Ninguna zona marcada | Leve | 14 % |
| Una o más zonas marcadas | Moderado | 48 % a 64 % según el número de zonas |

### 10.4 Detección de patrones

Se muestra un patrón cuando una misma mascota tiene **3 o más consultas en la misma zona en los últimos 30 días**, sin importar su nivel. El texto sigue la forma "[Mascota]: [n] consultas con [síntoma o zona] en 30 días".

### 10.5 Selector de especie

En 3 · Perfil, cambiar la especie cambia la ilustración y el color de fondo del avatar (ver la tabla de la pantalla 3).

### 10.6 Filtro del historial

Filtra la franja de 30 días, la línea de tiempo y el patrón por mascota. "Todas" muestra todo.

## 11. Datos que consume la interfaz

| Pantalla | Datos |
| --- | --- |
| 1 · Inicio de sesión | Correo y contraseña (Firebase Auth). |
| 2 · Inicio | Nombre del usuario; lista de mascotas (id, nombre, especie, etapa); últimas 3 consultas (mascota, zona, nivel, fecha); patrón detectado si existe. |
| 3 · Perfil | Mascota: nombre, especie (`perro`, `gato`, `otro`), raza, edad, antecedentes, foto opcional. |
| 4 · Triaje | Mascota seleccionada; zonas marcadas; descripción; duración (`hoy`, `1-3`, `mas-3`); señales de alarma marcadas. |
| 5 · Resultado | Respuesta del LLM: nivel, justificación, factores (nombre y efecto), recomendaciones (ahora, próximas 24 h, si empeora); más los datos enviados en el triaje y la fecha. |
| 6 · Historial | Consultas por mascota con fecha, zona, resumen, nivel; patrón detectado. |

Ejemplo de la respuesta que la pantalla 5 necesita mostrar:

```json
{
  "nivel": "moderado",
  "justificacion": "Texto legible generado por la IA.",
  "factores": [
    { "nombre": "Vómito repetido", "efecto": "eleva" },
    { "nombre": "Decaimiento, sin apetito", "efecto": "eleva" },
    { "nombre": "Sin señales de alarma", "efecto": "reduce" }
  ],
  "recomendaciones": {
    "ahora": "Recomendación inmediata de cuidado.",
    "proximas_24h": "Cuándo y cómo acudir al veterinario.",
    "si_empeora": "Señales para acudir de inmediato."
  }
}
```

El formato definitivo lo define el área de IA (EDT 1.6.1.3); la interfaz solo necesita estos campos.

## 12. Animaciones

| Nombre | Efecto | Duración | Dónde |
| --- | --- | --- | --- |
| `floaty` | Sube y baja 10 px | 4 a 5 s, infinito | Etiquetas flotantes, burbujas, gato, ficha |
| `sway` | Balanceo de ±3° desde la base | 6 s, infinito | Perro |
| `blink` | Parpadeo | Cada 5 s | Ojos de las mascotas |
| `wag` | Movimiento de cola | 0.8 s, infinito | Perro del mapa del cuerpo |
| `morph` | Cambio de forma | 10 s, infinito | Manchas de fondo |
| `up` | Entrada desde abajo con desvanecido | 0.6 a 0.8 s, escalonado | Títulos, tarjetas, mensajes, filas |
| `slam` | Entrada con escala | 0.9 s | Nivel en el resultado |
| `pop` | Aparición con rebote | 0.5 s | Avatar al cambiar especie |
| `grow` | Llenado horizontal | 1 a 1.2 s | Escala de nivel, barras de factores |
| `pulse` / `ring` | Anillo que se expande | 1.6 a 2 s, infinito | Puntos activos, íconos de alerta, avatares |
| `spin` | Giro completo | 30 a 60 s, infinito | Anillos punteados |
| `marquee` | Desplazamiento horizontal | 32 s, infinito | Banda de ejemplos |
| `shim` | Brillo que recorre el botón | 4 s, infinito | Botón "Consultar a la IA" |
| `typing` | Tres puntos que saltan | 1.2 s, infinito | Indicador de análisis |
| `shake` | Sacudida corta | 0.4 s | Señal de alarma al marcarse |

```css
@keyframes floaty  { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
@keyframes sway    { 0%,100% { transform: rotate(-3deg) } 50% { transform: rotate(3deg) } }
@keyframes blink   { 0%,93%,100% { transform: scaleY(1) } 96% { transform: scaleY(.1) } }
@keyframes wag     { 0%,100% { transform: rotate(-10deg) } 50% { transform: rotate(14deg) } }
@keyframes morph   { 50% { border-radius: 56% 44% 40% 60% / 45% 58% 42% 55% } }
@keyframes up      { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }
@keyframes slam    { from { opacity: 0; transform: scale(1.25) translateY(10px) } to { opacity: 1; transform: none } }
@keyframes pop     { from { opacity: 0; transform: scale(.7) } to { opacity: 1; transform: none } }
@keyframes grow    { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes pulse   { 0% { box-shadow: 0 0 0 0 rgba(14,110,122,.45) } 100% { box-shadow: 0 0 0 12px rgba(14,110,122,0) } }
@keyframes ring    { 0% { box-shadow: 0 0 0 0 rgba(14,110,122,.55) } 100% { box-shadow: 0 0 0 16px rgba(14,110,122,0) } }
@keyframes spin    { to { transform: rotate(360deg) } }
@keyframes marquee { to { transform: translateX(-50%) } }
@keyframes shim    { to { background-position: -200% 0 } }
@keyframes typing  { 0%,60%,100% { transform: translateY(0) } 30% { transform: translateY(-6px) } }
@keyframes shake   { 25% { transform: translateX(-4px) } 75% { transform: translateX(4px) } }

.fl    { animation: floaty 4s ease-in-out infinite; }
.sway  { transform-origin: 50% 100%; animation: sway 6s ease-in-out infinite; }
.blink { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
.wag   { transform-box: fill-box; transform-origin: 100% 100%; animation: wag .8s ease-in-out infinite; }
.up    { animation: up .8s cubic-bezier(.2,.7,.2,1) both; }
.u1 { animation-delay: .1s } .u2 { animation-delay: .25s } .u3 { animation-delay: .4s } .u4 { animation-delay: .55s }
.lift  { transition: transform .25s, box-shadow .25s; }
.lift:hover { transform: translateY(-6px); box-shadow: 0 24px 48px -24px rgba(14,110,122,.45); }

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

## 13. Diseño adaptable

| Ancho | Comportamiento |
| --- | --- |
| 1280 px o más | Contenido centrado a 1280 px; todas las columnas lado a lado. |
| 768 a 1279 px | Las columnas con ancho mínimo que ya no caben bajan a la siguiente fila (`flex-wrap`). Las cuadrículas reducen columnas (`repeat(auto-fit, minmax(...))`). |
| Menos de 768 px | Una sola columna. Los enlaces del encabezado pasan debajo del logotipo. Las ilustraciones decorativas laterales del inicio se ocultan. Los títulos se reducen con `clamp()`. La cuadrícula de 30 días se mantiene en 15 columnas. |

Reglas generales:
- Ningún elemento provoca desplazamiento horizontal.
- El mapa del cuerpo conserva su proporción 400 × 260 con `aspect-ratio`, y los puntos se ubican en porcentajes.
- Los botones de acción principal ocupan todo el ancho en celular.

## 14. Accesibilidad

- **Áreas de toque:** botones, chips y puntos del mapa miden al menos 40 a 44 px.
- **Contraste:** todo el texto cumple al menos 4.5:1. El texto gris usa `#4F6366`, no un gris más claro.
- **Formularios:** cada campo tiene `<label>`; los campos sin etiqueta visible usan una etiqueta oculta.
- **Botones de ícono:** micrófono, enviar, cámara y agregar llevan `aria-label`.
- **Estados de selección:** zonas, señales de alarma, especie y filtros usan `aria-pressed="true"` o `"false"`.
- **Botones reales:** los elementos interactivos son `<button>` o `<a href>`, nunca `<div>` con eventos.
- **Ilustraciones:** llevan `aria-hidden="true"`; el código QR lleva `role="img"` y `aria-label`.
- **Color:** los niveles se distinguen también por texto y posición en la escala, no solo por color.
- **Movimiento:** todas las animaciones se desactivan con `prefers-reduced-motion`.

## 15. Correspondencia con el EDT

| Pantalla | Tarea del EDT | Responsable |
| --- | --- | --- |
| 0 · Página pública | Adición a las seis pantallas | Frontend |
| 1 · Registro e inicio de sesión | 1.5.2.1 | Frontend |
| 2 · Inicio con asistente de IA | 1.5.2.6 | Frontend |
| 3 · Perfil de la mascota | 1.5.2.2 | Frontend |
| 4 · Triaje visual de síntomas | 1.5.2.3 | Frontend |
| 5 · Resultado y orientación | 1.5.2.4 | Frontend |
| 6 · Historial de consultas | 1.5.2.5 | Frontend |
| Conexión con el backend | 1.5.2.7 | Frontend y Backend |
| Identidad visual y guía de estilo | 1.3.3.2 y 1.3.3.4 | UX |
| Diseño de alta fidelidad | 1.3.3.3 | UX |
| Formato de respuesta del LLM | 1.6.1.3 | IA / LLM |
| Responsividad | 1.5.3.1 | QA |

## 16. Marcadores y aviso de responsabilidad

**Marcadores.** Los textos entre corchetes se sustituyen por datos reales:

| Marcador | Dato |
| --- | --- |
| `[Nombre]` | Nombre del usuario |
| `[Mascota 1]`, `[Mascota 2]`, `[Mascota]` | Nombre de la mascota |
| `[raza]`, `[edad]` | Datos del perfil |
| `[fecha]`, `[fecha y hora]` | Fecha de la consulta |
| `[MES ACTUAL]`, `[MES ANTERIOR]` | Nombre del mes |
| `[antecedentes]` | Antecedentes del perfil |

Las ilustraciones son propias y pueden reemplazarse por fotografías.

**Aviso de responsabilidad.** Aparece en todas las pantallas, en 12 a 13 px y color `--muted`, con el ícono ⓘ:

> Dr. Woof ofrece orientación informativa y no sustituye el diagnóstico de un médico veterinario.
