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

<!-- Los apartados 4 a 6 se completan al acabar la implementación. -->
