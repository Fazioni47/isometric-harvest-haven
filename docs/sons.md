# Sons do Sítio: como soam e por quê

Pedido do Guilherme em 01/01/2027: a música estava agressiva; quer som gradual, que sobe e desce sem
passar de um teto, e cada ação com o seu som, para o jogo responder ao toque.

## Fundamentos usados (jogos de fazendinha calmos)

- Andamento calmo, 60 a 100 bpm; melodia simples; poucos acordes; cordas dedilhadas em vez de
  rasqueado; ambiente com vento e passarinhos por baixo
  ([Orchestral Tools, dicas de música cozy](https://www.orchestraltools.com/tips-for-cozy-game-music)).
- Música de vez em quando, com silêncio só da fazenda entre uma e outra (como no Minecraft).
- No celular o alto-falante corta os graves abaixo de ~400 Hz e deixa áspera a faixa de 4 a 5 kHz e
  o agudo perto de 11 kHz; volume acima de ~-16 LUFS não soa mais alto, só distorce
  ([Audiokinetic, alto-falantes de celular](https://www.audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones)).
- Hierarquia da mixagem: efeitos da ação por cima, música por baixo, ambiente mais baixo ainda; a
  música abaixa um pouco quando toca um efeito e volta devagar.

## O que foi feito (01/01/2027)

- **Efeitos estavam quase mudos.** Os arquivos de 30/12 tinham só um estalo de ~50 ms e depois
  silêncio (o corte do silêncio inicial comeu o som). Os efeitos e bichos foram refeitos a partir dos
  originais já pagos no ElevenLabs (flow "Sítio Pé de Vento - sons", sem crédito novo) com
  `scripts/sons/efeitos.py`: corta o silêncio das pontas, tira grave abaixo de 90 Hz, abaixa 4,5 kHz
  e o agudo acima de 7 kHz (8 kHz nos metálicos), iguala todos no mesmo volume (máximo de 300 ms em
  -20 dB RMS, pico até -3 dBFS) e grava mp3 mono 64k. Tomadas quase mudas ou só de estalo ficaram de
  fora. 51 arquivos, 464 KB.
- **Música com teto.** As duas músicas passaram por normalização de
  loudness (-22 LUFS, faixa dinâmica 5 LU), compressor leve e limitador: o volume de 300 ms fica
  entre cerca de -34 e -22 dB nas duas, sem pico acima de -11 dBFS. A música 2 tinha faixa de 13 LU
  (sustos de volume) e agora tem 5.
- **Viola feita no código: tirada.** Ele ouviu e não gostou (02/01). A toada e os toques de viola
  saíram; subir de nível, missão e achado dourado voltaram aos originais do ElevenLabs, tratados
  como os outros efeitos.
- **No jogo** (`src/game/audio.ts`): todo som passa por um limitador de saída (teto para a soma de
  música, efeitos e ambiente) e a música abaixa para 60% quando toca um efeito, voltando em ~1 s.

## Volumes no jogo

Efeitos: `SFX_VOLUME` 0,45 x ganho de cada efeito (0,45 a 0,75). Música: `MUSIC_VOLUME` 0,22, entra
em 4 s e some em 6 s. Ambiente: 0,16.

## Viola do ElevenLabs (02/01/2027)

Com o sim dele ("pode fazer a música no ElevenLabs com o restante"): uma faixa só, sem refazer,
eleven_music_v2_5, 22 s, instrumental, viola caipira solo dedilhada, calma e espaçada, em Mi maior,
~70 bpm, para ficar por baixo do som da fazenda. Custou 330 créditos (estimativa era 550). Flow
"Sítio Pé de Vento - sons", nó u8LXxDDwfieMWuXf2cXe. Nivelada como as outras músicas
(`viola-1.mp3`, 254 KB) e sorteada junto com elas; por ser curta, some nos últimos ~3 s.
