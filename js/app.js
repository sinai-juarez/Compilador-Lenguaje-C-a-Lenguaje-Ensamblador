// v4.3 (v4.2 + destino RV32I para el procesador de "RISC-V con Pipelining") · Tres páginas: 1 código C (#editor) → 2 compilación y ensamblador (#compilado) → 3 VHDL (#vhdl).
// La lógica de compilación, el worker de Pyodide y los IDs que usan los demás módulos vienen de la v4.0.
// El último resultado se guarda en sessionStorage: recargar o ir y volver con el historial no lo pierde.
import { crearCompilador } from "./compilador-cliente.js";
import { crearEditor } from "./editor.js";
import { EXTENSION, nombreDescarga, textoError, filasTokens } from "./formato.js";
import { iniciarMenu } from "./menu-programas.js";
import { normalizarNombre } from "./programas.js";
import { escapar, resaltarAsm, resaltarVhdl } from "./resaltado.js";
import { dibujarGrafo } from "./arbol-grafo.js";
import { iniciarVistas, VISTAS_APP } from "./vistas.js";
import { EMULADORES, paraEmulador } from "./emulador.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const NOMBRES = { riscv: "RISC-V", arm: "ARM", mips: "MIPS", rv32i: "RISC-V básico" };
const ARQ = {
  riscv: { sub: "RV32IM", registros: 32 },
  arm: { sub: "ARMv7-A", registros: 16 },
  mips: { sub: "MIPS32", registros: 32 },
  rv32i: { sub: "RISC-V con Pipelining", registros: 32, chip: "RV32I" },
};
const sinMovimiento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Preferencias (localStorage puede no existir) ----------
export function leerPref(clave) {
  try { return localStorage.getItem(clave); } catch { return null; }
}
export function guardarPref(clave, valor) {
  try { localStorage.setItem(clave, valor); } catch { /* sin almacenamiento: se ignora */ }
}
// Las preferencias de la interfaz de la v4.2 llevan su propio prefijo, para no mezclarse con la v4.0
// (las dos versiones comparten origen en el servidor local). Código, nombre y destino sí se comparten.
const PREF = "cc43.";
const CLAVE_RESULTADO = `${PREF}resultado`;

// ---------- Estado ----------
const estado = {
  destino: ["riscv", "arm", "mips", "rv32i"].includes(leerPref("cc.destino")) ? leerPref("cc.destino") : "riscv",
  pestana: "ensamblador",
  resultado: null,        // última compilación correcta
  codigoCompilado: null,  // el código C de esa compilación (para saber si quedó vieja)
  compilando: false,
  listo: false,
  pendiente: false,       // se pidió compilar mientras el compilador cargaba
  nombre: leerPref("cc.nombre") || "collatz.c",
};

const ejemplos = await fetch("data/ejemplos.json").then((r) => r.json()).catch(() => ({}));
const codigoGuardado = leerPref("cc.codigo");
const editor = crearEditor($("#editor"), codigoGuardado ?? ejemplos["collatz.c"] ?? "int main() {\n    return 0;\n}\n",
  { alCompilar: () => compilar() });

// ---------- Guardado automático del código (en este navegador) ----------
let temporizador;
function ponerGuardado(cambios) {
  $("#indicador-archivo").dataset.estado = cambios ? "cambios" : "guardado";
  $("#estado-guardado").textContent = cambios ? "Guardando…" : "Guardado";
  $("#indicador-archivo").title = cambios ? "Cambios sin guardar" : "Guardado en este navegador";
  $("#indicador-archivo").setAttribute("aria-label", $("#indicador-archivo").title);
}
editor.alCambiar((codigo) => {
  ponerGuardado(true);
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { guardarPref("cc.codigo", codigo); ponerGuardado(false); }, 300);
  marcarObsoleta();
});

