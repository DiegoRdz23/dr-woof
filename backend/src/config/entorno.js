import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// Los scripts que viven fuera de backend/ no encuentran este .env por el cwd;
// fijar la ruta evita que una ejecución desde la raíz ignore la llave real.
dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });
