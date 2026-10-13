const COLS = 6;
const ROWS = 4;
const SIZE = 200;

let images = [];
let slots = [];
let dragging = -1;

async function setup() {
  createCanvas(COLS * SIZE, ROWS * SIZE).parent("sketch-holder");

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      images.push(await loadImage("Lucania/pezzo_r" + r + "_c" + c + ".png"));
    }
  }

  shuffleSlots();
}

function draw() {
  background(30);

  if (images.length < COLS * ROWS) {
    return;
  }

  for (let k = 0; k < slots.length; k++) {
    let x = (k % COLS) * SIZE;
    let y = floor(k / COLS) * SIZE;

    if (k !== dragging) {
      image(images[slots[k]], x, y);
    } else {
      noStroke();
      fill(60);
      rect(x, y, SIZE, SIZE);
    }
  }

  stroke(0, 80);
  for (let c = 1; c < COLS; c++) {
    line(c * SIZE, 0, c * SIZE, height);
  }
  for (let r = 1; r < ROWS; r++) {
    line(0, r * SIZE, width, r * SIZE);
  }

  if (dragging >= 0) {
    image(images[slots[dragging]], mouseX - SIZE / 2, mouseY - SIZE / 2);
  }

  if (isSolved()) {
    noStroke();
    fill(255);
    textSize(48);
    textAlign(CENTER, CENTER);
    text("Completato!", width / 2, height / 2);
  }
}

function cellAt(mx, my) {
  let col = floor(mx / SIZE);
  let row = floor(my / SIZE);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) {
    return -1;
  }
  return row * COLS + col;
}

function shuffleSlots() {
  slots = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    slots.push(i);
  }
  for (let i = slots.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    let temp = slots[i];
    slots[i] = slots[j];
    slots[j] = temp;
  }
}

function isSolved() {
  for (let k = 0; k < slots.length; k++) {
    if (slots[k] !== k) {
      return false;
    }
  }
  return true;
}

function mousePressed() {
  dragging = cellAt(mouseX, mouseY);
}

function mouseReleased() {
  if (dragging >= 0) {
    let target = cellAt(mouseX, mouseY);
    if (target >= 0) {
      let temp = slots[dragging];
      slots[dragging] = slots[target];
      slots[target] = temp;
    }
  }
  dragging = -1;
}

function keyPressed() {
  if (key === "r" || key === "R") {
    shuffleSlots();
  }
}
