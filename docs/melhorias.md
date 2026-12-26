# Melhorias propostas (26/12/2026)

Só leitura de código, sem abrir o site. Considera a árvore de trabalho atual (inclui o que ainda não tem commit).
Tamanhos medidos em `dist/` (build de 26/12 00:04, anterior ao último commit, 01:16). `gz` = gzip -9.
Esforço: P (até umas horas), M (cerca de um dia), G (vários dias). Ordem: valor dividido por esforço.

| # | Proposta | Tema | Esforço |
|---|---|---|---|
| 1 | Baixar a voz só quando pedirem | desempenho | P |
| 2 | Cache longo para `/assets` | desempenho | P |
| 3 | Capa do Unstable de 898 KB para WebP | desempenho | P |
| 4 | Som e volume dentro da partida | diversão / acessibilidade | P |
| 5 | "Como jogar" na sala de espera | regras | P |
| 6 | Regras para quem só pede jogo no grupo | regras / grupos | P |
| 7 | Demos param com "reduzir movimento" | acessibilidade | P |
| 8 | Busca por apelido e descrição | descoberta | P |
| 9 | Lembrar as opções da última sala | grupos | P |
| 10 | QR code do link | grupos / celular | P |
| 11 | Exploding Kittens: cartas fora do JS | desempenho | P |
| 12 | Regras curtas primeiro durante a partida | regras | P |
| 13 | Tempo e dificuldade em cada jogo | descoberta | M |
| 14 | "Jogados recentemente" e "Nunca jogamos" | descoberta | M |
| 15 | Chat e reações na tela do grupo | diversão | M |
| 16 | Conferir na tela as correções de celular | celular | M |
| 17 | Cartas do baralho em WebP | desempenho | M |
| 18 | Resumo da noite para compartilhar | diversão | M |
| 19 | Aviso de "sua vez" com o celular no bolso | celular / diversão | G |
| 20 | Teste automático de sobreposição no celular | celular | G |

## 1. Baixar a voz só quando pedirem (P)
- **Problema:** `src/games/chat.tsx` renderiza `<Voz>` (lazy) em toda sala fora de grupo, e `src/main.tsx` faz o mesmo com `VozGrupo`. O `import` de `livekit-client` em `src/games/voz.tsx` é estático, então o pacote `voz` (572 KB, 149 KB gz) baixa mesmo para quem nunca toca em "Entrar na voz".
- **Fazer:** em `voz.tsx`, trocar por `import type` e `await import('livekit-client')` dentro de `ligar()`.

## 2. Cache longo para `/assets` (P)
- **Problema:** `vercel.json` só define `buildCommand`, sem `headers`. Os arquivos de `dist/assets` têm hash no nome, mas nada no repositório manda o navegador guardá-los (conferir o `Cache-Control` atual em produção).
- **Fazer:** `headers` para `/assets/(.*)` com `public, max-age=31536000, immutable`.

## 3. Capa do Unstable de 898 KB para WebP (P)
- **Problema:** `src/inicio/dados.ts` usa `assets/unstable/capa.png` (898 KB) em três jogos; a capa do Exploding Kittens tem 140 KB e a do Saboteur, 104 KB. As 32 capas em SVG somam cerca de 145 KB.
- **Fazer:** exportar em WebP na largura do cartão (cerca de 640 px), sem mudar a arte. O verso oficial (`assets/unstable-oficial/verso.png`, 832 KB) pede o mesmo.

## 4. Som e volume dentro da partida (P)
- **Problema:** o controle (`src/Aparencia.tsx`) só aparece no início (`Lobby.tsx`) e no perfil (`perfil/Ajustes.tsx`). Na mesa há som e vibração de vez (`games/mesa.tsx`) sem como calar sem sair.
- **Fazer:** botão de som com espaço próprio na barra do topo ou dentro do painel do Chat, ligado a `setSom`.

## 5. "Como jogar" na sala de espera (P)
- **Problema:** `SalaDeEspera` (`src/games/mesa.tsx`) é um diálogo modal, então o botão "?" fica bloqueado. As regras abrem sozinhas só na primeira vez do aparelho (`chat.tsx`).
- **Fazer:** incluir `<ComoJogar>` dentro da janela, ao lado de "Ver a mesa". É o melhor momento para ler.

## 6. Regras para quem só pede jogo no grupo (P)
- **Problema:** em `src/EscolherJogo.tsx`, o toque de quem não é líder apenas vota; a `Ficha` (e o "Como jogar") só abre para o líder. O cartão também não mostra a frase de `SOBRE`. Com tantos jogos, pede-se no escuro.
- **Fazer:** mostrar a frase no cartão e um "?" próprio (sem cobrir o nome) que abre `ComoJogar`.

## 7. Demos param com "reduzir movimento" (P)
- **Problema:** `usePasso` em `src/ExplicaResumo.tsx` troca de cena num `setInterval` sem olhar `prefers-reduced-motion`, e não há como pausar (`games/festa/novos.css` também não trata).
- **Fazer:** com a preferência ligada, não avançar sozinho; tocar nas bolinhas de passo troca a cena.

## 8. Busca por apelido e descrição (P)
- **Problema:** `Lobby.tsx` e `EscolherJogo.tsx` buscam só em `meta.nome`. Quem procura "Banco Imobiliário", "Uno", "Cara a Cara" ou "desenhar" não acha nada.
- **Fazer:** em `inicio/dados.ts`, uma lista de termos por jogo; buscar em nome, termos e frase de `SOBRE`.

