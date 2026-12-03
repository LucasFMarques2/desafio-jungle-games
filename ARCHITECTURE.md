# Arquitetura

Este documento explica como o app está organizado, os contratos com a API (REST e tempo real) e as decisões que não ficam óbvias lendo o código. Instruções de uso estão no [README](./README.md).

## 1. Organização

O código é dividido **por funcionalidade**, não por tipo de arquivo:

```
src/features/<funcionalidade>/
  api/         serviços (Axios) e queryOptions (chaves de cache)
  hooks/       useQuery/useMutation e regras de tela reutilizáveis
  components/  componentes da funcionalidade
  model/       tipos e funções puras (sem React)
  lib/         utilidades com efeitos (canvas, câmera...)
  pages/       telas montadas pelas rotas
```

- `src/routes/` só liga a URL à página: validação da busca (`validateSearch` com zod), `beforeLoad: requireAuth` nas rotas privadas e `loader` que já dispara as consultas (sem `await`, para a tela abrir na hora com skeleton).
- `src/shared/` guarda o que é de todas as funcionalidades: **contratos** (`shared/api/contracts`), cliente HTTP, sessão, dinheiro em ETH, componentes e UI base.
- `src/mocks/` é o "backend": handlers REST, servidor Socket.IO, banco simulado, fixtures e painel. O app nunca importa de `mocks/` (só o `main.tsx`, por import dinâmico).

## 2. Contratos

Os schemas zod em `shared/api/contracts/*` são a fonte única de verdade:

- o app valida **toda resposta** com `parseResponse` (formato inesperado vira erro tratado, não tela quebrada);
- os formulários usam os **mesmos** schemas para validar antes de enviar;
- os handlers do MSW usam os mesmos schemas para validar o corpo e responder 422.

### Erro padrão

```json
{
  "error": {
    "code": "validation_error",
    "message": "...",
    "fields": { "email": "..." }
  }
}
```

| `code`                  | HTTP | Uso                                                                |
| ----------------------- | ---- | ------------------------------------------------------------------ |
| `validation_error`      | 422  | Corpo inválido; `fields` aponta cada campo                         |
| `invalid_credentials`   | 401  | E-mail ou senha incorretos (não revela se a conta existe)          |
| `session_invalid`       | 401  | Sessão ausente, desconhecida ou vencida                            |
| `forbidden`             | 403  | Ação recusada (ex.: carteira recusou a conexão)                    |
| `not_found`             | 404  | Recurso inexistente **ou de outra conta** (não vaza existência)    |
| `conflict`              | 409  | Dado já existe, cotação vencida, chave de idempotência reutilizada |
| `availability_conflict` | 409  | Preço, estoque ou cupom mudaram                                    |
| `transient_failure`     | 503  | Falha temporária: pode repetir                                     |

O cliente Axios transforma tudo em `ApiError` (`kind`, `status`, `fields`, `isRetryable`). Falhas de transporte viram `network_error`, `timeout` ou `canceled`.

Regra de tela: **erro de campo aparece só no campo** (com foco no primeiro); o aviso geral do formulário fica para o que não tem campo (senha incorreta, rede, conflito de valores).

### Endpoints

| Método e rota                           | Descrição                                                                     |
| --------------------------------------- | ----------------------------------------------------------------------------- |
| `GET /api/nfts`                         | Catálogo: busca, coleções, redes, faixa de preço, aba, ordem, página, facetas |
| `GET /api/nfts/featured`                | Carrossel e NFT em destaque                                                   |
| `GET /api/nfts/:id`                     | Detalhe com edições, galeria e avaliações                                     |
| `POST /api/auth/register` · `login`     | Cria sessão (e junta o carrinho do visitante na conta)                        |
| `GET /api/auth/session` · `POST logout` | Sessão atual / encerrar                                                       |
| `GET/PUT/DELETE /api/favorites[/:id]`   | Favoritos (idempotentes)                                                      |
| `GET /api/cart`                         | Carrinho inteiro já cotado                                                    |
| `POST/PATCH/DELETE /api/cart/items`     | Adicionar, alterar quantidade, remover                                        |
| `PUT/DELETE /api/cart/coupon`           | Aplicar/remover cupom                                                         |
| `POST /api/cart/acknowledge`            | Aceitar os preços atuais depois de uma mudança                                |
| `GET/PATCH /api/profile`                | Perfil (409 por campo para usuário, e-mail ou ENS em uso)                     |
| `PUT/DELETE /api/profile/avatar`        | Avatar (data URL já reduzida no app)                                          |
| `POST /api/profile/password`            | Troca de senha (confere a atual; encerra as outras sessões)                   |
| `GET/POST/PATCH /api/wallets`           | Carteiras principal e secundária                                              |
| `POST/DELETE /api/wallet-sessions`      | Conexão simulada com a carteira (pode ser recusada)                           |
| `POST /api/checkout/quote`              | Cotação congelada por 10 min                                                  |
| `POST /api/orders`                      | Cria o pedido (`Idempotency-Key` obrigatória)                                 |
| `GET /api/orders/:id`                   | Estado e recibo do pedido                                                     |

