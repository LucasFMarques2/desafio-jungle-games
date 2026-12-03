# Kurio · Marketplace de NFTs

Desafio de frontend: marketplace de NFTs com catálogo, detalhe, carrinho, login, pagamento com carteira, confirmação de pedido, perfil, carteiras e atualização em tempo real.

O backend é simulado no próprio navegador com **MSW** (REST + Socket.IO), com contratos tipados, cenários de falha e um painel de controle. Não há servidor para subir.

**Demo:** https://desafio-jungle-games.vercel.app

As decisões técnicas, os contratos e os desvios do Figma estão em [ARCHITECTURE.md](./ARCHITECTURE.md).

## Stack

| Área        | Escolha                                                           |
| ----------- | ----------------------------------------------------------------- |
| Base        | React 19, TypeScript, Vite                                        |
| Rotas       | TanStack Router (rotas por arquivo, busca validada com zod)       |
| Dados       | TanStack Query + Axios (cliente único com interceptores)          |
| Contratos   | zod v4 (os mesmos schemas validam formulários, respostas e mocks) |
| UI          | Tailwind CSS v4, shadcn (base-nova) sobre Base UI, lucide-react   |
| Mocks       | MSW 2 (REST) + `@mswjs/socket.io-binding` (tempo real)            |
| Testes      | Playwright (desktop 1440 px e mobile 390 px)                      |
| Performance | Lighthouse CI (`@lhci/cli`)                                       |

## Como rodar

Requisitos: Node 22+ e npm.

```bash
npm install
cp .env.example .env   # opcional: os valores padrão já servem
npm run dev            # http://localhost:5173
```

### Variáveis de ambiente

| Variável            | Padrão | Para quê                                                 |
| ------------------- | ------ | -------------------------------------------------------- |
| `VITE_API_URL`      | `/api` | Base das chamadas REST (o MSW responde neste caminho)    |
| `VITE_SOCKET_URL`   | vazio  | Origem do Socket.IO; vazio = mesma origem (interceptada) |
| `VITE_ENABLE_MOCKS` | `true` | Liga o MSW. Mantenha `true` na demonstração e no deploy  |

## Credenciais de demonstração (fictícias)

| Conta            | Senha       | Observação                                             |
| ---------------- | ----------- | ------------------------------------------------------ |
| `demo@kurio.dev` | `Kurio2026` | Carteira principal (Ethereum) e reserva (Polygon)      |
| `ana@kurio.dev`  | `Kurio2026` | Só carteira principal; útil para testar troca de conta |

As senhas ficam apenas como hash PBKDF2-SHA256 com sal no banco simulado.

Cupons:

| Código       | Efeito                                           |
| ------------ | ------------------------------------------------ |
| `KURIO10`    | 10% de desconto no subtotal                      |
| `LANCAMENTO` | 0.1 ETH de desconto em pedidos a partir de 1 ETH |
| `BEMVINDO`   | Expirado (mostra o erro de cupom expirado)       |

Endereços fictícios para cadastrar carteiras: `0x7A3f9C2e5B8d1F4a6E0c3B9D2f5A8e1C4b7D9f20` (Ethereum/Polygon) e `9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin` (Solana).

## Painel de mocks

A aba **Mocks** (lateral esquerda da tela) controla o backend simulado. A configuração fica no `localStorage`, vale para todas as abas e sobrevive a refresh.

- **Cenário**: padrão, catálogo vazio, pagamento recusado, conexão da carteira recusada, pedido criado com resposta perdida (503).
- **Latência**: sem atraso, rápida, lenta (2,5 s), variável (com semente) e fora de ordem.
- **Falha**: sem conexão, timeout, erro 500 ou 503, só nas rotas que começam com o caminho informado (ex.: `/api/nfts`).
- **Ações**: "Derrubar conexão" do tempo real (o app reconecta e reconcilia), "Expirar sessão agora", "Restaurar configuração padrão" e **"Resetar dados simulados"** (recria o banco inicial).

Pelo console ou pelos testes, a mesma API fica em `window.__KURIO_MOCKS__` (ex.: `updateNft('emerald-ape-042', { priceEth: '2.5' })` muda o preço e publica o evento de tempo real).

### Reset completo

Painel → **Resetar dados simulados**. Para zerar tudo (inclusive sessão e visitante), limpe o `localStorage` do site.

## Fluxos de falha para testar à mão

