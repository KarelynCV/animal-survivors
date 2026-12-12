// main.js
// Une todo: dibuja el mundo y los personajes, lee el teclado y le pide a la lógica
// que avance la partida. La lógica decide; este archivo solo muestra lo que pasa.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { crearPersonaje, crearRata, crearSapo, crearCuervo, crearHiena, crearRobot, animarPersonaje, animarRata, animarSapo, animarCuervo, animarHiena, animarRobot, toon, pieza, esfera, figura, contorno, juntarFiguras } from "./personajes.js";
import { crearMaquina, animarMaquina, crearZorro, animarZorro, crearSerpiente, animarSerpiente, crearEscorpion, animarEscorpion, crearTorreta, animarTorreta, crearRobotote } from "./personajes.js";
import { PERSONAJES, PODERES, OBJETOS_PARA_PODER, RADIO_CUPULA, MUNDOS, LASER, EMBESTIDA, BOMBA_RADIO, crearPartida, actualizar, galletasParaSubir, ataqueDe, elegirMejora,
         agregarJugador, moverSolo, sacarJugador } from "./logica.js";
import { conectar, conectado, enviar, desconectar, empacar, desempacar, suavizar, avanzarLocal } from "./red.js";
import { TIENDA, DESBLOQUEOS, TEXTO_MUNDO_BLOQUEADO, precioMejora, cargarProgreso, personajeDisponible, mundoDisponible,
         comprarPersonaje, comprarMejora, terminarConProgreso, MUNDOS_ORDEN, tieneMedalla, contarMedallas, nivelMejora,
         retoDeHoy, retoHechoHoy, comprarAccesorio, ponerAccesorio } from "./progreso.js";
import { ACCESORIOS, PARTES, ponerAccesorios } from "./accesorios.js";
import { iniciarSonido, sonar, empezarMusica, pararMusica, alternarSilencio, estaSilenciado } from "./sonido.js";
import { crearGalleta, crearComida, crearBomba, crearProyectil, crearBambuOrbita, crearAura, crearObjetoPoder, crearCohete, crearCupula, crearOla, crearEstrellas, crearMarca, crearBala, crearLaser, crearAvisoEmbestida, crearHuellita, iniciarEfectos, mostrarEvento, actualizarEfectos, limpiarEfectos } from "./efectos.js";

// ===== Escena, cámara y renderizador =====
const escena = new THREE.Scene();
escena.background = new THREE.Color(0xf4e6c8);
escena.fog = new THREE.Fog(0xf4e6c8, 22, 55);

const camara = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); // más de 1.5 casi no se nota y pesa mucho
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);

const luzCielo = new THREE.HemisphereLight(0xfff6e5, 0xb59a6a, 1.3);
escena.add(luzCielo);
const sol = new THREE.DirectionalLight(0xffffff, 2);
sol.castShadow = true;
sol.shadow.mapSize.set(1024, 1024);
sol.shadow.camera.left = -18;
sol.shadow.camera.right = 18;
sol.shadow.camera.top = 18;
sol.shadow.camera.bottom = -18;
escena.add(sol, sol.target);
iniciarEfectos(escena);

// ===== Los mundos: el piso es el mismo; lo demás va en un grupo por mundo =====
const matPiso = toon(0xc9b48a, true);
const piso = new THREE.Mesh(figura(THREE.CircleGeometry, 100, 64), matPiso);
piso.rotation.x = -Math.PI / 2;
piso.receiveShadow = true;
escena.add(piso);
const mapas = { basurero: new THREE.Group(), fabrica: new THREE.Group(), guarida: new THREE.Group() };
escena.add(mapas.basurero, mapas.fabrica, mapas.guarida);
const COLORES_MUNDO = {
  basurero: { piso: 0xc9b48a, cielo: 0xf4e6c8 },
  fabrica:  { piso: 0xa9b0b8, cielo: 0xdfe5ea },
  guarida:  { piso: 0x5a4646, cielo: 0x6b3a33 }
};
// Ambiente de la Pesadilla: todo más oscuro y rojizo
function ponerAmbiente(mundo, pesadilla) {
  const cielo = new THREE.Color(COLORES_MUNDO[mundo].cielo);
  if (pesadilla) cielo.lerp(new THREE.Color(0x3a0d16), 0.7);
  escena.background.copy(cielo);
  escena.fog.color.copy(cielo);
  escena.fog.near = 22;
  escena.fog.far = 55;
  luzCielo.color.setHex(pesadilla ? 0xffb3a8 : 0xfff6e5);
  luzCielo.intensity = pesadilla ? 0.9 : 1.3;
  sol.color.setHex(pesadilla ? 0xffc2b0 : 0xffffff);
}

function ponerMundo(mundo) {
  for (const nombre in mapas) mapas[nombre].visible = nombre === mundo;
  matPiso.color.setHex(COLORES_MUNDO[mundo].piso);
  escena.background.setHex(COLORES_MUNDO[mundo].cielo);
  escena.fog.color.setHex(COLORES_MUNDO[mundo].cielo);
}

// ===== El Basurero =====

// Un número "al azar" que siempre da lo mismo, para que las manchas no cambien cada vez
let semilla = 7;
function azar() {
  semilla = (semilla * 16807) % 2147483647;
  return (semilla - 1) / 2147483646;
}

// Manchas de tierra más oscura
for (let i = 0; i < 60; i++) {
  const mancha = new THREE.Mesh(figura(THREE.CircleGeometry, 1 + azar() * 3, 20), toon(0xb8a074, true));
  mancha.rotation.x = -Math.PI / 2;
  mancha.position.set((azar() - 0.5) * 180, 0.01, (azar() - 0.5) * 180);
  mancha.receiveShadow = true;
  mapas.basurero.add(mancha);
}

const matBasura = {
  llanta: toon(0x3b3b40),
  bolsa: toon(0x4a5d3f),
  nudo: toon(0x3a4a31),
  caja: toon(0xb8875a),
  latas: [toon(0xe0533d), toon(0x3d8fe0), toon(0x5cc26b)],
  tapaLata: toon(0xd5d9de, true)
};

function llanta(x, z) {
  const grupo = new THREE.Group();
  const malla = pieza(figura(THREE.TorusGeometry, 0.55, 0.25, 12, 24), matBasura.llanta, 0, 0.25, 0, 1, 1, 1, true);
  malla.rotation.x = Math.PI / 2; // acostada en el piso
  grupo.add(malla);
  grupo.position.set(x, 0, z);
  return grupo;
}
function bolsa(x, z) {
  const grupo = new THREE.Group();
  grupo.add(esfera(0.6, matBasura.bolsa, 0, 0.45, 0, 1, 0.8, 1, true));
  grupo.add(esfera(0.15, matBasura.nudo, 0, 0.98, 0, 1, 1.4, 1, true));
  grupo.position.set(x, 0, z);
  return grupo;
}
function caja(x, z) {
  return pieza(figura(THREE.BoxGeometry, 1, 0.8, 1), matBasura.caja, x, 0.4, z, 1, 1, 1, true);
}
function lata(x, z, variante) {
  const grupo = new THREE.Group();
  const color = matBasura.latas[variante];
  const cuerpo = pieza(figura(THREE.CylinderGeometry, 0.22, 0.22, 0.6, 16), color, 0, 0.22, 0, 1, 1, 1, true);
  cuerpo.rotation.z = Math.PI / 2; // acostada
  grupo.add(cuerpo);
  const tapa = pieza(figura(THREE.CylinderGeometry, 0.2, 0.2, 0.02, 16), matBasura.tapaLata, 0.31, 0.22, 0);
  tapa.rotation.z = Math.PI / 2;
  grupo.add(tapa);
  grupo.position.set(x, 0, z);
  return grupo;
}

// La lógica dice dónde está cada cosa; aquí solo se dibuja
const dibujarBasura = { llanta, bolsa, caja, lata };
for (const o of MUNDOS.basurero.obstaculos) {
  const objeto = dibujarBasura[o.tipo](o.x, o.z, o.variante);
  objeto.rotation.y = o.giro;
  mapas.basurero.add(objeto);
}

// ===== La Fábrica =====
const bandasDibujadas = []; // texturas de las bandas, para moverlas
const matFabrica = {
  placa: toon(0x969da6, true),
  barriles: [toon(0xe5533d, true), toon(0x3d8fe0, true), toon(0xf5c13d, true)],
  aro: toon(0x4a5058),
  cajon: toon(0x7d8792, true),
  marco: toon(0x5f6873),
  tubo: toon(0xaab4be, true),
  valvula: toon(0xf08a3c, true),
  rodillo: toon(0x3b3f45)
};
// Placas de metal en el piso
for (let i = 0; i < 70; i++) {
  const lado = 2 + azar() * 3;
  const placa = new THREE.Mesh(figura(THREE.PlaneGeometry, lado, lado), matFabrica.placa);
  placa.rotation.x = -Math.PI / 2;
  placa.position.set((azar() - 0.5) * 180, 0.01, (azar() - 0.5) * 180);
  placa.receiveShadow = true;
  mapas.fabrica.add(placa);
}
function barril(x, z, variante) {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.CylinderGeometry, 0.5, 0.5, 1.1, 20), matFabrica.barriles[variante], 0, 0.55, 0, 1, 1, 1, true));
  for (const y of [0.3, 0.8]) grupo.add(pieza(figura(THREE.CylinderGeometry, 0.52, 0.52, 0.06, 20), matFabrica.aro, 0, y, 0));
  grupo.position.set(x, 0, z);
  return grupo;
}
function cajon(x, z) {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.BoxGeometry, 1.3, 1.1, 1.3), matFabrica.marco, 0, 0.55, 0, 1, 1, 1, true));
  grupo.add(pieza(figura(THREE.BoxGeometry, 1.05, 0.85, 1.36), matFabrica.cajon, 0, 0.55, 0));
  grupo.add(pieza(figura(THREE.BoxGeometry, 1.36, 0.85, 1.05), matFabrica.cajon, 0, 0.55, 0));
  grupo.position.set(x, 0, z);
  return grupo;
}
function tubo(x, z) {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.CylinderGeometry, 0.4, 0.4, 2.4, 16), matFabrica.tubo, 0, 1.2, 0, 1, 1, 1, true));
  grupo.add(pieza(figura(THREE.CylinderGeometry, 0.5, 0.5, 0.15, 16), matFabrica.marco, 0, 2.4, 0, 1, 1, 1, true));
  const valvula = pieza(figura(THREE.TorusGeometry, 0.22, 0.05, 8, 16), matFabrica.valvula, 0, 1.3, 0.5, 1, 1, 1, true);
  grupo.add(valvula);
  grupo.position.set(x, 0, z);
  return grupo;
}
const dibujarFabrica = { barril, cajon, tubo };
for (const o of MUNDOS.fabrica.obstaculos) {
  const objeto = dibujarFabrica[o.tipo](o.x, o.z, o.variante);
  objeto.rotation.y = o.giro;
  mapas.fabrica.add(objeto);
}
// Bandas transportadoras: las flechas amarillas se mueven hacia donde empuja la banda
const lienzoBanda = document.createElement("canvas");
lienzoBanda.width = 64;
lienzoBanda.height = 64;
const pincel = lienzoBanda.getContext("2d");
pincel.fillStyle = "#3b3f45";
pincel.fillRect(0, 0, 64, 64);
pincel.strokeStyle = "#f5c13d";
pincel.lineWidth = 8;
pincel.beginPath();
pincel.moveTo(12, 44); pincel.lineTo(32, 20); pincel.lineTo(52, 44); // flecha hacia arriba
pincel.stroke();
const texturaBanda = new THREE.CanvasTexture(lienzoBanda);
texturaBanda.colorSpace = THREE.SRGBColorSpace;
texturaBanda.wrapS = texturaBanda.wrapT = THREE.RepeatWrapping;
for (const b of MUNDOS.fabrica.bandas) {
  const grupo = new THREE.Group();
  const textura = texturaBanda.clone(); // misma imagen, pero cada una con su repetición
  textura.repeat.set(1, b.largo / b.ancho);
  textura.needsUpdate = true;
  const cinta = new THREE.Mesh(figura(THREE.PlaneGeometry, b.ancho, b.largo), new THREE.MeshToonMaterial({ map: textura }));
  cinta.rotation.x = -Math.PI / 2;
  cinta.position.y = 0.04;
  cinta.receiveShadow = true;
  grupo.add(cinta);
  for (const lado of [-1, 1]) {
    const rodillo = pieza(figura(THREE.CylinderGeometry, 0.15, 0.15, b.ancho + 0.2, 12), matFabrica.rodillo, 0, 0.1, lado * b.largo / 2, 1, 1, 1, true);
    rodillo.rotation.z = Math.PI / 2;
    grupo.add(rodillo);
  }
  grupo.position.set(b.x, 0, b.z);
  grupo.rotation.y = Math.atan2(-b.dirX, -b.dirZ); // las flechas apuntan hacia donde empuja
  mapas.fabrica.add(grupo);
  bandasDibujadas.push(textura);
}

