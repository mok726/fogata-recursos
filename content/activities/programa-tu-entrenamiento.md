---
# ========== METADATOS OBLIGATORIOS ==========
title: "Programá tu Entrenamiento"
duration: "45 minutos"
layout: "layouts/activity.njk"
permalink: "/activities/programa-tu-entrenamiento/"
description: "Cada patrulla inventa un lenguaje de programación con dibujos de ejercicios y lo usa para programar un entrenamiento. Con una tarjeta de \"repetir\", se aprende qué es un bucle."
summary: "Inventar un lenguaje con tarjetas para programar ejercicios."

# ========== AUTORÍA Y FUENTES ==========
author:
  - "Mariano S. Cosentino"
source:
  - "Inspirada en CS Unplugged (Universidad de Canterbury, CC BY-SA 4.0)"

# ========== IMAGEN Y ESTADO ==========
original: true
Origin: "Actividad adaptada de una lección de CS Unplugged (CC BY-SA 4.0)"
version: "DRAFT"

# ========== CLASIFICACIÓN ==========
branch:
  - "Comunidad"
age: "7-14 años"
age_group:
  - "manada"
  - "scouts"

# ========== LOGÍSTICA ==========
materials:
  - "Tarjetas en blanco"
  - "Marcadores"
  - "Pelotitas o bolsitas para atrapar (opcional)"
tools: []
responsible:
  - "Scouter"
prep_time: "10 minutos"
participants: "4-30"
location: "Interior o exterior"
space_required: "Un patio o un salón amplio"

# ========== OBJETIVOS DE DESARROLLO SOSTENIBLE ==========
sdgs:
  - 4
  - 9

# ========== INSIGNIAS / CÓDIGO ==========
activity_badges:
  - "desenchufada"
activity_code: "desenchufada-C02"
required: false
required_for: []
required_comment: ""
required_category: ""

# ========== ETIQUETAS GENERALES ==========
tags:
  - "computacion-desenchufada"
  - "pensamiento-computacional"

# ========== ENLACES Y ARCHIVOS ==========
link: []
files: []

# ========== REFERENCIAS ==========
references:
  - title: "CS Unplugged, \"Fitness unplugged\""
    url: "https://www.csunplugged.org/en/topics/kidbots/fitness-unplugged/"
  - title: "CS Unplugged, Computer Science Education Research Group, Universidad de Canterbury (Nueva Zelanda), CC BY-SA 4.0"
    url: "https://www.csunplugged.org/es/topics/"

# ========== LICENCIA ==========
license:
  name: "Creative Commons BY-SA 4.0"
  url: "https://creativecommons.org/licenses/by-sa/4.0/deed.es"
  image: "https://licensebuttons.net/l/by-sa/4.0/88x31.png"
  note: "Adaptación de una lección de CS Unplugged (Computer Science Education Research Group, Universidad de Canterbury, Nueva Zelanda), publicada con licencia Creative Commons BY-SA 4.0. La ficha está redactada de nuevo y adaptada a la vida scout por Fogata de Recursos y se comparte con la misma licencia. No incluye el texto original."
  allowed: "Copiar, distribuir y adaptar, también con fines comerciales, citando la fuente y compartiendo las adaptaciones bajo la misma licencia."

# ========== ATRIBUCIONES ==========
attributions:
  - entity: "CS Unplugged (Computer Science Education Research Group, Universidad de Canterbury)"
    role: "autor de la lección que inspiró la ficha (CC BY-SA 4.0)"
    year: 2024
  - entity: "Mariano S. Cosentino"
    role: "texto, adaptación y desarrollo"
    year: 2026

# ========== COMPONENTES (escala 1-5) ==========
ludic_component: 4
reflective_component: 2
active_component: 4

# ========== COMPLEJIDAD (escala 1-5) ==========
complexity_execution: 2
complexity_organizer: 2

# ========== TIPO PRINCIPAL ==========
main_type: "Juego"

# ========== IMAGEN PROMPT ==========
image_prompt: "Ultra-wide cinematic website hero banner. Children scouts in a schoolyard doing star jumps while one holds up a sequence of hand-drawn exercise cards, including a loop card with arrows. Left side contains open negative space reserved for website interface elements. No text, no letters, no words. Wide shot."