## 3. Sessão

- Login devolve um **token** que vai no header `Authorization: Bearer`. Ele fica no `localStorage` para a sessão sobreviver a refresh.
- Numa API real o ideal seria um **cookie HttpOnly** (o JavaScript não lê o token, o que reduz o impacto de XSS). Com MSW não existe servidor para emitir esse cookie, então o token no header é a alternativa honesta; o resto do app não depende de onde o token mora (só o `session-store` e o interceptor sabem).
- Sessão expira após **30 min sem uso** (cada requisição renova).
- **401 `session_invalid`** com o token atual: o interceptor limpa o token e avisa o app. O app apaga os dados privados e abre o login **na mesma página**, com `voltar` = URL atual. Uma resposta atrasada de outra sessão não derruba a atual (o interceptor compara o token enviado com o ativo).
- **Abas**: o evento `storage` sincroniza entrar/sair entre abas.
- **Visitante**: um id (`X-Guest-Id`) identifica o carrinho de quem não entrou; ao entrar, os itens (e o cupom) vão para a conta, respeitando o estoque.
- **Troca de conta**: `clearPrivateCache` remove favoritos, perfil, carteiras, pedidos e cotação; o carrinho é buscado de novo (muda de dono). As chaves de cache privadas incluem o id do usuário, então dados de uma conta nunca aparecem para outra.

## 4. Cache e dados (TanStack Query)

- `staleTime` de 30 s, sem refetch ao focar a janela; o tempo real cobre mudanças de preço e estoque.
- **Retry só para falhas transitórias** (rede, timeout, 5xx). Erros 4xx não se resolvem repetindo.
- **Mutations nunca repetem sozinhas**, com uma exceção controlada: a criação do pedido, que repete só falhas transitórias e sempre com a mesma chave de idempotência.
- Respostas fora de ordem: cada combinação de filtros do catálogo tem sua chave, e requisições que saem de uso são canceladas (`signal`). Uma resposta antiga nunca sobrescreve a atual.
- Toda mutation do carrinho e do perfil devolve o recurso inteiro, que vai direto para o cache (sem segunda requisição).

## 5. Dinheiro

Valores em ETH trafegam como **string decimal** (`"1.19"`) e toda conta passa por `decimal.js` (`shared/lib/money/eth.ts`). Nada vira `number`, então não há erro de ponto flutuante. A tela **não recalcula** totais: mostra o que a API cotou.

## 6. Carrinho, cotação e pedido

