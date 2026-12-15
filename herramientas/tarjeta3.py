"""Genera tarjeta/Tarjeta3.tex: guía visual de toda la página, una pantalla por hoja con nubes."""
import sys

SALIDA = sys.argv[1]

# Centro de cada nube (cm, y hacia abajo) y ancho del texto
SLOTS = {
    "T1": ((4.5, 4.2), 4.1), "T2": ((10.65, 4.15), 4.1), "T3": ((16.95, 4.15), 4.1), "T4": ((23.3, 4.2), 4.1),
    "L1": ((2.5, 8.9), 3.4), "L2": ((2.5, 13.8), 3.4),
    "R1": ((25.45, 8.9), 3.4), "R2": ((25.45, 13.8), 3.4),
    "B1": ((4.5, 18.95), 4.1), "B2": ((10.65, 19.1), 4.1), "B3": ((16.95, 19.1), 4.1), "B4": ((23.3, 18.95), 4.1),
}

# Cada pantalla: título, subtítulo, imagen, y nubes: (slot, (x, y) de la marca en la captura a 2420 px, título, texto, curva)
PANTALLAS = [
    dict(titulo="La portada", sub="Lo primero que se ve al abrir la página: qué es el compilador y a dónde ir",
         img="inicio.png", nubes=[
        ("T1", (371, 118), "Menú del sitio", r"\emph{Inicio}, \emph{Ejemplos} (con cuántos hay) y \emph{Mis programas}. Está arriba en todas las pantallas del sitio.", 10),
        ("T3", (2101, 118), "Modo claro u oscuro", "La luna o el sol cambia los colores. Si no eliges, la página sigue el modo de tu sistema.", -10),
        ("T4", (2262, 118), "Abrir editor", "Abre la guía paso a paso. Si ya elegiste ir directo al editor, te lleva al editor.", -10),
        ("L1", (600, 470), "Presentación", "Qué hace el compilador y para qué procesador genera el VHDL, con enlace a su repositorio.", 10),
        ("L2", (215, 1115), "Elegir arquitectura", "Baja a las tarjetas de RISC-V, ARM y MIPS; cada una abre el editor con ese procesador.", -10),
        ("B1", (508, 1115), "Cómo funciona", "Baja a las seis etapas del compilador, el C que acepta y cómo simular o emular el resultado.", 10),
        ("B2", (560, 1253), "Ver el diagrama completo", "Abre el dibujo del procesador en grande, en el color del modo que estés usando.", 10),
        ("R1", (1720, 700), "El procesador", r"El RISC-V con Pipelining: cinco etapas (IF, ID, EX, MEM y WB), unidad de riesgos y de adelantamiento.", -10),
        ("B3", (1215, 1250), "Cómo leer el diagrama", "Datos, control, adelantamiento y riesgos tienen su propio trazo; los recuadros muestran instrucciones de ejemplo.", -10),
    ]),
    dict(titulo="La portada, más abajo", sub="Al bajar aparecen los tres procesadores y cómo funciona el compilador",
         img="inicio-arq.png", nubes=[
        ("T2", (700, 169), "Arquitecturas destino", "Los tres procesadores para los que traduce el compilador. Se puede cambiar después en el editor.", 10),
        ("L1", (60, 520), "RISC-V", "Usa solo las instrucciones del procesador RISC-V con Pipelining, el que corre el VHDL.", 10),
        ("T3", (1200, 438), "ARM", r"La de casi todos los celulares. Su ensamblador se prueba en CPUlator.", -10),
        ("T4", (1900, 438), "MIPS", "La de los libros de Arquitectura de Computadoras. Corre en SPIM, MARS y QtSpim.", -10),
        ("L2", (920, 627), "Una instrucción de muestra", "Cómo se ve una suma en cada ensamblador, con los nombres de sus registros.", -10),
        ("B1", (420, 797), "Abrir con ese procesador", "Toda la tarjeta es un botón: abre el editor con esa arquitectura ya elegida.", 10),
        ("B2", (1050, 960), "El VHDL siempre es RISC-V", "Aunque compiles para ARM o MIPS, la ROM lleva la versión RISC-V de tu programa.", 10),
        ("B3", (900, 1353), "Lo que sigue", r"Las seis etapas, el C que acepta, cómo simular en Active-HDL, los emuladores y \emph{Compile su programa}.", -10),
    ]),
    dict(titulo="La guía paso a paso", sub="Para quien usa el compilador por primera vez: una pregunta y luego una pantalla a la vez",
         img="guia.png", nubes=[
        ("T3", (1470, 265), "¿Qué desea hacer?", "La guía empieza con una pregunta y después te lleva una pantalla a la vez.", -10),
        ("L1", (590, 420), "Probar con un ejemplo", "Eliges uno de los 18 programas ya escritos y ves cómo se traduce.", 10),
        ("R1", (1830, 420), "Escribir mi propio código", "Empiezas con un programa corto de muestra y lo cambias como quieras.", -10),
        ("B1", (800, 632), "Pasos con un ejemplo", r"1~elegir el ejemplo, 2~la arquitectura, 3~compilar, 4~revisar el resultado y 5~descargar el VHDL.", 10),
        ("B4", (1490, 632), "Pasos con tu código", r"Igual, pero el primer paso es escribir el programa. Si tiene un error, la guía te dice en qué línea.", -10),
        ("B3", (1570, 762), "Ir al editor completo", "Si ya conoces el compilador, te saltas la guía. La página recuerda tu elección.", -10),
    ]),
    dict(titulo="La guía, en marcha", sub="Así se ve cada paso; aquí, el paso 3: compilar el programa",
         img="guia-compilar.png", nubes=[
        ("T1", (640, 169), "En qué paso vas", "Paso 3 de 5. La barra marca los cinco pasos; los que ya pasaste quedan marcados.", 10),
        ("T4", (2010, 169), "Salir de la guía", "Te lleva al editor completo con el mismo programa.", -10),
        ("T2", (1050, 332), "Qué hacer aquí", "Cada pantalla dice en una o dos líneas qué hacer en ese paso.", 10),
        ("L1", (1473, 270), "Los otros pasos", "Elegir la arquitectura, revisar el ensamblador (copiar, descargar o emular) y descargar el VHDL.", 15),
        ("R1", (1580, 600), "Tu programa y el procesador", "El dibujo muestra tu archivo y el procesador elegido; se anima mientras compila.", -10),
        ("R2", (2060, 1077), "Compilar", "Un botón grande. Al terminar, la guía pasa sola al resultado.", -10),
        ("L2", (420, 1190), "Las seis etapas", "Se marcan una por una. Si hay un error, la etapa queda en rojo y te dice la línea.", -10),
        ("B1", (420, 1332), "Ver el código", "Despliega el programa que se va a compilar sin salir de la guía.", 10),
        ("B3", (1680, 1442), "Anterior y siguiente", r"Avanzas cuando el paso está listo; aquí el botón dice \emph{Ver el resultado}.", -10),
    ]),
    dict(titulo="Los ejemplos", sub="Los 18 programas de prueba, cada uno con lo que calcula y cómo recorre el procesador",
         img="ejemplos.png", nubes=[
        ("T1", (515, 118), "La galería", "Los programas con los que se probó el compilador. El número dice cuántos hay.", 10),
        ("T2", (620, 283), "Pasa el cursor", "La fila se abre sola al pasar el cursor (o al tocarla) y muestra los detalles.", 10),
        ("T4", (2090, 188), "Entrada y salida", "Cada fila resume los valores del código y lo que devuelve main.", -10),
        ("L1", (120, 430), "Qué hace", "Una descripción, la entrada, la salida esperada, el archivo y cuántas líneas tiene.", 10),
        ("L2", (470, 650), "Abrir en el editor", "Carga el programa en el editor para compilarlo o cambiarlo.", -10),
        ("R1", (1780, 480), "Flujo del algoritmo", "Un dibujo de lo que calcula: aquí el factorial, las llamadas de fib y los pasos del MCD.", -10),
        ("R2", (1760, 1100), "Ruta en el procesador", "Qué partes del RISC-V con Pipelining usa el programa: ALU, memoria de datos y saltos.", -10),
        ("B3", (1600, 1310), "Medido en el simulador", "Qué tanto usa cada tipo de instrucción, cuántas ejecuta, cuánto ocupa en la ROM y el resultado.", -10),
    ]),
    dict(titulo="Paso 1: el editor", sub="Donde se escribe o se abre el programa en C y se elige el procesador",
         img="editor.png", nubes=[
        ("L1", (105, 215), "Inicio y guía", r"\emph{Inicio} regresa a la portada; \emph{Guía paso a paso} te acompaña hasta el VHDL.", 10),
        ("T1", (790, 215), "Selecciona o escribe tu código", r"Abre uno de los 18 ejemplos o tus programas desde el menú \emph{Programas}.", 10),
        ("T3", (1650, 46), "Etapas del proceso", r"Te indica en qué paso vas: 1~el código, 2~la compilación y 3~el VHDL.", -10),
        ("T4", (1840, 215), "Elige el procesador", "RISC-V, ARM o MIPS. Cambian los registros y el ensamblador; el VHDL siempre es RISC-V.", -10),
        ("R1", (2220, 215), "Ejecuta el compilador", r"Pasa tu código por todas las fases. También con Ctrl\,+\,Enter.", 10),
        ("R2", (2340, 1180), "Panel del procesador", "Cuántos registros tiene el destino y qué archivos vas a obtener.", -10),
        ("B1", (700, 1180), "Área de edición", r"Con colores y números de línea. \emph{Guardar} lo deja en el navegador y \emph{.c} lo descarga.", 10),
        ("B2", (500, 1489), "Consola", "Abajo se ve si el compilador está listo; la consola muestra errores y avisos con su línea.", 10),
        ("B4", (2235, 1440), "Atajos", r"Ctrl\,+\,Enter compila, Ctrl\,+\,F busca, Ctrl\,+\,/ comenta y Esc cierra menús.", -10),
    ]),
    dict(titulo="Paso 2: la compilación", sub="Lo que produjo cada etapa del compilador, una por una",
         img="compilado-tac.png", nubes=[
        ("T1", (310, 205), "Volver al código", "Regresa al editor para cambiar el programa y compilar otra vez.", 10),
        ("T2", (1010, 138), "Qué se compiló", "La arquitectura, cuánto tardó y el nombre del archivo.", 10),
        ("T3", (1700, 251), "Lo que produjo la etapa", "Un título y una línea que explica qué es; aquí, el código de tres direcciones.", -10),
        ("T4", (2252, 205), "Paso 3: VHDL", "Pasa a la pantalla del VHDL con tu programa en la ROM.", -10),
        ("L1", (440, 600), "Las etapas", "Clic en cada una: tokens, árbol, tipos, TAC, ensamblador y código máquina. También con las flechas.", 10),
        ("L2", (440, 917), "La séptima etapa", "El VHDL se genera en el paso 3.", -10),
        ("R1", (2010, 320), "Copiar y descargar", r"Copia el texto de la etapa o descarga el ensamblador (\texttt{.s} o \texttt{.asm}).", 10),
        ("R2", (2300, 320), "Emular", "Abre CPUlator o Venus con tu código ya cargado; también lo copia al portapapeles.", -10),
        ("B3", (1300, 900), "El resultado", "Con colores. El árbol sintáctico se dibuja y se puede mover, acercar y plegar.", -10),
        ("B1", (900, 1489), "Estado", "Si compiló, en cuánto tiempo y cuántos avisos hubo; un clic abre la consola.", 10),
    ]),
    dict(titulo="Paso 3: el VHDL", sub="El archivo para correr el programa en el procesador RISC-V con Pipelining",
         img="vhdl.png", nubes=[
        ("T1", (515, 205), "Regresar", "Vuelve al código C o a la compilación.", 10),
        ("T2", (700, 268), "Para qué procesador", r"Usa el \texttt{Procesador.vhd} del repositorio sin modificarlo, con esta ROM y esta RAM.", 10),
        ("T3", (1998, 205), "Copiar VHDL", "Copia todo el archivo para pegarlo en tu proyecto.", -10),
        ("T4", (2257, 205), "Descargar .vhd", r"Baja \texttt{programa\_riscv.vhd}, listo para Active-HDL o GHDL.", -10),
        ("L1", (1000, 525), "Datos del archivo", "Nombre, líneas, tamaño y arquitectura (RV32I).", -10),
        ("R1", (1683, 540), "Las señales", "Una ilustración del reloj, el bus y la escritura, como se ven al simular.", -10),
        ("L2", (900, 676), "Un solo archivo", r"La ROM del programa, la RAM de datos, el testbench y la \texttt{configuration}.", -10),
        ("B2", (1200, 1085), "Cómo simularlo", "El inicio del archivo trae los pasos para Active-HDL y para GHDL.", 10),
        ("B4", (1100, 1230), "Qué esperar", r"Con \texttt{run -all}, el resultado de main sale en la consola, en \texttt{x10} y en la palabra 0 de la RAM.", -10),
    ]),
    dict(titulo="Mis programas", sub="Tus programas guardados, para abrirlos otro día",
         img="mis-programas.png", nubes=[
        ("T1", (330, 198), "Volver al inicio", "Regresa a la portada.", 10),
        ("T2", (727, 118), "Cuántos tienes", r"El número junto a \emph{Mis programas} cuenta los guardados.", 10),
        ("T3", (1260, 336), "Solo en tu navegador", "Nadie más los ve, y siguen ahí cuando vuelves a abrir la página.", -10),
        ("L1", (40, 421), "Guardar programa actual", "Guarda lo que está en el editor con el nombre que le pongas.", 10),
        ("L2", (520, 472), "Abrir archivo .c", "Carga un programa de tu computadora al editor.", -10),
        ("R1", (790, 421), "Nuevo", "Empieza un programa nuevo en el editor.", -10),
        ("B1", (560, 560), "Vista previa", "Las primeras líneas del programa. Un clic lo abre en el editor.", 10),
        ("B2", (538, 890), "Renombrar y borrar", "El lápiz cambia el nombre y el bote lo borra (antes pregunta).", 10),
    ]),
]

