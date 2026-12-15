const FIRST = ['Lucia', 'Marco', 'Noa', 'Hugo', 'Elena', 'Diego', 'Sara', 'Pablo', 'Irene', 'Adrian', 'Carla', 'Mario', 'Julia', 'Ivan', 'Paula', 'Raul', 'Marta', 'Alvaro', 'Nuria', 'Sergio', 'Claudia', 'Dario', 'Alba', 'Oscar', 'Vera', 'Bruno', 'Aitana', 'Rafa', 'Celia', 'Leo', 'Maia', 'Tomas', 'Lola', 'Gael', 'Rocio', 'Nico', 'Ines', 'Eric', 'Olga', 'Joel', 'Ariadna', 'Unai', 'Berta', 'Saul', 'Triana', 'Ismael', 'Gala', 'Aleix', 'Valeria', 'Cesar']
const LAST = ['G.', 'M.', 'R.', 'S.', 'P.', 'L.', 'T.', 'V.', 'F.', 'B.', 'C.', 'D.']

// Apellidos completos para los agentes a partir del 600 (la Granja y la Incubadora 2): 50 nombres x 40 apellidos = 2.000 mas.
const SURNAME = ['Soto', 'Vega', 'Rey', 'Mora', 'Gil', 'Pena', 'Cano', 'Lara', 'Ruiz', 'Nieto', 'Prieto', 'Salas', 'Bravo', 'Cruz', 'Duran', 'Esteve',
  'Ferrer', 'Garrido', 'Herrera', 'Ibarra', 'Jurado', 'Lozano', 'Marin', 'Navarro', 'Ortega', 'Pastor', 'Quiroga', 'Rubio', 'Santos', 'Toledo',
  'Uribe', 'Vidal', 'Zamora', 'Arce', 'Blanco', 'Campos', 'Dominguez', 'Fuentes', 'Guerra', 'Hidalgo']

/** Nombre unico por agente: 50 nombres x 12 iniciales = 600 distintos; del 600 en adelante, 50 nombres x 40 apellidos (2.000 mas). */
export function agentName(i: number): string {
  if (i >= FIRST.length * LAST.length) {
    const k = i - FIRST.length * LAST.length
    return FIRST[k % FIRST.length] + ' ' + SURNAME[Math.floor(k / FIRST.length) % SURNAME.length]
  }
  return FIRST[i % FIRST.length] + ' ' + LAST[Math.floor(i / FIRST.length) % LAST.length]
}