// ===== La Guarida (dentro de un volcán) =====
const matGuarida = {
  grieta: toon(0x3e2e2e, true),
  roca: toon(0x6e5a55, true),
  consola: toon(0x4a5058, true),
  pantalla: new THREE.MeshBasicMaterial({ color: 0x5ee7ff }),
  alarma: new THREE.MeshBasicMaterial({ color: 0xff2a2a }), // parpadea (se cambia el color en cada cuadro)
  lava: new THREE.MeshBasicMaterial({ color: 0xff6a1a }),
  bordeLava: new THREE.MeshBasicMaterial({ color: 0xffc23a })
};
// Grietas oscuras en el piso
for (let i = 0; i < 60; i++) {
  const grieta = new THREE.Mesh(figura(THREE.CircleGeometry, 1 + azar() * 2.5, 7), matGuarida.grieta);
  grieta.rotation.x = -Math.PI / 2;
  grieta.position.set((azar() - 0.5) * 180, 0.01, (azar() - 0.5) * 180);
  grieta.scale.set(1, 0.4 + azar() * 0.6, 1);
  mapas.guarida.add(grieta);
}
function roca(x, z) {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.DodecahedronGeometry, 0.8, 0), matGuarida.roca, 0, 0.5, 0, 1, 0.8, 1, true));
  grupo.position.set(x, 0, z);
  return grupo;
}
function consola(x, z) {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.BoxGeometry, 1.2, 1.0, 0.8), matGuarida.consola, 0, 0.5, 0, 1, 1, 1, true));
  const pantalla = pieza(figura(THREE.PlaneGeometry, 0.8, 0.4), matGuarida.pantalla, 0, 0.7, 0.41);
  grupo.add(pantalla);
  grupo.add(pieza(figura(THREE.CylinderGeometry, 0.05, 0.05, 0.4, 8), matFabrica.marco, 0.4, 1.2, 0));
  grupo.add(pieza(figura(THREE.SphereGeometry, 0.14, 12, 8), matGuarida.alarma, 0.4, 1.45, 0, 1, 1, 1, true));
  grupo.position.set(x, 0, z);
  return grupo;
}
const dibujarGuarida = { roca, consola, barril };
for (const o of MUNDOS.guarida.obstaculos) {
  const objeto = dibujarGuarida[o.tipo](o.x, o.z, o.variante);
  objeto.rotation.y = o.giro;
  mapas.guarida.add(objeto);
}
// Charcos de lava: brillan y queman
for (const l of MUNDOS.guarida.lavas) {
  const borde = new THREE.Mesh(figura(THREE.CircleGeometry, l.radio + 0.25, 28), matGuarida.bordeLava);
  const lava = new THREE.Mesh(figura(THREE.CircleGeometry, l.radio, 28), matGuarida.lava);
  borde.rotation.x = lava.rotation.x = -Math.PI / 2;
  borde.position.set(l.x, 0.02, l.z);
  lava.position.set(l.x, 0.03, l.z);
  mapas.guarida.add(borde, lava);
}

// ===== Juntar las piezas del mapa =====
// Cada barril, caja o roca tiene varias piezas, y cada pieza es un dibujo aparte para la tarjeta de video.
// Como el mapa no se mueve, se juntan todas las piezas del mismo material que están en la misma
// zona (cuadros de 24x24) en una sola figura. Así se dibujan unas pocas figuras grandes en vez de cientos.
const ZONA = 24;

function juntarMapa(mapa) {
  mapa.updateMatrixWorld(true);
  const grupos = new Map(); // "zona + material" -> { material, sombra, figuras }
  const sueltas = [];
  mapa.traverse((pieza) => {
    // Las bandas tienen su propia imagen que se mueve: esas se dejan como están
    if (!pieza.isMesh || pieza.material.map) return;
    const zx = Math.floor(pieza.matrixWorld.elements[12] / ZONA);
    const zz = Math.floor(pieza.matrixWorld.elements[14] / ZONA);
    const clave = zx + "," + zz + "," + pieza.material.uuid + "," + pieza.castShadow;
    if (!grupos.has(clave)) grupos.set(clave, { material: pieza.material, sombra: pieza.castShadow, figuras: [] });
    const figura = pieza.geometry.clone();
    figura.applyMatrix4(pieza.matrixWorld); // la figura queda puesta en su sitio del mapa
    grupos.get(clave).figuras.push(figura);
    sueltas.push(pieza);
  });
  for (const pieza of sueltas) pieza.removeFromParent();
  for (const { material, sombra, figuras } of grupos.values()) {
    const malla = new THREE.Mesh(juntarFiguras(figuras), material);
    malla.castShadow = sombra;
    malla.receiveShadow = true;
    mapa.add(malla);
    for (const f of figuras) f.dispose();
  }
}
for (const mapa of Object.values(mapas)) juntarMapa(mapa);

// Los mapas no se mueven: se calcula su posición una vez y no en cada cuadro
for (const mapa of Object.values(mapas)) {
  mapa.traverse((cosa) => {
    cosa.updateMatrix();
    cosa.matrixAutoUpdate = false;
  });
}

// ===== Personajes (se crean una sola vez y se reutilizan) =====
const modelos = {};
function modeloDe(id) {
  if (!modelos[id]) modelos[id] = crearPersonaje(id);
  return modelos[id];
}

// ===== Estado de la pantalla =====
let modo = "seleccion";        // "seleccion", "jugando", "pausa" o "fin"
let elegido = "panda";
let mundoElegido = "basurero";
let sinFin = false;    // modo Sin Fin escogido en el inicio
let pesadilla = false; // modo Pesadilla escogido en el inicio
const progreso = cargarProgreso(); // galletas ahorradas, tienda y desbloqueos
let partida = null;
let modeloJugador = null;
const modelosEnemigos = new Map(); // id del enemigo -> su modelo 3D
const geoAroElite = new THREE.RingGeometry(0.45, 0.62, 24);
const matAroElite = new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.8, depthWrite: false });
// Modelos de enemigos vencidos que se guardan para volverlos a usar (por tipo),
// así no se arma un muñequito nuevo cada vez que sale una rata
const reservaEnemigos = {};
const reservaGalletas = [];
function guardarEnReserva(m) {
  escena.remove(m.raiz);
  if (!reservaEnemigos[m.tipo]) reservaEnemigos[m.tipo] = [];
  reservaEnemigos[m.tipo].push(m);
}
const modelosGalletas = new Map();
const modelosComidas = new Map();
const modelosBombas = new Map();
const modelosProyectiles = new Map();
// Lo que acompaña a cada jugador: bambúes del panda, aura de la capibara, cúpula del mapache,
// ola del pato y (en cooperativo) su nombre encima. Se crean solo cuando se necesitan.
const extrasJugadores = []; // uno por puesto en partida.jugadores
function extrasDe(i) {
  if (!extrasJugadores[i]) extrasJugadores[i] = { bambues: [], aura: null, alcanceAura: 0, cupula: null, ola: null, etiqueta: null, modelo: null };
  return extrasJugadores[i];
}
// Poderes especiales: objetos en el mapa, cohetes del dino y efectos que se prenden y apagan
const modelosObjetos = new Map();
const modelosHuellitas = new Map();
const modelosBalas = new Map();
const modelosLaseres = new Map();
const avisoEmbestida = crearAvisoEmbestida(EMBESTIDA.rapidez * EMBESTIDA.dura);
avisoEmbestida.visible = false;
escena.add(avisoEmbestida);
const modelosCohetes = new Map();
const marca = crearMarca();
marca.visible = false;
escena.add(marca);
let pedirPoder = false; // se pidió el poder con la E o con el botón