CABECERA = r"""% Tarjeta 3: guía visual de toda la página del compilador, una pantalla por hoja.
% Generada con una tabla de datos; se compila con LuaLaTeX:   lualatex Tarjeta3.tex
\documentclass[10pt]{article}

\usepackage[letterpaper,landscape,margin=0pt]{geometry}
\usepackage{fontspec}
\usepackage[spanish,es-noquoting]{babel}
\usepackage{xcolor,graphicx,tikz}
\usetikzlibrary{shapes.symbols,arrows.meta,calc,shadows}

\setmainfont{IBMPlexSans}[Extension=.otf,UprightFont=*-Regular,BoldFont=*-SemiBold,ItalicFont=*-Italic,BoldItalicFont=*-SemiBoldItalic]
\setmonofont{IBMPlexMono}[Extension=.otf,UprightFont=*-Regular,BoldFont=*-SemiBold,Scale=0.92]
\newfontfamily\titulo{NotoSerifDisplay-ExtraBold.ttf}[Path=fuentes/]

% Paleta del tema claro de la página (docs/css/workbench.css): crema y oliva
\definecolor{tinta}{HTML}{26281F}
\definecolor{boton}{HTML}{2F3526}
\definecolor{oliva}{HTML}{56633D}
\definecolor{acento}{HTML}{8B9A6E}
\definecolor{fondo}{HTML}{F7F2EB}
\definecolor{panel}{HTML}{FDFBF7}
\definecolor{barra}{HTML}{F2ECE2}
\definecolor{texto}{HTML}{26281F}
\definecolor{texto2}{HTML}{565949}
\definecolor{nubeA}{HTML}{F5F1E8}
\definecolor{nubeB}{HTML}{DFD7C4}

\setlength{\parindent}{0pt}
\pagestyle{empty}

\newcommand{\num}[1]{\tikz[baseline=(n.base)]\node[circle,fill=boton,text=fondo,font=\bfseries\scriptsize,
  inner sep=0pt,minimum size=12pt](n){#1};}

\tikzset{
  nube/.style={cloud,cloud puffs=13,cloud puff arc=118,aspect=1.7,inner sep=-3pt,
               inner color=nubeA,outer color=nubeB,draw=none},
  flecha/.style={-{Stealth[length=2.6mm,width=2.2mm]},line width=1.1pt,draw=oliva},
  marca/.style={circle,fill=boton,draw=fondo,line width=1.2pt,text=fondo,font=\bfseries\small,
                inner sep=0pt,minimum size=17pt},
}

% Título, subtítulo y pie de cada hoja
\newcommand{\encabezado}[3]{%
  \useasboundingbox (0,0) rectangle (27.94,21.59);
  \node[font=\titulo\fontsize{24}{28}\selectfont,text=boton] at (13.97,0.95) {#1};
  \node[font=\normalsize,text=oliva] at (13.97,1.9) {#2};
  \node[anchor=west,font=\footnotesize,text=texto2] at (0.6,21.3) {Compilador de C a ensamblador · Guía visual de la página};
  \node[anchor=east,font=\footnotesize,text=texto2] at (27.34,21.3) {Hoja #3 de 10};}

% Monitor con una captura de 2880 x 1800 px
\newcommand{\monitor}[1]{%
  \shade[rounded corners=14pt,top color=boton!80,bottom color=boton!55!acento,drop shadow={opacity=0.25}]
    (5.25,5.65) rectangle (22.7,17.05);
  \fill[fondo,rounded corners=3pt] (5.83,6.28) rectangle (22.17,16.51);
  \node[anchor=north west,inner sep=0pt] at (5.85,6.3) {\includegraphics[width=16.3cm]{img/#1}};}

\begin{document}
\color{texto}
"""