// ---------- Consola (cajón) y barra de estado ----------
function abrirConsola(abrir) {
  const panel = $("#consola-panel");
  panel.classList.toggle("abierta", abrir);
  panel.inert = !abrir;
  $("#btn-consola").setAttribute("aria-expanded", String(abrir));
}
const consolaAbierta = () => $("#consola-panel").classList.contains("abierta");
function consola(lineas) {
  $("#consola").replaceChildren(...lineas.map(({ clase, texto, linea, columna }) => {
    const div = document.createElement("div");
    div.className = `linea ${clase}`;
    div.textContent = texto;
    if (linea) {
      div.classList.add("clic");
      div.title = "Ir a la línea";
      div.addEventListener("click", () => { location.hash = "editor"; editor.irA(linea, columna); });
    }
    return div;
  }));
  // La barra de estado resume la primera línea; la insignia cuenta errores y avisos (siempre ocupa su lugar).
  const primera = lineas[0];
  const est = $("#estado");
  est.textContent = primera ? primera.texto : "";
  est.className = `estado ${primera?.clase || ""}`;
  const problemas = lineas.filter((l) => l.clase === "error" || l.clase === "aviso").length;
  const insignia = $("#insignia");
  insignia.dataset.vacia = String(problemas === 0);
  insignia.textContent = String(problemas);
  insignia.classList.toggle("error", lineas.some((l) => l.clase === "error"));
  // El cajón solo se abre solo cuando hay errores.
  if (lineas.some((l) => l.clase === "error")) abrirConsola(true);
}
$("#btn-consola").addEventListener("click", () => abrirConsola(!consolaAbierta()));
$("#estado").addEventListener("click", () => abrirConsola(true));
$("#btn-cerrar-consola").addEventListener("click", () => { abrirConsola(false); $("#btn-consola").focus(); });
$("#btn-limpiar").addEventListener("click", () => consola([]));

// ---------- Indicador deslizante del selector de arquitectura ----------
function moverIndicador(ind, boton, { instantaneo = false } = {}) {
  if (!boton || !boton.offsetWidth) return;
  ind.classList.toggle("sin-transicion", instantaneo || sinMovimiento());
  ind.style.width = `${boton.offsetWidth}px`;
  ind.style.transform = `translateX(${boton.offsetLeft}px)`;
}
const indSeg = $(".wb-seg-ind");
const BOTONES_DESTINO = $$(".selector button");
const medirSelector = () => moverIndicador(indSeg, BOTONES_DESTINO.find((b) => b.getAttribute("aria-checked") === "true"), { instantaneo: true });

// ---------- Ilustración del chip (página 1) ----------
let tChip;
function pintarChip(d, animar) {
  const svg = $(".ap-chip");
  const poner = () => {
    $("#ilus-arq").textContent = ARQ[d].chip ?? NOMBRES[d];
    $("#ilus-sub").textContent = ARQ[d].sub;
    $("#ilus-reg").textContent = `${ARQ[d].registros} registros`;
  };
  clearTimeout(tChip);
  if (!animar || sinMovimiento()) { poner(); svg.classList.remove("ap-cambiando"); return; }
  svg.classList.add("ap-cambiando");             // el texto se desvanece, cambia y vuelve
  tChip = setTimeout(() => { poner(); svg.classList.remove("ap-cambiando"); }, 150);
}

// ---------- Selector de destino ----------
function ponerDestino(d, { instantaneo = false } = {}) {
  const cambio = d !== estado.destino;
  estado.destino = d;
  document.body.dataset.destino = d;
  guardarPref("cc.destino", d);
  let elegido;
  for (const b of BOTONES_DESTINO) {
    const si = b.dataset.destino === d;
    b.setAttribute("aria-checked", String(si));
    b.tabIndex = si ? 0 : -1;
    if (si) elegido = b;
  }
  moverIndicador(indSeg, elegido, { instantaneo });
  pintarChip(d, cambio && !instantaneo);
  $("#dato-destino").textContent = NOMBRES[d];
  $("#dato-registros").textContent = String(ARQ[d].registros);
  $("#dato-asm").textContent = nombreDescarga(d, "asm");
  $("#dato-vhd").textContent = nombreDescarga(d, "vhd");
  marcarObsoleta();
}
BOTONES_DESTINO.forEach((b, i) => {
  b.addEventListener("click", () => { if (b.dataset.destino !== estado.destino) ponerDestino(b.dataset.destino); });
  // radiogroup: flechas entre opciones
  b.addEventListener("keydown", (e) => {
    const paso = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    const sig = BOTONES_DESTINO[(i + paso + BOTONES_DESTINO.length) % BOTONES_DESTINO.length];
    sig.focus();
    sig.click();
  });
});

