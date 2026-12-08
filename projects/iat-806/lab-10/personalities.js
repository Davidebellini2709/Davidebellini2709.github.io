// IAT 806 · Lab 10 starter · personalities.js
// ------------------------------------------------------------
// Everything that makes brave and timid creatures DIFFERENT
// lives in this file. The Creature class doesn't know which
// personality it has. It just asks it: "how do I chase?"
//
// To add a new personality you only touch THIS file:
//   1. write a class that extends Personality
//   2. add it to the list in randomPersonality()
//
// index.html loads this file BEFORE sketch.js.
// ------------------------------------------------------------

// what every personality has: a colour, a chase() and a flee()
class Personality {
  constructor(color, fleeSpeed) {
    this.color = color;
    this.fleeSpeed = fleeSpeed;
  }

  // every personality writes its own chase()
  chase(creature, target) {}

  // run straight away from the target.
  // A personality can use this one, or write its own flee().
  flee(creature, target) {
    let angle = atan2(creature.y - target.y, creature.x - target.x);
    creature.x += cos(angle) * this.fleeSpeed;
    creature.y += sin(angle) * this.fleeSpeed;
  }
}

class Brave extends Personality {
  constructor() {
    // VISUAL (colour chosen by Claude): dark blood red, a demon of the keep. Flees slowly.
    super([165, 20, 40], 2);
  }

  // comes at you fast
  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.05);
    creature.y = lerp(creature.y, target.y, 0.05);
  }
}

class Timid extends Personality {
  constructor() {
    // VISUAL (colour chosen by Claude): frozen ice white, a winter ghost. Flees fast.
    super([185, 215, 240], 5);
  }

  // comes at you slowly
  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.015);
    creature.y = lerp(creature.y, target.y, 0.015);
  }
}

// IDEA 3 · NEW PERSONALITY: Teleporter (a pale green wraith).
// When it chases, it floats toward the target at a medium speed.
// When it gets scared it doesn't run: it vanishes and reappears in a
// random spot on the canvas. It writes its own flee(), so the one in
// Personality is replaced. fleeSpeed is 0 because it never runs.
class Teleporter extends Personality {
  constructor() {
    super([80, 190, 140], 0); // VISUAL (colour by Claude): ghostly green
  }

  // floats toward you, between brave and timid
  chase(creature, target) {
    creature.x = lerp(creature.x, target.x, 0.03);
    creature.y = lerp(creature.y, target.y, 0.03);
  }

  // jumps to a random place instead of running away
  flee(creature, target) {
    creature.x = random(width);
    creature.y = random(height);
  }
}

// the only place that lists every personality
function randomPersonality() {
  // IDEA 3 · NEW PERSONALITY: Teleporter added to the list, so some
  // creatures are born as teleporters.
  return random([new Brave(), new Timid(), new Teleporter()]);
}
