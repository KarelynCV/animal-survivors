// personajes.js
// Aquí viven los 8 animalitos (y los enemigos) en 3D: materiales, figuras y animaciones.
// No sabe nada de las reglas del juego; solo cómo se ven y cómo se mueven.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ===== Materiales estilo caricatura =====
// El "gradientMap" hace que la sombra sea por bloques, como en dibujos animados
function crearGradiente(valores) {
  const textura = new THREE.DataTexture(new Uint8Array(valores), valores.length, 1, THREE.RedFormat);
  textura.minFilter = THREE.NearestFilter;
  textura.magFilter = THREE.NearestFilter;
  textura.needsUpdate = true;
  return textura;
}
const gradiente = crearGradiente([110, 190, 255]);
const gradienteSuave = crearGradiente([238, 255, 255]); // para pelajes claros
const gradienteDino = crearGradiente([170, 220, 255]);  // sombreado más marcado para el dinosaurio

function toon(color, suave = false) {
  return new THREE.MeshToonMaterial({ color: color, gradientMap: suave ? gradienteSuave : gradiente });
}

const mat = {
  blanco: toon(0xfafafa, true),
  negro: toon(0x2b2b2b),
  manchaGris: toon(0x3c3c48),
  ojoNegro: toon(0x111111),
  rosado: toon(0xff9eb5, true),
  rojo: toon(0xe53935),
  verde: toon(0x7cc35a),
  verdeClaro: toon(0xa5dc7e),
  hoja: toon(0x5aa845),
  naranja: toon(0xffa64d, true),
  rayas: toon(0xe0702a, true),
  azul: toon(0x3aa0ff, true),
  dorado: toon(0xf2c14e),
  doradoOscuro: toon(0xc9962e),
  brillo: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  naranjaPico: toon(0xffa726, true),
  plumaje: toon(0x3d4452),
  bordePlano: new THREE.MeshBasicMaterial({ color: 0x222222, side: THREE.BackSide }),
  cafe: toon(0xb07a4f, true),
  cafeOscuro: toon(0x7a4e2f, true),
  cafeClaro: toon(0xc89a70, true),
  nariz: toon(0x3a2418, true),
  gris: toon(0x8e8e99, true),
  grisOscuro: toon(0x4a4a55),
  metal: toon(0xaab4be, true),
  metalOscuro: toon(0x7d8792),
  grisPug: toon(0xdba86b, true),
  orejaPug: toon(0x2f2a28, true),
  antifazPug: toon(0x3a302c, true),
  amarillo: toon(0xffdd55, true),
  verdeDino: new THREE.MeshToonMaterial({ color: 0x6cc070, gradientMap: gradienteDino }),
  placa: toon(0xff9b4a, true),
  bazuca: toon(0x4f6b8a),
  franja: toon(0xffd54f, true),
  narizPug: toon(0x2a2626, true),
  ojoCafe: toon(0x3b2418),
  lengua: toon(0xff7a9a, true),
  manzana: toon(0xe53935, true),
  tallo: toon(0x6b4226)
};

// Contorno negro del mismo grosor en todas las piezas, grandes o pequeñas:
// infla cada figura un poquito "hacia afuera" y la pinta negra por detrás
const contorno = new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    grosor: { value: 0.022 },
    color: { value: new THREE.Color(0x222222) }
  }]),
  vertexShader: `
    #include <fog_pars_vertex>
    uniform float grosor;
    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vec3 normalVista = normalize(normalMatrix * normal);
      mvPosition.xyz += normalVista * grosor;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    #include <fog_pars_fragment>
    uniform vec3 color;
    void main() {
      gl_FragColor = vec4(color, 1.0);
      #include <fog_fragment>
    }`,
  side: THREE.BackSide,
  fog: true
});

// Dibuja rayas planas en un lienzo para usarlo como "piel" de una figura.
// En una esfera: x del lienzo = vuelta alrededor (0 izquierda, 128 frente, 256 derecha, 384 atrás)
// y del lienzo = de arriba (0) hacia abajo (256)
function pielPintada(dibujar, ancho = 512, alto = 256, suave = true) {
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  dibujar(lienzo.getContext("2d"));
  const textura = new THREE.CanvasTexture(lienzo);
  textura.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshToonMaterial({ map: textura, gradientMap: suave ? gradienteSuave : gradienteDino });
}

function pielRayada(rayas) {
  return pielPintada((c) => {
    c.fillStyle = "#ffa64d";
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = "#e57a32";
    c.lineCap = "round";
    for (const [x1, y1, x2, y2, grosor] of rayas) {
      c.lineWidth = grosor;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }
  });
}

// Oreja plana en forma de triángulo con las puntas redondeadas (como una galleta)
function orejaPlana(ancho, alto, redondeo, grosor) {
  const a = ancho / 2, r = redondeo;
  const forma = new THREE.Shape();
  forma.moveTo(-a + r, 0);
  forma.lineTo(a - r, 0);
  forma.quadraticCurveTo(a, 0, a - r * 0.6, r * 0.9);
  forma.lineTo(r * 0.6, alto - r * 0.9);
  forma.quadraticCurveTo(0, alto, -r * 0.6, alto - r * 0.9);
  forma.lineTo(-a + r * 0.6, r * 0.9);
  forma.quadraticCurveTo(-a, 0, -a + r, 0);
  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: grosor, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 4, curveSegments: 12
  });
  geo.center();
  return geo;
}

// Dibuja una elipse rellena en el lienzo
function elipse(c, x, y, rx, ry) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
}

// Pone una figura en su sitio; si "borde" es true le agrega contorno negro
function pieza(geometria, material, x, y, z, sx = 1, sy = 1, sz = 1, borde = false) {
  const malla = new THREE.Mesh(geometria, material);
  malla.position.set(x, y, z);
  malla.scale.set(sx, sy, sz);
  malla.castShadow = true;
  if (borde) {
    malla.add(new THREE.Mesh(geometria, contorno));
  }
  return malla;
}

// Las figuras iguales se crean una sola vez y se reutilizan (así no se llena la memoria
// cuando salen muchos enemigos iguales)
const figuras = new Map();
function figura(Clase, ...medidas) {
  const clave = Clase.name + medidas.join(",");
  if (!figuras.has(clave)) figuras.set(clave, new Clase(...medidas));
  return figuras.get(clave);
}

// Junta varias figuras (ya puestas en su sitio) en una sola
export function juntarFiguras(figuras) {
  let totalPuntos = 0;
  let totalIndices = 0;
  for (const f of figuras) {
    totalPuntos += f.attributes.position.count;
    totalIndices += f.index ? f.index.count : f.attributes.position.count;
  }
  const posiciones = new Float32Array(totalPuntos * 3);
  const normales = new Float32Array(totalPuntos * 3);
  const uvs = new Float32Array(totalPuntos * 2);
  const indices = new Uint32Array(totalIndices);
  let punto = 0;
  let indice = 0;
  for (const f of figuras) {
    const cuantos = f.attributes.position.count;
    posiciones.set(f.attributes.position.array, punto * 3);
    normales.set(f.attributes.normal.array, punto * 3);
    if (f.attributes.uv) uvs.set(f.attributes.uv.array, punto * 2);
    if (f.index) {
      for (let i = 0; i < f.index.count; i++) indices[indice++] = f.index.array[i] + punto;
    } else {
      for (let i = 0; i < cuantos; i++) indices[indice++] = i + punto;
    }
    punto += cuantos;
  }
  const junta = new THREE.BufferGeometry();
  junta.setAttribute("position", new THREE.BufferAttribute(posiciones, 3));
  junta.setAttribute("normal", new THREE.BufferAttribute(normales, 3));
  junta.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  junta.setIndex(new THREE.BufferAttribute(indices, 1));
  junta.computeBoundingSphere();
  return junta;
}

// Junta las piezas que no se mueven de un grupo: una sola figura por cada material.
// Así un enemigo se dibuja con pocas figuras y no con veinte. "seMueven" son las partes
// que tienen animación propia (patas, alas, cola...): esas se dejan aparte.
// "clave" sirve para hacerlo una sola vez por tipo de enemigo y reutilizar las figuras.
const piezasJuntas = new Map();
export function juntarQuietas(grupo, seMueven = [], clave = null) {
  const piezas = [];
  grupo.traverse((pieza) => {
    if (!pieza.isMesh) return;
    for (let o = pieza; o && o !== grupo; o = o.parent) if (seMueven.includes(o)) return;
    piezas.push(pieza);
  });
  if (piezas.length < 2) return;
  let juntas = clave ? piezasJuntas.get(clave) : null;
  if (!juntas) {
    grupo.updateMatrixWorld(true);
    const inversa = new THREE.Matrix4().copy(grupo.matrixWorld).invert();
    const porMaterial = new Map();
    for (const pieza of piezas) {
      if (!porMaterial.has(pieza.material)) porMaterial.set(pieza.material, []);
      const enElGrupo = new THREE.Matrix4().multiplyMatrices(inversa, pieza.matrixWorld);
      porMaterial.get(pieza.material).push(pieza.geometry.clone().applyMatrix4(enElGrupo));
    }
    juntas = [...porMaterial].map(([material, figuras]) => ({ material, figura: juntarFiguras(figuras) }));
    if (clave) piezasJuntas.set(clave, juntas);
  }
  for (const pieza of piezas) pieza.removeFromParent();
  for (const { material, figura } of juntas) {
    const malla = new THREE.Mesh(figura, material);
    malla.castShadow = material !== contorno; // el contorno nunca hace sombra
    grupo.add(malla);
  }
}

function esfera(radio, material, x, y, z, sx = 1, sy = 1, sz = 1, borde = false) {
  return pieza(figura(THREE.SphereGeometry, radio, 32, 20), material, x, y, z, sx, sy, sz, borde);
}
// Esfera con menos caras, para los enemigos que salen de a muchos
function esferaBaja(radio, material, x, y, z, sx = 1, sy = 1, sz = 1, borde = false) {
  return pieza(figura(THREE.SphereGeometry, radio, 14, 10), material, x, y, z, sx, sy, sz, borde);
}

// Brazo o pierna que cuelga de un "pivote" para poder moverlo.
// Si se pasa "punta", le pone una patita de otro color al final.
function extremidad(padre, x, y, z, radio, sx, sy, sz, bajar, material, punta = null) {
  const pivote = new THREE.Group();
  pivote.position.set(x, y, z);
  pivote.add(esfera(radio, material, 0, -bajar, 0, sx, sy, sz, true));
  if (punta) pivote.add(esfera(radio * 0.75, punta, 0, -bajar - radio * sy * 0.6, 0, 1, 0.8, 1, true));
  padre.add(pivote);
  return pivote;
}

// Base común de todos los personajes: cuerpo y cabeza del mismo tamaño
// "flaco" va de 0 a 1: hace el cuerpo y la cabeza más angostos
function crearBase(matCuerpo, matCabeza, flaco = 0) {
  const raiz = new THREE.Group();     // se mueve por el mundo
  const cuerpo = new THREE.Group();   // se estira y rebota (animaciones)
  raiz.add(cuerpo);
  const anchoCuerpo = 1.1 - 0.3 * flaco;
  cuerpo.add(esfera(0.66, matCuerpo, 0, 0.72, 0, anchoCuerpo, 0.95 + 0.1 * flaco, 1 - 0.2 * flaco, true));

  const cabeza = new THREE.Group();
  cabeza.position.y = 1.75 + 0.06 * flaco;
  cabeza.scale.setScalar(1.06);
  cuerpo.add(cabeza);
  cabeza.add(esfera(0.66, matCabeza, 0, 0, 0, 1.12 - 0.1 * flaco, 0.95, 1, true));

  return { raiz, cuerpo, cabeza, ojos: [], cola: null, abraza: false };
}

