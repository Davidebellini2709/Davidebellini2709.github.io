// Assisi by Lantern — Lab 09
//
// A fresco from the Upper Basilica of Saint Francis in Assisi, in the dark.
// - Move the mouse over the fresco: you hold the lantern.
// - "Show me a detail": the model picks a detail and WHERE it is. The lantern moves there.
// - "Tell me the story": the whole fresco lights up while the friar tells the episode.
// - Ask anything: if it's about another fresco, the friar walks you there first.
//
// chat(prompt) comes from openrouter.js, ollama.js or webllm.js (see index.html).
// The notes about the frescoes (assisi.json) are in Italian, from art-history sources.
// The model reads them and speaks English.

// ---------------- state ----------------
let DB; // the archive: 28 frescoes, 92 details, sources
let current = 1; // which fresco we are looking at (1..28)
let photo = null; // p5.Image of the fresco
let photoCredit = "";
let darkness; // a createGraphics layer: black, with a hole where the lantern is
let lantern = { x: 0.5, y: 0.5, r: 0.22, tx: 0.5, ty: 0.5, tr: 0.22 }; // 0..1 inside the photo
let holdUntil = 0; // while the friar points, the mouse doesn't move the lantern
let seen = {}; // details already shown: { 20: [0, 2], ... }
let busy = false;
let loadError = "";

// what the friar is saying, drawn on the canvas
let panel = {
  label: "",
  words: "",
  sources: "",
  thinking: false,
  error: false,
};

// p5 DOM controls
let prevButton,
  nextButton,
  picker,
  storyButton,
  detailButton,
  questionInput,
  askButton,
  creditLink;

// the 9 places the lantern can point to
const REGIONS = {
  "top-left": [0.2, 0.2],
  top: [0.5, 0.2],
  "top-right": [0.8, 0.2],
  left: [0.2, 0.5],
  center: [0.5, 0.5],
  right: [0.8, 0.5],
  "bottom-left": [0.2, 0.8],
  bottom: [0.5, 0.8],
  "bottom-right": [0.8, 0.8],
};

// ---------------- p5 ----------------
function setup() {
  createCanvas(canvasWidth(), canvasHeight()).parent("sketch-holder");
  darkness = createGraphics(width, height);
  textFont("Georgia");

  // the archive: loaded with fetch, draw() waits until it arrives
  fetch("assisi.json")
    .then((r) => r.json())
    .then((data) => {
      DB = data;
      for (const s of DB.scene)
        picker.option(`${s.numero} · ${s.titolo_en}`, s.numero);
      goTo(1);
    })
    .catch(
      () =>
        (loadError =
          "Could not load assisi.json. Open the page with Live Server."),
    );

  // controls, under the canvas, inside <div id="controls">
  prevButton = createButton("◀");
  prevButton.mousePressed(() => walk(-1));
  picker = createSelect();
  picker.changed(() => goTo(Number(picker.value())));
  picker.style("max-width", "100%");
  nextButton = createButton("▶");
  nextButton.mousePressed(() => walk(1));

  storyButton = createButton("Tell me the story");
  storyButton.mousePressed(tellStory);
  detailButton = createButton("Show me a detail");
  detailButton.mousePressed(() => showDetail(""));

  questionInput = createInput("");
  questionInput.attribute(
    "placeholder",
    "Ask anything… e.g. where is the devil hiding?",
  );
  questionInput.size(300);
  askButton = createButton("Ask");
  askButton.mousePressed(askQuestion);
  questionInput.elt.addEventListener("keydown", (e) => {
    if (e.key === "Enter") askQuestion();
  });

  creditLink = createA("#", "", "_blank");

  for (const el of [
    prevButton,
    picker,
    nextButton,
    storyButton,
    detailButton,
    questionInput,
    askButton,
    creditLink,
  ])
    el.parent("controls");

  try {
    seen = JSON.parse(localStorage.getItem("assisi-seen")) || {};
  } catch (e) {
    seen = {};
  }
}

// as wide as the page column (the <div id="sketch-holder">)
function canvasWidth() {
  const holder = document.getElementById("sketch-holder");
  return (holder && holder.clientWidth) || windowWidth;
}

