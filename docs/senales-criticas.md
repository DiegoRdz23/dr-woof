# Señales críticas de orientación veterinaria

Última revisión: 21 de septiembre de 2026.

El backend compara estas señales contra los síntomas convertidos a minúsculas y sin acentos. Si encuentra alguna y el modelo respondió `leve` o `moderado`, eleva el resultado a `urgente` y marca `urgenciaForzada: true`.

- convulsion
- convulsiones
- ataque
- sangrado
- hemorragia
- sangre
- no respira
- dificultad para respirar
- envenenamiento
- veneno
- intoxicacion
- atropellado
- atropello
- golpe fuerte
- no reacciona
- inconsciente
- desmayo
- vientre hinchado
- abdomen duro
- no puede orinar
- chocolate
- uvas
- xilitol
- cebolla
- parto
- no puede parir