// ===== El panda =====
function crearPanda() {
  const p = crearBase(mat.blanco, mat.blanco);
  const { cuerpo, cabeza } = p;

  cuerpo.add(esfera(0.13, mat.negro, 0, 0.5, -0.66)); // cola

  // Franja negra en los hombros, como un saquito
  const franja = new THREE.Mesh(new THREE.SphereGeometry(0.66, 40, 24, 0, Math.PI * 2, 0.4, 0.75), mat.negro);
  franja.position.y = 0.72;
  franja.scale.set(1.1 * 1.025, 0.95 * 1.025, 1.025);
  cuerpo.add(franja);

  // Mechoncito y orejas
  cabeza.add(esfera(0.1, mat.blanco, -0.04, 0.63, 0.12, 1, 1.3, 1));
  cabeza.add(esfera(0.08, mat.blanco, 0.08, 0.62, 0.1, 1, 1.2, 1));
  cabeza.add(esfera(0.22, mat.negro, -0.52, 0.5, -0.05, 1, 1, 0.7, true));
  cabeza.add(esfera(0.22, mat.negro, 0.52, 0.5, -0.05, 1, 1, 0.7, true));

  // Manchas, ojos con dos brillitos y cachetes (izquierdo = -1, derecho = 1)
  for (const lado of [-1, 1]) {
    const mancha = esfera(0.18, mat.manchaGris, 0.27 * lado, 0, 0.6, 1.1, 1.4, 0.5);
    mancha.rotation.z = 0.4 * lado;
    cabeza.add(mancha);

    const ojo = new THREE.Group();
    ojo.position.set(0.27 * lado, 0.02, 0);
    ojo.add(esfera(0.12, mat.brillo, 0, 0, 0.62, 1, 1.15, 0.5));
    ojo.add(esfera(0.1, mat.ojoNegro, 0, -0.005, 0.645, 1, 1.15, 0.5));
    ojo.add(esfera(0.035, mat.brillo, -0.03, 0.045, 0.69));
    ojo.add(esfera(0.017, mat.brillo, 0.035, -0.045, 0.69));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.1, mat.rosado, 0.45 * lado, -0.15, 0.5, 1, 0.6, 0.3);
    cachete.rotation.y = 0.7 * lado;
    cabeza.add(cachete);
  }

  // Nariz y boquita en forma de "w", como la de sus amigos
  cabeza.add(esfera(0.07, mat.negro, 0, -0.12, 0.64, 1.3, 0.8, 0.8));
  const arcoBoca = new THREE.TorusGeometry(0.035, 0.011, 8, 16, Math.PI);
  for (const lado of [-1, 1]) {
    const boca = pieza(arcoBoca, mat.ojoNegro, 0.035 * lado, -0.21, 0.63);
    boca.rotation.z = Math.PI;
    cabeza.add(boca);
  }

  p.brazoIzq = extremidad(cuerpo, -0.55, 1.05, 0.4, 0.19, 0.85, 1.35, 0.85, 0.24, mat.negro);
  p.brazoDer = extremidad(cuerpo, 0.55, 1.05, 0.4, 0.19, 0.85, 1.35, 0.85, 0.24, mat.negro);
  p.piernaIzq = extremidad(cuerpo, -0.32, 0.38, 0.12, 0.24, 1, 0.8, 1.15, 0.14, mat.negro);
  p.piernaDer = extremidad(cuerpo, 0.32, 0.38, 0.12, 0.24, 1, 0.8, 1.15, 0.14, mat.negro);

  // Brazos hacia adelante, abrazando el bambú
  p.abraza = true;
  p.brazoIzq.rotation.set(-1.2, 0, 0.5);
  p.brazoDer.rotation.set(-1.2, 0, -0.2);

  // Bambú con nudos y hojitas
  const bambu = new THREE.Group();
  const tramo = new THREE.CylinderGeometry(0.075, 0.075, 0.55, 12);
  const nudo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12);
  for (let i = 0; i < 3; i++) {
    bambu.add(pieza(tramo, mat.verde, 0, i * 0.58, 0, 1, 1, 1, true));
    bambu.add(pieza(nudo, mat.verdeClaro, 0, i * 0.58 + 0.29, 0));
  }
  const hojaGeo = new THREE.SphereGeometry(0.2, 16, 10);
  for (const [x, y, giro] of [[0.18, 1.35, 0.9], [-0.15, 1.2, -0.8], [0.2, 1.0, 0.5]]) {
    const h = pieza(hojaGeo, mat.hoja, x, y, 0, 1.2, 0.35, 0.12, true);
    h.rotation.z = giro;
    bambu.add(h);
  }
  bambu.position.set(0.28, 0.45, 0.72);
  bambu.rotation.z = -0.3;
  cuerpo.add(bambu);

  p.velocidad = 4;
  p.salto = 7;
  return p;
}

// ===== El gato =====
function crearGato() {
  const pielCabeza = pielRayada([
    [114, 22, 110, 62, 12], [128, 18, 128, 66, 12], [142, 22, 146, 62, 12],   // frente
    [350, 10, 344, 80, 16], [384, 8, 384, 90, 16], [418, 10, 424, 80, 16],    // nuca
    [0, 118, 34, 112, 12], [0, 142, 30, 142, 12], [512, 118, 478, 112, 12], [512, 142, 482, 142, 12], // lado izq.
    [222, 112, 256, 118, 12], [226, 142, 256, 142, 12], [256, 118, 290, 112, 12], [256, 142, 286, 142, 12] // lado der.
  ]);
  const pielCuerpo = pielRayada([
    [300, 70, 468, 70, 18], [290, 105, 478, 105, 18], [300, 140, 468, 140, 18],
    [20, 90, 60, 95, 14], [196, 95, 236, 90, 14]
  ]);
  const p = crearBase(pielCuerpo, pielCabeza, 1);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.85); // más pequeño que el panda

  // Pechito blanco
  cuerpo.add(esfera(0.3, mat.blanco, 0, 0.75, 0.45, 1, 1.15, 0.45));

  // Orejas planas y gorditas, como una galleta en forma de triángulo, con interior rosado
  const orejaGeo = orejaPlana(0.5, 0.36, 0.15, 0.07);
  const orejaDentro = orejaPlana(0.28, 0.2, 0.08, 0.02);
  for (const lado of [-1, 1]) {
    const oreja = new THREE.Group();
    oreja.position.set(0.4 * lado, 0.53, -0.05);
    oreja.rotation.set(-0.15, 0.25 * lado, -0.32 * lado);
    const fuera = new THREE.Mesh(orejaGeo, mat.naranja);
    fuera.castShadow = true;
    const borde = new THREE.Mesh(orejaGeo, mat.bordePlano);
    borde.scale.setScalar(1.1);
    fuera.add(borde);
    oreja.add(fuera);
    oreja.add(pieza(orejaDentro, mat.rosado, 0, -0.03, 0.08));
    cabeza.add(oreja);
  }

  // Ojos azules, grandes, redondos y bien abiertos
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.25 * lado, 0.0, 0);
    ojo.add(esfera(0.11, mat.azul, 0, 0, 0.6, 1, 1.12, 0.5));
    ojo.add(esfera(0.07, mat.ojoNegro, 0, -0.005, 0.63, 1, 1.12, 0.45));
    ojo.add(esfera(0.036, mat.brillo, -0.035, 0.045, 0.665));
    ojo.add(esfera(0.017, mat.brillo, 0.035, -0.045, 0.665));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.09, mat.rosado, 0.42 * lado, -0.17, 0.48, 1, 0.6, 0.3);
    cachete.rotation.y = 0.7 * lado;
    cabeza.add(cachete);
  }

  // Hocico blanco, nariz rosada y boquita en forma de "w"
  cabeza.add(esfera(0.18, mat.blanco, 0, -0.2, 0.52, 1.5, 0.95, 0.7));
  cabeza.add(esfera(0.045, mat.rosado, 0, -0.12, 0.645, 1.3, 0.8, 0.8));
  const arco = new THREE.TorusGeometry(0.035, 0.011, 8, 16, Math.PI);
  for (const lado of [-1, 1]) {
    const boca = pieza(arco, mat.ojoNegro, 0.035 * lado, -0.18, 0.64);
    boca.rotation.z = Math.PI;
    cabeza.add(boca);
  }

  // Bigotes
  const bigoteGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.32, 6);
  for (const lado of [-1, 1]) {
    for (const giro of [-0.15, 0.1]) {
      const bigote = pieza(bigoteGeo, mat.ojoNegro, 0.38 * lado, -0.2 + giro * 0.3, 0.5);
      bigote.rotation.z = Math.PI / 2 + giro * lado;
      bigote.rotation.y = -0.4 * lado;
      cabeza.add(bigote);
    }
  }

  // Collar rojo con cascabel dorado (le da el súper salto)
  const collar = pieza(new THREE.TorusGeometry(0.4, 0.055, 12, 40), mat.rojo, 0, 1.22, 0.02, 1, 1, 1, true);
  collar.rotation.x = Math.PI / 2;
  cuerpo.add(collar);
  const cascabel = new THREE.Group();
  cascabel.position.set(0, 1.08, 0.46);
  // Argolla que lo cuelga del collar
  cascabel.add(pieza(new THREE.TorusGeometry(0.04, 0.014, 8, 16), mat.dorado, 0, 0.14, 0, 1, 1, 1, true));
  // Bola dorada con su franja en la mitad
  cascabel.add(esfera(0.12, mat.dorado, 0, 0, 0, 1, 1, 1, true));
  const franjaCascabel = pieza(new THREE.TorusGeometry(0.12, 0.014, 8, 32), mat.doradoOscuro, 0, 0.01, 0);
  franjaCascabel.rotation.x = Math.PI / 2;
  cascabel.add(franjaCascabel);
  // Ranura de abajo con su huequito
  cascabel.add(pieza(new THREE.BoxGeometry(0.15, 0.018, 0.05), mat.ojoNegro, 0, -0.065, 0.085));
  cascabel.add(esfera(0.022, mat.ojoNegro, 0, -0.03, 0.11));
  // Brillito
  cascabel.add(esfera(0.03, mat.brillo, -0.05, 0.05, 0.09));
  cuerpo.add(cascabel);
  p.cascabel = cascabel;

  // Brazos y piernas naranjas con patitas blancas
  p.brazoIzq = extremidad(cuerpo, -0.46, 1.0, 0.1, 0.15, 0.85, 1.3, 0.85, 0.2, mat.naranja, mat.blanco);
  p.brazoDer = extremidad(cuerpo, 0.46, 1.0, 0.1, 0.15, 0.85, 1.3, 0.85, 0.2, mat.naranja, mat.blanco);
  p.piernaIzq = extremidad(cuerpo, -0.25, 0.36, 0.1, 0.19, 1, 0.85, 1.15, 0.12, mat.naranja, mat.blanco);
  p.piernaDer = extremidad(cuerpo, 0.25, 0.36, 0.1, 0.19, 1, 0.85, 1.15, 0.12, mat.naranja, mat.blanco);
  p.brazoIzq.rotation.z = -0.15;
  p.brazoDer.rotation.z = 0.15;

  // Cola larga y curva con anillos pintados; se mueve desde su base
  const lienzo = document.createElement("canvas");
  lienzo.width = 256;
  lienzo.height = 32;
  const c = lienzo.getContext("2d");
  c.fillStyle = "#ffa64d";
  c.fillRect(0, 0, 256, 32);
  c.fillStyle = "#e57a32";
  for (let x = 40; x < 256; x += 50) c.fillRect(x, 0, 16, 32);
  const texCola = new THREE.CanvasTexture(lienzo);
  texCola.colorSpace = THREE.SRGBColorSpace;

  const cola = new THREE.Group();
  cola.position.set(0, 0.45, -0.45);
  const curva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -0.35),
    new THREE.Vector3(0, 0.35, -0.6),
    new THREE.Vector3(0.1, 0.75, -0.6),
    new THREE.Vector3(0.22, 0.95, -0.45)
  ]);
  const colaMalla = new THREE.Mesh(new THREE.TubeGeometry(curva, 32, 0.07, 12),
    new THREE.MeshToonMaterial({ map: texCola, gradientMap: gradienteSuave }));
  colaMalla.castShadow = true;
  cola.add(colaMalla);
  cola.add(esfera(0.07, mat.naranja, 0.22, 0.95, -0.45));
  cuerpo.add(cola);
  p.cola = cola;

  p.velocidad = 6.5;  // el veloz del grupo
  p.salto = 11;       // súper salto gracias al cascabel
  return p;
}

// ===== El pingüino basquetbolista =====
function crearPinguino() {
  // Cara blanca en forma de corazón, pintada sobre la cabeza
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#3d4452";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fafafa";
    elipse(c, 100, 118, 46, 40);
    elipse(c, 156, 118, 46, 40);
    elipse(c, 128, 158, 72, 44);
  });
  // Barriga blanca
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#3d4452";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fafafa";
    elipse(c, 128, 150, 80, 100);
  });
  const p = crearBase(pielCuerpo, pielCabeza, 0.3);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.92);

  // Ojos negros grandes con brillitos, y cachetes
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.25 * lado, 0.0, 0);
    ojo.add(esfera(0.1, mat.ojoNegro, 0, 0, 0.61, 1, 1.15, 0.5));
    ojo.add(esfera(0.035, mat.brillo, -0.03, 0.045, 0.66));
    ojo.add(esfera(0.017, mat.brillo, 0.035, -0.045, 0.66));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.09, mat.rosado, 0.42 * lado, -0.17, 0.48, 1, 0.6, 0.3);
    cachete.rotation.y = 0.7 * lado;
    cabeza.add(cachete);
  }

  // Pico naranja redondito
  cabeza.add(esfera(0.09, mat.naranjaPico, 0, -0.12, 0.66, 1.3, 0.75, 1.1, true));

  // Aletas (brazos) y patas naranjas
  p.brazoIzq = extremidad(cuerpo, -0.55, 1.05, 0, 0.18, 0.45, 1.6, 0.9, 0.24, mat.plumaje);
  p.brazoDer = extremidad(cuerpo, 0.62, 1.05, 0.05, 0.18, 0.45, 1.6, 0.9, 0.24, mat.plumaje);
  p.piernaIzq = extremidad(cuerpo, -0.25, 0.28, 0.2, 0.2, 1.1, 0.45, 1.4, 0.2, mat.naranjaPico);
  p.piernaDer = extremidad(cuerpo, 0.25, 0.28, 0.2, 0.2, 1.1, 0.45, 1.4, 0.2, mat.naranjaPico);
  p.brazoIzq.rotation.z = -0.5;
  p.brazoDer.rotation.z = 0.75;

  // Balón de básquet en la aleta derecha (le da la puntería)
  const pielBalon = pielPintada((c) => {
    c.fillStyle = "#ee7a2b";
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = "#3a2418";
    c.lineWidth = 6;
    for (const x of [0, 128, 256, 384, 512]) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke();
    }
    c.beginPath(); c.moveTo(0, 128); c.lineTo(512, 128); c.stroke();
  });
  // El balón va al lado del pingüino; en la animación rebota contra el piso
  const balon = pieza(new THREE.SphereGeometry(0.22, 32, 20), pielBalon, 1.0, 0.5, 0.15, 1, 1, 1, true);
  cuerpo.add(balon);
  p.balon = balon;

  p.bamboleo = 0.18; // camina meneándose de lado a lado
  p.velocidad = 5;
  p.salto = 7;
  return p;
}

