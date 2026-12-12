// logica.js
// Las reglas del juego, sin nada de dibujo ni de Three.js.
// Solo trabaja con números (posiciones, vida, tiempo). Por eso después
// la podemos usar tal cual en el servidor para el multijugador.
//
// Cuando pasa algo que se debe ver (un ataque, una rata que muere...), la lógica
// lo anota en partida.eventos y main.js se encarga de dibujar el efecto.

// ===== Datos de cada protagonista y su ataque básico =====
// Formas de ataque:
//   orbita    -> cosas que giran alrededor del personaje
//   arco      -> golpe en abanico hacia donde mira
//   cono      -> como el arco, pero más largo y lento (fuego)
//   proyectil -> dispara algo a la rata más cercana
//   aura      -> daña a todo lo que esté cerca, todo el tiempo
//   onda      -> anillo que daña y empuja a todos alrededor
export const PERSONAJES = {
  panda:    { nombre: "Panda",      rol: "Tanque",         vida: 150, velocidad: 4,
              ataque: { forma: "orbita", cantidad: 2, radio: 2.5, giro: 3.2, dano: 15, empuje: 0.6 },
              especial: { nombre: "Otro bambú", desc: "Un bambú más girando a tu alrededor" } },
  gato:     { nombre: "Gato",       rol: "Veloz",          vida: 80,  velocidad: 6.5,
              ataque: { forma: "arco", cada: 0.45, alcance: 3.0, apertura: 2.6, dano: 14 },
              especial: { nombre: "Arañazo amplio", desc: "Tus arañazos cubren un abanico más ancho" } },
  pinguino: { nombre: "Pingüino",   rol: "Basquetbolista", vida: 100, velocidad: 5,
              ataque: { forma: "proyectil", proyectil: "balon", cada: 1.0, rapidez: 12, dano: 12, rebotes: 2 },
              especial: { nombre: "Rebote extra", desc: "Tus balones rebotan en una rata más" } },
  capibara: { nombre: "Capibara",   rol: "Apoyo",          vida: 120, velocidad: 4,
              ataque: { forma: "aura", cada: 0.5, alcance: 3.2, dano: 9, cura: 1.5 },
              especial: { nombre: "Más calma", desc: "Tu aura te cura más rápido" } },
  mapache:  { nombre: "Mapache",    rol: "Ladrón",         vida: 100, velocidad: 5.5,
              ataque: { forma: "proyectil", proyectil: "basura", cada: 0.5, rapidez: 13, dano: 13 },
              especial: { nombre: "Más basura", desc: "Lanzas una bolita de basura más a la vez" } },
  pug:      { nombre: "Pug",        rol: "Caótico",        vida: 100, velocidad: 5,
              ataque: { forma: "onda", cada: 1.2, alcance: 3.6, dano: 22, empuje: 1.4 },
              especial: { nombre: "Ladrido fuerte", desc: "Tus ladridos empujan más lejos" } },
  pato:     { nombre: "Pato",       rol: "Control",        vida: 100, velocidad: 5,
              ataque: { forma: "proyectil", proyectil: "burbuja", cada: 0.65, rapidez: 10, dano: 12, frena: 2 },
              especial: { nombre: "Burbujas pegajosas", desc: "Tus burbujas frenan un segundo más" } },
  dino:     { nombre: "Dinosaurio", rol: "Poderoso",       vida: 160, velocidad: 3.8,
              ataque: { forma: "cono", cada: 1.3, alcance: 4.5, apertura: 1.2, dano: 25 },
              especial: { nombre: "Fuego grande", desc: "Tu fuego llega más lejos y más ancho" } }
};

// ===== Poderes especiales =====
// Cada animalito junta 3 de su objeto y suelta su poder con la tecla E
export const PODERES = {
  panda:    { nombre: "Bambuzazo",      objeto: "bambu" },
  gato:     { nombre: "Salto Cascabel", objeto: "cascabel" },
  pinguino: { nombre: "Triple de oro",  objeto: "balon" },
  capibara: { nombre: "Paz zen",        objeto: "manzana" },
  mapache:  { nombre: "Canecudo",       objeto: "tapa" },
  pug:      { nombre: "Guauzazo",       objeto: "hueso" },
  pato:     { nombre: "Piscinazo",      objeto: "flotador" },
  dino:     { nombre: "Bazucazo",       objeto: "bazuca" }
};
export const OBJETOS_PARA_PODER = 3;

// ===== Huellitas doradas: la moneda de la tienda =====
const PROB_HUELLITA = 1 / 25;   // un enemigo normal suelta una de vez en cuando
const HUELLITAS_MINI_JEFE = 5;  // la Ratota y el Robotote
const HUELLITAS_JEFE_FINAL = 25;
const HUELLITAS_POR_MINUTO = 2; // por aguantar
const CADA_OBJETO = 18;       // segundos entre objetos que aparecen en el mapa
export const RADIO_CUPULA = 2.6; // cúpula del mapache
const COHETE = { rapidez: 16, radio: 5, dano: 300 }; // bazucazo del dino

const RADIO_MUNDO = 90;      // qué tan lejos se puede caminar desde el centro
const RADIO_JUGADOR = 0.7;   // tamaño del jugador para los choques
const RADIO_PROYECTIL = 0.3;
const MAX_ENEMIGOS = 80;     // tope para que el juego no se ponga lento
const IMAN = 2.2;            // desde qué tan lejos se vienen las galletas hacia uno
const REGENERACION = 0.5;    // vida que todos recuperan solitos por segundo
const CURA_COMIDA = 20;      // vida que da una manzanita o un sanduchito
const PROB_COMIDA = 0.04;    // probabilidad de que una rata suelte comida (4%)

// Galletas que se necesitan para pasar del nivel n al siguiente
export const BOMBA_RADIO = 2.2; // para dibujar el círculo de aviso del mismo tamaño

// En cooperativo la barra es del equipo: con más jugadores se recogen más rápido, así que se piden más
export function galletasParaSubir(nivel, jugadores = 1) {
  const base = 3 + (nivel - 1) * 3; // 3, 6, 9, 12... para que las primeras tarjetas salgan pronto
  return Math.round(base * (1 + 0.5 * (jugadores - 1)));
}
const TIEMPO_ESCOGER = 30;       // cooperativo: segundos para escoger tarjeta (después se escoge una al azar)
const PROTECCION_TARJETAS = 3;   // segundos sin recibir daño al volver de escoger tarjetas

// ===== Mejoras (las tarjetas que salen al subir de nivel) =====
// "max" es cuántas veces se puede escoger la misma
export const MEJORAS = {
  fuerza:    { nombre: "Más fuerza",      desc: "Tus ataques hacen 20% más daño",       max: 5 },
  veloz:     { nombre: "Ataque veloz",    desc: "Atacas 12% más seguido",               max: 5 },
  corazon:   { nombre: "Corazón grande",  desc: "+25 de vida máxima y te cura 25",      max: 5 },
  patitas:   { nombre: "Patitas rápidas", desc: "Te mueves 10% más rápido",             max: 4 },
  iman:      { nombre: "Imán",            desc: "Atraes las galletas desde más lejos",  max: 4 },
  alcance:   { nombre: "Más alcance",     desc: "Tu ataque llega 15% más lejos",        max: 4 },
  curita:    { nombre: "Curita",          desc: "Recuperas 40% de tu vida",             max: 99 },
  regenera:  { nombre: "Regeneración",    desc: "Te curas 1 de vida por segundo",       max: 4 },
  especial:  { max: 4 } // nombre y descripción dependen del personaje
};

// ===== Enemigos =====
// "vida" y "rapidez" multiplican los valores de una rata normal en ese momento del juego
const ENEMIGOS = {
  rata:   { radio: 0.45, dano: 5, galletas: 1 },
  sapo:   { radio: 0.55, dano: 8, galletas: 2, vida: 2.2, rapidez: 1, salta: true },        // avanza a saltos
  cuervo: { radio: 0.4,  dano: 4, galletas: 1, vida: 0.7, rapidez: 1.35, vuela: true },   // vuela en zigzag sobre la basura
  robot:  { radio: 0.4,  dano: 6, galletas: 1 },                                           // los fabrica la Hiena
  hiena:  { radio: 1.2,  dano: 20, galletas: 30, jefe: true },                             // la jefa final del Basurero
  ratota: { radio: 1.0,  dano: 15, galletas: 12, jefe: true }, // mini jefe del Basurero
  // La Fábrica
  serpiente: { radio: 0.4, dano: 5, galletas: 1, vida: 0.8, rapidez: 1.25, ondula: true },  // avanza haciendo eses
  escorpion: { radio: 0.5, dano: 6, galletas: 2, vida: 1.6, rapidez: 0.9, dispara: true },  // escupe veneno desde lejos
  torreta:   { radio: 0.5, dano: 0, galletas: 2, quieta: true },                            // las pone el Zorro
  robotote:  { radio: 1.0, dano: 15, galletas: 12, jefe: true },                            // mini jefe de la Fábrica
  zorro:     { radio: 1.2, dano: 20, galletas: 30, jefe: true },                            // el jefe final de la Fábrica
  // La Guarida: cuando Hienerisa y Zorrevolo caen, se fusionan en una máquina gigante
  maquina:   { radio: 1.8, dano: 25, galletas: 50, jefe: true }
};
const FINALES = ["hiena", "zorro", "maquina"]; // los jefes finales
// Cuánto más vida y velocidad tienen los enemigos en cada mundo
const DIFICULTAD = {
  basurero: { vida: 1,    rapidez: 1 },
  fabrica:  { vida: 1.15, rapidez: 1.07 },
  guarida:  { vida: 1.3,  rapidez: 1.12 }
};
// Modo Pesadilla: encima de lo anterior
const PESADILLA = { vida: 1.8, rapidez: 1.12, aparecen: 0.8, jefes: 1.5, premio: 2 };

// ===== El caos de la Pesadilla =====
// Cada 20 segundos pasa algo loco, y algunos enemigos salen "élite" (grandes, rojos y duros)
export const CAOS = {
  lluvia:    { nombre: "¡Lluvia de bombas!",     dura: 6 },
  estampida: { nombre: "¡Estampida!",            dura: 7 },
  apagon:    { nombre: "¡Apagón!",               dura: 8 },
  gigantes:  { nombre: "¡Enemigos gigantes!",    dura: 12 },
  locura:    { nombre: "¡Todos enloquecieron!",  dura: 6 }
};
const CADA_CAOS = 20;
const PROB_ELITE = 0.08;
const PRIMER_JEFE = 120;   // segundos hasta que llega la primera Ratota
const CADA_JEFE = 120;     // y luego cada cuánto vuelve

// ===== La Hiena, jefa final del Basurero =====
const LLEGA_HIENA = 300;   // segundos (5:00)
const VIDA_HIENA = 1600;
const BOMBA = { vuelo: 0.7, mecha: 1.4, radio: 2.2, dano: 20 }; // tarda 0.7 s en caer y 1.4 s en explotar

// ===== El Zorro Mecánico, jefe final de la Fábrica =====
const VIDA_ZORRO = 1800;
export const LASER = { aviso: 1.0, dura: 0.35, largo: 22, ancho: 0.6, dano: 15 };
export const EMBESTIDA = { aviso: 0.8, rapidez: 17, dura: 0.9, dano: 20 };
const BALA = { rapidez: 8, dano: 6 };   // disparos de torretas y escorpiones

// ===== La Guarida: Hienerisa y Zorrevolo juntos, y luego su máquina =====
const VIDA_DUO = 1300;      // la vida de cada uno cuando llegan juntos
const VIDA_MAQUINA = 2500;
const DANO_LAVA = 10;       // por segundo, si uno se para en la lava

