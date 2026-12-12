// efectos.js
// Cómo se VEN los ataques, las galletas y los efectos (humito, chispas, ondas).
// La lógica dice qué pasó; aquí solo se dibuja bonito y se borra cuando termina.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { toon, pieza, esfera, figura, juntarQuietas } from "./personajes.js";

// ===== Figuras que se repiten muchas veces (se crean una sola vez) =====
const geo = {
  galleta: figura(THREE.CylinderGeometry, 0.28, 0.28, 0.09, 20),
  chispa: figura(THREE.SphereGeometry, 0.045, 8, 6),
  balon: figura(THREE.SphereGeometry, 0.22, 16, 12),
  costura: figura(THREE.TorusGeometry, 0.222, 0.014, 6, 24),
  basura: figura(THREE.IcosahedronGeometry, 0.2, 0),
  burbuja: figura(THREE.SphereGeometry, 0.3, 16, 12),
  brillo: figura(THREE.SphereGeometry, 0.06, 8, 6),
  bambu: figura(THREE.CylinderGeometry, 0.08, 0.08, 1.0, 10),
  nudo: figura(THREE.CylinderGeometry, 0.095, 0.095, 0.05, 10),
  hojita: figura(THREE.SphereGeometry, 0.13, 8, 6),
  puff: figura(THREE.SphereGeometry, 0.12, 8, 6),
  anillo: figura(THREE.RingGeometry, 0.85, 1, 48)
};
const mat = {
  galleta: toon(0xd9a066, true),
  chips: toon(0x5a3420),
  balon: toon(0xee7a2b, true),
  costura: toon(0x3a2418),
  basura: [toon(0xb9bec6, true), toon(0x8fb6d9, true), toon(0xd9c38f, true)],
  burbuja: new THREE.MeshToonMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.6 }),
  brillo: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  bambu: toon(0x7cc35a),
  nudo: toon(0xa5dc7e),
  hoja: toon(0x5aa845)
};

// ===== Galletas =====
export function crearGalleta() {
  const grupo = new THREE.Group();
  const galleta = pieza(geo.galleta, mat.galleta, 0, 0, 0, 1, 1, 1, true);
  grupo.add(galleta);
  // Chispitas de chocolate
  for (const [x, z] of [[0.1, 0.08], [-0.12, 0.05], [0.02, -0.13], [-0.05, 0.16]]) {
    grupo.add(pieza(geo.chispa, mat.chips, x, 0.05, z, 1, 0.5, 1));
  }
  grupo.rotation.x = 0.5; // un poquito parada para que se vea
  juntarQuietas(grupo, [], "galleta");
  const raiz = new THREE.Group();
  raiz.add(grupo);
  return raiz;
}

// ===== Comidita que cura =====
const matComida = {
  manzana: toon(0xe53935, true),
  tallo: toon(0x6b4226),
  pan: toon(0xf0c27a, true),
  lechuga: toon(0x7cc35a, true),
  queso: toon(0xffd54f, true),
  tomate: toon(0xef5350, true)
};
export function crearComida(tipo) {
  const grupo = new THREE.Group();
  if (tipo === "manzana") {
    grupo.add(esfera(0.26, matComida.manzana, 0, 0, 0, 1, 0.9, 1, true));
    grupo.add(pieza(figura(THREE.CylinderGeometry, 0.02, 0.025, 0.14, 6), matComida.tallo, 0, 0.27, 0));
    const hoja = esfera(0.09, mat.hoja, 0.08, 0.28, 0, 1, 0.35, 0.55, true);
    hoja.rotation.z = -0.5;
    grupo.add(hoja);
    grupo.add(esfera(0.05, mat.brillo, -0.1, 0.1, 0.18));
  } else {
    // Sanduchito triangular: pan, lechuga, queso, tomate y pan
    const capa = (radio, alto, material, y, borde) => {
      const c = pieza(figura(THREE.CylinderGeometry, radio, radio, alto, 3), material, 0, y, 0, 1, 1, 1, borde);
      grupo.add(c);
    };
    capa(0.34, 0.1, matComida.pan, -0.12, true);
    capa(0.37, 0.04, matComida.lechuga, -0.05, false);
    capa(0.35, 0.04, matComida.queso, -0.01, false);
    capa(0.33, 0.04, matComida.tomate, 0.03, false);
    capa(0.34, 0.1, matComida.pan, 0.1, true);
  }
  juntarQuietas(grupo, [], "comida-" + tipo); // menos piezas que dibujar
  grupo.scale.setScalar(1.4);
  const raiz = new THREE.Group();
  raiz.add(grupo);
  return raiz;
}

