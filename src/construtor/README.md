# Construtor do mercado (protótipo)

Rota: `/construtor` (jogo.fazioni.app/construtor). Separado do editor 3D (`/montar`) e do jogo.

- `types.ts`: tipos (Celula { piso, zona, ocupadaPorId }, Grade, Objeto, Cena, arestas).
- `grid.ts`: grade 20 x 20.
- `walls.ts`: paredes nas arestas entre células ("h:x,y" em cima da célula, "v:x,y" à esquerda) e o traço arrastado.
- `rooms.ts`: detecção de cômodos fechados; o maior é o Salão principal, os outros são Câmara fria.
- `catalog.json` / `catalog.ts`: catálogo (Gôndola 2x1, Balcão refrigerado 3x1 que exige parede, Caixa 2x2).
- `placement.ts`: área ocupada com rotação de 90°, colisão, parede no meio, parede atrás.
- `history.ts`: histórico de estados para desfazer.
- `state.ts`: ações puras sobre a cena (colocar, mover, girar, apagar, paredes).
- `scene/Scene.tsx`: cena com React Three Fiber (câmera isométrica, piso por zona, paredes, móveis, fantasma).
- `ui/`: barra de baixo e catálogo (Tailwind).
- `Construtor.tsx`: junta tudo e trata toque e mouse.

Testes: `src/test/construtor.test.ts`.