// ===== El mapa: la basura que estorba =====
// Un número "al azar" que siempre da lo mismo, para que el mapa sea igual
// en todas las partidas (y para todos los jugadores en multijugador)
let semilla = 7;
function azar() {
  semilla = (semilla * 16807) % 2147483647;
  return (semilla - 1) / 2147483646;
}

// Tamaño de cada tipo de obstáculo para los choques
const RADIO_OBSTACULO = { llanta: 0.8, bolsa: 0.65, caja: 0.7, lata: 0.35, barril: 0.6, cajon: 0.8, tubo: 0.5,
                          roca: 0.8, consola: 0.7 };
const TIPOS = {
  basurero: ["llanta", "bolsa", "caja", "lata", "lata"],
  fabrica: ["barril", "barril", "cajon", "tubo"],
  guarida: ["roca", "roca", "consola", "barril"]
};

// Un punto al azar en el anillo entre "cerca" y "lejos" del centro
function puntoAlAzar(cerca, lejos) {
  const angulo = azar() * Math.PI * 2;
  const distancia = cerca + azar() * (lejos - cerca);
  return { x: Math.cos(angulo) * distancia, z: Math.sin(angulo) * distancia };
}

// Medio ancho de una banda en x y en z (son rectángulos acostados o parados)
function medidasBanda(b) {
  const horizontal = b.dirX !== 0;
  return { mx: (horizontal ? b.largo : b.ancho) / 2, mz: (horizontal ? b.ancho : b.largo) / 2 };
}
// ¿El círculo (x, z, radio) toca la banda? (con un margen de "espacio")
function tocaBanda(b, x, z, radio, espacio) {
  const { mx, mz } = medidasBanda(b);
  return Math.abs(x - b.x) < mx + radio + espacio && Math.abs(z - b.z) < mz + radio + espacio;
}

// Bandas transportadoras de la Fábrica: rectángulos que empujan lo que esté encima.
// Si una nueva queda encima de otra, se busca otro sitio.
function generarBandas() {
  const lista = [];
  for (let i = 0; i < 24; i++) {
    for (let intento = 0; intento < 30; intento++) {
      const { x, z } = puntoAlAzar(10, 85);
      const horizontal = azar() < 0.5;
      const sentido = azar() < 0.5 ? 1 : -1;
      const banda = { x, z, dirX: horizontal ? sentido : 0, dirZ: horizontal ? 0 : sentido, largo: 10, ancho: 2.4 };
      const { mx, mz } = medidasBanda(banda);
      const choca = lista.some((otra) => {
        const m = medidasBanda(otra);
        return Math.abs(x - otra.x) < mx + m.mx + 2 && Math.abs(z - otra.z) < mz + m.mz + 2;
      });
      if (!choca) {
        lista.push(banda);
        break;
      }
    }
  }
  return lista;
}

// Charcos de lava de la Guarida: queman si uno se para encima. Tampoco se montan entre ellos.
function generarLavas() {
  const lista = [];
  for (let i = 0; i < 30; i++) {
    for (let intento = 0; intento < 30; intento++) {
      const { x, z } = puntoAlAzar(9, 85);
      const radio = 1.5 + azar() * 2;
      if (!lista.some((l) => Math.hypot(x - l.x, z - l.z) < radio + l.radio + 2)) {
        lista.push({ x, z, radio });
        break;
      }
    }
  }
  return lista;
}

// Obstáculos: cada uno busca un sitio donde no quede encima de otro obstáculo,
// de una banda ni de un charco de lava (si no lo encuentra en 30 intentos, no se pone)
function generarObstaculos(mundo, bandas, lavas) {
  const lista = [];
  const tipos = TIPOS[mundo];
  for (let i = 0; i < 160; i++) {
    const tipo = tipos[Math.floor(azar() * tipos.length)];
    const radio = RADIO_OBSTACULO[tipo];
    for (let intento = 0; intento < 30; intento++) {
      const { x, z } = puntoAlAzar(6, 94); // el centro queda libre para empezar
      const libre = !lista.some((o) => Math.hypot(x - o.x, z - o.z) < radio + o.radio + 0.8) &&
                    !bandas.some((b) => tocaBanda(b, x, z, radio, 0.5)) &&
                    !lavas.some((l) => Math.hypot(x - l.x, z - l.z) < radio + l.radio + 0.5);
      if (libre) {
        lista.push({
          tipo: tipo, x: x, z: z, radio: radio,
          giro: azar() * Math.PI * 2,          // para dibujarlo girado
          variante: Math.floor(azar() * 3)     // por ejemplo, el color de la lata
        });
        break;
      }
    }
  }
  return lista;
}

// Cada mundo tiene sus obstáculos, bandas y lava (iguales en todas las partidas).
// Primero las bandas y la lava, para que los obstáculos no queden encima.
function armarMundo(nombre, mundo, bandas, lavas) {
  return { nombre, bandas, lavas, obstaculos: generarObstaculos(mundo, bandas, lavas) };
}
export const MUNDOS = {
  basurero: armarMundo("El Basurero", "basurero", [], []),
  fabrica:  armarMundo("La Fábrica", "fabrica", generarBandas(), []),
  guarida:  armarMundo("La Guarida", "guarida", [], generarLavas())
};
export const OBSTACULOS = MUNDOS.basurero.obstaculos;

// Cuadrícula: el mapa se parte en cuadritos de 4x4 y cada cuadrito sabe qué obstáculos tiene.
// Así cada enemigo solo revisa los obstáculos de su cuadrito y los de al lado, no los 160.
const CELDA = 4;
function numeroCelda(cx, cz) {
  return (cx + 100) * 1000 + (cz + 100);
}
function armarCuadricula(lista) {
  const cuadricula = new Map();
  for (const o of lista) {
    const n = numeroCelda(Math.floor(o.x / CELDA), Math.floor(o.z / CELDA));
    if (!cuadricula.has(n)) cuadricula.set(n, []);
    cuadricula.get(n).push(o);
  }
  return cuadricula;
}
for (const mundo of Object.values(MUNDOS)) mundo.cuadricula = armarCuadricula(mundo.obstaculos);
let cuadricula = MUNDOS.basurero.cuadricula; // la del mundo de la partida actual

// Llama "revisar" con cada obstáculo que esté cerca del punto (x, z)
function obstaculosCerca(x, z, revisar) {
  const cx = Math.floor(x / CELDA);
  const cz = Math.floor(z / CELDA);
  for (let i = -1; i <= 1; i++) {
    for (let k = -1; k <= 1; k++) {
      const lista = cuadricula.get(numeroCelda(cx + i, cz + k));
      if (lista) for (const o of lista) revisar(o);
    }
  }
}

// ¿Algo de este radio está chocando con un obstáculo?
function chocaConObstaculo(cosa, radio) {
  let choca = false;
  obstaculosCerca(cosa.x, cosa.z, (o) => {
    if (distancia(cosa, o) < o.radio + radio) choca = true;
  });
  return choca;
}

// Si un círculo (jugador o rata) se metió en un obstáculo, lo saca por el borde.
// Así uno "resbala" alrededor de la basura en vez de atravesarla.
function sacarDeObstaculos(cosa, radio) {
  obstaculosCerca(cosa.x, cosa.z, (o) => {
    const dx = cosa.x - o.x;
    const dz = cosa.z - o.z;
    const distancia = Math.sqrt(dx * dx + dz * dz) || 0.01;
    const minimo = radio + o.radio;
    if (distancia < minimo) {
      cosa.x = o.x + (dx / distancia) * minimo;
      cosa.z = o.z + (dz / distancia) * minimo;
    }
  });
}

// Si algo está encima de una banda, la banda lo lleva
const RAPIDEZ_BANDA = 3;
function empujarBandas(partida, cosa, dt) {
  for (const b of MUNDOS[partida.mundo].bandas) {
    const dx = cosa.x - b.x;
    const dz = cosa.z - b.z;
    const aLoLargo = dx * b.dirX + dz * b.dirZ;
    const deLado = Math.abs(dx * b.dirZ - dz * b.dirX);
    if (Math.abs(aLoLargo) < b.largo / 2 && deLado < b.ancho / 2) {
      cosa.x += b.dirX * RAPIDEZ_BANDA * dt;
      cosa.z += b.dirZ * RAPIDEZ_BANDA * dt;
    }
  }
}

function distancia(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
}

// ===== Crear y avanzar la partida =====
// "tienda" son los niveles de las mejoras compradas para este animalito (vida, patas, iman, fuerza, poder)
// "sinFin" en true: al vencer al jefe final la partida sigue, y vuelve más fuerte cada 3 minutos.
// "pesadilla" en true: el mismo mundo pero mucho más difícil, con premios dobles.
export function crearPartida(idPersonaje, mundo = "basurero", tienda = {}, sinFin = false, pesadilla = false) {
  cuadricula = MUNDOS[mundo].cuadricula;
  const jugador = nuevoJugador(idPersonaje, tienda, 0);
  return {
    mundo: mundo,          // "basurero", "fabrica" o "guarida"
    tiempo: 0,             // segundos sobrevividos
    terminada: false,
    proximaRata: 1.5,      // en cuántos segundos aparece la siguiente rata
    siguienteId: 1,        // cada cosa (rata, galleta, proyectil) tiene un número único
    ratasVencidas: 0,
    galletasRecogidas: 0,  // para la misión del pato
    huellitas: 0,          // huellitas doradas ganadas en esta partida (en cooperativo son de todo el equipo)
    huellitasSueltas: [],  // las que están tiradas en el piso
    minutosPagados: 0,     // minutos que ya dieron sus huellitas
    proximoJefe: PRIMER_JEFE,
    jefeFinalLlego: false, // Hienerisa, Zorrevolo o los dos, según el mundo
    proximoFinal: LLEGA_HIENA, // cuándo llega el jefe final (en el Sin Fin vuelve cada 3 minutos)
    finalesVencidos: 0,
    sinFin: sinFin,
    pesadilla: pesadilla,
    caos: null,            // el evento loco que está pasando ({ tipo, dura })
    proximoCaos: 25,
    // Para los retos del día
    poderesUsados: 0,
    comidasComidas: 0,
    miniJefesVencidos: 0,
    ganada: false,         // true si venció a la Hiena
    jugador: jugador,      // el de este computador
    jugadores: [jugador],  // en cooperativo hay hasta 4 (el 0 es el anfitrión)
    enemigos: [],
    galletas: [],
    comidas: [],           // manzanitas y sanduchitos que curan
    proyectiles: [],
    bombas: [],            // bombas de la Hiena (caen, avisan y explotan)
    balas: [],             // disparos de torretas y escorpiones
    laseres: [],           // láseres del Zorro (primero avisan, luego queman)
    objetos: [],           // objetos del poder especial tirados en el mapa
    proximoObjeto: 8,      // en cuántos segundos aparece el siguiente
    cohetes: [],           // bazucazos del dino en el aire
    eventos: []            // lo que pasó en este paso, para dibujar efectos
  };
}

