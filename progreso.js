// progreso.js
// Lo que se guarda entre partidas, en este navegador: las huellitas doradas ahorradas,
// las mejoras compradas para cada animalito y lo que se ha desbloqueado.

const CLAVE = "animalSurvivorsProgreso";

// ===== Tienda: mejoras permanentes de cada animalito (se compran con huellitas doradas) =====
// "poder" cambia de nombre según el animalito (por ejemplo, "Bambuzazo más fuerte")
export const TIENDA = {
  vida:   { nombre: "Más vida",        desc: "+10 de vida máxima",                   max: 5 },
  patas:  { nombre: "Patitas veloces", desc: "Te mueves 4% más rápido",              max: 5 },
  iman:   { nombre: "Imán grande",     desc: "Atraes cosas 15% más lejos",           max: 5 },
  fuerza: { nombre: "Más fuerza",      desc: "Tus ataques hacen 5% más daño",        max: 5 },
  poder:  { nombre: "Poder más fuerte", desc: "Tu poder especial dura y pega 15% más", max: 5 }
};
// Cada nivel cuesta más que el anterior: 5, 10, 15, 20, 25 huellitas
export function precioMejora(nivelActual) {
  return 5 * (nivelActual + 1);
}
export function nivelMejora(progreso, personaje, id) {
  return (progreso.mejoras[personaje] || {})[id] || 0;
}

// ===== Cómo se desbloquea cada animalito =====
export const DESBLOQUEOS = {
  panda:    { tipo: "libre" },
  gato:     { tipo: "libre" },
  capibara: { tipo: "mundo", mundo: "basurero", texto: "Vence a Hienerisa en el Basurero" },
  mapache:  { tipo: "mundo", mundo: "fabrica", texto: "Vence a Zorrevolo en la Fábrica" },
  dino:     { tipo: "mundo", mundo: "guarida", texto: "Gana la Guarida" },
  pug:      { tipo: "compra", precio: 60 },   // huellitas doradas
  pinguino: { tipo: "compra", precio: 100 },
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
  const vacio = { version: 2, huellitas: 0, totalGalletas: 0, comprados: [], mejoras: {}, ganados: {}, medallas: {},
                  pesadillas: {}, retoHecho: "", accesorios: [], puestos: {} };
  let guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ }
  const progreso = { ...vacio, ...(guardado || {}) };
  // Si venía de la versión con galletas: 10 galletas = 1 huellita, y lo que compró se le devuelve
  if (guardado && !guardado.version) {
    let galletas = guardado.galletas || 0;
    for (const id in guardado.mejoras || {}) {
      for (let nivel = 0; nivel < guardado.mejoras[id]; nivel++) galletas += 50 * (nivel + 1); // lo que costaba antes
    }
    progreso.huellitas = Math.floor(galletas / 10);
    progreso.mejoras = {};
    progreso.version = 2;
    delete progreso.galletas;
    guardarProgreso(progreso);
  }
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
  if (regla.tipo !== "compra" || progreso.comprados.includes(id) || progreso.huellitas < regla.precio) return false;
  progreso.huellitas -= regla.precio;
  progreso.comprados.push(id);
  guardarProgreso(progreso);
  return true;
}