// ===== Récord (se guarda solo en este navegador) =====
// Cada mundo tiene su propio récord
function claveRecord() {
  const clave = { basurero: "animalSurvivorsRecord", fabrica: "animalSurvivorsRecordFabrica", guarida: "animalSurvivorsRecordGuarida" }[mundoElegido];
  return clave + (sinFin ? "SinFin" : "") + (pesadilla ? "Pesadilla" : ""); // cada modo tiene su propio récord
}
function leerRecord() {
  try { return Number(localStorage.getItem(claveRecord())) || 0; } catch { return 0; }
}
function guardarRecord(segundos) {
  try { localStorage.setItem(claveRecord(), String(segundos)); } catch { /* sin almacenamiento */ }
}
function formatoTiempo(segundos) {
  const s = Math.floor(segundos);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// ===== Pantalla de selección =====
const $ = (id) => document.getElementById(id);
const contenedorTarjetas = $("tarjetas");
for (const id of Object.keys(PERSONAJES)) {
  const boton = document.createElement("button");
  // Nombre y tres estrellitas: una por cada mundo ganado con este animalito
  boton.innerHTML = `<span class="nombre"></span><span class="medallas"><i>★</i><i>★</i><i>★</i></span>`;
  boton.querySelector(".nombre").textContent = PERSONAJES[id].nombre;
  boton.dataset.id = id;
  boton.addEventListener("click", () => elegirPersonaje(id));
  contenedorTarjetas.appendChild(boton);
}

// Botones de mundo
for (const b of $("mundos").children) b.addEventListener("click", () => elegirMundo(b.dataset.mundo));
function elegirMundo(mundo) {
  mundoElegido = mundo;
  ponerMundo(mundo);
  $("tituloMundo").textContent = mundoDisponible(progreso, mundo) ? "Modo" : "🔒 " + TEXTO_MUNDO_BLOQUEADO[mundo];
  for (const b of $("mundos").children) b.classList.toggle("elegida", b.dataset.mundo === mundo);
  pintarBloqueos();
}

// Candados en los botones, galletas ahorradas y qué dice el botón de jugar
function pintarBloqueos() {
  for (const b of contenedorTarjetas.children) {
    b.classList.toggle("bloqueado", !personajeDisponible(progreso, b.dataset.id));
    const estrellas = b.querySelectorAll(".medallas i");
    MUNDOS_ORDEN.forEach((mundo, i) => estrellas[i].classList.toggle("si", tieneMedalla(progreso, b.dataset.id, mundo)));
  }
  // El Sin Fin y la Pesadilla se abren al ganar el mundo escogido
  const sinFinAbierto = progreso.ganados[mundoElegido] === true;
  if (!sinFinAbierto) { sinFin = false; pesadilla = false; }
  $("btnPesadilla").classList.toggle("bloqueado", !sinFinAbierto);
  $("btnPesadilla").classList.toggle("activa", pesadilla);
  $("btnPesadilla").setAttribute("aria-pressed", String(pesadilla));
  $("btnPesadilla").title = sinFinAbierto ? "El mismo mundo pero mucho más difícil, con premios dobles" : "Gana este mundo para abrir la Pesadilla";
  for (const b of $("mundos").children) b.classList.toggle("pesadilla-ganada", progreso.pesadillas[b.dataset.mundo] === true);
  const reto = retoDeHoy();
  $("retoDia").textContent = retoHechoHoy(progreso)
    ? "✓ Reto del día cumplido: " + reto.texto
    : `Reto del día: ${reto.texto} · ${reto.premio} huellitas doradas`;
  $("btnSinFin").classList.toggle("bloqueado", !sinFinAbierto);
  $("btnSinFin").classList.toggle("activa", sinFin);
  $("btnSinFin").setAttribute("aria-pressed", String(sinFin));
  $("btnSinFin").title = sinFinAbierto ? "Al vencer al jefe sigues jugando, y vuelve más fuerte" : "Gana este mundo para abrir el Sin Fin";
  for (const b of $("mundos").children) b.classList.toggle("bloqueado", !mundoDisponible(progreso, b.dataset.mundo));
  $("bancoHuellitas").textContent = progreso.huellitas;
  const boton = $("btnJugar");
  const regla = DESBLOQUEOS[elegido];
  if (!personajeDisponible(progreso, elegido) && regla.tipo === "compra") {
    boton.textContent = `Comprar por ${regla.precio} huellitas`;
    boton.disabled = progreso.huellitas < regla.precio;
  } else if (sala && sala.yo !== 0) {
    boton.textContent = "Esperando a " + (sala.jugadores[0] ? sala.jugadores[0].nombre : "el anfitrión") + "…";
    boton.disabled = true;
  } else if (sala) {
    const jugando = [...marcador.values()].some((p) => p.vivo); // competitivo: alguien sigue en su partida
    boton.textContent = jugando ? "Esperando que terminen…" : `¡Empezar! (${sala.jugadores.length})`;
    boton.disabled = !puedeJugar() || jugando;
  } else {
    boton.textContent = puedeJugar() ? "¡A jugar!" : "Bloqueado";
    boton.disabled = !puedeJugar();
  }
}
function puedeJugar() {
  return personajeDisponible(progreso, elegido) && mundoDisponible(progreso, mundoElegido);
}
// Qué tiene que hacer para desbloquear un animalito
function textoDesbloqueo(id) {
  const regla = DESBLOQUEOS[id];
  if (regla.tipo === "compra") return `Cuesta ${regla.precio} huellitas doradas`;
  if (regla.tipo === "mision") return `${regla.texto} (llevas ${progreso.totalGalletas})`;
  return regla.texto;
}

function elegirPersonaje(id) {
  if (modeloJugador) escena.remove(modeloJugador.raiz);
  elegido = id;
  modeloJugador = modeloDe(id);
  ponerAccesorios(modeloJugador, progreso.puestos[id]);
  modeloJugador.raiz.position.set(0, 0, 0);
  modeloJugador.raiz.rotation.y = 0;
  modeloJugador.raiz.visible = true;
  escena.add(modeloJugador.raiz);

  const datos = PERSONAJES[id];
  $("fichaNombre").textContent = datos.nombre;
  $("fichaDatos").textContent = personajeDisponible(progreso, id)
    ? `${datos.rol} · Vida ${datos.vida} · Velocidad ${datos.velocidad} · Medallas ${contarMedallas(progreso)}/24`
    : "🔒 " + textoDesbloqueo(id);
  for (const b of contenedorTarjetas.children) b.classList.toggle("elegida", b.dataset.id === id);
  pintarBloqueos();
  avisarCambioSala();
}

function mostrarSeleccion() {
  ponerAmbiente(mundoElegido, false);
  modo = "seleccion";
  pararMusica();
  $("btnPausa").classList.add("oculto");
  $("btnPoder").classList.add("oculto");
  for (const id of ["cartelJefe", "tarjetasMejora", "pausa"]) $(id).classList.add("oculto");
  limpiarEnemigos();
  partida = null;
  enLinea = false;
  $("seleccion").classList.remove("oculto");
  $("hud").classList.add("oculto");
  $("fin").classList.add("oculto");
  elegirPersonaje(elegido);
  elegirMundo(mundoElegido);
}

// ===== Empezar y terminar partidas =====
function empezarPartida() {
  if (!puedeJugar()) return;
  iniciarSonido();
  empezarMusica();
  limpiarEnemigos();
  partida = crearPartida(elegido, mundoElegido, progreso.mejoras[elegido] || {}, sinFin, pesadilla);
  ponerAmbiente(mundoElegido, pesadilla);
  prepararPantallaPartida();
}

// Lo que se hace al empezar cualquier partida (sola o en línea), ya con "partida" creada
function prepararPantallaPartida() {
  pedirPoder = false;
  bolitasPintadas = -1;
  tarjetasMostradas = "";
  $("tarjetasMejora").classList.add("oculto");
  modeloJugador.raiz.position.set(partida.jugador.x, 0, partida.jugador.z);
  modo = "jugando";
  $("seleccion").classList.add("oculto");
  $("fin").classList.add("oculto");
  $("hud").classList.remove("oculto");
  $("hudNombre").textContent = PERSONAJES[elegido].nombre;
  $("hudRecord").textContent = (pesadilla ? "🔥 " : "") + (sinFin ? "∞ Sin Fin · " : "") +
    (enLinea ? (modoSala === "coop" ? "Cooperativo" : "Competitivo") : "Récord " + formatoTiempo(leerRecord()));
  $("marcador").classList.toggle("oculto", !(enLinea && modoSala === "competitivo"));
  $("nombrePoder").textContent = PODERES[elegido].nombre;
  $("nombreBoton").textContent = PODERES[elegido].nombre;
  $("cartelJefe").classList.add("oculto");
  $("tarjetasMejora").classList.add("oculto");
  $("pausa").classList.add("oculto");
  $("btnPausa").classList.remove("oculto");
  $("btnPoder").classList.remove("oculto");
}

// El aura de la capibara crece con la tarjeta "Más alcance", así que se rehace cuando cambia
function ponerAura(ataque, ex) {
  if (ataque.forma !== "aura" || ataque.alcance === ex.alcanceAura) return;
  if (ex.aura) escena.remove(ex.aura);
  ex.aura = crearAura(ataque.alcance);
  ex.alcanceAura = ataque.alcance;
  escena.add(ex.aura);
}

function terminarPartida() {
  modo = "fin";
  pararMusica();
  sonar(partida.ganada ? "victoria" : "fin");
  soltarJoystick();
  $("btnPausa").classList.add("oculto");
  $("btnPoder").classList.add("oculto");
  const record = leerRecord();
  const nuevoRecord = !enLinea && partida.tiempo > record; // jugando con amigos no cuenta para el récord
  if (nuevoRecord) guardarRecord(partida.tiempo);
  if (enLinea && modoSala === "competitivo") mandarPuntos();
  ponerEstilo("esperandoTarjetas", "display", "none");
  $("btnOtraVez").textContent = enLinea ? "Volver a la sala" : "Jugar otra vez";
  $("btnCambiar").classList.toggle("oculto", enLinea);
  $("finMarcador").classList.toggle("oculto", !(enLinea && modoSala === "competitivo"));
  pintarMarcador();
  $("finTiempo").textContent = formatoTiempo(partida.tiempo);
  const mundo = partida.mundo;
  // Las galletas se ahorran para la tienda; ganar un mundo da 100 de premio
  const { nuevos, medallaNueva, pesadillaNueva, retoCumplido, reto, ganadas } =
    terminarConProgreso(progreso, partida, Object.keys(PERSONAJES), elegido);
  let textoGalletas = `+${ganadas} huellitas doradas (tienes ${progreso.huellitas})`;
  if (medallaNueva) textoGalletas += ` · ¡Medalla nueva para ${PERSONAJES[elegido].nombre}! (+50)`;
  if (pesadillaNueva) textoGalletas += " · ¡Medalla de Pesadilla! 🔥 (+100)";
  if (retoCumplido) textoGalletas += ` · ¡Reto del día cumplido! (+${reto.premio})`;
  for (const id of nuevos) textoGalletas += ` · ¡Desbloqueaste: ${PERSONAJES[id].nombre}!`;
  if (partida.ganada && mundo !== "guarida") textoGalletas += " · ¡Abriste el siguiente mundo!";
  $("finGalletas").textContent = textoGalletas;
  const victorias = { basurero: "¡Venciste a Hienerisa!", fabrica: "¡Venciste a Zorrevolo!", guarida: "¡Venciste a Hienerisa y Zorrevolo!" };
  $("finTitulo").textContent = partida.sinFin ? "¡Aguantaste!"
    : partida.ganada ? (partida.pesadilla ? "¡Ganaste en Pesadilla! 🔥" : victorias[mundo])
    : enLinea && modoSala === "coop" ? "¡Los alcanzaron!" : "¡Te alcanzaron!";
  $("tarjetaFin").classList.toggle("victoria", partida.ganada);
  $("finDatos").textContent = `Enemigos vencidos: ${partida.ratasVencidas} · Nivel ${partida.jugador.nivel}`;
  const jefes = partida.finalesVencidos === 1 ? "1 jefe final vencido" : `${partida.finalesVencidos} jefes finales vencidos`;
  $("finRecord").textContent = partida.sinFin
    ? `∞ Sin Fin · ${jefes}` + (nuevoRecord ? " · ¡Nuevo récord!" : " · Récord: " + formatoTiempo(record))
    : partida.ganada
    ? { basurero: "¡Ganaste el Mundo 1: El Basurero!", fabrica: "¡Ganaste el Mundo 2: La Fábrica!",
        guarida: "¡Ganaste el Mundo 3: La Guarida! ¡Terminaste Animal Survivors!" }[mundo]
    : enLinea ? (modoSala === "coop" ? `Jugaron ${partida.jugadores.length} amigos juntos` : "Gana quien vence al jefe más rápido, o quien más aguante")
    : nuevoRecord ? "¡Nuevo récord!" : "Récord: " + formatoTiempo(record);
  $("fin").classList.remove("oculto");
  $("btnOtraVez").focus();
}

function limpiarEnemigos() {
  for (const m of modelosEnemigos.values()) guardarEnReserva(m);
  modelosEnemigos.clear();
  for (const m of modelosGalletas.values()) { escena.remove(m); reservaGalletas.push(m); }
  modelosGalletas.clear();
  for (const m of modelosBombas.values()) { escena.remove(m); reservas.get(modelosBombas).push(m); }
  for (const m of modelosComidas.values()) escena.remove(m);
  modelosComidas.clear();
  modelosBombas.clear();
  for (const m of modelosProyectiles.values()) escena.remove(m);
  modelosProyectiles.clear();
  for (const m of modelosObjetos.values()) escena.remove(m);
  modelosObjetos.clear();
  for (const m of modelosCohetes.values()) escena.remove(m);
  modelosCohetes.clear();
  for (const m of modelosBalas.values()) escena.remove(m);
  modelosBalas.clear();
  for (const m of modelosHuellitas.values()) escena.remove(m);
  modelosHuellitas.clear();
  for (const m of modelosLaseres.values()) escena.remove(m);
  modelosLaseres.clear();
  avisoEmbestida.visible = false;
  marca.visible = false;
  if (modeloJugador) {
    modeloJugador.raiz.position.y = 0;
    modeloJugador.raiz.rotation.z = 0;
    modeloJugador.raiz.visible = true;
  }
  // Lo de cada jugador: se quita de la escena pero se guarda (los modelos de los amigos se reutilizan)
  for (const ex of extrasJugadores) {
    for (const b of ex.bambues) escena.remove(b);
    for (const cosa of [ex.aura, ex.cupula, ex.ola]) if (cosa) escena.remove(cosa);
    ex.aura = null;
    ex.alcanceAura = 0;
    ex.cupula = ex.ola = null;
    if (ex.modelo) escena.remove(ex.modelo.raiz);
    if (ex.etiqueta) ex.etiqueta.classList.add("oculto");
  }
  limpiarEfectos();
}

// El botón de jugar también sirve para comprar un animalito bloqueado
$("btnJugar").addEventListener("click", () => {
  if (sala && personajeDisponible(progreso, elegido)) {
    empezarSala();
    return;
  }
  if (!personajeDisponible(progreso, elegido)) {
    if (comprarPersonaje(progreso, elegido)) {
      sonar("nivel");
      elegirPersonaje(elegido);
    }
    return;
  }
  empezarPartida();
});
$("btnOtraVez").addEventListener("click", () => {
  if (!enLinea) return empezarPartida();
  // En línea: volver a la sala (el anfitrión la abre otra vez para la siguiente partida)
  if (sala && sala.yo === 0) enviar({ t: "lobby" });
  mostrarSeleccion();
});
$("btnCambiar").addEventListener("click", mostrarSeleccion);

// ===== Jugar con amigos =====
// sala: la sala en la que está ({ codigo, modo, yo, jugadores }) o null si juega solo
let sala = null;
let enLinea = false;        // la partida que se está jugando es en línea
let modoSala = "coop";      // "coop" o "competitivo"
let jugadoresSala = [];     // los de la partida en línea, en orden (su puesto = su número en partida.jugadores)
let modoNuevaSala = "coop"; // el que está escogido en la ventana para crear sala
const marcador = new Map(); // competitivo: número del jugador -> { nombre, tiempo, vencidos, nivel, vivo, ganada }
let relojRed = 0;           // para mandar mensajes cada cierto tiempo y no en cada cuadro
let eventosPorMandar = [];  // anfitrión: eventos desde el último mensaje

const NOMBRE_GUARDADO = "animalSurvivorsNombre";
function nombreGuardado() {
  try { return localStorage.getItem(NOMBRE_GUARDADO) || ""; } catch { return ""; }
}
function nombreDe(num) {
  return jugadoresSala[num] ? jugadoresSala[num].nombre : "Un amigo";
}
// Soy un amigo (no el anfitrión) en una partida cooperativa: el juego lo corre el anfitrión
function esAmigoCoop() {
  return enLinea && modoSala === "coop" && sala && sala.yo !== 0;
}
function esAnfitrionCoop() {
  return enLinea && modoSala === "coop" && sala && sala.yo === 0;
}

// Con qué animalito entra a la sala (si el escogido está bloqueado, va con el panda)
function datosParaSala() {
  const personaje = personajeDisponible(progreso, elegido) ? elegido : "panda";
  return { nombre: $("nombreJugador").value.trim() || "Jugador", personaje: personaje,
           puestos: progreso.puestos[personaje] || {}, tienda: progreso.mejoras[personaje] || {} };
}
function avisarCambioSala() {
  if (sala && modo === "seleccion" && !enLinea) enviar({ t: "cambiar", ...datosParaSala() });
}

function abrirVentanaSala(codigo = "") {
  $("nombreJugador").value = nombreGuardado();
  $("codigoSala").value = codigo;
  $("estadoSala").textContent = "";
  pintarModoNuevaSala();
  $("ventanaSala").classList.remove("oculto");
  ($("nombreJugador").value ? (codigo ? $("btnUnirse") : $("btnCrearSala")) : $("nombreJugador")).focus();
}
function cerrarVentanaSala() {
  $("ventanaSala").classList.add("oculto");
}
function pintarModoNuevaSala() {
  $("modoCoop").classList.toggle("activa", modoNuevaSala === "coop");
  $("modoCompe").classList.toggle("activa", modoNuevaSala === "competitivo");
  $("modoCoop").setAttribute("aria-pressed", String(modoNuevaSala === "coop"));
  $("modoCompe").setAttribute("aria-pressed", String(modoNuevaSala === "competitivo"));
  $("notaModo").textContent = modoNuevaSala === "coop"
    ? "Todos en el mismo mundo contra los enemigos. Si alguien cae, los demás lo reviven."
    : "Cada uno en su partida, al mismo tiempo. Gana quien vence al jefe más rápido o quien más aguante.";
}

function ponerEstadoSala(texto, bien = false) {
  $("estadoSala").textContent = texto;
  $("estadoSala").classList.toggle("bien", bien);
}

// Se conecta (si hace falta) y manda el mensaje para crear o unirse
async function entrarASala(mensaje) {
  if (!$("nombreJugador").value.trim()) {
    ponerEstadoSala("Escribe tu nombre");
    $("nombreJugador").focus();
    return;
  }
  try { localStorage.setItem(NOMBRE_GUARDADO, $("nombreJugador").value.trim()); } catch { /* sin almacenamiento */ }
  $("btnCrearSala").disabled = $("btnUnirse").disabled = true;
  if (!conectado()) {
    ponerEstadoSala("Conectando…", true);
    // En el plan gratis el servidor se duerme: la primera vez puede tardar
    const lento = setTimeout(() => ponerEstadoSala("Despertando el servidor, puede tardar hasta 1 minuto…", true), 3000);
    try {
      await conectar(recibirMensaje, () => salirDeSala("Se perdió la conexión con el servidor"));
    } catch {
      ponerEstadoSala("No se pudo conectar. Revisa el internet e intenta otra vez");
      $("btnCrearSala").disabled = $("btnUnirse").disabled = false;
      clearTimeout(lento);
      return;
    }
    clearTimeout(lento);
  }
  enviar({ ...mensaje, ...datosParaSala() });
  $("btnCrearSala").disabled = $("btnUnirse").disabled = false;
}

function salirDeSala(texto) {
  if (!sala && !conectado()) return;
  enviar({ t: "salir" });
  desconectar();
  sala = null;
  marcador.clear();
  pintarSala();
  if (texto) avisar(texto);
  // Si estaba en una partida en línea, se acaba
  if (enLinea && modo !== "seleccion") mostrarSeleccion();
  else if (modo === "seleccion") pintarBloqueos();
}

// La tarjeta de la sala en el inicio: código, modo y quiénes están
function pintarSala() {
  $("cartaSala").classList.toggle("oculto", !sala);
  $("btnAmigos").classList.toggle("oculto", !!sala);
  if (!sala) return;
  $("codigoActual").textContent = sala.codigo;
  $("modoActual").textContent = sala.modo === "coop" ? "🤝 Cooperativo" : "🏆 Competitivo";
  const lista = $("listaSala");
  lista.innerHTML = "";
  for (const p of sala.jugadores) {
    const li = document.createElement("li");
    li.textContent = `${p.nombre} · ${PERSONAJES[p.personaje] ? PERSONAJES[p.personaje].nombre : "?"}`;
    if (p.num === 0) li.className = "anfitrion";
    lista.appendChild(li);
  }
  medidaPanel = null; // el panel cambió de tamaño
  pintarBloqueos();
}

// El anfitrión empieza la partida para todos con el mundo y los modos que tiene escogidos
function empezarSala() {
  if (!sala || sala.yo !== 0 || $("btnJugar").disabled) return;
  enviar({ t: "empezar", mundo: mundoElegido, pesadilla: pesadilla, sinFin: sinFin });
}

// Llegó la orden de empezar (a todos, también al anfitrión)
function empezarEnLinea(m) {
  if (modo === "jugando" && !enLinea) return; // está jugando solo: no se le interrumpe (no debería pasar)
  iniciarSonido();
  empezarMusica();
  limpiarEnemigos();
  cerrarTienda();
  jugadoresSala = m.jugadores;
  modoSala = sala.modo;
  enLinea = true;
  const yo = jugadoresSala.findIndex((p) => p.num === sala.yo);
  elegirPersonaje(jugadoresSala[yo].personaje);
  // El mundo y los modos son los del anfitrión (después de escoger el animalito, que revisa los candados)
  mundoElegido = m.mundo;
  pesadilla = m.pesadilla;
  sinFin = m.sinFin;
  ponerMundo(mundoElegido);
  if (modoSala === "coop") {
    // Todos arman la misma partida con los mismos animalitos en el mismo orden
    const primero = jugadoresSala[0];
    partida = crearPartida(primero.personaje, mundoElegido, primero.tienda || {}, sinFin, pesadilla);
    for (const p of jugadoresSala.slice(1)) agregarJugador(partida, p.personaje, p.tienda || {});
    partida.jugador = partida.jugadores[yo];
    partida.jugador.remoto = false;
  } else {
    // Competitivo: cada uno su propia partida
    partida = crearPartida(elegido, mundoElegido, progreso.mejoras[elegido] || {}, sinFin, pesadilla);
    marcador.clear();
    jugadoresSala.forEach((p, i) => marcador.set(i, { nombre: p.nombre, tiempo: 0, vencidos: 0, nivel: 1, vivo: true, ganada: false }));
  }
  tarjetasRespondidas = "";
  eventosPorMandar = [];
  relojRed = 0;
  ponerAmbiente(mundoElegido, pesadilla);
  prepararPantallaPartida();
}

// Lo que llega del servidor
function recibirMensaje(m) {
  const desde = jugadoresSala.findIndex((p) => p.num === m.de); // puesto del que lo mandó
  if (m.t === "sala") {
    sala = { codigo: m.codigo, modo: m.modo, yo: m.yo, jugadores: m.jugadores };
    cerrarVentanaSala();
    pintarSala();
    avisar(m.yo === 0 ? "¡Sala " + m.codigo + " creada!" : "¡Entraste a la sala!");
  } else if (m.t === "jugadores") {
    if (!sala) return;
    sala.jugadores = m.jugadores;
    pintarSala();
  } else if (m.t === "error") {
    ponerEstadoSala(m.texto);
  } else if (m.t === "empezar") {
    empezarEnLinea(m);
  } else if (m.t === "cerrada") {
    salirDeSala("El anfitrión cerró la sala");
  } else if (m.t === "seFue") {
    const i = jugadoresSala.findIndex((p) => p.num === m.num);
    if (i < 0) return;
    if (marcador.has(i)) marcador.get(i).vivo = false;
    if (enLinea && modo !== "seleccion") {
      avisar(jugadoresSala[i].nombre + " se fue");
      if (esAnfitrionCoop()) sacarJugador(partida, i);
    }
    pintarMarcador();
  } else if (m.t === "puntos") {
    if (desde < 0 || modoSala !== "competitivo") return;
    marcador.set(desde, { nombre: jugadoresSala[desde].nombre, tiempo: m.tiempo, vencidos: m.vencidos, nivel: m.nivel, vivo: m.vivo === 1, ganada: m.ganada === 1 });
    pintarMarcador();
  } else if (!enLinea || !partida || desde < 0) {
    return; // lo demás es de una partida en curso
  } else if (m.t === "estado" && esAmigoCoop()) {
    desempacar(partida, m, partida.jugador.num);
  } else if (m.t === "yo" && esAnfitrionCoop()) {
    // Un amigo mandó dónde está su animalito
    const j = partida.jugadores[desde];
    if (j.caido) return;
    j.x = m.x; j.z = m.z; j.angulo = m.a; j.caminando = m.c === 1;
  } else if (m.t === "poder" && esAnfitrionCoop()) {
    partida.jugadores[desde].pidePoder = true;
  } else if (m.t === "mejora" && esAnfitrionCoop()) {
    elegirMejora(partida, m.id, partida.jugadores[desde]);
  }
}

// Competitivo: cada segundo se manda cómo va uno
function mandarPuntos() {
  const yo = jugadoresSala.findIndex((p) => p.num === sala.yo);
  const datos = { tiempo: Math.floor(partida.tiempo), vencidos: partida.ratasVencidas, nivel: partida.jugador.nivel,
                  vivo: partida.terminada ? 0 : 1, ganada: partida.ganada ? 1 : 0 };
  marcador.set(yo, { nombre: jugadoresSala[yo].nombre, ...datos, vivo: datos.vivo === 1, ganada: datos.ganada === 1 });
  enviar({ t: "puntos", ...datos });
  pintarMarcador();
}
// Orden del competitivo: primero los que vencieron al jefe (el más rápido gana), después el que más aguantó
function ordenMarcador() {
  return [...marcador.entries()].sort(([, a], [, b]) => {
    if (a.ganada !== b.ganada) return a.ganada ? -1 : 1;
    if (a.tiempo !== b.tiempo) return a.ganada ? a.tiempo - b.tiempo : b.tiempo - a.tiempo;
    return b.vencidos - a.vencidos;
  });
}
function pintarMarcador() {
  if (modoSala !== "competitivo" || !sala) return;
  const yo = jugadoresSala.findIndex((p) => p.num === sala.yo);
  for (const id of ["marcador", "finMarcador"]) {
    const lista = $(id);
    lista.innerHTML = "";
    for (const [i, p] of ordenMarcador()) {
      const li = document.createElement("li");
      const estado = p.ganada ? " 🏆" : p.vivo ? "" : " 💤";
      li.textContent = `${p.nombre} · ${formatoTiempo(p.tiempo)} · ${p.vencidos}${estado}`;
      li.classList.toggle("yo", i === yo);
      li.classList.toggle("fuera", !p.vivo && !p.ganada);
      lista.appendChild(li);
    }
  }
  if (modo === "seleccion") pintarBloqueos();
}

// En cada cuadro de una partida en línea: mandar lo que toca cada cierto tiempo
function jugarEnLinea(dt) {
  relojRed += dt;
  if (esAmigoCoop()) {
    // Me muevo yo mismo (así no se siente retraso) y le mando mi posición al anfitrión 15 veces por segundo
    const entrada = leerEntrada();
    if (!partida.pausaTarjetas) {
      // (mientras alguien escoge tarjeta todo está quieto)
      moverSolo(partida, partida.jugador, entrada, dt);
      avanzarLocal(partida, dt);
    }
    if (entrada.poder) enviar({ t: "poder" });
    if (relojRed >= 1 / 15) {
      relojRed = 0;
      const j = partida.jugador;
      enviar({ t: "yo", x: Math.round(j.x * 100) / 100, z: Math.round(j.z * 100) / 100, a: Math.round(j.angulo * 100) / 100, c: j.caminando ? 1 : 0 });
    }
    return;
  }
  actualizar(partida, leerEntrada(), dt);
  if (esAnfitrionCoop()) {
    // Mando la partida 12 veces por segundo (y de una vez cuando se acaba)
    eventosPorMandar.push(...partida.eventos);
    if (relojRed >= 1 / 12 || partida.terminada) {
      relojRed = 0;
      enviar(empacar(partida, eventosPorMandar));
      eventosPorMandar = [];
    }
  } else if (relojRed >= 1) {
    relojRed = 0;
    mandarPuntos();
  }
}

$("btnAmigos").addEventListener("click", () => abrirVentanaSala());
$("btnCerrarSala").addEventListener("click", cerrarVentanaSala);
$("modoCoop").addEventListener("click", () => { modoNuevaSala = "coop"; pintarModoNuevaSala(); });
$("modoCompe").addEventListener("click", () => { modoNuevaSala = "competitivo"; pintarModoNuevaSala(); });
$("btnCrearSala").addEventListener("click", () => entrarASala({ t: "crear", modo: modoNuevaSala }));
$("btnUnirse").addEventListener("click", () => {
  const codigo = $("codigoSala").value.trim().toUpperCase();
  if (codigo.length !== 4) return ponerEstadoSala("El código tiene 4 letras");
  entrarASala({ t: "unirse", codigo: codigo });
});
$("codigoSala").addEventListener("keydown", (e) => { if (e.key === "Enter") $("btnUnirse").click(); });
$("nombreJugador").addEventListener("keydown", (e) => { if (e.key === "Enter") ($("codigoSala").value ? $("btnUnirse") : $("btnCrearSala")).click(); });
$("btnSalirSala").addEventListener("click", () => salirDeSala(""));
// Invitar: el link abre el juego con el código ya puesto (en el celular sale el menú de compartir)
$("btnInvitar").addEventListener("click", async () => {
  const link = location.origin + location.pathname + "?sala=" + sala.codigo;
  const texto = "¡Juega Animal Survivors conmigo! Sala " + sala.codigo;
  if (navigator.share) {
    try { await navigator.share({ title: "Animal Survivors", text: texto, url: link }); return; } catch { /* lo cerró */ return; }
  }
  try {
    await navigator.clipboard.writeText(texto + ": " + link);
    avisar("¡Link copiado!");
  } catch {
    avisar("Código: " + sala.codigo);
  }
});
// Si entró con un link de invitación, se abre la ventana con el código puesto
const codigoInvitacion = new URLSearchParams(location.search).get("sala");
if (codigoInvitacion) setTimeout(() => abrirVentanaSala(codigoInvitacion.slice(0, 4).toUpperCase()), 0);

// ===== Tienda =====
// La tienda es del animalito escogido: lo que se compra es solo para él
function mostrarTienda() {
  $("tituloTienda").textContent = "Tienda de " + PERSONAJES[elegido].nombre;
  $("tiendaHuellitas").textContent = progreso.huellitas;
  const caja = $("productos");
  caja.innerHTML = "";
  if (!personajeDisponible(progreso, elegido)) {
    const aviso = document.createElement("p");
    aviso.textContent = "🔒 Primero desbloquea a " + PERSONAJES[elegido].nombre + ": " + textoDesbloqueo(elegido);
    caja.appendChild(aviso);
  }
  for (const id of Object.keys(TIENDA)) {
    if (!personajeDisponible(progreso, elegido)) break;
    const datos = { ...TIENDA[id] };
    if (id === "poder") datos.nombre = PODERES[elegido].nombre + " más fuerte";
    const nivel = nivelMejora(progreso, elegido, id);
    const fila = document.createElement("div");
    fila.className = "producto";
    // Textos fijos del juego, nada que venga de afuera
    fila.innerHTML = `<b></b><button></button><span class="desc"></span>`;
    fila.querySelector("b").textContent = datos.nombre;
    const puntos = document.createElement("span");
    puntos.className = "puntos";
    for (let i = 0; i < datos.max; i++) {
      const punto = document.createElement("i");
      if (i < nivel) punto.className = "lleno";
      puntos.appendChild(punto);
    }
    fila.querySelector("b").appendChild(puntos);
    fila.querySelector(".desc").textContent = datos.desc;
    const boton = fila.querySelector("button");
    if (nivel >= datos.max) {
      boton.textContent = "¡Completo!";
      boton.disabled = true;
    } else {
      const precio = precioMejora(nivel);
      boton.textContent = `Comprar · ${precio}`;
      boton.disabled = progreso.huellitas < precio;
      boton.addEventListener("click", () => {
        if (comprarMejora(progreso, elegido, id)) {
          sonar("tarjeta");
          mostrarTienda();
        }
      });
    }
    caja.appendChild(fila);
  }
  mostrarAccesorios();
  $("tienda").classList.remove("oculto");
}
function cerrarTienda() {
  if ($("tienda").classList.contains("oculto")) return;
  $("tienda").classList.add("oculto");
  // Se quitan los que se estaba probando y quedan solo los que de verdad tiene puestos
  probando = {};
  ponerAccesorios(modeloJugador, progreso.puestos[elegido]);
  pintarBloqueos();
  avisarCambioSala(); // los amigos ven los accesorios nuevos y el anfitrión sabe las mejoras compradas
}

// Accesorios que se está probando en la tienda (todavía no comprados): { cabeza: "corona", ... }
let probando = {};
// Lo que tiene puesto de verdad, más lo que se está probando encima
function vistaAccesorios() {
  return { ...(progreso.puestos[elegido] || {}), ...probando };
}

// Lista de accesorios: probar, comprar, poner o quitar (en el animalito escogido)
function mostrarAccesorios() {
  const caja = $("accesoriosTienda");
  caja.innerHTML = "";
  const puestos = progreso.puestos[elegido] || {};
  for (const id of Object.keys(ACCESORIOS)) {
    const datos = ACCESORIOS[id];
    const fila = document.createElement("div");
    fila.className = "producto";
    fila.innerHTML = `<b></b><button></button><span class="desc"></span>`;
    fila.querySelector("b").textContent = datos.nombre;
    fila.querySelector(".desc").textContent = PARTES[datos.parte];
    const boton = fila.querySelector("button");
    const loTiene = progreso.accesorios.includes(id);
    const puesto = puestos[datos.parte] === id;
    if (!loTiene) {
      boton.textContent = `Comprar · ${datos.precio}`;
      boton.disabled = progreso.huellitas < datos.precio;
      // Botón para probárselo antes de comprarlo
      const probar = document.createElement("button");
      const loEstaProbando = probando[datos.parte] === id;
      probar.className = "probar";
      probar.textContent = loEstaProbando ? "Quitar" : "Probar";
      probar.addEventListener("click", () => {
        if (loEstaProbando) delete probando[datos.parte];
        else probando[datos.parte] = id;
        ponerAccesorios(modeloJugador, vistaAccesorios());
        mostrarAccesorios();
      });
      const botones = document.createElement("div");
      botones.className = "botones";
      fila.replaceChild(botones, boton);
      botones.append(probar, boton);
    } else {
      boton.textContent = puesto ? "Quitar" : "Poner";
      boton.disabled = !personajeDisponible(progreso, elegido);
    }
    boton.addEventListener("click", () => {
      if (!loTiene) {
        if (!comprarAccesorio(progreso, id, datos.precio)) return;
        sonar("tarjeta");
        if (personajeDisponible(progreso, elegido)) ponerAccesorio(progreso, elegido, datos.parte, id); // se lo pone de una
      } else {
        ponerAccesorio(progreso, elegido, datos.parte, puesto ? null : id);
      }
      delete probando[datos.parte]; // ya no es prueba: es de verdad
      ponerAccesorios(modeloJugador, vistaAccesorios());
      $("tiendaHuellitas").textContent = progreso.huellitas;
      mostrarTienda(); // vuelve a pintar todo con los precios y botones nuevos
    });
    caja.appendChild(fila);
  }
}
$("btnTienda").addEventListener("click", mostrarTienda);
$("btnPesadilla").addEventListener("click", () => {
  if (progreso.ganados[mundoElegido] !== true) {
    $("tituloMundo").textContent = "🔒 Gana este mundo para abrir la Pesadilla";
    return;
  }
  pesadilla = !pesadilla;
  pintarBloqueos();
});
$("btnSinFin").addEventListener("click", () => {
  if (progreso.ganados[mundoElegido] !== true) {
    $("tituloMundo").textContent = "🔒 Gana este mundo para abrir el Sin Fin";
    return;
  }
  sinFin = !sinFin;
  pintarBloqueos();
});
$("btnCerrarTienda").addEventListener("click", cerrarTienda);

// ===== Tarjetas de mejora =====
function mostrarTarjetas() {
  const caja = $("opciones");
  caja.innerHTML = "";
  partida.jugador.opciones.forEach((o, i) => {
    const b = document.createElement("button");
    b.className = "tarjeta-mejora" + (o.especial ? " especial" : "");
    const etiqueta = o.repetible ? "" : o.nivel === 1 ? "Nueva" : "Nivel " + o.nivel;
    // Textos fijos del juego, nada que venga de afuera
    b.innerHTML = `<span class="tecla">${i + 1}</span><b></b><span class="desc"></span><span class="etiqueta"></span>`;
    b.querySelector("b").textContent = o.nombre;
    b.querySelector(".desc").textContent = o.desc;
    b.querySelector(".etiqueta").textContent = etiqueta;
    b.addEventListener("click", () => escoger(o.id));
    caja.appendChild(b);
  });
  $("tituloMejora").textContent = "¡Nivel " + partida.jugador.nivel + "! Escoge una mejora";
  $("tiempoTarjetas").classList.toggle("oculto", partida.jugadores.length === 1);
  $("tarjetasMejora").classList.remove("oculto");
  caja.firstChild.focus();
}

function escoger(id) {
  sonar("tarjeta");
  if (esAmigoCoop()) {
    // La mejora la aplica el anfitrión; mientras tanto no se vuelven a mostrar estas mismas tarjetas
    tarjetasRespondidas = JSON.stringify(partida.jugador.opciones);
    enviar({ t: "mejora", id: id });
  } else {
    elegirMejora(partida, id);
  }
  revisarTarjetas(); // si subió varios niveles de una, salen las siguientes
}
let tarjetasRespondidas = ""; // amigo en cooperativo: las que ya escogió (esperando que el anfitrión responda)
let tarjetasMostradas = "";   // las que están en pantalla, para no volverlas a armar en cada cuadro

// En cada cuadro: muestra las tarjetas nuevas, quita las que ya no están (por ejemplo si se acabó
// el tiempo y se escogió una al azar) y dice a quién se está esperando
let opcionesRevisadas = null, claveRevisada = "";
function revisarTarjetas() {
  const j = partida.jugador;
  // Las tarjetas se convierten a texto solo cuando llegan unas nuevas (no en cada cuadro)
  if (j.opciones !== opcionesRevisadas) {
    opcionesRevisadas = j.opciones;
    claveRevisada = j.opciones ? JSON.stringify(j.opciones) : "";
  }
  let clave = claveRevisada;
  if (esAmigoCoop() && clave === tarjetasRespondidas) clave = "";
  if (clave !== tarjetasMostradas) {
    tarjetasMostradas = clave;
    if (clave) mostrarTarjetas();
    else $("tarjetasMejora").classList.add("oculto");
  }
  const cooperativo = partida.jugadores.length > 1;
  if (clave && cooperativo) ponerTexto("tiempoTarjetas", "Te quedan " + Math.max(0, Math.ceil(j.tiempoEscoger)) + " s");
  // Cooperativo: ya escogí pero otros siguen escogiendo (solo se busca a quién mientras hay pausa)
  let esperando = "";
  if (cooperativo && !clave && partida.pausaTarjetas) {
    const faltan = partida.jugadores.filter((o) => o.opciones && !o.desconectado && o !== j).map((o) => nombreDe(o.num));
    if (faltan.length > 0) esperando = "Esperando a " + faltan.join(", ") + "…";
  }
  ponerTexto("esperandoTarjetas", esperando);
  ponerEstilo("esperandoTarjetas", "display", esperando ? "block" : "none");
}

function alternarPausa() {
  if (enLinea) {
    // En línea el juego no se puede pausar (los demás siguen jugando): solo se abre o cierra el menú
    if (modo !== "jugando") return;
    $("pausa").classList.toggle("oculto");
    if (!$("pausa").classList.contains("oculto")) $("btnSeguir").focus();
    return;
  }
  if (modo === "jugando" && !partida.jugador.opciones) {
    modo = "pausa";
    pararMusica();
    soltarJoystick();
    $("pausa").classList.remove("oculto");
    $("btnSeguir").focus();
  } else if (modo === "pausa") {
    modo = "jugando";
    empezarMusica();
    $("pausa").classList.add("oculto");
  }
}
$("btnPausa").addEventListener("click", alternarPausa);
// Se activa apenas el dedo toca el botón (con "click" el celular a veces ignora el segundo dedo
// cuando el otro está en el joystick)
$("btnPoder").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  pedirPoder = true;
});