// ===== Bomba de la Hiena y su círculo de aviso =====
const geoBomba = {
  bola: figura(THREE.SphereGeometry, 0.32, 16, 12),
  mecha: figura(THREE.CylinderGeometry, 0.03, 0.03, 0.18, 6),
  chispa: figura(THREE.SphereGeometry, 0.08, 8, 6)
};
const matBomba = {
  bola: toon(0x2b2b2b),
  mecha: toon(0x8a6a45),
  chispa: new THREE.MeshBasicMaterial({ color: 0xffb02e })
};

const matBordeAviso = new THREE.MeshBasicMaterial({ color: 0xff4b3a, transparent: true, opacity: 0.8, depthWrite: false });
export function crearBomba(radio) {
  const bomba = new THREE.Group();
  bomba.add(pieza(geoBomba.bola, matBomba.bola, 0, 0, 0, 1, 1, 1, true));
  bomba.add(pieza(geo.brillo, mat.brillo, -0.12, 0.14, 0.2));
  bomba.add(pieza(geoBomba.mecha, matBomba.mecha, 0, 0.38, 0));
  juntarQuietas(bomba, [], "bomba"); // la chispa va aparte porque parpadea
  const chispa = new THREE.Mesh(geoBomba.chispa, matBomba.chispa);
  chispa.position.y = 0.5;
  bomba.add(chispa);

  // Círculo rojo en el piso: avisa dónde va a explotar (cada bomba tiene su propio material para que se llene)
  const aviso = new THREE.Group();
  const relleno = new THREE.MeshBasicMaterial({ color: 0xff4b3a, transparent: true, opacity: 0.15, depthWrite: false });
  const disco = new THREE.Mesh(figura(THREE.CircleGeometry, radio, 40), relleno);
  const borde = new THREE.Mesh(figura(THREE.RingGeometry, radio - 0.12, radio, 40), matBordeAviso);
  for (const m of [disco, borde]) {
    m.rotation.x = -Math.PI / 2;
    aviso.add(m);
  }
  return { bomba, aviso, chispa, relleno };
}

// ===== Proyectiles =====
export function crearProyectil(tipo) {
  const grupo = new THREE.Group();
  if (tipo === "balon") {
    grupo.add(pieza(geo.balon, mat.balon, 0, 0, 0, 1, 1, 1, true));
    const c1 = new THREE.Mesh(geo.costura, mat.costura);
    const c2 = new THREE.Mesh(geo.costura, mat.costura);
    c2.rotation.y = Math.PI / 2;
    grupo.add(c1, c2);
  } else if (tipo === "basura") {
    const color = mat.basura[Math.floor(Math.random() * mat.basura.length)];
    grupo.add(pieza(geo.basura, color, 0, 0, 0, 1, 1, 1, true)); // bolita de papel arrugado
  } else if (tipo === "dorado") {
    // Balón dorado del Triple de oro: más grande y brillante
    grupo.add(pieza(geo.balon, matPoder.oro, 0, 0, 0, 1.4, 1.4, 1.4, true));
    const c1 = new THREE.Mesh(geo.costura, mat.costura);
    const c2 = new THREE.Mesh(geo.costura, mat.costura);
    c1.scale.setScalar(1.4);
    c2.scale.setScalar(1.4);
    c2.rotation.y = Math.PI / 2;
    grupo.add(c1, c2);
  } else {
    grupo.add(new THREE.Mesh(geo.burbuja, mat.burbuja));
    grupo.add(pieza(geo.brillo, mat.brillo, -0.1, 0.12, 0.2));
  }
  if (tipo !== "basura") juntarQuietas(grupo, [], "proyectil-" + tipo); // la basura cambia de color: se deja así
  return grupo;
}

