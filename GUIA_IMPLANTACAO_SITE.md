# GUIA DE IMPLANTAÇÃO — Site Wolf Store (Fase 3/4)

Site novo em paralelo ao antigo. **Nada do site antigo nem do repositório do pai é tocado.**

| Item | Valor |
|---|---|
| API (já no ar) | `https://n8n-wolfstore-api.sulcxk.easypanel.host` |
| Site novo (alvo) | `https://n8n-wolfstore-site.sulcxk.easypanel.host` (confirmar na tela do serviço — passo 2.5) |
| Site antigo (intocado) | `https://suporte-start-wolf-store.sulcxk.easypanel.host` |
| Repositório novo | `albertaugusto/wolfstore-site` (troque pelo seu usuário real do GitHub, se for outro) |

> **Pegadinha nº 1 — prefixo `n8n-`:** o projeto do EasyPanel se chama `n8n`, então **todas** as URLs públicas levam `n8n-` na frente, qualquer que seja o nome do serviço. Sempre confira a URL real na tela do serviço antes de colar em CORS/STOREFRONT_URL.

---

## O que mudou no código (resumo)

| Arquivo | Mudança |
|---|---|
| `site/assets/js/api-base.js` | **Novo.** `const API_BASE='https://n8n-wolfstore-api...'` — único lugar com a URL da API |
| 8 HTMLs (`index, sklep, produkt, sukces, anulowano, koszyk, platnosc, informacje`) | +1 linha: `<script src="assets/js/api-base.js" defer>` **antes** de `i18n.js` |
| `site/assets/js/catalog.js` | `load()` busca `API_BASE+'/api/catalog'`; imagens aceitam URL https (antes só `assets/img/*.webp`) |
| `site/assets/js/app.js` | config vem de `API_BASE+'/api/config'` (o `site.config.json` local virou **fallback**, que mantém `salesEnabled:false`); `localImage()` aceita https e converte links do Google Drive |
| `site/assets/js/cart.js` | miniatura do carrinho aceita URL https; o POST do checkout agora também envia `locale` (idioma do site) |

Intactos: `data/catalog.json`, `config/site.config.json`, `nginx.conf`, `Dockerfile`.

**Falha da API:** se `/api/catalog` falhar, o site mostra a mensagem existente "Nie udało się wczytać sklepu. Odśwież stronę." Se só `/api/config` falhar, usa o config local (vendas desligadas, por segurança). Erros de checkout continuam usando o `setError` do `cart.js`.

**Por que `locale` foi adicionado:** o contrato da API lista `{items, locale, email}`, mas o `cart.js` original enviava só `items`. `email` **não** foi adicionado (o site não tem campo de e-mail; o Stripe Checkout coleta). Se o teste do passo 4.3 acusar erro 400 pedindo e-mail, avise: é ajuste de 1 linha na API ou no front.

---

## PASSO 1 — Repositório próprio no GitHub

**Por que copiar para uma pasta nova (e não rodar git dentro de `wolf-store-v2`)?** O projeto `wolf-store-v2` tem `admin/`, `n8n/`, `tools/`, `.env.example`, etc. Subir tudo isso para o GitHub arrisca expor dados internos. Com uma pasta nova só com `site/`, o repositório contém exatamente o que o EasyPanel precisa, e o layout `site/` casa com o caminho de build `/site`.

### 1.1 Criar o repositório vazio (no navegador)
1. Entre em https://github.com/new
2. **Repository name:** `wolfstore-site`
3. **Visibility:** **Public** (recomendado: o site não tem segredo nenhum — é HTML público — e o EasyPanel clona sem configurar chave). Se preferir Private, veja a nota no fim do passo 2.2.
4. **NÃO** marque "Add a README", ".gitignore" nem "license" (o repositório precisa nascer vazio).
5. Clique **Create repository**. Deixe a página aberta: ela mostra a URL `https://github.com/SEU_USUARIO/wolfstore-site.git`.

### 1.2 Preparar a pasta local (PowerShell)
Salve o arquivo `wolfstore-site.zip` (entregue por mim) em `Downloads` e rode:

```powershell
Expand-Archive -Path "$env:USERPROFILE\Downloads\wolfstore-site.zip" -DestinationPath "$env:USERPROFILE" -Force
cd "$env:USERPROFILE\wolfstore-site"
dir
```
**Esperado:** aparecem `site`, `.gitignore`, `README.md`, `GUIA_IMPLANTACAO_SITE.md` (use `dir -Force` para ver o `.gitignore`).

### 1.3 Enviar para o GitHub
Troque `SEU_USUARIO` pelo seu usuário (sugestão: `albertaugusto`):

```powershell
git init -b main
git config user.name "Seu Nome"
git config user.email "seu-email-do-github@exemplo.com"
git add .
git commit -m "Wolf Store: site estatico consumindo a API nova"
git remote add origin https://github.com/SEU_USUARIO/wolfstore-site.git
git push -u origin main
```
- Na primeira vez, o Windows abre uma janela do navegador para você entrar no GitHub (Git Credential Manager). Entre e autorize. **Não cole senha nem token em chat.**
- **Esperado:** a última linha mostra `branch 'main' set up to track 'origin/main'`. Atualize a página do GitHub: aparecem `site/`, `README.md`, etc.
- Se `git` não for reconhecido: instale em https://git-scm.com/download/win, feche e reabra o PowerShell.
- Para futuras alterações: `git add . ; git commit -m "descrição" ; git push`.