// ===== Botón de sonido =====
function pintarBotonSonido() {
  const apagado = estaSilenciado();
  $("btnSonido").classList.toggle("apagado", apagado);
  $("btnSonido").setAttribute("aria-label", apagado ? "Activar sonido" : "Silenciar sonido");
  $("btnSonidoPausa").textContent = apagado ? "Sonido: no" : "Sonido: sí";
}
$("btnSonido").addEventListener("click", () => {
  iniciarSonido();
  alternarSilencio();
  pintarBotonSonido();
});
$("btnSonidoPausa").addEventListener("click", () => $("btnSonido").click());
pintarBotonSonido();

// ===== Joystick para celular: aparece donde pones el dedo =====
const RADIO_JOYSTICK = 55; // píxeles que hay que arrastrar para ir a toda velocidad
let toque = null;          // { id, x0, y0, dx, dz } mientras el dedo esté en la pantalla

addEventListener("pointerdown", (e) => {
  if (e.pointerType === "mouse" || modo !== "jugando" || partida.jugador.opciones) return;
  if (e.target.closest("button")) return;
  toque = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dz: 0 };
  const j = $("joystick");
  j.style.left = e.clientX + "px";
  j.style.top = e.clientY + "px";
  $("palanca").style.transform = "translate(-50%, -50%)";
  j.classList.remove("oculto");
});
addEventListener("pointermove", (e) => {
  if (!toque || e.pointerId !== toque.id) return;
  let dx = e.clientX - toque.x0;
  let dy = e.clientY - toque.y0;
  const largo = Math.sqrt(dx * dx + dy * dy);
  if (largo > RADIO_JOYSTICK) {
    dx *= RADIO_JOYSTICK / largo;
    dy *= RADIO_JOYSTICK / largo;
  }
  toque.dx = dx / RADIO_JOYSTICK;
  toque.dz = dy / RADIO_JOYSTICK;
  $("palanca").style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
});
function soltarJoystick() {
  toque = null;
  $("joystick").classList.add("oculto");
}
addEventListener("pointerup", (e) => { if (toque && e.pointerId === toque.id) soltarJoystick(); });
addEventListener("pointercancel", (e) => { if (toque && e.pointerId === toque.id) soltarJoystick(); });
$("btnSeguir").addEventListener("click", alternarPausa);
$("btnSalir").addEventListener("click", () => {
  if (enLinea) salirDeSala(""); // salir de una partida en línea es salir de la sala
  mostrarSeleccion();
});

