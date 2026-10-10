console.log("nothing important here");

let frames = [];
let numFrames = 7;
let colWidth;
let numcol = 8;
let numrows = 4;
let colors = [];

function preload() {
  for (let i = 1; i <= numFrames; i++) {
    frames.push(loadImage(`dance_frames/punch_${i}.png`));
  }
}

function setup() {
  let canvas = createCanvas(800, 400);
  canvas.parent("sketch-holder");

  console.log("Totale frame caricati:", frames.length);

  for (let i = 0; i < numcol; i++) {
    colors[i] = [];
    for (let j = 0; j < numrows; j++) {
      colors[i][j] = [random(0, 255), 150, 200];
    }
  }

  colWidth = width / numcol;
}

function draw() {
  background(120);

  // Disegna la griglia di rettangoli colorati
  for (let i = 0; i < numcol; i++) {
    for (let j = 0; j < numrows; j++) {
      fill(colors[i][j][0], colors[i][j][1], colors[i][j][2]);
      rect(i * colWidth, j * colWidth, colWidth, colWidth);
    }
  }

  if (frames.length === 0) return;

  // Animazioni a velocità e posizioni diverse
  let imageWidth = 100;
  let imageHeight = 100;

  animate(frames, 1, 100, 100, imageWidth, imageHeight);
  animate(frames, 4, 200, 100, 200);
  animate(frames, 8, 300, 100, 300);
}

function animate(frames, speed, xpostion, ypostion, imageWidth, imageHeight) {
  let index = getFrameindex(speed);
  let currentFrame = frames[index];

  if (!currentFrame || currentFrame.width === 0 || currentFrame.height === 0) {
    return;
  }

  let origWidth = currentFrame.width;
  let origHeight = currentFrame.height;

  fill(0);
  text("origWidth: " + origWidth, 500, 100);
  text("origHeight: " + origHeight, 500, 120);

  if (imageWidth && !imageHeight) {
    let scale = imageWidth / origWidth;
    imageHeight = origHeight * scale;
  }

  image(currentFrame, xpostion, ypostion, imageWidth, imageHeight);
}

function getFrameindex(speed) {
  let slowFrame = Math.floor(frameCount / speed);
  let index = slowFrame % frames.length;
  return index;
}

function keyPressed() {
  if (key === "s" || key === "S") {
    saveGif("character-animation", 2.67);
  }
}
