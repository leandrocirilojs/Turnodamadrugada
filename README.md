

## Portas entre os lugares

No Modo Monstros e no Mata-mata, portas com placa acesa ligam o posto, a floresta, o hospital e o metrô. Quem abre leva a partida inteira junto. Para mudar uma porta de lugar, mexa só em `PORTAS`, em `js/passagens.js`.

## Trem do metrô

Três trens se revezam na via sul do metrô. O trem chega atropelando tudo o que estiver nos trilhos (o chefão perde metade da vida), para, abre as portas por uns 14 segundos e leva a partida inteira: primeiro vagão para o posto, segundo para o hospital, terceiro para a floresta. Na campanha ele para, mas não abre. Tempos, destinos (`VAGAO`) e modelos (`MODELOS`) ficam no começo de `js/trem.js`.

## Missões pela cidade e lanterna

No Modo Monstros, três missões opcionais passam pelos quatro lugares. Textos, pontos e prêmios ficam em `MISSOES`, em `js/missoes.js`. A lanterna gasta pilha nos modos contra monstros; no Mata-mata, não.
