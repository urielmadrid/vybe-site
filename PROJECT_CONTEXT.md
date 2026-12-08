# PROJECT_CONTEXT — Site VYBE

Última atualização: 2026-12-07 (fileira final)

## O que é o projeto
Site da marca **VYBE** (Instagram @vybe_energ), uma marca de energéticos em lata criada pela **Nexa**.

## Objetivo
O site é uma **vitrine da Nexa**: deve ser muito chamativo, com 3D e efeitos visuais, para que outras pessoas queiram contratar a Nexa para um site ou uma identidade visual.

## Natureza da VYBE
- A VYBE é um produto de **demonstração**, mas o site deve ser fiel a algo real.
- O site **não diz** que a marca não existe.
- Sem ingredientes, volume, cafeína ou avisos de rótulo.

## Escopo atual
- Só 3 sabores: **Laranja**, **Maçã Verde**, **Framboesa**.
- Site em **português**; frases marcantes podem ficar em **inglês** (ex.: "That's the point.").
- Erros de português dos rótulos originais devem ser corrigidos ("Maçã Verde", não "Maça Verde"; "Framboesa", não "Franbuesa").

## Direção técnica (pedida pelo usuário)
- Código organizado, componentes reutilizáveis, responsivo, ótimo no celular, SEO e acessibilidade.
- Desempenho não pode ser sacrificado por efeitos. Hipótese de trabalho: o link será aberto no navegador interno do Instagram/WhatsApp, em celulares comuns.
- **Stack (decidida em 2026-12-07, a pedido do usuário: "o mais leve que ainda permita animações extravagantes"):** Vite 5 + TypeScript 5 + **Three.js puro** (sem React/R3F/Next) + **GSAP 3**. Versões fixadas no `package.json`. O usuário roda localmente com `npm install` e `npm run dev`.
- Estrutura (inclui `src/scene/themeMix.ts`, `condensation.ts`, `studioEnv.ts`): `src/config.ts` (todos os números ajustáveis), `src/scene/*` (lata, água, respingo, partículas, orquestração da hero), `src/ui/heroUi.ts` (logo e frase em HTML/SVG), `public/` (rótulo WebP, ícone da fruta, favicon).

## Método de trabalho (regra do usuário)
1. Ele explica o que quer. 2. Claude analisa com o contexto todo. 3. Claude apresenta abordagem e melhorias. 4. Aguarda autorização em decisões importantes. 5. Executa exatamente a etapa pedida. 6. Verifica. 7. Atualiza este registro. 8. Aguarda a próxima instrução.
Nada de avançar etapas sozinho. Não alterar decisões aprovadas sem conversar.

## Etapa atual: hero (2026-12-07)
Pedido do usuário: lata com movimentação bem extravagante que **vem e bate no fundo da imagem, soltando um splash de água e os ícones da fruta do sabor**. Só a hero (sabor Laranja). Depois, em etapas separadas: entrada de cada sabor com a rolagem; no fim, os 3 sabores enfileirados na horizontal, que brilham na cor do sabor e soltam ícones da fruta ao passar o mouse.

**Interpretação assumida (a confirmar com o usuário):** "bater no fundo da imagem" = a lata cai de cima, girando, sobre um chão de água no fundo da cena, e o impacto gera splash + ícones. Coreografia toda em `HERO` no `src/config.ts`.