// ---------- Etapas del pipeline: qué muestra cada una ----------
const VISTAS_FASE = {
  tokens: ["Tokens", "Lo que produce el análisis léxico", "LEX"],
  arbol: ["Árbol sintáctico", "Clic en un nodo para plegarlo; el nombre sobre cada línea es el campo del padre", "AST"],
  semantico: ["Árbol con tipos", "El análisis semántico agrega el tipo de cada expresión (: int, : char…)", "SEM"],
  tac: ["Código de tres direcciones", "Representación intermedia, igual para las tres arquitecturas", "TAC"],
  ensamblador: ["Ensamblador generado", "Programa completo, listo para ensamblar o emular", "ASM"],
  codigo_maquina: ["Código máquina", "Dirección, palabra de 32 bits e instrucción", "HEX"],
};

function textoPestana(p) {
  const r = estado.resultado;
  if (!r) return "";
  if (p === "tokens") return filasTokens(r.tokens).map((t) => `${t.tipo}\t${t.valor}\t${t.linea}:${t.columna}`).join("\n");
  if (p === "semantico") return r.arbol || "";
  return r[p] || "";
}

function pintarSalida({ animar = false } = {}) {
  const p = estado.pestana;
  const s = $("#salida");
  const r = estado.resultado;
  const [titulo, detalle, chip] = VISTAS_FASE[p];
  $("#titulo-fase").textContent = p === "ensamblador" && r ? `Ensamblador ${NOMBRES[r.destino]}` : titulo;
  $("#detalle-fase").textContent = detalle;
  $("#detalle-fase").title = detalle;
  $("#chip-etapa").textContent = chip;
  if (!r) return;
  if (p === "tokens") {
    const filas = filasTokens(r.tokens).map((t) =>
      `<tr><td>${escapar(String(t.tipo))}</td><td>${escapar(String(t.valor))}</td><td>${t.linea}</td><td>${t.columna}</td></tr>`).join("");
    s.innerHTML = `<table class="tabla-tokens"><thead><tr><th>Tipo</th><th>Valor</th><th>Línea</th><th>Columna</th></tr></thead><tbody>${filas}</tbody></table>`;
  } else if (p === "arbol" || p === "semantico") {
    // Sintáctico: sin tipos. Semántico: con los tipos que agregó el análisis.
    const texto = p === "arbol" ? (r.arbol || "").replace(/\s+: [^\n]+/g, "") : r.arbol;
    dibujarGrafo(s, texto);
  } else {
    const pre = document.createElement("pre");
    if (p === "ensamblador") pre.innerHTML = resaltarAsm(r.ensamblador || "", r.destino);
    else pre.textContent = r[p] || "";
    s.replaceChildren(pre);
  }
  s.scrollTop = 0;
  if (animar && !sinMovimiento()) {
    s.classList.remove("ap-cambio-etapa");
    void s.offsetWidth;   // reinicia la animación
    s.classList.add("ap-cambio-etapa");
  }
}

const cinta = $("#cinta");
const BOTONES_FASE = $$("#cinta button");
const FASES = BOTONES_FASE.map((b) => b.dataset.fase);

function pintarCinta(estadoCinta, faseError) {
  cinta.classList.toggle("trabajando", estadoCinta === "trabajando");
  const hasta = estadoCinta === "ok" ? FASES.length : FASES.indexOf(faseError);
  BOTONES_FASE.forEach((b, i) => {
    b.classList.toggle("hecha", estadoCinta !== "trabajando" && i < hasta);
    b.classList.toggle("fallo", estadoCinta === "error" && i === hasta);
    const detalle = b.classList.contains("hecha") ? "completa" : b.classList.contains("fallo") ? "aquí se detuvo" : "pendiente";
    b.setAttribute("aria-label", `${i + 1}. ${b.dataset.fase}: ${detalle}`);
  });
}

