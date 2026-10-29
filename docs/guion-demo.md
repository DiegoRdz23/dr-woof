# Dr. Woof · Guion de presentación y demostración

**Entregable 15** · Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006
Borrador del 28 de octubre de 2026

---

## 1. Datos generales

| Campo | Valor |
| --- | --- |
| Fecha | Domingo 1 de noviembre de 2026 |
| Duración | **15 min de presentación + 5 min de preguntas** *(supuesto: confirmar con el profesor)* |
| Reparto | 11 minutos de diapositivas y 4 de demostración en vivo |
| URL de la aplicación | https://dr-woof.vercel.app |
| Cuenta de demostración | Por crear (ver sección 4) |
| Modelo de IA | `claude-haiku-4-5` |

> Los nombres de quien presenta cada parte son sugerencias según el rol de cada integrante en el
> PLAN. El equipo decide el reparto final.

---

## 2. Esquema de diapositivas

### D1 · Portada · 0:30

- Dr. Woof: orientación veterinaria asistida por IA.
- Equipo C, Grupo 006, FIME UANL.
- Logotipo y perro/gato de la interfaz.

**Qué se dice:** presentación del equipo y una frase: «Dr. Woof le dice a una persona qué tan
urgente es lo que le pasa a su mascota».
**Presenta:** [integrante] *(sugerido: Mario, líder)*

### D2 · El problema y el usuario · 1:00

- Una persona asustada, muchas veces de noche, con el celular en la mano y su mascota enferma
  enfrente.
- No está navegando: está haciendo **triaje bajo estrés**.
- La pregunta real es una: ¿espero a mañana o salgo ya a la clínica?

**Qué se dice:** este usuario manda en cada decisión de producto y de diseño. Todo lo que sigue se
justifica por él.
**Presenta:** [integrante] *(sugerido: Roberto, UX)*

### D3 · La solución · 1:00

- Señalas la zona en el mapa del cuerpo, describes lo que ves y revisas las señales de alarma.
- Recibes **Leve, Moderado o Urgente**, con el porqué y qué hacer: ahora, en 24 h y si empeora.
- Dos modos: **consulta rápida** sin cuenta, o **cartilla digital** con historial por mascota.
- Ficha para llevar al veterinario.

**Qué se dice:** «Tres pasos, menos de tres minutos». No diagnostica: orienta, y siempre lo dice.
**Presenta:** [integrante]

### D4 · Arquitectura · 1:15

- Navegador (HTML, CSS y JavaScript) → **API Express** → **Firestore** y **Firebase Auth**.
- El backend es el **único** que lee y escribe la base de datos; las reglas niegan todo acceso
  directo desde el navegador.
- El backend llama al modelo de IA (`claude-haiku-4-5`) con salidas estructuradas.
- Despliegue en Vercel.

**Qué se dice:** el navegador solo se autentica y manda su token; el servidor verifica el token y
filtra por usuario antes de tocar un dato.
**Presenta:** [integrante] *(sugerido: Bernardo, backend)*

### D5 · Decisiones clave · 1:30

- **Red de seguridad clínica:** el nivel no lo decide el modelo solo. Si la descripción menciona
  una señal crítica (convulsión, sangrado, chocolate, atropello…) o se marca una señal de alarma,
  el sistema eleva a **urgente**.
- **Aislamiento con 404:** el recurso de otro usuario responde «no encontrado», nunca «prohibido»,
  para no revelar que existe.
- **Salidas estructuradas:** la API obliga al modelo a responder con el esquema; el formato no
  depende de la redacción del prompt.
- **Urgencia por tres canales:** palabra, color y posición en la escala. Nunca solo color: cerca
  del 8 % de los hombres no distingue bien rojo de verde.

**Qué se dice:** la regla dura solo puede equivocarse hacia el lado seguro. El aviso legal protege
al equipo; no protege a la mascota.
**Presenta:** [integrante]

### D6 · Resultados de las pruebas · 1:30

- **70 verificaciones automatizadas, 0 fallos** sobre la versión entregada: 36 unitarias,
  9 de integración, 11 de aislamiento entre usuarios y 14 de reglas de Firestore.
