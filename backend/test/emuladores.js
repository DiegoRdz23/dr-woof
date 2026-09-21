// Una sola ejecución evita que npm tenga que encadenar procesos y deja claro
// cuáles suites dependen de Auth y Firestore externos.
await import('./emulador.js');
await import('./aislamiento.test.js');