function canvasHeight() {
  return constrain(windowHeight - 140, 560, 820);
}

function windowResized() {
  resizeCanvas(canvasWidth(), canvasHeight());
  darkness = createGraphics(width, height);
}

// the canvas is split in two: the fresco, and the friar's panel
function layout() {
  if (width >= 800) {
    const pw = min(440, width * 0.38);
    return {
      wall: { x: 0, y: 0, w: width - pw, h: height },
      panel: { x: width - pw, y: 0, w: pw, h: height },
    };
  }
  const wh = height * 0.55; // narrow screens: fresco on top, panel below
  return {
    wall: { x: 0, y: 0, w: width, h: wh },
    panel: { x: 0, y: wh, w: width, h: height - wh },
  };
}

// where the photo sits inside the wall area (keeping its proportions)
function photoBox(wall) {
  const pw = photo ? photo.width : 230,
    ph = photo ? photo.height : 270;
  const s = min((wall.w - 32) / pw, (wall.h - 32) / ph);
  const w = pw * s,
    h = ph * s;
  return { x: wall.x + (wall.w - w) / 2, y: wall.y + (wall.h - h) / 2, w, h };
}

function draw() {
  background(8, 10, 20);
  if (!DB) {
    fill(156, 161, 182);
    textAlign(CENTER, CENTER);
    textSize(16);
    text(loadError || "Lighting the lantern…", width / 2, height / 2);
    return;
  }
  const L = layout();
  const b = photoBox(L.wall);

  // the fresco (or an empty plaster wall if the photo did not load)
  if (photo) image(photo, b.x, b.y, b.w, b.h);
  else {
    noStroke();
    fill(70, 60, 48);
    rect(b.x, b.y, b.w, b.h);
  }

  // the lantern drifts slowly towards its target
  lantern.x = lerp(lantern.x, lantern.tx, 0.07);
  lantern.y = lerp(lantern.y, lantern.ty, 0.07);
  lantern.r = lerp(lantern.r, lantern.tr, 0.05);
  const flicker = 1 + 0.03 * sin(millis() / 80) + 0.02 * sin(millis() / 31);
  const lx = b.x + lantern.x * b.w;
  const ly = b.y + lantern.y * b.h;
  const lr = lantern.r * min(b.w, b.h) * flicker;

  // darkness over the fresco, with a soft hole: erase() many circles, more in the middle
  darkness.clear();
  darkness.noStroke();
  darkness.fill(6, 8, 18, 238);
  darkness.rect(b.x, b.y, b.w, b.h);
  darkness.erase(62);
  for (let i = 9; i >= 1; i--) {
    const d = lr * 2 * (i / 9) + lr * 0.6;
    darkness.ellipse(lx, ly, d, d);
  }
  darkness.noErase();
  image(darkness, 0, 0);

  // the warm glow and the flame
  noStroke();
  fill(255, 180, 80, 22);
  ellipse(lx, ly, lr * 2.2);
  fill(255, 236, 190, 230);
  ellipse(lx, ly, 7);

  if (!photo) {
    fill(160);
    textAlign(CENTER, CENTER);
    textSize(15);
    text(
      "The photo could not be loaded.\nThe friar can still tell you about it.",
      b.x + b.w / 2,
      b.y + b.h / 2,
    );
  }

  drawPanel(L.panel);
}