MAPA = r"""
% =============================================================================================
%  HOJA 1: mapa de la página
% =============================================================================================
\noindent\begin{tikzpicture}[x=1cm,y=-1cm,
    mini/.style={inner sep=0pt,draw=acento,line width=0.8pt,rounded corners=2pt},
    via/.style={-{Stealth[length=2.4mm,width=2mm]},line width=1.1pt,draw=oliva,rounded corners=8pt},
    etq/.style={font=\footnotesize,text=texto2,fill=fondo,inner sep=1.5pt,align=center}]
  \fill[fondo] (0,0) rectangle (27.94,21.59);
  \encabezado{Cómo usar la página del compilador}{Un recorrido por todas sus pantallas: qué hace cada parte y a dónde lleva}{1}

  % Cada pantalla: miniatura, número de hoja, nombre y una línea
  \newcommand{\pant}[6]{% nombre del nodo, (x,y) arriba a la izquierda, imagen, hoja, título, texto
    \node[mini,anchor=north west] (#1) at #2 {\includegraphics[width=4.4cm]{img/#3}};
    \node[anchor=north west,text width=4.4cm,inner sep=0pt,font=\small,align=left] at ($(#1.south west)+(0,0.18)$)
      {\num{#4}\hspace{3pt}{\bfseries\color{tinta}#5}\\[1pt]{\footnotesize\color{texto2}#6}};}

  \pant{inicio}{(0.9,8.6)}{inicio.png}{2}{La portada}{Qué es el compilador y a dónde ir.}
  \pant{guia}{(6.6,3.6)}{guia-compilar.png}{4}{La guía paso a paso}{De la pregunta inicial hasta el VHDL.}
  \pant{ejemplos}{(6.6,8.6)}{ejemplos.png}{6}{Los ejemplos}{18 programas con su flujo y su ruta.}
  \pant{mios}{(6.6,13.6)}{mis-programas.png}{10}{Mis programas}{Los que guardas en el navegador.}
  \pant{editor}{(12.3,8.6)}{editor.png}{7}{1 · El editor}{Escribir el código y elegir el procesador.}
  \pant{compilado}{(18.0,3.6)}{compilado-tac.png}{8}{2 · La compilación}{Lo que produjo cada etapa.}
  \pant{vhdl}{(18.0,13.6)}{vhdl.png}{9}{3 · El VHDL}{El archivo para el procesador.}

  % Caminos entre pantallas
  \draw[via] (inicio.north) |- node[etq,pos=0.75] {Abrir editor} (guia.west);
  \draw[via] (inicio.east) -- node[etq,above=2pt] {Ejemplos} (ejemplos.west);
  \draw[via] (inicio.south) |- node[etq,pos=0.75] {Mis programas} (mios.west);
  \draw[via] (ejemplos.east) -- node[etq,above=2pt] {Abrir en\\el editor} (editor.west);
  \draw[via] (mios.east) -| node[etq,pos=0.3] {Abrir} ($(editor.south)+(-0.8,1.45)$);
  \draw[via] (editor.north) |- node[etq,pos=0.75] {Compilar} (compilado.west);
  \draw[via] (compilado.south) -- node[etq,right=3pt,align=left] {Ver código\\VHDL} ($(vhdl.north)+(0,-0.02)$);
  \draw[via,dashed] (guia.north) -- ++(0,-0.55) -| node[etq,pos=0.25] {la guía recorre los mismos pasos, una pantalla a la vez}
    ($(compilado.north)+(0,0.0)$);

  % Los tres pasos del editor
  \node[anchor=north west,text width=4.9cm,font=\small,align=left] at (23.0,8.6) {%
    {\bfseries\color{tinta}Los tres pasos}\\[3pt]
    Arriba del editor siempre se ve en qué paso vas:\\[4pt]
    \num{1}\ Código C\\[3pt] \num{2}\ Compilación\\[3pt] \num{3}\ VHDL\\[6pt]
    {\color{texto2}En las hojas siguientes, cada número oscuro sobre la pantalla corresponde a la nube con
    el mismo número.}};
\end{tikzpicture}
"""