- Más 15 pruebas contra el Firebase real (5 de reglas y 10 de aislamiento), corridas el 21 de
  septiembre.
- Evaluación de la IA con el modelo real, 20 casos: **100 % de respuestas válidas** (meta: más
  del 90 %), sin necesitar reintentos.
- **0 urgencias reales clasificadas por debajo.** 17 de 20 niveles iguales al esperado.

**Qué se dice:** los 3 que no coinciden son falsos positivos **a propósito**: «no ha sangrado»
contiene «sangrado», y la red sube a urgente. Preferimos una visita de más que una de menos.
**Presenta:** [integrante] *(sugerido: Alan, pruebas)*

### D7 · Gestión del proyecto · 1:15

- 15 entregables comprometidos, del acta constitutiva (28 ago) a esta demostración (1 nov).
- Riesgos con disparador y plan B definidos de antemano (R1 a R7 del PLAN).
- **Mejora fuera del alcance (21 de octubre):** nueva especificación de interfaz (mapa del
  cuerpo, medidor en vivo, consulta rápida sin cuenta) y contrato v2 de la API. Se entrega, pero
  el compromiso sigue siendo el de las seis pantallas del PLAN (acta de congelamiento, sección 3).
- Estado de cada entregable al día de hoy *(actualizar el viernes 30)*.

**Qué se dice:** qué salió a tiempo, qué se atrasó y por qué; por qué el rediseño se registró como
mejora y no como ampliación del alcance.
**Presenta:** [integrante] *(sugerido: Mario)*

### D8 · Demostración en vivo · 4:00

Ver la sección 3.
**Presenta:** [integrante] *(sugerido: Diego, frontend)*, con otra persona narrando.

### D9 · Limitaciones y trabajo futuro · 1:00

- La red clínica no interpreta negaciones («no ha sangrado» sube a urgente).
- El mapa del cuerpo solo tiene dibujo de perro; la ficha no tiene código QR ni foto de la mascota.
- El frontend no tiene pruebas automatizadas propias; falta auditoría de accesibilidad con
  herramienta.
- Futuro: manejo de negaciones con pruebas que garanticen cero falsos negativos; validación con
  médicos veterinarios.

**Qué se dice:** son limitaciones conocidas y documentadas en el expediente de pruebas, no
sorpresas.
**Presenta:** [integrante]

### D10 · Cierre · 0:30

- «Su salud, en un solo lugar.»
- URL de la aplicación y código QR hacia ella.
- Agradecimiento y preguntas.

**Qué se dice:** una frase de cierre y abrir preguntas.
**Presenta:** [integrante] *(sugerido: Mario)*

**Tiempo total de diapositivas y demo:** 14:30, con 30 s de margen.

---

## 3. Guion de la demostración en vivo (4 minutos)

> Todo con la **URL desplegada**, no en local. La pantalla del proyector debe verse a distancia:
> zoom del navegador al 125 %.

### Paso 1 · Consulta rápida sin cuenta, caso leve · 0:00 a 1:00

1. Abrir la página pública.
2. En la tarjeta **Consulta rápida**: Perro, Adulto, zona **Piel**.
3. Escribir el caso 06 de la evaluación (urgencia esperada: **leve**):
   > Mi perro se rasca un poco más de lo normal, pero come, juega, duerme bien y su piel no tiene
   > heridas visibles.
4. **Consultar gratis →**. En el triaje, señalar el **medidor en vivo** («Moderado» preliminar por
   tener una zona marcada) y que el nivel final lo asigna la IA.
5. **Ver mi orientación →**. Mostrar el nivel **Leve** en verde, «¿Por qué?» con sus factores y
   «Qué hacer».

**Narración:** «Sin cuenta, en segundos, y esta consulta no se guarda».

> En la evaluación este caso dio leve **sin** zona marcada. Con la zona marcada hay que ensayarlo
> una vez; si sale moderado, quitar la zona.

### Paso 2 · Crear cuenta y registrar mascota · 1:00 a 1:45

1. **Crear cuenta para guardarla** → nombre, correo y contraseña.
2. Llega directo al perfil: nombre **Toby**, Perro, raza «mestizo», edad 4.
3. **Guardar mascota**.

