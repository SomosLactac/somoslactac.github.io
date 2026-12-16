#!/usr/bin/env python3
"""Pone en sitemap.xml la fecha de <lastmod> de cada URL según el último
commit que tocó su archivo en git (fecha del committer, AAAA-MM-DD).

Se ejecuta en GitHub Actions al fusionar en main (.github/workflows/sitemap-lastmod.yml).
También sirve a mano: python3 scripts/actualizar-lastmod.py
"""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SITEMAP = RAIZ / "sitemap.xml"
BASE = "https://somoslactac.github.io/"


def fecha_git(archivo: str) -> str | None:
    salida = subprocess.run(
        ["git", "log", "-1", "--format=%cs", "--", archivo],
        cwd=RAIZ, capture_output=True, text=True, check=True,
    ).stdout.strip()
    return salida or None


def archivo_de_url(loc: str) -> str:
    ruta = loc[len(BASE):] if loc.startswith(BASE) else loc
    return "index.html" if ruta in ("", "/") else ruta


def main() -> int:
    texto = SITEMAP.read_text(encoding="utf-8")
    patron = re.compile(r"(<loc>)([^<]+)(</loc>\s*<lastmod>)([^<]+)(</lastmod>)")
    cambios = []

    def sustituir(m: re.Match) -> str:
        loc, fecha_actual = m.group(2).strip(), m.group(4).strip()
        archivo = archivo_de_url(loc)
        if not (RAIZ / archivo).exists():
            print(f"AVISO: {loc} apunta a {archivo}, que no existe", file=sys.stderr)
            return m.group(0)
        nueva = fecha_git(archivo)
        if not nueva:
            print(f"AVISO: {archivo} no tiene historial en git", file=sys.stderr)
            return m.group(0)
        if nueva != fecha_actual:
            cambios.append(f"{archivo}: {fecha_actual} -> {nueva}")
        return f"{m.group(1)}{loc}{m.group(3)}{nueva}{m.group(5)}"

    nuevo = patron.sub(sustituir, texto)
    if cambios:
        SITEMAP.write_text(nuevo, encoding="utf-8")
        print("lastmod actualizados:\n  " + "\n  ".join(cambios))
    else:
        print("sitemap.xml ya estaba al día")
    return 0


if __name__ == "__main__":
    sys.exit(main())
