# Step Zero — www.mystepzero.com

Marketing site for **Step Zero**, an AI lab building the future of mental
health. A single-page, dark-theme site featuring a scroll-driven journey: a
figure walks through a neon city, a desert night, and a jungle, then climbs a
staircase into the sunrise.

**Live site:** https://www.mystepzero.com

## Stack

Plain static files — HTML, CSS, and vanilla JavaScript. No build step, no
dependencies. The only external resource is Google Fonts (Quicksand).

## Local development

Open `index.html` directly in a browser, or serve the folder:

```sh
python3 -m http.server
```

## Deployment

Deployed with GitHub Pages from the `main` branch root. Pushing to `main`
redeploys automatically. The `CNAME` file sets the custom domain.
