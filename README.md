# Wolf Store — site (storefront estático)

HTML + CSS + JS puro, servido por Nginx (`site/Dockerfile`). Sem build.

- Dados: `GET /api/catalog` e `GET /api/config` da API (URL em `site/assets/js/api-base.js`).
- Checkout: `POST /api/checkout` (URL vem do `/api/config`).
- Deploy: EasyPanel, fonte GitHub, **caminho de build `/site`**.
- Variáveis do serviço: `N8N_ORIGIN` (origem da API) e `DIRECTUS_IMAGE_ORIGIN` (hosts de imagem, separados por espaço).
- Passo a passo completo: `GUIA_IMPLANTACAO_SITE.md`.
