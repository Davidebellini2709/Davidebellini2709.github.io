// CANOPY — handtrack.js
// Optional: close your hand to hold time. Press G to switch it on, G again to switch it off.
//
//   The webcam watches the hand (either hand). The more it closes, the more everything slows down:
//   the walk, the fog, the light, the animals, and the music, which drops in pitch like a record slowed
//   by hand, gets muffled and fades. With a closed fist everything stands still, for as long as you keep it
//   closed. Open the hand, or take it out of the picture, and everything starts again from where it was.
//   Head tracking (key C) keeps working while time is held: you can look around the frozen forest.
//
//   How closed the hand is: for each finger, the distance from the wrist to the fingertip compared with
//   the distance from the wrist to the knuckle (about 1.9 with an open hand, about 1 with a fist).
//   Needs camera.js (the shared webcam and MediaPipe).

const HandTrack = {
  on: false, busy: false, lm: null, last: 0, lost: 99, closed: 0, target: 0,
  open: 1.8, fist: 1.1,                                          // finger ratios for an open hand and a fist
  MODEL: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',

  async toggle() {
    if (this.on) { this.on = false; Cam.close('hand'); Cam.say('hand off', 1500); return; }
    if (this.busy) return;
    this.on = true; this.busy = true;
    try {
      if (!this.lm) { Cam.say('loading hand tracking…'); this.lm = await Cam.tracker('HandLandmarker', this.MODEL, { numHands: 2 }); }
      Cam.say('starting the camera…');
      await Cam.open('hand');
      if (!this.on) { Cam.close('hand'); return; }
      Cam.say('hand tracking on: close your hand to hold time', 3500);
    } catch (e) {
      console.warn('Canopy hand tracking:', e);
      Cam.say((this.lm ? 'camera not available' : 'hand tracking could not load') + ' (' + (e.name || 'error') + ')', 5000);
      this.on = false; Cam.close('hand');
    } finally { this.busy = false; }
  },

  // how closed one hand is, 0 (open) .. 1 (fist)
  closure(L) {
    const d = (a, b) => Math.hypot((a.x - b.x) * 1.33, a.y - b.y, (a.z - b.z) * 1.33);   // 4:3 camera
    let s = 0;
    for (const [k, tip] of [[5, 8], [9, 12], [13, 16], [17, 20]]) s += d(L[0], L[tip]) / (d(L[0], L[k]) || 1);
    return U.clamp((this.open - s / 4) / (this.open - this.fist));
  },

  // called every frame by the engine (with the real frame time, not the held one): sets Canopy.hold
  update(dt) {
    if (this.on && this.lm && Cam.ready()) {
      const now = performance.now();
      if (now - this.last > 50) {                                // about 20 readings a second
        this.last = now;
        let hands = null;
        try { hands = this.lm.detectForVideo(Cam.video, now).landmarks; } catch (e) { }
        if (hands && hands.length) {
          this.closed = Math.max(...hands.map(h => this.closure(h)));
          this.lost = 0;
        } else this.lost++;
      }
    } else this.lost = 99;
    // a relaxed, half-open hand does nothing; from there the hold follows how closed it is
    this.target = this.lost < 4 ? U.sstep(0.25, 0.85, this.closed) : 0;
    const h = Canopy.hold;
    Canopy.hold = U.lerp(h, this.target, (this.target > h ? 0.12 : 0.08) * dt);
    if (Canopy.hold < 0.002) Canopy.hold = 0;
  },

  badge(ctx, x, y) {                                             // a small ring that fills as the hand closes
    const seen = this.lost < 4;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = seen ? 'rgba(255,196,120,0.45)' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(x, y, 6, 0, U.TAU); ctx.stroke();
    if (Canopy.hold > 0.01) {
      ctx.fillStyle = 'rgba(255,196,120,0.8)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 6, -Math.PI / 2, -Math.PI / 2 + U.TAU * Canopy.hold); ctx.closePath(); ctx.fill();
    }
  }
};
window.HandTrack = HandTrack;
