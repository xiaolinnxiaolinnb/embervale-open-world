// Keyboard and mouse state. One-shot actions are queued so a tap between
// animation frames is never lost.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.dragging = false;
    this.lookDelta = 0;
    this.pitchDelta = 0;
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("pointerdown", (event) => {
      this.dragging = true;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (!this.dragging) return;
      this.lookDelta += (event.clientX - this.lastX) * 0.005;
      this.pitchDelta += (event.clientY - this.lastY) * 0.002;
      this.lastX = event.clientX;
      this.lastY = event.clientY;
    });
    const stop = () => { this.dragging = false; };
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    canvas.addEventListener("wheel", (event) => {
      this.zoomDelta = (this.zoomDelta || 0) + Math.sign(event.deltaY);
    }, { passive: true });
  }

  down(...keys) { return keys.some((key) => this.keys.has(key)); }
  tapped(key) { return this.pressed.has(key); }
  endFrame() { this.pressed.clear(); this.lookDelta = 0; this.pitchDelta = 0; this.zoomDelta = 0; }
}
