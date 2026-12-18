FROM nginx:alpine

# The official entrypoint renders this template from the two allowed env vars.
ENV NGINX_ENVSUBST_FILTER="^(N8N_ORIGIN|DIRECTUS_IMAGE_ORIGIN|STORE_COUNTRY|API_BASE_URL)$"
# Padrao = loja da Polonia (o servico atual nao precisa de variavel nova).
ENV STORE_COUNTRY=PL
ENV API_BASE_URL=""
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copy only public site content; deployment files stay outside the document root.
COPY index.html sklep.html produkt.html sukces.html anulowano.html koszyk.html platnosc.html informacje.html sledzenie.html robots.txt sitemap.xml /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/
COPY config/ /usr/share/nginx/html/config/
COPY data/ /usr/share/nginx/html/data/
COPY i18n/ /usr/share/nginx/html/i18n/
COPY prawo/ /usr/share/nginx/html/prawo/

COPY docker-entrypoint.d/40-loja-br.sh /docker-entrypoint.d/40-loja-br.sh
RUN chmod +x /docker-entrypoint.d/40-loja-br.sh && mkdir -p /etc/nginx/wolf-br

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