// ===== La capibara sabia =====
function crearCapibara() {
  // Pancita un poco más clara, pintada plana
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#b07a4f";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#c9976b";
    elipse(c, 128, 160, 70, 80);
  });
  // Cara con el hocico pintado plano, en un café más oscuro
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#b07a4f";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#8a5a3a";
    elipse(c, 128, 160, 38, 58);
  });
  const p = crearBase(pielCuerpo, pielCabeza, 0);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.95);
  // Cabeza ancha y un poco aplanada
  cabeza.children[0].scale.set(1.12, 0.9, 1.0);

  // Orejitas pequeñas, redondas y oscuras
  for (const lado of [-1, 1]) {
    cabeza.add(esfera(0.11, mat.cafeOscuro, 0.4 * lado, 0.47, -0.08, 1, 0.85, 0.6, true));
  }

  // Ojitos chinos tipo Pucca: rayitas delgadas y apenas curvas, y cachetes
  const arcoOjo = new THREE.TorusGeometry(0.1, 0.013, 8, 16, Math.PI * 0.4);
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    const rayita = pieza(arcoOjo, mat.ojoNegro, 0.27 * lado, -0.03, 0.625);
    rayita.rotation.z = Math.PI * 0.3 - 0.12 * lado;
    ojo.add(rayita);
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.085, mat.rosado, 0.42 * lado, -0.08, 0.53, 1, 0.6, 0.3);
    cachete.rotation.y = 0.65 * lado;
    cabeza.add(cachete);
  }

  // Nariz de dos huequitos, una rayita hacia la boca y boquita en forma de "w"
  // Dos huequitos redondos de nariz
  for (const lado of [-1, 1]) {
    cabeza.add(esfera(0.022, mat.nariz, 0.038 * lado, -0.07, 0.648, 1, 1, 0.5));
  }
  cabeza.add(pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), mat.ojoNegro, 0, -0.115, 0.645));
  const arcoBoca = new THREE.TorusGeometry(0.03, 0.01, 8, 16, Math.PI);
  for (const lado of [-1, 1]) {
    const boca = pieza(arcoBoca, mat.ojoNegro, 0.03 * lado, -0.15, 0.64);
    boca.rotation.z = Math.PI;
    cabeza.add(boca);
  }

  // Manzana roja en la cabeza (le da la sabiduría)
  const manzana = new THREE.Group();
  manzana.position.set(0, 0.6, 0);
  manzana.add(esfera(0.18, mat.manzana, 0, 0, 0, 1, 0.9, 1, true));
  manzana.add(esfera(0.04, mat.brillo, -0.08, 0.07, 0.11));
  manzana.add(pieza(new THREE.CylinderGeometry(0.016, 0.02, 0.1, 8), mat.tallo, 0, 0.19, 0, 1, 1, 1, true));
  const hojita = esfera(0.07, mat.hoja, 0.07, 0.2, 0, 1, 0.35, 0.55, true);
  hojita.rotation.z = -0.5;
  manzana.add(hojita);
  cabeza.add(manzana);
  p.manzana = manzana;

  // Brazos y piernas cortitos
  p.brazoIzq = extremidad(cuerpo, -0.66, 0.98, 0.18, 0.16, 0.9, 1.25, 0.9, 0.18, mat.cafeOscuro);
  p.brazoDer = extremidad(cuerpo, 0.66, 0.98, 0.18, 0.16, 0.9, 1.25, 0.9, 0.18, mat.cafeOscuro);
  p.piernaIzq = extremidad(cuerpo, -0.32, 0.36, 0.12, 0.21, 1, 0.8, 1.15, 0.12, mat.cafeOscuro);
  p.piernaDer = extremidad(cuerpo, 0.32, 0.36, 0.12, 0.21, 1, 0.8, 1.15, 0.12, mat.cafeOscuro);
  p.brazoIzq.rotation.z = -0.35;
  p.brazoDer.rotation.z = 0.35;

  p.velocidad = 4;  // tranquila, sin afán
  p.salto = 7;
  return p;
}

// ===== El mapache con su tapa de caneca =====
function crearMapache() {
  // Cara gris con antifaz oscuro, cejas y hocico blancos, todo pintado plano
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#8e8e99";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#f2f2f2";
    elipse(c, 100, 96, 22, 11);
    elipse(c, 156, 96, 22, 11);
    c.fillStyle = "#3a3a44";
    elipse(c, 128, 126, 64, 19);
    elipse(c, 100, 126, 34, 24);
    elipse(c, 156, 126, 34, 24);
    c.fillStyle = "#f2f2f2";
    elipse(c, 128, 172, 46, 30);
  });
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#8e8e99";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#c9c9d1";
    elipse(c, 128, 150, 68, 85);
  });
  const p = crearBase(pielCuerpo, pielCabeza, 0.2);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.9);

  // Orejas planas redondeadas, con el interior oscuro
  const orejaGeo = orejaPlana(0.4, 0.32, 0.13, 0.06);
  const orejaDentro = orejaPlana(0.22, 0.17, 0.07, 0.02);
  for (const lado of [-1, 1]) {
    const oreja = new THREE.Group();
    oreja.position.set(0.42 * lado, 0.5, -0.06);
    oreja.rotation.set(-0.15, 0.25 * lado, -0.4 * lado);
    const fuera = new THREE.Mesh(orejaGeo, mat.gris);
    fuera.castShadow = true;
    const borde = new THREE.Mesh(orejaGeo, mat.bordePlano);
    borde.scale.setScalar(1.1);
    fuera.add(borde);
    oreja.add(fuera);
    oreja.add(pieza(orejaDentro, mat.grisOscuro, 0, -0.03, 0.07));
    cabeza.add(oreja);
  }

  // Ojos con borde blanco para que resalten sobre el antifaz, y cachetes
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.25 * lado, 0.0, 0);
    ojo.add(esfera(0.11, mat.brillo, 0, 0, 0.6, 1, 1.12, 0.5));
    ojo.add(esfera(0.09, mat.ojoNegro, 0, -0.005, 0.62, 1, 1.12, 0.5));
    ojo.add(esfera(0.032, mat.brillo, -0.03, 0.04, 0.665));
    ojo.add(esfera(0.015, mat.brillo, 0.032, -0.042, 0.665));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.08, mat.rosado, 0.42 * lado, -0.18, 0.48, 1, 0.6, 0.3);
    cachete.rotation.y = 0.7 * lado;
    cabeza.add(cachete);
  }

  // Naricita negra y boquita en forma de "w"
  cabeza.add(esfera(0.045, mat.ojoNegro, 0, -0.12, 0.65, 1.4, 0.85, 0.7));
  const arcoBoca = new THREE.TorusGeometry(0.03, 0.01, 8, 16, Math.PI);
  for (const lado of [-1, 1]) {
    const boca = pieza(arcoBoca, mat.ojoNegro, 0.03 * lado, -0.2, 0.62);
    boca.rotation.z = Math.PI;
    cabeza.add(boca);
  }

  // Patitas oscuras
  p.brazoIzq = extremidad(cuerpo, -0.55, 1.0, 0.12, 0.16, 0.85, 1.3, 0.85, 0.2, mat.grisOscuro);
  p.brazoDer = extremidad(cuerpo, 0.55, 1.0, 0.12, 0.16, 0.85, 1.3, 0.85, 0.2, mat.grisOscuro);
  p.piernaIzq = extremidad(cuerpo, -0.28, 0.36, 0.1, 0.2, 1, 0.85, 1.15, 0.12, mat.grisOscuro);
  p.piernaDer = extremidad(cuerpo, 0.28, 0.36, 0.1, 0.2, 1, 0.85, 1.15, 0.12, mat.grisOscuro);
  p.brazoIzq.rotation.z = -0.25;
  p.brazoDer.rotation.z = 0.2;

  // Tapa de caneca en la mano izquierda, como escudo (le da la protección)
  const tapa = new THREE.Group();
  tapa.add(pieza(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 32), mat.metal, 0, 0, 0, 1, 1, 1, true));
  for (const radio of [0.27, 0.17]) {
    const anillo = pieza(new THREE.TorusGeometry(radio, 0.014, 8, 32), mat.metalOscuro, 0, 0.03, 0);
    anillo.rotation.x = Math.PI / 2;
    tapa.add(anillo);
  }
  const manija = pieza(new THREE.TorusGeometry(0.09, 0.022, 8, 16, Math.PI), mat.metalOscuro, 0, 0.03, 0, 1, 1, 1, true);
  manija.rotation.y = Math.PI / 2;
  tapa.add(manija);
  tapa.add(esfera(0.04, mat.brillo, -0.15, 0.035, -0.12, 1, 0.2, 1));
  // La cara de afuera de la tapa mira hacia el frente
  tapa.position.set(-0.05, -0.5, 0.28);
  tapa.rotation.set(Math.PI / 2 - 0.2, 0, 0.25);
  p.brazoIzq.add(tapa);
  p.fijoIzq = -0.55;

  // Cola esponjosa de una sola pieza, con rayas pintadas y la punta oscura
  const pielCola = pielPintada((c) => {
    c.fillStyle = "#8e8e99";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#3a3a44";
    c.fillRect(0, 0, 512, 55);     // punta
    c.fillRect(0, 95, 512, 32);
    c.fillRect(0, 165, 512, 30);
  });
  const cola = new THREE.Group();
  cola.position.set(0, 0.45, -0.5);
  const peluda = esfera(0.22, pielCola, 0, 0.32, -0.28, 1, 2.0, 1, true);
  peluda.rotation.x = -0.75; // hacia atrás y hacia arriba
  cola.add(peluda);
  cuerpo.add(cola);
  p.cola = cola;

  p.velocidad = 5.5;
  p.salto = 7;
  return p;
}

// ===== El pug con su hueso =====
function crearPug() {
  // Cara dorada con antifaz negro en el hocico alrededor de los ojos y hocico café, pintados planos
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#dba86b";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#c48f55";
    elipse(c, 96, 122, 28, 26);
    elipse(c, 160, 122, 28, 26);
    c.fillStyle = "#3a302c";
    elipse(c, 128, 164, 50, 40);
  });
  const p = crearBase(mat.grisPug, pielCabeza, 0);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.85);

  // Orejitas oscuras caídas y redondeadas
  const orejaGeo = orejaPlana(0.4, 0.34, 0.15, 0.04);
  for (const lado of [-1, 1]) {
    const oreja = new THREE.Mesh(orejaGeo, mat.orejaPug);
    oreja.castShadow = true;
    const borde = new THREE.Mesh(orejaGeo, mat.bordePlano);
    borde.scale.setScalar(1.1);
    oreja.add(borde);
    oreja.position.set(0.56 * lado, 0.3, 0.22);
    oreja.rotation.set(-0.2, 0.35 * lado, Math.PI + 0.5 * lado);
    cabeza.add(oreja);
  }

  // Ojos grandes y separados con brillitos, y cachetes
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.3 * lado, 0.05, 0);
    ojo.add(esfera(0.115, mat.ojoNegro, 0, 0, 0.6, 1, 1.08, 0.5));
    ojo.add(esfera(0.042, mat.brillo, -0.035, 0.045, 0.648));
    ojo.add(esfera(0.018, mat.brillo, 0.04, -0.05, 0.648));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.085, mat.rosado, 0.47 * lado, -0.12, 0.44, 1, 0.6, 0.3);
    cachete.rotation.y = 0.75 * lado;
    cabeza.add(cachete);
  }

  // Hocico de pug: dos cachetones negros abultados, naricita arriba y lengüita abajo
  for (const lado of [-1, 1]) {
    cabeza.add(esfera(0.1, mat.antifazPug, 0.085 * lado, -0.19, 0.6, 1.1, 0.85, 0.6, true));
  }
  cabeza.add(esfera(0.06, mat.narizPug, 0, -0.1, 0.645, 1.45, 0.85, 0.7, true));
  cabeza.add(esfera(0.015, mat.brillo, -0.025, -0.085, 0.685));
  cabeza.add(esfera(0.045, mat.lengua, 0, -0.27, 0.6, 1, 1.25, 0.5, true));

  // Collar rojo con un hueso grande colgando (le da el ladrido gigante)
  const collar = pieza(new THREE.TorusGeometry(0.44, 0.055, 12, 40), mat.rojo, 0, 1.2, 0.02, 1, 1, 1, true);
  collar.rotation.x = Math.PI / 2;
  cuerpo.add(collar);
  const hueso = new THREE.Group();
  hueso.add(pieza(new THREE.TorusGeometry(0.035, 0.012, 8, 16), mat.dorado, 0, 0.1, 0, 1, 1, 1, true));
  const palo = pieza(new THREE.CylinderGeometry(0.045, 0.045, 0.3, 12), mat.blanco, 0, 0, 0, 1, 1, 1, true);
  palo.rotation.z = Math.PI / 2;
  hueso.add(palo);
  for (const x of [-0.16, 0.16]) {
    for (const y of [-0.045, 0.045]) {
      hueso.add(esfera(0.06, mat.blanco, x, y, 0, 1, 1, 1, true));
    }
  }
  hueso.position.set(0, 1.1, 0.58);
  hueso.scale.setScalar(0.95);
  cuerpo.add(hueso);
  p.cascabel = hueso; // se balancea igual que el cascabel del gato

  // Patitas
  p.brazoIzq = extremidad(cuerpo, -0.66, 0.98, 0.18, 0.16, 0.85, 1.25, 0.85, 0.2, mat.grisPug);
  p.brazoDer = extremidad(cuerpo, 0.66, 0.98, 0.18, 0.16, 0.85, 1.25, 0.85, 0.2, mat.grisPug);
  p.piernaIzq = extremidad(cuerpo, -0.3, 0.36, 0.1, 0.21, 1, 0.85, 1.15, 0.12, mat.grisPug);
  p.piernaDer = extremidad(cuerpo, 0.3, 0.36, 0.1, 0.21, 1, 0.85, 1.15, 0.12, mat.grisPug);
  p.brazoIzq.rotation.z = -0.35;
  p.brazoDer.rotation.z = 0.35;

  // Colita enroscada
  const cola = new THREE.Group();
  cola.position.set(0, 0.85, -0.66);
  const rizo = pieza(new THREE.TorusGeometry(0.11, 0.05, 10, 24, Math.PI * 1.7), mat.grisPug, 0, 0, 0, 1, 1, 1, true);
  rizo.rotation.y = Math.PI / 2;
  cola.add(rizo);
  cuerpo.add(cola);
  p.cola = cola;

  p.velocidad = 5;
  p.salto = 7;
  return p;
}

