# 0003. Indicar pela chance de agradar, não pela de ser a favorita

Dezembro de 2026. Em vigor.

## Contexto

Depois das respostas, o motor sabe a chance de cada cápsula ser a favorita. O óbvio seria indicar a de maior chance.

## Opções

1. **A favorita mais provável.** Simples, mas aposta. Uma cápsula de gosto extremo pode liderar com 20% enquanto três vizinhas somam 50%.
2. **A de maior chance de agradar.** Soma todas as favoritas possíveis, com peso maior para as mais parecidas.

## Decisão

A segunda. Ninguém volta à loja por não ter recebido a favorita. Volta, ou não volta, por ter gostado. Na avaliação, a indicada é a favorita exata de 44,4% das pessoas e agrada a 88,3%.

## Consequências

- O número da tela responde à pergunta de quem compra: qual é a chance de eu gostar?
- O motor puxa para o centro do mapa, porque cápsulas do meio agradam em mais cenários. O Ristretto é o favorito de 4,5% e foi indicado a 1,1%.
- O trio compensa parte disso: a segunda e a terceira cápsula cobrem o que a primeira deixa de fora.
