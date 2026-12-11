// sonido.js
// Sonidos y música hechos con el sintetizador del navegador (Web Audio).
// No usa archivos de audio: cada sonido es una o varias notas que se crean al momento.
// El navegador solo deja sonar después de que el jugador toca algo (por eso se inicia al darle "¡A jugar!").

let ctx = null;          // el "estudio de sonido" del navegador
let general = null;      // volumen de todo
let volEfectos = null;   // volumen de los efectos
let volMusica = null;    // volumen de la música
let silencio = false;
try { silencio = localStorage.getItem("animalSurvivorsSilencio") === "1"; } catch { /* sin almacenamiento */ }

export function iniciarSonido() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return; // el navegador no tiene sonido: el juego sigue igual
    }
    general = ctx.createGain();
    general.gain.value = silencio ? 0 : 1;
    general.connect(ctx.destination);
    volEfectos = ctx.createGain();
    volEfectos.gain.value = 0.55;
    volEfectos.connect(general);
    volMusica = ctx.createGain();
    volMusica.gain.value = 0.22;
    volMusica.connect(general);
  }
  if (ctx.state === "suspended") ctx.resume();
}

export function estaSilenciado() {
  return silencio;
}

export function alternarSilencio() {
  silencio = !silencio;
  try { localStorage.setItem("animalSurvivorsSilencio", silencio ? "1" : "0"); } catch { /* sin almacenamiento */ }
  if (general) general.gain.value = silencio ? 0 : 1;
  return silencio;
}

// ===== Piezas para armar sonidos =====
// Una nota: puede subir o bajar ("hasta") y se apaga suavecito
function nota({ frecuencia, hasta = null, duracion = 0.1, onda = "square", volumen = 0.2, retraso = 0, destino = volEfectos }) {
  if (!ctx) return;
  const t = ctx.currentTime + retraso;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = onda;
  osc.frequency.setValueAtTime(frecuencia, t);
  if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
  vol.gain.setValueAtTime(volumen, t);
  vol.gain.exponentialRampToValueAtTime(0.001, t + duracion);
  osc.connect(vol);
  vol.connect(destino);
  osc.start(t);
  osc.stop(t + duracion + 0.02);
}