// ===== El pato con su flotador =====
function crearPato() {
  // Pancita color crema, pintada plana
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#ffdd55";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fff3c4";
    elipse(c, 128, 140, 70, 80);
  });
  const p = crearBase(pielCuerpo, mat.amarillo, 0.1);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(0.85);

  // Mechón de plumitas en la cabeza
  for (const [x, giro, alto] of [[-0.08, 0.5, 1.5], [0, 0, 1.9], [0.08, -0.5, 1.5]]) {
    const pluma = esfera(0.07, mat.amarillo, x, 0.66, 0.05, 0.65, alto, 0.65, true);
    pluma.rotation.z = giro;
    cabeza.add(pluma);
  }

  // Ojos grandes y brillantes, y cachetes
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.26 * lado, 0.1, 0);
    ojo.add(esfera(0.105, mat.ojoNegro, 0, 0, 0.6, 1, 1.12, 0.5));
    ojo.add(esfera(0.04, mat.brillo, -0.033, 0.045, 0.648));
    ojo.add(esfera(0.018, mat.brillo, 0.036, -0.047, 0.648));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.095, mat.rosado, 0.4 * lado, -0.05, 0.52, 1, 0.6, 0.3);
    cachete.rotation.y = 0.65 * lado;
    cabeza.add(cachete);
  }

  // Piquito cerrado, redondito, de una sola pieza
  cabeza.add(esfera(0.13, mat.naranjaPico, 0, -0.11, 0.64, 1.45, 0.6, 1.05, true));

  // Alitas y patas naranjas
  p.brazoIzq = extremidad(cuerpo, -0.64, 1.0, 0.05, 0.17, 0.45, 1.4, 0.9, 0.2, mat.amarillo);
  p.brazoDer = extremidad(cuerpo, 0.64, 1.0, 0.05, 0.17, 0.45, 1.4, 0.9, 0.2, mat.amarillo);
  p.piernaIzq = extremidad(cuerpo, -0.24, 0.28, 0.2, 0.19, 1.1, 0.45, 1.4, 0.2, mat.naranjaPico);
  p.piernaDer = extremidad(cuerpo, 0.24, 0.28, 0.2, 0.19, 1.1, 0.45, 1.4, 0.2, mat.naranjaPico);
  p.brazoIzq.rotation.z = -0.55;
  p.brazoDer.rotation.z = 0.55;

  // Colita de plumas
  const colita = esfera(0.1, mat.amarillo, 0, 0.7, -0.62, 0.9, 0.7, 1.3, true);
  colita.rotation.x = -0.6;
  cuerpo.add(colita);

  // Flotador en la cintura, con rayas celestes y blancas (le da la ola gigante)
  const pielFlotador = pielPintada((c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 === 0 ? "#7cc8f5" : "#ffffff";
      c.fillRect(i * 64, 0, 64, 64);
    }
  }, 512, 64);
  const flotador = pieza(new THREE.TorusGeometry(0.62, 0.15, 16, 48), pielFlotador, 0, 0.62, 0, 1, 1, 1, true);
  flotador.rotation.x = Math.PI / 2;
  cuerpo.add(flotador);
  p.flotador = flotador;

  p.aletea = true;   // mueve las alitas al caminar
  p.bamboleo = 0.16; // camina meneándose como pato
  p.velocidad = 5;
  p.salto = 7;
  return p;
}

// ===== El dinosaurio con su bazuca =====
function crearDinosaurio() {
  // Manchitas verde oscuro, pintadas planas
  function manchitas(c, lista) {
    c.fillStyle = "#3f8a48";
    for (const [x, y, r] of lista) elipse(c, x, y, r * 1.4, r * 1.1);
  }
  // Pancita crema y manchitas en la espalda
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#6cc070";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#f6edc8";
    elipse(c, 128, 150, 66, 85);
    manchitas(c, [[330, 60, 16], [384, 95, 20], [440, 60, 14], [350, 150, 14], [420, 140, 18], [384, 195, 12], [300, 120, 10], [470, 110, 11]]);
  }, 512, 256, false);
  // Hocico sombreado en un verde más clarito, y manchitas que suben solo por la nuca
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#6cc070";
    c.fillRect(0, 0, 512, 256);
    const sombra = c.createRadialGradient(128, 166, 10, 128, 166, 58);
    sombra.addColorStop(0, "#a8dca0");
    sombra.addColorStop(0.7, "#a8dca0");
    sombra.addColorStop(1, "rgba(168, 220, 160, 0)");
    c.fillStyle = sombra;
    elipse(c, 128, 166, 58, 46);
    manchitas(c, [[384, 105, 13], [340, 75, 11], [428, 75, 11], [384, 55, 12]]);
  }, 512, 256, false);
  const p = crearBase(pielCuerpo, pielCabeza, 0.75);
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(1.2); // el más grande de todos
  // Cuerpo esbelto y alto, de atleta: se estira hacia arriba y la cabeza sube
  const tronco = cuerpo.children[0];
  tronco.scale.y *= 1.15;
  tronco.position.y = 0.86;
  cabeza.position.y += 0.2;

  // Placas naranjas redondeadas en la cabeza, la espalda y la cola
  const placaGeo = orejaPlana(0.26, 0.22, 0.08, 0.04);
  function placa(padre, y, z, inclinacion, tam = 1) {
    const malla = new THREE.Mesh(placaGeo, mat.placa);
    malla.castShadow = true;
    const borde = new THREE.Mesh(placaGeo, mat.bordePlano);
    borde.scale.setScalar(1.1);
    malla.add(borde);
    malla.position.set(0, y, z);
    malla.rotation.set(inclinacion, Math.PI / 2, 0);
    malla.scale.setScalar(tam);
    padre.add(malla);
  }
  placa(cabeza, 0.66, -0.05, 0);
  placa(cabeza, 0.55, -0.4, -0.6);
  placa(cuerpo, 1.42, -0.42, -0.8);
  placa(cuerpo, 1.12, -0.58, -1.2);
  placa(cuerpo, 0.8, -0.62, -1.5);

  // Fosas nasales y sonrisa con dientitos, directo en la cara
  for (const lado of [-1, 1]) {
    cabeza.add(esfera(0.022, mat.ojoNegro, 0.06 * lado, -0.05, 0.66));
  }
  const sonrisa = pieza(new THREE.TorusGeometry(0.12, 0.013, 8, 24, Math.PI * 0.7), mat.ojoNegro, 0, -0.07, 0.645);
  sonrisa.rotation.z = Math.PI + Math.PI * 0.15;
  cabeza.add(sonrisa);
  for (const lado of [-1, 1]) {
    const diente = pieza(new THREE.ConeGeometry(0.022, 0.05, 8), mat.blanco, 0.06 * lado, -0.2, 0.635);
    diente.rotation.z = Math.PI;
    cabeza.add(diente);
  }

  // Ojos con brillitos y cachetes
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.28 * lado, 0.16, 0);
    ojo.add(esfera(0.095, mat.ojoNegro, 0, 0, 0.58, 1, 1.12, 0.5));
    ojo.add(esfera(0.035, mat.brillo, -0.03, 0.04, 0.625));
    ojo.add(esfera(0.016, mat.brillo, 0.033, -0.043, 0.625));
    cabeza.add(ojo);
    p.ojos.push(ojo);

    const cachete = esfera(0.09, mat.rosado, 0.46 * lado, -0.06, 0.45, 1, 0.6, 0.3);
    cachete.rotation.y = 0.75 * lado;
    cabeza.add(cachete);

    // Cejita decidida
    const ceja = pieza(new THREE.CapsuleGeometry(0.018, 0.1, 4, 8), mat.ojoNegro, 0.27 * lado, 0.32, 0.53);
    ceja.rotation.z = Math.PI / 2 + 0.3 * lado;
    cabeza.add(ceja);
  }

  // Bracitos de T-rex y piernas fuertes
  p.brazoIzq = extremidad(cuerpo, -0.5, 1.15, 0.3, 0.13, 0.95, 1.35, 0.95, 0.16, mat.verdeDino);
  p.brazoDer = extremidad(cuerpo, 0.5, 1.15, 0.3, 0.13, 0.95, 1.35, 0.95, 0.16, mat.verdeDino);
  p.brazoIzq.rotation.z = -0.3;
  p.brazoDer.rotation.z = 0.25;
  // Piernas largas con muslos marcados
  p.piernaIzq = extremidad(cuerpo, -0.3, 0.52, 0.05, 0.25, 1, 1.25, 1.1, 0.22, mat.verdeDino);
  p.piernaDer = extremidad(cuerpo, 0.3, 0.52, 0.05, 0.25, 1, 1.25, 1.1, 0.22, mat.verdeDino);
  p.fijoDer = -2.0; // el bracito derecho sube a sostener la bazuca

  // Cola gruesa que se va afinando
  // Cola lisa de una sola pieza que se afina hacia la punta
  const cola = new THREE.Group();
  cola.position.set(0, 0.55, -0.4);
  const largoCola = 1.0;
  const pielCola = pielPintada((c) => {
    c.fillStyle = "#6cc070";
    c.fillRect(0, 0, 256, 256);
    manchitas(c, [[64, 70, 14], [180, 130, 16], [90, 190, 12], [210, 50, 10]]);
  }, 256, 256, false);
  const conoCola = pieza(new THREE.CylinderGeometry(0.05, 0.25, largoCola, 24), pielCola, 0, 0, 0, 1, 1, 1, true);
  conoCola.rotation.x = -Math.PI / 2 - 0.3;
  conoCola.position.set(0, -0.15, -0.48);
  cola.add(conoCola);
  cola.add(esfera(0.05, mat.verdeDino, 0, -0.3, -0.95, 1, 1, 1, true));
  placa(cola, 0.12, -0.45, -1.3, 0.75);
  placa(cola, -0.02, -0.72, -1.4, 0.55);
  cuerpo.add(cola);
  p.cola = cola;

  // Bazuca al hombro (le da el disparo explosivo)
  const bazuca = new THREE.Group();
  const tubo = pieza(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 20), mat.bazuca, 0, 0, 0, 1, 1, 1, true);
  bazuca.add(tubo);
  bazuca.add(pieza(new THREE.CylinderGeometry(0.15, 0.13, 0.14, 20), mat.placa, 0, 0.55, 0, 1, 1, 1, true));
  bazuca.add(pieza(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 20), mat.placa, 0, -0.52, 0, 1, 1, 1, true));
  bazuca.add(pieza(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 20), mat.franja, 0, 0.15, 0));
  bazuca.add(pieza(new THREE.BoxGeometry(0.07, 0.07, 0.2), mat.bazuca, 0, 0.05, -0.14, 1, 1, 1, true));
  bazuca.position.set(0.62, 1.5, 0.05);
  bazuca.rotation.x = Math.PI / 2 - 0.12;
  cuerpo.add(bazuca);

  p.velocidad = 3.8; // grande y pesado
  p.salto = 6;
  return p;
}


// ===== La rata (primer enemigo del Basurero) =====
// Las ratas aparecen muchas a la vez, así que comparten figuras y materiales
const geoRata = {
  cuerpo: new THREE.SphereGeometry(0.42, 16, 12),
  cabeza: new THREE.SphereGeometry(0.32, 16, 12),
  oreja: new THREE.SphereGeometry(0.13, 12, 8),
  ojo: new THREE.SphereGeometry(0.05, 8, 6),
  brillo: new THREE.SphereGeometry(0.018, 6, 4),
  nariz: new THREE.SphereGeometry(0.05, 8, 6),
  ceja: new THREE.CapsuleGeometry(0.016, 0.08, 2, 6),
  pata: new THREE.SphereGeometry(0.1, 8, 6),
  cola: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.1, -0.35),
    new THREE.Vector3(0.15, 0.35, -0.55), new THREE.Vector3(0.05, 0.55, -0.6)
  ]), 16, 0.035, 6)
};
const matRata = {
  pelo: toon(0x9a95a8, true),
  oscuro: toon(0x6f6a7d),
  rosado: toon(0xffa3b8, true)
};

const matCorona = toon(0xf2c14e, true);
const matJoya = toon(0xe53935, true);