// ===== Teclado =====
const teclas = {};
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return; // escribiendo el nombre o el código: no son teclas del juego
  teclas[e.code] = true;
  const ventanaAbierta = !$("tienda").classList.contains("oculto") || !$("ventanaSala").classList.contains("oculto");
  if (modo === "seleccion" && e.code === "Enter" && !ventanaAbierta) {
    if (sala) empezarSala();
    else empezarPartida();
  }
  if (e.code === "Escape" && !$("tienda").classList.contains("oculto")) cerrarTienda();
  if (modo === "jugando" && e.code === "KeyE") pedirPoder = true;
  if (e.code === "Escape" || e.code === "KeyP") alternarPausa();
  if (e.code === "KeyM") $("btnSonido").click();
  // Escoger tarjeta con 1, 2 o 3
  const opciones = modo === "jugando" && !$("tarjetasMejora").classList.contains("oculto") && partida.jugador.opciones;
  if (opciones) {
    const numero = ["Digit1", "Digit2", "Digit3"].indexOf(e.code);
    if (numero >= 0 && opciones[numero]) escoger(opciones[numero].id);
  }
});
addEventListener("keyup", (e) => { teclas[e.code] = false; });
addEventListener("blur", () => { for (const k in teclas) teclas[k] = false; });

function leerEntrada() {
  const poder = pedirPoder;
  pedirPoder = false;
  // Si hay un dedo en la pantalla, manda el joystick
  if (toque && Math.sqrt(toque.dx * toque.dx + toque.dz * toque.dz) > 0.2) return { dx: toque.dx, dz: toque.dz, poder };
  let dx = 0, dz = 0;
  if (teclas.KeyW || teclas.ArrowUp) dz -= 1;
  if (teclas.KeyS || teclas.ArrowDown) dz += 1;
  if (teclas.KeyA || teclas.ArrowLeft) dx -= 1;
  if (teclas.KeyD || teclas.ArrowRight) dx += 1;
  return { dx, dz, poder };
}

