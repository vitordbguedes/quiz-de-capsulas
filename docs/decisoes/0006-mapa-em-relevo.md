# 0006. O resultado é um mapa em relevo

Dezembro de 2026. Em vigor.

## Contexto

O motor não produz uma resposta só. Ele produz uma chance para cada cápsula, que muda a cada pergunta. A tela precisava mostrar isso sem virar painel de estatística.

## Opções

1. **Lista em ordem.** Clara no fim, muda no meio. Não mostra que as três primeiras são parecidas entre si.
2. **Barras para as 25 cápsulas.** Exata, e cansativa no celular.
3. **Relevo:** cápsulas parecidas ficam perto, a altura é a chance de agradar e cada resposta remodela a montanha.

## Decisão

A terceira. Uma montanha larga quer dizer dúvida, um pico quer dizer certeza, e isso se entende sem legenda. Quem prefere vê o mesmo mapa em planta, e os números aparecem escritos ao lado.

## Consequências

- Pôr 14 atributos num plano distorce as distâncias em cerca de 0,19. O mapa ilustra e a conta usa os 14.
- O texto da página repete o que o desenho mostra, para quem usa leitor de tela.
- O relevo começou em canvas, sem biblioteca 3D. A [decisão 0010](0010-cena-3d.md) mudou isso e manteve o canvas como reserva.
- A mesma imagem serve à prateleira: em vez da dúvida sobre uma pessoa, o relevo mostra a demanda de um público.
