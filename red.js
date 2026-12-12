// red.js
// Juego en línea: la conexión con el servidor y cómo se empaca la partida para mandarla.
// En cooperativo el anfitrión corre el juego y les manda a los amigos cómo va todo unas 12 veces
// por segundo. Cada amigo mueve a su animalito en su propio computador y le manda su posición.

// Dirección del servidor en Render. Si tu servicio quedó con otro nombre, cambia esta línea.
const SERVIDOR = "wss://animal-survivors-servidor.onrender.com";

// Para probar en el computador se puede poner ?servidor=ws://localhost:8080 en la dirección
function direccion() {
  return new URLSearchParams(location.search).get("servidor") || SERVIDOR;
}

let conexion = null;

export function conectado() {
  return conexion !== null && conexion.readyState === WebSocket.OPEN;
}

// Se conecta al servidor. "alMensaje" recibe cada mensaje y "alCerrar" avisa si se cae la conexión.
// En el plan gratis de Render el servidor se duerme si nadie lo usa; por eso primero se "despierta"
// pidiendo su página (eso puede tardar hasta un minuto) y después se abre la conexión.
export async function conectar(alMensaje, alCerrar) {
  const ws = direccion();
  try {
    await fetch(ws.replace(/^ws/, "http"), { mode: "no-cors" });
  } catch {
    // Si falla, igual se intenta conectar
  }
  return new Promise((listo, fallo) => {
    const nueva = new WebSocket(ws);
    const espera = setTimeout(() => { nueva.close(); fallo(new Error("tiempo")); }, 20000);
    nueva.onopen = () => {
      clearTimeout(espera);
      conexion = nueva;
      listo();
    };
    nueva.onerror = () => {
      clearTimeout(espera);
      fallo(new Error("conexión"));
    };
    nueva.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      alMensaje(m);
    };
    nueva.onclose = () => {
      if (conexion === nueva) {
        conexion = null;
        alCerrar();
      }
    };
  });
}

export function enviar(mensaje) {
  if (conectado()) conexion.send(JSON.stringify(mensaje));
}

export function desconectar() {
  const vieja = conexion;
  conexion = null; // así no se avisa como si se hubiera caído
  if (vieja) vieja.close();
}

// ===== Empacar la partida =====
// En vez de mandar cada cosa con todos sus datos, se manda una lista de números en un orden fijo.
// Por ejemplo una galleta va como [id, x, z, regada, edad] en vez de { id: 5, x: 1.234567, ... }.
// De los enemigos normales solo se manda lo que se dibuja; la vida y el tamaño solo se necesitan de los jefes.
const CAMPOS = {
  enemigos: ["id", "tipo", "x", "z", "angulo", "jefe", "golpeada", "aturdida", "enSalto", "escala", "elite"],
  galletas: ["id", "x", "z", "regada", "edad"],
  comidas: ["id", "tipo", "x", "z", "edad"],
  proyectiles: ["id", "tipo", "x", "z", "vx", "vz"],
  bombas: ["id", "desdeX", "desdeZ", "x", "z", "vuelo", "mecha"],
  balas: ["id", "tipo", "x", "z", "vx", "vz"],
  laseres: ["id", "x", "z", "angulo", "aviso", "gira"],
  objetos: ["id", "x", "z", "edad"],
  cohetes: ["id", "desdeX", "desdeZ", "x", "z", "vuelo", "total"],
  huellitasSueltas: ["id", "x", "z", "valor", "edad"]
};
// Los jefes mandan unos datos más (para la barra de vida, la furia, la risa y la embestida)
const CAMPOS_JEFE = CAMPOS.enemigos.concat(["vida", "vidaMax", "radio", "furiosa", "riendo", "embiste", "embisteX", "embisteZ"]);
const POSICION_JEFE = CAMPOS.enemigos.indexOf("jefe");
// El tipo de enemigo va como un número (su puesto en esta lista) en vez de la palabra
const TIPOS_ENEMIGO = ["rata", "sapo", "cuervo", "robot", "hiena", "ratota", "serpiente", "escorpion", "torreta", "robotote", "zorro", "maquina"];
// En estas listas la posición va con 1 decimal: se dibujan suavizadas y no se nota la diferencia
const UN_DECIMAL = ["enemigos", "galletas", "comidas", "objetos", "huellitasSueltas"];
const CAMPOS_JUGADOR = ["num", "personaje", "x", "z", "angulo", "caminando", "vida", "vidaMax", "velocidad", "golpeado",
  "nivel", "experiencia", "galletas", "objetos", "caido", "revivir", "protegido", "salto", "rapido", "ola", "olaX", "olaZ",
  "cupula", "zen", "fuerte", "punteria", "quemandose", "mejoras", "opciones", "tiempoEscoger"];
// Datos de la partida que también necesitan los amigos (para el HUD y para el final)
const CAMPOS_PARTIDA = ["tiempo", "ratasVencidas", "huellitas", "finalesVencidos", "ganada", "terminada", "caos",
  "galletasRecogidas", "poderesUsados", "comidasComidas", "miniJefesVencidos", "pausaTarjetas"];