// "jefe" en true hace la Ratota: gigante y con corona
export function crearRata(jefe = false) {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);

  cuerpo.add(pieza(geoRata.cuerpo, matRata.pelo, 0, 0.42, 0, 1, 0.9, 1.1, true));
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.62, 0.38);
  cuerpo.add(cabeza);
  cabeza.add(pieza(geoRata.cabeza, matRata.pelo, 0, 0, 0, 1, 0.9, 1.05, true));
  for (const lado of [-1, 1]) {
    cabeza.add(pieza(geoRata.oreja, matRata.rosado, 0.2 * lado, 0.24, -0.05, 1, 1, 0.4, true));
    cabeza.add(pieza(geoRata.ojo, mat.ojoNegro, 0.12 * lado, 0.06, 0.29));
    cabeza.add(pieza(geoRata.brillo, mat.brillo, 0.12 * lado - 0.015, 0.075, 0.33));
    // Cejitas de brava
    const ceja = pieza(geoRata.ceja, mat.ojoNegro, 0.12 * lado, 0.15, 0.27);
    ceja.rotation.z = Math.PI / 2 - 0.45 * lado;
    cabeza.add(ceja);
  }
  cabeza.add(pieza(geoRata.nariz, matRata.rosado, 0, -0.04, 0.34));
  if (jefe) {
    // Corona dorada con picos y una joya roja
    const corona = new THREE.Group();
    corona.add(pieza(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 16, 1, true), matCorona, 0, 0, 0, 1, 1, 1, true));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      corona.add(pieza(new THREE.ConeGeometry(0.05, 0.12, 6), matCorona, Math.sin(a) * 0.16, 0.1, Math.cos(a) * 0.16));
    }
    corona.add(esfera(0.035, matJoya, 0, 0.01, 0.19));
    corona.position.set(0, 0.3, -0.02);
    corona.rotation.x = -0.15;
    cabeza.add(corona);
    raiz.scale.setScalar(2.2);
  }
  const patas = [];
  for (const [x, z] of [[-0.22, 0.2], [0.22, 0.2], [-0.22, -0.2], [0.22, -0.2]]) {
    const pata = pieza(geoRata.pata, matRata.oscuro, x, 0.08, z, 1, 0.7, 1.2);
    cuerpo.add(pata);
    patas.push(pata);
  }
  const cola = new THREE.Mesh(geoRata.cola, matRata.rosado);
  cola.position.set(0, 0.35, -0.42);
  cuerpo.add(cola);

  juntarQuietas(cuerpo, [...patas, cola], jefe ? "ratota" : "rata");
  return { raiz, cuerpo, patas, cola, fase: Math.random() * 6 };
}

export function animarRata(r, tiempo) {
  const f = tiempo * 12 + r.fase;
  r.cuerpo.position.y = Math.abs(Math.sin(f)) * 0.08;
  r.cuerpo.rotation.z = Math.sin(f) * 0.08;
  r.patas[0].position.z = 0.2 + Math.sin(f) * 0.08;
  r.patas[3].position.z = -0.2 + Math.sin(f) * 0.08;
  r.patas[1].position.z = 0.2 - Math.sin(f) * 0.08;
  r.patas[2].position.z = -0.2 - Math.sin(f) * 0.08;
  r.cola.rotation.y = Math.sin(f * 0.5) * 0.4;
}

// ===== El sapo (salta) =====
const geoSapo = {
  cuerpo: new THREE.SphereGeometry(0.45, 16, 12),
  ojo: new THREE.SphereGeometry(0.16, 12, 8),
  pupila: new THREE.SphereGeometry(0.08, 8, 6),
  brillo: new THREE.SphereGeometry(0.03, 6, 4),
  pata: new THREE.SphereGeometry(0.14, 8, 6),
  ceja: new THREE.CapsuleGeometry(0.018, 0.1, 2, 6),
  boca: new THREE.TorusGeometry(0.16, 0.016, 6, 16, Math.PI * 0.8)
};
const matSapo = {
  piel: toon(0x6fbf4a, true),
  panza: toon(0xd9eea0, true),
  pata: toon(0x4f9a35)
};

export function crearSapo() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  cuerpo.add(pieza(geoSapo.cuerpo, matSapo.piel, 0, 0.38, 0, 1.15, 0.8, 1, true));
  cuerpo.add(pieza(geoSapo.cuerpo, matSapo.panza, 0, 0.3, 0.12, 0.85, 0.55, 0.8));
  for (const lado of [-1, 1]) {
    // Ojos saltones encima de la cabeza
    cuerpo.add(pieza(geoSapo.ojo, matSapo.piel, 0.2 * lado, 0.72, 0.18, 1, 1, 1, true));
    cuerpo.add(pieza(geoSapo.ojo, mat.brillo, 0.2 * lado, 0.74, 0.27, 0.8, 0.8, 0.5));
    cuerpo.add(pieza(geoSapo.pupila, mat.ojoNegro, 0.2 * lado, 0.73, 0.33, 1, 1.1, 0.5));
    cuerpo.add(pieza(geoSapo.brillo, mat.brillo, 0.2 * lado - 0.03, 0.77, 0.37));
    // Cejitas de bravo
    const ceja = pieza(geoSapo.ceja, mat.ojoNegro, 0.2 * lado, 0.9, 0.27);
    ceja.rotation.z = Math.PI / 2 - 0.4 * lado;
    cuerpo.add(ceja);
    // Patas traseras gorditas
    cuerpo.add(pieza(geoSapo.pata, matSapo.pata, 0.42 * lado, 0.12, -0.1, 1.3, 0.7, 1.6, true));
    cuerpo.add(pieza(geoSapo.pata, matSapo.pata, 0.22 * lado, 0.08, 0.32, 0.9, 0.5, 1.1));
  }
  const boca = pieza(geoSapo.boca, mat.ojoNegro, 0, 0.48, 0.43);
  boca.rotation.z = Math.PI + Math.PI * 0.1;
  cuerpo.add(boca);
  juntarQuietas(cuerpo, [], "sapo");
  return { raiz, cuerpo };
}

export function animarSapo(s, enSalto) {
  s.cuerpo.position.y = enSalto * 0.9;
  // Se estira en el aire y queda gordito en el piso
  s.cuerpo.scale.set(1 - enSalto * 0.12, 1 + enSalto * 0.2, 1 - enSalto * 0.12);
}

// ===== El cuervo (vuela) =====
const geoCuervo = {
  cuerpo: new THREE.SphereGeometry(0.35, 16, 12),
  cabeza: new THREE.SphereGeometry(0.24, 16, 12),
  pico: new THREE.ConeGeometry(0.075, 0.34, 8),
  ojo: new THREE.SphereGeometry(0.06, 8, 6),
  brillo: new THREE.SphereGeometry(0.02, 6, 4),
  ala: new THREE.SphereGeometry(0.3, 12, 8),
  pluma: new THREE.SphereGeometry(0.09, 8, 6),
  cola: new THREE.ConeGeometry(0.2, 0.45, 5),
  copete: new THREE.ConeGeometry(0.04, 0.14, 5),
  ceja: new THREE.CapsuleGeometry(0.014, 0.07, 2, 6)
};
const matCuervo = {
  plumas: toon(0x24252f),
  brilloAzul: toon(0x3b4a7a),
  pico: toon(0x45464f)
};

export function crearCuervo() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  // Cuerpo delgado y alargado, con un brillito azulado en el lomo
  cuerpo.add(pieza(geoCuervo.cuerpo, matCuervo.plumas, 0, 0, 0, 0.85, 0.8, 1.35, true));
  cuerpo.add(pieza(geoCuervo.cuerpo, matCuervo.brilloAzul, 0, 0.12, -0.05, 0.6, 0.35, 0.9));
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.2, 0.38);
  cuerpo.add(cabeza);
  cabeza.add(pieza(geoCuervo.cabeza, matCuervo.plumas, 0, 0, 0, 0.95, 0.95, 1.05, true));
  // Plumitas despeinadas arriba de la cabeza
  for (const [x, giro] of [[-0.05, 0.4], [0.03, -0.2], [0.09, -0.6]]) {
    const copete = pieza(geoCuervo.copete, matCuervo.plumas, x, 0.22, -0.04);
    copete.rotation.set(-0.5, 0, giro);
    cabeza.add(copete);
  }
  // Pico largo, oscuro y un poquito curvo hacia abajo
  const pico = pieza(geoCuervo.pico, matCuervo.pico, 0, -0.04, 0.33, 1, 1, 0.75, true);
  pico.rotation.x = Math.PI / 2 + 0.25;
  cabeza.add(pico);
  for (const lado of [-1, 1]) {
    cabeza.add(pieza(geoCuervo.ojo, mat.brillo, 0.11 * lado, 0.06, 0.17, 1, 1.1, 0.6));
    cabeza.add(pieza(geoCuervo.ojo, mat.ojoNegro, 0.11 * lado, 0.05, 0.2, 0.7, 0.8, 0.5));
    cabeza.add(pieza(geoCuervo.brillo, mat.brillo, 0.11 * lado - 0.015, 0.075, 0.225));
    const ceja = pieza(geoCuervo.ceja, mat.ojoNegro, 0.11 * lado, 0.14, 0.18);
    ceja.rotation.z = Math.PI / 2 - 0.45 * lado;
    cabeza.add(ceja);
  }
  // Alas largas con plumas en las puntas, como dedos
  const alas = [];
  for (const lado of [-1, 1]) {
    const pivote = new THREE.Group();
    pivote.position.set(0.22 * lado, 0.08, 0);
    pivote.add(pieza(geoCuervo.ala, matCuervo.plumas, 0.35 * lado, 0, -0.05, 1.6, 0.2, 0.75, true));
    for (let i = 0; i < 3; i++) {
      pivote.add(pieza(geoCuervo.pluma, matCuervo.plumas, (0.78 + i * 0.05) * lado, 0, -0.12 + i * 0.11, 1.6, 0.25, 0.55, true));
    }
    cuerpo.add(pivote);
    alas.push(pivote);
  }
  // Cola larga en abanico
  const cola = pieza(geoCuervo.cola, matCuervo.plumas, 0, 0.02, -0.62, 1.4, 1, 0.3, true);
  cola.rotation.x = -Math.PI / 2;
  cuerpo.add(cola);
  juntarQuietas(cuerpo, alas, "cuervo");
  alas.forEach((ala, i) => juntarQuietas(ala, [], "alaCuervo" + i));
  return { raiz, cuerpo, alas, fase: Math.random() * 6 };
}

export function animarCuervo(c, tiempo) {
  const f = tiempo * 14 + c.fase;
  c.cuerpo.position.y = 1.5 + Math.sin(tiempo * 3 + c.fase) * 0.2; // vuela a media altura
  c.alas[0].rotation.z = Math.sin(f) * 0.7;
  c.alas[1].rotation.z = -Math.sin(f) * 0.7;
}

// ===== La Hiena, jefa final del Basurero =====
const matHiena = {
  pelo: toon(0xdcbb8c, true),
  crema: toon(0xf6e6c8, true),
  oscuro: toon(0x6e5142, true),
  iris: toon(0x6b4226),
  bomba: toon(0x2b2b2b),
  mecha: toon(0x8a6a45),
  chispa: new THREE.MeshBasicMaterial({ color: 0xffb02e }),
  boca: toon(0x5a2630)
};