function drawPanel(p) {
  noStroke();
  fill(18, 23, 42);
  rect(p.x, p.y, p.w, p.h);
  const x = p.x + 24,
    w = p.w - 48;
  let y = p.y + 28;
  const s = DB.scene[current - 1];

  textAlign(LEFT, TOP);
  textWrap(WORD);

  fill(231, 183, 90);
  textSize(30);
  text("Assisi by lantern", x, y, w);
  y += 46;

  fill(156, 161, 182);
  textSize(14);
  text(
    "Night in the Upper Basilica of Saint Francis, Assisi. Brother Leo holds the lantern. Move your mouse over the fresco, or ask him to show you.",
    x,
    y,
    w,
  );
  y += 66;

  fill(236, 230, 216);
  textSize(22);
  text(`${s.numero}. ${s.titolo_en}`, x, y, w);
  y += textWidth(`${s.numero}. ${s.titolo_en}`) > w ? 58 : 32;

  fill(156, 161, 182);
  textSize(13);
  text(whereInChurch(s), x, y, w);
  y += 36;

  // the friar's words
  if (panel.thinking || panel.words) {
    if (panel.label) {
      fill(231, 183, 90);
      textSize(13);
      text(panel.label, x, y, w);
      y += 22;
    }
    if (panel.thinking) fill(156, 161, 182);
    else if (panel.error) fill(240, 138, 122);
    else fill(236, 230, 216);
    textSize(panel.thinking || panel.error ? 15 : 18);
    text(
      panel.thinking ? "Brother Leo raises the lantern…" : panel.words,
      x,
      y,
      w,
      p.y + p.h - y - 80,
    );
  }

  // sources and progress, at the bottom of the panel
  const bottom = p.y + p.h - 24;
  fill(156, 161, 182);
  textSize(12);
  if (panel.sources)
    text("Sources (Italian): " + panel.sources, x, bottom - 52, w);
  const done = seen[current] || [];
  const dots = s.dettagli
    .map((_, i) => (done.includes(i) ? "●" : "○"))
    .join(" ");
  const total = DB.scene.reduce((n, sc) => n + sc.dettagli.length, 0);
  const found = Object.values(seen).reduce((n, a) => n + a.length, 0);
  textSize(14);
  text("This fresco  ", x, bottom - 16);
  fill(231, 183, 90);
  text(dots, x + textWidth("This fresco  "), bottom - 16);
  textAlign(RIGHT, TOP);
  fill(156, 161, 182);
  text(`Details discovered ${found} / ${total}`, x + w, bottom - 16);
}

// ---------------- the lantern and the mouse ----------------
function mouseMoved() {
  if (!DB || millis() < holdUntil) return;
  const b = photoBox(layout().wall);
  if (mouseX < b.x || mouseX > b.x + b.w || mouseY < b.y || mouseY > b.y + b.h)
    return;
  lantern.tx = (mouseX - b.x) / b.w;
  lantern.ty = (mouseY - b.y) / b.h;
  lantern.tr = 0.2;
}

function aimLantern(region, radius, holdMs) {
  const [x, y] = REGIONS[region] || REGIONS.center;
  lantern.tx = x;
  lantern.ty = y;
  lantern.tr = radius;
  holdUntil = millis() + holdMs;
}

function keyPressed() {
  if (document.activeElement === questionInput.elt) return;
  if (key === "ArrowRight") walk(1);
  if (key === "ArrowLeft") walk(-1);
}

// ---------------- walking between frescoes ----------------
function walk(step) {
  if (busy || !DB) return;
  goTo(((current - 1 + step + 28) % 28) + 1);
}

function goTo(n) {
  current = n;
  picker.selected(String(n));
  panel = { label: "", words: "", sources: "", thinking: false, error: false };
  lantern.tx = 0.5;
  lantern.ty = 0.5;
  lantern.tr = 0.22;
  loadPhoto(DB.scene[n - 1]);
}

function whereInChurch(s) {
  const wall = s.posizione.parete;
  if (wall.startsWith("controfacciata"))
    return "Entrance wall, beside the door · c. 1290–1300";
  const side = wall.startsWith("destra") ? "Right wall" : "Left wall";
  return `${side}, bay ${s.posizione.campata} of 4 from the altar · c. 1290–1300`;
}

// ---------------- photos ----------------
// 1. your own file: photos/scene-01.jpg … photos/scene-28.jpg (most reliable, works offline)
// 2. the file named in assisi.json, on Wikimedia Commons
// 3. a search on Wikimedia Commons
const COMMONS = "https://commons.wikimedia.org/w/api.php";
const pad = (n) => String(n).padStart(2, "0");