export function comprarMejora(progreso, personaje, id) {
  const nivel = nivelMejora(progreso, personaje, id);
  const precio = precioMejora(nivel);
  if (nivel >= TIENDA[id].max || progreso.huellitas < precio) return false;
  progreso.huellitas -= precio;
  if (!progreso.mejoras[personaje]) progreso.mejoras[personaje] = {};
  progreso.mejoras[personaje][id] = nivel + 1;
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

// ===== Accesorios: se compran una vez y sirven para todos los animalitos =====
export function comprarAccesorio(progreso, id, precio) {
  if (progreso.accesorios.includes(id) || progreso.huellitas < precio) return false;
  progreso.huellitas -= precio;
  progreso.accesorios.push(id);
  guardarProgreso(progreso);
  return true;
}
// Le pone (o le quita, si id es null) un accesorio a un animalito en una parte (cabeza, cara, cuello, espalda)
export function ponerAccesorio(progreso, personaje, parte, id) {
  if (!progreso.puestos[personaje]) progreso.puestos[personaje] = {};
  progreso.puestos[personaje][parte] = id;
  guardarProgreso(progreso);
}

export const HUELLITAS_MEDALLA = 50; // premio por una medalla nueva
export const HUELLITAS_PESADILLA = 100; // premio por ganar un mundo en Pesadilla la primera vez

// ===== Retos del día: cada día sale uno distinto (el mismo para todos ese día) =====
export const RETOS = [
  { texto: "Vence 250 enemigos en una partida",          premio: 30, cumple: (p) => p.ratasVencidas >= 250 },
  { texto: "Aguanta 3 minutos sin usar el poder especial", premio: 30, cumple: (p) => p.tiempo >= 180 && p.poderesUsados === 0 },
  { texto: "Llega al nivel 12",                           premio: 30, cumple: (p) => p.jugador.nivel >= 12 },
  { texto: "Junta 10 huellitas doradas en una partida",   premio: 25, cumple: (p) => p.huellitas >= 10 },
  { texto: "Usa el poder especial 3 veces en una partida", premio: 30, cumple: (p) => p.poderesUsados >= 3 },
  { texto: "Come 4 comiditas en una partida",             premio: 25, cumple: (p) => p.comidasComidas >= 4 },
  { texto: "Vence a la Ratota o al Robotote",             premio: 40, cumple: (p) => p.miniJefesVencidos >= 1 },
  { texto: "Aguanta 4 minutos",                           premio: 40, cumple: (p) => p.tiempo >= 240 }
];
// La fecha de hoy en este computador, como "2026-12-10"
export function hoy() {
  const f = new Date();
  return f.getFullYear() + "-" + String(f.getMonth() + 1).padStart(2, "0") + "-" + String(f.getDate()).padStart(2, "0");
}
export function retoDeHoy() {
  const f = new Date();
  const dia = Math.floor(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()) / 86400000); // días desde 1970
  return RETOS[dia % RETOS.length];
}
export function retoHechoHoy(progreso) {
  return progreso.retoHecho === hoy();
}

// Al terminar una partida: guarda las huellitas, cuenta las galletas para la misión del pato
// y, si ganó, marca el mundo y la medalla. Devuelve los animalitos desbloqueados,
// si ganó una medalla nueva y cuántas huellitas ganó en total.
export function terminarConProgreso(progreso, partida, todos, personaje) {
  const mundo = partida.mundo;
  const antes = todos.filter((id) => personajeDisponible(progreso, id));
  progreso.totalGalletas += partida.galletasRecogidas;
  let medallaNueva = false;
  let pesadillaNueva = false;
  if (partida.ganada) {
    progreso.ganados[mundo] = true;
    medallaNueva = !tieneMedalla(progreso, personaje, mundo);
    progreso.medallas[personaje + ":" + mundo] = true;
    if (partida.pesadilla) {
      pesadillaNueva = progreso.pesadillas[mundo] !== true;
      progreso.pesadillas[mundo] = true;
    }
  }
  // Reto del día: se cobra una sola vez por día
  const reto = retoDeHoy();
  const retoCumplido = !retoHechoHoy(progreso) && reto.cumple(partida);
  if (retoCumplido) progreso.retoHecho = hoy();
  const ganadas = partida.huellitas + (medallaNueva ? HUELLITAS_MEDALLA : 0) +
                  (pesadillaNueva ? HUELLITAS_PESADILLA : 0) + (retoCumplido ? reto.premio : 0);
  progreso.huellitas += ganadas;
  guardarProgreso(progreso);
  const nuevos = todos.filter((id) => personajeDisponible(progreso, id) && !antes.includes(id));
  return { nuevos, medallaNueva, pesadillaNueva, retoCumplido, reto, ganadas };
}