// Un "shhh" (ruido) pasado por un filtro: sirve para zarpazos, fuego y golpes
let bufferRuido = null;
function ruido({ duracion = 0.1, volumen = 0.2, filtro = 2000, tipoFiltro = "bandpass", retraso = 0 }) {
  if (!ctx) return;
  if (!bufferRuido) {
    bufferRuido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const datos = bufferRuido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + retraso;
  const fuente = ctx.createBufferSource();
  fuente.buffer = bufferRuido;
  const f = ctx.createBiquadFilter();
  f.type = tipoFiltro;
  f.frequency.value = filtro;
  const vol = ctx.createGain();
  vol.gain.setValueAtTime(volumen, t);
  vol.gain.exponentialRampToValueAtTime(0.001, t + duracion);
  fuente.connect(f);
  f.connect(vol);
  vol.connect(volEfectos);
  fuente.start(t);
  fuente.stop(t + duracion + 0.02);
}

// Para que cuando vencen 10 ratas al tiempo no suenen 10 sonidos encima
const ultimaVez = {};
function sePuede(nombre, espera) {
  if (!ctx) return false;
  const ahora = ctx.currentTime;
  if (ultimaVez[nombre] && ahora - ultimaVez[nombre] < espera) return false;
  ultimaVez[nombre] = ahora;
  return true;
}

// ===== Los sonidos del juego =====
const sonidos = {
  galleta() {
    if (!sePuede("galleta", 0.05)) return;
    nota({ frecuencia: 1050, hasta: 1570, duracion: 0.08, onda: "sine", volumen: 0.12 });
  },
  vencida(ev) {
    if (ev.enemigo === "hiena" || ev.enemigo === "zorro") return; // para los jefes finales suena la música de victoria
    if (ev.jefe) {
      // ¡Venciste a la Ratota! Fanfarria
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
        nota({ frecuencia: f, duracion: 0.16, onda: "triangle", volumen: 0.2, retraso: i * 0.09 }));
      return;
    }
    if (!sePuede("vencida", 0.06)) return;
    nota({ frecuencia: 620, hasta: 180, duracion: 0.1, onda: "triangle", volumen: 0.16 }); // "pop"
  },
  mordida() {
    if (!sePuede("mordida", 0.2)) return;
    nota({ frecuencia: 220, hasta: 90, duracion: 0.16, onda: "square", volumen: 0.12 });
    ruido({ duracion: 0.08, volumen: 0.15, filtro: 900 });
  },
  comida() {
    [660, 880, 1175].forEach((f, i) => nota({ frecuencia: f, duracion: 0.12, onda: "sine", volumen: 0.16, retraso: i * 0.07 }));
  },
  nivel() {
    [523, 659, 784, 1047].forEach((f, i) => nota({ frecuencia: f, duracion: 0.14, onda: "triangle", volumen: 0.18, retraso: i * 0.08 }));
  },
  jefe() {
    // Corneta grave que avisa que llegó la Ratota
    for (let i = 0; i < 2; i++) {
      nota({ frecuencia: 147, hasta: 110, duracion: 0.45, onda: "sawtooth", volumen: 0.14, retraso: i * 0.55 });
      nota({ frecuencia: 220, hasta: 165, duracion: 0.45, onda: "square", volumen: 0.06, retraso: i * 0.55 });
    }
  },
  ataque(ev) {
    if (ev.forma === "arco") {
      if (sePuede("arco", 0.1)) ruido({ duracion: 0.09, volumen: 0.16, filtro: 3500 }); // zarpazo
    } else if (ev.forma === "cono") {
      ruido({ duracion: 0.35, volumen: 0.2, filtro: 700, tipoFiltro: "lowpass" });   // fuego
    } else if (ev.forma === "onda") {
      // "¡Guau!": dos notas que bajan
      nota({ frecuencia: 520, hasta: 300, duracion: 0.09, onda: "square", volumen: 0.12 });
      nota({ frecuencia: 470, hasta: 260, duracion: 0.11, onda: "square", volumen: 0.1, retraso: 0.1 });
    } else if (ev.forma === "aura") {
      if (sePuede("aura", 0.45)) nota({ frecuencia: 440, hasta: 520, duracion: 0.25, onda: "sine", volumen: 0.04 });
    }
  },
  disparo(ev) {
    if (ev.proyectil === "balon") nota({ frecuencia: 260, hasta: 520, duracion: 0.12, onda: "sine", volumen: 0.16 });  // boing
    else if (ev.proyectil === "burbuja") nota({ frecuencia: 500, hasta: 1300, duracion: 0.1, onda: "sine", volumen: 0.1 });
    else if (sePuede("basura", 0.08)) ruido({ duracion: 0.06, volumen: 0.1, filtro: 1800 });
  },
  hiena() {
    sonidos.jefe();
    setTimeout(() => sonidos.risa(), 900);
  },
  risa() {
    // "¡Ja, ja, ja, ja!" chillón y bajando
    [900, 820, 760, 700, 640].forEach((f, i) => {
      nota({ frecuencia: f, hasta: f * 0.75, duracion: 0.08, onda: "square", volumen: 0.1, retraso: i * 0.11 });
    });
  },
  furia() {
    nota({ frecuencia: 180, hasta: 90, duracion: 0.5, onda: "sawtooth", volumen: 0.16 });
    sonidos.risa();
  },
  explosion() {
    if (!sePuede("explosion", 0.08)) return;
    ruido({ duracion: 0.5, volumen: 0.35, filtro: 500, tipoFiltro: "lowpass" });
    nota({ frecuencia: 90, hasta: 35, duracion: 0.45, onda: "sine", volumen: 0.3 });
  },
  robots() {
    [300, 450, 300, 450].forEach((f, i) => nota({ frecuencia: f, duracion: 0.06, onda: "square", volumen: 0.07, retraso: i * 0.07 }));
  },
  victoria() {
    [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) =>
      nota({ frecuencia: f, duracion: i === 7 ? 0.6 : 0.14, onda: "triangle", volumen: 0.2, retraso: i * 0.14 }));
  },
  huellita(ev) {
    if (!sePuede("huellita", 0.08)) return;
    // ¡Tlin-tlin! Como de moneda
    nota({ frecuencia: 988, duracion: 0.08, onda: "square", volumen: 0.07 });
    nota({ frecuencia: 1319, duracion: 0.18, onda: "square", volumen: 0.07, retraso: 0.07 });
    if (ev.valor >= 5) nota({ frecuencia: 1760, duracion: 0.25, onda: "triangle", volumen: 0.08, retraso: 0.16 });
  },
  objeto() {
    nota({ frecuencia: 1320, hasta: 1760, duracion: 0.12, onda: "triangle", volumen: 0.15 });
  },
  poderListo() {
    [784, 988, 1175, 1568].forEach((f, i) => nota({ frecuencia: f, duracion: 0.12, onda: "triangle", volumen: 0.16, retraso: i * 0.06 }));
  },
  poder(ev) {
    // Un "¡fiuuu!" que sube para todos y algo propio de cada animalito
    nota({ frecuencia: 300, hasta: 1200, duracion: 0.3, onda: "sawtooth", volumen: 0.1 });
    if (ev.personaje === "pug") {
      nota({ frecuencia: 380, hasta: 180, duracion: 0.3, onda: "square", volumen: 0.18, retraso: 0.15 }); // ¡GUAU!
    } else if (ev.personaje === "panda" || ev.personaje === "dino") {
      ruido({ duracion: 0.5, volumen: 0.3, filtro: 400, tipoFiltro: "lowpass", retraso: 0.1 });
    } else if (ev.personaje === "pato") {
      ruido({ duracion: 1.2, volumen: 0.2, filtro: 1200, retraso: 0.05 }); // agua
    } else if (ev.personaje === "capibara") {
      [523, 659, 784].forEach((f, i) => nota({ frecuencia: f, duracion: 0.6, onda: "sine", volumen: 0.1, retraso: 0.1 + i * 0.15 }));
    } else if (ev.personaje === "mapache") {
      nota({ frecuencia: 900, duracion: 0.4, onda: "triangle", volumen: 0.14, retraso: 0.1 }); // ¡clang!
      nota({ frecuencia: 1350, duracion: 0.3, onda: "triangle", volumen: 0.08, retraso: 0.1 });
    } else if (ev.personaje === "pinguino") {
      nota({ frecuencia: 260, hasta: 780, duracion: 0.2, onda: "sine", volumen: 0.2, retraso: 0.1 });
    }
  },
  aterrizaje() {
    // ¡Tilín! El cascabel del gato
    [1568, 2093, 1568, 2093].forEach((f, i) => nota({ frecuencia: f, duracion: 0.15, onda: "sine", volumen: 0.12, retraso: i * 0.06 }));
    ruido({ duracion: 0.2, volumen: 0.2, filtro: 600, tipoFiltro: "lowpass" });
  },
  zorro() {
    sonidos.jefe();
    // "Mmm-jum": dos notas graves y engreídas
    nota({ frecuencia: 196, hasta: 247, duracion: 0.3, onda: "sawtooth", volumen: 0.1, retraso: 1.1 });
    nota({ frecuencia: 247, hasta: 165, duracion: 0.45, onda: "sawtooth", volumen: 0.1, retraso: 1.45 });
  },
  duo() {
    sonidos.jefe();
    setTimeout(() => sonidos.risa(), 900);
    nota({ frecuencia: 196, hasta: 247, duracion: 0.3, onda: "sawtooth", volumen: 0.1, retraso: 1.6 });
  },
  fusion() {
    // Ruido de máquina que se arma: golpes metálicos y un acorde grave
    [0, 0.2, 0.4, 0.6].forEach((r) => ruido({ duracion: 0.15, volumen: 0.25, filtro: 1500, retraso: r }));
    [98, 123, 147].forEach((f) => nota({ frecuencia: f, duracion: 1.2, onda: "sawtooth", volumen: 0.08, retraso: 0.8 }));
  },
  laserAviso() {
    nota({ frecuencia: 300, hasta: 1200, duracion: 0.9, onda: "sine", volumen: 0.06 }); // se va cargando
  },
  laser() {
    if (!sePuede("laser", 0.1)) return;
    nota({ frecuencia: 1500, hasta: 200, duracion: 0.3, onda: "sawtooth", volumen: 0.12 }); // ¡ziuuu!
  },
  embestida() {
    nota({ frecuencia: 120, hasta: 240, duracion: 0.7, onda: "square", volumen: 0.08 });
    ruido({ duracion: 0.6, volumen: 0.15, filtro: 600, retraso: 0.8 });
  },
  torretas() {
    [880, 660, 880].forEach((f, i) => nota({ frecuencia: f, duracion: 0.07, onda: "square", volumen: 0.06, retraso: i * 0.08 }));
  },
  disparoEnemigo(ev) {
    if (!sePuede("disparoEnemigo", 0.15)) return;
    if (ev.quien === "torreta") nota({ frecuencia: 900, hasta: 500, duracion: 0.06, onda: "square", volumen: 0.05 });
    else nota({ frecuencia: 400, hasta: 250, duracion: 0.08, onda: "sine", volumen: 0.07 }); // ¡ptu!
  },
  caos(ev) {
    // Sirena de alarma: sube y baja dos veces
    for (let i = 0; i < 2; i++) {
      nota({ frecuencia: 440, hasta: 880, duracion: 0.25, onda: "sawtooth", volumen: 0.07, retraso: i * 0.5 });
      nota({ frecuencia: 880, hasta: 440, duracion: 0.25, onda: "sawtooth", volumen: 0.07, retraso: i * 0.5 + 0.25 });
    }
    if (ev.caos === "estampida") ruido({ duracion: 1.5, volumen: 0.25, filtro: 300, tipoFiltro: "lowpass", retraso: 0.4 });
  },
  finalVencido() {
    sonidos.victoria();
  },
  tarjeta() {
    nota({ frecuencia: 880, hasta: 1320, duracion: 0.1, onda: "triangle", volumen: 0.15 });
  },
  fin() {
    [523, 440, 392, 330, 262].forEach((f, i) => nota({ frecuencia: f, duracion: 0.22, onda: "triangle", volumen: 0.18, retraso: i * 0.16 }));
  }
};