---

## PASSO 2 — EasyPanel: criar o serviço do site

> Os nomes dos botões podem variar um pouco conforme a versão do EasyPanel; a lógica é a mesma.

### 2.1 Criar o serviço
1. Abra o EasyPanel → clique no projeto **`n8n`**.
2. **+ Service** → **App**.
3. **Nome do serviço:** `wolfstore-site` → criar.

### 2.2 Fonte (Source)
1. Aba **Source** (Fonte) → **GitHub**.
2. **Owner:** seu usuário · **Repository:** `wolfstore-site` · **Branch:** `main`
3. **Build Path (Caminho de build):** `/site`
4. Salve.

> Repositório **Private**: o EasyPanel mostra uma chave pública (deploy key) na aba Source. Copie-a e adicione em GitHub → repositório → Settings → Deploy keys → Add deploy key (marcar só leitura). Use então a URL SSH do repositório no EasyPanel.

### 2.3 Build
1. Aba **Build** → método **Dockerfile**, arquivo `Dockerfile` (fica em `/site/Dockerfile`, já relativo ao caminho de build).
2. Salve.

### 2.4 Variáveis de ambiente (aba **Environment / Ambiente**)
É um editor de texto: **uma variável por linha**, formato `NOME=valor`. Adicione exatamente:

```
N8N_ORIGIN=https://n8n-wolfstore-api.sulcxk.easypanel.host
DIRECTUS_IMAGE_ORIGIN=https://lh3.googleusercontent.com
```
- `N8N_ORIGIN`: origem da API, **sem barra final e sem caminho**. Entra no `connect-src` do CSP — **sem isso o navegador bloqueia todo `fetch` para a API** (vitrine fica em branco).
- `DIRECTUS_IMAGE_ORIGIN`: hosts de imagem permitidos no `img-src`. Aceita **vários separados por espaço**, ex.: `https://lh3.googleusercontent.com https://cdn.seudominio.com`. Só entram aqui hosts que as imagens do catálogo realmente usam.

**Sobre as imagens do Google Drive:** um link `drive.google.com/file/d/ID/view` é uma *página* do Drive, não uma imagem — nunca carrega num `<img>`. O equivalente que serve a imagem direto é `https://lh3.googleusercontent.com/d/ID`. O site já converte links `drive.google.com/file/d/...` automaticamente para esse formato; por isso o host a liberar no CSP é `lh3.googleusercontent.com`. Requisito: o arquivo no Drive precisa estar compartilhado como **"Qualquer pessoa com o link"** (leitor). Se as imagens do Sheets forem de outro host (CDN, Cloudinary etc.), acrescente-o na lista.

Salve (**Save**).

### 2.5 Domínio e porta
1. Aba **Domains (Domínios)** → mantenha o domínio gerado automaticamente.
2. Confira que a **porta do serviço (Proxy port)** é **80** (o Nginx do Dockerfile escuta na 80).
3. **Anote/confirme a URL final** exibida na tela. Esperado: `https://n8n-wolfstore-site.sulcxk.easypanel.host`. Se a sua for diferente, use **a que aparece na tela** nos passos 3 e 4.

### 2.6 Deploy
Clique **Deploy**. Acompanhe **Logs/Deployments** até terminar. Esperado nos logs do Nginx: sem erro de sintaxe de configuração. Depois abra a URL do site: a home deve carregar (a vitrine só funcionará de verdade depois do passo 3).

---

## PASSO 3 — EasyPanel: ajustar a API (`n8n-wolfstore-api`)

1. Projeto `n8n` → serviço da API → aba **Environment / Ambiente** (editor de texto; não existe aba de secrets).
2. Localize a linha `CORS_ORIGIN=...` e **mantenha o que já existe**, **acrescentando** a URL do site novo no mesmo formato de lista já usado (se a lista é separada por vírgula, adicione `,https://n8n-wolfstore-site.sulcxk.easypanel.host`). Só a origem: **sem barra final, sem caminho**. Exemplo da forma (não apague seus valores reais):
   ```
   CORS_ORIGIN=<valores-que-já-estavam>,https://n8n-wolfstore-site.sulcxk.easypanel.host
   ```
3. Altere/adicione a linha:
   ```
   STOREFRONT_URL=https://n8n-wolfstore-site.sulcxk.easypanel.host
   ```
   (hoje aponta para o site do pai; é isso que causa o 404 em `/sukces.html`). Sem barra final.
4. **Não mexa** nas outras linhas (chaves do Stripe, banco, etc.) e **não cole valores secretos** em lugar nenhum fora desta tela.
5. **Save** → **Deploy/Redeploy** do serviço da API. Aguarde ficar verde.
6. Teste rápido no navegador: `https://n8n-wolfstore-api.sulcxk.easypanel.host/health` → resposta ok.