## 9. Lembrar as opções da última sala (P)
- **Problema:** `src/inicio/Ficha.tsx` começa sempre do padrão (`useState` sem `localStorage`). Só os temas do Stop são lembrados (`inicio/TemasStop.tsx`); expansões e variantes precisam ser remarcadas.
- **Fazer:** salvar por jogo ao criar, restaurar validando os limites e oferecer "Voltar ao padrão".

## 10. QR code do link (P)
- **Problema:** `Convite` (`src/salaUi.tsx`) tem copiar e compartilhar. Com a turma na mesma sala e alguém no computador ou TV, o link precisa passar por um mensageiro.
- **Fazer:** botão "Mostrar QR" que gera o código localmente (biblioteca pequena, sob demanda, sem serviço externo).

## 11. Exploding Kittens: cartas fora do JS (P)
- **Problema:** o pacote do jogo (`Cliente-1MoZjHQo.js`) tem 256 KB e 170 KB gz, com 62 imagens WebP embutidas em base64 (o Vite embute arquivos pequenos). Baixam todas antes da mesa abrir.
- **Fazer:** `build.assetsInlineLimit: 0` em `vite.config.ts` (ou `?no-inline` no glob de `games/exploding-kittens/Carta.tsx`) e medir de novo.

## 12. Regras curtas primeiro durante a partida (P)
- **Problema:** em `src/ComoJogar.tsx`, a ordem é objetivo, demonstração, passos e dicas. Para tirar uma dúvida no meio da mão, é preciso rolar a janela no celular.
- **Fazer:** quando aberta pela mesa, começar nos passos, com a demonstração recolhida ("Ver demonstração"). Na primeira vez, manter como está.

## 13. Tempo e dificuldade em cada jogo (M)
- **Problema:** o início filtra por pessoas e tipo; não há duração nem dificuldade em `games/types.ts` ou `inicio/dados.ts`.
- **Fazer:** dois campos por jogo (até 10 min, até 30, mais; fácil ou exige explicar), no cartão e como filtro. O sorteio passa a respeitar.

## 14. "Jogados recentemente" e "Nunca jogamos" (M)
- **Problema:** a lista do `Lobby.tsx` tem favoritos e tipos, em ordem alfabética. Jogo novo some no meio.
- **Fazer:** seção de recentes (local) e selo "Novo"; no grupo, marcar o que já foi jogado na noite (`server/grupos.ts`).

## 15. Chat e reações na tela do grupo (M)
- **Problema:** o chat é montado por `comChat`, só dentro das partidas. Em `src/Grupo.tsx` há voz, mas quem está sem microfone não consegue conversar enquanto se escolhe o jogo.
- **Fazer:** chat do grupo com espaço próprio na página (não flutuante sobre a lista), sem cobrir a voz.

## 16. Conferir na tela as correções de celular (M)
- **Problema:** os defeitos de `docs/relatorio-celular.md` no Mochilão, no Detetive e no Impostor têm correção no diff atual, ainda sem commit e sem conferência visual registrada.
- **Fazer:** conferir a 375x812 e 360x640 (Mochilão também deitado, 812x375), com 4 ou mais jogadores, antes de publicar.

## 17. Cartas do baralho em WebP (M)
- **Problema:** `assets/baralho/*.png` soma 3,5 MB em 76 arquivos (figuras de 107 a 123 KB), usados por todos os jogos de baralho (`games/baralho/Carta.tsx`).
- **Fazer:** converter para WebP, mantendo o crédito LGPL; trocar os globs em `Carta.tsx` e `Aparencia.tsx`; pré-carregar o verso.

## 18. Resumo da noite para compartilhar (M)
- **Problema:** o grupo já soma partidas e vitórias (`src/Grupo.tsx`, "Placar da noite"), mas não há fechamento nem nada para mandar no chat da turma.
- **Fazer:** botão "Encerrar a noite" com campeão, jogos jogados e um texto ou imagem para `navigator.share`.

## 19. Aviso de "sua vez" com o celular no bolso (G)
- **Problema:** `SuaVez` (`games/mesa.tsx`) usa som, vibração e título da aba. Não há service worker nem `Notification` no código, então com a tela bloqueada o aviso não é confiável.
- **Fazer:** service worker e Web Push opcional (permissão pedida por botão). No iPhone, exige o site na tela de início.

## 20. Teste automático de sobreposição no celular (G)
- **Problema:** a regra "nada cobre nada" é conferida à mão, com vários elementos fixos (`index.css`, `chat.tsx`, `voz.tsx`) e jogos demais para revisar um a um.
- **Fazer:** roteiro que abre cada jogo com partida pronta a 360x640, 375x812 e 812x375 e compara as caixas dos elementos fixos e das ações pelo DOM, sem prints. Rodar só quando pedido.

## Já em andamento ou anotado (não recontado acima)
A passagem da noite de 26/12 já lista otimização de `voz`, `index` (421 KB, 129 KB gz) e PNGs grandes (itens 1, 3 e 17 trazem a medida e o caminho) e a conferência dos grupos com três pessoas.

## Situação dos itens 16 a 20 (26/12)
- 16: conferido pelo roteiro do 20, na cena inicial (ver `relatorio-celular.md`).
- 17, 18 e 20: feitos. No 18, o botão só mostra e compartilha o resumo; o placar não é zerado.
- 19: não feito, depende do dono (chaves VAPID no Render, guardar inscrições no banco e uma dependência nova).
