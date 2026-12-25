# Turno da Madrugada: Mata-Mata

Mata-mata online para até 8 pessoas, no navegador, no estilo PS2. Alguém cria a sala, manda o código de 5 letras e todo mundo entra. Funciona no celular e no PC.

Não precisa de servidor nem de instalar nada: os aparelhos conversam direto entre si (WebRTC) e o jogo fica hospedado de graça no GitHub Pages.

## Pôr no ar com o GitHub Pages

1. Crie um repositório **público** no GitHub.
2. Envie **o conteúdo desta pasta**. O `index.html` tem que ficar na raiz do repositório, não dentro de outra pasta.
3. No repositório, abra **Settings > Pages**.
4. Em **Source**, escolha **Deploy from a branch**. Selecione `main` e `/ (root)` e salve.
5. Em um ou dois minutos o jogo abre em `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## Testar no computador

Abrir o `index.html` com dois cliques não funciona, porque o navegador bloqueia módulos fora de um site. Na pasta do jogo, rode:

```
python -m http.server 8000
```

e abra `http://localhost:8000`. Para testar a rede sozinho, abra duas janelas.

## Como jogar

| | Celular | PC |
|---|---|---|
| Andar | arrastar no lado esquerdo | WASD |
| Mirar | arrastar no lado direito | mouse (clique na tela para prender) |
| Atirar | ATIRAR | botão esquerdo |
| Correr / pular | CORRER / PULAR | Shift / Espaço |
| Recarregar / trocar arma | RECAR. / TROCAR | R / Q |
| Câmera / placar | CÂMERA / PLACAR | V / Tab |

Vence quem chegar primeiro ao limite de abates ou estiver na frente quando o tempo acabar.

## Arquivos

```
index.html          página
css/estilo.css      visual
js/config.js        armas, velocidades, itens, limites e servidores (comece por aqui)
js/principal.js     junta tudo: partida, tiro, câmera e desenho
js/rede.js          salas e conexão entre os jogadores
js/servidor.js      regras: vida, dano, placar e itens (roda no anfitrião)
js/bots.js          inteligência dos bots
js/mapas.js         os três mapas
js/mundo.js         colisão, raios e caminhos
js/soldado.js       esqueleto e animação do soldado
js/armas.js         armas, itens e efeitos
js/controles.js     teclado, mouse e toque
js/hud.js           vida, munição, placar e avisos
js/telas.js         menu, sala, opções e resultado
js/som.js           sons
js/recursos.js      carregamento dos modelos
assets/             modelos, carros, texturas, fotos das armas, sons e fonte
lib/                Three.js r128 e PeerJS 1.5.5
```

## O que é bom saber

- **O anfitrião é o servidor.** Se ele fechar a página, a sala acaba. No celular, ele não deve trocar de aplicativo durante a partida. Prefira como anfitrião quem tiver a melhor internet.
- **Servidor de salas.** Para os jogadores se acharem, o jogo usa o servidor público e gratuito do PeerJS. Se ele sair do ar, ninguém cria nem entra em salas. Dá para usar um próprio em `SINAL`, no `js/config.js`.
- **Redes que bloqueiam.** Alguns 4G e redes de empresa não deixam conectar direto. O jogo tenta um retransmissor público. Se ainda falhar, cadastre um servidor TURN seu em `TURN`, no `js/config.js`. Tudo que está nesse arquivo fica visível para quem abrir o site.
- **Trapaça.** O anfitrião confere distância, paredes e ritmo de tiro, mas quem é o anfitrião controla a partida. É um jogo para amigos, não para campeonato.
- **Mudou as regras?** Aumente `VERSAO` no `js/config.js`, para que uma página antiga em cache não entre em sala nova.

## Créditos

Veja `CREDITOS.md`. As licenças dos modelos pedem que os nomes continuem no jogo.
