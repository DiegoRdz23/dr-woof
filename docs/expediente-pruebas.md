# Dr. Woof · Expediente de pruebas y aceptación

**Entregable 13** · Equipo C · FIME, UANL · Administración de Proyectos de Software · Grupo 006

| Campo | Valor |
| --- | --- |
| Versión probada | Rama `feat/interfaz-octubre`, commit `8955632` (pull request #5) |
| Fecha de ejecución | 28 de octubre de 2026 |
| Fecha comprometida | 26 de octubre de 2026 |
| Responsable de pruebas | Alan Ochoa |
| Revisó | Mario Yahir Martínez (líder del proyecto) |

---

## 1. Objetivo

Dejar constancia de las pruebas aplicadas a Dr. Woof, sus resultados y los criterios con los que
el cliente puede aceptar el producto. El expediente cubre los cuatro componentes del sistema:
interfaz web, servicios de backend, base de datos con reglas de seguridad y motor de orientación
asistida por IA.

## 2. Alcance

**Dentro del alcance**

- Validación de datos en el servidor.
- Aislamiento entre usuarios: nadie puede leer, modificar ni borrar recursos ajenos.
- Reglas de seguridad de Firestore.
- Red de seguridad clínica: elevación automática a «urgente» ante señales de alarma.
- Contrato del modelo de lenguaje: formato, reintento y modo sin gasto.
- Control de consumo: límites por usuario, por IP y global.
- Manejo de errores sin exponer información interna.
- Recorridos de las siete pantallas en navegador.

**Fuera del alcance de esta versión**

- Pruebas de carga y rendimiento.
- Auditoría formal de accesibilidad con herramienta (ver sección 8).

## 3. Estrategia

Las pruebas se organizan en cinco niveles. Los tres primeros corren sin conexión a servicios
externos y se repiten en cada cambio; los dos últimos tocan el proyecto real de Firebase o
requieren un navegador.

| Nivel | Qué verifica | Herramienta |
| --- | --- | --- |
| N1 · Unitarias | Lógica del backend aislada: validaciones, seguridad clínica, límites, serialización, contrato de IA | `node:test` |
| N2 · Integración | La API completa contra Auth y Firestore emulados, incluido el aislamiento entre dos usuarios | Firebase Emulator Suite |
| N3 · Reglas | Que el navegador no pueda leer ni escribir Firestore directamente | `@firebase/rules-unit-testing` |
| N4 · Producción | El efecto de las reglas y el aislamiento en el proyecto real `dr-woof-9bd11` | Scripts propios; crean usuarios temporales y los borran al terminar |
| N5 · Navegador | Recorrido de las siete pantallas, entrada maliciosa y diseño adaptable | Playwright con Chrome |

## 4. Entorno de prueba

| Elemento | Versión o valor |
| --- | --- |
| Sistema operativo | Windows 11 Pro |
| Node.js | 22.22.2 |
| Firebase CLI | 15.30.2 |
| Java (para el emulador) | Temurin JDK 21 |
| Modelo de IA | Modo sin gasto (respuesta simulada) para N1 a N3; `claude-haiku-4-5` real para la evaluación de IA |
| Proyecto de emulación | `demo-drwoof` |

### Cómo repetir las pruebas

```powershell
# N1 · Unitarias
cd backend
npm test

# N2 y N3 · Integración y reglas (requiere JDK 21)
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
cd ..
firebase emulators:exec --project demo-drwoof --only firestore,auth "cd backend && npm run test:emulator && cd ..\firebase\pruebas-reglas && npm test"

# N4 · Producción (requiere backend\.env con la llave de servicio)
cd firebase\pruebas-reglas
node verificar-produccion.js
node aislamiento-produccion.js
```

## 5. Resumen de resultados

| Nivel | Casos | Aprobados | Fallidos | Última ejecución |
| --- | ---: | ---: | ---: | --- |
| N1 · Unitarias | 36 | 36 | 0 | 28 oct 2026 |
| N2 · Integración (flujo completo) | 1 escenario, 9 verificaciones | 9 | 0 | 28 oct 2026 |
| N2 · Aislamiento de la API | 11 | 11 | 0 | 28 oct 2026 |
| N3 · Reglas de Firestore | 14 | 14 | 0 | 28 oct 2026 |
| N4 · Reglas en producción | 5 | 5 | 0 | 21 sep 2026 |
| N4 · Aislamiento en producción | 10 | 10 | 0 | 21 sep 2026 |
| N5 · Recorridos en navegador | 7 pantallas | 7 | 0 | 21 oct 2026 |
| Evaluación de IA con el modelo real | 20 | 20 válidas | 0 | 28 oct 2026 |

**Total automatizado ejecutado sobre esta versión: 70 verificaciones, 0 fallos**, más la
evaluación del modelo real: 20 de 20 respuestas válidas (detalle en `docs/bitacora-ia.md`).

> Los niveles N4 no se repitieron sobre esta versión. Las reglas de Firestore no cambiaron desde
> el 21 de septiembre, pero el backend sí (contrato v2), así que deben volver a correrse antes de
> firmar la aceptación.

## 6. Casos de prueba

### 6.1 Validación de datos en el servidor

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| VAL-01 | Datos dentro de los límites del contrato | Se aceptan sin cambios | ✅ |
| VAL-02 | Mascota sin raza, edad ni antecedentes | Se guardan con valores por omisión | ✅ |
| VAL-03 | Raza de 61 caracteres o antecedentes de 501 | `400 DATOS_INVALIDOS` | ✅ |
| VAL-04 | Contraseña de 3 caracteres | `400 DATOS_INVALIDOS` | ✅ |
| VAL-05 | Correo inválido, nombre de 1 letra, síntomas de menos de 20 caracteres, edad −1 o 2.5, especie «conejo» | `400 DATOS_INVALIDOS` en cada uno | ✅ |
| VAL-06 | Zonas, duración y señales fuera de los catálogos cerrados | `400 DATOS_INVALIDOS`; duplicados eliminados | ✅ |
| VAL-07 | Correo ya registrado | `400 DATOS_INVALIDOS` | ✅ |

### 6.2 Aislamiento entre usuarios

Regla del proyecto: un recurso ajeno responde **404**, nunca 403, para no revelar que existe.

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| AIS-01 | El usuario A pide la mascota de B | `404` | ✅ |
| AIS-02 | A crea una consulta sobre la mascota de B | `404` | ✅ |
| AIS-03 | A filtra el historial por la mascota de B | `404` | ✅ |
| AIS-04 | Listado de mascotas de A | Solo mascotas propias | ✅ |
| AIS-05 | Historial global de A | Solo consultas propias | ✅ |
| AIS-06 | A envía un `ownerId` falso en el cuerpo | Se ignora; se usa el del token | ✅ |
| AIS-07 | A edita la mascota de B | `404` y la mascota queda intacta | ✅ |
| AIS-08 | A edita su propia mascota | Se actualiza y conserva su dueño | ✅ |
| AIS-09 | Ninguna respuesta expone `ownerId` | Campo ausente | ✅ |

### 6.3 Reglas de seguridad de Firestore

Las reglas niegan **todo** acceso directo desde el navegador; solo el backend lee y escribe.

| ID | Caso | Estado |
| --- | --- | --- |
| REG-01 a 03 | A no puede leer, modificar ni borrar la mascota de B | ✅ |
| REG-04 y 05 | A no puede leer la consulta ni el perfil de B | ✅ |
| REG-06 y 07 | A no puede leer ni su **propia** mascota ni su **propio** perfil desde el navegador | ✅ |
| REG-08 | A no puede crear una mascota desde el navegador | ✅ |
| REG-09 y 10 | Un visitante anónimo no puede leer ni escribir | ✅ |
| REG-11 y 12 | Nadie puede listar las colecciones completas de mascotas o usuarios | ✅ |
| REG-13 | Una colección nueva también queda denegada | ✅ |
| REG-14 | Control: los datos sembrados sí existen | ✅ |

### 6.4 Red de seguridad clínica

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| SEG-01 | Señal crítica escrita con mayúsculas o acentos | Se detecta | ✅ |
| SEG-02 | El modelo dice «leve» pero hay señal crítica | Sube a «urgente» y conserva la orientación | ✅ |
| SEG-03 | El modelo ya dijo «urgente» | No se marca como forzada | ✅ |
| SEG-04 | Señal de alarma marcada sin mencionarla en el texto | Sube a «urgente» | ✅ |
| SEG-05 | Sin señales | El nivel no se toca | ✅ |
| SEG-06 | Consulta con señal crítica de punta a punta | `urgente`, `urgenciaForzada: true` | ✅ |

### 6.5 Motor de orientación con IA

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| IA-01 | Solicitud al modelo | Salida estructurada, sin pedir JSON en el texto | ✅ |
| IA-02 | Datos de la mascota, zonas, duración y señales | Se incluyen en el mensaje con sus etiquetas | ✅ |
| IA-03 | Sin zonas marcadas | El mensaje lo dice explícitamente | ✅ |
| IA-04 | Consulta rápida | Manda especie y etapa en lugar del perfil | ✅ |
| IA-05 | Respuesta inválida del modelo | Un reintento con la regla incumplida | ✅ |
| IA-06 | Dos respuestas inválidas | `IA_NO_DISPONIBLE` | ✅ |
| IA-07 | El modelo rechaza la solicitud dos veces | `502` | ✅ |
| IA-08 | Contrato v2 | Valida factores y recomendaciones | ✅ |
| IA-09 | Modo sin gasto | Respuesta válida con el aviso oficial | ✅ |
| IA-10 | Prompt productivo | Sale del documento versionado `ia/prompt.md` | ✅ |
| IA-11 | Conjunto de evaluación | 20 casos con la distribución acordada | ✅ |
| IA-12 | Reporte de evaluación | Calcula validez, reintento, seguridad y aciertos | ✅ |
| IA-13 | **Más del 90 % de respuestas válidas con el modelo real** | > 90 % | ✅ **100 %** (20/20) |
| IA-14 | Ninguna urgencia real clasificada por debajo | 0 casos | ✅ 0 de 5 |

### 6.6 Control de consumo

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| LIM-01 | Consulta 21 del mismo usuario en una hora | `429 LIMITE_EXCEDIDO` | ✅ |
| LIM-02 | Al salir de la ventana de una hora | Se libera la cuota | ✅ |
| LIM-03 | Consulta rápida que supera el tope por IP o el tope global (5 y 100 por hora en producción) | `429` | ✅ |
| LIM-04 | Lo mismo, de punta a punta contra el emulador | `429` | ✅ |

### 6.7 Manejo de errores y serialización

| ID | Caso | Resultado esperado | Estado |
| --- | --- | --- | --- |
| ERR-01 | JSON malformado | `400` sin detalle técnico | ✅ |
| ERR-02 | Error inesperado | Nunca devuelve la traza ni el mensaje interno | ✅ |
| SER-01 | Mascota y consulta | Sin `ownerId`, fechas en ISO-8601 | ✅ |
| SER-02 | Consulta anterior al contrato v2 | Sale con los campos nuevos vacíos | ✅ |
| SER-03 | Filtros del historial | Con y sin mascota | ✅ |

### 6.8 Flujos de punta a punta

| ID | Caso | Estado |
| --- | --- | --- |
| E2E-01 | Registro → alta de mascota → consulta → historial, contra el emulador | ✅ |
| E2E-02 | La consulta guarda zonas, duración, factores y recomendaciones | ✅ |
| E2E-03 | La consulta rápida responde sin sesión y no guarda nada | ✅ |
| E2E-04 | Recorrido de las siete pantallas en navegador | ✅ |
| E2E-05 | Código HTML en la descripción de síntomas se muestra como texto, no se ejecuta | ✅ |
| E2E-06 | Sin desborde horizontal a 390 px de ancho | ✅ |

## 7. Criterios de aceptación

| # | Criterio | Evidencia | Estado |
| --- | --- | --- | --- |
| CA-1 | Ningún usuario accede a datos de otro | AIS-01 a 09, REG-01 a 14 | ✅ Cumple |
| CA-2 | El navegador no puede tocar Firestore | REG-06 a 13 | ✅ Cumple |
| CA-3 | Datos inválidos se rechazan en el servidor aunque se salte el formulario | VAL-01 a 07 | ✅ Cumple |
| CA-4 | Una señal de alarma siempre produce «urgente» | SEG-01 a 06 | ✅ Cumple |
| CA-5 | Toda orientación lleva el aviso de responsabilidad | IA-09, E2E-04 | ✅ Cumple |
| CA-6 | El consumo del modelo tiene tope | LIM-01 a 04 | ✅ Cumple |
| CA-7 | Los errores no exponen información interna | ERR-01 y 02 | ✅ Cumple |
| CA-8 | Más del 90 % de respuestas válidas del modelo real | IA-13, IA-14 | ✅ Cumple (100 %) |

La evaluación con el modelo real (`claude-haiku-4-5`, 28 de octubre) dio 100 % de respuestas
válidas sin necesitar reintentos. Hubo 3 casos clasificados por encima de lo esperado, todos
falsos positivos deliberados de la red clínica ante palabras críticas negadas; ninguno por
debajo. Análisis completo en `docs/bitacora-ia.md`.

## 8. Defectos

### 8.1 Encontrados y corregidos durante el desarrollo

| ID | Defecto | Causa | Corrección |
| --- | --- | --- | --- |
| D-01 | Elementos marcados como ocultos seguían visibles | Una regla de CSS con `display` anulaba el atributo `hidden` | Regla global `[hidden] { display: none !important }` |
| D-02 | El historial no se podía ordenar por fecha | La fecha de Firestore se serializaba como objeto | Fechas en texto ISO-8601 (SER-01) |
| D-03 | El backend no arrancaba con la llave de servicio | Saltos de línea escritos como `\n` literal | Conversión al leer la variable de entorno |
| D-04 | La aplicación funcionaba sin enviar la sesión | Ninguna pantalla cargaba el módulo de autenticación | Todas las pantallas cargan `sesion.js` y esperan a Firebase |
| D-05 | Correos de prueba rechazados | Espacio sobrante en el correo generado | Commit `3c53ab1` |
| D-06 | Con el nivel elevado por la red clínica, «Qué hacer» decía «acude de inmediato» y enseguida «llévalo en las próximas 24 horas» | La red antepone la indicación urgente a la orientación del modelo, escrita para un caso moderado (PLAN 6.5) | La pantalla de resultado muestra pasos fijos de urgencia en «Ahora» y «Próximas 24 h» cuando `urgenciaForzada` es verdadero; el dato guardado no cambia. Detectado en producción el 28 oct |
| D-07 | El aviso rojo decía «por una señal de alarma» aunque no se marcó ninguna | Texto fijo sin distinguir el motivo de la elevación | El aviso distingue señal marcada de palabra crítica en la descripción. Detectado en producción el 28 oct |

### 8.2 Abiertos y limitaciones conocidas

| ID | Descripción | Severidad | Plan |
| --- | --- | --- | --- |
| L-01 | El mapa del cuerpo solo tiene dibujo de perro; los gatos usan el mismo | Baja | Posterior a la entrega |
| L-02 | La ficha para el veterinario no incluye código QR | Baja | Opcional según el alcance |
| L-03 | No se puede subir foto de la mascota | Baja | Opcional según el alcance |
| L-04 | El frontend no tiene pruebas automatizadas | Media | Cubierto parcialmente por N5 |
| L-05 | Sin auditoría de accesibilidad con herramienta | Media | Ejecutar Lighthouse o axe antes de la demostración |
| L-06 | La red clínica eleva a «urgente» palabras críticas negadas («no ha sangrado») | Baja | Conservador por diseño; mejora posterior a la entrega |

## 9. Dictamen

**Aceptación condicionada.** Los ocho criterios, CA-1 a CA-8, se cumplen con evidencia repetible.
La aceptación definitiva queda sujeta únicamente a repetir los niveles N4 (pruebas contra el
proyecto real de Firebase) sobre esta versión.

## 10. Firmas

| Rol | Nombre | Firma | Fecha |
| --- | --- | --- | --- |
| Responsable de pruebas | Alan Ochoa | | |
| Líder del proyecto | Mario Yahir Martínez | | |
| Docente (cliente) | Ing. Leticia Amalia Neira Tovar | | |