> O site antigo do pai deixa de receber o redirect de pagamento da API enquanto `STOREFRONT_URL` apontar para o novo. Como o checkout do site antigo nunca foi configurado (a URL do webhook era placeholder), isso não quebra nada que funcionava.

---

## PASSO 4 — Checklist de teste ponta a ponta

Use **janela anônima** e, com a página aberta, **F12 → aba Console** (e Network).

### 4.1 Vitrine
| Ação | Esperado |
|---|---|
| Abrir `https://n8n-wolfstore-site.sulcxk.easypanel.host` | Home carrega, cabeçalho e rodapé aparecem |
| Network: filtrar `api` | `catalog` e `config` com status **200**, vindos de `n8n-wolfstore-api...` |
| Console | **Sem** erros vermelhos. Nenhum `Content Security Policy`/`CORS` |
| Abrir `sklep.html` | Produtos reais listados (inclui `WS-000001`, 597,00 zł) com **foto carregando** |
| Abrir um produto | Galeria, tamanhos e botão de adicionar funcionam |

Se aparecer **CORS error** → passo 3.2 incompleto (URL errada/redeploy não feito). Se aparecer **CSP violation em `connect-src`** → `N8N_ORIGIN` faltando/errado (passo 2.4) e redeploy do site. Se foto não carrega e o erro é `img-src` → host da imagem não está em `DIRECTUS_IMAGE_ORIGIN`. Foto quebrada **sem** erro de CSP → arquivo do Drive não está público.

### 4.2 Carrinho e checkout
1. Escolha tamanho (e brinde, se pedir) → adicionar → o carrinho abre com o item e a miniatura.
2. **Finalizar compra** → o navegador redireciona para `checkout.stripe.com` (**modo test**).
3. Cartão `4242 4242 4242 4242`, validade futura qualquer, CVC qualquer, e-mail qualquer.

### 4.3 Sucesso
Após pagar, o Stripe redireciona para `https://n8n-wolfstore-site.sulcxk.easypanel.host/sukces.html` → **página de sucesso carrega (não 404)**. Se `/api/checkout` devolver erro 400 no Network, copie a resposta e me envie (possível exigência de `email`).

### 4.4 Banco
No **Postgres Client** do EasyPanel, **digite à mão** (ou cole do Bloco de Notas) — nunca cole direto do chat/navegador: o cliente corrompe texto colado (`^[[200~`).

```
\c wolf_store
SELECT order_number, payment_status FROM orders ORDER BY created_at DESC LIMIT 1;
```
**Esperado:** o pedido mais recente com `payment_status = paid`. (O webhook do Stripe leva alguns segundos; repita se vier `pending`.)

### 4.5 Caminho de falha
1. EasyPanel → serviço `n8n-wolfstore-api` → **Stop**.
2. No site novo, abra janela anônima nova (ou Ctrl+F5 com DevTools → Network → "Disable cache", pois o catálogo tem cache de 60 s).
3. **Esperado:** mensagem "Nie udało się wczytać sklepu. Odśwież stronę." (em vez de página quebrada/em branco).
4. EasyPanel → **Start** na API; recarregue: a vitrine volta. **Não esqueça de religar.**

### 4.6 Cache do catálogo
Publicou/alterou produto no Sheets e rodou o webhook do n8n? A vitrine reflete em **até ~1 minuto** (`max-age=60`). Recarregue depois disso antes de achar que deu erro.

---

## PASSO 5 — Rollback e coexistência

- O site antigo (`suporte-start-wolf-store...`) **continua no ar e não foi modificado**; nenhum arquivo, serviço ou repositório do pai foi tocado.
- O site novo só "entra" quando você (ou o pai) direcionar tráfego para ele. Se algo quebrar: **não divulgue/redirecione** a URL nova — nada mais é preciso.
- Para desfazer a troca na API: em `n8n-wolfstore-api` → Ambiente, volte `STOREFRONT_URL` ao valor anterior e remova a URL nova do `CORS_ORIGIN` → redeploy.
- Para desfazer só o código do site: GitHub → `git revert HEAD` / `git push`, e o EasyPanel refaz o deploy.
- O site do pai só sai do ar na **Fase 6** (domínio próprio), não agora.

---

## Resumo das pegadinhas

1. **`n8n-`** em toda URL pública do projeto `n8n` — conferir sempre na tela do serviço.
2. **Postgres Client** corrompe texto colado → digitar à mão ou colar do Bloco de Notas.
3. **Catálogo com cache de 60 s** — esperar ~1 min após publicar.
4. **Segredos:** nunca escritos neste guia nem no repositório (`.gitignore` bloqueia `.env`). Leia/edite-os só nas telas do EasyPanel.
5. **`N8N_ORIGIN` sem barra final**; `CORS_ORIGIN` e `STOREFRONT_URL` só com a origem (sem caminho).
6. **Imagens do Drive:** usar `lh3.googleusercontent.com/d/ID` (o site converte) + arquivo público.
