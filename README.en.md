# Capsule Quiz

A quiz that recommends the coffee capsule you are most likely to enjoy, in 3 to 8 questions, and shows the maths behind it.

[Open the quiz](https://vitordbguedes.github.io/vitor-guedes-portfolio/p/quiz-de-capsulas/en/) | [README em português](README.md)

![Quiz result: Espresso, 90% likely to please, next to the taste relief](docs/imagens/resultado.webp)

## The problem

At a café, ordering the wrong thing costs you one cup. With a machine at home, the mistake comes as a sealed box. The packaging says intensity 9 and cocoa notes, words that only help people who already know what they like. Everyone else buys the usual box again, or none at all.

That last sentence is my hypothesis. The [pilot](docs/piloto.md) exists to test it.

## What the product does

- **For the buyer:** it asks 3 to 8 questions, recommends one capsule with the chance that you will like it, and suggests three to taste before buying the box. If you tried one, say whether you liked it and the recommendation adjusts.
- **For the store:** it adds up the answers of an audience and builds the shelf that leaves the fewest people without an option.
- **For whoever decides if it works:** each link stores answers and tastings, with no name or email. `npm run pilot` reads a list of links and says whether the quiz beat the best seller.

The result is drawn as a topographic chart: the height of each point is the chance you will like it, and the summit is the recommendation.

## How it decides

There is no language model at work. The engine is statistics, runs in the browser and always gives the same result for the same answers.

| Decision               | Rule                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| What to ask            | The question that removes the most doubt on average. The order changes from person to person.      |
| What to recommend      | The capsule with the highest chance of being liked, which is not always the most likely favourite. |
| When to stop           | When the best remaining question would raise that chance by less than 2 points.                    |
| What is not negotiable | Milk and caffeine are restrictions. If you leave milk out, you never get a capsule with milk.      |

The maths is in [docs/arquitetura.md](docs/arquitetura.md) and the reason for each choice in [docs/decisoes](docs/decisoes), both in Portuguese.

## Evidence

There is no data from real people yet. I measured the engine on 20,000 simulated people who disagree with it on purpose. "Like" means being among the person's 5 favourite capsules out of 25.

| Measure                                        | Result                   | For comparison                                                  |
| ---------------------------------------------- | ------------------------ | --------------------------------------------------------------- |
| Like the recommended capsule                   | 88.3%                    | 20% at random, 42.1% giving everyone the same one               |
| Like at least one of the three                 | 98.1%                    |                                                                 |
| Questions until the recommendation             | 5.3 on average           | 7 in a fixed order to reach 80%, against 3 chosen by the engine |
| New version, on the 12 capsules of the old one | 89.3% with 4.5 questions | 76.8% with 7 questions in the old version                       |
| Second recommendation after a miss             | 60.3%                    | 47.5% without listening to the person                           |
| With 30% of the answers picked at random       | 68.1%                    |                                                                 |

These numbers compare versions of the engine. They do not promise results in a store.

## Running it

You need Node 22.18 or newer. There is no key, account or server to set up.

```sh
npm install
npm run dev        # development site
npm run check      # types, lint, tests and build
npm run e2e        # screen tests (once before: npx playwright install chromium)
npm run evaluate   # rebuilds data/evaluation.json
```

## Limits

- The capsules are generic and I scored their taste profiles myself. No tasting panel was involved.
- The people are simulated. How often it gets real people right is still unknown.
- The engine leans towards the centre and recommends extreme capsules less often than it should. Ristretto is the favourite of 4.5% of the people and was recommended to 1.1%.
- It is not for allergies. Decaf has traces of caffeine, and a production line may handle milk.

## Next step

A blind tasting with one hundred people, each trying the recommended capsule and the best seller. The quiz only moves forward if the whole 95% interval of the difference is above zero.

## Authorship

An original project by Vitor Guedes, not affiliated with any coffee brand. Built with AI agents; the business rules, the product decisions and the validation are mine.

© 2026 Vitor Guedes. All rights reserved. The code is public for reading and evaluation; the terms are in [LICENSE](LICENSE).
