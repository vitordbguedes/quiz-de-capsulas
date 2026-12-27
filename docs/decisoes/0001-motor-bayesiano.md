# 0001. Motor bayesiano que escolhe a próxima pergunta

Dezembro de 2026. Em vigor.

## Contexto

A primeira versão somava pontos: sete perguntas iguais para todos, diferenças absolutas e bônus presos ao nome de algumas cápsulas. Funcionava como demonstração, mas tinha três defeitos. Perguntava a todos coisas que só interessavam a alguns, não sabia dizer o quanto tinha certeza e exigia mexer nos bônus a cada cápsula nova.

## Opções

1. **Ajustar os pontos.** Barato, mas os três defeitos continuariam.
2. **Árvore de decisão.** Explica bem e pergunta pouco. Uma resposta errada no começo, porém, manda a pessoa para o ramo errado e não há volta.
3. **Atualização bayesiana com escolha da próxima pergunta.** Cada resposta muda as chances sem eliminar nada, e a mesma conta diz qual pergunta vale mais.

## Decisão

A terceira. Nas mesmas 12 cápsulas e nas mesmas pessoas simuladas, o acerto foi de 76,8% com 7 perguntas para 89,3% com 4,5 em média.

## Consequências

- Uma cápsula nova é uma linha em `data/catalog.json`. O motor não conhece nome de cápsula.
- O número na tela é uma chance, e dá para conferir se ele cumpre o que promete.
- A conta é menos óbvia que uma soma. Em troca, a tela mostra o registro de cada pergunta, quanto ela tirou de dúvida e por que o teste parou.