// Un animalito listo para jugar. "num" es su puesto en la lista de jugadores.
function nuevoJugador(idPersonaje, tienda, num) {
  const datos = PERSONAJES[idPersonaje];
  const n = (id) => tienda[id] || 0;
  const vida = datos.vida + 10 * n("vida");
  const velocidad = datos.velocidad * (1 + 0.04 * n("patas"));
  return {
    num: num,
    personaje: idPersonaje,
    x: num * 1.6,          // en cooperativo salen uno al lado del otro
    z: 0,
    angulo: 0,           // hacia dónde mira
    vida: vida,
    vidaMax: vida,
    velocidad: velocidad,
    caminando: false,
    golpeado: 0,         // tiempo que le queda parpadeando tras un golpe
    galletas: 0,         // las que tiene ahora (se riegan si lo muerden)
    experiencia: 0,      // galletas recogidas en este nivel (nunca se pierde)
    nivel: 1,
    nivelesPendientes: 0,  // niveles subidos que aún no han escogido tarjeta
    opciones: null,        // las 3 tarjetas en pantalla
    tiempoEscoger: 0,      // cooperativo: segundos que le quedan para escoger
    recargaAtaque: 0.5,  // segundos para el siguiente ataque
    orbitas: [],         // posiciones de lo que gira alrededor (panda)
    velocidadBase: velocidad,
    imanBase: 1 + 0.15 * n("iman"),    // de la tienda
    fuerzaBase: 1 + 0.05 * n("fuerza"), // de la tienda
    poderBase: 1 + 0.15 * n("poder"),   // de la tienda: el poder especial dura y pega más
    mejoras: {},         // cuántas veces ha escogido cada tarjeta
    objetos: 0,          // objetos juntados para el poder especial (3 = listo)
    pidePoder: false,    // quiere usar el poder en el siguiente paso
    remoto: false,       // true si lo mueve otro computador (cooperativo)
    caido: false,        // cooperativo: se quedó sin vida y espera que lo revivan
    revivir: 0,          // segundos que lleva un amigo a su lado reviviéndolo
    protegido: 0,        // segundos sin recibir daño después de revivir
    // Cuánto le queda a cada efecto de los poderes (en segundos)
    fuerte: 0,           // panda: doble daño
    salto: 0,            // gato: en el aire
    rapido: 0,           // gato: corre más rápido al caer
    punteria: 0,         // pingüino: los balones persiguen
    zen: 0,              // capibara: calma
    cupula: 0,           // mapache: protegido
    ola: 0,              // pato: surfeando
    olaX: 0, olaZ: 0     // hacia dónde va la ola
  };
}

// Cooperativo: agrega a un amigo (lo mueve su propio computador)
export function agregarJugador(partida, idPersonaje, tienda) {
  const j = nuevoJugador(idPersonaje, tienda, partida.jugadores.length);
  j.remoto = true;
  partida.jugadores.push(j);
  return j;
}

// Los que siguen en pie. Se calcula una vez por paso porque se usa muchísimo.
let vivosAhora = [];
function calcularVivos(partida) {
  vivosAhora = partida.jugadores.filter((j) => !j.caido);
}
// El jugador en pie más cercano a algo (a ese es al que persiguen)
function masCercano(cosa) {
  let mejor = vivosAhora[0];
  let mejorDistancia = Infinity;
  for (const j of vivosAhora) {
    const d = (j.x - cosa.x) * (j.x - cosa.x) + (j.z - cosa.z) * (j.z - cosa.z);
    if (d < mejorDistancia) { mejor = j; mejorDistancia = d; }
  }
  return mejor;
}
// Uno de los que siguen en pie, al azar (para saber dónde aparecen los enemigos)
function alAzar() {
  return vivosAhora[Math.floor(Math.random() * vivosAhora.length)];
}

// Avanza la partida "dt" segundos. "entrada" dice hacia dónde quiere ir el jugador.
export function actualizar(partida, entrada, dt) {
  partida.eventos = [];
  if (partida.terminada) return;
  if (pausaPorTarjetas(partida, dt)) return;
  partida.tiempo += dt;
  if (entrada) {
    partida.jugador.entrada = entrada;
    if (entrada.poder) partida.jugador.pidePoder = true;
  }
  calcularVivos(partida);
  if (vivosAhora.length === 0) { partida.terminada = true; return; }
  for (const j of vivosAhora) {
    if (j.pidePoder) usarPoder(partida, j);
    j.pidePoder = false;
  }
  moverJugadores(partida, dt);
  aparecerRatas(partida, dt);
  if (partida.pesadilla) hacerCaos(partida, dt);
  moverEnemigos(partida, dt);
  actualizarPoderes(partida, dt);
  moverCohetes(partida, dt);
  for (const j of vivosAhora) atacar(partida, j, dt);
  moverProyectiles(partida, dt);
  atacarHiena(partida, dt);
  moverBombas(partida, dt);
  atacarZorro(partida, dt);
  dispararEnemigos(partida, dt);
  moverBalas(partida, dt);
  moverLaseres(partida, dt);
  morder(partida, dt);
  moverGalletas(partida, dt);
  recogerComida(partida, dt);
  moverHuellitas(partida, dt);
  moverObjetos(partida, dt);
  quitarVencidas(partida);
  revisarCaidos(partida, dt);
  for (const j of partida.jugadores) {
    if (j.nivelesPendientes > 0 && !j.opciones && !partida.terminada) sacarOpciones(j);
  }
}

// Mientras alguien escoge tarjeta, la partida se pausa (en cooperativo, para todos).
// En cooperativo hay 30 segundos para escoger; si se acaban, se escoge una al azar.
// Al volver, todos quedan protegidos 3 segundos para que no los muerdan de una.
function pausaPorTarjetas(partida, dt) {
  // (sin armar listas nuevas: esto se revisa en cada paso)
  if (partida.jugadores.some((j) => j.opciones && !j.desconectado)) {
    partida.pausaTarjetas = true;
    if (partida.jugadores.length > 1) {
      for (const j of partida.jugadores) {
        if (!j.opciones || j.desconectado) continue;
        j.tiempoEscoger -= dt;
        if (j.tiempoEscoger <= 0) elegirMejora(partida, j.opciones[Math.floor(Math.random() * j.opciones.length)].id, j);
      }
    }
    return true;
  }
  if (partida.pausaTarjetas) {
    partida.pausaTarjetas = false;
    for (const j of partida.jugadores) if (!j.caido) j.protegido = PROTECCION_TARJETAS;
  }
  return false;
}

// Cooperativo: el que se queda sin vida cae y un amigo lo revive parándose a su lado 3 segundos.
// Si caen todos (o si juega solo y cae), se acaba la partida.
const TIEMPO_REVIVIR = 3;
const DISTANCIA_REVIVIR = 1.8;
function revisarCaidos(partida, dt) {
  for (const j of partida.jugadores) {
    if (!j.caido && j.vida <= 0) {
      j.vida = 0;
      j.caido = true;
      j.revivir = 0;
      j.salto = j.ola = j.cupula = 0;
      if (partida.jugadores.length > 1) partida.eventos.push({ tipo: "caido", n: j.num, x: j.x, z: j.z });
    }
  }
  calcularVivos(partida);
  if (vivosAhora.length === 0) {
    partida.terminada = true;
    return;
  }
  for (const j of partida.jugadores) {
    j.protegido = Math.max(0, j.protegido - dt);
    if (!j.caido || j.desconectado) continue;
    const amigo = vivosAhora.some((o) => distancia(o, j) < DISTANCIA_REVIVIR);
    j.revivir = amigo ? j.revivir + dt : Math.max(0, j.revivir - dt);
    if (j.revivir >= TIEMPO_REVIVIR) {
      j.caido = false;
      j.revivir = 0;
      j.vida = j.vidaMax * 0.5;
      j.protegido = 2;
      partida.eventos.push({ tipo: "revivido", n: j.num, x: j.x, z: j.z });
    }
  }
}

// Cooperativo: si un amigo se desconecta, queda caído y no cuenta para seguir jugando
export function sacarJugador(partida, num) {
  const j = partida.jugadores[num];
  if (!j) return;
  j.desconectado = true;
  j.caido = true;
  j.opciones = null; // si estaba escogiendo tarjeta, no se queda esperándolo
  j.vida = 0;
}

function moverJugadores(partida, dt) {
  for (const j of partida.jugadores) {
    j.golpeado = Math.max(0, j.golpeado - dt);
    if (j.caido) continue;
    // Al amigo lo mueve su computador; aquí solo llega su posición
    if (!j.remoto) moverSolo(partida, j, j.entrada || { dx: 0, dz: 0 }, dt);

    // La lava de la Guarida quema
    j.quemandose = false;
    for (const l of MUNDOS[partida.mundo].lavas) {
      if (distancia(j, l) < l.radio && !intocable(j)) {
        j.vida -= DANO_LAVA * dt;
        j.quemandose = true;
      }
    }

    // Todos se curan solitos poquito a poco (más con la tarjeta Regeneración)
    const cura = REGENERACION + (j.mejoras.regenera || 0);
    j.vida = Math.min(j.vidaMax, j.vida + cura * dt);
  }
}

// Solo el movimiento: caminar (o ir en la ola), las bandas, la basura y el borde del mundo
export function moverSolo(partida, j, entrada, dt) {
  if (j.caido) return;
  cuadricula = MUNDOS[partida.mundo].cuadricula;
  const largo = Math.sqrt(entrada.dx * entrada.dx + entrada.dz * entrada.dz);
  j.caminando = largo > 0;
  const rapidez = j.velocidad * (j.rapido > 0 ? 1.5 : 1);
  if (j.ola > 0) {
    // El pato va encima de la ola: avanza solo y rapidito hacia donde iba
    j.x += j.olaX * 9 * dt;
    j.z += j.olaZ * 9 * dt;
    j.caminando = true;
  } else if (j.caminando) {
    j.x += (entrada.dx / largo) * rapidez * dt;
    j.z += (entrada.dz / largo) * rapidez * dt;
    j.angulo = Math.atan2(entrada.dx, entrada.dz);
  }

  // Las bandas de la Fábrica lo llevan (menos al pato en su ola)
  if (j.ola <= 0) empujarBandas(partida, j, dt);
  // La basura estorba
  sacarDeObstaculos(j, RADIO_JUGADOR);

  // No salirse del mundo
  const lejos = Math.sqrt(j.x * j.x + j.z * j.z);
  if (lejos > RADIO_MUNDO) {
    j.x *= RADIO_MUNDO / lejos;
    j.z *= RADIO_MUNDO / lejos;
  }
}

function crearEnemigo(partida, tipo, x, z, vida, velocidad) {
  const datos = ENEMIGOS[tipo];
  return {
    id: partida.siguienteId++,
    tipo: tipo,
    x: x,
    z: z,
    angulo: 0,
    velocidad: velocidad,
    vida: vida,
    vidaMax: vida,
    radio: datos.radio,
    dano: datos.dano,
    galletas: datos.galletas,
    jefe: datos.jefe || false,
    vuela: datos.vuela || false,
    salta: datos.salta || false,
    ondula: datos.ondula || false,
    dispara: datos.dispara || false,
    quieta: datos.quieta || false,
    recargaDisparo: 1 + Math.random() * 2,
    fase: Math.random() * 6, // para que no todos zigzagueen o salten al mismo tiempo
    enSalto: 0,              // para dibujar el salto del sapo (0 = en el piso, 1 = arriba)
    recargaMordida: 0,  // tiempo para poder volver a morder
    lenta: 0,           // tiempo que le queda frenada (burbujas del pato)
    aturdida: 0,        // tiempo que le queda quieta (cascabel del gato)
    huye: 0,            // tiempo que le queda huyendo (guauzazo del pug)
    golpeOrbita: 0,     // para que el bambú no la golpee en cada cuadro
    golpeada: 0         // para dibujar que la golpearon
  };
}

// Qué enemigo sale: al principio solo ratas; desde los 45 s también sapos y desde 1:15 cuervos.
// En la Fábrica: robots, luego serpientes y escorpiones.
function escogerTipo(t, mundo) {
  const r = Math.random();
  if (mundo === "guarida") {
    // Un poquito de todo desde el principio
    if (r < 0.12) return "cuervo";
    if (r < 0.27) return "serpiente";
    if (r < 0.4) return "sapo";
    if (t > 40 && r < 0.5) return "escorpion";
    if (r < 0.72) return "robot";
    return "rata";
  }
  if (mundo === "fabrica") {
    if (t > 75 && r < 0.2) return "escorpion";
    if (t > 45 && r < 0.45) return "serpiente";
    return "robot";
  }
  if (t > 75 && r < 0.2) return "cuervo";
  if (t > 45 && r < 0.4) return "sapo";
  return "rata";
}

