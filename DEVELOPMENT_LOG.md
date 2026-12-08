# DEVELOPMENT_LOG — Site VYBE

## 2026-12-05 — Estudo da marca (sem código)
- Instagram @vybe_energ não pôde ser lido (leitura automática recusada; navegador não conectado). Buscas na web não ligaram nenhuma fonte à marca; nomes parecidos (V!be Energy Drink, Vybe Energy do sachê, Vybe Energy dos EUA) foram descartados.
- Usuário enviou o pôster das 3 latas. Análise de cores e identidade feita sobre ele.

## 2026-12-06 — Materiais da marca
- Recebidos 12 arquivos (10 vídeos + 2 imagens). Estudados quadro a quadro.
- Usuário informou: vídeos são de IA (só referência), tênis descartado, Nexa criou a identidade, site em português com frases em inglês, objetivo = vitrine da Nexa, VYBE é demonstração, só 3 sabores, sem ingredientes, corrigir português.

## 2026-12-06 — Etapa A: lata modelo (recorte, logo e rótulos)
Pedido: recortar uma lata e usá-la como modelo; fazer o logo e os rótulos por conta própria.

**Feito**
- Recorte da lata Laranja a partir do vídeo do terraço (IMG_2422), com máscara ajustada às laterais: `assets/reference/can-laranja-recorte.png`.
- Logo vetorizado a partir da versão horizontal do post: `assets/brand/vybe-logo-horizontal.svg`.
- Três rótulos vetoriais planificados: `assets/labels/label-laranja.svg`, `label-maca-verde.svg`, `label-framboesa.svg`.
- Teste de projeção dos rótulos em cilindro, comparado com o recorte original (`VYBE comparacao latas.png`).

**Verificações**
- Logo: sobreposição com a imagem original, contornos coincidem.
- Diagonal: com a primeira versão (linha reta no rótulo plano) ela virava curva em S na lata. Trocada por senoide contínua; na vista frontal ficou reta como no original.
- SVGs validados (XML) e renderizados.

**Problemas encontrados**
- Nenhuma fonte tinha lata completa, limpa e em alta resolução com a arte real: no pôster ela é minúscula; no print do Reel está cortada e com botões do Instagram por cima. Usei o quadro de vídeo da Laranja (rótulo correto, "Laranja").
- A máscara automática do recorte falhou nas laterais (laranjas ao fundo com cor parecida). Solução: ajustar as bordas por curva.
- Primeira versão da fatia de laranja parecia uma roda; da framboesa, um cacho de uva. Redesenhadas.

**Limites conhecidos**
- Logo e frutas são reconstruções, não o arquivo original.
- Cor creme, espessura de traço e fonte do nome do sabor são aproximações.
- Costas da lata (x fora da frente) só têm a diagonal e cor; sem fruta ou texto.
- Nenhuma lata 3D, página ou código de site foi criado.

## 2026-12-07 — Etapa B: hero com lata 3D, splash e ícones da fruta
Pedido: usar a stack mais leve que permita animações extravagantes; fazer só a hero (lata extravagante que bate no fundo e solta splash de água + ícones da fruta).

**Feito**
- Projeto Vite + TypeScript + Three.js 0.170 + GSAP 3.12 (versões fixadas).
- Lata procedural (`createCan.ts`) com o rótulo vetorial da Laranja exportado em WebP (2048 × 1287, 80 KB).
- Chão de água em shader (`water.ts`), respingo com gotas instanciadas (1 chamada de desenho), sprites dos ícones e anéis de onda (`splash.ts`), física das partículas isolada e testável (`particles.ts`).
- Linha do tempo GSAP (`hero.ts`): letras do logo entram → lata cai girando 3 voltas → impacto → quique → frase aparece → fica parada com leve flutuar e inclinação pelo mouse. Tecla **R** repete a animação.
- Versão para quem prefere menos movimento (estado final estático), pausa quando a aba não está visível, teto de resolução e menos partículas no celular.

**Verificações feitas**
- Física das partículas: teste em Node passou ("particles OK").
- Enquadramento da câmera calculado numericamente (lata inteira visível em 16:9 e em celular vertical; ponto de partida fora da tela).
- Checagem de tipos (`tsc --noEmit`) passou, mas contra declarações *simuladas* de three/gsap, pois não há rede aqui para instalar os pacotes. Valida a lógica interna, não a API real.
- Camada HTML (logo + frase + CSS) renderizada no Chrome em desktop 1440×810 e celular 390×844: sem erros de console, layout correto. Ajuste feito: logo subiu de 47% para 40% da altura para ficar atrás da lata.

