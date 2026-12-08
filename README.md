# VYBE — That's the point.

Site de uma marca fictícia de energéticos, feito como **projeto de portfólio**: uma experiência 3D guiada pela rolagem, com latas de verdade (modelo 100% procedural, sem arquivos 3D), água, partículas e interações pensadas para mouse, toque e teclado.

> A VYBE é uma marca de demonstração. A identidade visual e o site foram criados pela **Nexa** como vitrine do que dá para fazer em identidade, site e movimento.

**Demo:** `https://vybe-site-three.vercel.app/` &nbsp;·&nbsp; **Instagram da marca:** [@vybe_energ](https://instagram.com/vybe_energ)

<!-- Coloque aqui um print ou GIF do site, por exemplo: ![VYBE](docs/preview.gif) -->

## O que tem de interessante

**Cena 3D (Three.js)**
- Uma única cena WebGL dentro de uma tela fixa (`sticky`); a rolagem da página conduz uma linha do tempo do GSAP pausada, suavizada por interpolação. A mesma linha do tempo controla as latas, a câmera, a cor do céu e da água.
- Latas modeladas por código (corpo, ombro, tampa com argola, relevo e rótulo), com material físico, reflexo espelhado na água, sombra, brilho e gotas de condensação.
- Água com ondas, splashes e rastro quando a lata derrapa; frutas boiando em volta da lata escolhida; partículas de ícones de fruta.
- Tema que muda continuamente com a rolagem (laranja → verde → framboesa) e se mistura com a cor do sabor escolhido.

**Interação**
- Escolher uma lata leva a câmera até ela e abre um painel com a história do sabor (lateral no computador, folha embaixo no celular).
- Arrastar gira a lata com inércia e **limpa a condensação** por onde o dedo ou o mouse passam (um ajuste de duas linhas no shader do verniz); clicar na tampa estala a argola, solta névoa e confete.
- Personagens-fruta em SVG/HTML projetados sobre a tampa, que olham para o cursor.
- Cursor personalizado (só com mouse), inclinação do celular (giroscópio) e vibração curta no toque.
- **Cartão da vibe:** gera no navegador, em canvas, uma imagem 1080×1920 (formato de stories) com a lata, o sabor e uma frase do dia a dia, pronta para compartilhar ou baixar.
- Link direto por sabor (`/#verde`), que pula a abertura e já abre o painel.

**Acessibilidade e robustez**
- Navegação completa por teclado: Tab entre as latas, Enter escolhe e estala, setas giram, Esc fecha, com anel de foco visível.
- Respeita `prefers-reduced-motion`: sem rolagem de história, sem animações contínuas, o 3D vira uma cena estática.
- Sem WebGL ou com erro de carregamento, o logo e o texto continuam visíveis; sem JavaScript, aparece um passo a passo para ativá-lo.
- Tela de abertura que compila os shaders atrás dela, para a primeira cena entrar sem engasgo.

## Stack

| | |
|---|---|
| Linguagem | TypeScript (modo `strict`) |
| 3D | [Three.js](https://threejs.org) 0.170 |
| Animação | [GSAP](https://gsap.com) 3.12 |
| Build | [Vite](https://vitejs.dev) 5 |
| Fonte | Poppins (`@fontsource/poppins`) |
| Hospedagem | Vercel |

Sem framework de interface: a cena e as camadas de HTML (painel, cursor, personagens, confete em canvas 2D) são orquestradas por classes pequenas em TypeScript.

## Como rodar

```bash
npm install
npm run dev        # servidor local
npm run build      # checagem de tipos + build para a pasta dist
npm run preview    # abre o build para conferir
```

Requer Node 18 ou mais novo.

## Estrutura

```
src/
  config.ts          # cores, tempos e todos os efeitos ligáveis (EFFECTS)
  main.ts            # monta a hero, o rodapé, o menu e a abertura
  scene/             # tudo que é 3D: hero, lata, água, splash, partículas, condensação
  ui/                # camadas 2D: painel do sabor, cursor, confete, cartão da vibe, rodapé, menu
  data/stories.ts    # textos e cores de cada sabor
public/              # texturas dos rótulos, ícones das frutas, logo e imagem de compartilhamento
```

Os ajustes de movimento e de efeitos ficam concentrados em `src/config.ts`. Para desligar o efeito de limpar o vidro, por exemplo: `EFFECTS.wipe.enabled = false`.

## Documentação do projeto

O desenvolvimento foi feito em etapas, com decisões registradas em [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md), [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), [`DEVELOPMENT_LOG.md`](./DEVELOPMENT_LOG.md) e [`TODO.md`](./TODO.md).

## Autor

**[Seu nome]** — desenvolvedor.
[LinkedIn](https://linkedin.com/in/SEU-PERFIL) · [GitHub](https://github.com/SEU-USUARIO) · [Nexa](https://www.nexa-mp.com.br)

---

VYBE é uma marca fictícia, criada apenas para demonstração. Não é um produto à venda.