**Narración:** «Solo tú ves los datos de tu mascota; el servidor lo garantiza, no el navegador».

> Usar un correo nuevo preparado para esto (ver sección 4), escrito con anticipación en una nota
> para pegarlo.

### Paso 3 · Consulta con señal de alarma · 1:45 a 3:00

1. Desde el inicio, **Analizar →** con Toby.
2. En el mapa del cuerpo marcar **Pecho**.
3. Escribir el caso 13 adaptado a perro (urgencia esperada sin señales: **moderado**):
   > Mi perro lleva dos días tosiendo varias veces al día y está menos activo, pero conserva el
   > apetito.
4. Duración: **1 a 3 días**.
5. En **¿Es una emergencia?** marcar **Dificultad para respirar**. Mostrar que aparece «Acude de
   inmediato a un veterinario» **antes** de enviar, y que el medidor salta a Urgente.
6. **Ver mi orientación →**. Mostrar:
   - **Urgente** en rojo, con palabra, color y posición en la escala (los tres canales).
   - Si el modelo había dicho menos, el aviso «Dr. Woof elevó el nivel a urgente por una señal de
     alarma».
   - La **ficha para el veterinario** y **Descargar PDF**.

**Narración:** «La misma tos, sin la señal, sería moderada. Con dificultad para respirar, el
sistema no deja que sea menos que urgente».

> El modelo recibe las señales marcadas, así que puede responder urgente por sí mismo; en ese
> caso no aparece el aviso de «elevó», pero el resultado es el mismo. No prometer el aviso en la
> narración.

### Paso 4 · Historial y patrón detectado · 3:00 a 4:00

1. **Cerrar sesión** e **iniciar sesión** con la **cuenta de demostración preparada** (sección 4).
2. Ir a **Historial**. Mostrar:
   - La franja de **últimos 30 días** con colores por nivel.
   - La línea de tiempo por mes.
   - El aviso **Patrón detectado**: «Veno: 4 consultas en Abdomen en 30 días».
3. **Generar ficha**.

**Narración:** «Un síntoma que se repite merece revisión aunque cada vez haya parecido leve».

> El patrón solo aparece con **3 o más consultas de la misma mascota en la misma zona en los
> últimos 30 días**. Eso no se puede generar en vivo sin gastar tiempo y cuota: se prepara antes.

---

## 4. Checklist previo

### Viernes 30 o sábado 31

- [ ] **URL desplegada** funcionando de punta a punta: registro, consulta y historial.
- [x] **Cuenta de demostración** (la de Diego) en la URL desplegada, con la mascota «Veno» (Perro) y
      **tres consultas con zona Abdomen**, por ejemplo:
  - Caso 10 (moderado): «Mi perro vomitó tres veces desde anoche y hoy no quiere comer, aunque
    todavía toma un poco de agua.»
  - Caso 19 (moderado): «Ayuda por favor, algo le pasa a mi perro desde la mañana y se ve
    diferente, pero no sé decir qué tiene.»
  - Caso 16 (esperado moderado; la red lo sube a urgente por «convulsiones» negada): «Mi perro
    tiene diarrea desde hace dos días, pero está consciente, sin convulsiones y todavía toma
    agua.» Sirve para mostrar el falso positivo en el historial si preguntan.
- [ ] Verificar que el aviso **Patrón detectado** aparece en Inicio y en Historial.
- [ ] **Correo nuevo** listo para el paso 2 (no reutilizar uno ya registrado: daría error).
- [ ] **Crédito de la API** revisado en la consola (*Gastos y facturación*): más de USD 1 libre.
- [ ] **Video de respaldo** de los 4 pasos grabado con la URL desplegada (3 a 4 min).
- [ ] Ensayo completo cronometrado. Ensayar con cuenta, no con consulta rápida (ver sección 5).
- [ ] Diapositivas en PDF además del archivo original, en una memoria USB.

### 30 minutos antes

- [ ] Conexión probada en el salón; datos móviles del celular listos para compartir.
- [ ] Abrir la URL para «despertar» el despliegue y hacer **una** consulta de prueba con la cuenta
      de demostración.