**NÃO verificado (limite do ambiente)**
- Nada de WebGL rodou aqui: lata, água, splash e a animação completa só serão vistos de fato na máquina do usuário. Possíveis ajustes visuais (brilho, tamanhos, tempos) virão do retorno dele.

**Pontos para confirmar**
- Interpretação de "bater no fundo da imagem" (lata cai sobre o chão de água).
- Texto provisório: frase "That's the point." e dica "Role". Sem menu nem chamada para a Nexa ainda.
- Fonte do site provisória (pilha de sistema).

## 2026-12-07 — Etapa C: fundo claro por sabor + lata mais realista
Pedido: gostou da hero; quer lata mais realista e opções de fundo (azul não agradou, algo mais limpo). Escolheu a opção **B** para todos os sabores, com a cor de cada lata em tom clarinho; lata o mais parecida possível com o recorte do PNG de opções.

**Feito**
- Cinco prévias de fundo (A a E) em 2D com o recorte; usuário escolheu B.
- `THEMES` em `config.ts` (Laranja, Verde, Framboesa) aplicado por variáveis CSS e no shader da água; texto, sombra do logo e do contato seguem o tema.
- Água reescrita para o fundo claro; reflexo da lata (cópia espelhada vista pela transparência da água).
- Lata: novo estúdio de luz (`studioEnv.ts`, sem HDR), tinta metalizada com verniz, gotas de condensação com normal map + brilhos (`condensation.ts`), tampa detalhada (borda dupla, painel rebaixado, vinco, rebite, argola extrudada).
- Splash: gotas brilhantes tingidas na cor do sabor (branco some no fundo claro).

**Verificações**
- Geração das gotas testada em Node: normais válidas (nenhuma inválida), ~224 ms em 2048 px; 1024 px ok.
- Tipos checados contra declarações simuladas (passou). Layout HTML/CSS no Chrome (1440×810 e 390×844) sem erros de console.
- **Não verificado:** nenhuma renderização WebGL aqui. Aparência real da lata, dos reflexos, das gotas e do reflexo na água depende do teste do usuário.

**Riscos conhecidos (podem pedir ajuste)**
- Brilho/exposição da lata sob o novo estúdio; força das gotas (`normalScale`, em `createCan.ts`); visibilidade do reflexo (`mirrorWin` em `water.ts`); contraste das gotas do splash sobre o fundo claro.
- Verde e Framboesa ainda sem textura de rótulo/ícone; só o tema de cor foi definido.

## 2026-12-07 — Etapa D: sabor Maçã Verde com a rolagem
Pedido: "tudo ok, pode fazer o próximo sabor".

**Feito**
- Rótulo (WebP, 51 KB) e ícone da Maçã Verde gerados a partir dos vetores já aprovados.
- Hero reescrita como "história": uma só cena 3D e um só canvas, duas latas (Laranja e Maçã Verde) compartilhando as texturas de gotas; trilho de rolagem com `position: sticky`; linha do tempo GSAP pausada, comandada pela rolagem (com suavização).
- Corte da lata na superfície da água (planos de corte) → a Maçã Verde realmente sai de dentro da água; o reflexo só existe abaixo da superfície.
- Splash por evento: sair da água (0,9), pousar (1,0), mergulhar ao voltar a rolagem (0,5); troca automática do ícone e da cor das gotas por sabor.
- Troca de tema por rolagem (fundo, textos, água) por mistura de cores (`themeMix.ts`).
- Entrada: rolagem travada enquanto a animação inicial toca (evita salto); começa sempre no topo.

