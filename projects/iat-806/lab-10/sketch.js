// IAT 806 · Lab 10 starter
// ------------------------------------------------------------
// The creature sketch from class. Creatures wander around, chase
// their target when it comes close, and run away when you click
// near them.
//
// The three places you can change it:
//
//   1. STATES   → the STATES list, the switch in update(), and show()
//   2. TARGET   → draw() decides what the creatures react to
//   3. PERSONALITIES → personalities.js. How each kind of creature
//                     chases, flees, and what colour it is.
//
// My version: ghosts and demons in a dark castle dungeon in winter.
//   - new state: "dizzy"
//   - new personality: "Teleporter", in personalities.js
//   - The pixel-art look (sprites, castle, snow, chains, skulls,
//     cross, scanlines) was drawn all by Claude (AI), not by me and I didn't go into it.
//     Those parts are marked VISUAL.
// ------------------------------------------------------------

// every state a creature can be in
const STATES = {
  wandering: "wandering",
  chasing: "chasing",
  fleeing: "fleeing",
  // "dizzy": After running away, a creature is
  // dizzy for a moment and stumbles around before it wanders again.
  dizzy: "dizzy",
};

let creatures = [];
let enemy;

let music;

function setup() {
  let canvas = createCanvas(600, 400);
  canvas.parent("sketch-holder"); // put the canvas inside <div id="sketch-holder">

  // VISUAL (by Claude): hide the normal pointer, a cross is drawn instead
  noCursor();

  // EXTRA: load the music and make it repeat forever
  music = new Audio("music.mp3");
  music.loop = true;
  music.volume = 0.5;

  enemy = new Ball();
  for (let i = 0; i < 20; i++) {
    creatures.push(
      new Creature(random(width), random(height), randomPersonality()),
    );
  }
}

function draw() {
  // VISUAL (by Claude): winter castle background instead of background(240),
  // with a layer of snow behind the creatures
  drawCastle();
  drawSnow(false);

  // what do the creatures react to? Pick one:
  let target = { x: mouseX, y: mouseY }; // the mouse
  // let target = { x: enemy.x, y: enemy.y }; // the red ball

  for (let c of creatures) {
    c.update(target);
    c.show(target);
  }

  // the red ball. Uncomment to see it.
  // enemy.move();
  // enemy.show();

  // VISUAL (by Claude): snow in front of the creatures, a golden cross
  // where the mouse is, old CRT lines, and pixel-style text
  drawSnow(true);
  drawCross(mouseX, mouseY);
  drawScanlines();

  noStroke();
  fill(0, 180);
  rect(0, height - 24, width, 24);
  fill(200, 40, 40);
  textFont("monospace");
  textSize(12);
  text("MOVE THE MOUSE NEAR THEM - CLICK TO SCARE THEM", 10, height - 10);
}

function mousePressed() {
  // EXTRA: browsers don't let a page play sound on its own,
  // so the music starts the first time you click
  if (music.paused) {
    music.play();
  }

  for (let c of creatures) {
    if (dist(c.x, c.y, mouseX, mouseY) < 150) {
      c.state = STATES.fleeing;
    }
  }
}

class Creature {
  constructor(x, y, personality) {
    this.x = x;
    this.y = y;
    this.personality = personality; // a Brave, a Timid, ... from personalities.js
    this.state = STATES.wandering;
    // how many frames of dizziness are left
    this.dizzyTime = 0;
  }

  update(target) {
    let d = dist(this.x, this.y, target.x, target.y);

    switch (this.state) {
      case STATES.wandering:
        this.wander();
        if (d < 100) {
          this.state = STATES.chasing;
        }
        break;

      case STATES.chasing:
        this.personality.chase(this, target); // ask the personality
        if (d > 150) {
          this.state = STATES.wandering;
        }
        break;

      case STATES.fleeing:
        this.personality.flee(this, target); // ask the personality
        // the way IN to dizzy. When it's far enough
        // away, it doesn't go back to wandering yet: it gets dizzy first.
        if (d > 200) {
          this.state = STATES.dizzy;
          this.dizzyTime = 90; // about 1.5 seconds at 60 fps
        }
        break;

      //  while dizzy it stumbles around in small
      // wobbly circles. The timer counts down, and when it reaches 0
      // (the way OUT) the creature goes back to wandering.
      case STATES.dizzy:
        this.x += cos(frameCount * 0.3) * 2 + random(-1, 1);
        this.y += sin(frameCount * 0.3) * 2 + random(-1, 1);
        this.dizzyTime--;
        if (this.dizzyTime <= 0) {
          this.state = STATES.wandering;
        }
        break;
    }

    // stay on the canvas
    this.x = constrain(this.x, 15, width - 15);
    this.y = constrain(this.y, 15, height - 15);
  }