// Suena el efecto de un evento de la lógica (o uno con nombre, como "tarjeta")
export function sonar(evento) {
  const nombre = typeof evento === "string" ? evento : evento.tipo;
  if (sonidos[nombre]) sonidos[nombre](evento);
}

// ===== Música =====
// Una melodía alegre de 4 compases que se repite. Los números son notas (60 = Do central).
// null = silencio. Cada posición dura una corchea.
const MELODIA = [
  72, null, 76, 79, null, 76, 74, null,  72, null, 76, 79, 84, null, 83, null,
  81, null, 77, 81, null, 79, 76, null,  74, 76, 77, 76, 74, null, 71, null,
  72, null, 76, 79, null, 76, 74, null,  72, null, 76, 79, 84, null, 86, null,
  84, null, 81, 79, null, 77, 76, null,  74, null, 71, 74, 72, null, null, null
];
// Bajo: una nota cada dos corcheas
const BAJO = [48, 48, 55, 55, 48, 48, 55, 55,  53, 53, 50, 50, 55, 55, 43, 43,
              48, 48, 55, 55, 48, 48, 55, 55,  53, 53, 55, 55, 48, 48, 48, 48];
const CORCHEA = 0.2; // segundos (150 pulsos por minuto)

let paso = 0;
let proximaNota = 0;
let reloj = null;

function frecuenciaDe(numero) {
  return 440 * Math.pow(2, (numero - 69) / 12);
}

// Programa las notas que vienen un poquito antes, para que suene parejito
function programar() {
  while (proximaNota < ctx.currentTime + 0.25) {
    const retraso = Math.max(0, proximaNota - ctx.currentTime);
    const m = MELODIA[paso % MELODIA.length];
    if (m !== null) nota({ frecuencia: frecuenciaDe(m), duracion: CORCHEA * 0.9, onda: "square", volumen: 0.07, retraso, destino: volMusica });
    if (paso % 2 === 0) {
      const b = BAJO[(paso / 2) % BAJO.length];
      nota({ frecuencia: frecuenciaDe(b), duracion: CORCHEA * 1.8, onda: "triangle", volumen: 0.16, retraso, destino: volMusica });
    }
    paso++;
    proximaNota += CORCHEA;
  }
}

export function empezarMusica() {
  if (!ctx || reloj) return;
  paso = 0;
  proximaNota = ctx.currentTime + 0.1;
  reloj = setInterval(programar, 100);
}

export function pararMusica() {
  clearInterval(reloj);
  reloj = null;
}