function elegirFase(vista, { animar = true } = {}) {
  estado.pestana = vista;
  guardarPref(`${PREF}fase`, vista);
  for (const b of BOTONES_FASE) {
    const elegido = b.dataset.vistaFase === vista;
    b.setAttribute("aria-selected", String(elegido));
    b.tabIndex = elegido ? 0 : -1;
    if (elegido && b.offsetParent) b.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  pintarSalida({ animar });
}
BOTONES_FASE.forEach((b, i) => {
  b.addEventListener("click", () => { if (b.dataset.vistaFase !== estado.pestana) elegirFase(b.dataset.vistaFase); });
  // tablist vertical: flechas arriba/abajo (e izquierda/derecha cuando la cinta es horizontal)
  b.addEventListener("keydown", (e) => {
    const paso = ["ArrowDown", "ArrowRight"].includes(e.key) ? 1 : ["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 0;
    if (!paso || e.altKey) return;
    e.preventDefault();
    const sig = BOTONES_FASE[(i + paso + BOTONES_FASE.length) % BOTONES_FASE.length];
    sig.focus();
    elegirFase(sig.dataset.vistaFase);
  });
});
pintarCinta("pendiente");
elegirFase(VISTAS_FASE[leerPref(`${PREF}fase`)] ? leerPref(`${PREF}fase`) : "ensamblador", { animar: false });

// ---------- Acciones del ensamblador y emulador ----------
function pintarAccionesAsm() {
  const d = estado.resultado?.destino ?? estado.destino;
  $("#ext-asm").textContent = EXTENSION[d];
  $("#ind-destino").textContent = NOMBRES[d];
  const emu = EMULADORES[d];
  const enlace = $("#enlace-emulador");
  enlace.hidden = !emu;
  if (emu) {
    enlace.href = emu.url;
    enlace.title = `Copia el ensamblador y abre ${emu.nombre} en otra pestaña`;
    enlace.setAttribute("aria-label", `Emular en ${emu.nombre} (copia el código y abre otra pestaña)`);
  }
  if (estado.resultado) enlace.removeAttribute("aria-disabled");
  else enlace.setAttribute("aria-disabled", "true");
}

// ---------- Página 3: VHDL (siempre el procesador RISC-V con el programa en la ROM) ----------
function pintarVhdl() {
  const r = estado.resultado;
  if (!r) return;
  const archivo = nombreDescarga(r.destino, "vhd");
  const lineas = r.vhdl.split("\n").length;
  const kb = new Blob([r.vhdl]).size / 1024;
  $("#meta-archivo").textContent = archivo;
  $("#meta-archivo").title = archivo;
  $("#meta-lineas").textContent = lineas.toLocaleString("es");
  $("#meta-kb").textContent = `${kb.toFixed(1)} KB`;
  const repo = r.destino === "rv32i";
  $("#meta-arq").textContent = repo ? "RV32I (RISC-V con Pipelining)" : "RV32IM";
  $("#t-hw").textContent = repo ? "Programa para RISC-V con Pipelining" : "Procesador segmentado RISC-V";
  $("#desc-hw").textContent = repo
    ? "Para el procesador del repositorio RISC-V con Pipelining, sin modificarlo: su Procesador.vhd con esta ROM y esta RAM. Simula cfg_Programa_Compilado."
    : "5 etapas (IF, ID, EX, MEM, WB) con adelantamiento y detección de riesgos. Tu programa va compilado a RISC-V en la ROM.";
  $("#desc-vhdl").textContent = repo
    ? "ROM con tu programa, RAM con los datos, testbench y configuration en un solo archivo"
    : "Paquetes, procesador, ROM con tu programa y testbench en un solo archivo";
  $("#titulo-vhdl").textContent = archivo;
  const pre = document.createElement("pre");
  pre.className = "vhd";
  pre.innerHTML = resaltarVhdl(r.vhdl);
  $("#salida-vhdl").replaceChildren(pre);
}

// ---------- Resultado: pintarlo, guardarlo en la sesión y marcarlo si quedó viejo ----------
function marcarObsoleta() {
  if (!estado.resultado) return;
  const vieja = editor.obtener() !== estado.codigoCompilado || estado.destino !== estado.resultado.destino;
  for (const id of ["#salida", "#salida-vhdl"]) $(id).classList.toggle("obsoleta", vieja);
  $("#meta-compilacion").textContent = vieja
    ? "El código o el destino cambió: vuelve a compilar"
    : `${estado.resultado.ms} ms · ${estado.nombre}`;
}

function pintarResultado() {
  const r = estado.resultado;
  pintarAccionesAsm();
  for (const id of ["#btn-copiar", "#btn-asm", "#btn-copiar-vhdl", "#btn-vhdl"]) $(id).disabled = !r;
  $("#p2-contenido").hidden = !r;
  $("#vacio-compilado").hidden = Boolean(r);
  $("#p3-contenido").hidden = !r;
  $("#vacio-vhdl").hidden = Boolean(r);
  if (r) $("#btn-ir-vhdl").removeAttribute("aria-disabled");
  else $("#btn-ir-vhdl").setAttribute("aria-disabled", "true");
  pintarPasos();
  if (!r) return;
  pintarSalida();
  pintarVhdl();
  marcarObsoleta();
}

function guardarSesion() {
  try {
    sessionStorage.setItem(CLAVE_RESULTADO, JSON.stringify({ r: estado.resultado, codigo: estado.codigoCompilado }));
  } catch { /* sin almacenamiento de sesión (o resultado muy grande): queda solo en memoria */ }
}
function leerSesion() {
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE_RESULTADO) || "null");
    if (g?.r?.ok && g.r.vhdl) { estado.resultado = g.r; estado.codigoCompilado = g.codigo; }
  } catch { /* nada guardado */ }
}

