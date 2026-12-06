"""Build de comprobación de la web de Lactac (la web es HTML estático y no se compila).
Falla (código 1) si encuentra algún problema. Uso, desde «Lactac Web»:
    python redesign/build.py
Comprueba:
  1. Que cada página HTML tiene las etiquetas bien abiertas y cerradas.
  2. Que los JavaScript no tienen errores de sintaxis (node --check).
  3. Que todo enlace interno apunta a un archivo que existe y, si lleva #ancla, a un id que existe.
  4. Que styles.css y main.js llevan la misma versión de caché (?v=) en todas las páginas.
  5. Que todas las páginas tienen el mismo menú.
"""
import glob, re, subprocess, sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
VACIAS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr",
          "path", "circle", "line", "rect", "stop", "polyline", "polygon", "ellipse", "use"}
fallos = []
paginas = sorted(Path(p).name for p in glob.glob(str(RAIZ / "*.html")))
textos = {p: (RAIZ / p).read_text(encoding="utf-8") for p in paginas}
ids = {p: set(re.findall(r'\sid="([^"]+)"', t)) for p, t in textos.items()}

# 1. Etiquetas
for p, t in textos.items():
    pila, malas = [], []
    class P(HTMLParser):
        def handle_starttag(self, tag, a):
            if tag not in VACIAS: pila.append(tag)
        def handle_endtag(self, tag):
            if tag in VACIAS: return
            if pila and pila[-1] == tag: pila.pop()
            else: malas.append(f"</{tag}> en la línea {self.getpos()[0]}")
    P().feed(t)
    if malas or pila: fallos.append(f"{p}: etiquetas mal cerradas: {malas[:3]} {pila[-3:]}")

# 2. JavaScript
for js in ["main.js", "lac.js", "intro.js", "simulador.js", "lib/manifest.js"]:
    r = subprocess.run(["node", "--check", str(RAIZ / js)], capture_output=True, text=True)
    if r.returncode: fallos.append(f"{js}: {r.stderr.strip().splitlines()[0]}")

# 3. Enlaces internos
enlaces = 0
for p, t in textos.items():
    for h in set(re.findall(r'href="([^"]+)"', t)):
        if re.match(r"^(https?:|mailto:|tel:|data:)", h): continue
        ruta, _, ancla = h.partition("#")
        ruta = ruta.split("?")[0].lstrip("/") or p
        enlaces += 1
        if not (RAIZ / ruta).exists(): fallos.append(f"{p}: {h} (no existe {ruta})"); continue
        if ancla and ruta.endswith(".html") and ancla not in ids.get(ruta, set()):
            fallos.append(f"{p}: {h} (no hay id «{ancla}» en {ruta})")

# 4. Versiones de caché
for recurso in ["styles.css", "main.js"]:
    vs = {re.search(re.escape(recurso) + r"\?v=([\w-]+)", t).group(1) for t in textos.values() if recurso + "?v=" in t}
    if len(vs) != 1: fallos.append(f"{recurso}: versiones distintas {sorted(vs)}")

# 5. Menú
menus = {}
for p, t in textos.items():
    m = re.search(r'<nav class="nav-links"[^>]*>(.*?)</nav>', t, re.S)
    if not m: fallos.append(f"{p}: sin menú"); continue
    menus[p] = tuple((txt, (h.lstrip("/").split("#")[0] or "index.html") + "#" + h.partition("#")[2]) for h, txt in re.findall(r'<a[^>]*href="([^"]+)"[^>]*>([^<]+)</a>', m.group(1)))
if len(set(menus.values())) != 1: fallos.append("El menú no es igual en todas las páginas")

print(f"Páginas: {len(paginas)} · enlaces internos revisados: {enlaces}")
if fallos:
    print("BUILD FALLIDA:"); print("\n".join("  - " + f for f in fallos)); sys.exit(1)
print("BUILD OK: HTML, JavaScript, enlaces, anclas, caché y menú correctos.")
