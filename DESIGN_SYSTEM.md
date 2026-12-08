# DESIGN_SYSTEM — VYBE

Última atualização: 2026-12-07 (fileira final)
Valores de cor medidos na foto do post; **substituir pelos oficiais** quando houver o arquivo da Nexa.

## Cores
| Nome | Valor | Uso |
|---|---|---|
| Laranja | `#F65A0A` | Sabor Laranja |
| Verde | `#1FA012` | Sabor Maçã Verde |
| Framboesa | `#FB5A60` | Sabor Framboesa |
| Creme-pêssego | `#F9D5B2` | Base de todas as latas |
| Azul céu | `#07579A` a `#0884B7` | Fundo do post |
| Branco | `#FFFFFF` | Logo, fruta em linha, nome do sabor |

## Logo
- Wordmark "VYBE": letras muito pesadas e arredondadas, com leve ondulação, em branco.
- Vetorizado a partir da versão horizontal do post: `assets/brand/vybe-logo-horizontal.svg` (viewBox 3795 × 1000).
- Fidelidade conferida por sobreposição com a imagem original. É uma **reconstrução**; trocar pelo arquivo original da Nexa quando houver.
- Na lata, o logo é vertical, lido de baixo para cima, centrado na frente.

## Rótulo da lata
- Rótulo planificado: **2070 × 1300 px** (circunferência 207 mm × altura 130 mm, 10 px/mm). Frente centrada em x = 1035.
- Fundo creme; região colorida abaixo de uma **diagonal contínua**: `y = 500 − 415 · sen(2π(x − 1035)/2070)`. Na vista frontal aparece como reta (sobe da esquerda para a direita) e fecha sem emenda ao girar.
- Logo vertical: comprimento 950 px, centro em y = 690.
- Fruta em linha branca (traço 8 px, pontas arredondadas): uma grande à esquerda do logo (centro 820, 440–470) e uma menor embaixo à direita (centro 1335, 985).
- Nome do sabor: Inter SemiBold, 58 px, centrado, base em y = 1245. Fonte oficial desconhecida; Inter é substituta provisória.
- Arquivos: `assets/labels/label-laranja.svg`, `label-maca-verde.svg`, `label-framboesa.svg` (texto já convertido em curvas).

## Frutas (desenhos próprios, a refinar)
- Laranja: fatia com casca dupla e 9 gomos. Maçã Verde: maçã inteira com folha e miolo + fatia em meia-lua. Framboesa: fruta com bagas em círculos e cálice.
- As frutas da lata original são diferentes dos meus desenhos; foram feitos por aproximação.

## Hero (2026-12-07, revisada)
- **Fundo = cor da lata em tom clarinho** (opção B aprovada). Um tema por sabor em `THEMES` (`src/config.ts`); hoje só o Laranja aparece:

| Sabor | Topo | Horizonte | Água longe | Água perto | Texto (ink) | Gotas |
|---|---|---|---|---|---|---|
| Laranja | `#FBE9D4` | `#F9D5B2` | `#FBE3C8` | `#F1C294` | `#C24A00` | `#F6995A` |
| Maçã Verde | `#E9F5E8` | `#C9E9C4` | `#DEEFDC` | `#B6DDB0` | `#208A0F` | `#70DD5F` |
| Framboesa | `#FAE3E4` | `#F8CBCD` | `#F6D5D6` | `#F0B0B2` | `#BF181D` | `#DD5F63` |

  Verde e Framboesa seguem a mesma luminosidade do Laranja; **ainda não foram vistos em tela**.
- **Logo gigante** "VYBE" em branco com sombra suave na cor do tema; frase em "ink" (versão escura do sabor) para ter contraste no fundo claro.
- **Água:** chão em shader bem discreto (linhas de luz/sombra suaves), anéis de impacto com sombra atrás da crista, leve transparência sob a lata para mostrar o **reflexo** (cópia espelhada da lata).
- **Lata 3D:** tinta metalizada sob verniz (metalness .55, clearcoat 1), gotas de condensação com relevo (normal map, também no verniz) + brilhinhos; estúdio de luz gerado em código (faixa larga à esquerda, faixa fina à direita, topo, contraluz, chão com a cor do tema); tampa com borda dupla, painel rebaixado, vinco, rebite e argola extrudada, alumínio levemente escovado.
- **Ícones da fruta** (provisórios): Laranja = fatia (`fruit-laranja.png`); Maçã Verde = maçã inteira clara com folha, anel branco e disco verde `#1FA012` (`fruit-maca-verde.png`).
- **Framboesa:** ícone = framboesa de bolinhas claras com cálice branco, anel branco e disco `#FB5A60` (`fruit-framboesa.png`); rótulo `public/textures/label-framboesa.webp`.
- **Rótulo da Maçã Verde:** `public/textures/label-maca-verde.webp`, gerado do vetor `assets/labels/label-maca-verde.svg`.
- **Nome do sabor na tela:** número ("02") + nome, texto na cor "ink" do tema, rodapé centralizado; entra no fim da transição.
- **Entrada da Framboesa:** derrapa pela água (x 6,5 → 0, freio forte), gira 4 voltas, inclinada 0,5 rad que endireita; rastro de ondas e gotinhas a cada passo; freada com splash 1,25x.
- **Fileira final:** latas a 2,0 unidades de distância (menos em telas estreitas), fundo = creme da marca (`THEMES.neutral`, igual ao Laranja). Nomes dos sabores embaixo, em "ink", ficando mais fortes e espaçados no hover.
- **Hover:** sobe 0,08, cresce 4%, balança levemente; brilho próprio (emissivo ~0,55 usando o desenho do rótulo); aura redonda na cor do sabor (opacidade 0,65, mistura normal para aparecer em fundo claro); ícones da fruta a cada 0,13 s; onda na água a cada 0,75 s. Valores em `LINEUP` (`src/config.ts`).
- **Movimento por rolagem:** Laranja agacha (amassa), estica e sai girando para cima; Maçã Verde sai da água (lata cortada na superfície), pula alto e gira 3 voltas, pousa de frente. Valores em `STORY_SCROLL` (`src/config.ts`).
- **Impacto:** anel de onda, coroa/jato/névoa de gotas brilhantes tingidas, leque de ícones, achatamento, balanço, tremida de câmera, clarão, letras "pulam".
- **Ajustes:** `src/config.ts` (`HERO`, `CAN`, `THEMES`).

## Tipografia do site
Ainda **não definida**. Hoje: pilha de sistema (Inter se instalada). A frase "That's the point." no post usa uma sem serifa de peso médio, em branco.

## Clima visual (a partir dos materiais)
Solar, fresco e social: céu azul, cor chapada de sabor sobre base creme, gelo, gotas e respingos. Vídeos de IA servem só de referência de clima, não de material.

## Movimento (propostas — **ainda não aprovadas**)
Lata 3D girando com a rolagem; troca de sabor com mudança de cor; fruta em linha que se desenha na rolagem; gelo e gotas; brinde final com as 3 latas. Versão leve para celular e para quem prefere menos movimento.