  // jitter around
  wander() {
    this.x += random(-2, 2);
    this.y += random(-2, 2);
  }

  // VISUAL (all by Claude): the creature is a pixel-art ghost/demon instead
  // of a circle. Same logic as before: the body uses the personality's
  // colour, and turns "scared blue" while it's fleeing.
  show(target) {
    let col = this.personality.color;
    if (this.state === STATES.fleeing) {
      col = [35, 40, 170];
    }
    drawSprite(this.x, this.y, col);

    // the eyes look at the target
    let angle = atan2(target.y - this.y, target.x - this.x);

    // IDEA 1 · ADD A STATE: the new look for dizzy. The eyes roll around
    // instead of looking at the target, and little stars spin over its head.
    if (this.state === STATES.dizzy) {
      angle = frameCount * 0.4;
      drawStars(this.x, this.y);
    }

    drawEyes(this.x, this.y, angle);
  }
}

// a red ball that jitters around on its own
class Ball {
  constructor() {
    this.x = width / 2;
    this.y = height / 2;
  }

  move() {
    this.x += random(-5, 5);
    this.y += random(-5, 5);
    this.x = constrain(this.x, 0, width);
    this.y = constrain(this.y, 0, height);
  }

  show() {
    noStroke();
    fill("red");
    circle(this.x, this.y, 25);
  }
}

// ============================================================
// VISUAL · PIXEL ART
// Everything below this line was drawn by Claude (AI), not by me.
// It only changes how things LOOK, not how the creatures behave.
// ============================================================

const PX = 3; // size of one "pixel" of the sprite

// the spectre sprite: 12 x 13.
//   "X" = body, "o" = frost on the body, "k" = dark (the jagged mouth),
//   "." = empty. Two frames, so the torn bottom of the robe flutters.
const SPRITE_TOP = [
  ".o........o.",
  ".XX......XX.",
  "..XooooooX..",
  ".XooXXXXXXX.",
  "XoXXXXXXXXXX",
  "XoXXXXXXXXXX",
  "XXXXXXXXXXXX",
  "XXkXkXXkXkXX",
  "XXXkXkkXkXXX",
  "XXXXXXXXXXXX",
  "XXXXXXXXXXXX",
];
const SPRITE_A = SPRITE_TOP.concat([".XX.XXX.XX.X", ".X...X...X.."]);
const SPRITE_B = SPRITE_TOP.concat(["X.XX.XXX.XX.", "..X...X...X."]);

// draw the body, centred on (cx, cy), a bit see-through like a ghost
function drawSprite(cx, cy, col) {
  let frame = floor(frameCount / 10) % 2 === 0 ? SPRITE_A : SPRITE_B;
  let left = round(cx - 6 * PX);
  let top = round(cy - 7 * PX);

  // the frost colour is the body colour mixed with icy white
  let frost = [
    lerp(col[0], 225, 0.55),
    lerp(col[1], 240, 0.55),
    lerp(col[2], 255, 0.55),
  ];

  noStroke();
  for (let r = 0; r < frame.length; r++) {
    for (let c = 0; c < frame[r].length; c++) {
      let p = frame[r][c];
      if (p === "X") fill(col[0], col[1], col[2], 225);
      else if (p === "o") fill(frost[0], frost[1], frost[2], 235);
      else if (p === "k") fill(10, 5, 15, 235);
      else continue;
      rect(left + c * PX, top + r * PX, PX, PX);
    }
  }
}

