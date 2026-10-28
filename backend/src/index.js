/**
 * Arranque del servidor de Dr. Woof.
 *
 * Este es el unico componente que habla con Firestore. El navegador se
 * autentica con el SDK cliente de Firebase, manda el idToken aqui, y el
 * backend verifica ese token y filtra por uid antes de tocar la base de datos.
 *
 * Para levantarlo:  npm run dev
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { iniciarFirebase } from './config/firebase.js';
import { manejadorErrores, manejadorNoEncontrado } from './middleware/error.js';

import rutasHealth from './routes/health.js';
import rutasAuth from './routes/auth.js';
import rutasMascotas from './routes/mascotas.js';
import rutasConsultas from './routes/consultas.js';

const app = express();
const PUERTO = process.env.PORT || 3000;
const ORIGEN = process.env.CORS_ORIGIN || 'http://127.0.0.1:5500';

// Firebase se inicia al arrancar. Si faltan credenciales no revienta:
// solo queda apagado y las rutas protegidas responden 401.
iniciarFirebase();

// --- Middleware general ---------------------------------------------------

// Detras de un proxy (al desplegar), req.ip seria la IP del proxy y el limite
// por IP de la consulta rapida trataria a todos como una sola persona.
// TRUST_PROXY=1 le dice a Express que lea la IP real del encabezado del proxy.
// En local se deja apagado: ahi nadie esta detras de un proxy.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

app.use(express.json({ limit: '100kb' })); // tope para no aceptar cuerpos absurdos

/**
 * CORS restringido al origen del frontend.
 *
 * Es a proposito que NO sea '*': con credenciales de por medio, abrir el
 * origen a cualquiera permitiria que otra pagina llamara la API en nombre
 * del usuario.
 *
 * Si el frontend se abre con file:// el origen llega como "null" y CORS lo
 * rechaza. Hay que servirlo con Live Server en http://127.0.0.1:5500.
 */
app.use(
  cors({
    origin: ORIGEN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Registro minimo de peticiones. Ayuda a depurar durante la sesion de arranque.
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()}  ${req.method} ${req.originalUrl}`);
  next();
});

// --- Rutas ----------------------------------------------------------------

app.use('/api/health', rutasHealth);
app.use('/api/auth', rutasAuth);
app.use('/api/mascotas', rutasMascotas);
app.use('/api/consultas', rutasConsultas);

// --- Cierre ---------------------------------------------------------------
// Estos dos van AL FINAL, despues de todas las rutas. Si se montan antes,
// atrapan peticiones que si tenian a donde ir.

app.use(manejadorNoEncontrado);
app.use(manejadorErrores);

app.listen(PUERTO, () => {
  console.log('');
  console.log('  Dr. Woof - API');
  console.log(`  Escuchando en   http://localhost:${PUERTO}`);
  console.log(`  Salud           http://localhost:${PUERTO}/api/health`);
  console.log(`  CORS permitido  ${ORIGEN}`);
  console.log('');
});
