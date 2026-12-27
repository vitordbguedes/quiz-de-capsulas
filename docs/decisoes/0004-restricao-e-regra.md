# 0004. Leite e cafeína são regra, não pergunta

Dezembro de 2026. Em vigor.

## Contexto

Na primeira versão, quem marcava "sem cafeína" ganhava pontos extras para os descafeinados. Com respostas fortes no resto, uma cápsula com cafeína ainda ganhava: aconteceu em 297 das 3.072 combinações possíveis com essa resposta.

## Opções

1. **Peso muito alto.** Quase sempre funciona, e quase sempre não serve para uma restrição.
2. **Eliminar as cápsulas antes da conta.**

## Decisão

A segunda, em dois controles que ficam sempre à vista, fora das perguntas. Restrição e gosto são coisas diferentes: há quem goste de leite e não possa tomar.

## Consequências

- Nenhuma combinação de respostas traz a cápsula de volta. `npm run paths` percorre as 7.756 sequências possíveis e confere.
- As perguntas sobre leite e cafeína continuam existindo, porque gosto também importa a quem não tem restrição.
- Isto não protege quem tem alergia. O site diz isso nos limites, e uma operação real precisaria dos dados de contaminação cruzada do fabricante.
