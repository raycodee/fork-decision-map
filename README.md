# Fork · Interactive Decision Mapping

Fork helps people explore what might happen after a choice and see how their priorities change the comparison.

## Example decision

```mermaid
flowchart LR
  A{Which offer should I take?} --> B[Remote role]
  A --> C[City role]
  B --> D[Stay near family]
  B --> E[Try living somewhere new]
  C --> F[Commute from home]
  C --> G[Move closer to work]
```

## First milestone

- Add, rename, move and connect choices and possible outcomes on a branching canvas.
- Set priorities such as growth, income and time with family.
- Compare two outcomes side by side and show how much each priority contributes.
- Save decisions locally and let people revisit assumptions.

Later, invite collaborators to rate outcomes independently and highlight where their priorities differ.

## Development

This starter contains the scoring model and tests. The interactive app is planned.

Run from the repository root with Python 3.10 or newer. No dependencies are required.

```sh
python3 scoring.py
python3 -m unittest -v
```

Rate each outcome from 0 to 10, with higher always better. Give each priority a nonnegative weight. The score is the sum of weighted ratings divided by the total weight. It reflects personal preferences, not the probability of an outcome. Change the weights in the example to see when the ranking flips.

## Proposed stack

React and TypeScript with React Flow for the canvas. Python with FastAPI for shared scoring and PostgreSQL for saved decisions and collaboration once accounts are needed.