// ===== Poderes especiales =====
const matPoder = {
  oro: toon(0xffc93c, true),
  rojo: toon(0xe53935, true),
  blanco: toon(0xfafafa, true),
  gris: toon(0x9aa3ad, true),
  grisOscuro: toon(0x5f6873),
  verde: toon(0x5f8f3a, true),
  verdeClaro: toon(0x7cc35a),
  hueso: toon(0xf3ead8, true),
  cafe: toon(0x6b4226),
  brilloPiso: new THREE.MeshBasicMaterial({ color: 0xfff3a6, transparent: true, opacity: 0.55, depthWrite: false })
};

// El objeto de cada animalito, flotando con un brillito en el piso
export function crearObjetoPoder(tipo) {
  const raiz = new THREE.Group();
  const objeto = new THREE.Group();
  objeto.position.y = 0.7;
  raiz.add(objeto);
  if (tipo === "bambu") {
    const palo = new THREE.Group();
    palo.add(pieza(geo.bambu, mat.bambu, 0, 0, 0, 1, 0.8, 1, true));
    palo.add(pieza(geo.nudo, mat.nudo, 0, 0.15, 0));
    palo.add(pieza(geo.nudo, mat.nudo, 0, -0.15, 0));
    palo.add(pieza(geo.hojita, mat.hoja, 0.1, 0.42, 0, 1.3, 0.4, 0.5, true));
    palo.rotation.z = 0.4;
    objeto.add(palo);
  } else if (tipo === "cascabel") {
    objeto.add(pieza(figura(THREE.SphereGeometry, 0.25, 20, 14), matPoder.oro, 0, 0, 0, 1, 1, 1, true));
    objeto.add(pieza(figura(THREE.TorusGeometry, 0.26, 0.035, 8, 24), matPoder.oro, 0, 0, 0, 1, 1, 1, true));
    objeto.add(pieza(figura(THREE.SphereGeometry, 0.05, 8, 6), matPoder.cafe, 0, -0.13, 0.22));
    objeto.add(pieza(figura(THREE.TorusGeometry, 0.08, 0.025, 6, 16), matPoder.rojo, 0, 0.28, 0));
  } else if (tipo === "balon") {
    objeto.add(pieza(geo.balon, mat.balon, 0, 0, 0, 1.2, 1.2, 1.2, true));
    const c1 = new THREE.Mesh(geo.costura, mat.costura);
    const c2 = new THREE.Mesh(geo.costura, mat.costura);
    c1.scale.setScalar(1.2);
    c2.scale.setScalar(1.2);
    c2.rotation.y = Math.PI / 2;
    objeto.add(c1, c2);
  } else if (tipo === "manzana") {
    objeto.add(pieza(figura(THREE.SphereGeometry, 0.26, 20, 14), matPoder.rojo, 0, 0, 0, 1.05, 0.95, 1.05, true));
    objeto.add(pieza(figura(THREE.CylinderGeometry, 0.02, 0.02, 0.14, 6), matPoder.cafe, 0, 0.27, 0));
    objeto.add(pieza(geo.hojita, mat.hoja, 0.09, 0.3, 0, 0.9, 0.35, 0.5, true));
  } else if (tipo === "tapa") {
    const tapa = pieza(figura(THREE.CylinderGeometry, 0.34, 0.34, 0.06, 24), matPoder.gris, 0, 0, 0, 1, 1, 1, true);
    tapa.add(pieza(figura(THREE.TorusGeometry, 0.08, 0.025, 6, 12, Math.PI), matPoder.grisOscuro, 0, 0.04, 0));
    tapa.rotation.x = 1.1;
    objeto.add(tapa);
  } else if (tipo === "hueso") {
    const hueso = new THREE.Group();
    hueso.add(pieza(figura(THREE.CapsuleGeometry, 0.06, 0.32, 4, 8), matPoder.hueso, 0, 0, 0, 1, 1, 1, true));
    for (const y of [-0.2, 0.2]) for (const x of [-0.06, 0.06]) hueso.add(esfera(0.07, matPoder.hueso, x, y, 0, 1, 1, 1, true));
    hueso.rotation.z = Math.PI / 2 - 0.3;
    objeto.add(hueso);
  } else if (tipo === "flotador") {
    const aro = pieza(figura(THREE.TorusGeometry, 0.26, 0.1, 10, 24), matPoder.blanco, 0, 0, 0, 1, 1, 1, true);
    for (let i = 0; i < 4; i++) {
      const franja = new THREE.Mesh(figura(THREE.TorusGeometry, 0.26, 0.103, 10, 6, Math.PI / 4), matPoder.rojo);
      franja.rotation.z = (i * Math.PI) / 2;
      aro.add(franja);
    }
    aro.rotation.x = 0.9;
    objeto.add(aro);
  } else if (tipo === "bazuca") {
    // Un cohetito de la bazuca
    const c = crearCohete();
    c.scale.setScalar(0.8);
    c.rotation.z = 0.6;
    objeto.add(c);
  }
  juntarQuietas(objeto, [], "objeto-" + tipo);
  const brillo = new THREE.Mesh(figura(THREE.CircleGeometry, 0.55, 24), matPoder.brilloPiso);
  brillo.rotation.x = -Math.PI / 2;
  brillo.position.y = 0.03;
  raiz.add(brillo);
  raiz.userData.objeto = objeto;
  return raiz;
}