| Situação                                  | Como provocar                                                         | O que acontece                                                                   |
| ----------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Preço muda com o NFT no carrinho          | `__KURIO_MOCKS__.updateNft(...)` com o carrinho ou o pagamento aberto | Aviso no item, total recotado, "Confirmar compra" bloqueado até aceitar          |
| Estoque acaba                             | `updateNft(id, { available: 0 })`                                     | Item esgotado sai do total; finalização bloqueada                                |
| Sessão expira no meio da compra           | Painel → "Expirar sessão agora"                                       | Login abre na mesma página e volta para ela depois de entrar                     |
| Carteira recusa a conexão                 | Cenário "Conexão da carteira recusada"                                | Motivo exibido junto das carteiras; a revisão não abre                           |
| Pagamento recusado                        | Cenário "Pagamento recusado"                                          | Pedido termina recusado, estoque devolvido, carrinho intacto                     |
| Resposta perdida depois de criar o pedido | Cenário "Pedido criado, resposta perdida"                             | O app repete com a mesma `Idempotency-Key` e chega ao mesmo pedido               |
| Refresh com pedido pendente               | Recarregar `/pedido/:id` logo após pagar                              | O estado vem da API e o pedido termina normalmente                               |
| Queda do tempo real                       | Painel → "Derrubar conexão"                                           | Reconecta sozinho e busca de novo o que está na tela                             |
| API fora do ar / lenta / fora de ordem    | Painel → falha ou latência                                            | Estados de erro com "Tentar novamente"; resposta antiga nunca sobrescreve a nova |

## Comandos

| Comando                   | Faz                                                          |
| ------------------------- | ------------------------------------------------------------ |
| `npm run dev`             | Servidor de desenvolvimento                                  |
| `npm run build`           | Typecheck + build de produção em `dist/`                     |
| `npm run preview`         | Serve o build                                                |
| `npm run typecheck`       | `tsc -b`                                                     |
| `npm run lint`            | ESLint                                                       |
| `npm run format`          | Prettier                                                     |
| `npm run test:e2e`        | Playwright (sobe o Vite na porta 5180, desktop + mobile)     |
| `npm run test:e2e:ui`     | Playwright em modo interativo                                |
| `npm run test:e2e:report` | Abre o último relatório                                      |
| `npm run lighthouse`      | Build + Lighthouse mobile e desktop (precisa de `@lhci/cli`) |

## Testes

Os E2E (`e2e/`) cobrem cada etapa: contratos da API simulada (`*-api.spec.ts`) e os fluxos de tela, sempre em desktop e mobile. Cada teste abre um navegador limpo, então o banco simulado começa do zero.

Principais arquivos: `home`, `nft-detail`, `cart`, `auth`, `favorites`, `checkout`, `order`, `profile`, `wallets`, `realtime`, `mocks`, `layout`.

## Lighthouse

```bash
npm install -D @lhci/cli   # uma vez
npm run lighthouse
```

A configuração fica em `lighthouse/lighthouserc.{mobile,desktop}.json`: 3 medições por página (Início, Detalhe, Carrinho) em cada perfil, com limites para acessibilidade, LCP, CLS e TBT. Os relatórios HTML e JSON vão para `lighthouse/reports/`.

## Deploy (Vercel)

O `vercel.json` já configura o build (`npm run build` → `dist`) e o fallback de rotas para o `index.html` (refresh em qualquer rota funciona). Os mocks e o tempo real rodam no navegador, então o deploy é estático:

1. Importe o repositório na Vercel (framework: Vite).
2. Publique. Nenhuma variável de ambiente é necessária: `VITE_ENABLE_MOCKS` já é `true` por padrão.

Cada push na `main` gera um novo deploy de produção em https://desafio-jungle-games.vercel.app.

## Estrutura

```
src/
  app/          layout, providers, roteador, conexão de tempo real e sessão
  routes/       rotas do TanStack Router (finas: só ligam página, busca e auth)
  features/     uma pasta por funcionalidade: api/, hooks/, components/, model/, lib/, pages/
  shared/       contratos (api/contracts), cliente HTTP, sessão, dinheiro, UI e componentes comuns
  mocks/        MSW: handlers REST, servidor Socket.IO, banco simulado, fixtures e painel
e2e/            testes Playwright
lighthouse/     configuração e relatórios do Lighthouse CI
```
