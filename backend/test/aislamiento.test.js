import assert from 'node:assert/strict';
import express from 'express';

process.env.FIREBASE_PROJECT_ID = 'demo-drwoof';
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';
process.env.LLM_API_KEY = '';

const { iniciarFirebase, obtenerAuth, obtenerFirestore } = await import(
  '../src/config/firebase.js'
);
const { manejadorErrores } = await import('../src/middleware/error.js');
const { default: rutasAuth } = await import('../src/routes/auth.js');
const { default: rutasMascotas } = await import('../src/routes/mascotas.js');
const { default: rutasConsultas } = await import('../src/routes/consultas.js');

iniciarFirebase();

const app = express();
app.use(express.json());
app.use('/api/auth', rutasAuth);
app.use('/api/mascotas', rutasMascotas);
app.use('/api/consultas', rutasConsultas);
app.use(manejadorErrores);

const servidor = await new Promise((resolver) => {
  const instancia = app.listen(0, '127.0.0.1', () => resolver(instancia));
});
const { port } = servidor.address();
const baseUrl = `http://127.0.0.1:${port}/api`;
const sufijo = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const usuarios = [];

async function peticion(ruta, { method = 'GET', token, body } = {}) {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return { estado: respuesta.status, datos: await respuesta.json() };
}

async function registrarUsuario(nombre) {
  // Se quitan los espacios del nombre antes de armar el correo. Con
  // "Usuario A" quedaba "usuario a-...@test.local", que el validador del
  // servidor rechaza con razon: un correo no puede llevar espacios. El
  // defecto estaba en la prueba, no en la validacion.
  const usuarioCorreo = nombre.toLowerCase().replace(/\s+/g, '');
  const email = `${usuarioCorreo}-${sufijo}@test.local`;
  const registro = await peticion('/auth/register', {
    method: 'POST',
    body: { email, password: '12345678', nombre },
  });
  assert.equal(registro.estado, 201, JSON.stringify(registro.datos));

  const sesion = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: '12345678', returnSecureToken: true }),
    }
  );
  const credenciales = await sesion.json();
  assert.equal(sesion.status, 200, JSON.stringify(credenciales));

  const usuario = { uid: registro.datos.uid, token: credenciales.idToken };
  usuarios.push(usuario);
  return usuario;
}

async function crearMascota(token, nombre, ownerId) {
  const respuesta = await peticion('/mascotas', {
    method: 'POST',
    token,
    body: { nombre, especie: 'perro', ownerId },
  });
  assert.equal(respuesta.estado, 201, JSON.stringify(respuesta.datos));
  return respuesta.datos.id;
}

async function crearConsulta(token, mascotaId, numero) {
  const respuesta = await peticion('/consultas', {
    method: 'POST',
    token,
    body: {
      mascotaId,
      sintomas: `Presenta poco apetito y malestar general desde esta mañana, caso ${numero}.`,
    },
  });
  assert.equal(respuesta.estado, 201, JSON.stringify(respuesta.datos));
  return respuesta.datos.id;
}

async function limpiarDatos() {
  const db = obtenerFirestore();
  for (const usuario of usuarios) {
    for (const coleccion of ['consultas', 'mascotas']) {
      const documentos = await db
        .collection(coleccion)
        .where('ownerId', '==', usuario.uid)
        .get();
      await Promise.all(documentos.docs.map((documento) => documento.ref.delete()));
    }
    await db.collection('usuarios').doc(usuario.uid).delete().catch(() => {});
    await obtenerAuth().deleteUser(usuario.uid).catch(() => {});
  }
}

function confirmar404(respuesta) {
  assert.equal(respuesta.estado, 404);
  assert.notEqual(respuesta.estado, 403);
  assert.equal(respuesta.datos.error.codigo, 'NO_ENCONTRADO');
}

