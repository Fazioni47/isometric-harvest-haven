# Fazenda Isometrica

Crie um jogo de simulação de fazenda isométrico 2D em React + Tailwind CSS inspirado nos jogos sociais clássicos de navegador de 2009, com foco em jogabilidade viciante e arquitetura preparada para troca futura de sprites.

IMPORTANTE: o jogo é ORIGINAL. Nome, visual, ícones e desenhos são próprios; não copie nem imite nenhum jogo existente (nada de FarmVille, Mini Fazenda/Vostu ou similares). Só o clima geral de jogo de navegador de 2009. Textos da interface em português do Brasil. Funciona só no navegador, sem backend nem login: todo o estado fica no localStorage. Faça tudo funcionando de primeira, completo, em uma única entrega.

1. VISUAL E GRADE ISOMÉTRICA:
- Terreno principal em grade isométrica 12x12 (losangos rotacionados) com grama verde vibrante e bordas sutis entre os quadrados.
- Suporte para zoom e arrastar (pan) o mapa com o mouse/toque.
- Barra superior estilo clássico 2009 (glossy/brilhante, bordas arredondadas) exibindo: Nível atual + barra de progresso de XP, Moedas de Ouro (moeda comum) e Notas Verdes (moeda especial).
- Barra inferior fixa de ferramentas com botões grandes e coloridos:
  * Seta (Selecionar / Colher / Interagir)
  * Enxada (Arar terreno para criar canteiro)
  * Pá (Remover / Limpar canteiro)
  * Mover / Girar objetos
  * Loja (abre modal com abas: Sementes, Árvores/Animais, Decorações)

2. MECÂNICA PRINCIPAL (LOOP DE JOGO):
- Arar: clicar com a enxada em um quadrado vazio cria um canteiro de terra arado (custa 5 moedas).
- Plantar: clicar em um canteiro arado permite escolher uma semente da loja e plantar imediatamente.
- Crescimento em tempo real com 4 estágios visuais (Semente -> Broto -> Crescendo -> Pronto para colher), mostrando barra de progresso e tempo restante ao passar o mouse.
- Inclua 5 sementes iniciais desbloqueáveis por nível com tempos curtos para teste:
  * Trigo (15 segundos, custa 10, rende 25 moedas + 5 XP)
  * Morango (45 segundos, custa 25, rende 60 moedas + 12 XP)
  * Milho (2 minutos, custa 50, rende 120 moedas + 25 XP)
  * Tomate (5 minutos, custa 100, rende 250 moedas + 50 XP)
  * Abóbora (10 minutos, custa 200, rende 520 moedas + 100 XP)
- Colheita satisfatória: ao clicar na planta pronta, ela é colhida e disparam animações flutuantes de moedinhas douradas e estrelas azuis de XP subindo até a barra superior, com efeitos sonoros sintetizados via Web Audio API (sem depender de arquivos externos de áudio).
- Decorações e Estruturas na Loja: Cerca de Madeira (1x1), Árvore Frutífera (1x1, dá frutos periódicos), Galinheiro (2x2) e Celeiro Vermelho (2x2).

3. ARQUITETURA PREPARADA PARA SPRITES (MUITO IMPORTANTE):
- Crie um arquivo centralizado `src/config/assetsConfig.js` (pode ser .ts) que mapeia cada entidade e estágio do jogo (grama, terra_arada, trigo_1..4, morango_1..4, milho_1..4, tomate_1..4, abobora_1..4, cerca, arvore, galinheiro, celeiro, etc.) para um objeto contendo: `{ imageUrl: null, fallbackEmoji: '...', scale: 1, offsetY: 0 }`.
- O renderizador deve verificar automaticamente: se `imageUrl` existir, renderiza a tag `<img>` posicionada corretamente sobre o losango isométrico; se for `null`, renderiza o visual provisório estilizado/emoji. Isso permitirá trocar tudo por sprites PNG transparentes depois sem mexer na lógica do jogo.

4. PERSISTÊNCIA E EXTRAS:
- Salve todo o progresso automaticamente no `localStorage` (incluindo o timestamp de plantio para que as plantas continuem crescendo mesmo com a aba fechada).
- Inclua um botão discreto de "Resetar Fazenda" nas configurações e um painel lateral pequeno com 3 missões iniciais (ex: "Are 3 canteiros", "Colha 5 Trigos", "Compre 1 Cerca").

Detalhes para sair certo de primeira: comece o jogador com saldo suficiente para testar (ex.: 200 moedas e 5 Notas Verdes, nível 1), defina níveis de desbloqueio e preços das estruturas de forma equilibrada, garanta que clique, arrastar e zoom não conflitem (arrastar só move o mapa se o mouse se mexer além de alguns pixels), e que objetos 2x2 ocupem as 4 casas certas e fiquem desenhados na ordem de profundidade correta.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://isometric-harvest-haven.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5237d6f1-3da6-4782-82fe-449b88a16c70).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
