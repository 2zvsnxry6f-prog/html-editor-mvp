export class MarqueeManager {
  constructor({ root, components, selection, events }) {
    Object.assign(this, { root, components, selection, events });
    this.enabled = false;
    this.drag = null;
    this.box = document.createElement('div');
    this.box.className = 'editor-marquee';
    this.box.dataset.editorUi = 'marquee';
    this.box.hidden = true;
    document.body.append(this.box);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.root.addEventListener('pointerdown', this.onPointerDown);
  }

  disable() {
    this.enabled = false;
    this.root.removeEventListener('pointerdown', this.onPointerDown);
    this.cancel();
  }

  onPointerDown(event) {
    if (event.button !== 0) return;
    const model = this.components.fromElement(event.target);
    const blankContainer = model?.type === 'container' && event.target === model.element;
    if (model && !blankContainer) return;
    this.selection.clear();
    this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    this.box.hidden = false;
    this.render(event.clientX, event.clientY);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp, { once: true });
    event.preventDefault();
  }

  onPointerMove(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    this.render(event.clientX, event.clientY);
  }

  onPointerUp(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const rect = this.rect(event.clientX, event.clientY);
    const candidates = this.components.all().filter((model) => {
      const item = model.element.getBoundingClientRect();
      return item.left >= rect.left && item.right <= rect.right && item.top >= rect.top && item.bottom <= rect.bottom;
    });
    const deepest = candidates.filter((model) => !candidates.some((other) => other !== model && model.element.contains(other.element)));
    this.selection.selectMany(deepest, { additive: event.shiftKey });
    this.cancel();
  }

  rect(x, y) {
    return {
      left: Math.min(this.drag.x, x), top: Math.min(this.drag.y, y),
      right: Math.max(this.drag.x, x), bottom: Math.max(this.drag.y, y),
    };
  }

  render(x, y) {
    const rect = this.rect(x, y);
    Object.assign(this.box.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.right - rect.left}px`, height: `${rect.bottom - rect.top}px` });
  }

  cancel() {
    window.removeEventListener('pointermove', this.onPointerMove);
    this.drag = null;
    this.box.hidden = true;
  }

  destroy() {
    this.disable();
    this.box.remove();
  }
}