try {
  const usuarioA = await registrarUsuario('Usuario A');
  const usuarioB = await registrarUsuario('Usuario B');
  const mascotaA = await crearMascota(usuarioA.token, 'Mascota A', usuarioA.uid);
  const mascotaB = await crearMascota(usuarioB.token, 'Mascota B', usuarioB.uid);
  const consultaA = await crearConsulta(usuarioA.token, mascotaA, 1);
  await crearConsulta(usuarioB.token, mascotaB, 2);

  confirmar404(await peticion(`/mascotas/${mascotaB}`, { token: usuarioA.token }));
  console.log('Aislamiento 1/11: GET de mascota ajena devuelve 404');

  confirmar404(
    await peticion('/consultas', {
      method: 'POST',
      token: usuarioA.token,
      body: {
        mascotaId: mascotaB,
        sintomas: 'Presenta falta de apetito y cansancio desde hace varias horas.',
      },
    })
  );
  console.log('Aislamiento 2/11: POST de consulta con mascota ajena devuelve 404');

  confirmar404(
    await peticion(`/consultas?mascotaId=${mascotaB}`, { token: usuarioA.token })
  );
  console.log('Aislamiento 3/11: historial filtrado de mascota ajena devuelve 404');

  const mascotasDeA = await peticion('/mascotas', { token: usuarioA.token });
  assert.equal(mascotasDeA.estado, 200);
  assert.deepEqual(mascotasDeA.datos.mascotas.map((mascota) => mascota.id), [mascotaA]);
  console.log('Aislamiento 4/11: listado de mascotas contiene solo recursos propios');

  const consultasDeA = await peticion('/consultas', { token: usuarioA.token });
  assert.equal(consultasDeA.estado, 200);
  assert.deepEqual(consultasDeA.datos.consultas.map((consulta) => consulta.id), [consultaA]);
  console.log('Aislamiento 5/11: historial global contiene solo consultas propias');

  const mascotaConOwnerFalso = await crearMascota(
    usuarioA.token,
    'Mascota con dueño falso',
    usuarioB.uid
  );
  const documento = await obtenerFirestore().collection('mascotas').doc(mascotaConOwnerFalso).get();
  assert.equal(documento.data().ownerId, usuarioA.uid);
  console.log('Aislamiento 6/11: ownerId del cuerpo se ignora y se usa el uid del token');

  confirmar404(
    await peticion(`/mascotas/${mascotaB}`, {
      method: 'PUT',
      token: usuarioA.token,
      body: { nombre: 'Robada', especie: 'gato' },
    })
  );
  const mascotaBIntacta = await peticion(`/mascotas/${mascotaB}`, { token: usuarioB.token });
  assert.equal(mascotaBIntacta.datos.nombre, 'Mascota B');
  console.log('Aislamiento 7/11: PUT de mascota ajena devuelve 404 y no la modifica');

  const editada = await peticion(`/mascotas/${mascotaA}`, {
    method: 'PUT',
    token: usuarioA.token,
    body: { nombre: 'Mascota A editada', especie: 'gato', edadMeses: 30, ownerId: usuarioB.uid },
  });
  assert.equal(editada.estado, 200, JSON.stringify(editada.datos));
  assert.equal(editada.datos.nombre, 'Mascota A editada');
  assert.equal(editada.datos.especie, 'gato');
  const documentoEditado = await obtenerFirestore().collection('mascotas').doc(mascotaA).get();
  assert.equal(documentoEditado.data().ownerId, usuarioA.uid);
  console.log('Aislamiento 8/11: PUT propio actualiza los datos y conserva el ownerId');

  const conContexto = await peticion('/consultas', {
    method: 'POST',
    token: usuarioA.token,
    body: {
      mascotaId: mascotaA,
      sintomas: 'Vomitó dos veces desde ayer y está decaído, toma poca agua.',
      zonas: ['abdomen'],
      duracion: '1-3',
      senales: [],
    },
  });
  assert.equal(conContexto.estado, 201, JSON.stringify(conContexto.datos));
  assert.deepEqual(conContexto.datos.zonas, ['abdomen']);
  assert.equal(conContexto.datos.duracion, '1-3');
  assert.ok(conContexto.datos.factores.length >= 1);
  assert.ok(conContexto.datos.recomendaciones.siEmpeora);
  console.log('Aislamiento 9/11: la consulta guarda zonas, duración, factores y recomendaciones');

  const consultasAntes = (await obtenerFirestore().collection('consultas').get()).size;
  const rapida = await peticion('/consultas/rapida', {
    method: 'POST',
    body: {
      sintomas: 'Se rasca mucho detrás de las orejas desde hace días.',
      especie: 'gato',
      etapa: 'adulto',
      zonas: ['piel'],
    },
  });
  assert.equal(rapida.estado, 200, JSON.stringify(rapida.datos));
  assert.equal(rapida.datos.id, null);
  assert.equal(rapida.datos.mascotaId, null);
  const consultasDespues = (await obtenerFirestore().collection('consultas').get()).size;
  assert.equal(consultasDespues, consultasAntes);
  console.log('Aislamiento 10/11: la consulta rápida responde sin sesión y no guarda nada');

  const rapidaUrgente = await peticion('/consultas/rapida', {
    method: 'POST',
    body: {
      sintomas: 'Está muy quieto y no quiere moverse desde la mañana.',
      senales: ['resp'],
    },
  });
  assert.equal(rapidaUrgente.estado, 200, JSON.stringify(rapidaUrgente.datos));
  assert.equal(rapidaUrgente.datos.urgencia, 'urgente');
  assert.equal(rapidaUrgente.datos.urgenciaForzada, true);
  console.log('Aislamiento 11/11: una señal de alarma marcada fuerza el nivel urgente');

  console.log('Pruebas de aislamiento de API: OK');
} finally {
  await limpiarDatos();
  await new Promise((resolver, rechazar) =>
    servidor.close((error) => (error ? rechazar(error) : resolver()))
  );
}
