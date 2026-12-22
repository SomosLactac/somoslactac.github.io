#!/usr/bin/env python3
"""Pone «Última actualización: D de mes de AAAA» en el pie de cada página
(<p class="footer-updated">) con la fecha del último commit de HEAD.

Así la fecha cambia sola al fusionar en main, también cuando la PR se
fusiona desde GitHub (el hook local no corre ahí).
Solo toca la línea del pie; las fechas de los textos legales no se tocan.
Se ejecuta en .github/workflows/sitemap-lastmod.yml, o a mano.
"""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
         "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
PATRON = re.compile(r'(<p class="footer-updated">Última actualización: )[^<]+(\.</p>)')


def fecha_legible() -> str:
    aaaa, mm, dd = subprocess.run(
        ["git", "log", "-1", "--format=%cd", "--date=format:%Y %m %d"],
        cwd=RAIZ, capture_output=True, text=True, check=True,
    ).stdout.split()
    return f"{int(dd)} de {MESES[int(mm) - 1]} de {aaaa}"


def main() -> int:
    nueva = fecha_legible()
    cambios = []
    for pagina in sorted(RAIZ.glob("*.html")):
        texto = pagina.read_text(encoding="utf-8")
        nuevo, n = PATRON.subn(lambda m: f"{m.group(1)}{nueva}{m.group(2)}", texto)
        if n == 0:
            continue
        if nuevo != texto:
            pagina.write_text(nuevo, encoding="utf-8")
            cambios.append(pagina.name)
    print(f"Pie «Última actualización»: {nueva}")
    print("Páginas actualizadas: " + (", ".join(cambios) if cambios else "ninguna"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
