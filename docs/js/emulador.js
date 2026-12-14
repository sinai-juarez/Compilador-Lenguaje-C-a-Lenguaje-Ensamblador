// Prepara el ensamblador de ARM, MIPS y RISC-V para correrlo en un emulador en línea (CPUlator).
// Funciones sin DOM (se prueban con node --test).
//
// El compilador termina el programa como lo espera su procesador: ARM con `svc #0`
// (exit de Linux) y MIPS con `syscall` 17 (exit2 de MARS). Un emulador sin Linux no sabe
// qué hacer con `svc`, y no todos los simuladores tipo SPIM tienen la llamada 17. RISC-V (el del
// procesador "RISC-V con Pipelining", que no tiene ecall) guarda el resultado en la palabra 0 de la
// RAM, que en el emulador es código. Aquí se cambia solo ese final y se agrega un encabezado que
// explica cómo usar el código.
//
// ARM y MIPS se muestran ya preparados (AL_COMPILAR). RISC-V se muestra tal como lo ejecuta su
// procesador y se prepara solo al copiarlo con el botón Emular.

export const EMULADORES = {
  arm: {
    nombre: "CPUlator ARMv7",
    url: "https://cpulator.01xz.net/?sys=arm",
  },
  mips: {
    nombre: "CPUlator MIPS32 (SPIM)",
    url: "https://cpulator.01xz.net/?sys=mipsr5-spim",
  },
  riscv: {
    nombre: "CPUlator RISC-V RV32 (SPIM)",
    url: "https://cpulator.01xz.net/?sys=rv32-spim",
  },
};

/** Destinos cuyo ensamblador se muestra ya preparado para el emulador. */
export const AL_COMPILAR = new Set(["arm", "mips"]);

// Final que imprime el resultado de main (a0) y termina, con las llamadas tipo SPIM de CPUlator.
const FIN_RISCV = (s) => [
  `${s}li a7, 1              # print_int: muestra el resultado de main`,
  `${s}ecall`,
  `${s}li a0, 10             # '\\n'`,
  `${s}li a7, 11             # print_char`,
  `${s}ecall`,
  `${s}li a7, 10             # exit`,
  `${s}ecall`,
].join("\n");

const ENCABEZADO_RISCV = [
  "# ==============================================================",
  "# RISC-V: el mismo programa del procesador RISC-V con Pipelining.",
  "# Solo cambia el final: en vez de guardar a0 en la RAM, lo imprime.",
  "# Programa completo: se ensambla y se ejecuta tal cual.",
  "# Emulador: CPUlator RISC-V  https://cpulator.01xz.net/?sys=rv32-spim",
  "#   (también corre en RARS)",
  "#   1) Pega este código en el editor   2) Compile and Load (F5)",
  "#   3) Continue (F3). El resultado de main se imprime en la consola",
  "#      y lo impreso con printf queda en la memoria desde __salida.",
  "# ==============================================================",
];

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
  riscv: ENCABEZADO_RISCV,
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
  // RISC-V: la pila la pone el emulador (16 KB caería encima del código o los datos) y el
  // resultado, en lugar de ir a la palabra 0 de la RAM (en el emulador ahí está el código), se imprime.
  riscv: [
    /^([ \t]*)li sp, \d+[^\n]*\n([\s\S]*?)^([ \t]*)sw a0, 0\(zero\)[^\n]*$/m,
    (_, s, medio, s2) => `${s}# (la pila la prepara el emulador)\n${medio}${FIN_RISCV(s2)}`,
  ],
};

// Comentario de la primera línea que ya no es cierto en la versión para el emulador.
const COMENTARIOS_VIEJOS = {
  arm: /^[ \t]*@ Al terminar main se llama a exit\(r0\)[^\n]*\n/m,
  mips: /^[ \t]*# Se puede ejecutar en MARS[^\n]*\n/m,
  riscv: /^[ \t]*# Al terminar, el resultado de main queda en a0[^\n]*\n/m,
};

/** Devuelve el ensamblador listo para el emulador. Un destino sin emulador, o un texto que ya
 *  está preparado o tiene un formato desconocido, regresa sin cambios. */
export function paraEmulador(asm, destino) {
  if (!asm || !FINALES[destino]) return asm;
  const [patron, reemplazo] = FINALES[destino];
  if (!patron.test(asm)) return asm;   // formato desconocido: mejor no tocarlo
  const cuerpo = asm.replace(patron, reemplazo).replace(COMENTARIOS_VIEJOS[destino], "");
  return `${ENCABEZADO[destino].join("\n")}\n${cuerpo}`;
}
