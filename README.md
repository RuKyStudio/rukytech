# RuKyTech

Landing del estudio independiente de tecnología creativa RuKyTech, con base en Ecuador.

[Visitar el sitio](https://rukystudio.github.io/rukytech/) · [Contacto](mailto:ruky753456@gmail.com) · [Facebook](https://www.facebook.com/profile.php?id=61597371534133) · [X](https://x.com/RuKyTech)

<p align="center">
  <img src="docs/screenshots/desktop-1440-light.webp" alt="RuKyTech en escritorio, tema claro" width="70%">
  <img src="docs/screenshots/mobile-390-dark.webp" alt="RuKyTech en móvil, tema oscuro" width="22%">
</p>

## Qué presenta

El estudio, su producto A Ciegas y una vía de contacto. La marca RuKyTech es provisional; A Ciegas sigue en etapa de validación.

## Funciones principales

- Página de una sola sección con navegación por anclas.
- Tema claro y oscuro, con preferencia guardada y detección del tema del sistema.
- Fondo e interacciones visuales con respeto por `prefers-reduced-motion`.
- Diseño adaptable, navegación por teclado, foco visible y metadatos para compartir.

## Tecnologías

HTML · Tailwind CSS 4 · JavaScript · fuentes autohospedadas · GitHub Pages.

## Desarrollo local

Requiere Node.js 20 o superior y npm.

```bash
git clone https://github.com/RuKyStudio/rukytech.git
cd rukytech
npm install
npm run build
npx serve .
```

Abre `http://localhost:3000`. Para compilar CSS mientras editas, ejecuta `npm run dev:css`.

El código está bajo [MIT](LICENSE). La licencia no cubre la marca RuKyTech ni sus recursos de identidad.
