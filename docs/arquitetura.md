# Arquitetura

O projeto inteiro roda no navegador. Não há servidor, banco, chave nem chamada a outro endereço. O que normalmente viraria uma API aqui é uma função: recebe as respostas de uma pessoa e devolve a dúvida, a indicação e a próxima pergunta.

```mermaid
flowchart LR
  subgraph dados["data/"]
    catalogo["catalog.json<br/>25 cápsulas, 14 atributos"]
    banco["questions.json<br/>14 perguntas"]
    parametros["calibration.json<br/>4 parâmetros"]
  end

  subgraph motor["src/engine/ (regra de negócio)"]
    duvida["Dúvida<br/>chance de cada cápsula<br/>ser a favorita"]
    chance["Chance de agradar"]
    pergunta["Valor de cada pergunta"]
    conjunto["Trio e prateleira"]
  end

  subgraph site["src/site/, src/map/ e src/scene/"]
    endereco["Endereço da página<br/>respostas e provas"]
    tela["Pergunta, resultado e prateleira"]
    relevo["Relevo"]
  end

  subgraph fora["evaluation/"]
    pessoas["Pessoas simuladas"]
    calibrar["calibrate"]
    avaliar["evaluate, shelf e paths"]
    piloto["pilot"]
  end

  catalogo --> duvida
  banco --> duvida
  parametros --> duvida
  endereco --> duvida
  duvida --> chance --> tela
  duvida --> pergunta --> tela
  chance --> conjunto --> tela
  chance --> relevo
  tela -->|"cada resposta"| endereco
  pessoas --> calibrar --> parametros
  pessoas --> avaliar
  avaliar -->|"números do site e da documentação"| tela
  endereco -->|"links dos participantes"| piloto
```

A dependência anda num sentido só. `src/engine/` não conhece tela, mapa nem simulação, e por isso o mesmo motor serve ao site, à avaliação e ao leitor do piloto.

## O caminho de uma resposta

1. A pessoa toca numa opção. O endereço da página ganha um trecho, como `milk.half`.
2. `runSurvey` relê o endereço inteiro e refaz a conta do zero. São no máximo 8 respostas, e a conta leva menos de um milissegundo num computador comum.
3. O motor devolve a dúvida atualizada, a chance de cada cápsula agradar e a próxima pergunta, ou nenhuma, se já dá para indicar.
4. A tela muda e o relevo passa da forma antiga para a nova.

Nada fica guardado fora do endereço. O mesmo link sempre abre o mesmo resultado, o botão Voltar desfaz a última resposta e não existe estado escondido para depurar.

## O motor

### Distância entre dois perfis

Cada cápsula tem uma nota de 0 a 10 em 14 atributos: intensidade, amargor, doçura, leite, espuma, fruta, cacau, caramelo, castanha, baunilha, especiaria, cafeína, tamanho e gelado. A distância é a euclidiana ponderada, em que $w_k$ é o peso do atributo:

```math
d(a,b)=\sqrt{\sum_k w_k\,(a_k-b_k)^2}
```

É a única noção de parecido do projeto. O motor, o mapa e a prateleira usam a mesma função.

### O que uma resposta diz

Cada opção descreve só os atributos de que fala. "Metade da xícara", por exemplo, fala de leite e de mais nada. A chance de quem prefere a cápsula $c$ marcar a opção $o$ cai com a distância entre as duas nesses atributos:

```math
s(o,c)=\exp\left(-\frac{1}{2\sigma^2}\cdot\frac{\sum_{k\in o}w_k\,(t_{ok}-c_k)^2}{\sum_{k\in o}w_k}\right)
\qquad
P(o\mid c)=(1-\lambda)\frac{s(o,c)}{\sum_{o'}s(o',c)}+\frac{\lambda}{n}
```

$\sigma$ é a imprecisão de quem responde. $\lambda$ é a parte das respostas dada sem pensar, e é ela que impede que um toque errado elimine uma cápsula para sempre.

### A dúvida

O teste começa sem preferência: as cápsulas permitidas têm a mesma chance de ser a favorita. Cada resposta atualiza essas chances pela regra de Bayes:

```math
P(c\mid o)\propto P(c)\,P(o\mid c)
```

A ordem das respostas não muda o resultado. Um teste de propriedade confere isso com respostas sorteadas.

### A chance de agradar

A favorita raramente é uma certeza, e gostar não exige acertar a favorita. A chance de a cápsula $c$ agradar soma todas as favoritas possíveis $f$, com peso maior para as mais próximas dela:

