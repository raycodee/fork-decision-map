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

## Features

- Add, rename and move connected choices and possible outcomes on a branching canvas.
- Set priorities such as growth, income and time with family.
- Compare two outcomes side by side and inspect individual ratings.
- Save decisions locally and let people revisit assumptions.

Use Share to download a JSON copy for another person to import. Copies are independent. Live collaboration and cloud accounts are future work.

## Development

Serve the HTML, CSS and JavaScript app from the repository root.

```sh
python3 -m http.server 8143 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8143 and click a card to edit it. Use the plus beside the map selector to start a new decision. Maps are stored in this browser. Export a backup before clearing site data.

## Python reference model

The browser computes scores locally. The standalone Python example demonstrates the same formula.

Run from the repository root with Python 3.10 or newer. No dependencies are required.

```sh
python3 scoring.py
python3 -m unittest -v
```

Rate each outcome from 0 to 10, with higher always better. Give each priority a nonnegative weight. The score is the sum of weighted ratings divided by the total weight. It reflects personal preferences, not the probability of an outcome. Change the weights in the example to see when the ranking flips.

