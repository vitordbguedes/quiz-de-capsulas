# Quiz de Cápsulas

Um quiz que indica a cápsula de café com mais chance de agradar, em 3 a 8 perguntas, e mostra a conta que fez.

[Abrir o quiz](https://vitordbguedes.github.io/vitor-guedes-portfolio/p/quiz-de-capsulas/) | [README in English](README.en.md)

![Resultado do quiz: Espresso, com 90% de chance de agradar, ao lado do relevo de sabor](docs/imagens/resultado.webp)

## O problema

Na cafeteria, quem pede errado perde uma xícara. Com máquina em casa, o erro vem em caixa fechada. A embalagem fala em intensidade 9 e notas de cacau, palavras que só ajudam quem já sabe do que gosta. Quem não sabe repete a caixa de sempre ou não leva nenhuma.

Essa última frase é hipótese minha. O [piloto](docs/piloto.md) existe para testá-la.

## O que o produto faz

- **Para quem compra:** faz de 3 a 8 perguntas, indica uma cápsula com a chance de ela agradar e sugere três para provar antes de comprar a caixa. Quem provou conta se gostou, e a indicação se ajusta.
- **Com as cápsulas de quem usa:** a pessoa marca o que tem em casa ou na loja, e o teste indica só entre elas. A lista vira link e QR code, e as respostas coladas de volta montam a prateleira.
- **Para quem vende:** soma as respostas de um público e monta a prateleira que deixa menos gente sem opção.
- **Para quem decide se isso presta:** cada link guarda respostas e provas, sem nome nem email. A página, ou `npm run pilot`, lê uma lista de links e diz se o quiz ganhou da cápsula mais vendida.

O resultado aparece como uma carta topográfica: a altura de cada ponto é a chance de agradar, e o cume é a indicação.

## Como ele decide

Não há modelo de linguagem em uso. O motor é estatística, roda no navegador e dá sempre o mesmo resultado para as mesmas respostas.

| Decisão              | Regra                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------ |
| O que perguntar      | A pergunta que, em média, tira mais dúvida. A ordem muda de pessoa para pessoa.            |
| O que indicar        | A cápsula com maior chance de agradar, que nem sempre é a mais provável de ser a favorita. |
| Quando parar         | Quando a melhor pergunta que resta subiria essa chance em menos de 2 pontos.               |
| O que não se negocia | Leite e cafeína são restrição. Quem deixa o leite de fora não recebe cápsula com leite.    |

A matemática está em [docs/arquitetura.md](docs/arquitetura.md) e o motivo de cada escolha em [docs/decisoes](docs/decisoes).

## Evidência

Ainda não há dado de gente de verdade. Medi o motor em 20 mil pessoas simuladas que discordam dele de propósito. "Gostar" quer dizer estar entre as 5 cápsulas preferidas da pessoa, de 25.

| Medida                                  | Resultado               | Para comparar                                                               |
| --------------------------------------- | ----------------------- | --------------------------------------------------------------------------- |
| Gostam da cápsula indicada              | 88,3%                   | 20% num sorteio, 42,1% dando a mesma a todo mundo                           |
| Gostam de pelo menos uma das três       | 98,1%                   |                                                                             |
| Perguntas até a indicação               | 5,3 em média            | 7 em ordem fixa para chegar a 80% de acerto, contra 3 escolhidas pelo motor |
| Versão nova, nas 12 cápsulas da antiga  | 89,3% com 4,5 perguntas | 76,8% com 7 perguntas na versão antiga                                      |
| Segunda indicação, depois de um erro    | 60,3%                   | 47,5% sem ouvir quem provou                                                 |
| Com 30% das respostas marcadas ao acaso | 68,1%                   |                                                                             |

Esses números comparam versões do motor. Não prometem resultado em loja. O método, as tabelas completas e o que a simulação não prova estão em [docs/avaliacao.md](docs/avaliacao.md).

## Como rodar

Precisa do Node 22.18 ou mais novo. Não há chave, conta nem servidor para configurar.

```sh
npm install
npm run dev        # site em desenvolvimento
npm run check      # tipos, lint, testes e build
npm run e2e        # testes de tela (antes, uma vez: npx playwright install chromium)
npm run evaluate   # refaz a avaliação em data/evaluation.json
```

A semente é fixa: a avaliação refeita dá os mesmos números.

## Onde está cada coisa

| Pasta             | O que tem                                                   |
| ----------------- | ----------------------------------------------------------- |
| `data/`           | Catálogo, perguntas, calibração e resultados das avaliações |
| `src/engine/`     | A regra de negócio, sem interface                           |
| `src/map/`        | O relevo: posições, curvas de nível e desenho               |
| `src/scene/`      | As maquetes em 3D                                           |
| `src/population/` | As pessoas simuladas                                        |
| `src/site/`       | Telas, estilos e textos em cinco idiomas                    |
| `evaluation/`     | Calibração, avaliação, prateleira e leitor do piloto        |
| `tests/`          | Testes de regra e de tela                                   |
| `docs/`           | Arquitetura, avaliação, piloto e decisões                   |

## Limites

- As cápsulas são genéricas e as notas de sabor foram dadas por mim, não por um painel de provadores.
- As pessoas são simuladas. O acerto com gente ainda é desconhecido.
- O motor puxa para o centro: indica menos do que deveria as cápsulas extremas. O Ristretto é o favorito de 4,5% das pessoas e foi indicado a 1,1%.
- Não serve para alergia. Descafeinado tem traços de cafeína, e uma linha de produção pode ter leite.

## Próximo passo

Uma prova às cegas com cem pessoas, em que cada uma prova a cápsula indicada e a mais vendida. O quiz só avança se o intervalo de 95% da diferença ficar inteiro acima de zero. O protocolo está em [docs/piloto.md](docs/piloto.md).

## Autoria

Projeto autoral, sem ligação com nenhuma marca de café. Construído com agentes de IA; a regra de negócio, a decisão de produto e a validação são minhas. O que mudou em cada versão está no [CHANGELOG](CHANGELOG.md).

© 2026 Vitor Guedes. Todos os direitos reservados. O código está público para leitura e avaliação; os termos estão em [LICENSE](LICENSE).