// two black eye holes with a glowing red pupil that moves
// toward the angle (right/left, up/down)
function drawEyes(cx, cy, angle) {
  let left = round(cx - 6 * PX);
  let top = round(cy - 7 * PX);
  let dx = cos(angle) > 0 ? 1 : 0;
  let dy = sin(angle) > 0 ? 1 : 0;

  noStroke();
  for (let eyeCol of [2, 8]) {
    fill(0);
    rect(left + eyeCol * PX, top + 4 * PX, 2 * PX, 2 * PX);
    fill(255, 40, 30);
    rect(left + (eyeCol + dx) * PX, top + (4 + dy) * PX, PX, PX);
  }
}

// three yellow pixels spinning above the head
function drawStars(cx, cy) {
  noStroke();
  fill(255, 220, 60);
  for (let i = 0; i < 3; i++) {
    let a = frameCount * 0.15 + (i * TWO_PI) / 3;
    rect(round(cx + cos(a) * 14), round(cy - 28 + sin(a) * 4), PX, PX);
  }
}

// ---------- the castle background ----------
// It never moves, so it's drawn once into an image and reused every frame.
let castleLayer;

function drawCastle() {
  if (!castleLayer) {
    castleLayer = buildCastle();
  }
  image(castleLayer, 0, 0);
}

function buildCastle() {
  let g = createGraphics(width, height);
  g.noStroke();

  // cold night sky: dark navy at the top, frozen purple near the horizon,
  // with a checker pattern between the bands like old 16-bit games
  let bands = 10;
  let bandH = 28;
  for (let i = 0; i < bands; i++) {
    let c = lerpColor(color(6, 6, 20), color(48, 40, 78), i / (bands - 1));
    g.fill(c);
    g.rect(0, i * bandH, width, bandH);
    if (i > 0) {
      for (let x = 0; x < width; x += 4) {
        g.rect(x, i * bandH - 2, 2, 2);
      }
    }
  }

  // tiny stars
  g.fill(200, 210, 255);
  for (let i = 0; i < 40; i++) {
    g.rect(floor(random(width / 2)) * 2, floor(random(70)) * 2, 2, 2);
  }

  // big pale moon with a blue glow, made of square pixels
  let mx = 470;
  let my = 85;
  for (let x = -54; x <= 54; x += 3) {
    for (let y = -54; y <= 54; y += 3) {
      let d = sqrt(x * x + y * y);
      if (d < 36) g.fill(215, 225, 235);
      else if (d < 44) g.fill(120, 140, 200, 50);
      else if (d < 54) g.fill(100, 110, 190, 25);
      else continue;
      g.rect(mx + x, my + y, 3, 3);
    }
  }
  g.fill(175, 185, 205); // craters
  g.rect(mx - 15, my - 9, 9, 9);
  g.rect(mx + 9, my + 6, 12, 6);
  g.rect(mx - 3, my + 15, 6, 6);

  // the castle far away: a dark wall with battlements and towers
  let castleCol = color(20, 16, 38);
  g.fill(castleCol);
  g.rect(0, 250, width, 150);
  for (let x = 0; x < width; x += 16) {
    g.rect(x, 242, 9, 8);
  }
  let towers = [
    [30, 34, 120],
    [150, 26, 90],
    [235, 46, 175],
    [365, 30, 110],
    [520, 38, 140],
  ]; // [x, width, height above the wall]
  for (let t of towers) {
    drawTower(g, t[0], t[1], t[2], castleCol);
  }

  // cold fog at the foot of the castle
  for (let i = 0; i < 6; i++) {
    g.fill(150, 160, 210, 14);
    g.rect(0, 280 + i * 8, width, 30);
  }

  // the dungeon ceiling at the top, with icicles hanging down
  g.fill(30, 28, 45);
  g.rect(0, 0, width, 12);
  g.fill(45, 42, 62);
  for (let x = 0; x < width; x += 24) {
    g.rect(x + 1, 1, 22, 9);
  }
  for (let x = 6; x < width; x += 15) {
    let len = floor(random(2, 9)) * 3;
    g.fill(190, 220, 245, 210);
    g.rect(x, 12, 6, len);
    g.rect(x + 2, 12 + len, 2, 6);
  }

  // two rusty chains hanging from the ceiling, one with a skull at the end
  drawChain(g, 60, 12, 130);
  drawSkull(g, 54, 142);
  drawChain(g, 575, 12, 80);

  // the dungeon floor: stone bricks with snow piled on top
  let rows = 4;
  for (let i = 0; i < rows; i++) {
    let y = height - (rows - i) * 15;
    let offset = i % 2 === 0 ? 0 : 15;
    for (let x = -offset; x < width; x += 30) {
      g.fill(42, 44, 62);
      g.rect(x + 1, y + 1, 28, 13);
      g.fill(58, 62, 84);
      g.rect(x + 1, y + 1, 28, 2); // lighter edge
    }
  }
  g.fill(215, 228, 245);
  for (let x = 0; x < width; x += 6) {
    let h = 3 + floor(noise(x * 0.05) * 4) * 3; // bumpy snow line
    g.rect(x, height - 60 - h, 6, h + 2);
  }

  // skulls stuck in the floor wall
  drawSkull(g, 140, 362);
  drawSkull(g, 410, 377);

  return g;
}