// loadImage as a promise, so we can "await" it (works in p5 1.x and 2.x)
function getImage(url) {
  return new Promise((ok, fail) => {
    let done = false;
    const once = (f) => (v) => {
      if (!done) {
        done = true;
        f(v);
      }
    };
    const r = loadImage(url, once(ok), once(fail));
    if (r && typeof r.then === "function") r.then(once(ok), once(fail));
  });
}
const getJSON = (url) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  });

async function loadPhoto(s) {
  const n = s.numero;
  photo = null;
  setCredit("Lighting the lantern…", "");
  const found = await findPhoto(s);
  if (current !== n) return; // the visitor already walked on
  if (!found) {
    setCredit("", "");
    return;
  }
  photo = found.img;
  setCredit(found.credit, found.page);
}

async function findPhoto(s) {
  try {
    return {
      img: await getImage(`photos/scene-${pad(s.numero)}.jpg`),
      credit: "Photo: local file",
      page: "",
    };
  } catch (e) {
    /* no local photo: try Wikimedia Commons */
  }

  try {
    let data = await getJSON(
      commonsUrl({ titles: "File:" + s.foto.commons_file }),
    );
    let page = data.query && data.query.pages && data.query.pages[0];
    if (!page || page.missing || !page.imageinfo) {
      data = await getJSON(
        commonsUrl({
          generator: "search",
          gsrnamespace: "6",
          gsrlimit: "10",
          gsrsearch: `"Legend of St Francis" ${s.titolo_en}`,
        }),
      );
      const pages = ((data.query && data.query.pages) || []).sort(
        (a, b) => (a.index || 0) - (b.index || 0),
      );
      page =
        pages.find((p) => p.title.includes(`-${pad(s.numero)}-`)) ||
        pages.find((p) => /\.jpe?g$/i.test(p.title));
    }
    const info = page && page.imageinfo && page.imageinfo[0];
    if (!info) return null;
    const meta = info.extmetadata || {};
    const credit = [
      plain(meta.Artist && meta.Artist.value) || "Wikimedia Commons",
      plain(meta.LicenseShortName && meta.LicenseShortName.value),
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      img: await getImage(info.thumburl || info.url),
      credit: "Photo: " + credit,
      page: info.descriptionurl || "",
    };
  } catch (e) {
    console.warn("No photo for scene", s.numero, e);
    return null;
  }
}

function commonsUrl(params) {
  const all = {
    action: "query",
    format: "json",
    formatversion: "2",
    origin: "*",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "1400",
    iiextmetadatafilter: "Artist|LicenseShortName",
    ...params,
  };
  return COMMONS + "?" + new URLSearchParams(all).toString();
}

// Commons gives the author as HTML: keep only the text
function plain(html) {
  return new DOMParser()
    .parseFromString(String(html || ""), "text/html")
    .body.textContent.replace(/\s+/g, " ")
    .trim();
}

function setCredit(label, url) {
  creditLink.html("");
  creditLink.elt.textContent = label + (url ? " · source" : "");
  creditLink.attribute("href", url && url.startsWith("https://") ? url : "#");
}

// ---------------- the friar: prompts ----------------
function intro(s) {
  return `You are Brother Leo, a Franciscan friar. It is night in the Upper Basilica of Saint Francis in Assisi, Italy, and you are showing a visitor the frescoes by lantern light.
You are standing in front of scene ${s.numero} of 28 in the Legend of Saint Francis: "${s.titolo_en}".

Here are notes about this fresco, written in Italian by art historians. Use ONLY these notes. Never invent facts that are not in them.`;
}

function promptStory(s) {
  return `${intro(s)}
Story: ${s.episodio}
Written source: Bonaventure, Legenda Maior (${s.fonti_testuali.join(", ")})

Tell the visitor the story shown in this fresco, in English, in 3 short sentences, as if you were speaking aloud.
No lists, no titles, no Italian.`;
}