export function crearHiena() {
  // Pelaje color arena con manchitas cafés redondas, pintadas planas
  const manchas = (c, lista) => {
    c.fillStyle = "#dcbb8c";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#8a6247";
    for (const [x, y, r] of lista) elipse(c, x, y, r, r * 0.85);
  };
  const pielCuerpo = pielPintada((c) => {
    manchas(c, [[290, 70, 14], [340, 110, 16], [400, 80, 13], [450, 125, 15], [320, 170, 12], [420, 180, 13],
                [30, 90, 12], [55, 150, 11], [226, 90, 12], [200, 150, 11], [490, 70, 11]]);
    c.fillStyle = "#f6e6c8"; // pechito y pancita clarita
    elipse(c, 128, 150, 52, 90);
  });
  const pielCabeza = pielPintada((c) => manchas(c, [
    [128, 40, 7], [108, 58, 6], [148, 58, 6],          // puntitos en la frente
    [62, 150, 11], [194, 150, 11],                     // manchitas en los cachetes
    [330, 80, 12], [400, 110, 13], [460, 75, 11], [20, 100, 9], [236, 100, 9]
  ]));
  const p = crearBase(pielCuerpo, pielCabeza, 0.8); // esbelta, no regordeta
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(1.8); // ¡grandota!

  // Orejas grandes y redondas, color arena con el centro café
  for (const lado of [-1, 1]) {
    const oreja = esfera(0.24, matHiena.pelo, 0.44 * lado, 0.56, -0.08, 1, 1.05, 0.45, true);
    oreja.rotation.z = -0.35 * lado;
    oreja.add(esfera(0.155, matHiena.oscuro, 0, -0.03, 0.3, 1, 1, 0.3));
    cabeza.add(oreja);
  }
  // Mechón despeinado en la cabeza y crin cortita en la nuca
  const pelito = new THREE.ConeGeometry(0.08, 0.24, 6);
  [[-0.12, 0.6, 0.6], [-0.04, 0.2, 0.68], [0.05, -0.25, 0.68], [0.13, -0.7, 0.6]].forEach(([x, giro, y]) => {
    const mechon = pieza(pelito, matHiena.pelo, x, y, 0.2, 1.2, 0.75, 1.2, true);
    mechon.rotation.set(0.35, 0, giro);
    cabeza.add(mechon);
  });
  for (let i = 0; i < 3; i++) {
    const crin = pieza(pelito, matHiena.oscuro, 0, 0.5 - i * 0.2, -0.5 - i * 0.08, 1, 1, 1, true);
    crin.rotation.x = -1.0 - i * 0.25;
    cabeza.add(crin);
  }

  // Ojos grandes cafés con dos brillitos, como los de sus amigos
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.25 * lado, 0.04, 0);
    ojo.add(esfera(0.12, mat.brillo, 0, 0, 0.58, 1, 1.12, 0.5));
    ojo.add(esfera(0.1, matHiena.iris, 0, -0.005, 0.6, 1, 1.12, 0.5));
    ojo.add(esfera(0.06, mat.ojoNegro, 0, -0.005, 0.625, 1, 1.12, 0.45));
    ojo.add(esfera(0.03, mat.brillo, 0.03 * lado, -0.01, 0.655));
    ojo.add(esfera(0.015, mat.brillo, -0.035 * lado, -0.06, 0.655));
    // Párpado de pelo caído hacia la nariz: mirada enojada
    const parpado = esfera(0.14, matHiena.pelo, 0, 0.1, 0.6, 1.15, 0.5, 0.55);
    parpado.rotation.z = 0.45 * lado;
    ojo.add(parpado);
    cabeza.add(ojo);
    p.ojos.push(ojo);

    // Cejas gruesas y bien enojadas
    const ceja = pieza(new THREE.CapsuleGeometry(0.035, 0.17, 4, 8), matHiena.oscuro, 0.22 * lado, 0.22, 0.6, 1, 1, 1, true);
    ceja.rotation.z = Math.PI / 2 + 0.55 * lado;
    cabeza.add(ceja);
  }

  // Hocico café con nariz negra
  cabeza.add(esfera(0.17, matHiena.oscuro, 0, -0.13, 0.58, 1.25, 0.85, 1.05, true));
  cabeza.add(esfera(0.07, mat.ojoNegro, 0, -0.07, 0.74, 1.4, 0.85, 0.8));
  cabeza.add(esfera(0.018, mat.brillo, -0.03, -0.045, 0.79));

  // Sonrisa abierta con lengüita rosada y dos colmillitos
  const boca = new THREE.Group();
  boca.position.set(0, -0.25, 0.68);
  boca.rotation.x = -0.3;
  boca.add(esfera(0.09, matHiena.boca, 0, 0, 0, 1.5, 0.75, 0.35, true));
  boca.add(esfera(0.06, mat.rosado, 0, -0.025, 0.02, 1.4, 0.6, 0.3));
  for (const lado of [-1, 1]) {
    const colmillo = pieza(new THREE.ConeGeometry(0.03, 0.075, 6), mat.blanco, 0.075 * lado, 0.03, 0.035);
    colmillo.rotation.z = Math.PI;
    boca.add(colmillo);
  }
  cabeza.add(boca);

  // Patas delgadas con "medias" cafés
  p.brazoIzq = extremidad(cuerpo, -0.5, 1.0, 0.1, 0.13, 0.85, 1.4, 0.85, 0.2, matHiena.pelo, matHiena.oscuro);
  p.brazoDer = extremidad(cuerpo, 0.5, 1.0, 0.1, 0.13, 0.85, 1.4, 0.85, 0.2, matHiena.pelo, matHiena.oscuro);
  p.piernaIzq = extremidad(cuerpo, -0.24, 0.38, 0.05, 0.16, 1, 1.0, 1.1, 0.12, matHiena.pelo, matHiena.oscuro);
  p.piernaDer = extremidad(cuerpo, 0.24, 0.38, 0.05, 0.16, 1, 1.0, 1.1, 0.12, matHiena.pelo, matHiena.oscuro);

  // Una bomba en la mano derecha
  const bomba = new THREE.Group();
  bomba.add(esfera(0.17, matHiena.bomba, 0, 0, 0, 1, 1, 1, true));
  bomba.add(pieza(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), matHiena.mecha, 0, 0.2, 0));
  const chispa = esfera(0.04, matHiena.chispa, 0, 0.27, 0);
  bomba.add(chispa);
  bomba.position.set(0.05, -0.55, 0.12);
  p.brazoDer.add(bomba);
  p.chispa = chispa;

  // Colita esponjosa color arena con la punta café
  const cola = new THREE.Group();
  cola.position.set(0, 0.55, -0.48);
  const base = esfera(0.1, matHiena.pelo, 0, 0.04, -0.1, 1, 1, 1.6, true);
  base.rotation.x = 0.6;
  cola.add(base);
  cola.add(esfera(0.12, matHiena.oscuro, 0, 0.14, -0.27, 1, 1, 1.2, true));
  cuerpo.add(cola);
  p.cola = cola;

  p.velocidad = 2.3;
  p.pasos = 0;
  p.proximoParpadeo = 2;
  return p;
}

// La Hiena camina como los protagonistas y, cuando se ríe, se sacude
export function animarHiena(h, dt, tiempo, riendo) {
  animarPersonaje(h, true, dt, tiempo);
  if (riendo > 0) {
    h.cuerpo.position.y += Math.abs(Math.sin(tiempo * 30)) * 0.15;
    h.cabeza.rotation.x = -0.3 + Math.sin(tiempo * 30) * 0.12;
  } else {
    h.cabeza.rotation.x = 0;
  }
  h.chispa.scale.setScalar(0.7 + Math.random() * 0.6);
}

// ===== El Zorro Mecánico, jefe de la Fábrica =====
const matZorro = {
  pelo: toon(0xf08a3c, true),
  blanco: toon(0xfff6ea, true),
  oscuro: toon(0x5a3424, true),
  iris: toon(0x3fae6a),
  metal: toon(0xaab4be, true),
  metalOscuro: toon(0x5f6873),
  luz: new THREE.MeshBasicMaterial({ color: 0x5ee7ff }),
  lente: new THREE.MeshBasicMaterial({ color: 0xff3b3b })
};

export function crearZorro() {
  // Pelaje naranja con pechito y cachetes blancos, pintados planos
  const pielCuerpo = pielPintada((c) => {
    c.fillStyle = "#f08a3c";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fff6ea";
    elipse(c, 128, 160, 50, 95);
  });
  const pielCabeza = pielPintada((c) => {
    c.fillStyle = "#f08a3c";
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = "#fff6ea";
    elipse(c, 80, 175, 48, 45);   // cachetes blancos
    elipse(c, 176, 175, 48, 45);
    elipse(c, 128, 205, 40, 50);
  });
  const p = crearBase(pielCuerpo, pielCabeza, 0.85); // esbelto
  const { raiz, cuerpo, cabeza } = p;
  raiz.scale.setScalar(1.8);

  // Sombrero de copa vinotinto, un poquito ladeado, con cinta negra y un engranaje dorado
  const sombrero = new THREE.Group();
  sombrero.position.set(0.05, 0.6, -0.02);
  sombrero.rotation.set(-0.1, 0, -0.18);
  const vino = toon(0x7b1e3a, true);
  sombrero.add(pieza(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 32), vino, 0, 0, 0, 1, 1, 1, true));
  sombrero.add(pieza(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 32), vino, 0, 0.23, 0, 1, 1, 1, true));
  sombrero.add(pieza(new THREE.CylinderGeometry(0.245, 0.245, 0.08, 32), mat.ojoNegro, 0, 0.07, 0));
  const engranaje = new THREE.Group();
  engranaje.add(pieza(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), mat.dorado, 0, 0, 0, 1, 1, 1, true));
  for (let i = 0; i < 6; i++) {
    const diente = pieza(new THREE.BoxGeometry(0.03, 0.03, 0.03), mat.dorado, Math.cos(i * Math.PI / 3) * 0.075, 0, Math.sin(i * Math.PI / 3) * 0.075);
    diente.rotation.y = -i * Math.PI / 3;
    engranaje.add(diente);
  }
  engranaje.rotation.x = Math.PI / 2;
  engranaje.position.set(-0.08, 0.07, 0.235);
  sombrero.add(engranaje);
  cabeza.add(sombrero);

  // Orejas grandes y puntudas: la izquierda de pelo y la derecha de metal con tornillos
  const orejaGeo = orejaPlana(0.42, 0.62, 0.1, 0.07);
  const orejaDentro = orejaPlana(0.22, 0.36, 0.06, 0.02);
  for (const lado of [-1, 1]) {
    const oreja = new THREE.Group();
    oreja.position.set(0.36 * lado, 0.62, -0.05);
    oreja.rotation.set(-0.1, 0.2 * lado, -0.28 * lado);
    const deMetal = lado === 1;
    const fuera = new THREE.Mesh(orejaGeo, deMetal ? matZorro.metal : matZorro.pelo);
    const borde = new THREE.Mesh(orejaGeo, mat.bordePlano);
    borde.scale.setScalar(1.1);
    fuera.add(borde);
    oreja.add(fuera);
    oreja.add(pieza(orejaDentro, deMetal ? matZorro.metalOscuro : matZorro.oscuro, 0, -0.05, 0.08));
    if (deMetal) {
      oreja.add(esfera(0.025, matZorro.metalOscuro, -0.1, -0.2, 0.08));
      oreja.add(esfera(0.025, matZorro.metalOscuro, 0.1, -0.2, 0.08));
    }
    cabeza.add(oreja);
  }

  // Ojos verdes con mirada brava; el derecho tiene un monóculo con lente roja
  for (const lado of [-1, 1]) {
    const ojo = new THREE.Group();
    ojo.position.set(0.25 * lado, 0.06, 0);
    ojo.add(esfera(0.12, mat.brillo, 0, 0, 0.58, 1, 1.12, 0.5));
    ojo.add(esfera(0.1, matZorro.iris, 0, -0.005, 0.6, 1, 1.12, 0.5));
    ojo.add(esfera(0.055, mat.ojoNegro, 0, -0.005, 0.625, 0.8, 1.2, 0.45));
    ojo.add(esfera(0.03, mat.brillo, 0.03 * lado, -0.01, 0.655));
    const parpado = esfera(0.14, matZorro.pelo, 0, 0.1, 0.6, 1.15, 0.5, 0.55);
    parpado.rotation.z = 0.45 * lado;
    ojo.add(parpado);
    cabeza.add(ojo);
    p.ojos.push(ojo);
    const ceja = pieza(new THREE.CapsuleGeometry(0.032, 0.16, 4, 8), matZorro.oscuro, 0.22 * lado, 0.23, 0.6, 1, 1, 1, true);
    ceja.rotation.z = Math.PI / 2 + 0.5 * lado;
    cabeza.add(ceja);
  }
  const monoculo = pieza(new THREE.TorusGeometry(0.15, 0.035, 8, 24), matZorro.metal, 0.25, 0.05, 0.67, 1, 1, 1, true);
  cabeza.add(monoculo);
  const lente = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.45 }));
  lente.position.set(0.25, 0.05, 0.675);
  cabeza.add(lente);
  p.lente = lente;
  const cadena = pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), matZorro.metalOscuro, 0.4, -0.12, 0.5);
  cadena.rotation.set(-0.3, 0, 0.35);
  cabeza.add(cadena);

  // Hocico blanco puntudito con nariz negra y sonrisa de lado
  cabeza.add(esfera(0.17, matZorro.blanco, 0, -0.17, 0.56, 1.1, 0.75, 1.25)); // sin contorno: se funde con los cachetes
  cabeza.add(esfera(0.06, mat.ojoNegro, 0, -0.1, 0.77, 1.3, 0.85, 0.8));
  cabeza.add(esfera(0.016, mat.brillo, -0.025, -0.08, 0.81));
  const sonrisa = pieza(new THREE.TorusGeometry(0.06, 0.014, 8, 16, Math.PI * 0.8), mat.ojoNegro, 0.025, -0.19, 0.735);
  sonrisa.rotation.set(-0.45, 0, Math.PI + 0.25);
  cabeza.add(sonrisa);

  // Armadura en el pecho con un núcleo de energía azul
  // (una tajada de esfera un poquito más grande que el cuerpo, solo al frente)
  const peto = new THREE.Mesh(new THREE.SphereGeometry(0.66, 32, 16, Math.PI / 2 - 0.75, 1.5, 0.6, 0.75), matZorro.metal);
  peto.position.y = 0.72;
  peto.scale.set(0.845 * 1.05, 1.035 * 1.05, 0.83 * 1.05);
  cuerpo.add(peto);
  const nucleo = esfera(0.09, matZorro.luz, 0, 1.0, 0.56, 1, 1, 0.4);
  cuerpo.add(pieza(new THREE.TorusGeometry(0.11, 0.03, 8, 20), matZorro.metalOscuro, 0, 1.0, 0.55, 1, 1, 1, true));
  cuerpo.add(nucleo);
  p.nucleo = nucleo;
  for (const lado of [-1, 1]) cuerpo.add(esfera(0.03, matZorro.metalOscuro, 0.27 * lado, 1.05, 0.44));

  // Brazo izquierdo de pelo y brazo derecho mecánico con pinza
  p.brazoIzq = extremidad(cuerpo, -0.48, 1.0, 0.1, 0.13, 0.85, 1.4, 0.85, 0.2, matZorro.pelo, matZorro.oscuro);
  const brazo = new THREE.Group();
  brazo.position.set(0.5, 1.0, 0.1);
  brazo.add(esfera(0.12, matZorro.metal, 0, 0, 0, 1, 1, 1, true));       // hombro
  brazo.add(pieza(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 10), matZorro.metalOscuro, 0, -0.2, 0));
  brazo.add(esfera(0.08, matZorro.metal, 0, -0.38, 0, 1, 1, 1, true));    // muñeca
  for (const dedo of [-1, 1]) {
    const pinza = pieza(new THREE.ConeGeometry(0.05, 0.18, 6), matZorro.metal, 0.05 * dedo, -0.52, 0, 1, 1, 1, true);
    pinza.rotation.z = Math.PI - 0.35 * dedo;
    brazo.add(pinza);
  }
  cuerpo.add(brazo);
  p.brazoDer = brazo;
  p.piernaIzq = extremidad(cuerpo, -0.22, 0.38, 0.05, 0.15, 1, 1.0, 1.1, 0.12, matZorro.pelo, matZorro.oscuro);
  p.piernaDer = extremidad(cuerpo, 0.22, 0.38, 0.05, 0.15, 1, 1.0, 1.1, 0.12, matZorro.pelo, matZorro.oscuro);

  // Colota de zorro: delgadita en la base, gordita en el medio y con la punta blanca
  const cola = new THREE.Group();
  cola.position.set(0, 0.45, -0.45);
  const partes = [
    [0.14, matZorro.pelo, 0.08, -0.12, 1.3],
    [0.27, matZorro.pelo, 0.32, -0.38, 1.45],
    [0.2, matZorro.blanco, 0.6, -0.62, 1.25]
  ];
  for (const [radio, material, y, z, largo] of partes) {
    const parte = esfera(radio, material, 0, y, z, 1, 1, largo, true);
    parte.rotation.x = 0.75;
    cola.add(parte);
  }
  cuerpo.add(cola);
  p.cola = cola;

  p.velocidad = 2.3;
  p.pasos = 0;
  p.proximoParpadeo = 2;
  return p;
}