// Ponen a Hienerisa o a Zorrevolo a 16 pasos de un jugador, en la dirección "angulo"
function llegaHiena(partida, angulo, vida) {
  const j = alAzar();
  const hiena = crearEnemigo(partida, "hiena", j.x + Math.cos(angulo) * 16, j.z + Math.sin(angulo) * 16, vida, 2.3);
  hiena.recargaBomba = 2;     // segundos para la próxima tanda de bombas
  hiena.recargaRobots = 5;    // segundos para la próxima tanda de robots
  hiena.furiosa = false;
  hiena.riendo = 0;           // para dibujar que se está riendo
  partida.enemigos.push(hiena);
}
function llegaZorro(partida, angulo, vida) {
  const j = alAzar();
  const zorro = crearEnemigo(partida, "zorro", j.x + Math.cos(angulo) * 16, j.z + Math.sin(angulo) * 16, vida, 2.6);
  zorro.furiosa = false;
  zorro.recargaLaser = 3;     // segundos para la próxima tanda de láseres
  zorro.recargaEmbestida = 6; // y para la próxima embestida
  zorro.recargaTorretas = 9;  // y para poner torretas
  zorro.embiste = 0;          // > 0 mientras avisa o embiste
  partida.enemigos.push(zorro);
}

function aparecerRatas(partida, dt) {
  // ¡Llega el jefe final del mundo! (a los 5:00). En la Guarida llegan los dos, cada uno por un lado.
  if (!partida.jefeFinalLlego && partida.tiempo >= partida.proximoFinal) {
    partida.jefeFinalLlego = true;
    const angulo = Math.random() * Math.PI * 2;
    let mas = (1 + 0.5 * partida.finalesVencidos) * masJugadores(partida); // cada vez que vuelve, trae 50% más vida
    if (partida.pesadilla) mas *= PESADILLA.jefes;
    if (partida.mundo === "basurero") {
      llegaHiena(partida, angulo, VIDA_HIENA * mas);
      partida.eventos.push({ tipo: "hiena" });
    } else if (partida.mundo === "fabrica") {
      llegaZorro(partida, angulo, VIDA_ZORRO * mas);
      partida.eventos.push({ tipo: "zorro" });
    } else {
      llegaHiena(partida, angulo, VIDA_DUO * mas);
      llegaZorro(partida, angulo + Math.PI, VIDA_DUO * mas);
      partida.eventos.push({ tipo: "duo" });
    }
  }

  // ¡Llega la Ratota!
  if (partida.tiempo >= partida.proximoJefe) {
    partida.proximoJefe += CADA_JEFE;
    const angulo = Math.random() * Math.PI * 2;
    const vida = (350 + partida.tiempo * 2) * masJugadores(partida);
    const j = alAzar();
    // En la Guarida se turnan la Ratota y el Robotote
    const turno = Math.round(partida.tiempo / CADA_JEFE) % 2 === 0;
    const tipo = partida.mundo === "fabrica" || (partida.mundo === "guarida" && turno) ? "robotote" : "ratota";
    partida.enemigos.push(crearEnemigo(partida, tipo, j.x + Math.cos(angulo) * 16,
      j.z + Math.sin(angulo) * 16, vida * (partida.pesadilla ? PESADILLA.jefes : 1), 2.1));
    partida.eventos.push({ tipo: "jefe", quien: tipo });
  }

  partida.proximaRata -= dt;
  if (partida.proximaRata > 0 || partida.enemigos.length >= MAX_ENEMIGOS) return;

  // Empieza suave (una rata cada 2.5 s) y poco a poco salen más seguido,
  // hasta una cada 0.35 s hacia los 3 minutos. Después de los 2 minutos salen de a dos, y de a tres después de los 4.
  const t = partida.tiempo;
  partida.proximaRata = Math.max(0.35, 2.5 - t * 0.012);
  if (partida.pesadilla) partida.proximaRata *= PESADILLA.aparecen; // en Pesadilla salen más seguido
  partida.proximaRata /= 1 + 0.4 * (partida.jugadores.length - 1);   // con amigos salen más seguido
  // Mientras la Hiena está en el mapa salen menos, para poder concentrarse en esquivar
  if (partida.enemigos.some((e) => FINALES.includes(e.tipo))) partida.proximaRata *= 1.8;
  const cuantas = t > 420 ? 4 : t > 240 ? 3 : t > 120 ? 2 : 1; // después de los 7:00 (Sin Fin), de a cuatro

  for (let i = 0; i < cuantas; i++) {
    // Aparecen en un círculo alrededor de un jugador, fuera de la pantalla
    const centro = alAzar();
    const angulo = Math.random() * Math.PI * 2;
    const lejos = 18 + Math.random() * 4;
    // Al principio son débiles y más lentas que cualquier animalito; con el tiempo se ponen bravas
    // Después de los 3 minutos se ponen bravas de verdad: más resistentes y casi tan rápidas como uno
    let vida = 15 + t * 0.12 + Math.max(0, t - 180) * 0.2;
    let velocidad = 1.8 + Math.min(t * 0.006, 1.2) + Math.min(Math.max(0, t - 180) * 0.008, 1.6) + Math.random() * 0.3;
    // Cada mundo es más difícil que el anterior desde el principio
    const dificultad = DIFICULTAD[partida.mundo];
    vida *= dificultad.vida;
    velocidad *= dificultad.rapidez;
    if (partida.pesadilla) {
      vida *= PESADILLA.vida;
      velocidad *= PESADILLA.rapidez;
    }
    const tipo = escogerTipo(t, partida.mundo);
    const datos = ENEMIGOS[tipo];
    const e = crearEnemigo(partida, tipo,
      centro.x + Math.cos(angulo) * lejos, centro.z + Math.sin(angulo) * lejos,
      vida * (datos.vida || 1), velocidad * (datos.rapidez || 1));
    // Pesadilla: algunos salen élite, y durante "¡Enemigos gigantes!" todos salen enormes
    if (partida.pesadilla && partida.caos && partida.caos.tipo === "gigantes") volverGrande(e, 1.7, 3);
    else if (partida.pesadilla && Math.random() < PROB_ELITE) {
      volverGrande(e, 1.35, 2.5);
      e.elite = true;
    }
    partida.enemigos.push(e);
  }
}

// Cooperativo: los jefes traen 50% más vida por cada amigo
function masJugadores(partida) {
  return 1 + 0.5 * (partida.jugadores.length - 1);
}

// Un enemigo más grande, con más vida y que muerde más duro
function volverGrande(e, tamano, vida) {
  e.escala = tamano;
  e.radio *= tamano;
  e.vida *= vida;
  e.vidaMax *= vida;
  e.dano = Math.round(e.dano * 1.5);
  e.galletas *= 2;
}

// Cada cierto tiempo pasa algo loco
function hacerCaos(partida, dt) {
  const j = alAzar();
  if (partida.caos) {
    const c = partida.caos;
    c.dura -= dt;
    if (c.tipo === "lluvia") {
      // Caen bombas al azar cerca del jugador
      c.recarga = (c.recarga || 0) - dt;
      if (c.recarga <= 0) {
        c.recarga = 0.5;
        const angulo = Math.random() * Math.PI * 2;
        const lejos = Math.random() * 8;
        const x = j.x + Math.cos(angulo) * lejos, z = j.z + Math.sin(angulo) * lejos;
        partida.bombas.push({ id: partida.siguienteId++, desdeX: x, desdeZ: z, x: x, z: z,
                              vuelo: BOMBA.vuelo, mecha: BOMBA.mecha, rebote: true });
      }
    }
    if (c.dura <= 0) partida.caos = null;
    return;
  }
  partida.proximoCaos -= dt;
  if (partida.proximoCaos > 0) return;
  partida.proximoCaos = CADA_CAOS;
  const tipos = Object.keys(CAOS);
  const tipo = tipos[Math.floor(Math.random() * tipos.length)];
  partida.caos = { tipo: tipo, dura: CAOS[tipo].dura };
  partida.eventos.push({ tipo: "caos", caos: tipo, nombre: CAOS[tipo].nombre });
  if (tipo === "estampida") {
    // Una fila de enemigos rapidísimos que cruzan corriendo de un lado al otro
    const angulo = Math.random() * Math.PI * 2;
    const dx = Math.cos(angulo), dz = Math.sin(angulo);
    const t = partida.tiempo;
    for (let i = -8; i <= 8; i++) {
      const x = j.x - dx * 18 + -dz * i * 1.3;
      const z = j.z - dz * 18 + dx * i * 1.3;
      const tipo = partida.mundo === "fabrica" ? "robot" : partida.mundo === "guarida" && i % 2 ? "robot" : "rata";
      const e = crearEnemigo(partida, tipo, x, z, (15 + t * 0.12) * PESADILLA.vida, 8);
      e.estampida = { dx: dx, dz: dz, tiempo: 6 };
      partida.enemigos.push(e);
    }
  }
}

