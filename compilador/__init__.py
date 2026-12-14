"""
Compilador de un subconjunto de C a ensamblador RISC-V, ARM y MIPS.

Uso desde Python (por ejemplo, desde la página web):

    from compilador import compilar
    r = compilar(codigo_c, "riscv", vhdl=True)   # "riscv", "arm", "mips" o "rv32i"
    if r["ok"]:
        print(r["ensamblador"])       # ensamblador de la arquitectura elegida
        print(r["vhdl"])              # procesador segmentado RISC-V + programa en VHDL

Destino "rv32i": RISC-V básico para el procesador del repositorio "RISC-V con Pipelining"
(solo tipo R, tipo I, lw/sw y saltos condicionales). Su VHDL no trae procesador: trae la
ROM, la RAM y una configuration para usar el Procesador.vhd de ese repositorio sin cambios.
    else:
        print(r["error"])
"""
from compilador.errores import ErrorCompilacion

DESTINOS = ("riscv", "arm", "mips", "rv32i")
EXTENSION = {"riscv": ".s", "arm": ".s", "mips": ".asm", "rv32i": ".s"}


def generador(destino):
    if destino == "riscv":
        from compilador.backends.riscv import generar
    elif destino == "arm":
        from compilador.backends.arm import generar
    elif destino == "mips":
        from compilador.backends.mips import generar
    elif destino == "rv32i":
        from compilador.backends.rv32i import generar
    else:
        raise ValueError(f"destino desconocido: {destino}")
    return generar


def compilar(codigo: str, destino: str = "riscv", vhdl: bool = False) -> dict:
    """
    Ejecuta todas las fases y devuelve el resultado de cada una:
      ok, error (fase, linea, columna, mensaje), avisos,
      tokens, arbol, tac, ensamblador
      y si vhdl=True: codigo_maquina (listado dirección/palabra/instrucción de la
      arquitectura elegida) y vhdl (SIEMPRE el procesador segmentado RISC-V; si el
      destino es MIPS o ARM, el programa de la ROM se genera en RISC-V)
    """
    from compilador.arbol import imprimir_arbol
    from compilador.intermedio import generar_tac
    from compilador.lexer import tokenize
    from compilador.parser import parse
    from compilador.semantico import analizar

    r = {"ok": False, "error": None, "avisos": [], "tokens": None,
         "arbol": None, "tac": None, "ensamblador": None, "destino": destino,
         "codigo_maquina": None, "vhdl": None}
    try:
        avisos = []
        tokens = tokenize(codigo, avisos)
        r["tokens"] = [(t.tipo, t.valor, t.linea, t.columna) for t in tokens]
        ast = parse(tokens)
        prog = analizar(ast)
        avisos.extend(prog.avisos)
        r["avisos"] = [{"linea": l, "mensaje": m} for l, m in avisos]
        r["arbol"] = imprimir_arbol(ast)
        tac = generar_tac(prog)
        r["tac"] = str(tac)
        r["ensamblador"] = generador(destino)(tac)
        if vhdl:
            from compilador.backends import vhdl as gen_vhdl
            r["codigo_maquina"] = gen_vhdl.listado(r["ensamblador"], destino)
        if vhdl and destino == "rv32i":
            from compilador.backends import vhdl_repo
            r["vhdl"] = vhdl_repo.generar(r["ensamblador"])
        elif vhdl:
            asm_riscv = r["ensamblador"] if destino == "riscv" else generador("riscv")(tac)
            r["vhdl"] = gen_vhdl.generar(asm_riscv, "riscv")
        r["ok"] = True
    except ErrorCompilacion as e:
        r["error"] = {"fase": e.fase, "linea": e.linea, "columna": e.columna,
                      "mensaje": e.mensaje, "texto": str(e)}
    return r