// one castle tower with a pointed roof covered in snow
function drawTower(g, x, w, h, col) {
  let top = 250 - h;
  g.fill(col);
  g.rect(x, top, w, h);

  // pointed roof, made of steps that get narrower
  let steps = floor(w / 6);
  for (let i = 0; i < steps; i++) {
    let sw = w + 6 - i * 6;
    let sx = x + w / 2 - sw / 2;
    let sy = top - (i + 1) * 6;
    g.fill(col);
    g.rect(sx, sy, sw, 6);
    g.fill(200, 215, 240); // snow on each step
    g.rect(sx, sy, sw, 2);
  }

  // two small windows, one warm and one cold
  g.fill(230, 140, 60, 180);
  g.rect(x + w / 2 - 2, top + 20, 4, 8);
  g.fill(120, 160, 230, 140);
  g.rect(x + w / 2 - 2, top + 50, 4, 8);
}

// a chain of iron links going down from (x, y)
function drawChain(g, x, y, len) {
  for (let i = 0; i < len; i += 8) {
    g.fill(75, 65, 70);
    if ((i / 8) % 2 === 0) {
      g.rect(x - 3, y + i, 6, 8);
      g.fill(20, 15, 25);
      g.rect(x - 1, y + i + 2, 2, 4);
    } else {
      g.rect(x - 1, y + i, 2, 8);
    }
  }
}

// a small pixel skull, top-left corner at (x, y)
function drawSkull(g, x, y) {
  let s = [".XXXXX.", "XXXXXXX", "X..X..X", "XXXXXXX", ".XX.XX.", ".X.X.X."];
  for (let r = 0; r < s.length; r++) {
    for (let c = 0; c < s[r].length; c++) {
      if (s[r][c] === "X") g.fill(215, 205, 180);
      else g.fill(15, 8, 15);
      if (s[r][c] === "." && (r === 0 || r >= 4) && (c === 0 || c === 6)) {
        continue; // keep the corners empty
      }
      g.rect(x + c * 2, y + r * 2, 2, 2);
    }
  }
}

// ---------- falling snow ----------
let snow = [];

function drawSnow(front) {
  // make the snowflakes the first time
  if (snow.length === 0) {
    for (let i = 0; i < 140; i++) {
      snow.push({
        x: random(width),
        y: random(height),
        size: random() < 0.3 ? 3 : 2, // big flakes go in front
        speed: random(0.4, 1.4),
        phase: random(TWO_PI),
      });
    }
  }

  noStroke();
  for (let f of snow) {
    // small flakes are drawn behind the creatures, big ones in front
    if ((f.size === 3) !== front) continue;

    f.y += f.speed;
    f.x += sin(frameCount * 0.02 + f.phase) * 0.5;
    if (f.y > height) {
      f.y = -3;
      f.x = random(width);
    }

    fill(225, 235, 255, f.size === 3 ? 230 : 150);
    rect(round(f.x), round(f.y), f.size, f.size);
  }
}

// a small golden cross that follows the mouse
function drawCross(x, y) {
  noStroke();
  fill(230, 190, 90);
  rect(round(x) - 2, round(y) - 10, 4, 20);
  rect(round(x) - 7, round(y) - 5, 14, 4);
}

// thin dark lines across the screen, like an old CRT monitor
function drawScanlines() {
  stroke(0, 50);
  strokeWeight(1);
  for (let y = 0; y < height; y += 3) {
    line(0, y, width, y);
  }
}