const RADIO_ZEN = 6; // Paz zen: hasta dónde frena enemigos y cura amigos
const SIN_CALMOS = [];
function moverEnemigos(partida, dt) {
  const lista = partida.enemigos;
  // Capibaras en Paz zen: la lista solo se arma cuando hay alguna (casi nunca)
  const calmos = vivosAhora.some((j) => j.zen > 0) ? vivosAhora.filter((j) => j.zen > 0) : SIN_CALMOS;

  // Cada enemigo va hacia el jugador más cercano (más despacio si está frenado)
  for (const e of lista) {
    const j = masCercano(e);
    const dx = j.x - e.x;
    const dz = j.z - e.z;
    const lejos = Math.sqrt(dx * dx + dz * dz) || 1;
    let rapidez = e.lenta > 0 ? e.velocidad * 0.45 : e.velocidad;
    let haciaX = dx / lejos;
    let haciaZ = dz / lejos;
    e.fase += dt;
    if (e.estampida) {
      // En la estampida corren derecho sin mirar a nadie
      haciaX = e.estampida.dx;
      haciaZ = e.estampida.dz;
      e.estampida.tiempo -= dt;
      if (e.estampida.tiempo <= 0) e.vida = 0; // se fueron corriendo (sin soltar nada)
    }
    if (partida.caos && partida.caos.tipo === "locura") rapidez *= 1.5; // ¡todos enloquecieron!
    // La calma de la capibara frena a las que estén cerca de ella, persigan a quien persigan
    if (calmos.length > 0 && calmos.some((c) => distancia(c, e) < RADIO_ZEN)) rapidez *= 0.4;
    if (e.aturdida > 0) rapidez = 0;               // aturdida por el cascabel: no se mueve
    if (e.huye > 0) { haciaX = -haciaX; haciaZ = -haciaZ; } // asustada por el guauzazo

    if (e.tipo === "hiena") {
      // La Hiena no se pega a uno: le gusta quedarse a media distancia tirando bombas
      if (lejos < 5) rapidez *= 0.3;
      e.riendo = Math.max(0, e.riendo - dt);
    }
    if (e.tipo === "zorro" && e.embiste > 0) {
      // Embestida: primero se queda quieto apuntando, luego sale disparado en línea recta
      e.embiste -= dt;
      if (e.embiste <= 0) e.dano = ENEMIGOS.zorro.dano;
      if (e.embiste > EMBESTIDA.dura) rapidez = 0;
      else rapidez = EMBESTIDA.rapidez;
      haciaX = e.embisteX;
      haciaZ = e.embisteZ;
    } else if (e.tipo === "zorro" && lejos < 6) {
      rapidez *= 0.4; // le gusta mantener la distancia
    }
    if (e.quieta) rapidez = 0;                 // las torretas no se mueven
    if (e.dispara && !e.quieta && lejos < 7) {
      // El escorpión se queda lejos y desde ahí escupe
      haciaX = -haciaX * 0.5;
      haciaZ = -haciaZ * 0.5;
    }
    if (e.ondula) {
      // La serpiente avanza haciendo eses
      const lado = Math.sin(e.fase * 6) * 1.1;
      haciaX += -dz / lejos * lado;
      haciaZ += dx / lejos * lado;
      const largo = Math.sqrt(haciaX * haciaX + haciaZ * haciaZ);
      haciaX /= largo;
      haciaZ /= largo;
    }
    if (e.salta) {
      // El sapo salta 0.45 s (rapidito) y descansa 0.55 s
      const ciclo = e.fase % 1;
      const saltando = ciclo < 0.45;
      e.enSalto = saltando ? Math.sin((ciclo / 0.45) * Math.PI) : 0;
      rapidez = saltando ? rapidez * 2.2 : 0;
    }
    if (e.vuela) {
      // El cuervo zigzaguea: se mueve un poco de lado a lado mientras avanza
      const lado = Math.sin(e.fase * 4) * 0.7;
      haciaX += -dz / lejos * lado;
      haciaZ += dx / lejos * lado;
      const largo = Math.sqrt(haciaX * haciaX + haciaZ * haciaZ);
      haciaX /= largo;
      haciaZ /= largo;
    }

    e.x += haciaX * rapidez * dt;
    e.z += haciaZ * rapidez * dt;
    e.angulo = e.tipo === "zorro" && e.embiste > 0 ? Math.atan2(e.embisteX, e.embisteZ)
             : e.ondula ? Math.atan2(haciaX, haciaZ) : Math.atan2(dx, dz);
    if (!e.vuela && !e.jefe && !e.quieta) empujarBandas(partida, e, dt);
    e.lenta = Math.max(0, e.lenta - dt);
    e.aturdida = Math.max(0, e.aturdida - dt);
    e.huye = Math.max(0, e.huye - dt);
    e.golpeada = Math.max(0, e.golpeada - dt);
    e.golpeOrbita = Math.max(0, e.golpeOrbita - dt);
    e.recargaMordida = Math.max(0, e.recargaMordida - dt);
  }

  // Que no se amontonen todas en el mismo punto: se empujan entre ellas
  for (let a = 0; a < lista.length; a++) {
    for (let b = a + 1; b < lista.length; b++) {
      const dx = lista[b].x - lista[a].x;
      const dz = lista[b].z - lista[a].z;
      const lejos = Math.sqrt(dx * dx + dz * dz) || 0.01;
      const minimo = lista[a].radio + lista[b].radio;
      if (lejos < minimo) {
        const empuje = (minimo - lejos) / 2;
        lista[a].x -= (dx / lejos) * empuje;
        lista[a].z -= (dz / lejos) * empuje;
        lista[b].x += (dx / lejos) * empuje;
        lista[b].z += (dz / lejos) * empuje;
      }
    }
  }

  // A las ratas también les estorba la basura
  // (los cuervos vuelan por encima, a ellos no)
  for (const e of lista) if (!e.vuela) sacarDeObstaculos(e, e.radio);

  // Nadie se le mete a los jugadores: se quedan alrededor, pegaditos al borde
  for (const j of vivosAhora) {
    for (const e of lista) {
      const dx = e.x - j.x;
      const dz = e.z - j.z;
      const minimo = RADIO_JUGADOR + e.radio;
      if (Math.abs(dx) > minimo || Math.abs(dz) > minimo) continue; // lejos: ni se calcula la raíz
      const lejos = Math.sqrt(dx * dx + dz * dz) || 0.01;
      if (lejos < minimo) {
        e.x = j.x + (dx / lejos) * minimo;
        e.z = j.z + (dz / lejos) * minimo;
      }
    }
  }
}

// ===== Ataques =====
function danar(partida, e, cantidad) {
  if (e.vida <= 0) return;
  // Paz zen: el punto débil del jefe queda marcado y recibe el doble
  if (e.jefe && vivosAhora.some((j) => j.zen > 0)) cantidad *= 2;
  e.vida -= cantidad;
  e.golpeada = 0.15;
  if (e.vida <= 0) {
    partida.ratasVencidas++;
    if (e.tipo === "maquina" || ((e.tipo === "hiena" || e.tipo === "zorro") && partida.mundo !== "guarida")) {
      // ¡Ganó el mundo!
      partida.ganada = true;
      partida.finalesVencidos++;
      if (partida.sinFin) {
        // En el Sin Fin se sigue jugando: el jefe vuelve en 3 minutos, más fuerte
        partida.jefeFinalLlego = false;
        partida.proximoFinal = partida.tiempo + 180;
        partida.eventos.push({ tipo: "finalVencido", vez: partida.finalesVencidos });
      } else {
        partida.terminada = true;
        partida.eventos.push({ tipo: "victoria" });
      }
    } else if (e.tipo === "hiena" || e.tipo === "zorro") {
      // En la Guarida: si cae uno, el otro se enfurece; si caen los dos, se fusionan
      const companero = partida.enemigos.find((o) => (o.tipo === "hiena" || o.tipo === "zorro") && o !== e && o.vida > 0);
      if (companero) {
        companero.furiosa = true;
        partida.eventos.push({ tipo: "furia", quien: companero.tipo });
      } else {
        const maquina = crearEnemigo(partida, "maquina", e.x, e.z, VIDA_MAQUINA * (partida.pesadilla ? PESADILLA.jefes : 1), 1.8);
        maquina.furiosa = false;
        maquina.recargaBomba = 3;
        maquina.recargaRobots = 6;
        maquina.recargaLaser = 4;
        maquina.riendo = 0;
        partida.enemigos.push(maquina);
        partida.eventos.push({ tipo: "fusion", x: e.x, z: e.z });
      }
    }
    partida.eventos.push({ tipo: "vencida", x: e.x, z: e.z, jefe: e.jefe, enemigo: e.tipo });
    // Suelta galletas (la Ratota suelta un montón alrededor)
    for (let i = 0; i < e.galletas; i++) {
      const angulo = (i / e.galletas) * Math.PI * 2;
      const lejos = e.galletas > 1 ? 1.2 : 0;
      partida.galletas.push({ id: partida.siguienteId++, x: e.x + Math.cos(angulo) * lejos,
                              z: e.z + Math.sin(angulo) * lejos, regada: false, edad: 0 });
    }
    // La Ratota suelta un objeto del poder especial
    if (e.tipo === "ratota" || e.tipo === "robotote") soltarObjeto(partida, e.x + 1, e.z);
    // Huellitas doradas: los jefes siempre, los demás de vez en cuando (las torretas no)
    if (FINALES.includes(e.tipo)) { // directo al bolsillo: la partida puede terminar en ese mismo momento
      const valor = HUELLITAS_JEFE_FINAL * (partida.pesadilla ? PESADILLA.premio : 1);
      partida.huellitas += valor;
      partida.eventos.push({ tipo: "huellita", valor: valor, x: e.x, z: e.z });
    }
    else if (e.jefe) {
      soltarHuellita(partida, e.x - 1, e.z, HUELLITAS_MINI_JEFE);
      partida.miniJefesVencidos++;
    }
    else if (e.elite || (e.tipo !== "torreta" && Math.random() < PROB_HUELLITA)) soltarHuellita(partida, e.x, e.z, 1);
    // A veces suelta comidita (la Ratota siempre)
    if (e.jefe || Math.random() < PROB_COMIDA) {
      partida.comidas.push({ id: partida.siguienteId++, tipo: Math.random() < 0.5 ? "manzana" : "sanduche",
                             x: e.x, z: e.z, edad: 0 });
    }
  }
}

function rataMasCercana(partida, desde, maximo, excepto = null) {
  let mejor = null;
  let mejorDistancia = maximo;
  for (const e of partida.enemigos) {
    if (e.vida <= 0 || e === excepto) continue;
    const d = distancia(desde, e) - e.radio; // los grandes (como la Hiena) se alcanzan desde más lejos
    if (d < mejorDistancia) {
      mejor = e;
      mejorDistancia = d;
    }
  }
  return mejor;
}

// ¿La rata está dentro del abanico que sale del jugador hacia donde mira?
function dentroDelAbanico(j, e, alcance, apertura, direccion) {
  const d = distancia(j, e);
  if (d > alcance + e.radio) return false;
  let diferencia = Math.atan2(e.x - j.x, e.z - j.z) - direccion;
  diferencia = Math.atan2(Math.sin(diferencia), Math.cos(diferencia));
  return Math.abs(diferencia) < apertura / 2 || d < RADIO_JUGADOR + e.radio;
}

// Varias ratas, de la más cercana a la más lejana
function ratasMasCercanas(partida, desde, maximo, cuantas) {
  return partida.enemigos
    .filter((e) => e.vida > 0 && distancia(desde, e) < maximo)
    .sort((a, b) => distancia(desde, a) - distancia(desde, b))
    .slice(0, cuantas);
}

// El ataque del personaje con todas sus mejoras aplicadas
export function ataqueDe(j) {
  const a = { ...PERSONAJES[j.personaje].ataque };
  const n = (id) => j.mejoras[id] || 0;
  a.dano *= (1 + 0.2 * n("fuerza")) * (j.fuerzaBase || 1);
  if (j.fuerte > 0) a.dano *= 2; // después del Bambuzazo
  if (a.cada) a.cada *= Math.pow(0.88, n("veloz"));
  if (a.giro) a.giro *= 1 + 0.15 * n("veloz");
  if (a.alcance) a.alcance *= 1 + 0.15 * n("alcance");
  if (a.radio) a.radio *= 1 + 0.1 * n("alcance");
  if (a.rapidez) a.rapidez *= 1 + 0.15 * n("alcance");
  a.disparos = 1;
  const e = n("especial");
  if (a.forma === "orbita") a.cantidad += e;
  if (a.forma === "arco") a.apertura *= 1 + 0.25 * e;
  if (a.forma === "cono") { a.apertura *= 1 + 0.2 * e; a.alcance += 0.5 * e; }
  if (a.forma === "aura") a.cura += e;
  if (a.forma === "onda") a.empuje += 0.6 * e;
  if (a.proyectil === "balon") a.rebotes += e;
  if (a.proyectil === "basura") a.disparos += e;
  if (a.proyectil === "burbuja") a.frena += e;
  return a;
}

