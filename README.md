<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/svg/rukytech_horizontal_oscuro.svg">
    <img src="assets/brand/svg/rukytech_horizontal_claro.svg" alt="Logo de RuKyTech" width="240">
  </picture>
</p>

<h1 align="center">RuKyTech</h1>

<p align="center">
  Landing del estudio independiente de tecnología creativa RuKyTech.<br>
  Presenta el estudio, su primer producto real (A Ciegas) y una vía de contacto.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
</p>

<p align="center">
  <a href="https://github.com/RuKyStudio/rukytech/actions/workflows/ci.yml"><img src="https://github.com/RuKyStudio/rukytech/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-MIT-yellow.svg" alt="Licencia MIT"></a>
</p>

<p align="center">
  <strong>Demo:</strong> <a href="https://rukystudio.github.io/rukytech/">rukystudio.github.io/rukytech</a>
</p>

---

## Contexto

**Problema / idea.** Construir una marca matriz independiente que agrupe productos digitales propios, con calidez artesanal, simplicidad y calidad técnica, nacida en Ecuador con visión latinoamericana. No es una agencia de páginas web ni una consultora tecnológica genérica.

**Solución.** Una landing estática, rápida y accesible, con una dirección visual creativa e indie, sin backend ni frameworks pesados.

> Nombre **provisional** (RuKyTech). Identidad visual **preliminar**. No está confirmada disponibilidad legal, comercial, de dominios ni de redes. No se inventan datos.