// Cohete del bazucazo (apunta hacia arriba, +y)
export function crearCohete() {
  const grupo = new THREE.Group();
  grupo.add(pieza(figura(THREE.CylinderGeometry, 0.12, 0.12, 0.5, 12), matPoder.verde, 0, 0, 0, 1, 1, 1, true));
  grupo.add(pieza(figura(THREE.ConeGeometry, 0.12, 0.25, 12), matPoder.rojo, 0, 0.37, 0, 1, 1, 1, true));
  for (let i = 0; i < 3; i++) {
    const aleta = pieza(figura(THREE.BoxGeometry, 0.02, 0.16, 0.14), matPoder.rojo, Math.sin(i * 2.1) * 0.13, -0.2, Math.cos(i * 2.1) * 0.13);
    aleta.rotation.y = i * 2.1;
    grupo.add(aleta);
  }
  juntarQuietas(grupo, [], "cohete");
  return grupo;
}

// Cúpula del Canecudo: una tapa de caneca gigante y transparente
export function crearCupula(radio) {
  const grupo = new THREE.Group();
  const vidrio = new THREE.Mesh(figura(THREE.SphereGeometry, radio, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xb7c7d6, transparent: true, opacity: 0.28, depthWrite: false }));
  const aro = new THREE.Mesh(figura(THREE.TorusGeometry, radio, 0.08, 8, 48), matPoder.gris);
  aro.rotation.x = Math.PI / 2;
  const manija = pieza(figura(THREE.TorusGeometry, 0.35, 0.07, 8, 16, Math.PI), matPoder.grisOscuro, 0, radio, 0);
  grupo.add(vidrio, aro, manija);
  return grupo;
}

// Ola del Piscinazo: un muro de agua curvo que va adelante del pato
export function crearOla() {
  const grupo = new THREE.Group();
  const agua = new THREE.MeshToonMaterial({ color: 0x4fb3ff, transparent: true, opacity: 0.55, depthWrite: false });
  const espuma = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const muro = new THREE.Mesh(figura(THREE.CylinderGeometry, 0.9, 0.9, 8, 20, 1, true, -Math.PI / 2, Math.PI), agua);
  muro.rotation.z = Math.PI / 2;  // acostado de lado a lado
  muro.position.set(0, 0, 1.6); // un poquito adelante del pato
  grupo.add(muro);
  for (let i = -3; i <= 3; i++) grupo.add(esfera(0.22, espuma, i * 1.1, 0.9, 1.6));
  return grupo;
}

// Estrellitas que giran sobre la cabeza de los aturdidos
export function crearEstrellas() {
  const grupo = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    grupo.add(esfera(0.09, matPoder.oro, Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4, 1, 1, 1, true));
  }
  return grupo;
}