function promptDetail(s, question) {
  const done = seen[s.numero] || [];
  return `${intro(s)}
Story: ${s.episodio}
Details you can show:
${s.dettagli.map((d, i) => `${i + 1}. ${d.nome} (where in the fresco: ${d.dove}): ${d.descrizione}`).join("\n")}

${question ? `The visitor asks: "${question}"` : `The visitor says: "Show me something I have not noticed yet."`}
${done.length && !question ? `You already showed details ${done.map((i) => i + 1).join(", ")}. Choose a different one.` : ""}
Choose the ONE detail that fits best and point your lantern at it. If the notes do not answer the question, say so honestly and show the closest detail.

Reply in exactly this format and nothing else:
DETAIL: <a number from 1 to ${s.dettagli.length}>
WHERE: <one of: top-left, top, top-right, left, center, right, bottom-left, bottom, bottom-right>
SAY: <2 or 3 short sentences in English. Start by telling the visitor where to look.>`;
}

function promptContext(c, question) {
  return `You are Brother Leo, a Franciscan friar guiding a visitor at night through the Upper Basilica of Saint Francis in Assisi, Italy.
Here is a note written in Italian by historians. Use ONLY this note. Never invent facts.
${c.titolo}: ${c.testo}

The visitor asks: "${question}"
Answer in English, in 2 or 3 short sentences, as if speaking aloud. If the note does not answer, say you do not know.`;
}

