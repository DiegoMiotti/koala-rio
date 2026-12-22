# Koala Río — Mapa 1: Arroyo Eucalipto

Videojuego HTML5 autocontenido para jugar desde el navegador en **celular o PC**: un koala se desliza por un río tropical usando una hoja como trineo.

## Controles
- **Lanzamiento inicial:** mantén presionado sobre el río y **arrastra hacia atrás/abajo** para tensar la liana (en PC también puedes mantener `↓` o `S` y soltar). La zona dorada (`92%–100%`) da **¡Impulso perfecto!**.
- **Dirección:** botones táctiles **◀** y **▶** en pantalla, o flechas `←` / `→` (`A` / `D`) en teclado.
- **Menú inicial:** pulsa **▶ JUGAR** o desliza hacia arriba.

## Contenido del Mapa 1
- **Recorrido hasta la meta (`1500 m`):** Pradera de Eucaliptos, Garganta de Piedra Roja, Valle Esmeralda y Laguna de la Meta (al cruzar los `1500 m` frena suavemente con celebración y bono de monedas/gemas).
- **Elementos del río:** corrientes rápidas (simples y **dobles corrientes turbo**), rampas de salto con bono *Tiempo en aire*, monedas, gemas, rocas y troncos esquivables (o saltables).
- **Combos y power-ups:** **Esquive al límite (*Near Miss*)** con multiplicador de racha (`×2` a `×5`) y micro-impulso, **imán de monedas** y **escudo de burbuja** (absorbe 1 golpe).
- **Mejoras guardadas en el navegador (`localStorage`):** Liana (impulso inicial), Hoja (velocidad y menor fricción) e Ingresos (multiplicador de monedas).
- **Audio procedural** con Web Audio API (sin archivos externos).

## Desplegar en Vercel
1. Entra a [vercel.com](https://vercel.com) → **Add New… → Project**.
2. Importa `DiegoMiotti/koala-rio` y pulsa **Deploy** (sitio estático puro, no requiere build command ni dependencias).