// ===== Dibujar lo que dice la lógica =====
function girarSuave(objeto, angulo) {
  let diferencia = angulo - objeto.rotation.y;
  diferencia = Math.atan2(Math.sin(diferencia), Math.cos(diferencia));
  objeto.rotation.y += diferencia * 0.2;
}

// Dónde se dibuja algo: si llega por internet, donde va el dibujo suavizado; si no, donde está
const dibX = (cosa) => cosa.dibX ?? cosa.x;
const dibZ = (cosa) => cosa.dibZ ?? cosa.z;

// Modelo de un amigo (cooperativo): se arma uno por puesto y se reutiliza si sigue con el mismo animalito
function modeloDeAmigo(i, j) {
  const ex = extrasDe(i);
  if (!ex.modelo || ex.modelo.idPersonaje !== j.personaje) {
    if (ex.modelo) escena.remove(ex.modelo.raiz);
    ex.modelo = crearPersonaje(j.personaje);
    ex.modelo.idPersonaje = j.personaje;
  }
  const datos = jugadoresSala[i];
  ponerAccesorios(ex.modelo, datos ? datos.puestos : {});
  if (!ex.modelo.raiz.parent) escena.add(ex.modelo.raiz);
  return ex.modelo;
}

const puntoEtiqueta = new THREE.Vector3();
function dibujarJugadores(dt, tiempo) {
  partida.jugadores.forEach((j, i) => {
    const yo = j === partida.jugador;
    const m = yo ? modeloJugador : modeloDeAmigo(i, j);
    const ex = extrasDe(i);
    // A los amigos se les dibuja suavecito porque su posición llega unas 12-15 veces por segundo
    if (!yo) suavizar(j, dt);
    const x = yo ? j.x : j.dibX, z = yo ? j.z : j.dibZ;
    const raiz = m.raiz;
    // Salto Cascabel: sube y baja en un arco; Piscinazo: va encima de la ola; caído: acostadito
    const altura = j.caido ? 0.35 : j.salto > 0 ? Math.sin((1 - j.salto) * Math.PI) * 3.5 : j.ola > 0 ? 0.6 : 0;
    raiz.position.set(x, altura, z);
    girarSuave(raiz, j.angulo);
    raiz.rotation.z = j.caido ? Math.PI / 2 : 0;
    animarPersonaje(m, j.caminando && !j.caido, dt, tiempo);
    // Parpadea cuando lo están mordiendo o se quema en la lava; caído parpadea despacito
    const golpe = j.golpeado > 0 && Math.floor(tiempo * 16) % 2 === 1;
    const lava = j.quemandose && Math.floor(tiempo * 10) % 2 === 0;
    const caido = j.caido && Math.floor(tiempo * 4) % 4 === 0;
    const protegido = j.protegido > 0 && !j.caido && Math.floor(tiempo * 8) % 3 === 0; // recién revivido o volviendo de las tarjetas
    raiz.visible = !golpe && !lava && !caido && !protegido;

    // Cúpula del mapache (parpadea cuando se va a acabar) y ola del pato
    if (j.cupula > 0 && !ex.cupula) { ex.cupula = crearCupula(RADIO_CUPULA); escena.add(ex.cupula); }
    if (ex.cupula) {
      ex.cupula.visible = j.cupula > 0 && (j.cupula > 1 || Math.floor(tiempo * 10) % 2 === 0);
      ex.cupula.position.set(x, 0, z);
    }
    if (j.ola > 0 && !ex.ola) { ex.ola = crearOla(); escena.add(ex.ola); }
    if (ex.ola) {
      ex.ola.visible = j.ola > 0;
      ex.ola.position.set(x, 0, z);
      ex.ola.rotation.y = Math.atan2(j.olaX, j.olaZ);
    }

    // Bambúes que giran alrededor del panda: se calculan aquí con el tiempo de la partida
    // (igual que en la lógica), así giran parejito aunque la partida llegue por internet
    const ataque = ataqueDe(j);
    const cuantos = ataque.forma === "orbita" && !j.caido ? ataque.cantidad : 0;
    while (ex.bambues.length < cuantos) ex.bambues.push(crearBambuOrbita());
    ex.bambues.forEach((b, k) => {
      if (k >= cuantos) { if (b.parent) escena.remove(b); return; }
      if (!b.parent) escena.add(b);
      const angulo = partida.tiempo * ataque.giro + (k * Math.PI * 2) / cuantos;
      b.position.set(x + Math.sin(angulo) * ataque.radio, 0.9, z + Math.cos(angulo) * ataque.radio);
      b.rotation.y = angulo + Math.PI / 2;
    });
    ponerAura(ataque, ex);
    if (ex.aura) {
      ex.aura.visible = !j.caido;
      ex.aura.position.set(x, 0.03, z);
    }

    // Nombre encima de cada amigo (y si cayó, cuánto le falta para revivir)
    if (yo) return;
    if (!ex.etiqueta) {
      ex.etiqueta = document.createElement("div");
      ex.etiqueta.className = "etiqueta";
      $("etiquetas").appendChild(ex.etiqueta);
    }
    const nombre = jugadoresSala[i] ? jugadoresSala[i].nombre : "Amigo";
    const texto = j.caido ? `${nombre} · ¡Revíveme! ${Math.round((j.revivir / 3) * 100)}%` : nombre;
    if (ex.etiqueta.textContent !== texto) ex.etiqueta.textContent = texto;
    ex.etiqueta.classList.toggle("caido", !!j.caido);
    puntoEtiqueta.set(x, altura + 2.4, z).project(camara);
    const visible = puntoEtiqueta.z < 1;
    ex.etiqueta.classList.toggle("oculto", !visible);
    if (visible) {
      const posicion = `translate(${Math.round((puntoEtiqueta.x + 1) * innerWidth / 2)}px, ${Math.round((1 - puntoEtiqueta.y) * innerHeight / 2)}px) translate(-50%, -100%)`;
      if (ex.etiqueta.style.transform !== posicion) ex.etiqueta.style.transform = posicion;
    }
  });
}