# ========== CLASIFICACIONES ADICIONALES ==========
activity_type:
  - "Juego"
  - "Actividad física"
category:
  - "Ciencia"
  - "Tecnología"
skills:
  - "Alfabetización digital"
  - "Destreza física"
  - "Trabajo en equipo"

# ========== VALORES SCOUT ==========
scout_values:
  - "Curiosidad y Deseo de Aprender"
  - "Vida Sana y Bienestar"
scout_method:
  - "Aprender Haciendo"
  - "Sistema de Equipos"

# ========== COMPETENCIAS POR RAMA ==========
rama_castores: []  # Castores no tienen competencias definidas
rama_lobatos:
  - 32  # Me intereso por aprender cosas nuevas.
  - 34  # Me enfrento a desafíos y problemas y encuentro soluciones creativas para resolverlos.
  - 33  # Utilizo diferentes herramientas y busco soluciones para resolver situaciones cotidianas.
rama_scouts:
  - 41  # Experimento diferentes medios y tecnologías que me ayuden a resolver problemas de la vida cotidiana.
  - 46  # Exploro y experimento con diferentes técnicas y tecnologías para resolver problemas, lograr mis objetivos y descubrir soluciones creativas.
rama_caminantes:
  - 37  # Investigo y desarrollo distintas habilidades y tecnologías, que me permitan adquirir experiencias prácticas y útiles para mi vida.
  - 42  # Aplico técnicas y tecnologías disponibles en la vida cotidiana.
rama_rovers:
  - 7   # Aplico técnicas y tecnologías de la información disponibles en la vida cotidiana.
---

# Programá tu Entrenamiento

## Resumen
Las computadoras siguen instrucciones escritas en un lenguaje de programación. Cada patrulla inventa el suyo: tarjetas con dibujos de ejercicios (saltar, correr en el lugar, sentadillas, atrapar una pelotita), una tarjeta de "Empezar" y una de "Repetir". Con esas tarjetas arman un programa de entrenamiento y otra patrulla lo tiene que ejecutar al pie de la letra.

## Desarrollo
1. Entre todos, piensen ejercicios que se puedan hacer en el lugar: saltos de estrella, correr en el lugar, sentadillas, salto de esquí.
2. Cada patrulla dibuja una tarjeta por ejercicio, con la cantidad de veces (por ejemplo, "5 saltos"). Además prepara una tarjeta de "Empezar", una de "Repetir ×2", otra de "Repetir ×3" y dos de "Fin de repetir".
3. Armen un programa poniendo las tarjetas en fila, en el orden en que se hacen. Para repetir una parte, pongan una tarjeta de "Repetir" justo antes de los ejercicios que se repiten y una de "Fin de repetir" justo después: todo lo que queda entre esas dos tarjetas se hace las veces que dice la de "Repetir". Por ejemplo: Empezar, 5 saltos, Repetir ×3, 10 pasos corriendo, 2 sentadillas, Fin de repetir. Ese programa quiere decir que se hacen 5 saltos una vez y después tres veces seguidas los 10 pasos corriendo y las 2 sentadillas.
4. Calculen: ¿cuántos saltos y sentadillas en total va a hacer el que siga el programa?
5. Intercambien el programa con otra patrulla: cada una ejecuta el programa de la otra exactamente como está escrito.
6. ¿Hicieron la cantidad que calculaba la patrulla que lo escribió?

### Reglas
- Que los ejercicios sean posibles para todos.
- Nada de programas de 100 flexiones: el usuario es un amigo.

## Cierre
- ¿Para qué sirve la tarjeta de "Repetir"? ¿Cuántas tarjetas se ahorraron?
- ¿Qué pasó cuando una tarjeta no se entendía?

## Notas para el educador
- No hace falta saber nada de computación, ni para el dirigente ni para los chicos: la gracia es descubrir cómo piensa una computadora jugando.
- Un "bucle" es una parte del programa que se repite. Es una de las ideas más importantes de la programación.

---
**Fuente:** adaptada de la lección "Fitness unplugged" de [CS Unplugged](https://www.csunplugged.org/en/topics/kidbots/fitness-unplugged/), del Computer Science Education Research Group de la Universidad de Canterbury (Nueva Zelanda), publicada bajo licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). El texto y la adaptación de esta ficha son de Fogata de Recursos (2026).
