#!/bin/sh
# Textos fixos dos HTML, robots e sitemap da loja BR. Na Polonia este script nao altera nada.
set -eu
[ "$(printf '%s' "${STORE_COUNTRY:-PL}" | tr '[:lower:]' '[:upper:]' | tr -d ' ')" = "BR" ] || exit 0
cd /usr/share/nginx/html
for f in *.html prawo/*.html; do
  sed -i \
    -e 's|<html lang="pl">|<html lang="pt-BR">|' \
    -e 's|<meta name="description" content="[^"]*">|<meta name="description" content="Wolf Store — chuteiras com frete grátis e brinde em cada produto.">|' \
    -e 's|<noscript>.*</noscript>|<noscript><p>A Wolf Store precisa de JavaScript. Ative o JavaScript para continuar.</p></noscript>|' \
    "$f"
done
url="${STOREFRONT_URL:-}"
url="${url%/}"
printf 'User-agent: *\nAllow: /\n' > robots.txt
if [ -n "$url" ]; then
  printf 'Sitemap: %s/sitemap.xml\n' "$url" >> robots.txt
  {
    printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for p in / /sklep /prawo/regulamin /prawo/polityka-prywatnosci /prawo/zwroty-i-reklamacje /prawo/dostawa-i-platnosc /prawo/kontakt; do
      printf '  <url><loc>%s%s</loc></url>\n' "$url" "$p"
    done
    printf '</urlset>\n'
  } > sitemap.xml
else
  rm -f sitemap.xml
fi