// El zorro camina; el núcleo y el monóculo brillan
export function animarZorro(z, dt, tiempo) {
  animarPersonaje(z, true, dt, tiempo);
  z.brazoDer.rotation.x = Math.sin(tiempo * 3) * 0.3;
  z.nucleo.scale.setScalar(0.85 + Math.sin(tiempo * 6) * 0.15);
  z.lente.material.opacity = 0.35 + Math.sin(tiempo * 4) * 0.15;
}

// ===== Robotcito de chatarra (lo fabrica la Hiena) =====
const matRobot = {
  metal: toon(0xa9b4c0, true),
  oscuro: toon(0x5f6873),
  pantalla: toon(0x263038),
  ojo: new THREE.MeshBasicMaterial({ color: 0xff4a3d }),
  bolita: toon(0xffd54f, true),
  oxido: toon(0xd0803f, true),
  tornillo: toon(0xe8edf2, true)
};

export function crearRobot() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);

  // Cuerpo de lata redondita con un parche oxidado
  cuerpo.add(pieza(figura(THREE.CapsuleGeometry, 0.24, 0.12, 6, 16), matRobot.metal, 0, 0.42, 0, 1.1, 1, 1, true));
  const parche = pieza(figura(THREE.BoxGeometry, 0.14, 0.1, 0.03), matRobot.oxido, -0.1, 0.5, 0.24);
  parche.rotation.z = 0.3;
  cuerpo.add(parche);

  // Cabeza grande con pantalla oscura y ojos rojos enojados, como su jefa
  const cabeza = new THREE.Group();
  cabeza.position.y = 0.88;
  cuerpo.add(cabeza);
  cabeza.add(esferaBaja(0.3, matRobot.metal, 0, 0, 0, 1.2, 0.9, 1, true));
  cabeza.add(esferaBaja(0.22, matRobot.pantalla, 0, -0.01, 0.24, 1.25, 0.72, 0.38));
  for (const lado of [-1, 1]) {
    const ojo = esferaBaja(0.055, matRobot.ojo, 0.1 * lado, 0, 0.31, 1.3, 0.6, 0.4);
    ojo.rotation.z = 0.4 * lado;
    cabeza.add(ojo);
    // Orejitas de lata redondas, para que se note quién los hizo
    const oreja = esferaBaja(0.11, matRobot.metal, 0.27 * lado, 0.2, -0.05, 1, 1, 0.45, true);
    oreja.rotation.z = -0.4 * lado;
    cabeza.add(oreja);
  }
  // Antena con bombillo
  const antena = new THREE.Group();
  antena.position.set(0.05, 0.24, 0);
  antena.add(pieza(figura(THREE.CylinderGeometry, 0.015, 0.015, 0.2, 6), matRobot.oscuro, 0, 0.1, 0));
  antena.add(esferaBaja(0.055, matRobot.bolita, 0, 0.22, 0, 1, 1, 1, true));
  cabeza.add(antena);

  // Bracitos con pinza
  const brazos = [];
  for (const lado of [-1, 1]) {
    const brazo = new THREE.Group();
    brazo.position.set(0.3 * lado, 0.5, 0);
    brazo.add(pieza(figura(THREE.CylinderGeometry, 0.035, 0.035, 0.18, 8), matRobot.oscuro, 0, -0.08, 0));
    for (const dedo of [-1, 1]) {
      const pinza = pieza(figura(THREE.ConeGeometry, 0.035, 0.1, 6), matRobot.metal, 0.025 * dedo, -0.2, 0, 1, 1, 1, true);
      pinza.rotation.z = Math.PI - 0.3 * dedo;
      brazo.add(pinza);
    }
    brazo.rotation.z = 0.25 * lado;
    cuerpo.add(brazo);
    brazos.push(brazo);
  }

  // Patitas cortas
  const patas = [];
  for (const lado of [-1, 1]) {
    const pata = esferaBaja(0.09, matRobot.oscuro, 0.13 * lado, 0.1, 0.02, 1, 0.8, 1.25, true);
    cuerpo.add(pata);
    patas.push(pata);
  }
  juntarQuietas(cuerpo, [antena, ...patas, ...brazos], "robot");
  brazos.forEach((brazo, i) => juntarQuietas(brazo, [], "brazoRobot" + i));
  return { raiz, cuerpo, antena, patas, brazos, fase: Math.random() * 6 };
}

export function animarRobot(r, tiempo) {
  const f = tiempo * 14 + r.fase;
  r.cuerpo.position.y = Math.abs(Math.sin(f)) * 0.06;
  r.cuerpo.rotation.z = Math.sin(f) * 0.1;
  r.antena.rotation.z = Math.sin(f * 0.7) * 0.4;
  r.patas[0].position.y = 0.1 + Math.max(0, Math.sin(f)) * 0.08;
  r.patas[1].position.y = 0.1 + Math.max(0, -Math.sin(f)) * 0.08;
  r.brazos[0].rotation.x = Math.sin(f) * 0.6;
  r.brazos[1].rotation.x = -Math.sin(f) * 0.6;
}

// ===== Enemigos de la Fábrica =====
const geoFab = {
  bola: new THREE.SphereGeometry(1, 14, 10),   // se escala para cada pieza
  ojo: new THREE.SphereGeometry(0.07, 8, 6),
  brillo: new THREE.SphereGeometry(0.025, 6, 4),
  ceja: new THREE.CapsuleGeometry(0.016, 0.09, 2, 6),
  lengua: new THREE.BoxGeometry(0.03, 0.01, 0.16),
  pata: new THREE.CapsuleGeometry(0.025, 0.16, 2, 6),
  pinza: new THREE.ConeGeometry(0.05, 0.16, 6),
  cano: new THREE.CylinderGeometry(0.07, 0.08, 0.45, 10),
  pataTorreta: new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6)
};
const matFab = {
  serpiente: toon(0x8fd14f, true),        // verde limón
  panzaSerpiente: toon(0xfff1a6, true),   // panza amarilla
  lengua: toon(0xe53950),
  escorpion: toon(0xe0464b, true),        // rojo cereza
  escorpionOscuro: toon(0x9c2430),
  veneno: new THREE.MeshBasicMaterial({ color: 0x9cff57 }),
  luzRoja: new THREE.MeshBasicMaterial({ color: 0xff3b3b }),
  naranjaZorro: toon(0xf08a3c, true)
};
function bola(material, x, y, z, sx, sy, sz, borde = true) {
  return pieza(geoFab.bola, material, x, y, z, sx, sy, sz, borde);
}
// Ojitos bravos para los enemigos pequeños (en la cabeza que se pasa)
function ojitosBravos(cabeza, separacion, y, z) {
  for (const lado of [-1, 1]) {
    cabeza.add(pieza(geoFab.ojo, mat.ojoNegro, separacion * lado, y, z));
    cabeza.add(pieza(geoFab.brillo, mat.brillo, separacion * lado - 0.015, y + 0.02, z + 0.05));
    const ceja = pieza(geoFab.ceja, mat.ojoNegro, separacion * lado, y + 0.1, z - 0.01);
    ceja.rotation.z = Math.PI / 2 + 0.45 * lado; // la punta de adentro más abajo: cara de bravo
    cabeza.add(ceja);
  }
}

// La serpiente: cabeza grande y un cuerpo de bolitas que hace eses
export function crearSerpiente() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  const segmentos = [];
  for (let i = 0; i < 5; i++) {
    const r = 0.2 - i * 0.025;
    const seg = bola(matFab.serpiente, 0, r, -0.12 - i * 0.2, r, r, r);
    cuerpo.add(seg);
    segmentos.push(seg);
  }
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.3, 0.18);
  cuerpo.add(cabeza);
  cabeza.add(bola(matFab.serpiente, 0, 0, 0, 0.3, 0.25, 0.3));
  cabeza.add(bola(matFab.panzaSerpiente, 0, -0.08, 0.12, 0.2, 0.12, 0.18, false));
  ojitosBravos(cabeza, 0.12, 0.06, 0.24);
  const lengua = pieza(geoFab.lengua, matFab.lengua, 0, -0.1, 0.34);
  cabeza.add(lengua);
  juntarQuietas(cuerpo, [...segmentos, lengua], "serpiente");
  return { raiz, cuerpo, segmentos, lengua, fase: Math.random() * 6 };
}
export function animarSerpiente(s, tiempo) {
  const f = tiempo * 8 + s.fase;
  s.segmentos.forEach((seg, i) => { seg.position.x = Math.sin(f - i * 0.9) * 0.12; });
  s.lengua.scale.z = 0.5 + Math.abs(Math.sin(f * 1.5)) * 0.8;
}

// El escorpión: pinzas adelante y la cola enroscada con la punta de veneno
export function crearEscorpion() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  cuerpo.add(bola(matFab.escorpion, 0, 0.25, 0, 0.3, 0.2, 0.36));
  const cabeza = new THREE.Group();
  cabeza.position.set(0, 0.3, 0.3);
  cuerpo.add(cabeza);
  cabeza.add(bola(matFab.escorpion, 0, 0, 0, 0.22, 0.18, 0.18));
  ojitosBravos(cabeza, 0.09, 0.05, 0.15);
  const pinzas = [];
  for (const lado of [-1, 1]) {
    const brazo = new THREE.Group();
    brazo.position.set(0.22 * lado, 0.22, 0.32);
    brazo.add(bola(matFab.escorpionOscuro, 0, 0, 0.12, 0.07, 0.07, 0.14));
    for (const dedo of [-1, 1]) {
      const p = pieza(geoFab.pinza, matFab.escorpion, 0.04 * dedo, 0, 0.3, 1, 1, 1, true);
      p.rotation.x = Math.PI / 2;
      p.rotation.z = 0.3 * dedo;
      brazo.add(p);
    }
    cuerpo.add(brazo);
    pinzas.push(brazo);
    for (let k = 0; k < 2; k++) {
      const pata = pieza(geoFab.pata, matFab.escorpionOscuro, 0.3 * lado, 0.12, 0.08 - k * 0.2);
      pata.rotation.z = 1.0 * lado;
      cuerpo.add(pata);
    }
  }
  // Cola: bolitas que suben y se curvan hacia adelante
  const cola = new THREE.Group();
  cola.position.set(0, 0.3, -0.3);
  const puntos = [[0, -0.05], [0.18, -0.12], [0.36, -0.1], [0.5, 0.0], [0.56, 0.14]];
  puntos.forEach(([y, z], i) => cola.add(bola(matFab.escorpion, 0, y, z, 0.1 - i * 0.008, 0.1 - i * 0.008, 0.1 - i * 0.008)));
  const aguijon = pieza(geoFab.pinza, matFab.escorpionOscuro, 0, 0.5, 0.26, 1, 1, 1, true);
  aguijon.rotation.x = 2.2;
  cola.add(aguijon);
  cola.add(pieza(geoFab.brillo, matFab.veneno, 0, 0.46, 0.33, 1.6, 1.6, 1.6));
  cuerpo.add(cola);
  juntarQuietas(cuerpo, [...pinzas, cola], "escorpion");
  pinzas.forEach((pinza, i) => juntarQuietas(pinza, [], "pinzaEscorpion" + i));
  juntarQuietas(cola, [], "colaEscorpion");
  return { raiz, cuerpo, pinzas, cola, fase: Math.random() * 6 };
}
export function animarEscorpion(e, tiempo) {
  const f = tiempo * 10 + e.fase;
  e.cuerpo.position.y = Math.abs(Math.sin(f)) * 0.04;
  e.pinzas[0].rotation.y = Math.sin(f * 0.5) * 0.3;
  e.pinzas[1].rotation.y = -Math.sin(f * 0.5) * 0.3;
  e.cola.rotation.x = Math.sin(f * 0.3) * 0.15;
}

// Torreta del Zorro: trípode, cuerpo redondo con orejitas de zorro, cañón y luz roja
export function crearTorreta() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const pata = pieza(geoFab.pataTorreta, mat.metalOscuro, Math.sin(a) * 0.18, 0.22, Math.cos(a) * 0.18);
    pata.rotation.set(Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4);
    cuerpo.add(pata);
  }
  const cabeza = new THREE.Group();
  cabeza.position.y = 0.62;
  cuerpo.add(cabeza);
  cabeza.add(bola(mat.metal, 0, 0, 0, 0.3, 0.26, 0.3));
  cabeza.add(bola(matFab.naranjaZorro, 0, 0.05, 0, 0.31, 0.08, 0.31, false));
  for (const lado of [-1, 1]) {
    const oreja = pieza(geoFab.pinza, matFab.naranjaZorro, 0.17 * lado, 0.28, 0, 1.4, 1.2, 0.6, true);
    oreja.rotation.z = -0.3 * lado;
    cabeza.add(oreja);
  }
  const cano = pieza(geoFab.cano, mat.metalOscuro, 0, -0.02, 0.35, 1, 1, 1, true);
  cano.rotation.x = Math.PI / 2;
  cabeza.add(cano);
  const luz = pieza(geoFab.brillo, matFab.luzRoja, 0, 0.12, 0.27, 2.2, 2.2, 2.2);
  cabeza.add(luz);
  juntarQuietas(cuerpo, [luz], "torreta");
  return { raiz, cuerpo, cabeza, luz, fase: Math.random() * 6 };
}
export function animarTorreta(t, tiempo) {
  t.luz.visible = Math.floor(tiempo * 4 + t.fase) % 2 === 0;
}

