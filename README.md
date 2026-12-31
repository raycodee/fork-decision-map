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

Open http://127.0.0.1:8143 and choose Compare my offers. Complete the optional profile and priority steps, then paste two jobs or choose the examples. The result opens on the flowchart. Click a card to edit it. Use the plus beside the map selector to start a new decision. Maps are stored in this browser. Export a backup before clearing site data.

## Python reference model

The browser computes scores locally. The standalone Python example demonstrates the same formula.

Run from the repository root with Python 3.10 or newer. No dependencies are required.

```sh
python3 scoring.py
python3 -m unittest -v
```

Rate each outcome from 0 to 10, with higher always better. Give each priority a nonnegative weight. The score is the sum of weighted ratings divided by the total weight. It reflects personal preferences, not the probability of an outcome. Change the weights in the example to see when the ranking flips.


## Compare jobs

After onboarding, use **Compare jobs** in the toolbar to make another map. Paste two English postings, or select plain text or text-based PDFs (8 MB and 15 pages maximum). Optional goals are remembered in the current browser. Try the built-in examples first. Serve the app on localhost or HTTPS for modules and GPU access.

- **On-device AI** uses WebLLM and Qwen2.5-1.5B-Instruct on WebGPU. The first run downloads roughly 1–2 GB from model hosts. Model access, memory and browser support are required. No API key is used. AI reads up to 5,800 characters per posting. Ratings require a matching excerpt, which does not guarantee the interpretation is accurate.
- **Instant** uses English keyword rules. It cannot interpret complex wording, negation or conflicting requirements reliably. A matched goal category starts at 60 instead of 20. Pay uses the first recognized dollar amount, comparing hourly with hourly or annual with annual. Check currency, ranges and bonus wording.
- Only criteria with ratings for every role contribute. Missing values remain unknown. Check excerpts, edit ratings on the map, and move priority sliders to test different choices. Follow-up AI questions use saved summaries, scores and excerpts.
- Maps saved locally and shared JSON files may include personal goals and quotes. Review files before sharing. Changing a rating keeps its original posting excerpt.

Run `node test_jobs.cjs` for scoring and mocked AI validation checks. Browser modules in web/vendor are PDF.js 6.5.438 and @mlc-ai/web-llm 0.2.89 (bundled using esbuild 0.28.2), with licenses alongside.


## Hosted sign-in

[Open the public demo](https://fork-decisions-raycodee.tenderibex2048.chatgpt.site/). The hosted Worker serves the demo publicly and requires a Sites-authenticated ChatGPT identity for the workspace and its scripts. The local static preview skips sign-in and is for development only. Do not expose it as an authenticated service.

The Worker trusts identity headers supplied by the Sites gateway. Run `node test_routes.mjs` to check access handling. The hosted build runs `node build.mjs` in the Sites checkout with its project-specific hosting manifest. Profile and map storage is browser-local and scoped to the visitor ID. Earlier unscoped maps are not automatically assigned to a signed-in account. Clearing browser data removes saved maps.

## Locations

The Globe tab displays jobs saved in this browser. It has no external jobs feed. City suggestions are heuristic and editable. Pick a suggestion for ambiguous names. Set a preferred city during setup or per comparison from Globe. A match scores 10, another known city scores 0, and the default weight is 60. Unknown and remote roles do not receive geographic scores. A missing rating for any role excludes that factor for the comparison.

City photos are optional. Enabling photos contacts English Wikipedia with the selected city and loads Wikimedia thumbnails when page coordinates are close to the pin. The app does not send job descriptions to the image service. City images illustrate the place, not a specific workplace.

The browser map uses Natural Earth 1:110m country boundaries from world-atlas (license in web/vendor) and a selection of 14,808 city records derived from [GeoNames](https://www.geonames.org/) via geonamescache 3.0.2 under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data is filtered, rounded and formatted for offline lookup. Run `node test_places.cjs` to check parsing and ranking behavior.

The globe uses D3 Geo's orthographic projection. Drag to rotate, use the zoom controls or pinch, and select a saved job to center its city. A gold ring marks a job in your preferred city. Use the starred city button to find it. Keyboard users can focus the globe and use arrows and plus or minus.

[Restart profile setup](https://fork-decisions-raycodee.tenderibex2048.chatgpt.site/workspace.html?reset) or choose Start over in the profile menu. Restart opens a blank draft. Finishing Priorities replaces browser-local profile preferences and preserves existing comparisons.

## Fast analysis

Instant is the default. Both AI modes first render a keyword comparison and keep it if refinement fails or the user edits the map. Optional Cloud AI sends up to 5,800 characters per posting and 500 characters of goals to the OpenAI Responses API via the authenticated Worker. The PDF file itself stays local. The Worker uses the OPENAI_API_KEY secret, never a browser key. Without this secret the cloud option is disabled. Follow-up chat still uses the on-device model.

D1 tracks request counts, limited to 10 requests per account and 100 total per UTC day. These are request limits, not spending guarantees. Run node test_analysis.mjs for mocked cloud integration tests.
