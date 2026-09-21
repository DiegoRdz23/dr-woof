# Encargo 3 para Codex — Tres propuestas de diseño para la portada

**Rama:** `feat/diseno-codex` (nueva, desde `develop`)
**Fecha:** 21 de septiembre de 2026

---

## 0. Contexto

Dr. Woof es una plataforma de orientación veterinaria. El usuario describe los síntomas de su
mascota y recibe un nivel de urgencia con orientación sobre qué hacer.

Ya existe una interfaz funcionando, **pero a Diego no le convenció el diseño.** No es un problema
técnico: funciona, es accesible y está probada. Le falta carácter.

Tu trabajo es proponer **tres direcciones visuales distintas** para la **pantalla de inicio**, de
modo que Diego pueda verlas lado a lado y elegir.

---

## 1. Quién usa esto

Una persona asustada, frecuentemente de noche, con un celular en la mano y su mascota enferma
enfrente. No está navegando: está haciendo **triage bajo estrés**.

Eso descarta dos extremos:

- Lo **infantil** (huellitas, tipografía redondeada, pasteles). Resta confianza cuando alguien
  tiene miedo.
- Lo **frío de expediente clínico**. Tampoco: no es un sistema hospitalario, es una persona
  preocupada por su perro.

---

## 2. Qué entregar

Crea la carpeta `diseno/` en la raíz del repositorio con:

```
diseno/
├─ opcion-a.html
├─ opcion-b.html
├─ opcion-c.html
└─ README.md     ← una línea por opción: el nombre de la dirección y su idea
```

**Cada archivo debe ser autónomo:** HTML con su CSS embebido en `<style>`. No importes
`tokens.css` ni ningún archivo del proyecto. Son maquetas para mirar y comparar, no código que se
integre todavía. **No modifiques nada de `frontend/`.**

Usa contenido real, no «Lorem ipsum»:

- Título y texto de entrada
- El campo para describir síntomas y su botón
- Un ejemplo de resultado con urgencia **urgente** (mira la sección 4)
- El aviso de responsabilidad
- Un resumen de dos mascotas: «Leia · perro · Mestiza» y «Michi · gato»

---

## 3. Las tres opciones deben ser DISTINTAS, no variaciones

Tres tonos del mismo azul no son tres opciones. Cada una debe partir de una idea diferente sobre
qué debe sentir el usuario. Por ejemplo, y **no te limites a estos**:

- una que priorice **cercanía y calma**
- una que priorice **precisión y confianza profesional**
- una que priorice **claridad inmediata**, con muy pocos elementos y muy grandes

Escribe en el `README.md` cuál es la idea de cada una en una frase. Si no puedes nombrar la idea,
probablemente no es una dirección: es un ajuste de color.

### Lo que NO queremos ver

Estas combinaciones aparecen en todo lo que genera una IA y se notan. **Evítalas:**

- Fondo crema (#F4F1EA) + serif de display + acento terracota (#D97757)
- Negro casi puro + un solo acento verde ácido o bermellón
- Tarjetas idénticas con el mismo radio y la misma sombra gris suave en todo
- Etiquetas en MAYÚSCULAS ESPACIADAS encima de cada título
- Cadenas de metadatos unidas con puntos medios: «A · B · C»
- Flechitas «→» pegadas al texto de los botones

Si una opción tuya cae en alguna de esas, cámbiala.

---

## 4. Restricciones que NO se negocian

Estas vienen de seguridad del producto, no de gusto:

**El nivel de urgencia se comunica por TRES canales a la vez: color, palabra e ícono con forma
distinta.**

| Urgencia | Texto visible | Forma del ícono |
|---|---|---|
| leve | «Atención en casa» | círculo |
| moderado | «Consultar pronto» | triángulo |
| urgente | «Atención veterinaria inmediata» | cuadrado |

Cerca del **8 % de los hombres** no distingue bien rojo de verde. Si tu diseño comunica la
urgencia solo con color, está mal, por bonito que se vea.

**Contraste mínimo 4.5:1** entre texto y su fondo. Compruébalo, no lo supongas.

**El aviso de responsabilidad siempre visible** en el resultado, sin necesidad de desplazarse:

> «Esta orientación es informativa y no sustituye el diagnóstico de un médico veterinario.»

**Los campos de formulario a 16px exactos.** Con menos, Safari en iPhone acerca la pantalla sola al
tocarlos y el formulario se desacomoda.

**Debe funcionar a 375px de ancho.** Verifícalo, no lo asumas.

---

## 5. Convenciones

| Tema | Regla |
|---|---|
| Idioma de la interfaz | Español de México |
| Comentarios en el código | En español, explicando el *por qué* |
| Commits | `tipo(area): descripción en imperativo`, en español |
| Coautoría | **NO** agregues trailers de coautoría |
| Tipografías | Libres, de Google Fonts. Que la elección sea una decisión, no la primera que se te ocurra |

---

## 6. Al terminar

1. `git push -u origin feat/diseno-codex`
2. Avísale a Diego cómo verlas: con Live Server en la carpeta `diseno/`
3. Di en una frase por qué elegirías tú una de las tres. No te quedes en «depende del gusto»:
   tienes contexto del producto y tu opinión sirve.
