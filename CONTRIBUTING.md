# Join in

Ergye gets better when people who know a place, a class or a piece of code tell us. You don't have to be a developer.

## Which way fits you?
| You are | Do this |
|---|---|
| **A player** | In the game press "Problem or idea?". It sends your words and a picture of the place. No account needed |
| **A teacher or parent** | The same button in the game, or [suggest a question](https://github.com/katairoland-jpg/ergye/issues/new?template=question.yml). Tell us the age and what worked or didn't |
| **Someone who knows the area** | [Correct a fact, a name or a place](https://github.com/katairoland-jpg/ergye/issues/new?template=fact.yml), with a source we can check |
| **A developer** | Read [DEVELOPERS.md](DEVELOPERS.md), then see below |

You can write in English or Hungarian.

If a street, a house or a name is wrong on the map itself, you can also fix it at [OpenStreetMap](https://www.openstreetmap.org). Then it is right for everyone, and the game gets it later with the new map data.

## What happens then
1. We read it and sort it. A broken game or a wrong fact comes first.
2. Facts are checked against a second source.
3. Changes are tried and tested.
4. Roland decides what goes live. No suggestion is published without his yes.

This is a free project made in spare time. We can't promise an answer date, and not every idea will fit.

## For developers
1. **Talk first** if it is more than a small fix: open an [issue](https://github.com/katairoland-jpg/ergye/issues) and say what you plan. That saves you work we can't use.
2. Fork, make a branch, change one thing.
3. Leave `docs/index.html` out of your change. It is the built game, and we build it when we publish.
4. Run `npm run build`, `node tools/check.mjs` and, for questions, `node tools/quiz-check.mjs`. GitHub runs them too.
5. Open a pull request. Show a picture before and after if something looks different, and numbers from `?perf=tour` if something is faster.

AI tools are welcome. You answer for what you send: you have read it, tried it and can explain it.

By sending a change you agree that it is published under the [MIT licence](LICENSE).

## Please
- Be kind. Children play this game.
- This page is public. No full names, addresses, phone numbers or photos of children, and no player data.
- Only send data and pictures that may be used freely, and say where they come from. Google Maps is not a free source.
