# Piloto: a prova às cegas

A simulação diz que o motor é coerente. Só uma prova com gente diz se ele acerta. Este é o protocolo que eu usaria, com a regra de decisão escrita antes de existir qualquer dado.

## A pergunta

A cápsula indicada pelo quiz agrada a mais gente do que a mais vendida da loja?

Comparo com a mais vendida porque é o que a loja faria sem o quiz. Ganhar de um sorteio não provaria nada útil.

## Como funciona

1. **Convite.** Uma bancada de degustação dentro da loja, que chamei de O Provador. Participa quem tem máquina em casa ou pensa em comprar uma.
2. **Quiz.** A pessoa abre no celular o link da bancada, que termina em `#controle.` e o código da cápsula mais vendida, como `#controle.lungo`. Responde e recebe a carta de sabor, com um QR code que guarda tudo.
3. **Prova.** Uma pessoa da equipe prepara duas xícaras iguais, a indicada e a mais vendida, e anota embaixo qual é qual. Outra pessoa serve, sem saber. Metade dos participantes começa pela indicada, metade pela mais vendida, em ordem sorteada, com água entre as duas.
4. **Veredito.** O participante diz se gostou de cada xícara antes de saber os nomes. Só então a equipe vira as xícaras, e ele marca "Gostei" ou "Não gostei" nas duas cápsulas. Nesse link, a mais vendida aparece na lista de provas junto com o trio.
5. **Registro.** O participante copia o link e a equipe guarda numa lista, uma linha por pessoa.

O link guarda respostas e vereditos. Não guarda nome, email nem horário. Quem participa precisa saber disso antes de começar.

## Quantas pessoas

Cem na conta final. Para isso, convido 110: quem recebe como indicada a própria mais vendida não serve para a comparação e sai da conta.

A conta supõe que 42% gostem da mais vendida, que é o que a simulação mostra, e procura uma diferença de 20 pontos, bem menor que a simulada. Com cem pessoas, a regra abaixo:

- enxerga essa diferença em 82% dos pilotos;
- aprova por sorte menos de 3% dos pilotos em que as duas agradam igual;
- enxerga uma diferença de 15 pontos só em 58%. Se a vantagem real for desse tamanho, cem pessoas são poucas.

Os dois primeiros números são conferidos em `tests/unit/pilot.test.ts`, que repete o piloto 4 mil vezes.

## A regra

| Resultado                                                  | O que faço                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| O intervalo de 95% da diferença fica inteiro acima de zero | Avança para um teste de venda em poucas lojas                                                           |
| O intervalo inclui zero                                    | Não avança. Recalibro com as respostas reais (`npm run calibrate`) e só repito se a causa estiver clara |
| O intervalo fica inteiro abaixo de zero                    | Paro. O quiz atrapalha                                                                                  |

A regra não muda depois que o primeiro dado chega.

## Como ler o resultado

No site, em "Suas cápsulas", basta colar os links. A conclusão só aparece com cem pessoas. Pelo terminal:

```sh
npm run pilot -- links.txt
```

`links.txt` tem um link por linha. A saída tem este formato:

```
Links lidos: 104. Descartados: 4. Pessoas na conta: 100.
Gostaram da indicada: 80,0%. O site mostrou, em média, 69,0%.
Gostaram da cápsula de comparação: 47,0%.
Diferença: 33,0%, com intervalo de 95% de 19,7% a 46,3%.
Passou na regra: o intervalo fica acima de zero.
```

Os números do exemplo são inventados para mostrar o formato.

O intervalo é o de Wald para diferença pareada, porque a mesma pessoa prova as duas. Só quem gostou de uma e não da outra traz informação sobre a diferença.

## O que mais observar

- **A chance mostrada.** Se o site mostrou 77% em média e só 60% gostaram, o número engana e precisa de calibração antes de ir para a rua.
- **Quem abandona.** Em qual pergunta as pessoas param.
- **Quais cápsulas nunca aparecem.** A [avaliação](avaliacao.md#quem-aparece-demais-e-quem-aparece-de-menos) mostra que o motor puxa para o centro.
- **Depois da prova.** Recompra da cápsula em 30 dias, caixas devolvidas e tempo até decidir. São as medidas que interessam à loja, e o piloto só abre caminho para elas.

## O que pode dar errado

| Risco                                                                | Cuidado                                                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| A pessoa reconhece a cápsula pela xícara, como espresso contra latte | Dizer antes que as bebidas podem ser diferentes e perguntar se ela gostou, não se adivinhou |
| Quem conduz influencia a resposta                                    | Quem serve não sabe qual das duas é a indicada, e o veredito vem antes dos nomes            |
| Só participa quem já gosta de café                                   | Anotar quantas pessoas passaram, pararam e provaram                                         |
| Restrição alimentar                                                  | Perguntar antes de servir. O quiz trata de gosto e não protege quem tem alergia             |