// ---------- Pasos del flujo en la cabecera (1 → 2 → 3) ----------
let vistaActual = "inicio";
function pintarPasos() {
  const i = VISTAS_APP.indexOf(vistaActual);
  for (const a of $$(".ap-paso")) {
    const j = VISTAS_APP.indexOf(a.dataset.paso);
    const bloqueado = j > 0 && !estado.resultado;
    if (j === i) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    a.classList.toggle("hecho", i >= 0 && j < i);
    if (bloqueado) {
      a.setAttribute("aria-disabled", "true");
      a.title = "Compila primero el código C";
    } else {
      a.removeAttribute("aria-disabled");
      a.removeAttribute("title");
    }
  }
}
// Sin compilación, los pasos 2 y 3 no navegan (el botón Compilar es el camino).
for (const a of $$(".ap-paso, #btn-ir-vhdl")) {
  a.addEventListener("click", (e) => {
    if (a.getAttribute("aria-disabled") === "true") {
      e.preventDefault();
      consola([{ clase: "aviso", texto: "Compila primero: presiona Compilar (Ctrl+Enter) en el paso 1." }]);
    }
  });
}

// ---------- Transición de compilación (compuertas y bits) ----------
function mostrarTransicion(mostrar, texto) {
  if (texto) $("#transicion-texto").textContent = texto;
  $("#transicion").classList.toggle("activa", mostrar);
}

// ---------- Compilar ----------
const compilador = crearCompilador({
  alProgreso: (texto) => { $("#carga-texto").textContent = texto; },
  alListo: () => {
    estado.listo = true;
    $("#carga").classList.add("oculta");
    $("#btn-compilar").disabled = false;
    $("#led-runtime").dataset.estado = "listo";
    if (estado.pendiente) {
      estado.pendiente = false;
      compilar();
    } else {
      consola([{ clase: "info", texto: "Compilador listo. Presiona Compilar o Ctrl+Enter." }]);
    }
  },
  alFallo: (texto) => {
    const t = document.querySelector(".tarjeta");
    t.classList.add("fallo");
    t.querySelector("h2").textContent = "No se pudo cargar el compilador";
    $("#carga-texto").textContent = `${texto}. Revisa tu conexión y recarga.`;
    t.querySelector(".giro").hidden = true;
    $("#led-runtime").dataset.estado = "fallo";
    consola([{ clase: "error", texto: `No se pudo cargar el compilador: ${texto}` }]);
  },
});