// ---------------- the friar: checking the answer before using it ----------------
// Models don't always listen (small ones listen less).
function cleanText(t) {
  return String(t || "")
    .replace(/\*\*|__|#+ /g, "")
    .replace(/\r/g, "")
    .trim();
}

function readDetailAnswer(answer, s) {
  const t = cleanText(answer);
  const k = s.dettagli.length;

  // DETAIL must be a real detail number, otherwise: the first one not shown yet
  const d = t.match(/DETAIL\s*[:：]?\s*(\d+)/i);
  let index = d ? Number(d[1]) - 1 : -1;
  const formatOk = !!d && /SAY\s*[:：]/i.test(t);
  if (!(index >= 0 && index < k)) index = firstUnseen(s);

  // WHERE: trust the archive when it is clear, then the model (only the 9 allowed words), then the center
  const w = t.match(/WHERE\s*[:：]?\s*([a-z-]+)/i);
  const modelWhere =
    w && REGIONS[w[1].toLowerCase()] ? w[1].toLowerCase() : null;
  const where =
    regionFromArchive(s.dettagli[index].dove) || modelWhere || "center";

  // SAY: the words. If the label is missing, keep the text without the other lines
  const sayMatch = t.match(/SAY\s*[:：]\s*([\s\S]+)/i);
  let spoken = sayMatch
    ? sayMatch[1]
    : t.replace(/^(DETAIL|WHERE)\s*[:：]?.*$/gim, "");
  spoken =
    spoken.trim() || "The friar raises the lantern and points, without a word.";
  return { index, where, words: spoken, formatOk };
}

// the Italian "dove" ("in alto a destra", "sfondo"…) → one of the 9 regions
function regionFromArchive(dove) {
  const d = normalise(dove);
  const row = /\balto\b|sfondo|cielo|sopra/.test(d)
    ? "top"
    : /basso|primo piano|terra/.test(d)
      ? "bottom"
      : "";
  const col = /destra/.test(d) ? "right" : /sinistra/.test(d) ? "left" : "";
  if (!row && !col) return /centro|centrale/.test(d) ? "center" : null;
  return [row, col].filter(Boolean).join("-");
}

function firstUnseen(s) {
  const done = seen[s.numero] || [];
  const i = s.dettagli.findIndex((_, j) => !done.includes(j));
  return i === -1 ? floor(random(s.dettagli.length)) : i;
}

// ---------------- finding the right fresco for a question (code, not the model) ----------------
const normalise = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ");
const STOP = new Set(
  "the a an of in on at to is are was were be it its this that these those what where who why how when which do does did can could you your me my i and or with for from about there here show tell scene fresco painting picture saint st francis".split(
    " ",
  ),
);
const words = (s) =>
  normalise(s)
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
const stem = (w) => w.replace(/(ies|es|s|ing|ed)$/, "");

function scoreText(question, keywords) {
  const kw = words(keywords).map(stem);
  return words(question)
    .map(stem)
    .filter((w) => kw.some((k) => k === w || (w.length > 4 && k.startsWith(w))))
    .length;
}

function bestScene(question) {
  return DB.scene
    .map((s) => ({
      s,
      score: scoreText(question, `${s.titolo_en} ${s.keywords_en}`),
    }))
    .sort((a, b) => b.score - a.score)[0];
}

function bestContext(question) {
  return DB.contesto
    .map((c) => ({ c, score: scoreText(question, c.keywords_en || "") }))
    .sort((a, b) => b.score - a.score)[0];
}

// ---------------- buttons ----------------
async function tellStory() {
  if (!DB || !ready()) return;
  const s = DB.scene[current - 1];
  aimLantern("center", 1.3, 15000); // the whole fresco lights up
  await speak(promptStory(s), (answer) => {
    panel.label = "The story";
    panel.words = cleanText(answer) || "The friar is silent for a moment.";
    panel.sources = sourceNames(s.dettagli.flatMap((d) => d.fonti));
  });
}

async function showDetail(question) {
  if (!DB || !ready()) return;
  const s = DB.scene[current - 1];
  await speak(promptDetail(s, question), (answer) => {
    const a = readDetailAnswer(answer, s);
    console.log(
      "Model said:",
      answer,
      "→ detail",
      a.index + 1,
      "at",
      a.where,
      a.formatOk ? "(format ok)" : "(format wrong, used fallback)",
    );
    aimLantern(a.where, 0.26, 9000);
    rememberDetail(s.numero, a.index);
    panel.label = `Detail ${a.index + 1} of ${s.dettagli.length}`;
    panel.words = a.words;
    panel.sources = sourceNames(s.dettagli[a.index].fonti);
  });
}

async function askQuestion() {
  if (!DB) return;
  const question = questionInput.value().trim();
  if (!question || !ready()) return;
  questionInput.value("");
  const here = DB.scene[current - 1];
  const hereScore = scoreText(
    question,
    `${here.titolo_en} ${here.keywords_en}`,
  );
  const best = bestScene(question);
  const ctx = bestContext(question);

  // a general question (the tomb, who painted it…) that is not about a fresco
  if (ctx.score > 0 && ctx.score >= best.score && hereScore === 0) {
    await speak(promptContext(ctx.c, question), (answer) => {
      panel.label = "About the basilica";
      panel.words = cleanText(answer) || "The friar shrugs: he does not know.";
      panel.sources = sourceNames(ctx.c.fonti);
    });
    return;
  }
  // about another fresco: walk there first
  if (best.score >= 1 && best.score > hereScore) goTo(best.s.numero);
  await showDetail(question);
}

// one call to the model; the controls are disabled while it thinks
async function speak(prompt, onAnswer) {
  busy = true;
  setControls(false);
  panel = { label: "", words: "", sources: "", thinking: true, error: false };
  try {
    const answer = await chat(prompt);
    panel.thinking = false;
    onAnswer(answer);
  } catch (e) {
    panel = {
      label: "",
      words: "The model did not answer: " + (e.message || e),
      sources: "",
      thinking: false,
      error: true,
    };
  } finally {
    busy = false;
    setControls(true);
  }
}

function ready() {
  if (busy) return false;
  if (typeof window.chat !== "function") {
    panel = {
      label: "",
      words:
        "chat() is missing. In index.html keep one of openrouter.js, ollama.js or webllm.js (with WebLLM, wait until it has loaded).",
      sources: "",
      thinking: false,
      error: true,
    };
    return false;
  }
  return true;
}

function setControls(on) {
  for (const el of [
    prevButton,
    nextButton,
    picker,
    storyButton,
    detailButton,
    askButton,
  ]) {
    if (on) el.removeAttribute("disabled");
    else el.attribute("disabled", "");
  }
}

function sourceNames(keys) {
  return [...new Set(keys)]
    .map((k) => DB.meta.bibliografia[k] && DB.meta.bibliografia[k].rif)
    .filter(Boolean)
    .join("; ");
}

function rememberDetail(n, i) {
  seen[n] = [...new Set([...(seen[n] || []), i])];
  try {
    localStorage.setItem("assisi-seen", JSON.stringify(seen));
  } catch (e) {}
}