// Marca dorada del punto débil del jefe (Paz zen)
export function crearMarca() {
  const grupo = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ color: 0xffd54f, transparent: true, opacity: 0.85, depthWrite: false });
  for (const [r1, r2] of [[1.6, 1.8], [0.9, 1.05]]) {
    const anillo = new THREE.Mesh(figura(THREE.RingGeometry, r1, r2, 40), material);
    anillo.rotation.x = -Math.PI / 2;
    grupo.add(anillo);
  }
  grupo.position.y = 0.06;
  return grupo;
}

// ===== Ataques de la Fábrica =====
const geoBala = figura(THREE.SphereGeometry, 0.16, 10, 8);
const matBala = {
  bala: new THREE.MeshBasicMaterial({ color: 0xff4b3a }),
  veneno: new THREE.MeshBasicMaterial({ color: 0x9cff57 })
};
// Bolita que disparan las torretas (roja) y los escorpiones (veneno verde)
export function crearBala(tipo) {
  const grupo = new THREE.Group();
  grupo.add(pieza(geoBala, matBala[tipo] || matBala.bala, 0, 0, 0, 1, 1, 1, true));
  grupo.add(pieza(geo.brillo, mat.brillo, -0.05, 0.07, 0.1));
  return grupo;
}

// Láser del Zorro: una rayita roja de aviso en el piso que luego se vuelve un rayo grueso.
// Sale desde (0,0) hacia +z, del largo que se le diga.
export function crearLaser(largo, ancho) {
  const grupo = new THREE.Group();
  const aviso = new THREE.Mesh(figura(THREE.PlaneGeometry, ancho * 0.5, largo),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.35, depthWrite: false }));
  aviso.rotation.x = -Math.PI / 2;
  aviso.position.set(0, 0.06, largo / 2);
  const rayo = new THREE.Group();
  const fuera = new THREE.Mesh(figura(THREE.BoxGeometry, ancho, ancho, largo),
    new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.75 }));
  const centro = new THREE.Mesh(figura(THREE.BoxGeometry, ancho * 0.35, ancho * 0.35, largo), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  rayo.add(fuera, centro);
  rayo.position.set(0, 0.8, largo / 2);
  grupo.add(aviso, rayo);
  grupo.userData = { aviso, rayo };
  return grupo;
}

// Flecha roja en el piso que avisa por dónde va a embestir el Zorro (apunta a +z)
export function crearAvisoEmbestida(largo) {
  const material = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.3, depthWrite: false });
  const grupo = new THREE.Group();
  const franja = new THREE.Mesh(figura(THREE.PlaneGeometry, 2.4, largo), material);
  franja.rotation.x = -Math.PI / 2;
  franja.position.set(0, 0.05, largo / 2);
  const punta = new THREE.Mesh(figura(THREE.CircleGeometry, 1.8, 3), material);
  punta.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  punta.position.set(0, 0.05, largo + 0.8);
  grupo.add(franja, punta);
  return grupo;
}

// ===== Huellita dorada: una patita de oro (almohadilla grande y cuatro deditos), flotando y girando =====
const matHuellita = toon(0xffc93c, true);
export function crearHuellita(valor) {
  const raiz = new THREE.Group();
  const huella = new THREE.Group();
  huella.position.y = 0.6;
  raiz.add(huella);
  // Almohadilla grande, gordita y un poquito plana (parada, de frente)
  huella.add(pieza(figura(THREE.SphereGeometry, 0.2, 16, 12), matHuellita, 0, -0.08, 0, 1.25, 1, 0.5, true));
  // Cuatro deditos en arco encima
  for (const [x, y] of [[-0.27, 0.15], [-0.1, 0.28], [0.1, 0.28], [0.27, 0.15]]) {
    huella.add(pieza(figura(THREE.SphereGeometry, 0.09, 12, 8), matHuellita, x, y, 0, 1, 1.2, 0.5, true));
  }
  juntarQuietas(huella, [], "huellita");
  raiz.scale.setScalar(valor >= 5 ? 1.6 : 1); // las de los jefes son más grandes
  raiz.userData.moneda = huella;
  return raiz;
}