function atacar(partida, j, dt) {
  const ataque = ataqueDe(j);

  // Las órbitas giran siempre y golpean lo que tocan
  if (ataque.forma === "orbita") {
    j.orbitas = [];
    for (let i = 0; i < ataque.cantidad; i++) {
      const angulo = partida.tiempo * ataque.giro + (i * Math.PI * 2) / ataque.cantidad;
      j.orbitas.push({ x: j.x + Math.sin(angulo) * ataque.radio, z: j.z + Math.cos(angulo) * ataque.radio, angulo: angulo });
    }
    for (const e of partida.enemigos) {
      if (e.golpeOrbita > 0) continue;
      for (const o of j.orbitas) {
        if (distancia(o, e) < 0.9 + e.radio) { // el bambú es largo: golpea en un área amplia
          danar(partida, e, ataque.dano);
          e.golpeOrbita = 0.5;
          // El bambú la empuja hacia afuera (a la Ratota casi no la mueve)
          const lejos = distancia(j, e) || 1;
          const empuje = e.jefe ? ataque.empuje * 0.15 : ataque.empuje;
          e.x += ((e.x - j.x) / lejos) * empuje;
          e.z += ((e.z - j.z) / lejos) * empuje;
          break;
        }
      }
    }
    return;
  }

  // El aura de la capibara cura poquito a poco a ella y a los amigos que estén dentro del círculo
  if (ataque.forma === "aura") {
    for (const o of vivosAhora) {
      if (o === j || distancia(o, j) < ataque.alcance) o.vida = Math.min(o.vidaMax, o.vida + ataque.cura * dt);
    }
  }

  j.recargaAtaque -= dt;
  if (j.recargaAtaque > 0) return;

  if (ataque.forma === "proyectil") {
    const objetivos = ratasMasCercanas(partida, j, 14, ataque.disparos);
    if (objetivos.length === 0) return; // sin ratas cerca, espera
    // Si hay un jefe a tiro, uno de cada dos disparos va directo a él
    const jefe = partida.enemigos.find((e) => e.jefe && e.vida > 0 && distancia(j, e) < 14);
    j.turnoJefe = !j.turnoJefe;
    if (jefe && j.turnoJefe && objetivos[0] !== jefe) objetivos[0] = jefe;
    for (let i = 0; i < ataque.disparos; i++) {
      const objetivo = objetivos[i % objetivos.length];
      // Si hay menos ratas que disparos, los extra salen un poquito abiertos
      const abierto = i >= objetivos.length ? (i % 2 === 0 ? 0.3 : -0.3) : 0;
      const direccion = Math.atan2(objetivo.x - j.x, objetivo.z - j.z) + abierto;
      if (i === 0) partida.eventos.push({ tipo: "disparo", proyectil: ataque.proyectil, n: j.num });
      partida.proyectiles.push({
        id: partida.siguienteId++,
        tipo: ataque.proyectil,
        dueno: j.num,       // de quién es (para el Triple de oro)
        x: j.x, z: j.z,
        vx: Math.sin(direccion) * ataque.rapidez,
        vz: Math.cos(direccion) * ataque.rapidez,
        dano: ataque.dano,
        rebotes: ataque.rebotes || 0,
        frena: ataque.frena || 0,
        vida: 1.6,          // segundos antes de desaparecer
        ultimo: null        // la última rata que golpeó (para no repetirla al rebotar)
      });
    }
    j.recargaAtaque = ataque.cada;
    return;
  }

  // Los golpes hacia el frente apuntan solos a la rata más cercana
  let direccion = j.angulo;
  if (ataque.forma === "arco" || ataque.forma === "cono") {
    const objetivo = rataMasCercana(partida, j, ataque.alcance + 1.5);
    if (!objetivo) return; // sin ratas cerca, espera
    direccion = Math.atan2(objetivo.x - j.x, objetivo.z - j.z);
  }

  // Ataques alrededor o hacia el frente
  j.recargaAtaque = ataque.cada;
  partida.eventos.push({ tipo: "ataque", forma: ataque.forma, x: j.x, z: j.z, angulo: direccion, n: j.num,
                         alcance: ataque.alcance, apertura: ataque.apertura });
  for (const e of partida.enemigos) {
    if (ataque.forma === "aura" || ataque.forma === "onda") {
      const d = distancia(j, e);
      if (d < ataque.alcance + e.radio) {
        danar(partida, e, ataque.dano);
        if (ataque.empuje) {
          // La onda del pug las empuja lejos (a la Ratota casi no la mueve)
          const lejos = d || 1;
          const empuje = e.jefe ? ataque.empuje * 0.15 : ataque.empuje;
          e.x += ((e.x - j.x) / lejos) * empuje;
          e.z += ((e.z - j.z) / lejos) * empuje;
        }
      }
    } else if (dentroDelAbanico(j, e, ataque.alcance, ataque.apertura, direccion)) {
      danar(partida, e, ataque.dano);
    }
  }
}

