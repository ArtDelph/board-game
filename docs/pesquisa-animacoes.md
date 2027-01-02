# Pesquisa: aviso de vez, carta jogada/alvo e animações (2027-01-02)

"Fonte" = verificado na web. "Proposta" = sugestão sem fonte. Valores são ponto de partida para ajustar.

## O que outros fazem
- BGA: som de vez curto e suave (o antigo irritava), volume, sons trocáveis, aviso de tempo acabando e de fim de jogo. [1]
- BGA: notificação do navegador opcional (visto só em trecho de busca). [2] Jogadores pedem animação mais lenta/ajustável. [3]
- Hearthstone: histórico lateral com miniaturas, detalhes no hover, borda azul (sua) ou vermelha (rival), cerca de 7 a 10 itens. [4]
- Hearthstone: pavio ("corda") nos cerca de 20 s finais do turno. [5] Fila de animações pode passar do tempo (relato de fórum). [6]
- Game feel (blogs, valores divergem): hitstop 40-120 ms; flash 50-100 ms; tremor 2-3 px fraco, 8-10 px forte. [7][8]
- Lacunas: nada confirmado sobre Colonist, Dominion Online, UNO oficial ou apps de Bang! (animação, velocidade, pular).

## Limites técnicos
- Som: bloqueado até a pessoa tocar/clicar na página; `play()` pode rejeitar. [9]
- Aba oculta: `requestAnimationFrame` para e timers são limitados. [10]
- Vibração: exige interação prévia; não existe no iPhone/Safari nem no Firefox atual. [11]
- Flash: no máximo 3 por segundo (WCAG 2.3.1). [12]
- Movimento reduzido: `MotionConfig reducedMotion="user"` corta transform/layout e mantém opacidade. [13]

## Já existe no código (não refazer)
- `SuaVez` (`src/games/mesa.tsx`): som, vibração, título com aba oculta, cutucão "Anda logo!".
- Modo calmo (`data-calma`) e `prefers-reduced-motion` em várias telas.
- Contrato `LanceVisual` (`src/games/efeitos/tipos.ts`): carta, tiro, desvio, dano; não repete histórico.

## Recomendações por prioridade
1. **Fila de lances que nunca trava o jogo** (proposta): tocar em ordem, sem bloquear cliques. Ao voltar à aba ou reconectar, ir ao estado atual. Com mais de 3 na fila, acelerar 2x. Toque no destaque pula. Não depender de `onAnimationComplete` com a aba oculta.
2. **Destaque "quem → carta → alvo"** (proposta): faixa em área própria no centro, sem cobrir mão nem botões; carta 1,2-1,8 s; linha "Ana → Beto"; contorno no assento de origem e no alvo. Se o alvo for "eu", texto "em você" e durar um pouco mais.
3. **Histórico persistente** (base [4]): últimos 8 lances com cor do jogador, carta e alvo; tocar reabre a carta. É a rede de segurança para quem pulou ou perdeu.
4. **Tiro, esquiva, dano** (coreografia proposta; números [7][8]):
   - tiro: preparo 150 ms, clarão na origem, traço até o alvo 200-300 ms;
   - esquiva: alvo desloca 12-20 px e volta (250 ms), traço passa direto, texto "Errou!";
   - dano: pausa 60 ms, flash 80 ms, tremor de 4-8 px só no assento do alvo (200 ms), "-1" subindo (600 ms), vida perde o ícone.
   - Tela inteira só treme se o alvo for eu, e pouco.
5. **Velocidade e movimento** (proposta + [3][13]): preferência Normal / Rápida (0,5x duração) / Sem animação; modo calmo e movimento reduzido trocam deslocamento por fade e contorno. Nunca mais de 3 flashes/s.
6. **Aviso de vez em camadas** (já há base): destaque fixo no próprio assento enquanto for a vez (sem modal); som curto uma vez; título só com aba oculta; vibração como bônus. Conferir volume/mudo visível. [1]
7. **Lembrete de demora** (proposta): após ~30 s, pulso discreto no assento de quem está na vez, visível a todos; um único som suave após ~60 s, só para essa pessoa. Se houver relógio, barra nos 20 s finais. [5]
8. **Notificação do sistema** (opcional, desligada por padrão; pedir permissão só por botão). [2]

## Cuidados
- Efeitos só leem log/estado; TV e espectador mostram apenas informação pública.
- TV é Chrome 78: sem `clamp/min/max` no CSS.
- Anunciar o lance também em texto (`aria-live="polite"`), pois som e vibração podem falhar (proposta).

## Fontes
1. https://en.boardgamearena.com/news?id=399
2. https://ja.boardgamearena.com/news?id=401 (provável origem; página não aberta)
3. https://gl.boardgamearena.com/bug?id=85179
4. https://hearthstone.wiki.gg/wiki/History
5. https://kotaku.com/how-waiting-for-the-opponent-in-hearthstone-actually-fe-1726878431
6. https://us.forums.blizzard.com/en/hearthstone/t/timer-needs-to-mean-the-timer-rope/68622
7. https://molbv.github.io/blog/2025-06-24-juice-polish.html
8. https://eastondev.com/blog/en/posts/dev/20260521-game-feedback-feel/
9. https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay
10. https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API
11. https://developer.mozilla.org/docs/Web/API/Navigator/vibrate
12. https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
13. https://motion.dev/docs/react-accessibility