// ===== Bambú que gira alrededor del panda =====
export function crearBambuOrbita() {
  const grupo = new THREE.Group();
  const palo = new THREE.Group();
  palo.add(pieza(geo.bambu, mat.bambu, 0, 0, 0, 1, 1, 1, true));
  palo.add(pieza(geo.nudo, mat.nudo, 0, 0.2, 0));
  palo.add(pieza(geo.nudo, mat.nudo, 0, -0.2, 0));
  palo.add(pieza(geo.hojita, mat.hoja, 0.1, 0.52, 0, 1.3, 0.4, 0.5, true));
  palo.rotation.z = 0.5; // inclinado, como si lo estuviera blandiendo
  palo.scale.setScalar(1.8);
  grupo.add(palo);
  return grupo;
}

// ===== Aura de la capibara (un círculo suave en el piso) =====
export function crearAura(radio) {
  const grupo = new THREE.Group();
  const disco = new THREE.Mesh(figura(THREE.CircleGeometry, radio, 48),
    new THREE.MeshBasicMaterial({ color: 0xc8f0b4, transparent: true, opacity: 0.22, depthWrite: false }));
  const borde = new THREE.Mesh(figura(THREE.RingGeometry, radio - 0.12, radio, 48),
    new THREE.MeshBasicMaterial({ color: 0x8fd17a, transparent: true, opacity: 0.55, depthWrite: false }));
  for (const m of [disco, borde]) {
    m.rotation.x = -Math.PI / 2;
    grupo.add(m);
  }
  grupo.position.y = 0.03;
  return grupo;
}

// ===== Efectos que duran un ratico y desaparecen =====
let escena = null;
let activos = []; // { objeto, material, vida, total, actualizar(fraccion) }

export function iniciarEfectos(laEscena) {
  escena = laEscena;
}

export function limpiarEfectos() {
  for (const a of activos) escena.remove(a.objeto);
  activos = [];
}

export function actualizarEfectos(dt) {
  for (const a of activos) {
    a.vida -= dt;
    const fraccion = 1 - Math.max(a.vida, 0) / a.total; // va de 0 a 1
    a.actualizar(fraccion);
    a.material.opacity = a.opacidad * (1 - fraccion);
  }
  for (const a of activos) if (a.vida <= 0) escena.remove(a.objeto);
  activos = activos.filter((a) => a.vida > 0);
}

const MAX_EFECTOS = 60; // si hay demasiados al tiempo, se quitan los más viejos para que no se atasque
function agregar(objeto, material, total, opacidad, actualizar) {
  if (activos.length >= MAX_EFECTOS) escena.remove(activos.shift().objeto);
  escena.add(objeto);
  activos.push({ objeto, material, vida: total, total, opacidad, actualizar });
}

function materialEfecto(color, opacidad) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false, side: THREE.DoubleSide });
}

// Un abanico plano en el piso (para arañazos y fuego), apuntando a "direccion"
function abanico(geometria, x, z, direccion, altura) {
  const plano = new THREE.Group();
  const forma = new THREE.Mesh(geometria);
  plano.add(forma);
  plano.rotation.x = -Math.PI / 2;
  const raiz = new THREE.Group();
  raiz.add(plano);
  raiz.position.set(x, altura, z);
  raiz.rotation.y = direccion;
  return { raiz, forma };
}

// Bolitas que salen disparadas hacia afuera y se desvanecen
function chispas(x, y, z, color, cantidad, tamano, distancia, duracion) {
  const material = materialEfecto(color, 0.95);
  const grupo = new THREE.Group();
  const direcciones = [];
  for (let i = 0; i < cantidad; i++) {
    const b = new THREE.Mesh(geo.puff, material);
    b.scale.setScalar(tamano);
    grupo.add(b);
    const a = (i / cantidad) * Math.PI * 2 + Math.random() * 0.5;
    direcciones.push([Math.cos(a), 0.6 + Math.random() * 0.6, Math.sin(a)]);
  }
  grupo.position.set(x, y, z);
  agregar(grupo, material, duracion, 0.95, (f) => {
    grupo.children.forEach((b, i) => {
      const [dx, dy, dz] = direcciones[i];
      b.position.set(dx * distancia * f, dy * distancia * f, dz * distancia * f);
    });
  });
}