// Números con 2 decimales (más no se nota y el mensaje queda mucho más corto); sí/no como 1/0
function redondear(valor, cuanto = 100) {
  if (typeof valor === "number") return Math.round(valor * cuanto) / cuanto;
  if (typeof valor === "boolean") return valor ? 1 : 0;
  if (valor === undefined) return 0;
  if (Array.isArray(valor)) return valor.map(redondear);
  if (valor && typeof valor === "object") {
    const copia = {};
    for (const clave in valor) copia[clave] = redondear(valor[clave]);
    return copia;
  }
  return valor;
}

// Los ceros del final no se mandan (casi todo está en 0: no golpeado, no aturdido...)
function empacarCosa(cosa, campos, cuanto) {
  const lista = campos.map((c) => redondear(cosa[c], cuanto));
  while (lista.length > 1 && lista[lista.length - 1] === 0) lista.pop();
  return lista;
}
function desempacarCosa(lista, campos) {
  const cosa = {};
  for (let i = 0; i < campos.length; i++) cosa[campos[i]] = i < lista.length ? lista[i] : 0;
  return cosa;
}

// Lo que manda el anfitrión: toda la partida y los eventos (para efectos y sonidos) desde el último envío
export function empacar(partida, eventos) {
  const m = { t: "estado", eventos: redondear(eventos) };
  for (const c of CAMPOS_PARTIDA) m[c] = redondear(partida[c]);
  m.jugadores = partida.jugadores.map((j) => empacarCosa(j, CAMPOS_JUGADOR));
  for (const nombre in CAMPOS) {
    const cuanto = UN_DECIMAL.includes(nombre) ? 10 : 100;
    m[nombre] = partida[nombre].map((cosa) => {
      if (nombre !== "enemigos") return empacarCosa(cosa, CAMPOS[nombre], cuanto);
      const lista = empacarCosa(cosa, cosa.jefe ? CAMPOS_JEFE : CAMPOS.enemigos, cuanto);
      lista[1] = TIPOS_ENEMIGO.indexOf(cosa.tipo);
      return lista;
    });
  }
  return m;
}

// Lo que hace el amigo al recibirlo: pone todo en su partida, menos la posición de su propio animalito
// (esa la decide él). A lo que se mueve se le guarda dónde se estaba dibujando, para moverlo suavecito.
export function desempacar(partida, m, miIndice) {
  for (const c of CAMPOS_PARTIDA) partida[c] = m[c];
  partida.jugadores = m.jugadores.map((datos, i) => {
    const nuevo = desempacarCosa(datos, CAMPOS_JUGADOR);
    const viejo = partida.jugadores[i];
    if (viejo && i === miIndice) {
      // Mi animalito sigue donde yo lo tengo
      nuevo.x = viejo.x;
      nuevo.z = viejo.z;
      nuevo.angulo = viejo.angulo;
      nuevo.caminando = viejo.caminando;
    }
    if (viejo) { nuevo.dibX = viejo.dibX; nuevo.dibZ = viejo.dibZ; }
    return nuevo;
  });
  partida.jugador = partida.jugadores[miIndice];
  for (const nombre in CAMPOS) {
    const antes = new Map();
    for (const cosa of partida[nombre]) antes.set(cosa.id, cosa);
    partida[nombre] = m[nombre].map((datos) => {
      const esJefe = nombre === "enemigos" && datos[POSICION_JEFE] === 1;
      const cosa = desempacarCosa(datos, esJefe ? CAMPOS_JEFE : CAMPOS[nombre]);
      if (nombre === "enemigos") cosa.tipo = TIPOS_ENEMIGO[cosa.tipo];
      const vieja = antes.get(cosa.id);
      if (vieja) { cosa.dibX = vieja.dibX; cosa.dibZ = vieja.dibZ; }
      return cosa;
    });
  }
  partida.eventos = partida.eventos.concat(m.eventos);
}

// Mueve suavecito el dibujo de algo hacia donde de verdad está (sin esto se vería a saltos)
export function suavizar(cosa, dt) {
  if (cosa.dibX === undefined) { cosa.dibX = cosa.x; cosa.dibZ = cosa.z; return; }
  const f = 1 - Math.exp(-dt * 15);
  cosa.dibX += (cosa.x - cosa.dibX) * f;
  cosa.dibZ += (cosa.z - cosa.dibZ) * f;
}

// Entre un mensaje y otro el amigo adelanta por su cuenta lo que es fácil de adivinar:
// los proyectiles siguen derecho, las mechas de las bombas se queman, el cohete vuela...
export function avanzarLocal(partida, dt) {
  partida.tiempo += dt;
  for (const e of partida.enemigos) suavizar(e, dt);
  for (const lista of [partida.galletas, partida.huellitasSueltas, partida.comidas, partida.objetos]) {
    for (const cosa of lista) { suavizar(cosa, dt); cosa.edad += dt; }
  }
  for (const lista of [partida.proyectiles, partida.balas]) {
    for (const p of lista) { p.x += p.vx * dt; p.z += p.vz * dt; }
  }
  for (const b of partida.bombas) {
    if (b.vuelo > 0) b.vuelo = Math.max(0, b.vuelo - dt);
    else b.mecha = Math.max(0, b.mecha - dt);
  }
  for (const c of partida.cohetes) c.vuelo = Math.min(c.total, c.vuelo + dt);
  for (const l of partida.laseres) {
    l.angulo += l.gira * dt;
    l.aviso = Math.max(0, l.aviso - dt);
  }
}
