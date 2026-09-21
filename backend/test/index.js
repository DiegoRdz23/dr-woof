// El índice evita que el runner abra procesos hijos, algo innecesario para esta suite pequeña.
await import('./validaciones.test.js');
await import('./llmService.test.js');
await import('./seguridadClinica.test.js');
await import('./limiteConsultas.test.js');
await import('./serializacion.test.js');
await import('./error.test.js');
await import('./consultasService.test.js');
await import('./ia.test.js');