function moverProyectiles(partida, dt) {
  for (const p of partida.proyectiles) {
    // El balón dorado (y los balones de su dueño durante el Triple de oro) persiguen a su objetivo
    if (p.tipo === "dorado" || (p.tipo === "balon" && partida.jugadores[p.dueno].punteria > 0)) {
      const objetivo = rataMasCercana(partida, p, 10, p.ultimo);
      if (objetivo) {
        const dx = objetivo.x - p.x;
        const dz = objetivo.z - p.z;
        const lejos = Math.sqrt(dx * dx + dz * dz) || 1;
        const rapidez = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
        p.vx = (dx / lejos) * rapidez;
        p.vz = (dz / lejos) * rapidez;
      }
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.vida -= dt;

    // La basura del mapa también detiene los proyectiles
    if (p.tipo !== "dorado" && chocaConObstaculo(p, RADIO_PROYECTIL)) p.vida = 0; // el dorado pasa por encima

    for (const e of partida.enemigos) {
      if (p.vida <= 0) break;
      if (e.vida <= 0 || e === p.ultimo) continue;
      if (distancia(p, e) < RADIO_PROYECTIL + e.radio) {
        danar(partida, e, p.dano);
        if (p.frena) e.lenta = p.frena;
        partida.eventos.push({ tipo: "impacto", proyectil: p.tipo, x: e.x, z: e.z });
        p.ultimo = e;
        // ¿Rebota hacia otra rata? (balones del pingüino)
        const siguiente = p.rebotes > 0 ? rataMasCercana(partida, e, p.tipo === "dorado" ? 10 : 6, e) : null;
        if (siguiente) {
          p.rebotes--;
          const dx = siguiente.x - p.x;
          const dz = siguiente.z - p.z;
          const lejos = Math.sqrt(dx * dx + dz * dz) || 1;
          const rapidez = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
          p.vx = (dx / lejos) * rapidez;
          p.vz = (dz / lejos) * rapidez;
          p.vida = 1.2;
        } else {
          p.vida = 0;
        }
      }
    }
  }
  partida.proyectiles = partida.proyectiles.filter((p) => p.vida > 0);
}

// ===== Ataques de la Hiena =====
function atacarHiena(partida, dt) {
  // La máquina de la Guarida también lanza bombas y saca robots
  const h = partida.enemigos.find((e) => (e.tipo === "hiena" || e.tipo === "maquina") && e.vida > 0);
  if (!h) return;
  const j = masCercano(h);

  // Con la mitad de la vida se enfurece
  if (!h.furiosa && h.vida < h.vidaMax / 2) {
    h.furiosa = true;
    partida.eventos.push({ tipo: "furia", quien: h.tipo });
  }

  // Bombas: caen cerca del jugador
  h.recargaBomba -= dt;
  if (h.recargaBomba <= 0) {
    h.recargaBomba = h.furiosa ? 2 : 3;
    const cuantas = h.furiosa ? 5 : 3;
    for (let i = 0; i < cuantas; i++) {
      // La primera va justo donde está el jugador; las otras, un poquito alrededor
      const angulo = Math.random() * Math.PI * 2;
      const lejos = i === 0 ? 0 : 1.5 + Math.random() * 2.5;
      partida.bombas.push({
        id: partida.siguienteId++,
        desdeX: h.x, desdeZ: h.z,       // de dónde la tiró (para dibujar el vuelo)
        x: j.x + Math.cos(angulo) * lejos,
        z: j.z + Math.sin(angulo) * lejos,
        vuelo: BOMBA.vuelo,
        mecha: BOMBA.mecha
      });
    }
    h.riendo = 0.8;
    partida.eventos.push({ tipo: "risa" });
  }

  // Robots: saca cuatro robotcitos de chatarra a su alrededor
  h.recargaRobots -= dt;
  if (h.recargaRobots <= 0) {
    h.recargaRobots = h.furiosa ? 6 : 8;
    for (let i = 0; i < 4; i++) {
      const angulo = (i / 4) * Math.PI * 2;
      partida.enemigos.push(crearEnemigo(partida, "robot",
        h.x + Math.cos(angulo) * 2, h.z + Math.sin(angulo) * 2, 30 + partida.tiempo * 0.05, 3.2));
    }
    partida.eventos.push({ tipo: "robots", x: h.x, z: h.z });
  }
}

function moverBombas(partida, dt) {
  const nuevasBombas = [];
  for (const b of partida.bombas) {
    if (b.vuelo > 0) {
      b.vuelo -= dt;      // todavía va por el aire
      continue;
    }
    b.mecha -= dt;        // ya cayó: la mecha se va quemando
    if (b.mecha <= 0) {
      b.exploto = true;
      partida.eventos.push({ tipo: "explosion", x: b.x, z: b.z, radio: BOMBA.radio });
      // Pesadilla: la bomba rebota una vez y cae otra vez un poquito más allá
      if (partida.pesadilla && !b.rebote) {
        const angulo = Math.random() * Math.PI * 2;
        nuevasBombas.push({ id: partida.siguienteId++, desdeX: b.x, desdeZ: b.z,
          x: b.x + Math.cos(angulo) * 3, z: b.z + Math.sin(angulo) * 3,
          vuelo: BOMBA.vuelo, mecha: BOMBA.mecha, rebote: true });
      }
      // Canecudo: la bomba que cae sobre la cúpula rebota y le pega a la Hiena
      if (vivosAhora.some((j) => j.cupula > 0 && distancia(j, b) < RADIO_CUPULA + 0.5)) {
        const h = partida.enemigos.find((e) => (e.tipo === "hiena" || e.tipo === "maquina") && e.vida > 0);
        if (h) {
          danar(partida, h, 40);
          partida.eventos.push({ tipo: "explosion", x: h.x, z: h.z, radio: 1.5 });
        }
        continue;
      }
      for (const j of vivosAhora) {
        if (distancia(j, b) < BOMBA.radio + RADIO_JUGADOR && !intocable(j)) {
          j.vida -= BOMBA.dano;
          if (j.golpeado <= 0 && j.galletas > 0) regarGalletas(partida, j, Math.min(3, j.galletas));
          j.golpeado = 0.4;
        }
      }
      // ¡Las bombas también les hacen daño a las ratas que estén cerca!
      for (const e of partida.enemigos) {
        if (!FINALES.includes(e.tipo) && distancia(e, b) < BOMBA.radio + e.radio) danar(partida, e, 40);
      }
    }
  }
  partida.bombas = partida.bombas.filter((b) => !b.exploto).concat(nuevasBombas);
}

// ===== Ataques del Zorro Mecánico =====
function atacarZorro(partida, dt) {
  // La máquina de la Guarida también dispara láseres (pero no embiste ni pone torretas)
  const z = partida.enemigos.find((e) => (e.tipo === "zorro" || e.tipo === "maquina") && e.vida > 0);
  if (!z) return;
  const j = masCercano(z);
  const esMaquina = z.tipo === "maquina";

  if (!z.furiosa && z.vida < z.vidaMax / 2) {
    z.furiosa = true;
    partida.eventos.push({ tipo: "furia", quien: z.tipo });
  }
  if (z.embiste > 0) return; // mientras embiste no hace nada más

  // Láseres: salen del zorro en abanico hacia el jugador
  z.recargaLaser -= dt;
  if (z.recargaLaser <= 0) {
    z.recargaLaser = z.furiosa ? 4 : 6;
    const cuantos = z.furiosa ? 5 : 3;
    const hacia = Math.atan2(j.x - z.x, j.z - z.z);
    for (let i = 0; i < cuantos; i++) {
      const angulo = hacia + (i - (cuantos - 1) / 2) * 0.35;
      // Pesadilla: los láseres giran despacito y duran más
      partida.laseres.push({ id: partida.siguienteId++, x: z.x, z: z.z, angulo: angulo,
                             aviso: LASER.aviso, dura: partida.pesadilla ? 1.2 : LASER.dura, golpeados: [],
                             gira: partida.pesadilla ? 0.5 : 0 });
    }
    partida.eventos.push({ tipo: "laserAviso" });
  }
  if (esMaquina) return;

  // Embestida: avisa con una línea en el piso y sale corriendo en línea recta
  z.recargaEmbestida -= dt;
  if (z.recargaEmbestida <= 0) {
    z.recargaEmbestida = z.furiosa ? 5 : 7;
    const dx = j.x - z.x, dz = j.z - z.z;
    const lejos = Math.sqrt(dx * dx + dz * dz) || 1;
    z.embisteX = dx / lejos;
    z.embisteZ = dz / lejos;
    z.embiste = EMBESTIDA.aviso + EMBESTIDA.dura;
    z.dano = EMBESTIDA.dano;
    partida.eventos.push({ tipo: "embestida" });
  }

  // Torretas: pone dos cerca del jugador
  z.recargaTorretas -= dt;
  if (z.recargaTorretas <= 0) {
    z.recargaTorretas = z.furiosa ? 10 : 13;
    for (let i = 0; i < 2; i++) {
      const angulo = Math.random() * Math.PI * 2;
      const t = crearEnemigo(partida, "torreta", j.x + Math.cos(angulo) * 7, j.z + Math.sin(angulo) * 7,
                             60 + partida.tiempo * 0.05, 0);
      t.recargaDisparo = 1.5;
      t.vence = 12; // se apaga sola a los 12 segundos
      sacarDeObstaculos(t, t.radio);
      partida.enemigos.push(t);
    }
    partida.eventos.push({ tipo: "torretas", x: j.x, z: j.z });
  }
}

// Torretas y escorpiones disparan bolitas hacia el jugador
function dispararEnemigos(partida, dt) {
  for (const e of partida.enemigos) {
    if (!e.dispara && !e.quieta) continue;
    if (e.vence !== undefined) {
      e.vence -= dt;
      if (e.vence <= 0) { e.vida = 0; partida.eventos.push({ tipo: "vencida", x: e.x, z: e.z, enemigo: e.tipo }); continue; }
    }
    e.recargaDisparo -= dt;
    if (e.recargaDisparo > 0 || e.aturdida > 0 || e.huye > 0) continue;
    const j = masCercano(e);
    const dx = j.x - e.x, dz = j.z - e.z;
    const lejos = Math.sqrt(dx * dx + dz * dz) || 1;
    if (lejos > 12) continue;
    e.recargaDisparo = e.quieta ? 1.5 : 3;
    partida.balas.push({ id: partida.siguienteId++, tipo: e.quieta ? "bala" : "veneno", x: e.x, z: e.z,
                         vx: (dx / lejos) * BALA.rapidez, vz: (dz / lejos) * BALA.rapidez, vida: 2 });
    partida.eventos.push({ tipo: "disparoEnemigo", quien: e.tipo });
  }
}

function moverBalas(partida, dt) {
  for (const b of partida.balas) {
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.vida -= dt;
    if (chocaConObstaculo(b, 0.15)) b.vida = 0;
    // La cúpula del mapache las devuelve
    if (!b.devuelta && vivosAhora.some((j) => j.cupula > 0 && distancia(j, b) < RADIO_CUPULA)) {
      b.vx = -b.vx;
      b.vz = -b.vz;
      b.devuelta = true;
    }
    if (b.devuelta) {
      for (const e of partida.enemigos) {
        if (b.vida > 0 && distancia(b, e) < e.radio + 0.2) { danar(partida, e, 20); b.vida = 0; }
      }
      continue;
    }
    for (const j of vivosAhora) {
      if (b.vida > 0 && distancia(j, b) < RADIO_JUGADOR + 0.15) {
        b.vida = 0;
        if (!intocable(j)) golpearJugador(partida, j, BALA.dano);
      }
    }
  }
  partida.balas = partida.balas.filter((b) => b.vida > 0);
}

function moverLaseres(partida, dt) {
  for (const l of partida.laseres) {
    l.angulo += l.gira * dt;
    if (l.aviso > 0) { // todavía es una rayita de aviso
      l.aviso -= dt;
      if (l.aviso <= 0) partida.eventos.push({ tipo: "laser" });
      continue;
    }
    l.dura -= dt;
    // ¿Algún jugador está sobre la línea del láser? (a cada uno lo quema una sola vez)
    for (const j of vivosAhora) {
      const dx = j.x - l.x, dz = j.z - l.z;
      const aLoLargo = dx * Math.sin(l.angulo) + dz * Math.cos(l.angulo);
      const deLado = Math.abs(dx * Math.cos(l.angulo) - dz * Math.sin(l.angulo));
      if (!l.golpeados.includes(j.num) && aLoLargo > 0 && aLoLargo < LASER.largo && deLado < LASER.ancho / 2 + RADIO_JUGADOR * 0.6) {
        l.golpeados.push(j.num);
        if (!intocable(j)) golpearJugador(partida, j, LASER.dano);
      }
    }
  }
  partida.laseres = partida.laseres.filter((l) => l.aviso > 0 || l.dura > 0);
}

// Daño que no es mordida (láseres, balas): quita vida y riega galletas
function golpearJugador(partida, j, cantidad) {
  j.vida -= cantidad;
  if (j.golpeado <= 0 && j.galletas > 0) regarGalletas(partida, j, Math.min(3, j.galletas));
  j.golpeado = 0.4;
  partida.eventos.push({ tipo: "mordida", x: j.x, z: j.z, n: j.num });
}

// ===== Mordidas: quitan vida y riegan galletas =====
function morder(partida, dt) {
  for (const j of vivosAhora) {
    if (intocable(j)) continue;
    for (const e of partida.enemigos) {
      if (e.vida <= 0 || e.recargaMordida > 0 || e.aturdida > 0 || e.dano <= 0) continue;
      if (distancia(j, e) < RADIO_JUGADOR + e.radio + 0.15) { // un poquito de margen: se quedan en el borde
        j.vida -= e.dano;
        e.recargaMordida = 1;
        // Si no estaba parpadeando, se le riegan hasta 3 galletas
        if (j.golpeado <= 0 && j.galletas > 0) regarGalletas(partida, j, Math.min(3, j.galletas));
        j.golpeado = 0.4;
        partida.eventos.push({ tipo: "mordida", x: j.x, z: j.z, n: j.num });
      }
    }
  }
}

function regarGalletas(partida, j, cuantas) {
  j.galletas -= cuantas;
  for (let i = 0; i < cuantas; i++) {
    const angulo = Math.random() * Math.PI * 2;
    const lejos = 2.6 + Math.random() * 1.2; // caen fuera del imán para tener que ir por ellas
    partida.galletas.push({
      id: partida.siguienteId++,
      x: j.x + Math.cos(angulo) * lejos,
      z: j.z + Math.sin(angulo) * lejos,
      regada: true,   // las regadas desaparecen si no las recoges rápido
      edad: 0
    });
  }
}

// ===== Galletas: el imán las atrae y al tocarlas se recogen =====
function moverGalletas(partida, dt) {
  for (const g of partida.galletas) {
    g.edad += dt;
    const j = masCercano(g);
    const d = distancia(j, g);
    g.lejos = d; // para borrar las que quedaron muy lejos de todos
    const lista = !g.regada || g.edad > 0.6; // las regadas tardan un poquito en poderse recoger
    if (lista && d < IMAN * j.imanBase * (1 + 0.5 * (j.mejoras.iman || 0))) {
      const rapidez = 9 * dt;
      g.x += ((j.x - g.x) / (d || 1)) * Math.min(rapidez, d);
      g.z += ((j.z - g.z) / (d || 1)) * Math.min(rapidez, d);
    }
    if (lista && distancia(j, g) < 0.6) {
      g.recogida = true;
      j.galletas++;
      partida.galletasRecogidas++;
      partida.eventos.push({ tipo: "galleta", n: j.num });
      ganarExperiencia(partida, j);
    }
  }
  // Cada galleta da experiencia. En cooperativo la barra es del equipo: la galleta que recoja
// cualquiera cuenta para todos, y suben de nivel juntos (cada uno escoge sus propias tarjetas).
function ganarExperiencia(partida, quien) {
  const equipo = partida.jugadores.length > 1 ? partida.jugadores : [quien];
  for (const j of equipo) {
    j.experiencia++;
    const necesita = galletasParaSubir(j.nivel, partida.jugadores.length);
    if (j.experiencia >= necesita) {
      j.experiencia -= necesita;
      j.nivel++;
      if (j.desconectado) continue;
      j.nivelesPendientes++;
      partida.eventos.push({ tipo: "nivel", nivel: j.nivel, n: j.num });
    }
  }
}

// Las regadas duran 6 s; las que quedaron muy lejos (fuera de la pantalla) se borran para que no pese
  partida.galletas = partida.galletas.filter((g) => !g.recogida && !(g.regada && g.edad > 6) && g.lejos < 40);
}

// ===== Huellitas doradas =====
function soltarHuellita(partida, x, z, valor) {
  if (partida.pesadilla) valor *= PESADILLA.premio; // en Pesadilla valen el doble
  partida.huellitasSueltas.push({ id: partida.siguienteId++, x: x, z: z, valor: valor, edad: 0 });
}

// El imán también las atrae; si nadie las recoge en 40 segundos, desaparecen.
// Además, cada minuto que aguanta da 2 huellitas.
function moverHuellitas(partida, dt) {
  for (const h of partida.huellitasSueltas) {
    h.edad += dt;
    const j = masCercano(h);
    const d = distancia(j, h);
    if (d < IMAN * j.imanBase * (1 + 0.5 * (j.mejoras.iman || 0))) {
      h.x += ((j.x - h.x) / (d || 1)) * Math.min(9 * dt, d);
      h.z += ((j.z - h.z) / (d || 1)) * Math.min(9 * dt, d);
    }
    if (distancia(j, h) < 0.7) {
      h.recogida = true;
      partida.huellitas += h.valor;
      partida.eventos.push({ tipo: "huellita", valor: h.valor, x: h.x, z: h.z });
    }
  }
  partida.huellitasSueltas = partida.huellitasSueltas.filter((h) => !h.recogida && h.edad < 40);
  const minutos = Math.floor(partida.tiempo / 60);
  if (minutos > partida.minutosPagados) {
    partida.minutosPagados = minutos;
    const valor = HUELLITAS_POR_MINUTO * (partida.pesadilla ? PESADILLA.premio : 1);
    partida.huellitas += valor;
    for (const j of vivosAhora) partida.eventos.push({ tipo: "huellita", valor: valor, x: j.x, z: j.z, n: j.num });
  }
}

// ===== Comidita: cura al tocarla (se acerca solita cuando uno pasa cerquita) =====
function recogerComida(partida, dt) {
  for (const c of partida.comidas) {
    c.edad += dt;
    const j = masCercano(c);
    // Se agarra con solo pasar por encima (el borde del animalito + el tamaño de la comida)
    // y si está muy cerquita, se le acerca solita
    const d = distancia(j, c);
    if (d < 2.2 && d > 0) {
      c.x += ((j.x - c.x) / d) * Math.min(6 * dt, d);
      c.z += ((j.z - c.z) / d) * Math.min(6 * dt, d);
    }
    if (distancia(j, c) < RADIO_JUGADOR + 0.55) {
      c.comida = true;
      j.vida = Math.min(j.vidaMax, j.vida + CURA_COMIDA);
      partida.comidasComidas++;
      partida.eventos.push({ tipo: "comida", x: c.x, z: c.z, n: j.num });
    }
  }
  // Si nadie la recoge en 25 segundos, desaparece
  partida.comidas = partida.comidas.filter((c) => !c.comida && c.edad < 25);
}

function quitarVencidas(partida) {
  partida.enemigos = partida.enemigos.filter((e) => e.vida > 0);
}

// ===== Poderes especiales =====
// En el aire (gato), en la cúpula (mapache), surfeando (pato) o recién revivido no le hacen daño
function intocable(j) {
  return j.salto > 0 || j.cupula > 0 || j.ola > 0 || j.caido || j.protegido > 0;
}

function soltarObjeto(partida, x, z) {
  const o = { id: partida.siguienteId++, x: x, z: z, edad: 0 };
  sacarDeObstaculos(o, 0.5);
  partida.objetos.push(o);
}

// Los objetos aparecen de vez en cuando cerca del jugador; al tocarlos se juntan
function moverObjetos(partida, dt) {
  partida.proximoObjeto -= dt;
  if (partida.proximoObjeto <= 0) {
    // Con amigos salen más seguido, para que a cada uno le toquen
    partida.proximoObjeto = CADA_OBJETO / partida.jugadores.length;
    if (partida.objetos.length < 2 + partida.jugadores.length) {
      const j = alAzar();
      const angulo = Math.random() * Math.PI * 2;
      const lejos = 5 + Math.random() * 6;
      soltarObjeto(partida, j.x + Math.cos(angulo) * lejos, j.z + Math.sin(angulo) * lejos);
    }
  }
  for (const o of partida.objetos) {
    o.edad += dt;
    const j = masCercano(o);
    if (j.objetos >= OBJETOS_PARA_PODER) continue; // con 3 ya no se recogen más
    // Igual que la comida: se agarra al tocarlo y, si uno pasa cerquita, se le acerca solito
    const d = distancia(j, o);
    if (d < 2.2 && d > 0) {
      o.x += ((j.x - o.x) / d) * Math.min(6 * dt, d);
      o.z += ((j.z - o.z) / d) * Math.min(6 * dt, d);
    }
    if (distancia(j, o) < RADIO_JUGADOR + 0.55) {
      o.recogido = true;
      j.objetos++;
      partida.eventos.push({ tipo: j.objetos === OBJETOS_PARA_PODER ? "poderListo" : "objeto", x: o.x, z: o.z, n: j.num });
    }
  }
  // Si nadie los recoge en 40 segundos, desaparecen
  partida.objetos = partida.objetos.filter((o) => !o.recogido && o.edad < 40);
}

// Empuja a un enemigo lejos de un punto (a los jefes casi no los mueve)
function empujar(e, desde, cuanto) {
  const lejos = distancia(desde, e) || 1;
  const fuerza = e.jefe ? cuanto * 0.15 : cuanto;
  e.x += ((e.x - desde.x) / lejos) * fuerza;
  e.z += ((e.z - desde.z) / lejos) * fuerza;
}

function usarPoder(partida, j) {
  if (j.objetos < OBJETOS_PARA_PODER || j.salto > 0 || j.ola > 0) return;
  j.objetos = 0;
  partida.poderesUsados++;
  const quien = j.personaje;
  const ataque = ataqueDe(j);
  partida.eventos.push({ tipo: "poder", personaje: quien, nombre: PODERES[quien].nombre, x: j.x, z: j.z, angulo: j.angulo, n: j.num });

  if (quien === "panda") {
    // Bambuzazo: onda que daña y empuja, y 8 s de golpes al doble
    for (const e of partida.enemigos) {
      if (distancia(j, e) < 6 + e.radio) {
        danar(partida, e, 60 * j.poderBase);
        empujar(e, j, 3);
      }
    }
    j.fuerte = 8 * j.poderBase;
  } else if (quien === "gato") {
    j.salto = 1.0; // al caer aturde (ver actualizarPoderes)
  } else if (quien === "pinguino") {
    // Triple de oro: un balón dorado que persigue y rebota 10 veces
    const jefe = partida.enemigos.find((e) => e.jefe && e.vida > 0 && distancia(j, e) < 16);
    const objetivo = jefe || rataMasCercana(partida, j, 16);
    const direccion = objetivo ? Math.atan2(objetivo.x - j.x, objetivo.z - j.z) : j.angulo;
    partida.proyectiles.push({
      id: partida.siguienteId++, tipo: "dorado", x: j.x, z: j.z,
      vx: Math.sin(direccion) * 14, vz: Math.cos(direccion) * 14,
      dano: ataque.dano * 3 * j.poderBase, rebotes: 10, frena: 0, vida: 3, ultimo: null
    });
    j.punteria = 6 * j.poderBase;
  } else if (quien === "capibara") {
    j.zen = 10 * j.poderBase;
  } else if (quien === "mapache") {
    j.cupula = 5 * j.poderBase;
  } else if (quien === "pug") {
    // Guauzazo: los pequeños desaparecen y los demás salen corriendo
    for (const e of partida.enemigos) {
      if (distancia(j, e) > 16) continue;
      if (e.jefe) {
        danar(partida, e, 40 * j.poderBase);
        empujar(e, j, 6);
      } else if (e.tipo === "sapo") {
        empujar(e, j, 6);
        e.huye = 4;
      } else {
        danar(partida, e, e.vida);
      }
    }
  } else if (quien === "pato") {
    // Piscinazo: se sube a una ola que va hacia donde mira
    j.ola = 2 * j.poderBase;
    j.olaX = Math.sin(j.angulo);
    j.olaZ = Math.cos(j.angulo);
    j.golpeadasOla = [];
  } else if (quien === "dino") {
    // Bazucazo: un cohete al jefe (o a la rata más cercana)
    const jefe = partida.enemigos.find((e) => e.jefe && e.vida > 0 && distancia(j, e) < 18);
    const objetivo = jefe || rataMasCercana(partida, j, 18);
    const destino = objetivo || { x: j.x + Math.sin(j.angulo) * 8, z: j.z + Math.cos(j.angulo) * 8 };
    const lejos = distancia(j, destino);
    partida.cohetes.push({ id: partida.siguienteId++, desdeX: j.x, desdeZ: j.z, x: destino.x, z: destino.z, fuerza: j.poderBase,
                           vuelo: 0, total: Math.max(0.3, lejos / COHETE.rapidez) });
    // El retroceso lo empuja hacia atrás
    const atras = Math.atan2(j.x - destino.x, j.z - destino.z);
    j.x += Math.sin(atras) * 1.5;
    j.z += Math.cos(atras) * 1.5;
  }
}

// Lo que pasa mientras duran los poderes
function actualizarPoderes(partida, dt) {
  for (const j of partida.jugadores) poderesDe(partida, j, dt);
}
function poderesDe(partida, j, dt) {
  // El gato cae: el cascabel aturde a los que estén cerca y luego corre más rápido
  if (j.salto > 0) {
    j.salto -= dt;
    if (j.salto <= 0) {
      j.salto = 0;
      j.rapido = 5;
      for (const e of partida.enemigos) {
        if (distancia(j, e) < 5 + e.radio) e.aturdida = 3;
      }
      partida.eventos.push({ tipo: "aterrizaje", x: j.x, z: j.z, n: j.num });
      for (const e of partida.enemigos) if (e.aturdida > 0) e.aturdida = 3 * j.poderBase;
    }
  }
  // Paz zen: cura poquito a poco a la capibara y a los amigos que estén cerca
  if (j.zen > 0 && !j.caido) {
    for (const o of partida.jugadores) {
      if (!o.caido && (o === j || distancia(o, j) < RADIO_ZEN)) o.vida = Math.min(o.vidaMax, o.vida + 3 * dt);
    }
  }
  // Canecudo: nadie entra a la cúpula
  if (j.cupula > 0) {
    for (const e of partida.enemigos) {
      const d = distancia(j, e);
      if (d < RADIO_CUPULA + e.radio) empujar(e, j, RADIO_CUPULA + e.radio - d);
    }
  }
  // Piscinazo: la ola arrastra a los que estén adelante y les hace daño una vez
  if (j.ola > 0) {
    for (const e of partida.enemigos) {
      const rx = e.x - j.x, rz = e.z - j.z;
      const adelante = rx * j.olaX + rz * j.olaZ;            // qué tan adelante está
      const deLado = Math.abs(rx * j.olaZ - rz * j.olaX);    // qué tan de lado
      if (adelante > -1 && adelante < 2.5 && deLado < 4) {
        if (!j.golpeadasOla.includes(e.id)) {
          j.golpeadasOla.push(e.id);
          danar(partida, e, 50 * j.poderBase);
        }
        if (!e.jefe) { // la ola las lleva por delante
          e.x = j.x + j.olaX * 2.5 + j.olaZ * (rx * j.olaZ - rz * j.olaX);
          e.z = j.z + j.olaZ * 2.5 - j.olaX * (rx * j.olaZ - rz * j.olaX);
        }
      }
    }
  }
  for (const efecto of ["fuerte", "rapido", "punteria", "zen", "cupula", "ola"]) {
    j[efecto] = Math.max(0, j[efecto] - dt);
  }
}

// El cohete del dino vuela y explota al llegar
function moverCohetes(partida, dt) {
  for (const c of partida.cohetes) {
    c.vuelo += dt;
    if (c.vuelo >= c.total) {
      c.exploto = true;
      partida.eventos.push({ tipo: "explosion", x: c.x, z: c.z, radio: COHETE.radio, grande: true });
      for (const e of partida.enemigos) {
        if (distancia(c, e) < COHETE.radio + e.radio) danar(partida, e, COHETE.dano * (c.fuerza || 1));
      }
    }
  }
  partida.cohetes = partida.cohetes.filter((c) => !c.exploto);
}

// ===== Tarjetas de mejora =====
function disponibles(j) {
  return Object.keys(MEJORAS).filter((id) => {
    if ((j.mejoras[id] || 0) >= MEJORAS[id].max) return false;
    if (id === "curita" && j.vida > j.vidaMax * 0.9) return false; // no sale si casi tiene toda la vida
    return true;
  });
}

// Cómo se ve una tarjeta: nombre, descripción y en qué nivel va a quedar
export function describirMejora(j, id) {
  const datos = id === "especial" ? PERSONAJES[j.personaje].especial : MEJORAS[id];
  return {
    id: id,
    nombre: datos.nombre,
    desc: datos.desc,
    nivel: (j.mejoras[id] || 0) + 1,
    especial: id === "especial",
    repetible: id === "curita"
  };
}

function sacarOpciones(j) {
  const lista = disponibles(j);
  if (lista.length === 0) lista.push("curita"); // ya tiene todo al máximo: siempre queda la curita
  // Mezcla la lista y toma 3
  for (let i = lista.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[k]] = [lista[k], lista[i]];
  }
  j.opciones = lista.slice(0, 3).map((id) => describirMejora(j, id));
  j.tiempoEscoger = TIEMPO_ESCOGER;
}

// El jugador escogió una tarjeta: se aplica y el juego sigue
// (en cooperativo el anfitrión lo aplica por el amigo: "j" es quien escogió)
export function elegirMejora(partida, id, j = partida.jugador) {
  if (!j.opciones || !j.opciones.some((o) => o.id === id)) return;
  j.mejoras[id] = (j.mejoras[id] || 0) + 1;
  if (id === "corazon") {
    j.vidaMax += 25;
    j.vida += 25;
  }
  if (id === "curita") j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * 0.4);
  if (id === "patitas") j.velocidad = j.velocidadBase * (1 + 0.1 * j.mejoras.patitas);
  j.nivelesPendientes--;
  j.opciones = null;
  if (j.nivelesPendientes > 0) sacarOpciones(j);
}