function dibujarPartida(dt, tiempo) {
  const j = partida.jugador;
  dibujarJugadores(dt, tiempo);

  // Crear modelos para enemigos nuevos y moverlos
  const vivos = new Set();
  for (const e of partida.enemigos) {
    vivos.add(e.id);
    let m = modelosEnemigos.get(e.id);
    if (!m) {
      // ¿Hay uno guardado de este tipo? Si no, se arma uno nuevo
      const guardados = reservaEnemigos[e.tipo];
      m = guardados && guardados.length > 0 ? guardados.pop() : null;
    }
    if (!m) {
      const crear = { sapo: crearSapo, cuervo: crearCuervo, hiena: crearHiena, robot: crearRobot, zorro: crearZorro, maquina: crearMaquina,
                      serpiente: crearSerpiente, escorpion: crearEscorpion, torreta: crearTorreta, robotote: crearRobotote }[e.tipo];
      m = crear ? crear() : crearRata(e.jefe);
      m.tipo = e.tipo;
      m.escalaBase = m.raiz.scale.x; // algunos ya vienen grandes (Ratota, Robotote...)
      if (!e.jefe) sinSombra(m.raiz); // solo los jefes hacen sombra: son muchos enemigos
    }
    if (!modelosEnemigos.has(e.id)) {
      modelosEnemigos.set(e.id, m);
      escena.add(m.raiz);
    }
    m.raiz.position.set(dibX(e), 0, dibZ(e));
    m.raiz.rotation.y = e.angulo;
    if (e.tipo === "sapo") animarSapo(m, e.enSalto);
    else if (e.tipo === "cuervo") animarCuervo(m, tiempo);
    else if (e.tipo === "hiena") animarHiena(m, dt, tiempo, e.riendo);
    else if (e.tipo === "robot" || e.tipo === "robotote") animarRobot(m, tiempo);
    else if (e.tipo === "zorro") animarZorro(m, dt, tiempo);
    else if (e.tipo === "maquina") animarMaquina(m, dt, tiempo);
    else if (e.tipo === "serpiente") animarSerpiente(m, tiempo);
    else if (e.tipo === "escorpion") animarEscorpion(m, tiempo);
    else if (e.tipo === "torreta") animarTorreta(m, tiempo);
    else animarRata(m, tiempo);
    // Se aplasta cuando la golpean
    const grande = e.tipo === "hiena" || e.tipo === "zorro" || e.tipo === "maquina";
    if (e.golpeada > 0 && !grande) m.cuerpo.scale.set(1.25, 0.7, 1.25);
    else if (e.tipo !== "sapo" && !grande) m.cuerpo.scale.set(1, 1, 1);
    // Pesadilla: los élite y los gigantes son más grandes; los élite tienen un aro rojo en el piso
    m.raiz.scale.setScalar(m.escalaBase * (e.escala || 1));
    if (e.elite && !m.aroElite) {
      m.aroElite = new THREE.Mesh(geoAroElite, matAroElite);
      m.aroElite.rotation.x = -Math.PI / 2;
      m.aroElite.position.y = 0.05;
      m.raiz.add(m.aroElite);
    }
    if (m.aroElite) m.aroElite.visible = !!e.elite;
    // Estrellitas sobre los aturdidos por el cascabel
    if (e.aturdida > 0 && !m.estrellas) {
      m.estrellas = crearEstrellas();
      m.estrellas.position.y = e.jefe ? 4 : 1.6;
      m.raiz.add(m.estrellas);
    }
    if (m.estrellas) {
      m.estrellas.visible = e.aturdida > 0;
      m.estrellas.rotation.y = tiempo * 5;
    }
  }
  // Quitar los que ya no están
  for (const [id, m] of modelosEnemigos) {
    if (!vivos.has(id)) {
      guardarEnReserva(m);
      modelosEnemigos.delete(id);
    }
  }

  // Galletas: flotan y giran; las regadas parpadean antes de desaparecer
  sincronizar(partida.galletas, modelosGalletas, () => crearGalleta(), (g, m) => {
    m.position.set(dibX(g), 0.35 + Math.sin(tiempo * 4 + g.id) * 0.08, dibZ(g));
    m.rotation.y = tiempo * 2 + g.id;
    m.visible = !(g.regada && g.edad > 4) || Math.floor(tiempo * 10) % 2 === 0;
  });

  // Comidita: flota más alto que las galletas y parpadea antes de desaparecer
  sincronizar(partida.comidas, modelosComidas, (c) => crearComida(c.tipo), (c, m) => {
    m.position.set(dibX(c), 0.55 + Math.sin(tiempo * 3 + c.id) * 0.12, dibZ(c));
    m.rotation.y = tiempo * 1.5;
    m.visible = c.edad < 20 || Math.floor(tiempo * 8) % 2 === 0;
  });

  // Bombas de la Hiena: vuelan en arco, caen y el círculo rojo se va llenando hasta que explotan
  sincronizar(partida.bombas, modelosBombas, () => {
    const b = crearBomba(BOMBA_RADIO);
    const grupo = new THREE.Group();
    grupo.add(b.bomba, b.aviso);
    grupo.userData = b;
    return grupo;
  }, (bomba, grupo) => {
    const b = grupo.userData;
    b.aviso.position.set(bomba.x, 0.05, bomba.z);
    if (bomba.vuelo > 0) {
      const f = 1 - bomba.vuelo / 0.7; // 0 al salir, 1 al caer
      b.bomba.position.set(bomba.desdeX + (bomba.x - bomba.desdeX) * f, 0.35 + Math.sin(f * Math.PI) * 4,
                           bomba.desdeZ + (bomba.z - bomba.desdeZ) * f);
      b.relleno.opacity = 0.12;
    } else {
      b.bomba.position.set(bomba.x, 0.35, bomba.z);
      b.relleno.opacity = 0.15 + (1 - bomba.mecha / 1.4) * 0.4; // se pone más rojo antes de explotar
    }
    b.chispa.scale.setScalar(0.6 + Math.random() * 0.8);
  });

  // Huellitas doradas en el piso: flotan y giran
  sincronizar(partida.huellitasSueltas, modelosHuellitas, (h) => crearHuellita(h.valor), (h, m) => {
    m.position.set(dibX(h), 0, dibZ(h));
    m.userData.moneda.position.y = 0.6 + Math.sin(tiempo * 4 + h.id) * 0.1;
    m.userData.moneda.rotation.y = tiempo * 3;
    m.visible = h.edad < 35 || Math.floor(tiempo * 8) % 2 === 0; // parpadea antes de desaparecer
  });

  // Objetos del poder especial: flotan, giran y brillan
  const tipoObjeto = PODERES[j.personaje].objeto;
  sincronizar(partida.objetos, modelosObjetos, () => crearObjetoPoder(tipoObjeto), (o, m) => {
    m.position.set(dibX(o), 0, dibZ(o));
    m.userData.objeto.position.y = 0.75 + Math.sin(tiempo * 3 + o.id) * 0.12;
    m.userData.objeto.rotation.y = tiempo * 2;
    m.visible = o.edad < 35 || Math.floor(tiempo * 8) % 2 === 0;
  });

  // Cohetes del Bazucazo: vuelan en arco hasta el objetivo
  sincronizar(partida.cohetes, modelosCohetes, () => {
    const c = crearCohete();
    c.scale.setScalar(1.6);
    const grupo = new THREE.Group();
    grupo.add(c);
    return grupo;
  }, (c, m) => {
    const f = c.vuelo / c.total;
    m.position.set(c.desdeX + (c.x - c.desdeX) * f, 1.5 + Math.sin(f * Math.PI) * 2, c.desdeZ + (c.z - c.desdeZ) * f);
    m.rotation.y = Math.atan2(c.x - c.desdeX, c.z - c.desdeZ);
    m.children[0].rotation.x = Math.PI / 2 - Math.cos(f * Math.PI) * 0.6; // primero sube, luego baja
  });

  // Balas de torretas y escorpiones
  sincronizar(partida.balas, modelosBalas, (b) => crearBala(b.tipo), (b, m) => m.position.set(b.x, 0.7, b.z));

  // Láseres del Zorro: primero la rayita de aviso, luego el rayo
  sincronizar(partida.laseres, modelosLaseres, () => crearLaser(LASER.largo, LASER.ancho), (l, m) => {
    m.position.set(l.x, 0, l.z);
    m.rotation.y = l.angulo;
    m.userData.aviso.visible = l.aviso > 0;
    m.userData.aviso.material.opacity = 0.2 + (1 - l.aviso / LASER.aviso) * 0.4; // se pone más rojo antes de disparar
    m.userData.rayo.visible = l.aviso <= 0;
  });

  // Aviso de la embestida del Zorro
  const zorro = partida.enemigos.find((e) => e.tipo === "zorro");
  avisoEmbestida.visible = !!zorro && zorro.embiste > EMBESTIDA.dura;
  if (avisoEmbestida.visible) {
    avisoEmbestida.position.set(zorro.x, 0, zorro.z);
    avisoEmbestida.rotation.y = Math.atan2(zorro.embisteX, zorro.embisteZ);
  }

  // La lava y las alarmas de la Guarida brillan
  if (partida.mundo === "guarida") {
    const brillo = 0.5 + Math.sin(tiempo * 3) * 0.5;
    matGuarida.lava.color.setRGB(1, 0.35 + brillo * 0.2, 0.08);
    matGuarida.alarma.color.setHex(Math.floor(tiempo * 2) % 2 === 0 ? 0xff2a2a : 0x5a1010);
  }

  // Caos de la Pesadilla: en el apagón solo se ve cerquita; si enloquecen, la cámara tiembla
  const caos = partida.caos ? partida.caos.tipo : null;
  const lejosNiebla = caos === "apagon" ? 14 : 55;
  escena.fog.far += (lejosNiebla - escena.fog.far) * Math.min(1, dt * 3);
  escena.fog.near = Math.min(22, escena.fog.far - 10);

  // Las flechas de las bandas se mueven
  if (partida.mundo === "fabrica") for (const t of bandasDibujadas) t.offset.y -= dt * 3 / 2.4;

  // Marca del jefe en Paz zen (de cualquier capibara del equipo)
  const jefeMarcado = partida.jugadores.some((o) => o.zen > 0) && partida.enemigos.find((e) => e.jefe);
  marca.visible = !!jefeMarcado;
  if (jefeMarcado) {
    marca.position.set(dibX(jefeMarcado), 0.06, dibZ(jefeMarcado));
    marca.rotation.y = tiempo * 2;
    marca.scale.setScalar(jefeMarcado.radio);
  }

  // Proyectiles: balones, basura y burbujas
  sincronizar(partida.proyectiles, modelosProyectiles, (p) => crearProyectil(p.tipo), (p, m) => {
    m.position.set(p.x, 0.8, p.z);
    m.rotation.x += dt * 8;
    m.rotation.z += dt * 5;
  });


  // Barra de vida de la Ratota cuando está en el mapa
  // Si están Hienerisa y Zorrevolo juntos, la barra muestra la vida de los dos sumada
  const finales = partida.enemigos.filter((e) => e.tipo === "hiena" || e.tipo === "zorro" || e.tipo === "maquina");
  const jefe = finales[0] || partida.enemigos.find((e) => e.jefe);
  $("cartelJefe").classList.toggle("oculto", !jefe);
  if (finales.length === 2) {
    const vida = finales[0].vida + finales[1].vida;
    const vidaMax = finales[0].vidaMax + finales[1].vidaMax;
    $("nombreJefe").textContent = "Hienerisa y Zorrevolo";
    $("barraJefe").style.width = (vida / vidaMax) * 100 + "%";
    $("barraJefe").style.background = "#e5533d";
  } else if (jefe) {
    const nombre = { hiena: "Hienerisa", zorro: "Zorrevolo", maquina: "La Máquina Fusión", ratota: "La Ratota", robotote: "El Robotote" }[jefe.tipo];
    const final = finales.length > 0;
    const sufijo = jefe.tipo === "zorro" ? " (¡furioso!)" : " (¡furiosa!)";
    $("nombreJefe").textContent = jefe.furiosa ? nombre + sufijo : nombre;
    $("barraJefe").style.width = (jefe.vida / jefe.vidaMax) * 100 + "%";
    $("barraJefe").style.background = final ? "#e5533d" : "#b04ad9";
  }

  // Efectos de lo que acaba de pasar
  for (const ev of partida.eventos) {
    // Las ondas del aura y del ladrido siguen a quien las hizo (si no, se quedan atrás cuando va rápido)
    mostrarEvento(ev, ev.tipo === "ataque" && ev.n !== undefined ? () => partida && partida.jugadores[ev.n] : null);
    // Los eventos de un amigo (sus galletas, su nivel, sus disparos...) se ven pero no suenan
    const mio = ev.n === undefined || ev.n === j.num;
    if (ev.tipo === "poder" && !mio) { avisar(nombreDe(ev.n) + ": ¡" + ev.nombre + "!"); continue; }
    if (ev.tipo === "caido") {
      sonar("fin");
      avisar(mio ? "¡Caíste! Un amigo te puede revivir" : "¡" + nombreDe(ev.n) + " cayó! Ve a revivirlo");
    }
    if (ev.tipo === "revivido") {
      sonar("nivel");
      avisar(mio ? "¡Te revivieron!" : "¡" + nombreDe(ev.n) + " volvió!");
    }
    if (!mio) continue;
    sonar(ev);
    if (ev.tipo === "jefe") avisar(ev.quien === "robotote" ? "¡Llegó el Robotote!" : "¡Llegó la Ratota!");
    if (ev.tipo === "hiena") avisar("¡Llegó Hienerisa!");
    if (ev.tipo === "zorro") avisar("¡Llegó Zorrevolo!");
    if (ev.tipo === "duo") avisar("¡Llegaron Hienerisa y Zorrevolo!");
    if (ev.tipo === "fusion") avisar("¡Se fusionaron!");
    if (ev.tipo === "caos") avisar(ev.nombre);
    if (ev.tipo === "finalVencido") avisar(ev.vez === 1 ? "¡Vencido! Vuelve en 3 minutos..." : "¡Otra vez! Y va a volver más fuerte...");
    if (ev.tipo === "furia") {
      avisar({ hiena: "¡Hienerisa se enfureció!", zorro: "¡Zorrevolo se enfureció!", maquina: "¡La Máquina se enfureció!" }[ev.quien]);
    }
    if (ev.tipo === "poderListo") avisar("¡Poder listo! Presiona E");
    if (ev.tipo === "huellita" && ev.valor >= 5) avisar(`¡+${ev.valor} huellitas doradas!`);
    if (ev.tipo === "poder") avisar("¡" + ev.nombre + "!");
  }
  partida.eventos = []; // ya se mostraron; así no se repiten
  actualizarEfectos(dt);

  // Información en pantalla (solo se cambia lo que cambió, para no hacer trabajar de más al navegador)
  const porcentaje = Math.round((j.vida / j.vidaMax) * 100);
  ponerEstilo("barraVida", "width", porcentaje + "%");
  ponerEstilo("barraVida", "background", porcentaje > 50 ? "#5cc26b" : porcentaje > 25 ? "#f5b83d" : "#e5533d");
  const esperaRevivir = j.caido && partida.jugadores.length > 1; // solo en cooperativo
  ponerTexto("textoVida", esperaRevivir ? "Caíste · un amigo te puede revivir" : Math.ceil(j.vida) + " / " + j.vidaMax);
  ponerTexto("tiempo", formatoTiempo(partida.tiempo));
  ponerTexto("hudNivel", "Nivel " + j.nivel);
  ponerEstilo("barraNivel", "width", Math.round((j.experiencia / galletasParaSubir(j.nivel, partida.jugadores.length)) * 100) + "%");
  ponerTexto("hudGalletas", String(j.galletas));
  ponerTexto("hudHuellitas", String(partida.huellitas));
  ponerTexto("hudRatas", (pantallaChica.matches ? "Vencidos: " : "Enemigos vencidos: ") + partida.ratasVencidas);
  // Objetos juntados para el poder: 3 bolitas que se llenan
  const listo = j.objetos >= OBJETOS_PARA_PODER;
  // Las bolitas del poder (en el cartel y en el botón del celular) solo se pintan cuando cambian
  if (j.objetos !== bolitasPintadas) {
    bolitasPintadas = j.objetos;
    for (const caja of [$("bolitasPoder"), $("btnPoder").querySelector(".bolitas-boton")]) {
      [...caja.children].forEach((b, i) => b.classList.toggle("llena", i < j.objetos));
    }
  }
  $("cartelPoder").classList.toggle("listo", listo);
  $("btnPoder").classList.toggle("listo", listo);
}

