# Rediseño: una web de Lactac menos clínica

Rama: `redesign/ux-menos-clinica` (sale de `main` el 6-dic-2026). **No se ha publicado ni mergeado nada.**
Capturas: `redesign/antes/` y `redesign/despues/`, a 1366 px (escritorio) y 390 px (móvil). En cada página hay una captura de lo que se ve al entrar (`*-pliegue.png`) y otra más larga (`*.jpg`, hasta unos 4200 px en escritorio y 5200 px en móvil).

---

## 1. Diagnóstico: por qué se siente clínica

La identidad (negro, lima, Archivo ancha y Lac) funciona y no es el problema. Lo que hace que la web parezca un artículo científico es **cómo se reparte el contenido y lo poco que te invita a hacer algo**.

1. **Texto justificado.** Desde 720 px todo el texto corrido va justificado y con guiones: es lo que más recuerda a un paper. Abre huecos entre palabras (en `sobre.html`: «Fisiología del rendimiento explicada con evidencia») y hace que los párrafos parezcan bloques. Ver `antes/sobre-escritorio.jpg`.
2. **Todas las páginas empiezan igual.** Título enorme, una frase y la misma curva plana con Lac al final: unos 400 px que no dicen nada nuevo en Aprende, Por deporte, Estudios, Herramientas o Sobre. Al navegar no notas que has cambiado de sitio. Ver `antes/*-escritorio-pliegue.png`.
3. **La portada no te pregunta nada.** Solo hay un botón («Ver los cuatro pilares»). No hay forma de entrar por tu duda («¿me tomo cafeína?», «¿por qué no mejoro en fuerza?») aunque las fichas ya están escritas como preguntas. Lo primero que hay debajo del hero es «Lo último», que habla de la propia web («Herramientas más limpias: lo técnico, en desplegables»).
4. **Los pilares parecen vacíos.** Cada tarjeta dice «1 ficha» en lima: el dato que más resalta es lo poco que hay. Las fotos van casi en blanco y negro y oscurecidas (atleta derrotado en la pista, señor con gafas bebiendo): transmiten esfuerzo y cansancio, no ganas.
5. **Fichas como muros.** La ficha es un bloque largo con citas entre paréntesis en cada frase y sin forma de saber cuánto ocupa ni de saltar a lo práctico. «Cómo aplicarlo» está en medio, después de tres párrafos.
6. **Navegación plana.** Nueve enlaces del mismo peso arriba (Inicio, Novedades, Aprende, Por deporte, Estudios, Glosario, Herramientas, Vídeos, Sobre) y ninguna llamada a unirse. Los índices de cada página («Energía y motor · Adaptación…») son texto gris pequeño en monoespaciada que se pierde; en el glosario del móvil son 29 líneas de texto antes del primer término.
7. **Poca comunidad y poca persona.** La comunidad está al final de la portada. Óscar aparece solo en Sobre Lactac, en un párrafo. No se ve que detrás haya alguien que responde ni que haya Instagram y TikTok hasta el pie.
8. **Monoespaciada por todas partes.** Etiquetas, índices, subtítulos de pilar, «Qué se sabe», «Fuentes»… La letra de datos se usa para todo y da aspecto de informe de laboratorio, no de laboratorio con energía.
9. **Las herramientas están lejos.** Lo más interactivo de la web (simulador y calculadoras) no se puede tocar desde la portada.

Lo que ya funciona y se mantiene: el rigor y la estructura de ficha (Qué se sabe / Cómo aplicarlo / Qué no se sabe), Lac, el buscador, las definiciones del glosario al pasar el ratón, «Sigue por aquí», las animaciones con respeto a «reducir movimiento» y Lighthouse alto.

---

## 2. Referencias e inspiración

**Mobbin:** `mobbin.com/discover/sites` redirige a la portada con «Join for free / Log in»; sin cuenta no deja ver la sección Sites. No he creado ninguna cuenta. He seguido con las webs de las marcas directamente (capturas de su portada a 1366 px tomadas el 6-dic; no van al repo porque son diseño de otros: se ven en los enlaces).

