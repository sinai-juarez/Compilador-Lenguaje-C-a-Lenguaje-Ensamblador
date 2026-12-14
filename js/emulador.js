// Prepara el ensamblador de ARM y MIPS para correrlo en un emulador en línea (CPUlator).
// Funciones sin DOM (se prueban con node --test).
//
// El compilador termina el programa como lo espera su procesador: ARM con `svc #0`
// (exit de Linux) y MIPS con `syscall` 17 (exit2 de MARS). Un emulador sin Linux no sabe
// qué hacer con `svc`, y no todos los simuladores tipo SPIM tienen la llamada 17. Aquí se
// cambia solo ese final y se agrega un encabezado que explica cómo usar el código.

export const EMULADORES = {
  arm: {
    nombre: "CPUlator ARMv7",
    url: "https://cpulator.01xz.net/?sys=arm",
  },
  mips: {
    nombre: "CPUlator MIPS32 (SPIM)",
    url: "https://cpulator.01xz.net/?sys=mipsr5-spim",
  },
};

const ENCABEZADO = {
  arm: [
    "@ ==============================================================",
    "@ Programa completo: se ensambla y se ejecuta tal cual.",
    "@ Emulador: CPUlator ARMv7  https://cpulator.01xz.net/?sys=arm",
    "@   1) Pega este código en el editor   2) Compile and Load (F5)",
    "@   3) Continue (F3). Al terminar, el resultado de main queda en r0",
    "@      y lo impreso con printf, en la memoria desde __salida.",
    "@ ==============================================================",
  ],
  mips: [
    "# ==============================================================",
    "# Programa completo: se ensambla y se ejecuta tal cual.",
    "# Emulador: CPUlator MIPS  https://cpulator.01xz.net/?sys=mipsr5-spim",
    "#   (también corre en MARS y QtSpim)",
    "#   1) Pega este código en el editor   2) Compile and Load (F5)",
    "#   3) Continue (F3). El resultado de main se imprime en la consola",
    "#      y lo impreso con printf queda en la memoria desde __salida.",
    "# ==============================================================",
  ],
};

// Final de `_start` que genera el compilador → final para el emulador.
const FINALES = {
  // svc #0 de Linux → ciclo infinito: el emulador se detiene ahí con el resultado en r0.
  arm: [
    /^([ \t]*)mov r7, #1[^\n]*\n[ \t]*svc #0[^\n]*\n_fin_programa:\n[ \t]*b _fin_programa[^\n]*$/m,
    (_, s) => [
      "_fin_programa:",
      `${s}b _fin_programa       @ fin: el resultado de main queda en r0`,
    ].join("\n"),
  ],
  // syscall 17 (solo MARS) → imprimir el resultado (1), salto de línea (11) y salir (10).
  mips: [
    /^([ \t]*)li \$v0, 17[^\n]*\n[ \t]*syscall[^\n]*$/m,
    (_, s) => [
      `${s}li $v0, 1             # print_int: muestra el resultado de main`,
      `${s}syscall`,
      `${s}li $a0, 10            # '\\n'`,
      `${s}li $v0, 11            # print_char`,
      `${s}syscall`,
      `${s}li $v0, 10            # exit`,
      `${s}syscall`,
    ].join("\n"),
  ],
};

// Comentario de la primera línea que ya no es cierto en la versión para el emulador.
const COMENTARIOS_VIEJOS = {
  arm: /^[ \t]*@ Al terminar main se llama a exit\(r0\)[^\n]*\n/m,
  mips: /^[ \t]*# Se puede ejecutar en MARS[^\n]*\n/m,
};

/** Devuelve el ensamblador listo para el emulador. RISC-V (u otro destino) no cambia. */
export function paraEmulador(asm, destino) {
  if (!asm || !FINALES[destino]) return asm;
  const [patron, reemplazo] = FINALES[destino];
  if (!patron.test(asm)) return asm;   // formato desconocido: mejor no tocarlo
  const cuerpo = asm.replace(patron, reemplazo).replace(COMENTARIOS_VIEJOS[destino], "");
  return `${ENCABEZADO[destino].join("\n")}\n${cuerpo}`;
}