export async function compilar() {
  if (!estado.listo) {
    // Todavía carga Pyodide: se recuerda el pedido y se compila al terminar la carga.
    estado.pendiente = true;
    if (location.hash !== "#editor") location.hash = "editor";
    consola([{ clase: "info", texto: `El compilador se está cargando; compilará para ${NOMBRES[estado.destino]} en cuanto esté listo…` }]);
    return;
  }
  if (estado.compilando) return;
  estado.compilando = true;
  const destino = estado.destino;
  const codigo = editor.obtener();
  const boton = $("#btn-compilar");
  // El botón conserva su etiqueta y su ancho: solo el ícono cambia a un giro.
  boton.setAttribute("aria-busy", "true");
  consola([{ clase: "info", texto: `Compilando para ${NOMBRES[destino]}…` }]);
  pintarCinta("trabajando");
  mostrarTransicion(true, `Compilando para ${NOMBRES[destino]}…`);

  // La animación dura al menos 350 ms, aunque el compilador termine antes.
  const [r] = await Promise.all([compilador.compilar(codigo, destino), esperar(sinMovimiento() ? 0 : 350)]);
  estado.compilando = false;
  boton.removeAttribute("aria-busy");
  mostrarTransicion(false);

  const avisos = (r.avisos || []).map((a) => ({
    clase: "aviso", texto: `⚠ aviso · línea ${a.linea}: ${a.mensaje}`, linea: a.linea,
  }));

  if (r.ok) {
    // ARM y MIPS: el ensamblador queda completo para correrlo en el emulador (encabezado y final
    // sin svc / syscall 17). El código máquina y el VHDL no cambian.
    r.ensamblador = paraEmulador(r.ensamblador, r.destino);
    estado.resultado = r;
    estado.codigoCompilado = codigo;
    editor.marcarError(null);
    pintarCinta("ok");
    if (estado.pestana !== "ensamblador") elegirFase("ensamblador", { animar: false });
    pintarResultado();
    guardarSesion();
    const k = avisos.length;
    consola([{ clase: "exito", texto: `✓ Compilado para ${NOMBRES[destino]} en ${r.ms} ms · ${k} aviso${k === 1 ? "" : "s"}` }, ...avisos]);
    if (location.hash !== "#compilado") location.hash = "compilado";
  } else {
    // El error se queda en el paso 1: se marca la línea y se abre la consola.
    editor.marcarError(r.error.linea);
    pintarCinta("error", r.error.fase);
    if (location.hash !== "#editor") location.hash = "editor";
    consola([{ clase: "error", texto: `✗ ${textoError(r.error)}`, linea: r.error.linea, columna: r.error.columna }, ...avisos]);
  }
}
$("#btn-compilar").addEventListener("click", compilar);
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); compilar(); }
  // Alt+← vuelve al paso anterior, como el botón Atrás del navegador.
  if (e.altKey && e.key === "ArrowLeft" && VISTAS_APP.includes(vistaActual) && vistaActual !== "editor") {
    e.preventDefault();
    history.back();
  }
});

// Botones de arquitectura de la página de inicio ("Compilar para …"): eligen el destino y compilan.
for (const b of $$("[data-elegir-destino]")) {
  b.addEventListener("click", () => {
    location.hash = "editor";
    ponerDestino(b.dataset.elegirDestino, { instantaneo: true });
    compilar();
  });
}