```math
A(c)=\sum_f P(f)\,\exp\left(-\left(\frac{d(c,f)}{\tau}\right)^{\kappa}\right)
```

A indicação é a cápsula com o maior $A$.

### A próxima pergunta e a hora de parar

Para cada pergunta que resta, o motor imagina todas as respostas possíveis, pesa cada uma pela chance de acontecer e calcula duas coisas:

- **a dúvida que ela tira**, em bits: $`H(P)-\sum_o P(o)\,H(P\mid o)`$;
- **o ganho na decisão**: quanto subiria, em média, a chance de agradar da melhor indicação.

A primeira escolhe a pergunta. A segunda decide a parada: depois da terceira resposta, se nenhuma pergunta renderia ao menos 2 pontos, o teste acaba. O limite é 8.

São duas contas porque respondem a coisas diferentes. A dúvida olha para a frente: uma pergunta pode não mudar a indicação agora e deixar a seguinte muito melhor. Medi os dois critérios para escolher a pergunta. Depois de três respostas, pela dúvida o motor acerta 81,2%, e pelo ganho, 78,4%. Da quinta em diante os dois empatam. Para parar, o que importa é o ganho: não vale cansar a pessoa por uma dúvida que não muda o que ela vai levar.

### Restrições

Deixar leite ou cafeína de fora elimina cápsulas antes da primeira conta. Não é um peso grande, é ausência: nenhuma combinação de respostas traz a cápsula de volta. Descafeinado conta como sem cafeína, embora tenha traços, e o site avisa disso nos limites.

### A prova

"Gostei" e "não gostei" entram como mais uma evidência. A chance de a pessoa dizer que gostou da cápsula $c$, se a favorita dela for $f$, é a mesma chance de agradar, com o desconto da distração. Quem rejeita uma cápsula afasta também as vizinhas dela, e o cume muda de lugar.

### O trio e a prateleira

Os dois são o mesmo problema: escolher poucas cápsulas para que pelo menos uma agrade.

```math
\text{cobertura}(S)=\sum_f P(f)\,\max_{c\in S}\exp\left(-\left(\frac{d(c,f)}{\tau}\right)^{\kappa}\right)
```

