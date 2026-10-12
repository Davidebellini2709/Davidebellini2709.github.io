// MODELLO DI STUDIO: puzzle a scambio su una griglia 6x4
// Idea: ogni cella della griglia contiene sempre UN pezzo,
// quindi i pezzi non si sovrappongono mai.
// Trascini un pezzo, lo lasci su un'altra cella e i due si scambiano.

const COLS = 6; // colonne della griglia
const ROWS = 4; // righe della griglia
const SIZE = 200; // lato di ogni cella in pixel

let images = []; // images[i] = immagine del pezzo numero i (i = riga * COLS + colonna)
let slots = []; // slots[k] = numero del pezzo che sta nella cella k
let dragging = -1; // cella da cui sto trascinando (-1 = non sto trascinando niente)

// In p5 2.x non esiste piu' preload(): si usa una setup() "async"
// e si aspetta (await) che ogni immagine sia caricata.
async function setup() {
  createCanvas(COLS * SIZE, ROWS * SIZE).parent("sketch-holder");

  // Carica i 24 PNG con due cicli annidati.
  // Il nome del file si costruisce unendo testo e numeri.
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      images.push(await loadImage("Lucania/pezzo_r" + r + "_c" + c + ".png"));
    }
  }

  shuffleSlots();
}

function draw() {
  background(30);

  // Se le immagini non sono ancora tutte caricate, non disegnare niente
  if (images.length < COLS * ROWS) {
    return;
  }

  // 1) Disegna ogni cella della griglia
  for (let k = 0; k < slots.length; k++) {
    // Da numero di cella a posizione in pixel:
    // k % COLS = colonna, floor(k / COLS) = riga
    let x = (k % COLS) * SIZE;
    let y = floor(k / COLS) * SIZE;

    if (k !== dragging) {
      image(images[slots[k]], x, y); // cella normale: mostra il suo pezzo
    } else {
      noStroke();
      fill(60);
      rect(x, y, SIZE, SIZE); // cella da cui sto trascinando: resta il "buco"
    }
  }

  // 2) Linee sottili della griglia
  stroke(0, 80);
  for (let c = 1; c < COLS; c++) {
    line(c * SIZE, 0, c * SIZE, height);
  }
  for (let r = 1; r < ROWS; r++) {
    line(0, r * SIZE, width, r * SIZE);
  }

  // 3) Il pezzo trascinato segue il mouse, disegnato sopra a tutto
  if (dragging >= 0) {
    image(images[slots[dragging]], mouseX - SIZE / 2, mouseY - SIZE / 2);
  }

  // 4) Messaggio quando il puzzle e' completo
  if (isSolved()) {
    noStroke();
    fill(255);
    textSize(48);
    textAlign(CENTER, CENTER);
    text("Completato!", width / 2, height / 2);
  }
}

// Dato un punto (mx, my) restituisce il numero della cella,
// oppure -1 se il punto e' fuori dal canvas
function cellAt(mx, my) {
  let col = floor(mx / SIZE);
  let row = floor(my / SIZE);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
    return -1;
  }
  return row * COLS + col;
}

// Mescola i pezzi tra le celle (algoritmo di Fisher-Yates)
function shuffleSlots() {
  slots = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    slots.push(i); // all'inizio: ordine giusto 0,1,2,...
  }
  for (let i = slots.length - 1; i > 0; i--) {
    let j = floor(random(i + 1)); // numero casuale tra 0 e i
    let temp = slots[i]; // scambia slots[i] e slots[j]
    slots[i] = slots[j];
    slots[j] = temp;
  }
}

// Il puzzle e' risolto quando ogni cella k contiene il pezzo k
function isSolved() {
  for (let k = 0; k < slots.length; k++) {
    if (slots[k] !== k) {
      return false;
    }
  }
  return true;
}

function mousePressed() {
  dragging = cellAt(mouseX, mouseY); // ricorda da quale cella parto
}

function mouseReleased() {
  if (dragging >= 0) {
    let target = cellAt(mouseX, mouseY); // su quale cella ho lasciato il mouse?
    if (target >= 0) {
      let temp = slots[dragging]; // scambia i due pezzi
      slots[dragging] = slots[target];
      slots[target] = temp;
    }
  }
  dragging = -1; // ho finito di trascinare
}

function keyPressed() {
  if (key === "r" || key === "R") {
    shuffleSlots();
  }
}
