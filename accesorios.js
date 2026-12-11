// accesorios.js
// Accesorios de adorno para los animalitos: se compran con huellitas doradas y sirven para todos.
// Se puede tener puesto uno de cada parte: cabeza, cara, cuello y espalda.
// Todos los animalitos tienen la misma base (cabeza y cuerpo redondos del mismo tamaño),
// así que cada accesorio se pone en el mismo sitio en cualquiera de ellos.

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { toon, pieza, esfera, figura, mat, juntarQuietas } from "./personajes.js";

export const PARTES = { cabeza: "Cabeza", cara: "Cara", cuello: "Cuello", espalda: "Espalda" };

export const ACCESORIOS = {
  fiesta:    { nombre: "Gorrito de fiesta",  parte: "cabeza",  precio: 20 },
  corona:    { nombre: "Corona",             parte: "cabeza",  precio: 40 },
  vaquero:   { nombre: "Sombrero vaquero",   parte: "cabeza",  precio: 30 },
  monito:    { nombre: "Moñito",             parte: "cabeza",  precio: 20 },
  gafasSol:  { nombre: "Gafas de sol",       parte: "cara",    precio: 25 },
  gafasNerd: { nombre: "Gafas redondas",     parte: "cara",    precio: 20 },
  antifaz:   { nombre: "Antifaz",            parte: "cara",    precio: 25 },
  bufanda:   { nombre: "Bufanda",            parte: "cuello",  precio: 20 },
  panoleta:  { nombre: "Pañoleta",           parte: "cuello",  precio: 20 },
  flores:    { nombre: "Collar de flores",   parte: "cuello",  precio: 30 },
  morral:    { nombre: "Morralito",          parte: "espalda", precio: 25 },
  capa:      { nombre: "Capa de superhéroe", parte: "espalda", precio: 35 },
  alitas:    { nombre: "Alitas",             parte: "espalda", precio: 40 }
};

const color = {
  rosado: toon(0xff7eb6, true),
  amarillo: toon(0xffd54f, true),
  oro: toon(0xf2c14e, true),
  rojo: toon(0xe53935, true),
  azul: toon(0x3d8fe0, true),
  cafe: toon(0x8a5a32, true),
  cafeOscuro: toon(0x5a3a22),
  negro: toon(0x2b2b2b, true),
  blanco: toon(0xfafafa, true),
  naranja: toon(0xff9a3c, true),
  verde: toon(0x5cc26b, true),
  vidrio: new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.35, depthWrite: false })
};