1. **Carrinho**: cada linha guarda o preço que o usuário viu (`priceSeenEth`). A resposta é sempre recotada com o catálogo atual. Diferenças viram `issue` no item: `price_changed`, `sold_out` ou `insufficient_stock`. Com qualquer `issue`, a finalização fica bloqueada até o usuário resolver (aceitar preços, ajustar quantidade, remover).
2. **Cotação** (`POST /checkout/quote`): revalida o carrinho e congela itens, cupom, taxa e total por 10 min. A chave de cache da cotação inclui a "assinatura" do carrinho, então qualquer mudança gera cotação nova.
3. **Revisão**: "Confirmar compra" valida o formulário, conecta a carteira, **renova a cotação** e abre a revisão. A revisão fica presa àquela cotação: se ela mudar, a revisão fecha e precisa ser feita de novo.
4. **Pedido** (`POST /orders`): o servidor revalida tudo contra a cotação. Mudou preço, estoque, cupom ou taxa: `409 availability_conflict` e o usuário confirma de novo. Cotação vencida ou carteira desconectada: `409 conflict`.
5. **Estados**: `pending` → `confirmed` ou `refused`. O estoque é **reservado na criação** (dois pedidos não compram a mesma unidade). Confirmado: tira do carrinho **só as quantidades compradas** e consome o cupom. Recusado: devolve o estoque e o carrinho fica intacto.
6. **Recibo**: o pedido guarda um **retrato** (itens, preços, totais, carteira, colecionador). Mudanças posteriores no catálogo não alteram o recibo. A tela de confirmação só aparece para pedido `confirmed`.
7. **Recuperação**: `/pedido/:id` lê o estado da API e consulta a cada 1 s enquanto estiver pendente, então refresh e reconexão não perdem o pedido.

### Idempotência

- O cliente gera uma `Idempotency-Key` por **tentativa** (mesmo corpo). Cliques repetidos e repetições automáticas depois de timeout ou 5xx usam a mesma chave; corpo novo (outra cotação ou carteira) gera chave nova.
- Servidor: mesma chave + mesmo corpo → **o mesmo pedido** (200, sem cobrar de novo). Mesma chave + corpo diferente → `409 conflict`.
- O botão de pagar fica bloqueado durante o envio.
- O cenário "Pedido criado, resposta perdida" cria o pedido e responde 503; o app repete com a mesma chave e recebe o pedido já criado.

## 7. Tempo real (Socket.IO)

Transporte só WebSocket (é o que o MSW intercepta), caminho `/realtime` (o padrão `/socket.io/` colide com o WebSocket do Vite depois que o MSW normaliza o caminho).

| Evento          | Direção              | Conteúdo                                                    |
| --------------- | -------------------- | ----------------------------------------------------------- |
| `session`       | cliente → servidor   | `{ token }`: liga a conexão à conta (ou `null` = visitante) |
| `nft.updated`   | servidor → todos     | `eventId`, `nftId`, `version`, preço, estoque e edições     |
| `order.updated` | servidor → só o dono | `eventId`, `orderId`, `userId`, `status`, `updatedAt`       |

Regras no cliente (`features/realtime`):

- **Duplicados**: `eventId` já visto é descartado (guarda os últimos 500).
- **Antigos**: `nft.updated` só é aplicado se `version` for maior que a do cache. Evento atrasado nunca desfaz um dado mais novo.
- **Aplicação**: detalhe, catálogo e destaques são atualizados direto no cache. Se o NFT está no carrinho, o carrinho é recotado (aviso + checkout bloqueado) e um aviso aparece na tela.
- **Pedidos**: evento de outra conta é ignorado também no cliente (o servidor já filtra). O pedido é buscado de novo: a API é a fonte da verdade.
- **Reconexão**: ao reconectar, o app invalida catálogo, detalhe, carrinho e pedidos. O que mudou enquanto a conexão estava fora chega pela API.
- **Troca de conta**: o cliente reenvia `session` e esquece os eventos vistos; os ouvintes são removidos quando o app desmonta.

## 8. Camada de mocks

- **Ordem de carregamento** (`main.tsx`): o MSW sobe **antes** do app ser importado. O `engine.io` guarda o construtor do `WebSocket` no momento do import; se o `socket.io-client` carregasse antes, o MSW não interceptaria o tempo real.
- **Ordem dos handlers**: primeiro o handler de rede (latência e falhas configuradas), depois as rotas. `/api/nfts/featured` vem antes de `/api/nfts/:id`.
- **Banco simulado** no `localStorage` com `SCHEMA_VERSION`: mudou o formato, o banco é recriado. Cada teste do Playwright abre um contexto limpo.
- **Senhas**: PBKDF2-SHA256 (Web Crypto, 100 mil iterações, sal por usuário) e comparação em tempo constante.
- `window.__KURIO_MOCKS__` expõe controles para o painel e os testes (configuração, reset, vencer sessões, mudar preço/estoque, emitir eventos).