// ---------- Descargas y copiar ----------
export function descargar(nombre, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("#btn-vhdl").addEventListener("click", () => {
  const r = estado.resultado;
  if (r) descargar(nombreDescarga(r.destino, "vhd"), r.vhdl);
});
$("#btn-asm").addEventListener("click", () => {
  const r = estado.resultado;
  if (r) descargar(nombreDescarga(r.destino, "asm"), r.ensamblador);
});
$("#btn-descargar-c").addEventListener("click", () => descargar(estado.nombre, editor.obtener()));

// "Copiar" → "Copiado": las dos etiquetas ocupan la misma celda, así el botón no cambia de ancho.
async function copiar(boton, texto) {
  try {
    await navigator.clipboard.writeText(texto);
    boton.dataset.copiado = "ok";
  } catch {
    boton.dataset.copiado = "error";
    consola([{ clase: "error", texto: "✗ No se pudo copiar al portapapeles: selecciona el texto y copia con Ctrl+C." }]);
  }
  clearTimeout(boton._t);
  boton._t = setTimeout(() => { delete boton.dataset.copiado; }, 1400);
}
$("#btn-copiar").addEventListener("click", () => copiar($("#btn-copiar"), textoPestana(estado.pestana)));
$("#btn-copiar-vhdl").addEventListener("click", () => copiar($("#btn-copiar-vhdl"), textoPestana("vhdl")));

// "Emular": copia el ensamblador y deja que el enlace abra el emulador en otra pestaña.
$("#enlace-emulador").addEventListener("click", (e) => {
  const texto = textoPestana("ensamblador");
  if (!texto) {
    e.preventDefault();
    consola([{ clase: "aviso", texto: "Compila primero: el botón Emular copia el ensamblador y abre el emulador." }]);
    return;
  }
  const nombre = EMULADORES[estado.resultado.destino]?.nombre ?? "el emulador";
  navigator.clipboard?.writeText(texto).then(() => consola([{
    clase: "exito",
    texto: `✓ Ensamblador copiado. En ${nombre}: borra el ejemplo, pega (Ctrl+V), Compile and Load (F5) y Continue (F3).`,
  }])).catch(() => consola([{
    clase: "error", texto: "✗ No se pudo copiar el ensamblador: usa el botón Copiar antes de pegarlo en el emulador.",
  }]));
});

// ---------- Menú de atajos ----------
function cerrarMenus() {
  $("#lista-atajos").hidden = true;
  $("#btn-atajos").setAttribute("aria-expanded", "false");
}
$("#btn-atajos").addEventListener("click", (e) => {
  e.stopPropagation();
  const abrir = $("#lista-atajos").hidden;
  $("#lista-atajos").hidden = !abrir;
  $("#btn-atajos").setAttribute("aria-expanded", String(abrir));
});
document.addEventListener("click", (e) => { if (!e.target.closest("#menu-atajos")) cerrarMenus(); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const habiaMenu = !$("#lista-atajos").hidden;
  cerrarMenus();
  if (!habiaMenu && consolaAbierta()) abrirConsola(false);
});

// ---------- Nombre del programa (título editable) ----------
const entradaNombre = $("#nombre-programa");
export function ponerNombre(nombre) {
  estado.nombre = nombre;
  entradaNombre.value = nombre;
  entradaNombre.size = Math.max(nombre.length, 6);
  document.title = `${nombre} · Compilador C a Ensamblador`;
  $("#ilus-archivo").textContent = nombre.length > 12 ? `${nombre.slice(0, 11)}…` : nombre;
  guardarPref("cc.nombre", nombre);
}
ponerNombre(estado.nombre);
entradaNombre.addEventListener("change", () => {
  const n = normalizarNombre(entradaNombre.value);
  ponerNombre(n ?? estado.nombre);
});
entradaNombre.addEventListener("input", () => { entradaNombre.size = Math.max(entradaNombre.value.length, 6); });
entradaNombre.addEventListener("keydown", (e) => {
  if (e.key === "Enter") entradaNombre.blur();
  if (e.key === "Escape") { entradaNombre.value = estado.nombre; entradaNombre.blur(); }
});

// ---------- Estado inicial: destino y resultado de la sesión ----------
ponerDestino(estado.destino, { instantaneo: true });
leerSesion();
if (estado.resultado) pintarCinta("ok");
pintarResultado();

// ---------- Menú de programas y navegación entre páginas ----------
let vistas;
const menu = iniciarMenu({
  editor, ejemplos, consola, ponerNombre, descargar,
  obtenerNombre: () => estado.nombre,
  alCambiarMios: () => vistas?.refrescarMios(),
});
vistas = iniciarVistas({
  ejemplos, menu,
  alMostrarEditor: () => {
    editor.enfocar?.();
    requestAnimationFrame(medirSelector);   // el selector se mide ya visible
  },
  alMostrar: (actual, anterior) => {
    vistaActual = actual;
    // Dirección de la transición: avanzar en el flujo entra por la derecha; volver, por la izquierda.
    const i = VISTAS_APP.indexOf(actual);
    const j = VISTAS_APP.indexOf(anterior);
    document.body.dataset.dir = i >= 0 && j >= 0 && i < j ? "atras" : "adelante";
    const vista = $(`#vista-${actual}`);
    if (i >= 0 && anterior && anterior !== actual && !sinMovimiento()) {
      vista.classList.remove("ap-entra");
      void vista.offsetWidth;   // reinicia la animación
      vista.classList.add("ap-entra");
    }
    if (i < 0) abrirConsola(false);
    cerrarMenus();
    pintarPasos();
  },
});
// La clase de entrada se quita al terminar, para que no se repita al volver a mostrar la vista.
for (const v of $$(".ap-vista")) {
  v.addEventListener("animationend", (e) => { if (e.target.parentElement === v) v.classList.remove("ap-entra"); });
}

document.fonts?.ready.then(medirSelector);
window.addEventListener("resize", medirSelector);

$("#btn-guardar-pie").addEventListener("click", () => menu.guardarActual());

export { editor, ejemplos, estado, consola, menu, vistas };
