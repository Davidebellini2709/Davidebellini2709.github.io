# Assisi by Lantern — Lab 09

It is night in the Upper Basilica of Saint Francis in Assisi, Italy. Twenty-eight frescoes, painted around 1300, tell the life of Saint Francis. Most people abroad have never seen them, so this app is a tour you take by lantern light.

- **Move your mouse (or finger) over the fresco** and the lantern lights the spot you are looking at. The rest stays dark.
- **Show me a detail:** Brother Leo, played by the language model, picks one detail of the fresco, tells you about it, and **the lantern moves by itself to the spot he is talking about**.
- **Tell me the story:** the whole fresco lights up while he tells the episode.
- **Ask anything,** for example _"Where is the devil hiding?"_. If the question is about another fresco, he walks you there first.
- **Details discovered:** a counter of how many of the 92 details you have seen, saved in your browser.

**How the model's answer changes the sketch:** it decides _which_ detail to show and _where_ the lantern goes. That moves the light on the p5 canvas and updates the counter.

## Setup

1. Put `index.html`, `sketch.js` and `assisi.json` in `projects/iat-806/lab-09/`, together with `openrouter.js`, `ollama.js` and `webllm.js` from the starter. The page uses the site's own `style.css`.
2. Open with Live Server and paste your OpenRouter key in the box at the top.
3. To change where the model runs, keep one of the three `<script>` lines in `index.html`.

**Photos.** By default, the photos load from Wikimedia Commons, where these photos of the frescoes are public domain. To use your own (more reliable, and they work offline with Ollama), put them in a `photos/` folder as `scene-01.jpg` … `scene-28.jpg`.

## How it works

Everything is p5. The photo is loaded with `loadImage()`, and the notes and the Wikimedia search with `loadJSON()`. Every frame, `draw()` shows the photo, then a `createGraphics()` layer painted almost black. `erase()` cuts soft circles out of that layer where the lantern is. The friar's words are drawn on the canvas with `text()`, and the controls are made with `createButton()`, `createSelect()` and `createInput()`. The model is called only when you press a button, never in `draw()`.

**The model does not need to know Assisi.** The notes about each fresco are in `assisi.json`, in Italian, taken from art-history sources and with a link to each one. My code puts the notes for one fresco into the prompt. The model reads Italian and speaks English. This keeps the prompts short enough for a small model like `gemma3:1b`, and it means the friar repeats sources instead of inventing facts.

**Finding the right fresco is done by code too.** Each fresco has a few English keywords, so _"devil hiding"_ finds scene 20, and _"who painted it"_ finds the note about who painted the cycle.

### The prompts (in `sketch.js`)

The prompts are written like instructions to a person: who the model is (Brother Leo, at night, with a lantern), what it gets (notes about one fresco) and what to send back.

`promptDetail()` asks for an answer my code can use:

```
DETAIL: 2
WHERE: top
SAY: Look at the background, next to the temple: the tower is unfinished.
```

`promptStory()` and `promptContext()` ask for plain text, 2–3 sentences.

### Checking the answer before using it

- `DETAIL` must be a number between 1 and the number of details. If it is missing or invented (e.g. 99), I use the first detail not shown yet.
- `WHERE` is checked twice. If the archive says clearly where the detail is ("in alto a destra" = top-right), I trust the archive. Otherwise I use the model's `WHERE`, but only if it is one of the 9 allowed words. Otherwise I point at the center.
- If `SAY:` is missing, I keep the rest of the text.
- Markdown (`**bold**`) is removed.
- The model's words are only drawn with `text()` on the canvas, so they can never break the page.

Every raw answer is printed in the browser console, with a note saying whether the format was right.

## Prompt diary

| #   | What I changed                                        | Why                                                                               | Result                                                                                       |
| --- | ----------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 1   | First idea: a riddle game on the frescoes             |                                                                                   | Too hard: nobody abroad knows these frescoes. Changed to a tour you learn from, with photos. |
| 2   | Asked for `DETAIL / WHERE / SAY` instead of free text | The code needs a number and a place to move the lantern                           |                                                                                              |
| 3   | Told the model which details it already showed        | So "Show me a detail" does not repeat itself                                      |                                                                                              |
| 4   | The archive's position wins over the model's `WHERE`  | Small models guess positions                                                      |                                                                                              |
| 5   | English keywords for each fresco                      | The notes are in Italian, the questions in English: "devil" did not find "demone" | Search tests pass                                                                            |
|     | _…add what you try_                                   |                                                                                   |                                                                                              |

**Comparing the three ways to run the model:**

|                                            | OpenRouter | Ollama `gemma3:1b` | WebLLM |
| ------------------------------------------ | ---------- | ------------------ | ------ |
| Follows the `DETAIL / WHERE / SAY` format? |            |                    |        |
| Picks a detail that fits the question?     |            |                    |        |
| English quality (reading Italian notes)    |            |                    |        |
| Invents facts?                             |            |                    |        |
| Time per answer                            |            |                    |        |

## If you use Ollama

Add a screenshot or a short screen recording of the app working.

## Credits

Notes on the frescoes are from the sources listed in `assisi.json` (each answer links its sources). The photos come from Wikimedia Commons, credited under each photo.