// Cada función arma el accesorio en el sitio que le toca:
// los de cabeza y cara van en la cabeza (arriba de la cabeza es y = 0.6, la cara es z = 0.62),
// los de cuello y espalda van en el cuerpo (el cuello está en y = 1.2).
const armar = {
  fiesta() {
    const g = new THREE.Group();
    g.add(pieza(figura(THREE.ConeGeometry, 0.2, 0.45, 20), color.rosado, 0, 0.22, 0, 1, 1, 1, true));
    for (const y of [0.08, 0.22]) g.add(pieza(figura(THREE.TorusGeometry, 0.17 - y * 0.5, 0.025, 6, 20), color.amarillo, 0, y, 0).rotateX(Math.PI / 2));
    g.add(esfera(0.07, color.blanco, 0, 0.47, 0, 1, 1, 1, true));
    g.position.set(0.12, 0.55, 0);
    g.rotation.z = -0.25;
    return g;
  },
  corona() {
    const g = new THREE.Group();
    g.add(pieza(figura(THREE.CylinderGeometry, 0.26, 0.26, 0.14, 24, 1, true), color.oro, 0, 0, 0, 1, 1, 1, true));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(pieza(figura(THREE.ConeGeometry, 0.06, 0.14, 8), color.oro, Math.sin(a) * 0.24, 0.13, Math.cos(a) * 0.24, 1, 1, 1, true));
    }
    g.add(esfera(0.05, color.rojo, 0, 0, 0.27, 1, 1, 0.6));
    g.position.set(0, 0.66, 0); // más arriba para que no se hunda en la cabeza
    g.scale.setScalar(1.15);
    return g;
  },
  vaquero() {
    const g = new THREE.Group();
    g.add(pieza(figura(THREE.CylinderGeometry, 0.52, 0.52, 0.04, 28), color.cafe, 0, 0, 0, 1, 1, 0.85, true));
    g.add(pieza(figura(THREE.CylinderGeometry, 0.25, 0.3, 0.28, 24), color.cafe, 0, 0.15, 0, 1, 1, 0.9, true));
    g.add(pieza(figura(THREE.CylinderGeometry, 0.305, 0.305, 0.06, 24), color.cafeOscuro, 0, 0.05, 0, 1, 1, 0.9));
    g.position.set(0, 0.56, 0);
    g.rotation.set(-0.12, 0, 0.1);
    return g;
  },
  monito() {
    // Dos lazos grandes y un nudito, encima de la cabeza hacia un lado (bien por fuera, para que se vea)
    const g = new THREE.Group();
    for (const lado of [-1, 1]) {
      const lazo = esfera(0.17, color.rosado, 0.18 * lado, 0, 0, 1.25, 0.85, 0.55, true);
      lazo.rotation.z = 0.35 * lado; // las puntas un poquito hacia arriba
      g.add(lazo);
    }
    g.add(esfera(0.085, color.rosado, 0, 0, 0.06, 1, 1, 0.8, true));
    g.position.set(0.27, 0.6, 0.2);
    g.rotation.set(-0.2, 0.35, -0.45);
    return g;
  },
  gafasSol() {
    const g = new THREE.Group();
    for (const lado of [-1, 1]) {
      const lente = pieza(figura(THREE.CylinderGeometry, 0.15, 0.15, 0.03, 20), color.negro, 0.25 * lado, 0.05, 0.66, 1.15, 1, 0.9, true);
      lente.rotation.x = Math.PI / 2;
      g.add(lente);
      g.add(esfera(0.03, mat.brillo, 0.25 * lado - 0.05, 0.1, 0.69, 1, 1, 0.4)); // brillito
      const pata = pieza(figura(THREE.BoxGeometry, 0.03, 0.03, 0.4), color.negro, 0.42 * lado, 0.07, 0.45);
      pata.rotation.y = -0.35 * lado;
      g.add(pata);
    }
    g.add(pieza(figura(THREE.BoxGeometry, 0.14, 0.03, 0.03), color.negro, 0, 0.09, 0.68));
    return g;
  },
  gafasNerd() {
    const g = new THREE.Group();
    for (const lado of [-1, 1]) {
      g.add(pieza(figura(THREE.TorusGeometry, 0.14, 0.022, 8, 24), color.cafeOscuro, 0.25 * lado, 0.05, 0.67, 1, 1, 1, true));
      g.add(pieza(figura(THREE.CircleGeometry, 0.13, 20), color.vidrio, 0.25 * lado, 0.05, 0.672));
      const pata = pieza(figura(THREE.BoxGeometry, 0.025, 0.025, 0.4), color.cafeOscuro, 0.42 * lado, 0.07, 0.46);
      pata.rotation.y = -0.35 * lado;
      g.add(pata);
    }
    g.add(pieza(figura(THREE.TorusGeometry, 0.05, 0.02, 6, 12, Math.PI), color.cafeOscuro, 0, 0.07, 0.68));
    return g;
  },
  antifaz() {
    const g = new THREE.Group();
    // Dos aros gruesos alrededor de los ojos y una cinta que le da la vuelta a la cabeza
    for (const lado of [-1, 1]) {
      g.add(pieza(figura(THREE.TorusGeometry, 0.14, 0.055, 8, 24), color.negro, 0.25 * lado, 0.05, 0.64, 1.1, 1, 1, true));
    }
    g.add(pieza(figura(THREE.TorusGeometry, 0.66, 0.045, 8, 48), color.negro, 0, 0.07, 0, 1.13, 1, 1.02).rotateX(Math.PI / 2));
    return g;
  },
  bufanda() {
    const g = new THREE.Group();
    g.add(pieza(figura(THREE.TorusGeometry, 0.48, 0.12, 10, 28), color.rojo, 0, 0, 0, 1, 1, 0.9, true).rotateX(Math.PI / 2));
    // La colita cuelga hacia un lado, por fuera del cuerpo y de los bracitos, con dos rayas blancas
    const colita = new THREE.Group();
    colita.add(pieza(figura(THREE.BoxGeometry, 0.27, 0.6, 0.1), color.rojo, 0, -0.3, 0, 1, 1, 1, true));
    for (const y of [-0.38, -0.52]) colita.add(pieza(figura(THREE.BoxGeometry, 0.275, 0.06, 0.105), color.blanco, 0, y, 0));
    colita.position.set(0.46, 0, 0.26);
    colita.rotation.set(0.3, -0.7, 0.6); // pegada a la bufanda y abierta hacia afuera
    g.add(colita);
    g.position.y = 1.22;
    return g;
  },
  panoleta() {
    const g = new THREE.Group();
    const triangulo = pieza(figura(THREE.ConeGeometry, 0.3, 0.42, 3), color.azul, 0, -0.12, 0.46, 1, 1, 0.25, true);
    triangulo.rotation.set(Math.PI, Math.PI / 6, 0); // la punta hacia abajo
    g.add(triangulo);
    g.add(pieza(figura(THREE.TorusGeometry, 0.47, 0.05, 8, 28), color.azul, 0, 0.06, 0, 1, 1, 0.9, true).rotateX(Math.PI / 2));
    g.position.y = 1.18;
    return g;
  },
  flores() {
    const g = new THREE.Group();
    const colores = [color.rosado, color.amarillo, color.naranja, color.blanco];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.add(esfera(0.12, colores[i % 4], Math.sin(a) * 0.54, 0, Math.cos(a) * 0.5, 1, 0.8, 1, true));
    }
    g.position.y = 1.16; // un poquito más abajo para que la barbilla no las tape
    return g;
  },
  morral() {
    const g = new THREE.Group();
    g.add(pieza(figura(THREE.BoxGeometry, 0.5, 0.5, 0.24), color.naranja, 0, 0, 0, 1, 1, 1, true));
    g.add(pieza(figura(THREE.BoxGeometry, 0.36, 0.2, 0.08), color.verde, 0, -0.1, -0.15, 1, 1, 1, true));
    for (const lado of [-1, 1]) {
      const correa = pieza(figura(THREE.TorusGeometry, 0.3, 0.03, 6, 16, Math.PI), color.verde, 0.17 * lado, 0.12, 0.25);
      correa.rotation.y = Math.PI / 2;
      g.add(correa);
    }
    g.position.set(0, 0.85, -0.66);
    return g;
  },
  capa() {
    const g = new THREE.Group();
    // Un pedazo de cilindro abierto: cuelga detrás, del cuello hasta abajo
    const tela = new THREE.Mesh(figura(THREE.CylinderGeometry, 0.62, 0.85, 1.05, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8),
      new THREE.MeshToonMaterial({ color: 0xe53935, side: THREE.DoubleSide }));
    tela.position.y = -0.5;
    g.add(tela);
    g.add(pieza(figura(THREE.TorusGeometry, 0.47, 0.04, 8, 28), color.rojo, 0, 0, 0, 1, 1, 0.9).rotateX(Math.PI / 2));
    g.add(esfera(0.06, color.oro, 0, 0, 0.44, 1, 1, 0.6, true)); // broche
    g.position.y = 1.25;
    return g;
  },
  alitas() {
    const g = new THREE.Group();
    for (const lado of [-1, 1]) {
      const ala = esfera(0.28, color.blanco, 0.32 * lado, 0.05, -0.12, 1.3, 0.8, 0.25, true);
      ala.rotation.set(0.3, 0.5 * lado, 0.4 * lado);
      g.add(ala);
    }
    g.position.set(0, 1.0, -0.55);
    return g;
  }
};

// Cada accesorio se arma una sola vez; después se usan copias que comparten las mismas figuras
// (así probarse accesorios en la tienda, una y otra vez, no gasta memoria)
const plantillas = {};
function copiaDe(id) {
  if (!plantillas[id]) {
    plantillas[id] = armar[id]();
    juntarQuietas(plantillas[id], [], "accesorio-" + id); // menos piezas que dibujar
  }
  return plantillas[id].clone();
}

// Le pone a un personaje los accesorios de "puestos" ({ cabeza: "corona", cara: null, ... })
// y le quita los que tenía antes
export function ponerAccesorios(p, puestos) {
  for (const viejo of p.accesorios || []) viejo.removeFromParent();
  p.accesorios = [];
  for (const parte in PARTES) {
    const id = puestos && puestos[parte];
    if (!id || !armar[id]) continue;
    const accesorio = copiaDe(id);
    const donde = parte === "cabeza" || parte === "cara" ? p.cabeza : p.cuerpo;
    donde.add(accesorio);
    p.accesorios.push(accesorio);
  }
}
