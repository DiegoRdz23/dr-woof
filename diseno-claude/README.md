# Tres propuestas de diseño — Claude

Maquetas autónomas para comparar. **No tocan `frontend/`**: cada archivo lleva su CSS dentro y
se puede abrir directo en el navegador.

Para verlas, desde la raíz del repositorio:

```powershell
python -m http.server 5600
```

Y abrir `http://127.0.0.1:5600/diseno-claude/`

---

| Archivo | Dirección | La idea en una frase |
|---|---|---|
| `a-compania.html` | **Compañía** | La calidez no viene de la paleta: viene de que la interfaz llama a tu mascota por su nombre. |
| `b-guardia.html` | **Guardia nocturna** | Las urgencias pasan de noche, cuando no hay a quién llamar. La pantalla es esa luz encendida. |
| `c-cartilla.html` | **Cartilla** | Todo dueño ya tiene este objeto en casa: la cartilla de vacunación. Esta es su versión digital. |

---

## Lo que las tres respetan

Vienen de seguridad del producto, no de gusto:

- **Urgencia por tres canales a la vez:** color, palabra e ícono con forma distinta
  (círculo / triángulo / cuadrado). Cerca del 8 % de los hombres no distingue bien rojo de verde.
- **Aviso de responsabilidad siempre visible** en el resultado.
- **Campos de formulario a 16px exactos**, para que Safari en iPhone no acerque la pantalla solo.
- **Contraste mínimo 4.5:1** entre texto y fondo.

## Notas por opción

**A · Compañía.** Papel cálido con ciruela profundo. El ciruela se eligió porque no se parece a
ninguno de los tres colores de urgencia: si la marca fuera verde o ámbar, alguien asustado podría
confundirla con un nivel de gravedad. Lo que de verdad da calidez aquí es el contenido —
«¿Cómo está Leia hoy?» en vez de «¿Qué le pasa a tu mascota?».

**B · Guardia nocturna.** Fondo oscuro cálido, con tono ciruela en vez de azul corporativo. El
ámbar es la única fuente de color cálido y funciona como lámpara: guía el ojo hasta el campo donde
se escribe. Es la más llamativa en proyector y la más arriesgada.

**C · Cartilla.** Papel manila, campos con línea impresa, datos en monoespaciada, y el veredicto
como un sello puesto a mano. Es la más aterrizada en el tema porque no parte de una app: parte de
un objeto que el usuario ya conoce.