| # | Referencia | Qué hace bien | Cómo lo adapto a Lactac (sin copiar) |
|---|---|---|---|
| 1 | [Headspace](https://www.headspace.com) | Justo bajo el hero pregunta «What are you looking for?» con botones de intención (dormir mejor, gestionar la ansiedad…). | **«¿Qué quieres entender hoy?»** en el hero: las preguntas reales de las fichas como botones que te llevan directo a la respuesta. |
| 2 | [Examine](https://examine.com) | Marca basada en evidencia que no resulta fría: buscador en el centro del hero y contenido organizado por lo que buscas, no por cómo está hecho. | Las preguntas mandan en la portada; el buscador (Ctrl+K) se anuncia en el hero; los pilares enseñan sus preguntas en vez de «1 ficha». |
| 3 | [Brilliant](https://brilliant.org) | Enseña con piezas interactivas desde el primer pantallazo: no explica que aprendes tocando, te deja tocar. | **Una calculadora en vivo en la portada**: mueves la edad y ves tu FC máxima estimada (Tanaka), con un botón para ver tus zonas. |
| 4 | [Levels](https://www.levels.com) | Una curva protagonista y datos explicados en tarjetas con aire; mucho espacio y pocas palabras por bloque. | La curva de lactato sigue siendo la firma, pero las páginas interiores ganan una cabecera más corta y un índice útil en vez de repetir la misma curva grande. |
| 5 | [Ladder](https://www.joinladder.com) | Negro + lima como Lactac, pero cálido: CTA en píldora, fotos con color y personas sonriendo, un llamado claro a la acción repetido. | Botones secundarios con contorno, un «Únete» siempre visible en el menú y fotos con algo más de color. |
| 6 | [Strava](https://www.strava.com) | La comunidad es el producto: «Con el apoyo de una comunidad que te motiva» va en el centro. | La comunidad deja de ser un formulario al final: bloque propio con Óscar, Instagram, TikTok y el correo, con un texto que dice qué recibes. |
| 7 | [WHOOP](https://www.whoop.com) | Navegación corta con un botón de acción destacado («Únete a WHOOP») y titulares que hablan de ti («Cuantifica cómo se siente tu cuerpo»). | Menú reordenado por lo que más se usa, sin «Inicio» (lo hace el logo) y con el botón **Únete**. Microcopy en segunda persona. |
| 8 | [Oura](https://ouraring.com) | Mucha calma: una idea por pantalla, botones en píldora («Por qué Oura», «Cómo funciona») como caminos alternativos. | Dos caminos claros en el hero (empezar por los pilares o probar una herramienta) y menos texto por bloque. |
| 9 | [Gymshark](https://www.gymshark.com) | Fotos con energía y gente real entrenando; la marca se siente viva. | Quito el filtro casi en blanco y negro de las fotos de los pilares: quedan oscuras para que mande el texto, pero con algo de color. |
| 10 | [Peloton](https://www.onepeloton.com) | Explica su método con pasos y deja ver al instructor: la persona da confianza. | «Quién está detrás» con Óscar en la portada (con su texto real de Sobre, sin inventar nada). |
| 11 | [Duolingo](https://www.duolingo.com) | Mascota con personalidad que acompaña y celebra. | Lac ya lo hace; lo conservo y lo dejo acompañar el bloque de comunidad y la calculadora en vivo. |
| 12 | [Huel](https://www.huel.com) | Nutrición con datos, pero con navegación por necesidad y tarjetas que resumen en una línea. | Tarjetas de pilar con «Empieza por:» y la pregunta de su ficha. |
| 13 | Patrón de lectura larga (Medium, The Verge, Stripe Press) | Barra de progreso de lectura y tiempo estimado. | Cada ficha dice cuánto se tarda en leer y tiene **«Ir a cómo aplicarlo»** arriba; en Aprende y Por deporte, una barra fina lima marca cuánto llevas. |

---

## 3. Propuesta priorizada (impacto / esfuerzo)

Leyenda: ✅ hecho en esta rama · ⏸️ propuesto, no hecho (ver apartado 5).

### Arquitectura de contenido
| Cambio | Impacto | Esfuerzo | Estado |
|---|---|---|---|
| Portada reordenada: hero con preguntas → pilares con su pregunta → calculadora en vivo → principios → comunidad con Óscar → novedades → vídeo | Alto | Medio | ✅ |
| «Empieza por:» en cada pilar con las preguntas de sus fichas, en vez de «1 ficha» | Alto | Bajo | ✅ |
| Bloque de comunidad con persona (Óscar), redes y correo, más arriba en la portada | Alto | Bajo | ✅ |
| Una página «Empieza aquí» o test de 3 preguntas (deporte, objetivo, duda) que te recomiende 3 fichas | Alto | Alto | ⏸️ |
| Resumen de 2 líneas («En corto») al principio de cada ficha | Alto | Medio | ⏸️ (contenido nuevo: lo tiene que aprobar Óscar) |

### Navegación e interacción
| Cambio | Impacto | Esfuerzo | Estado |
|---|---|---|---|
| Índice de cada página en píldoras, fijo bajo el menú al bajar y que marca la sección en la que estás (Aprende, Por deporte, Glosario, Estudios) | Alto | Medio | ✅ |
| En el móvil, ese índice se desliza en horizontal (el glosario ya no son 29 líneas) | Alto | Bajo | ✅ |
| Cada ficha: tiempo de lectura, número de fuentes y botón «Ir a cómo aplicarlo» | Alto | Bajo | ✅ |
| Barra de progreso de lectura en Aprende y Por deporte | Medio | Bajo | ✅ |
| Menú reordenado por uso, sin «Inicio» y con botón «Únete» | Medio | Bajo | ✅ |
| Barra de pestañas abajo en el móvil (como una app) | Medio | Medio | ⏸️ |
| Guardar fichas («Para luego») en el navegador | Medio | Medio | ⏸️ |

### Componentes
| Cambio | Impacto | Esfuerzo | Estado |
|---|---|---|---|
| Calculadora en vivo en la portada (FC máxima con la edad, Tanaka, enlace a tus zonas) | Alto | Medio | ✅ |
| Botones en dos niveles: principal lima y secundario con contorno | Medio | Bajo | ✅ |
| Cabecera de las páginas interiores más corta (la curva ocupa menos) | Medio | Bajo | ✅ |
| Tarjetas de herramientas con vista previa en la portada (simulador, 1RM, zonas) | Medio | Bajo | ✅ |

### Tono visual y humano
| Cambio | Impacto | Esfuerzo | Estado |
|---|---|---|---|
| Texto alineado a la izquierda (fuera el justificado con guiones) | Alto | Bajo | ✅ |
| Menos monoespaciada: los títulos de bloque de ficha, índices y etiquetas en Inter; la mono, solo para datos y unidades | Medio | Bajo | ✅ |
| Fotos de pilares con algo de color | Medio | Bajo | ✅ |
| Microcopy en segunda persona y con verbos («Elige por dónde empezar», «Pruébalo con tu edad») | Medio | Bajo | ✅ |
| Fotos propias de Óscar entrenando y de la comunidad | Alto | Alto (necesita fotos) | ⏸️ |
| Testimonios o preguntas reales de la comunidad | Alto | Medio (necesita permiso) | ⏸️ |

---

## 4. Cambios implementados (antes / después)

Commits en la rama, en orden: `526614d` (diagnóstico y capturas del antes), `d6b6fe0` (menú), `6adee3d` (interfaz), `b3b105e` (portada), `eacbb07` (Sobre Lactac) y el último con las capturas del después y este documento.

| Página | Antes | Después | Qué cambia |
|---|---|---|---|
| Inicio, escritorio | ![](redesign/antes/index-escritorio-pliegue.png) | ![](redesign/despues/index-escritorio-pliegue.png) | Dos caminos (pilares o calculadora) y seis preguntas de entrada; «Únete» en el menú. |
| Inicio, móvil | ![](redesign/antes/index-movil.jpg) | ![](redesign/despues/index-movil.jpg) | Preguntas en un carril que se desliza; pilares con «Empieza por»; calculadora en vivo; comunidad con Óscar antes de las novedades. |
| Aprende | ![](redesign/antes/aprende-escritorio.jpg) | ![](redesign/despues/aprende-escritorio.jpg) | Índice en píldoras fijo que marca el pilar; texto a la izquierda; «1 min de lectura · 4 fuentes · Ir a cómo aplicarlo»; el esquema acompaña al leer. |
| Por deporte | ![](redesign/antes/por-deporte-escritorio.jpg) | ![](redesign/despues/por-deporte-escritorio.jpg) | Lo mismo que Aprende, con barra de progreso de lectura. |
| Glosario, móvil | ![](redesign/antes/glosario-movil-pliegue.png) | ![](redesign/despues/glosario-movil-pliegue.png) | Los 29 términos pasan de 29 líneas de texto a un carril de píldoras. |
| Estudios | ![](redesign/antes/estudios-escritorio-pliegue.png) | ![](redesign/despues/estudios-escritorio-pliegue.png) | El filtro por pilar, en píldoras y fijo al bajar. |
| Herramientas | ![](redesign/antes/herramientas-escritorio.jpg) | ![](redesign/despues/herramientas-escritorio.jpg) | Menú nuevo y texto a la izquierda; la página no cambia de estructura. |
| Sobre Lactac | ![](redesign/antes/sobre-escritorio.jpg) | ![](redesign/despues/sobre-escritorio.jpg) | Sin justificado; correo, Instagram y TikTok como botones. |

El resto de vistas (Vídeos, Novedades y las versiones de móvil de todas) están en las dos carpetas con el mismo nombre de archivo.

**Lista de cambios**
- **Menú** (13 páginas): Aprende, Por deporte, Herramientas, Vídeos, Glosario, Estudios, Novedades, Sobre Lactac y el botón lima **Únete** (lleva a la comunidad de la portada). «Inicio» sale del menú porque el logo ya lleva al inicio. Entre 1100 y 1365 px el menú es algo más compacto y ahora cabe en una línea (antes saltaba a dos hasta 1365 px; entre 900 y 1099 px sigue en dos, como antes).
- **Portada** (`index.html`):
  - Hero con dos botones («Elige por dónde empezar» y «Prueba una calculadora») y **«¿Qué quieres entender hoy?»** con seis preguntas que llevan a su ficha (ritmo al correr, fuerza, agujetas, cafeína, Hyrox, VO2 máx).
  - Pilares: «Elige por dónde empezar»; cada tarjeta enseña **«Empieza por» + la pregunta de su ficha** en vez de «1 ficha».
  - **«Pruébalo con tus números»:** deslizador de edad que calcula en vivo la FC máxima con Tanaka (208 − 0,7 × edad, la misma fórmula que Herramientas, con enlace a su ficha de Estudios) y «Ver mis zonas» lleva a `herramientas.html?edad=X#zonas` ya rellenado. Si la persona ya usó las calculadoras, empieza con su edad. Al lado, accesos al simulador, al 1RM y a «Cuánto subir el peso».
  - **Comunidad con persona:** el texto real de Óscar de Sobre Lactac (sin cambiar una palabra), Instagram, TikTok y «Escríbeme», junto al formulario de Brevo, que no se ha tocado.
  - «Lo último» pasa a llamarse «Lo nuevo en Lactac» y va después de la comunidad. `python Lactac/Web/lo_ultimo.py` sigue funcionando (probado).
- **Estilo** (`styles.css`, al final, bloque «Rediseño 6-dic»):
  - Texto corrido a la izquierda: fuera el justificado con guiones.
  - Inter en vez de monoespaciada para «Qué se sabe / Cómo aplicarlo / Qué no se sabe», «Fuentes», índices, subtítulos de pilar y etiquetas del formulario. La mono queda para datos, gráficas y unidades.
  - Fotos de los pilares con algo de color (`grayscale(.3)` en vez de `.85`); al pasar el ratón, a color.
  - Botón secundario con contorno (`.btn-ghost`) y píldoras para preguntas, redes e índices.
- **Interacción** (`main.js`, funciones `initNavHeight`, `initTry`, `initFichaBar`, `initSubnavSpy` e `initProgress`):
  - Índice de Aprende, Por deporte, Glosario y Estudios **fijo bajo el menú** al bajar, que **marca la sección en la que estás** y se desliza solo para enseñarla. En Estudios sigue siendo el filtro de siempre.
  - Cada ficha: **minutos de lectura** (calculados con sus palabras), **número de fuentes** y **«Ir a cómo aplicarlo ↓»**, que destaca el bloque un momento al llegar.
  - **Barra de progreso de lectura** lima arriba en las páginas con varias fichas.
  - En escritorio, **el esquema de la ficha se queda fijo al lado** mientras lees, en vez de flotar en medio de un hueco.
- **Sobre Lactac:** correo y redes como botones.

**Accesibilidad y rendimiento.** Sin librerías nuevas: unas 105 líneas de JavaScript y 150 de CSS. Las píldoras y los botones miden al menos 40 px de alto. El foco se ve en todo (contorno lima). Con «reducir movimiento» el número de la calculadora cambia sin contar, el destello de «Cómo aplicarlo» no sale y las fichas se ven enteras (probado). El texto gris sobre grafito tiene un contraste de 5:1.

### Build y verificación

La web es HTML estático y no tiene compilación, así que la «build» es `redesign/build.py`: falla (código 1) si encuentra cualquier problema. Comprueba:
- que el HTML de las 13 páginas está bien cerrado;
- que los 5 JavaScript no tienen errores de sintaxis (`node --check`);
- los 536 enlaces internos: que el archivo existe y, si llevan `#ancla`, que el id existe;
- que `styles.css` y `main.js` llevan la misma versión de caché en todas las páginas;
- que el menú es igual en todas las páginas.

```
> python redesign/build.py
Páginas: 13 · enlaces internos revisados: 536
BUILD OK: HTML, JavaScript, enlaces, anclas, caché y menú correctos.
```

He comprobado que de verdad detecta fallos: con un ancla rota a propósito (`aprende.html#no-existe`) sale `BUILD FALLIDA` y código 1.

Además, en un Chrome sin ventana, en escritorio (1366 px) y móvil (390 px):
- **Consola:** 0 errores en las 9 páginas principales (`redesign/despues/errores-consola.txt`).
- **Funciones de siempre:** el filtro de Estudios, `herramientas.html?edad=45#zonas` (calcula 177 ppm y las zonas), el formulario de Brevo (sigue enviando a la misma dirección) y `python Lactac/Web/lo_ultimo.py`.
- **Lo nuevo:** la calculadora de la portada (45 años → 177 ppm, 60 → 166), el índice que marca la sección, «Ir a cómo aplicarlo» y el menú del móvil.
- **Desbordes:** la página no se sale del ancho en ninguna de las anchuras probadas, de 375 a 1920 px.

---

## 5. Propuesto, pero no implementado

| Idea | Por qué no |
|---|---|
| «En corto»: resumen de dos líneas al principio de cada ficha | Es contenido nuevo sobre datos científicos: tiene que escribirlo o aprobarlo Óscar, con sus fuentes. |
| Página «Empieza aquí» o test de 3 preguntas (deporte, objetivo, duda) que recomiende fichas | Esfuerzo alto y necesita decidir qué recomendar a cada perfil. Las preguntas del hero cubren de momento la entrada por la duda. |
| Fotos propias de Óscar entrenando y de la comunidad | Hacen falta las fotos (y sus créditos). Es lo que más humanizaría la web. |
| Testimonios o preguntas reales de la comunidad | Necesitan permiso de quien las escribe. |
| Barra de pestañas abajo en el móvil (como una app) | Competiría con Lac, que acompaña en la esquina de abajo, y con el menú. Mejor decidirlo viendo el uso real (GoatCounter). |
| Guardar fichas «para luego» | Útil, pero esfuerzo medio y sin datos de que se eche en falta. |
| Cabeceras distintas por página (no siempre título + curva + Lac) | La curva con Lac es parte de la marca; solo la he dejado igual de alta. Se puede dar a cada página su propio esquema más adelante. |
| Lighthouse | No lo he pasado en esta rama (necesita descargar la herramienta). Conviene pasarlo antes de publicar; los cambios no añaden imágenes ni librerías. |

---

## 6. Cómo revisarlo y publicarlo

1. Abre la web en local desde la rama:
   ```powershell
   cd "D:\OSCAR - CLAUDE\Lactac Web"; git switch redesign/ux-menos-clinica; python -m http.server 8765
   ```
   y entra en http://localhost:8765. Prueba en el móvil la portada, Aprende y el Glosario.
2. Decide lo que hay en «Lo que tienes que decidir» del resumen (justificado, «Inicio» fuera del menú, fotos con color y la frase de la comunidad). Cualquier cambio se puede deshacer por commits: cada parte va en el suyo.
3. Antes de publicar, **quita las capturas y este documento de lo que se publica** (GitHub Pages publicaría `redesign/` y `REDESIGN.md`): por ejemplo, `git rm -r redesign REDESIGN.md` en un commit final de la rama, o guárdalos en el repo grande (`OSCAR - CLAUDE`).
4. Hay que hacer el merge con `main` (`git switch main; git merge redesign/ux-menos-clinica`) y el push solo cuando tú lo digas. La rama `videos-06-07` toca también `index.html` y `novedades.html` (las novedades de los reels): si se publica antes, al juntarlas habrá que resolver «Lo nuevo en Lactac» en la portada (volver a lanzar `python Lactac/Web/lo_ultimo.py`).