def esc(n):
    return n


def hoja(i, p):
    out = [r"""
\newpage
%% =============================================================================================
%%  HOJA %d: %s
%% =============================================================================================
\noindent\begin{tikzpicture}[x=1cm,y=-1cm]
  \encabezado{%s}{%s}{%d}
  \monitor{%s}
  \begin{scope}[shift={(5.85,6.3)},x=0.006736cm,y=-0.006736cm]""" % (i, p["titulo"], p["titulo"], p["sub"], i, p["img"])]
    for k, (slot, (x, y), *_rest) in enumerate(p["nubes"], 1):
        out.append(r"    \node[marca] (m%d) at (%d,%d) {%d};" % (k, x, y, k))
    out.append(r"  \end{scope}")
    for k, (slot, _xy, titulo, texto, curva) in enumerate(p["nubes"], 1):
        (cx, cy), w = SLOTS[slot]
        out.append(r"  \node[nube] (n%d) at (%.2f,%.2f) {\begin{minipage}{%.1fcm}\centering\footnotesize" % (k, cx, cy, w))
        out.append(r"    \num{%d}\hspace{3pt}{\small\bfseries\color{tinta}%s}\\[1pt]" % (k, titulo))
        out.append(r"    %s\end{minipage}};" % texto)
    for k, (slot, _xy, _t, _x, curva) in enumerate(p["nubes"], 1):
        lado = "left" if curva >= 0 else "right"
        out.append(r"  \draw[flecha] (n%d) to[bend %s=%d] (m%d);" % (k, lado, abs(curva), k))
    out.append(r"\end{tikzpicture}")
    return "\n".join(out)


with open(SALIDA, "w") as f:
    f.write(CABECERA)
    f.write(MAPA)
    for i, p in enumerate(PANTALLAS, 2):
        f.write(hoja(i, p))
    f.write("\n\\end{document}\n")