// Un anillo en el piso que crece hasta "radio"
function anilloQueCrece(x, z, color, radio, duracion) {
  const material = materialEfecto(color, 0.85);
  const anillo = new THREE.Mesh(geo.anillo, material);
  anillo.rotation.x = -Math.PI / 2;
  anillo.position.set(x, 0.09, z);
  agregar(anillo, material, duracion, 0.85, (f) => anillo.scale.setScalar(0.4 + f * radio));
}

// Recibe un evento de la lógica y dibuja su efecto
// "seguir" (opcional) dice dónde está ahora quien hizo el efecto, para que el efecto vaya con él
export function mostrarEvento(ev, seguir = null) {
  if (ev.tipo === "vencida") {
    chispas(ev.x, 0.5, ev.z, 0xffffff, 7, 1.6, 0.9, 0.45);         // humito
  } else if (ev.tipo === "explosion") {
    // ¡Bum! Fuego naranja y un anillo que crece
    chispas(ev.x, 0.6, ev.z, 0xff8a2a, 12, 3, ev.radio, 0.45);
    chispas(ev.x, 0.6, ev.z, 0xffd54f, 8, 2, ev.radio * 0.7, 0.35);
    const material = materialEfecto(0xffb347, 0.8);
    const anillo = new THREE.Mesh(geo.anillo, material);
    anillo.rotation.x = -Math.PI / 2;
    anillo.position.set(ev.x, 0.1, ev.z);
    agregar(anillo, material, 0.35, 0.8, (f) => anillo.scale.setScalar(0.3 + f * ev.radio));
    if (ev.grande) chispas(ev.x, 1, ev.z, 0xfff1b0, 14, 3, ev.radio * 0.8, 0.6); // bazucazo
  } else if (ev.tipo === "huellita") {
    chispas(ev.x, 0.8, ev.z, 0xffcf3d, ev.valor >= 5 ? 14 : 5, 1, 1.4, 0.5);
  } else if (ev.tipo === "objeto" || ev.tipo === "poderListo") {
    chispas(ev.x, 0.8, ev.z, 0xffd54f, ev.tipo === "objeto" ? 6 : 14, 1, 1.4, 0.5);
  } else if (ev.tipo === "aterrizaje") {
    anilloQueCrece(ev.x, ev.z, 0xffd54f, 5, 0.45);
    chispas(ev.x, 0.5, ev.z, 0xffe9a0, 10, 1.5, 3, 0.5);
  } else if (ev.tipo === "poder") {
    const efecto = {
      panda: () => { anilloQueCrece(ev.x, ev.z, 0x9be27a, 6, 0.5); chispas(ev.x, 0.4, ev.z, 0x7cc35a, 14, 2.2, 5, 0.5); },
      gato: () => chispas(ev.x, 0.3, ev.z, 0xffffff, 8, 1.5, 1.5, 0.4),
      pinguino: () => chispas(ev.x, 1, ev.z, 0xffd54f, 10, 1.2, 1.5, 0.4),
      capibara: () => { anilloQueCrece(ev.x, ev.z, 0xc8f0b4, 6, 0.8); chispas(ev.x, 1, ev.z, 0xb5e3a1, 12, 1.2, 2.5, 0.8); },
      mapache: () => chispas(ev.x, 1, ev.z, 0xd8dde3, 12, 1.5, 2.6, 0.4),
      pug: () => { anilloQueCrece(ev.x, ev.z, 0xffe08a, 16, 0.6); anilloQueCrece(ev.x, ev.z, 0xffffff, 11, 0.45); },
      pato: () => chispas(ev.x, 0.6, ev.z, 0x9fdcff, 16, 1.6, 2.5, 0.5),
      dino: () => chispas(ev.x + Math.sin(ev.angulo) * 0.8, 1.2, ev.z + Math.cos(ev.angulo) * 0.8, 0xcfcfcf, 10, 2, 1.5, 0.5)
    }[ev.personaje];
    if (efecto) efecto();
  } else if (ev.tipo === "fusion") {
    chispas(ev.x, 1.5, ev.z, 0xffd54f, 16, 3, 5, 0.8);
    chispas(ev.x, 1.5, ev.z, 0xc9d1d9, 12, 3.5, 4, 0.9);
    anilloQueCrece(ev.x, ev.z, 0xffb347, 7, 0.6);
  } else if (ev.tipo === "torretas") {
    chispas(ev.x, 0.8, ev.z, 0xf08a3c, 12, 1.5, 7, 0.5);
  } else if (ev.tipo === "robots") {
    chispas(ev.x, 0.8, ev.z, 0xc9d1d9, 10, 2, 2, 0.4); // humo de la fábrica
  } else if (ev.tipo === "comida") {
    chispas(ev.x, 0.8, ev.z, 0x7be08a, 8, 1, 1.1, 0.45);           // destellos verdes de curación
  } else if (ev.tipo === "mordida") {
    chispas(ev.x, 1.4, ev.z, 0xff5a5a, 5, 0.8, 0.7, 0.3);           // chispitas rojas
  } else if (ev.tipo === "impacto") {
    const color = { balon: 0xffb347, basura: 0xd8dde3, burbuja: 0x9fdcff, dorado: 0xffd54f }[ev.proyectil];
    chispas(ev.x, 0.7, ev.z, color, 5, 0.9, 0.6, 0.25);
  } else if (ev.tipo === "ataque") {
    if (ev.forma === "arco") {
      // Tres arañazos blancos en abanico
      const material = materialEfecto(0xfff4e0, 0.95);
      const grupo = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const radio = ev.alcance * (0.55 + i * 0.2);
        const g = figura(THREE.TorusGeometry, radio, 0.05, 6, 24, ev.apertura * 0.8);
        const { raiz, forma } = abanico(g, 0, 0, 0, 0.8 + i * 0.12);
        forma.material = material;
        forma.rotation.z = -Math.PI / 2 - ev.apertura * 0.4;
        grupo.add(raiz);
      }
      grupo.position.set(ev.x, 0, ev.z);
      grupo.rotation.y = ev.angulo;
      agregar(grupo, material, 0.2, 0.95, (f) => grupo.scale.setScalar(0.8 + f * 0.3));
    } else if (ev.forma === "cono") {
      // Fuego: un abanico naranja en el piso y bolitas de fuego
      const material = materialEfecto(0xff7a2a, 0.75);
      const g = figura(THREE.CircleGeometry, ev.alcance, 24, -Math.PI / 2 - ev.apertura / 2, ev.apertura);
      const { raiz, forma } = abanico(g, ev.x, ev.z, ev.angulo, 0.4);
      forma.material = material;
      agregar(raiz, material, 0.35, 0.75, (f) => raiz.scale.setScalar(0.6 + f * 0.5));
      const fx = ev.x + Math.sin(ev.angulo) * ev.alcance * 0.55;
      const fz = ev.z + Math.cos(ev.angulo) * ev.alcance * 0.55;
      chispas(fx, 0.8, fz, 0xffc23a, 8, 2, 1.3, 0.35);
    } else if (ev.forma === "onda" || ev.forma === "aura") {
      // Anillo que crece: amarillo para el ladrido, verde suavecito para el aura
      const color = ev.forma === "onda" ? 0xffe08a : 0xb5e3a1;
      const opacidad = ev.forma === "onda" ? 0.85 : 0.45;
      const material = materialEfecto(color, opacidad);
      const anillo = new THREE.Mesh(geo.anillo, material);
      anillo.rotation.x = -Math.PI / 2;
      anillo.position.set(ev.x, 0.08, ev.z);
      agregar(anillo, material, ev.forma === "onda" ? 0.35 : 0.5, opacidad, (f) => {
        anillo.scale.setScalar(0.4 + f * ev.alcance);
        // Va pegado al animalito mientras crece
        const quien = seguir && seguir();
        if (quien) anillo.position.set(quien.dibX ?? quien.x, 0.08, quien.dibZ ?? quien.z);
      });
    }
  }
}
