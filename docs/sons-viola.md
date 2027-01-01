# Sons de viola caipira do Sítio

Pedido do Guilherme em 01/01/2027: toques de viola para dar clima de fazenda, livres de direito
autoral e sem gastar crédito do ElevenLabs.

## De onde vêm

Nenhum arquivo é gravação de terceiros. Procuramos gravações de viola com licença livre (CC0) e
não achamos uma boa ao alcance, então a viola é **sintetizada** pelo script
`scripts/viola/viola.py` (numpy + scipy):

- corda pinçada (Karplus-Strong) em pares, como os 5 pares da viola caipira: os dois graves em
  oitava, os agudos em uníssono com um leve desafino;
- afinação cebolão em Mi; caixa de madeira e reverberação de varanda feitas com filtros;
- melodias e arranjos **compostos no próprio script**, em terças (a segunda voz da moda de viola),
  sem usar nenhuma música conhecida.

Licença: obra própria do projeto, sem direito autoral de outra pessoa. Pode ser usada no jogo, em
vídeos de divulgação e em portais de jogos.

## Arquivos (public/sitio-arte/sons)

| Arquivo | Onde toca | Duração | Tamanho |
| --- | --- | --- | --- |
| viola-nivel.mp3 | subir de nível, medalha, nível de construção | 3,3 s | 27 KB |
| viola-missao.mp3 | missão e encomenda cumpridas | 3,0 s | 25 KB |
| viola-dourada.mp3 | colheita dourada, ovo de ouro, peixe raro | 2,7 s | 23 KB |
| viola-toada.mp3 | 3ª música de fundo (chave Música), sorteada com as outras duas | 99 s | 967 KB, só quando toca |

Os três toques curtos seguem a chave Efeitos e carregam junto com os outros efeitos; a toada segue a
chave Música e só baixa quando vai tocar. A música toca como no Minecraft (pedido do Guilherme,
01/01/2027): uma das três é sorteada (nunca a mesma seguida), entra em 4 s, some nos últimos 6 s e
depois vem um silêncio de 2 a 5 minutos só com o som de fundo da fazenda. Os ponteios de viola
que tocavam no silêncio saíram no mesmo dia, porque o silêncio agora é só da fazenda.

## Como refazer

```sh
python3 -m pip install numpy scipy
python3 -I scripts/viola/viola.py /tmp/viola      # gera os WAVs
cd /tmp/viola
for f in nivel missao dourada; do ffmpeg -y -i viola-$f.wav -ac 1 -c:a libmp3lame -b:a 64k viola-$f.mp3; done
# toada: loudnorm em duas passadas (I=-22, LRA=5, TP=-4) e depois, como as outras músicas:
ffmpeg -y -i toada-normalizada.mp3 -af "lowpass=f=5500,treble=g=-3:f=4000,acompressor=threshold=-26dB:ratio=3:attack=20:release=300:makeup=1,alimiter=limit=0.5:attack=5:release=80:level=false" -ac 1 -c:a libmp3lame -b:a 80k viola-toada.mp3
```

O sorteio do script tem semente fixa, então o mesmo script gera sempre os mesmos sons.

01/01/2027 (noite): a toada ficou mais calma a pedido dele (72 bpm, só dedilhado, menos brilho, volume com teto); veja docs/sons.md.