// Cambian un texto o un estilo de la pantalla solo si es distinto al que ya tiene
const yaPuesto = {};
let bolitasPintadas = -1;
// Celular (o ventana pequeña): textos más cortos. Es la misma medida que usa el estilo de la página.
const pantallaChica = matchMedia("(max-width: 700px), (max-height: 500px)");
function ponerTexto(id, texto) {
  if (yaPuesto[id] === texto) return;
  yaPuesto[id] = texto;
  $(id).textContent = texto;
}
function ponerEstilo(id, propiedad, valor) {
  const clave = id + propiedad;
  if (yaPuesto[clave] === valor) return;
  yaPuesto[clave] = valor;
  $(id).style[propiedad] = valor;
}

// Quita la sombra de un modelo y de todas sus piezas.
// En calidad baja también le quita el contorno negro (así se dibuja la mitad de piezas).
function sinSombra(objeto) {
  objeto.traverse((pieza) => {
    pieza.castShadow = false;
    if (calidadBaja && pieza.material === contorno) pieza.visible = false;
  });
}

// Crea, mueve y borra los modelos 3D para que coincidan con una lista de la lógica
// Algunos modelos que se repiten mucho (galletas y bombas) se guardan al desaparecer
// para volverlos a usar, en vez de armar uno nuevo cada vez
const reservas = new Map([[modelosGalletas, reservaGalletas], [modelosBombas, []]]);
function sincronizar(lista, modelos, crear, mover) {
  const vivos = new Set();
  const reserva = reservas.get(modelos);
  for (const cosa of lista) {
    vivos.add(cosa.id);
    let m = modelos.get(cosa.id);
    if (!m) {
      m = reserva && reserva.length > 0 ? reserva.pop() : null;
      if (!m) {
        m = crear(cosa);
        sinSombra(m); // galletas, comida, balas, etc.: sin sombra para que no pese
      }
      modelos.set(cosa.id, m);
      escena.add(m);
    }
    mover(cosa, m);
  }
  for (const [id, m] of modelos) {
    if (!vivos.has(id)) {
      escena.remove(m);
      modelos.delete(id);
      if (reserva) reserva.push(m);
    }
  }
}

// Mensajito grande que aparece y se va (por ejemplo, al subir de nivel)
let quitarAviso = null;
function avisar(texto) {
  const aviso = $("aviso");
  aviso.textContent = texto;
  aviso.classList.remove("mostrar");
  void aviso.offsetWidth; // reinicia la animación
  aviso.classList.add("mostrar");
  // Se quita a los 1.4 s aunque el computador tenga las animaciones apagadas
  clearTimeout(quitarAviso);
  quitarAviso = setTimeout(() => aviso.classList.remove("mostrar"), 1400);
}

// ===== Bucle principal =====
const reloj = new THREE.Clock();
const destinoCamara = new THREE.Vector3();

// Calidad automática: si el computador va lento (menos de 40 cuadros por segundo),
// se baja la resolución y se quitan las sombras para que el juego vaya fluido
let calidadBaja = false;
let cuadros = 0;
let tiempoCuadros = 0;
function revisarCalidad(dtReal) {
  if (calidadBaja || modo !== "jugando" || dtReal > 0.25) return; // un salto grande es por cambiar de pestaña
  cuadros++;
  tiempoCuadros += dtReal;
  if (tiempoCuadros < 3) return;
  const porCuadro = tiempoCuadros / cuadros;
  cuadros = 0;
  tiempoCuadros = 0;
  if (porCuadro > 1 / 40) {
    calidadBaja = true;
    renderer.setPixelRatio(1);
    sol.castShadow = false;
  }
}

// En el inicio el panel tapa una parte de la pantalla: se corre la imagen para que el animalito
// quede en el centro del espacio libre (a la izquierda del panel, o arriba si el panel está abajo).
// Devuelve qué tan lejos debe ponerse la cámara para que el animalito quepa completo.
// El tamaño del panel se mide una sola vez (y otra vez si cambia el tamaño de la ventana),
// no en cada cuadro, para no hacer trabajar al navegador de más
let medidaPanel = null;
addEventListener("resize", () => { medidaPanel = null; });
function encuadrarInicio() {
  if (!medidaPanel) medidaPanel = $("panelInicio").getBoundingClientRect();
  const panel = medidaPanel;
  const panelAbajo = panel.top > 10;
  if (panelAbajo) {
    camara.setViewOffset(innerWidth, innerHeight, 0, panel.height / 2, innerWidth, innerHeight);
    const libre = innerHeight - panel.height;
    return 5.2 * Math.max(1, (innerHeight * 0.85) / libre); // más lejos si el espacio es bajito
  }
  camara.setViewOffset(innerWidth, innerHeight, panel.width / 2, 0, innerWidth, innerHeight);
  const libre = innerWidth - panel.width;
  return 5.2 * Math.max(1, (innerHeight * 0.75) / libre); // más lejos si el espacio es angosto
}

function bucle() {
  const dtReal = reloj.getDelta();
  revisarCalidad(dtReal);
  const dt = Math.min(dtReal, 0.05);
  const tiempo = reloj.elapsedTime;

  if (modo === "seleccion") {
    // El personaje elegido gira despacito y la cámara lo mira de cerca
    modeloJugador.raiz.rotation.y += dt * 0.6;
    animarPersonaje(modeloJugador, false, dt, tiempo);
    const lejos = encuadrarInicio();
    destinoCamara.set(0, 2.6 * lejos / 5.2, lejos);
    camara.position.lerp(destinoCamara, 0.08);
    camara.lookAt(0, 1.3, 0);
  } else {
    if (camara.view && camara.view.enabled) camara.clearViewOffset(); // en la partida la imagen va centrada
    medidaPanel = null; // al volver al inicio se mide otra vez
    if (modo === "jugando") {
      if (enLinea) jugarEnLinea(dt);
      else actualizar(partida, leerEntrada(), dt);
      if (partida.terminada) terminarPartida();
      else revisarTarjetas();
    }
    dibujarPartida(dt, tiempo);
    const j = partida.jugador;
    // En pantallas verticales (celular parado) se ve muy poquito a los lados: la cámara se aleja
    const alejar = camara.aspect < 1 ? Math.min(1.5, 1 / Math.sqrt(camara.aspect)) : 1;
    destinoCamara.set(j.x, 11 * alejar, j.z + 12 * alejar);
    camara.position.lerp(destinoCamara, 0.1);
    if (partida.caos && partida.caos.tipo === "locura") {
      camara.position.x += (Math.random() - 0.5) * 0.35; // temblor
      camara.position.y += (Math.random() - 0.5) * 0.35;
    }
    camara.lookAt(j.x, 1, j.z);
  }

  const centro = modeloJugador.raiz.position;
  sol.position.set(centro.x + 8, 15, centro.z + 6);
  sol.target.position.copy(centro);

  renderer.render(escena, camara);
  requestAnimationFrame(bucle);
}

addEventListener("resize", () => {
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

camara.position.set(0, 2.6, 5.2);
mostrarSeleccion();
bucle();
