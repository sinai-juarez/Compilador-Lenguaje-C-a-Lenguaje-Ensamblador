import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EMULADORES, AL_COMPILAR, paraEmulador } from "../docs/js/emulador.js";

// Salidas reales del compilador (main.py --todos) para ejemplos/prueba1.c
const salida = (nombre) => readFileSync(new URL(`../salida/${nombre}`, import.meta.url), "utf8");

test("los tres destinos tienen emulador", () => {
  assert.deepEqual(Object.keys(EMULADORES).sort(), ["arm", "mips", "riscv"]);
  for (const d of Object.keys(EMULADORES)) {
    assert.ok(EMULADORES[d].url.startsWith("https://cpulator.01xz.net/?sys="), d);
  }
  assert.equal(EMULADORES.riscv.url, "https://cpulator.01xz.net/?sys=rv32-spim");
});

test("solo ARM y MIPS se muestran ya preparados", () => {
  assert.deepEqual([...AL_COMPILAR].sort(), ["arm", "mips"]);
});

test("RISC-V: imprime el resultado en vez de guardarlo en la RAM y deja la pila al emulador", () => {
  const asm = salida("prueba1_riscv.s");
  const emu = paraEmulador(asm, "riscv");
  assert.notEqual(emu, asm);
  assert.doesNotMatch(emu, /sw a0, 0\(zero\)/);
  assert.doesNotMatch(emu, /li sp, 16384/);
  assert.doesNotMatch(emu, /palabra 0 de la RAM/);
  assert.match(emu, /_ret_0:\n\s+li a7, 1 .*\n\s+ecall\n(.*\n){3}\s+li a7, 10 .*\n\s+ecall\n_fin:/);
  assert.match(emu, /^# Emulador: CPUlator RISC-V {2}https:\/\/cpulator\.01xz\.net\/\?sys=rv32-spim$/m);
  // las llamadas siguen sin jal: es el mismo programa del procesador
  assert.match(emu, /addi ra, zero, 0 .*\n\s+beq zero, zero, main/);
  assert.ok(emu.includes(asm.slice(asm.indexOf("# ---------- función suma"))));
});

test("paraEmulador no cambia un texto ya preparado ni uno desconocido", () => {
  for (const [archivo, d] of [["prueba1_riscv.s", "riscv"], ["prueba1_arm.s", "arm"], ["prueba1_mips.asm", "mips"]]) {
    const una = paraEmulador(salida(archivo), d);
    assert.equal(paraEmulador(una, d), una, d);
  }
  assert.equal(paraEmulador("nop\n", "riscv"), "nop\n");
  assert.equal(paraEmulador("", "riscv"), "");
  assert.equal(paraEmulador("addi x1, x0, 1\n", "otro"), "addi x1, x0, 1\n");
});