**Producto.** RuKyTech arranca con un único producto real: **A Ciegas** (<https://www.aciegas.lat/>). Estado honesto: base funcional para validar, no producto lanzado. Firma «Creado por RuKyTech». No se promete comunidad, ranking global ni publicación abierta.

**Contacto.** <mailto:ruky753456@gmail.com> · Facebook <https://www.facebook.com/profile.php?id=61597371534133> · X <https://x.com/RuKyTech>.

## Capturas

<p align="center">
  <img src="docs/screenshots/desktop-1440-light.webp" alt="Landing en escritorio, tema claro" width="49%">
  <img src="docs/screenshots/desktop-1440-dark.webp" alt="Landing en escritorio, tema oscuro" width="49%">
</p>

<p align="center">
  <img src="docs/screenshots/mobile-390-light.webp" alt="Landing en móvil, tema claro" width="24%">
  <img src="docs/screenshots/mobile-390-dark.webp" alt="Landing en móvil, tema oscuro" width="24%">
</p>

Capturas de página completa en WebP (escritorio 1440 px y móvil 390 px) para mantener el peso bajo con el cielo cósmico.

## Funciones principales

- **Landing de una sola página** con navegación por anclas: hero, qué hace el estudio, producto A Ciegas, estudio/manifiesto y contacto.
- **Sistema dual claro/oscuro** con botón de cambio de tema, persistencia en `localStorage`, respeto por `prefers-color-scheme`, aplicación del tema antes de pintar (sin flash) y sin romper con `prefers-reduced-motion`.
- **Capa viva e interactiva:** cielo cósmico en canvas detrás del contenido, rastro de tinta que sigue al puntero y permanece fijo aunque se haga scroll, cursor propio de punto irregular, salpicadura de tinta en cualquier clic, tilt 3D, botones magnéticos, línea de progreso de lectura, revelado escalonado, marquesina y paralaje suave. Todo es mejora progresiva: se desactiva con `prefers-reduced-motion` y no bloquea el contenido sin JS.
- **Identidad aplicada:** paleta en tokens CSS, tipografía autohospedada (Space Grotesk + Inter, sin Google Fonts), kit de logotipos oficial en SVG/PNG (horizontal, apilado, símbolo, wordmark, avatar, icono de app y favicon; claro/oscuro/mono) y un eje espacial coherente: emblema planetario RK, órbita de proceso Idea → Diseño → Código → Producto y captura real de A Ciegas dentro de una ventana de navegador.
- **Accesibilidad:** HTML semántico, `skip-link`, foco visible `:focus-visible`, contraste AA, `aria`, enlaces externos con `rel="noopener noreferrer"` y aviso para lectores de pantalla, diseño responsive.
- **SEO básico:** `title`, `description`, `canonical`, Open Graph, Twitter Card, JSON-LD `Organization`, `robots.txt`, `sitemap.xml` y `lang="es"`.

## Stack tecnológico

- HTML5 estático.
- Tailwind CSS 4.3.5 (CLI `@tailwindcss/cli`, tokens en `@theme`).
- CSS custom properties para el tema claro/oscuro.
- JavaScript vanilla (scripts clásicos con `defer`) para el tema, las interacciones y el canvas del cielo.
- Fuentes autohospedadas con `@fontsource` (Space Grotesk + Inter, `woff2` latin).
- Sin React, sin bundler de JS y sin frameworks de servidor.
- GitHub Actions para CI y despliegue en GitHub Pages.

## Decisiones técnicas

- **HTML + Tailwind CLI sin framework:** es un sitio de contenido; carga instantánea y poco que mantener. No hay React porque no hace falta reactividad y queda listo para migrar si crece.
- **JS vanilla mínimo y progresivo:** dos scripts con `defer`. Sin JS la página se ve completa y el campo de estrellas CSS actúa como respaldo; el contenido nunca se oculta por defecto.
- **Tema sin flash:** un script inline en `<head>` aplica `data-theme` antes de pintar, con `prefers-color-scheme` como fallback y persistencia en `localStorage`.
- **Eje espacial con canvas 2D optimizado:** la Vía Láctea y las nebulosas se generan con ruido fBm y filtro Kuwahara. El DPR se limita a 1,35, se pinta a 30 fps con fondo cacheado, las texturas se construyen en tiempo libre, el bucle se pausa con la pestaña oculta y con `prefers-reduced-motion` se dibuja un solo fotograma.
- **Rastro y cursor fijos al viewport:** el canvas del rastro usa `position: fixed` y coordenadas `clientX/clientY`, así acompaña al puntero también después del scroll. El cursor propio es un punto pequeño con deformaciones leves, no una mancha de pincel.
- **Fondo cósmico sin sacrificar legibilidad:** el canvas vive en `z-index: 0` y las secciones por encima con fondos semitransparentes; las tarjetas mantienen fondos sólidos y el campo de estrellas CSS se oculta cuando el canvas está activo para no duplicar capas animadas.

## Instalación

Requisitos: Node.js 20+ y npm.

```bash
git clone https://github.com/RuKyStudio/rukytech.git
cd rukytech
npm install
npm run build      # compila src/index.css -> assets/index.css
```

Para verla en local, sírvela por HTTP:

```bash
npx serve .
# abrir http://localhost:3000
```

Abrir `index.html` con doble clic también funciona para el tema y el revelado, pero las fuentes autohospedadas pueden no cargar por CORS; para verla igual que en producción, usa HTTP.

### Desarrollo

```bash
npm run dev:css    # Tailwind --watch sobre src/index.css
```

## Pruebas

Sitio estático sin lógica de negocio; todavía no hay suite automatizada. La CI ejecuta el build en cada push y pull request a `main`:

```bash
npm run build      # compila sin errores
```

Verificación manual y de calidad:

- Contraste WCAG AA revisado sobre pares clave (claro/oscuro).
- Responsive 320/360/390/768/1024/1440 px sin desborde horizontal, en claro y oscuro.
- Emblema planetario verificado: núcleo, aro de tinta, órbita fina y luna azul sin recortes, con la línea de proceso dentro del hero en 320–1440 px.
- Interacciones verificadas en Chrome headless: rastro de tinta fijo tras el scroll, cursor propio, revelado 17/17, tilt, botones magnéticos y salpicadura de tinta en cada clic.
- Cielo cósmico verificado: ~200 estrellas con halo y parpadeo, 60 fps a 1440×900 (peor frame 17 ms), repintado al cambiar de tema y DPR limitado a 1,35.
- Sin JS y con `prefers-reduced-motion`: contenido visible, sin animaciones y con un único fotograma estático del canvas.
- Navegación por teclado, foco visible, `skip-link` y enlaces externos seguros.
- Objetivo Lighthouse móvil 90+.

## Estructura del proyecto

```text
rukytech/
  index.html              # página única (semántica, ES, dual tema)
  src/index.css           # Tailwind + @font-face + tokens + componentes
  assets/
    theme.js              # tema + capa viva (tinta, tilt, revelado, progreso)
    cosmos.js             # cielo cósmico en canvas
    index.css             # salida compilada (npm run build)
    fonts/                # woff2 latin autohospedados
    brand/                # kit oficial de logos (svg/ y png/)
    product/              # captura real de A Ciegas (PNG + WebP)
  docs/screenshots/       # capturas 1440/390 px en claro y oscuro
  .github/workflows/      # CI y despliegue en GitHub Pages
  robots.txt
  sitemap.xml
  package.json
  README.md
  LICENSE
  .editorconfig
  .gitignore
```

## Autor

Desarrollado por **RuKyTech**, estudio independiente de tecnología creativa. Contacto: <mailto:ruky753456@gmail.com>.

## Licencia

Código bajo la licencia [MIT](LICENSE). La marca RuKyTech es provisional; la licencia no concede derechos sobre la marca.
