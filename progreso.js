// progreso.js
// Lo que se guarda entre partidas, en este navegador: las galletas ahorradas,
// las mejoras compradas en la tienda y lo que se ha desbloqueado.

const CLAVE = "animalSurvivorsProgreso";

// ===== Tienda: mejoras permanentes (sirven en todas las partidas) =====
export const TIENDA = {
  vida:   { nombre: "Más vida",        desc: "+10 de vida máxima",            max: 5 },
  patas:  { nombre: "Patitas veloces", desc: "Te mueves 4% más rápido",       max: 5 },
  iman:   { nombre: "Imán grande",     desc: "Atraes galletas 15% más lejos", max: 5 },
  fuerza: { nombre: "Más fuerza",      desc: "Tus ataques hacen 5% más daño", max: 5 }
};
// Cada nivel cuesta más que el anterior: 50, 100, 150, 200, 250
export function precioMejora(nivelActual) {
  return 50 * (nivelActual + 1);
}

// ===== Cómo se desbloquea cada animalito =====
export const DESBLOQUEOS = {
  panda:    { tipo: "libre" },
  gato:     { tipo: "libre" },
  capibara: { tipo: "mundo", mundo: "basurero", texto: "Vence a Hienerisa en el Basurero" },
  mapache:  { tipo: "mundo", mundo: "fabrica", texto: "Vence a Zorrevolo en la Fábrica" },
  dino:     { tipo: "mundo", mundo: "guarida", texto: "Gana la Guarida" },
  pug:      { tipo: "compra", precio: 300 },
  pinguino: { tipo: "compra", precio: 500 },
  pato:     { tipo: "mision", meta: 1000, texto: "Recoge 1.000 galletas en total" }
};

// Qué mundo hay que ganar para abrir cada mundo
export const MUNDO_REQUIERE = { basurero: null, fabrica: "basurero", guarida: "fabrica" };
export const TEXTO_MUNDO_BLOQUEADO = {
  fabrica: "Vence a Hienerisa en el Basurero para abrirla",
  guarida: "Vence a Zorrevolo en la Fábrica para abrirla"
};

// ===== Leer y guardar =====
export function cargarProgreso() {
  const vacio = { galletas: 0, totalGalletas: 0, comprados: [], mejoras: {}, ganados: {}, medallas: {} };
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }
  const progreso = { ...vacio, ...(guardado || {}) };
  // Los mundos que se ganaron antes de que existiera la tienda también cuentan
  const viejas = { basurero: "animalSurvivorsBasurero", fabrica: "animalSurvivorsFabrica", guarida: "animalSurvivorsGuarida" };
  for (const mundo in viejas) {
    try { if (localStorage.getItem(viejas[mundo]) === "1") progreso.ganados[mundo] = true; } catch { /* nada */ }
  }
  return progreso;
}

export function guardarProgreso(progreso) {
  try { localStorage.setItem(CLAVE, JSON.stringify(progreso)); } catch { /* sin almacenamiento */ }
}

// ===== Preguntas =====
export function personajeDisponible(progreso, id) {
  const regla = DESBLOQUEOS[id];
  if (regla.tipo === "libre") return true;
  if (regla.tipo === "mundo") return progreso.ganados[regla.mundo] === true;
  if (regla.tipo === "compra") return progreso.comprados.includes(id);
  return progreso.totalGalletas >= regla.meta; // misión
}

export function mundoDisponible(progreso, mundo) {
  const requiere = MUNDO_REQUIERE[mundo];
  return requiere === null || progreso.ganados[requiere] === true;
}

// ===== Acciones (devuelven true si se pudo) =====
export function comprarPersonaje(progreso, id) {
  const regla = DESBLOQUEOS[id];
  if (regla.tipo !== "compra" || progreso.comprados.includes(id) || progreso.galletas < regla.precio) return false;
  progreso.galletas -= regla.precio;
  progreso.comprados.push(id);
  guardarProgreso(progreso);
  return true;
}

export function comprarMejora(progreso, id) {
  const nivel = progreso.mejoras[id] || 0;
  const precio = precioMejora(nivel);
  if (nivel >= TIENDA[id].max || progreso.galletas < precio) return false;
  progreso.galletas -= precio;
  progreso.mejoras[id] = nivel + 1;
  guardarProgreso(progreso);
  return true;
}

// ===== Medallas: una por cada mundo ganado con cada animalito (8 x 3 = 24) =====
export const MUNDOS_ORDEN = ["basurero", "fabrica", "guarida"];
export function tieneMedalla(progreso, personaje, mundo) {
  return progreso.medallas[personaje + ":" + mundo] === true;
}
export function contarMedallas(progreso) {
  return Object.keys(progreso.medallas).length;
}

// Al terminar una partida: suma las galletas y, si ganó, marca el mundo y la medalla.
// Devuelve los animalitos que se desbloquearon y si ganó una medalla nueva.
export function terminarConProgreso(progreso, galletas, mundo, ganada, todos, personaje) {
  const antes = todos.filter((id) => personajeDisponible(progreso, id));
  progreso.galletas += galletas;
  progreso.totalGalletas += galletas;
  let medallaNueva = false;
  if (ganada) {
    progreso.ganados[mundo] = true;
    medallaNueva = !tieneMedalla(progreso, personaje, mundo);
    progreso.medallas[personaje + ":" + mundo] = true;
  }
  guardarProgreso(progreso);
  const nuevos = todos.filter((id) => personajeDisponible(progreso, id) && !antes.includes(id));
  return { nuevos, medallaNueva };
}
