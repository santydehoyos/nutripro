# 🥦 NutriPro

Nutricionista virtual con IA: planes de alimentación, macros, recetas, lista de la compra y seguimiento.
Hecho con React + Vite y la API de Anthropic.

## Uso

1. Abre la web publicada.
2. La primera vez que envíes un mensaje te pedirá tu **API key de Anthropic** (`sk-ant-...`).
   Se guarda solo en tu navegador (localStorage), nunca en el repositorio.
3. Rellena tu perfil y chatea. Con 📎 puedes subir el ticket de la compra o fotos de la nevera.

> ⚠️ La app llama a la API directamente desde el navegador, así que la key queda en tu dispositivo.
> Úsala solo tú, y pon un límite de gasto en console.anthropic.com. Si quieres compartirla con más gente,
> necesitas un pequeño backend/proxy que guarde la key.

## Desarrollo local

```bash
npm install
npm run dev
```

## Publicar en GitHub Pages

1. Sube este proyecto a un repositorio nuevo (rama `main`).
2. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada `git push` a `main` despliega automáticamente. La URL será
   `https://TU_USUARIO.github.io/NOMBRE_DEL_REPO/`.

## Aviso

NutriPro es un asistente virtual y no sustituye el asesoramiento de un médico o nutricionista colegiado.