## 9. Acessibilidade

- Links "Pular para o conteúdo", landmarks e títulos em ordem; rótulos visíveis nos formulários (ou `sr-only` onde o Figma só tem placeholder).
- Erros ligados ao campo por `aria-describedby`, `aria-invalid` e foco no primeiro campo com erro.
- Diálogos do Base UI (foco preso, Esc fecha, foco volta ao gatilho); a revisão do pagamento não fecha durante o envio.
- Itens "em breve" continuam focáveis (`aria-disabled` + tooltip) para o aviso chegar a quem usa teclado.
- Animações respeitam `prefers-reduced-motion`.

## 10. Performance (Lighthouse)

Medição versionada em `lighthouse/` (3 execuções por página, mobile e desktop, relatórios HTML/JSON).

- **CLS**: abaixo de 0,1 nos dois perfis. Três cuidados: fonte de reserva com as mesmas medidas da Roboto Mono (a troca de fonte não empurra o texto), a fonte é pedida logo no início do carregamento, e o conteúdo principal tem pelo menos a altura da tela (o rodapé se move fora da área visível quando os dados chegam). As sugestões do carrinho só aparecem depois do carrinho.
- **LCP no desktop**: cerca de 1 s.
- **LCP no mobile (cerca de 4 s, com a rede e a CPU limitadas pelo Lighthouse)**: o maior elemento é a arte de um NFT, que só existe depois desta cadeia: o MSW sobe, o app carrega, a rota carrega, a API simulada responde e a imagem baixa. Boa parte disso é o custo de rodar o backend **dentro do navegador**; com uma API real, as duas primeiras etapas somem do caminho. A alternativa avaliada (renderizar o app em paralelo ao MSW e segurar as chamadas até ele subir) reduziria cerca de 1 s, mas mexe na inicialização e em todos os testes; ficou documentada como próximo passo.
- As imagens têm `srcset`/`sizes`, a do LCP usa `fetchpriority="high"` e `loading="eager"`, e as rotas são divididas em chunks (o leitor de QR carrega o `jsqr` só quando é aberto).

## 11. Desvios do Figma

| Tela           | Desvio                                                                                                                                       | Motivo                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Login/cadastro | Botões sociais com as letras "G" e "f" (sem logos de marca)                                                                                  | Não reproduzir marcas de terceiros                                      |
| Login/cadastro | Diálogo centralizado com fundo desfocado no desktop; sem aviso genérico repetindo erro de campo                                              | Pedido de revisão de UX                                                 |
| Início         | Bolinha ativa do carrossel continua redonda; card em destaque no estilo dos cards da grade                                                   | Consistência visual                                                     |
| Detalhe        | Galeria repete a mesma arte (vistas 1 a 4); "Total" sempre visível                                                                           | Mock sem fotos extras; evitar o layout "pular"                          |
| Pagamento      | Rede, endereço, tipo e ENS vêm da **carteira cadastrada** escolhida; código de indicação opcional; etapa de revisão antes de pagar           | Requisito de usar carteiras cadastradas e revisar antes de enviar       |
| Pagamento      | Barra de abas escondida no mobile; revisão em tela cheia no mobile                                                                           | Fluxo focado; botões sem sobreposição                                   |
| Confirmação    | Página (refresh seguro) em vez de modal sobre tela vazia; aviso de transação simulada; estados pendente e recusado                           | Pedido recuperável após refresh; honestidade sobre o link do explorador |
| Perfil         | ENS e apelido da carteira opcionais; itens fora do escopo marcados "em breve"                                                                | Escopo do desafio                                                       |
| Carteiras      | Sem nome de exibição, nome do perfil, e-mail e código de indicação no formulário de carteira; "Igual à carteira principal" copia rede e tipo | Esses dados são da conta (ficam no Perfil)                              |
| Mobile         | Confirmação, Perfil e Carteiras desenhados a partir do desktop (sem frame no Figma)                                                          | Telas inexistentes no Figma                                             |

## 12. Extra: QR Code

O detalhe mostra um QR com o link do NFT e o mobile tem um leitor (botão central da barra). A leitura usa `BarcodeDetector` quando o navegador tem e cai para `jsqr` (carregado só quando necessário).