No trio, $P$ é a dúvida sobre uma pessoa. Na prateleira, é a média da dúvida de muitas. Com até quatro lugares, o motor testa todas as combinações. Acima disso, põe sempre a cápsula que mais acrescenta e depois faz trocas enquanto houver ganho. A [avaliação](avaliacao.md#o-atalho-da-prateleira) mede o que esse atalho perde.

### Os quatro parâmetros

| Símbolo   | Nome em `calibration.json` | Valor | O que controla                                 |
| --------- | -------------------------- | ----- | ---------------------------------------------- |
| $\sigma$  | `answerNoise`              | 2,2   | Imprecisão das respostas, na escala de 0 a 10  |
| $\lambda$ | `lapse`                    | 0,12  | Parte das respostas sem ligação com o gosto    |
| $\tau$    | `tolerance`                | 7,5   | Distância em que a chance de agradar cai a 37% |
| $\kappa$  | `toleranceShape`           | 3     | Quão brusca é essa queda                       |

`npm run calibrate` escolhe os quatro. Com dados de uma prova real, muda a origem das pessoas e mais nada.

## O endereço

As respostas ficam no fragmento, a parte depois do `#`, que o navegador não envia a servidor nenhum:

```
#controle.lungo_milk.half_caffeine.need_sem-leite_prova.espresso.sim_fim
```

| Trecho                     | O que guarda                                                                 |
| -------------------------- | ---------------------------------------------------------------------------- |
| `milk.half`                | Pergunta e opção marcada. Um traço no lugar da opção marca a pergunta pulada |
| `sem-leite`, `sem-cafeina` | Restrição                                                                    |
| `prova.espresso.sim`       | Cápsula provada e veredito                                                   |
| `fim`                      | A pessoa pediu a indicação antes de o motor parar                            |
| `controle.lungo`           | Só em piloto: a cápsula de comparação que todos provam                       |

O que o leitor não reconhece, ele ignora: um link antigo ou cortado ainda abre.

### A lista de quem usa

Marcar cápsulas acrescenta `tem.espresso`, ou `tem.espresso.Nome%20da%20caixa`, ao endereço. A lista limita o que pode ser indicado e o que entra no trio, mas não muda o que o motor aprende sobre o gosto: a favorita pode ser uma cápsula que a pessoa não tem. Se nada na lista atende a uma restrição, a página avisa e usa o catálogo inteiro.

Vendas, nomes e respostas coladas ficam no armazenamento do navegador (`src/site/own-list.ts`). `src/site/own-shelf.ts` transforma as vendas em votos, ou soma a dúvida de cada resposta, e chama a mesma escolha de prateleira usada nos públicos simulados.

## O mapa

`npm run map` acha posições no plano cujas distâncias imitam as dos 14 atributos (escalonamento multidimensional, com 80 pontos de partida). A distorção que sobra é 0,19 na medida de Kruskal, em que 0 seria perfeito. Por isso o mapa ilustra e a conta usa os 14 atributos.

O relevo é a chance de agradar em cada ponto do plano. Para cada favorita possível existe uma superfície pronta, e o relevo de uma pessoa é a média delas com o peso da dúvida. Assim o mapa inteiro se redesenha a cada quadro da transição. A altura nas cápsulas segue o que o motor calculou. Entre elas, a curva é interpolada, como em qualquer carta.

A cor dos degraus vai da torra clara à escura com valores medidos em grãos ([Anokye-Bempah e outros, 2025](https://doi.org/10.1038/s41598-025-06601-w)).

### As maquetes em 3D

`src/scene/` monta o relevo, o motor e as centenas de cápsulas em WebGL. Cada cena recebe números e devolve onde cada ponto caiu na tela. As etiquetas continuam em HTML, por cima.

- **Placas.** Cada curva de nível vira uma placa com tampo, laterais e textura de café moído. Refazer todas custa cerca de 5 ms, medidos no Node, o que cabe num quadro de 16.
- **Enquadramento.** A câmera se afasta conforme o cume sobe e não muda de distância quando a pessoa gira a maquete.
- **Reserva.** Sem placa de vídeo, ou se a cena falhar, o relevo é desenhado em canvas por `src/map/relief.ts`, o mesmo código da carta para baixar.

O porquê está na [decisão 0010](decisoes/0010-cena-3d.md).

## O site

- **HTML pronto por idioma.** O build grava cinco páginas completas. O texto existe antes do JavaScript, para gente e para buscador.
- **Um texto, cinco idiomas.** O português define a forma e os outros são conferidos pelo TypeScript: falta de tradução não compila.
- **Peso.** Na primeira visita, cerca de 110 kB comprimidos de texto e código, mais uma fonte de 33 kB. As maquetes em 3D somam cerca de 140 kB, baixados depois que o teste já funciona. A carta para baixar só é carregada quando alguém pede.
- **Celular.** Em pé, a página empilha. Deitada, pergunta e relevo ficam lado a lado. Os testes de tela percorrem dez tamanhos, com toque e rotação, nos motores do Chrome, do Safari e do Firefox. São motores em navegador automático, não aparelhos reais.
- **Nenhum pedido a terceiros.** Um teste de tela falha se a página falar com outro endereço.
- **Caminhos relativos.** O mesmo build funciona na raiz ou dentro de outro site. `VITE_SITE_URL` troca o endereço usado por buscadores e pela imagem de compartilhamento, e `VITE_CODE_PUBLIC=false` esconde os links do código enquanto o repositório estiver fechado.

## O que cada verificação garante

| Verificação  | Comando                             | O que pega                                                                                                                      |
| ------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Tipos e lint | `npm run typecheck`, `npm run lint` | Tradução faltando, valor nulo não tratado                                                                                       |
| Regra        | `npm test`                          | Restrição furada, ordem das respostas mudando o resultado, trio pior que o ótimo, número da documentação diferente do calculado |
| Caminhos     | `npm run paths`                     | Percorre as 7.756 sequências possíveis e falha se alguma indicar cápsula proibida ou se alguma cápsula for inalcançável         |
| Tela         | `npm run e2e`                       | Fluxo completo no computador e no celular, teclado, cinco idiomas, sem JavaScript, acessibilidade, larguras de 320 a 1920       |

## O que mudaria numa operação real

| Hoje                            | Numa loja                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------- |
| Perfis dados por mim            | Perfis de um painel de provadores, no mesmo formato de `catalog.json`        |
| Todas as cápsulas disponíveis   | Estoque da loja entra como mais uma restrição, igual ao leite                |
| Demanda simulada                | Soma das respostas reais, por loja e por semana                              |
| Calibração em pessoas simuladas | `npm run calibrate` com os dados do piloto                                   |
| Links lidos de um arquivo       | Um serviço que recebe os mesmos links, com consentimento e prazo para apagar |
