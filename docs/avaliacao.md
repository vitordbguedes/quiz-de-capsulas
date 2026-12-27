# Avaliação

Ainda não há dado de gente de verdade. Esta avaliação serve para comparar versões do motor e achar defeitos antes de gastar café com uma prova real. Ela não diz quanto o quiz acertaria numa loja. Quem responde isso é o [piloto](piloto.md).

Todos os números vêm de `data/evaluation.json` e `data/shelf.json`. `npm run evaluate` e `npm run shelf` refazem os dois arquivos com a mesma semente, e um teste confere se os números deste texto batem com eles.

## As pessoas simuladas

Se as pessoas simuladas usassem a fórmula do motor, ele acertaria por construção e a avaliação não diria nada. Por isso elas discordam dele de propósito:

|                                 | O motor supõe                  | A pessoa simulada faz                    |
| ------------------------------- | ------------------------------ | ---------------------------------------- |
| Comparar cápsulas               | Distância euclidiana ponderada | Soma de diferenças absolutas             |
| Peso de cada atributo           | Igual para todos               | Próprio, sorteado em torno do peso comum |
| O que os atributos não explicam | Nada                           | Um desvio sorteado por pessoa e cápsula  |
| Respostas sem pensar            | 12%                            | 8%, e de 0 a 50% no teste de atenção     |

São seis perfis (café curto, caneca, com leite, doce, noite e curioso), com variação individual em torno de cada um. A proporção de perfis de cada público é hipótese minha.

**Gostar** quer dizer que a cápsula está entre as 5 preferidas da pessoa, de 25. Uma cápsula sorteada agrada a 20%.

Os quatro parâmetros do motor foram escolhidos em 3 mil pessoas que não entram aqui (`npm run calibrate`). A avaliação usa outras 20 mil.

## Quantas pessoas gostam do que recebem

| Jeito de indicar                                               | Gostam |
| -------------------------------------------------------------- | ------ |
| Sortear                                                        | 20,0%  |
| Dar a mesma cápsula a todos (Lungo, a que agrada a mais gente) | 42,1%  |
| Quiz, a indicada                                               | 88,3%  |
| Quiz, pelo menos uma das três                                  | 98,1%  |

A indicada é exatamente a favorita em 44,4% dos casos. A diferença entre 44,4% e 88,3% é o motivo de indicar pela chance de agradar: acertar a favorita é raro, acertar uma de que a pessoa gosta não é.

## Quantas perguntas

O teste faz 5,3 perguntas em média, de 3 a 8.

| Perguntas feitas | 3    | 4     | 5     | 6     | 7    | 8     |
| ---------------- | ---- | ----- | ----- | ----- | ---- | ----- |
| Pessoas          | 4,5% | 32,0% | 27,0% | 14,7% | 9,9% | 12,0% |

### Qual pergunta fazer

Pessoas que gostam da indicada depois de cada resposta, em 6 mil pessoas:

| Respostas                          | 1     | 2     | 3     | 4     | 5     | 6     | 7     | 8     |
| ---------------------------------- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| A que mais tira dúvida (a do site) | 69,5% | 75,4% | 81,2% | 84,8% | 85,6% | 87,3% | 88,1% | 88,6% |
| A que mais melhora a indicação     | 69,5% | 75,4% | 78,4% | 83,7% | 85,5% | 86,8% | 87,8% | 88,1% |
| Sempre na mesma ordem              | 65,4% | 65,5% | 71,7% | 76,6% | 78,3% | 78,8% | 81,8% | 86,8% |
| Ao acaso                           | 53,3% | 60,6% | 65,6% | 69,3% | 72,9% | 75,7% | 78,3% | 79,8% |

Para chegar a 80%, o motor precisa de 3 perguntas. Em ordem fixa são 7, e ao acaso são 9.

### Quando parar

| Para quando o ganho esperado fica abaixo de | Perguntas | Gostam    |
| ------------------------------------------- | --------- | --------- |
| 0,5 ponto                                   | 6,51      | 88,6%     |
| 1 ponto                                     | 5,91      | 88,9%     |
| **2 pontos**                                | **5,27**  | **88,4%** |
| 3 pontos                                    | 4,74      | 87,3%     |
| 5 pontos                                    | 4,02      | 84,9%     |

Abaixo de 2 pontos, o teste fica mais longo e não acerta mais. Acima, começa a perder. Esta tabela usa 6 mil das 20 mil pessoas, por isso a linha do meio difere um pouco do resultado geral.

## O número mostrado na tela

O resultado promete uma chance. Agrupei as pessoas pela chance que viram e contei quantas gostaram:

| Chance mostrada | Pessoas | Gostaram |
| --------------- | ------- | -------- |
| 46%             | 414     | 68%      |
| 56%             | 2.020   | 81%      |
| 65%             | 2.029   | 82%      |
| 76%             | 8.398   | 90%      |
| 84%             | 5.959   | 91%      |
| 94%             | 1.104   | 93%      |

Faixas com menos de 100 pessoas ficaram de fora. O motor promete menos do que entrega em quase toda a tabela. Prefiro assim: quem compra uma caixa por causa do número não pode se decepcionar com ele. A calibração fina só faz sentido com respostas reais.

## Quando a primeira indicação não agrada

Das 20 mil pessoas, 2.332 não gostaram da cápsula indicada. Se elas contam, a segunda indicação acerta 60,3%. Entregar a segunda colocada da lista, sem ouvir a pessoa, acertaria 47,5%.

## A versão anterior

A primeira versão fazia sempre as mesmas 7 perguntas, somava pontos por diferença absoluta e tinha bônus presos ao nome de algumas cápsulas. Medi as duas nas mesmas 12 cápsulas e nas mesmas pessoas. Aqui, gostar quer dizer estar entre as 3 preferidas das 12.

| Versão   | Perguntas | Gostam |
| -------- | --------- | ------ |
| Sorteio  |           | 25,0%  |
| Anterior | 7         | 76,8%  |
| Atual    | 4,5       | 89,3%  |

## Quando as pessoas não prestam atenção

| Respostas ao acaso | 0%    | 10%   | 20%   | 30%   | 40%   | 50%   |
| ------------------ | ----- | ----- | ----- | ----- | ----- | ----- |
| Gostam da indicada | 94,7% | 86,0% | 77,4% | 68,1% | 60,9% | 53,1% |

O motor não percebe sozinho que alguém está respondendo sem ler. Num piloto, isso apareceria como chance mostrada alta e aprovação baixa.

## Quem aparece demais e quem aparece de menos

O motor puxa para o centro do mapa, porque uma cápsula do meio agrada em mais cenários.

| Cápsula       | É a favorita de | Foi indicada a |
| ------------- | --------------- | -------------- |
| Espresso      | 9,3%            | 15,2%          |
| Café Clássico | 12,9%           | 16,0%          |
| Ristretto     | 4,5%            | 1,1%           |
| Cevada        | 2,3%            | 0,4%           |

Para a pessoa, o efeito é pequeno: ela recebe uma vizinha de que gosta. Para a loja, é viés de exposição. Uma cápsula de nicho venderia menos por causa do quiz e pareceria sem demanda. Antes de usar isto numa operação, eu acompanharia essa tabela toda semana e reservaria uma parte das indicações para as cápsulas com pouca exposição.

## A prateleira

Metade das pessoas responde ao quiz e serve para planejar. A outra metade, que o motor nunca viu, mede. Atendida é a pessoa que encontra pelo menos uma cápsula de que gosta. São 4 mil de cada lado, por público.

| Público           | Lugares | Cápsulas que se completam | Mais votadas |
| ----------------- | ------- | ------------------------- | ------------ |
| Mercado de bairro | 6       | 97,8%                     | 87,4%        |
| Escritório        | 6       | 94,0%                     | 93,9%        |
| Padaria           | 6       | 90,6%                     | 78,1%        |
| Restaurante       | 6       | 96,0%                     | 76,5%        |

O ganho depende do público. No restaurante, em que 36% querem café curto e 30% não querem cafeína, as mais votadas se repetem e deixam gente de fora. No escritório, em que dois terços querem café puro, os dois jeitos empatam em 6 lugares.

Nem sempre um lugar a mais ajuda: no escritório, a prateleira de 4 atende 91,3%, menos que os 93,1% da de 3. O motor escolhe pela própria estimativa, e ela erra. Preferi mostrar a queda a escondê-la.

### O atalho da prateleira

Com até 4 lugares, o motor testa todas as combinações. Acima disso, usa um atalho: põe a cápsula que mais acrescenta e depois faz trocas. Comparei o atalho com a melhor prateleira possível em até 6 lugares, nos quatro públicos. Em 13 dos 16 casos ele acha a melhor. Com 5 lugares, fica 0,1 ponto abaixo no mercado e no escritório. Com 6, fica 1 ponto abaixo no escritório.

## O que isto não prova

- **Que gente de verdade se comporta assim.** As pessoas foram inventadas por mim, com seis perfis que eu descrevi.
- **Que as notas das cápsulas estão certas.** Elas são a minha leitura de cada estilo de bebida. Se a nota de amargor de uma cápsula estiver errada, a simulação não percebe, porque usa a mesma nota.
- **Que o quiz vende mais.** Gostar não é comprar. O piloto acompanha recompra e devolução por isso.