## Etapa: rolagem por sabor (2026-12-07)
Pedido: um sabor por vez, cada um com **entrada diferente**. Feitos: **Maçã Verde**, **Framboesa** e a **fileira final** (3 latas na horizontal, brilho na cor do sabor e ícones da fruta ao passar o mouse). Os 3 sabores do escopo estão todos na história.
- A hero virou um **trilho de rolagem** (~5,8 telas com os 3 sabores): a cena fica presa na tela e a rolagem comanda a história.
- Transição Laranja → Maçã Verde: Laranja agacha, estica e sai voando para cima; o fundo e a água trocam de cor (verde clarinho); Maçã Verde **sai de dentro da água** (splash + ícones da maçã), sobe, gira 3 voltas, cai e pousa (novo splash); aparece o nome do sabor.
- **Fileira final (~6,9 telas de rolagem no total):** Laranja (esquerda), Maçã Verde (centro), Framboesa (direita). Cada lata **repete a sua própria entrada** para ir ao lugar: Laranja cai, Maçã Verde sai da água, Framboesa desliza. O fundo volta ao creme da marca e aparecem os nomes embaixo das latas.
- **Hover (mouse) / toque (celular):** a lata sobe um pouco e cresce, ganha **brilho próprio e uma aura na cor do sabor**, o nome fica em destaque, a água faz ondas e sai um **chafariz de ícones da fruta** do topo da lata. No celular, o toque dura ~1,6 s. Em telas estreitas as latas ficam mais juntas.
- Com "reduzir movimento": sem rolagem animada, mostra direto a fileira final parada.
- **Entradas (uma diferente por sabor):** Laranja = **cai de cima** e bate na água (por tempo); Maçã Verde = **sai de dentro da água**, pula e pousa (depois afunda); Framboesa = **derrapa pela água vindo da direita**, girando e inclinada, deixa rastro de ondas, freia no centro e levanta uma onda grande.
- Funciona nos dois sentidos (voltando a rolagem, a Maçã Verde mergulha e a Laranja desce de volta).
- **Escolhas minhas (a confirmar):** estilo de entrada da Maçã Verde (sair da água e pular, diferente da queda da Laranja); duração da rolagem (2,6 telas); nome do sabor no rodapé ("02 Maçã Verde"); com "menos movimento" ativado, a história é desligada e só a primeira tela aparece.

## Etapa: sem JavaScript (2026-12-07)
- Sem JS o site mostra um painel com tutorial de como ligar o JavaScript (Chrome, Safari, Firefox, Edge, outros, dica do navegador do Instagram/WhatsApp). Está em `index.html` (`<noscript>`), com estilos próprios; usa `public/vybe-logo.svg`.

## Decisões aprovadas
| Data | Decisão |
|---|---|
| 2026-12-06 | Objetivo do site = vitrine da Nexa. |
| 2026-12-06 | VYBE é demonstração, mas o site se comporta como marca real. |
| 2026-12-06 | Só 3 sabores por enquanto; sem ingredientes e informações de rótulo. |
| 2026-12-06 | Português corrigido nos rótulos. |
| 2026-12-06 | O recorte da lata Laranja serve de **modelo**; o rótulo é refeito em vetor por Claude. Os ajustes serão feitos aos poucos. |
| 2026-12-07 | Fundo da hero = opção **B** (clara, estilo "creme da marca"), repetida para todos os sabores com a cor da lata em tom bem clarinho (Laranja = B aprovado; Verde e Framboesa derivados). Azul forte descartado. |
| 2026-12-07 | Cada sabor tem entrada própria (cair / sair da água / derrapar). Escolha de estilo da Framboesa é minha, a confirmar. |
| 2026-12-07 | Stack leve: Vite + TypeScript + Three.js puro + GSAP. Hero primeiro, com a lata caindo e batendo na água (splash + ícones da fruta). |

## Decisões rejeitadas / descartadas
| Item | Motivo |
|---|---|
| Tênis como tema | Era só uma ideia de vídeo; usuário disse que pode descartar. |
| Usar os vídeos no site | Foram feitos com IA; servem só de referência de clima. |
| Fundo azul céu/água da primeira versão | Usuário não gostou; queria algo mais limpo. |
| Next.js / React Three Fiber | Mais pesado que o necessário; trocado por Vite + Three.js puro a pedido de leveza. |
| Usar o recorte como textura final da lata 3D | É foto com luz e gotas fixas e baixa resolução (433 × 1003 px); não aguenta girar nem ampliar. Substituído por rótulo vetorial. |

## Materiais recebidos
- Post/print: pôster com as 3 latas ("That's the point.") e print do Reel publicado por @nexamp_ (IMG_2427).
- IMG_2411: ícone minúsculo (148 × 222 px), "V" branco sobre listras coral, verde e laranja.
- 10 vídeos verticais gerados por IA (IMG_2412 a IMG_2429): brindes, gelo, frutas, terraço, tênis. Só referência.
- **Não recebido:** arquivo original do logo e do rótulo, fontes oficiais, prints do perfil @vybe_energ (bio, grade, destaques). O Instagram não pôde ser lido automaticamente.

## O que foi identificado x hipótese
**Identificado (nos materiais):** 3 sabores; lata alta e fina; metade superior creme com corte diagonal para a cor do sabor; logo "VYBE" vertical, branco, pesado e arredondado; fruta desenhada só em linha branca; nome do sabor pequeno embaixo; fotografia solar com céu azul, gelo e gotas.
**Hipótese (não confirmado):** lata de 473 ml (só pela proporção); fonte do nome do sabor; "point" como brincadeira com tênis.
