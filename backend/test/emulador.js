import assert from 'node:assert/strict';
import express from 'express';

process.env.FIREBASE_PROJECT_ID = 'demo-drwoof';
process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';
process.env.LLM_API_KEY = '';
process.env.LLM_CONSULTAS_POR_HORA = '20';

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
const correos = [`usuario-a-${sufijo}@test.local`, `usuario-b-${sufijo}@test.local`];
const uids = [];

async function peticion(ruta, { method = 'GET', token, body } = {}) {
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const datos = await respuesta.json();
  return { estado: respuesta.status, datos };
}

async function iniciarSesion(email) {
  const respuesta = await fetch(
    `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: '12345678', returnSecureToken: true }),
    }
  );
  const datos = await respuesta.json();
  assert.equal(respuesta.status, 200, JSON.stringify(datos));
  return datos.idToken;
}

async function limpiarDatos() {
  const db = obtenerFirestore();
  for (const uid of uids) {
    for (const coleccion of ['consultas', 'mascotas']) {
      const documentos = await db.collection(coleccion).where('ownerId', '==', uid).get();
      await Promise.all(documentos.docs.map((documento) => documento.ref.delete()));
    }
    await db.collection('usuarios').doc(uid).delete().catch(() => {});
    await obtenerAuth().deleteUser(uid).catch(() => {});
  }
}

try {
  for (const [indice, email] of correos.entries()) {
    const registro = await peticion('/auth/register', {
      method: 'POST',
      body: { email, password: '12345678', nombre: `Usuario ${indice + 1}` },
    });
    assert.equal(registro.estado, 201, JSON.stringify(registro.datos));
    assert.equal(typeof registro.datos.uid, 'string');
    uids.push(registro.datos.uid);
  }

  const duplicado = await peticion('/auth/register', {
    method: 'POST',
    body: { email: correos[0], password: '12345678', nombre: 'Duplicado' },
  });
  assert.equal(duplicado.estado, 400);
  assert.equal(duplicado.datos.error.codigo, 'DATOS_INVALIDOS');

  const [tokenA, tokenB] = await Promise.all(correos.map(iniciarSesion));
  const altaMascota = await peticion('/mascotas', {
    method: 'POST',
    token: tokenA,
    body: { nombre: 'Luna', especie: 'gato', ownerId: uids[1] },
  });
  assert.equal(altaMascota.estado, 201, JSON.stringify(altaMascota.datos));
  const mascotaId = altaMascota.datos.id;

  const listado = await peticion('/mascotas', { token: tokenA });
  assert.equal(listado.estado, 200);
  assert.equal(listado.datos.mascotas[0].id, mascotaId);
  assert.equal(listado.datos.mascotas[0].raza, '');
  assert.equal(listado.datos.mascotas[0].edadMeses, null);
  assert.equal(listado.datos.mascotas[0].antecedentes, '');
  assert.match(listado.datos.mascotas[0].creadoEn, /^\d{4}-\d{2}-\d{2}T/);
  assert.equal('ownerId' in listado.datos.mascotas[0], false);

  const recursoAjeno = await peticion(`/mascotas/${mascotaId}`, { token: tokenB });
  assert.equal(recursoAjeno.estado, 404);
  assert.equal(recursoAjeno.datos.error.codigo, 'NO_ENCONTRADO');

  const sintomas = 'Mi gata tuvo convulsiones y ahora se encuentra muy decaída.';
  const consulta = await peticion('/consultas', {
    method: 'POST',
    token: tokenA,
    body: { mascotaId, sintomas },
  });
  assert.equal(consulta.estado, 201, JSON.stringify(consulta.datos));
  assert.equal(consulta.datos.urgencia, 'urgente');
  assert.equal(consulta.datos.urgenciaForzada, true);
  assert.equal('ownerId' in consulta.datos, false);
  assert.match(consulta.datos.creadoEn, /^\d{4}-\d{2}-\d{2}T/);

  const historial = await peticion(`/consultas?mascotaId=${mascotaId}`, { token: tokenA });
  assert.equal(historial.estado, 200);
  assert.equal(historial.datos.consultas[0].id, consulta.datos.id);

  const historialGlobal = await peticion('/consultas', { token: tokenA });
  assert.equal(historialGlobal.estado, 200);
  assert.equal(historialGlobal.datos.consultas[0].id, consulta.datos.id);

  let ultimaRespuesta;
  for (let numero = 0; numero < 24; numero += 1) {
    ultimaRespuesta = await peticion('/consultas', {
      method: 'POST',
      token: tokenA,
      body: { mascotaId, sintomas: `La mascota presenta malestar general desde hace horas ${numero}.` },
    });
  }
  assert.equal(ultimaRespuesta.estado, 429);
  assert.equal(ultimaRespuesta.datos.error.codigo, 'LIMITE_EXCEDIDO');

  console.log('Integración con emuladores: OK');
} finally {
  await limpiarDatos();
  await new Promise((resolver, rechazar) =>
    servidor.close((error) => (error ? rechazar(error) : resolver()))
  );
}
