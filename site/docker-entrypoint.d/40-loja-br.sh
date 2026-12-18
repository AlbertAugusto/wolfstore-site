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
    for p in / /loja /legal/termos /legal/privacidade /legal/trocas-e-devolucoes /legal/entrega-e-pagamento /legal/contato; do
      printf '  <url><loc>%s%s</loc></url>\n' "$url" "$p"
    done
    printf '</urlset>\n'
  } > sitemap.xml
else
  rm -f sitemap.xml
fi

# Enderecos em portugues: /loja abre sklep.html etc. O endereco antigo (polones) redireciona para o novo,
# com os mesmos parametros, para nao quebrar links de e-mail, do Stripe e favoritos.
routes=/etc/nginx/wolf-br/routes.conf
: > "$routes"
while read -r novo arquivo; do
  antigo="${arquivo%.html}"
  {
    printf 'location = %s { expires -1; try_files /%s =404; }\n' "/$novo" "$arquivo"
    printf 'location = %s { return 301 /%s$is_args$args; }\n' "/$antigo" "$novo"
  } >> "$routes"
done <<'ROTAS'
loja sklep.html
produto produkt.html
carrinho koszyk.html
pagamento platnosc.html
sucesso sukces.html
cancelado anulowano.html
informacoes informacje.html
rastreio sledzenie.html
legal/termos prawo/regulamin.html
legal/privacidade prawo/polityka-prywatnosci.html
legal/cookies prawo/cookies.html
legal/trocas-e-devolucoes prawo/zwroty-i-reklamacje.html
legal/entrega-e-pagamento prawo/dostawa-i-platnosc.html
legal/contato prawo/kontakt.html
legal/direito-de-arrependimento prawo/odstapienie-od-umowy.html
ROTAS