// Robotote: el robot gigante, mini jefe de la Fábrica, con sombrerito de copa como su jefe
export function crearRobotote() {
  const r = crearRobot();
  const vino = toon(0x7b1e3a, true);
  const sombrero = new THREE.Group();
  sombrero.add(pieza(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), vino, 0, 0, 0, 1, 1, 1, true));
  sombrero.add(pieza(new THREE.CylinderGeometry(0.13, 0.14, 0.24, 20), vino, 0, 0.13, 0, 1, 1, 1, true));
  sombrero.add(pieza(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 20), mat.ojoNegro, 0, 0.04, 0));
  sombrero.position.set(-0.08, 1.15, 0);
  sombrero.rotation.z = 0.2;
  r.cuerpo.add(sombrero);
  r.raiz.scale.setScalar(2.4);
  return r;
}

// ===== La Máquina Fusión: un robot chibi con la cabeza de vidrio, y Hienerisa y Zorrevolo adentro =====
export function crearMaquina() {
  const raiz = new THREE.Group();
  const cuerpo = new THREE.Group();
  raiz.add(cuerpo);
  const metal = matRobot.metal;
  const oscuro = matRobot.oscuro;
  const vino = toon(0x7b1e3a, true);
  const arena = toon(0xdcbb8c, true);
  const naranja = toon(0xf08a3c, true);
  const cafe = toon(0x6e5142, true);

  // Cuerpo redondo de metal con la panza vinotinto y lucecitas
  cuerpo.add(esfera(0.62, metal, 0, 0.72, 0, 1.1, 0.95, 1, true));
  const panza = pieza(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 24), vino, 0, 0.72, 0.6, 1.2, 1, 1, true);
  panza.rotation.x = Math.PI / 2;
  cuerpo.add(panza);
  const luces = [];
  for (let i = 0; i < 3; i++) {
    const luz = esfera(0.05, new THREE.MeshBasicMaterial({ color: [0xff3b3b, 0xffd54f, 0x5ee7ff][i] }), -0.14 + i * 0.14, 0.72, 0.65);
    cuerpo.add(luz);
    luces.push(luz);
  }

  // Patitas cortas
  const piernas = [];
  for (const lado of [-1, 1]) {
    const pierna = new THREE.Group();
    pierna.position.set(0.3 * lado, 0.32, 0.05);
    pierna.add(esfera(0.2, oscuro, 0, -0.12, 0, 1, 0.9, 1.2, true));
    cuerpo.add(pierna);
    piernas.push(pierna);
  }

  // Brazo izquierdo: lanzabombas color arena (de Hienerisa). Brazo derecho: pinza naranja (de Zorrevolo).
  const brazoIzq = new THREE.Group();
  brazoIzq.position.set(-0.68, 0.95, 0.05);
  brazoIzq.add(esfera(0.16, metal, 0, 0, 0, 1, 1, 1, true));
  const cano = pieza(new THREE.CylinderGeometry(0.11, 0.14, 0.5, 16), arena, 0, -0.12, 0.25, 1, 1, 1, true);
  cano.rotation.x = Math.PI / 2;
  brazoIzq.add(cano);
  brazoIzq.add(pieza(new THREE.TorusGeometry(0.11, 0.035, 8, 16), oscuro, 0, -0.12, 0.5, 1, 1, 1, true));
  cuerpo.add(brazoIzq);
  const brazoDer = new THREE.Group();
  brazoDer.position.set(0.68, 0.95, 0.05);
  brazoDer.add(esfera(0.16, metal, 0, 0, 0, 1, 1, 1, true));
  brazoDer.add(pieza(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10), oscuro, 0, -0.2, 0));
  for (const dedo of [-1, 1]) {
    const pinza = pieza(new THREE.ConeGeometry(0.08, 0.28, 8), naranja, 0.07 * dedo, -0.45, 0, 1, 1, 1, true);
    pinza.rotation.z = Math.PI - 0.35 * dedo;
    brazoDer.add(pinza);
  }
  cuerpo.add(brazoDer);

  // Cola: mitad de hiena (arena con manchas) y mitad de zorro (naranja con punta blanca)
  const cola = new THREE.Group();
  cola.position.set(0, 0.5, -0.5);
  const base = esfera(0.16, arena, 0, 0.12, -0.12, 1, 1, 1.5, true);
  base.rotation.x = 0.75;
  cola.add(base);
  cola.add(esfera(0.05, cafe, 0.12, 0.15, -0.14));
  const medio = esfera(0.22, naranja, 0, 0.36, -0.38, 1, 1, 1.4, true);
  medio.rotation.x = 0.75;
  cola.add(medio);
  cola.add(esfera(0.15, mat.blanco, 0, 0.58, -0.6, 1, 1, 1.2, true));
  cuerpo.add(cola);

  // Cabeza grandota: la mitad de abajo es de metal con la cara, la de arriba es una cúpula de vidrio
  const cabeza = new THREE.Group();
  cabeza.position.y = 1.72;
  cuerpo.add(cabeza);
  const R = 0.82;
  cabeza.add(pieza(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal, 0, 0, 0, 1.1, 0.85, 1, true));
  cabeza.add(pieza(new THREE.CylinderGeometry(R * 1.1, R * 1.1, 0.04, 32), oscuro, 0, 0.01, 0, 1, 1, 1 / 1.1)); // piso de la cabina
  cabeza.add(pieza(new THREE.TorusGeometry(R, 0.05, 8, 40), oscuro, 0, 0.02, 0, 1.1, 1, 1).rotateX(Math.PI / 2));
  // Cara: ojos rojos de bravo y una rejilla como boca
  for (const lado of [-1, 1]) {
    const ojo = esfera(0.1, matRobot.ojo, 0.27 * lado, -0.22, 0.72, 1.4, 0.6, 0.4);
    ojo.rotation.z = 0.4 * lado;
    cabeza.add(ojo);
  }
  const rejilla = pieza(new THREE.BoxGeometry(0.36, 0.12, 0.05), matRobot.pantalla, 0, -0.45, 0.64, 1, 1, 1, true);
  rejilla.rotation.x = -0.45;
  cabeza.add(rejilla);
  // Orejas: una redonda de hiena y una puntuda de zorro
  const orejaHiena = esfera(0.26, arena, -0.66, 0.82, -0.1, 1, 1, 0.45, true);
  orejaHiena.rotation.z = 0.45;
  orejaHiena.add(esfera(0.17, cafe, 0, -0.02, 0.3, 1, 1, 0.3));
  cabeza.add(orejaHiena);
  const orejaZorro = new THREE.Group();
  orejaZorro.position.set(0.66, 0.9, -0.1);
  orejaZorro.rotation.set(0, 0, -0.45);
  const formaOreja = orejaPlana(0.42, 0.62, 0.1, 0.07);
  const fuera = new THREE.Mesh(formaOreja, naranja);
  const bordeOreja = new THREE.Mesh(formaOreja, mat.bordePlano);
  bordeOreja.scale.setScalar(1.1);
  fuera.add(bordeOreja);
  orejaZorro.add(fuera);
  orejaZorro.add(pieza(orejaPlana(0.22, 0.36, 0.05, 0.02), cafe, 0, -0.05, 0.08));
  cabeza.add(orejaZorro);
  // Los dos villanos adentro, grandes para que se les vea la cara
  const hiena = crearHiena();
  hiena.raiz.scale.setScalar(0.34);
  hiena.raiz.position.set(-0.3, 0.03, 0.05);
  hiena.raiz.rotation.y = 0.2;
  cabeza.add(hiena.raiz);
  const zorro = crearZorro();
  zorro.raiz.scale.setScalar(0.34);
  zorro.raiz.position.set(0.3, 0.03, 0.05);
  zorro.raiz.rotation.y = -0.2;
  cabeza.add(zorro.raiz);
  const vidrio = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.22, depthWrite: false }));
  vidrio.scale.set(1.1, 1.2, 1);
  cabeza.add(vidrio);

  raiz.scale.setScalar(2.0);
  return { raiz, cuerpo, cabeza, piernas, brazoIzq, brazoDer, luces, cola, hiena, zorro, fase: 0 };
}

export function animarMaquina(m, dt, tiempo) {
  const f = tiempo * 5;
  m.cuerpo.position.y = Math.abs(Math.sin(f)) * 0.06;
  m.piernas[0].rotation.x = Math.sin(f) * 0.4;
  m.piernas[1].rotation.x = -Math.sin(f) * 0.4;
  m.brazoIzq.rotation.x = Math.sin(f) * 0.25;
  m.brazoDer.rotation.x = -Math.sin(f) * 0.25;
  m.luces.forEach((luz, i) => { luz.visible = Math.floor(tiempo * 4 + i) % 3 !== 0; });
  m.cola.rotation.y = Math.sin(tiempo * 6) * 0.4;
  m.cabeza.rotation.z = Math.sin(f * 0.5) * 0.05;
  animarPersonaje(m.hiena, false, dt, tiempo);
  animarPersonaje(m.zorro, false, dt, tiempo);
  m.hiena.chispa.scale.setScalar(0.7 + Math.random() * 0.6);
}

// ===== Animación de cualquier protagonista =====
// "caminando" dice si se está moviendo; el resto de su estado vive en el propio personaje
export function animarPersonaje(p, caminando, dt, tiempo) {
  if (caminando) p.pasos += dt * p.velocidad * 2;
  const balanceo = caminando ? Math.sin(p.pasos) : 0;

  p.piernaIzq.rotation.x = balanceo * 0.7;
  p.piernaDer.rotation.x = -balanceo * 0.7;
  if (p.fijoDer !== undefined) {
    // sostiene algo con la derecha y balancea la izquierda
    p.brazoIzq.rotation.x = -balanceo * 0.8;
    p.brazoDer.rotation.x = p.fijoDer + balanceo * 0.05;
  } else if (p.fijoIzq !== undefined) {
    // sostiene el escudo con la izquierda y balancea la derecha
    p.brazoIzq.rotation.x = p.fijoIzq + balanceo * 0.08;
    p.brazoDer.rotation.x = balanceo * 0.8;
  } else if (p.abraza) {
    p.brazoIzq.rotation.x = -1.2 + balanceo * 0.08;
    p.brazoDer.rotation.x = -1.2 - balanceo * 0.08;
  } else {
    p.brazoIzq.rotation.x = -balanceo * 0.8;
    p.brazoDer.rotation.x = balanceo * 0.8;
  }

  // El pingüino dribla: el balón rebota y la aleta lo acompaña
  if (p.balon) {
    const altura = Math.abs(Math.cos(tiempo * (caminando ? 7 : 4)));
    p.balon.position.y = 0.22 + 0.32 * altura - p.cuerpo.position.y;
    p.balon.rotation.x += dt * 4;
    p.brazoDer.rotation.z = 0.7 + 0.3 * altura;
    p.brazoDer.rotation.x = -0.15;
  }

  // Las alitas del pato aletean de emoción al caminar
  if (p.aletea) {
    const aleteo = Math.abs(Math.sin(tiempo * (caminando ? 14 : 3))) * (caminando ? 0.6 : 0.12);
    p.brazoIzq.rotation.z = -0.55 - aleteo;
    p.brazoDer.rotation.z = 0.55 + aleteo;
    p.brazoIzq.rotation.x = 0;
    p.brazoDer.rotation.x = 0;
  }

  if (p.flotador) p.flotador.rotation.y = Math.sin(tiempo * 2) * 0.08;
  if (p.cola) p.cola.rotation.y = Math.sin(tiempo * (caminando ? 8 : 2.5)) * 0.35;
  if (p.manzana) p.manzana.rotation.z = Math.sin(tiempo * (caminando ? 7 : 1.5)) * (caminando ? 0.15 : 0.05);
  if (p.cascabel) p.cascabel.rotation.z = Math.sin(tiempo * 6) * (caminando ? 0.4 : 0.1);

  // Rebote al caminar y respiración en reposo
  p.cuerpo.position.y = caminando ? Math.abs(Math.sin(p.pasos)) * 0.12 : 0;
  p.cuerpo.rotation.z = caminando ? Math.sin(p.pasos) * (p.bamboleo || 0.08) : 0;
  const respiro = Math.sin(tiempo * 2) * 0.015;
  p.cuerpo.scale.set(1 + respiro, 1 - respiro, 1 + respiro);
  p.cabeza.rotation.z = Math.sin(tiempo * 1.5) * 0.05;

  // Parpadeo cada pocos segundos
  const cerrado = tiempo > p.proximoParpadeo && tiempo < p.proximoParpadeo + 0.12;
  for (const ojo of p.ojos) ojo.scale.y = cerrado ? 0.1 : 1;
  if (tiempo > p.proximoParpadeo + 0.12) p.proximoParpadeo = tiempo + 2 + Math.random() * 3;
}

// ===== Lo que el juego usa desde afuera =====
const creadores = {
  panda: crearPanda, gato: crearGato, pinguino: crearPinguino, capibara: crearCapibara,
  mapache: crearMapache, pug: crearPug, pato: crearPato, dino: crearDinosaurio
};

export function crearPersonaje(id) {
  const p = creadores[id]();
  p.pasos = 0;
  p.proximoParpadeo = 2;
  return p;
}

// Ayudantes para que el mapa use el mismo estilo
export { toon, pieza, esfera, figura, mat, contorno };