- [ ] Navegador en ventana limpia: sin extensiones visibles, sin marcadores personales, zoom 125 %.
- [ ] Pestañas abiertas en orden: diapositivas, página pública, nota con el correo y los textos
      de síntomas para copiar y pegar, video de respaldo.
- [ ] Notificaciones del sistema desactivadas.

---

## 5. Plan B

| Falla | Señal | Qué hacer |
| --- | --- | --- |
| **Sin internet** | La página no carga | Compartir datos del celular. Si tampoco, **reproducir el video de respaldo** y narrarlo en vivo. La app no funciona sin red: necesita Firebase y el modelo |
| **La IA no responde** | Mensaje de que el asistente no está disponible tras el reintento | Pulsar de nuevo una vez. Si persiste, saltar al paso 4 (historial ya preparado, no llama a la IA) y mostrar el resto en el video |
| **Límite de consultas** | Aviso de límite alcanzado (`429`) | Usar la otra cuenta o el video. Para evitarlo, ver abajo |
| **La IA tarda** | El indicador «Dr. Woof está analizando…» sigue después de 10 s | Narrar mientras espera qué está pasando: validación, modelo, red de seguridad. No recargar la página |
| **El despliegue cae** | Error del servidor en la URL | Levantar en local con `npm run dev` y `127.0.0.1:5500` (el `.env` ya tiene la llave), o el video |

### Cuántas consultas permite la aplicación

| Tipo | Límite por hora (valores por omisión) |
| --- | --- |
| Con cuenta | **20 por usuario** |
| Consulta rápida | **5 por IP** y **100 en total** |

Todas las personas en la misma red Wi-Fi comparten IP: **cinco consultas rápidas en una hora desde
el salón agotan el cupo** de la consulta rápida para todos. Por eso:

- Ensayar con **cuenta**, no con consulta rápida. Reservar la consulta rápida para el ensayo final
  y la demo.
- No pedir al público que pruebe la consulta rápida durante la presentación.

> Supuesto a confirmar tras el despliegue: estos contadores viven en la memoria del servidor; en
> Vercel cada instancia lleva su propia cuenta y se reinicia cuando la instancia se recicla.

---

## 6. Preguntas probables del jurado

**¿Sustituye al veterinario?**
No. Orienta sobre qué tan urgente es buscar atención y qué hacer mientras tanto. Cada resultado
lleva el aviso de que no sustituye el diagnóstico de un médico veterinario.

**¿Por qué clasifica de más algunos casos?**
Porque la red de seguridad busca palabras críticas sin interpretar la negación. «No ha sangrado»
contiene «sangrado» y sube a urgente. Es a propósito: en 20 casos de evaluación no hubo ninguna
urgencia real clasificada por debajo, que es el error que importa evitar.

**¿Qué pasa con los datos de las personas y sus mascotas?**
El navegador no puede leer la base de datos: las reglas lo niegan todo. Solo el servidor accede,
después de verificar la identidad, y filtra por usuario. Pedir el recurso de otra persona responde
«no encontrado». Lo verifican 11 pruebas de aislamiento de la API y 14 de reglas en el emulador,
más 15 contra el Firebase real. La consulta rápida no guarda nada.

**¿Cuánto cuesta cada consulta?**
Menos de medio centavo de dólar con el modelo actual: la evaluación de 20 casos costó menos de
0.10 USD. Hay topes por usuario y por hora para que un error no consuma el crédito.

**¿Qué pasa si la IA falla o responde algo inválido?**
Las salidas estructuradas obligan al formato. Si aun así la respuesta no cumple el contrato, se
reintenta una vez indicando la regla incumplida; si vuelve a fallar, la persona ve un mensaje
para reintentar y, si es urgente, ir al veterinario. Nunca se muestra una respuesta sin validar.

**¿Por qué ese modelo?**
`claude-haiku-4-5`: el más económico con el que se validó el contrato, y cumplió la meta con
100 % de respuestas válidas. Cambiarlo es una variable de entorno, sin tocar código.

**¿Cómo saben que funciona?**
70 verificaciones automatizadas sin fallos sobre esta versión, más la evaluación con el modelo
real. Todo está en el expediente de pruebas y se puede repetir con dos comandos.