**Verificações**
- Tipos checados contra declarações simuladas (passou).
- Layout no Chrome: trilho de 3,6 telas, hero fica presa (sticky) do início ao fim, nome do sabor posicionado, sem erros de console. Removido `overflow-x` do body, que quebraria o sticky.
- Corrigido antes da entrega: splash falso no carregamento (a Maçã Verde começa debaixo d'água).
- **Não verificado:** 3D e animação de rolagem (sem WebGL/gsap aqui). Pontos sensíveis: ritmo da transição, altura do pulo, corte na água, troca de cores.

**Limites**
- Framboesa ainda não existe na história (falta textura e ícone; tema de cor já definido).
- Reflexo e splash da Maçã Verde usam as mesmas regras do Laranja; ajustes podem ser necessários.

## 2026-12-07 — Etapa E: sabor Framboesa (entrada própria)
Pedido: "faça o próximo sabor, lembrando de fazer uma entrada diferente para cada sabor".

**Feito**
- Rótulo (WebP, 55 KB) e ícone da framboesa gerados dos vetores aprovados.
- Entrada nova da Framboesa: **derrapagem** pela água vindo da direita (rastro de ondas e gotas, giro de 4 voltas, inclinação que endireita, freada com splash grande no centro).
- Saída nova da Maçã Verde: amassa e **afunda** na água girando (dá espaço à Framboesa sem repetir o voo da Laranja).
- Troca de tema em duas etapas (Laranja → Verde → Framboesa); legendas "02 Maçã Verde" e "03 Framboesa" geradas por sabor e entrando/saindo pela rolagem.
- `STORY_SCROLL` agora em "telas de rolagem" (4,8 no total), convertido para 0–1 no código; Laranja e Maçã Verde mantêm o ritmo anterior.

**Verificações**
- Tipos checados contra declarações simuladas (passou). Layout no Chrome: legendas geradas corretamente, sem erros de console.
- **Não verificado:** animação 3D e o ritmo da derrapagem (sem WebGL aqui). Pontos sensíveis: velocidade e freada (`power3.out`), altura do rastro, inclinação (`lean`), visibilidade das ondas do rastro.

**Limites**
- Falta a fileira final com as 3 latas (brilho e ícones no hover).
- Pilha de gotas é de 260: com a freada (power 1,25) pode saturar levemente; sem efeito visível esperado.

## 2026-12-07 — Etapa F: fileira final com hover
Pedido: opção 1 (fileira final com as 3 latas, brilho na cor do sabor e ícones da fruta ao passar o mouse).

**Feito**
- Rolagem estendida para 6,9 telas: Framboesa desliza para a direita; Maçã Verde sai da água de novo no centro; Laranja cai de novo à esquerda (cada uma com a sua entrada). Fundo volta ao creme da marca; nomes entram embaixo das latas.
- Hover/toque: detecção por raio na parede da lata, brilho próprio no rótulo (`setGlow`), aura na cor do sabor, ondas na água, chafariz de ícones (`iconEmitter.ts`, 14 sprites por sabor), nome em destaque, cursor de mão.
- Espaçamento da fileira se adapta à largura da tela; modo "menos movimento" mostra a fileira parada.

**Verificações**
- Tipos checados contra declarações simuladas (passou). Nomes das latas renderizados e posicionados no Chrome, sem erros de console.
- **Não verificado:** animação 3D, precisão do hover, aparência do brilho/aura e ritmo da fileira (sem WebGL aqui).

**Riscos / pontos para ajustar após teste**
- Intensidade do brilho e da aura (`LINEUP.hover.glow`/`halo`); aura em fundo claro usa mistura normal.
- Em celular muito estreito as latas ficam bem juntas (espaço mínimo 0,8).
- O pouso simultâneo de Maçã Verde e Laranja gera dois impactos seguidos (flash e tremida); pode ser suavizado.
- A Laranja entra com leve deslize lateral vindo da esquerda.

## 2026-12-07 — Etapa G: tutorial para quem está sem JavaScript
Pedido: criar um tutorial para quem abrir o site com o JavaScript desligado no navegador.

**Feito**
- `index.html`: `<noscript>` no `<head>` esconde a cena (`.hero`) e libera o painel; `<noscript>` no fim do `<body>` com o painel "Ative o JavaScript para ver a VYBE" (logo, explicação curta e passo a passo em blocos abre/fecha: Chrome, Safari iPhone/iPad, Safari Mac, Firefox, Edge, outros e "Se ainda não funcionar"; dica para quem abriu pelo Instagram/WhatsApp; botão "Já ativei, tentar de novo").
- Estilos do painel ficam dentro do próprio `<noscript>` (não dependem do `styles.css`, que é carregado pelo JS); cores fixas do tema creme/Laranja.
- `public/vybe-logo.svg`: logo horizontal usado no painel.

**Verificações**
- Renderizado no Chrome com JavaScript desligado, em 1280×800 e 390×844: layout legível, sem estouro lateral.
- Caminhos de menu dos navegadores são os conhecidos hoje e podem variar por versão; vale revisar o texto se algum menu mudar.

**Limites**
- O painel não aparece se o navegador falhar por outro motivo (ex.: sem WebGL); esse caso continua coberto pela classe `is-fallback`.
