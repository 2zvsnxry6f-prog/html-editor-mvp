export class DragManager {
  constructor({ root, components, selection, history, events, dragTypes, gridSize = 1 }) {
    Object.assign(this, { root, components, selection, history, events, dragTypes, gridSize });
    this.enabled = false;
    this.drag = null;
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
    const model = this.selection.active;
    if (!model || !model.element.contains(event.target)) return;
    if (!this.dragTypes.includes(model.type) || event.target.isContentEditable || event.button !== 0 || event.shiftKey) return;
    const models = this.selection.all();
    const rects = models.map((item) => item.element.getBoundingClientRect());
    const groupRect = {
      left: Math.min(...rects.map((rect) => rect.left)), top: Math.min(...rects.map((rect) => rect.top)),
      right: Math.max(...rects.map((rect) => rect.right)), bottom: Math.max(...rects.map((rect) => rect.bottom)),
    };
    this.drag = {
      models,
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      groupRect,
      states: models.map((item) => ({ model: item, x: Number(item.element.dataset.editorX || 0), y: Number(item.element.dataset.editorY || 0) })),
      targets: this.snapTargets(models),
    };
    models.forEach((item) => item.element.setAttribute('data-editor-dragging', 'true'));
    model.element.setPointerCapture?.(event.pointerId);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp, { once: true });
    event.preventDefault();
  }

  onPointerMove(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    let dx = this.snap(event.clientX - this.drag.clientX);
    let dy = this.snap(event.clientY - this.drag.clientY);
    const snapped = this.smartSnap(dx, dy);
    dx = snapped.dx;
    dy = snapped.dy;
    this.drag.states.forEach(({ model, x, y }) => this.apply(model.element, x + dx, y + dy));
    this.events.emit('guides:show', snapped.guides);
    this.events.emit('measurements:show', this.measurements(dx, dy));
    this.events.emit('selection:refresh');
  }

  onPointerUp(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    const before = this.drag.states.map(({ model, x, y }) => ({ model, x, y }));
    const after = this.drag.states.map(({ model }) => ({ model, x: Number(model.element.dataset.editorX || 0), y: Number(model.element.dataset.editorY || 0) }));
    this.drag.models.forEach((item) => item.element.removeAttribute('data-editor-dragging'));
    if (before.some((state, index) => state.x !== after[index].x || state.y !== after[index].y)) {
      this.history.record({
        label: before.length > 1 ? '移动多个组件' : '移动组件',
        execute: () => this.applyStates(after),
        undo: () => this.applyStates(before),
      });
    }
    this.cancel();
  }

  snapTargets(selected) {
    const selectedIds = new Set(selected.map((model) => model.id));
    const x = [];
    const y = [];
    const rects = [];
    this.components.all().filter((model) => !selectedIds.has(model.id) && !model.hidden && !selected.some((item) => item.element.contains(model.element) || model.element.contains(item.element))).forEach((model) => {
      const rect = model.element.getBoundingClientRect();
      x.push(rect.left, rect.left + rect.width / 2, rect.right);
      y.push(rect.top, rect.top + rect.height / 2, rect.bottom);
      if (rect.width && rect.height) rects.push(rect);
    });
    return { x, y, rects };
  }

  measurements(dx, dy) {
    const source = this.drag.groupRect;
    const moving = { left: source.left + dx, right: source.right + dx, top: source.top + dy, bottom: source.bottom + dy };
    const result = [];
    const maxDistance = 320;
    const verticalOverlap = (rect) => Math.min(moving.bottom, rect.bottom) - Math.max(moving.top, rect.top);
    const horizontalOverlap = (rect) => Math.min(moving.right, rect.right) - Math.max(moving.left, rect.left);
    const addNearest = (candidates, axis, start, end, cross) => {
      if (!candidates.length) return;
      const item = candidates.sort((a, b) => a.gap - b.gap)[0];
      if (item.gap <= 0 || item.gap > maxDistance) return;
      result.push({ axis, start: start(item.rect), end: end(item.rect), cross: cross(item.rect), value: Math.round(item.gap) });
    };
    addNearest(this.drag.targets.rects.filter((rect) => rect.right <= moving.left && verticalOverlap(rect) > 0).map((rect) => ({ rect, gap: moving.left - rect.right })), 'x', (rect) => rect.right, () => moving.left, (rect) => (Math.max(moving.top, rect.top) + Math.min(moving.bottom, rect.bottom)) / 2);
    addNearest(this.drag.targets.rects.filter((rect) => rect.left >= moving.right && verticalOverlap(rect) > 0).map((rect) => ({ rect, gap: rect.left - moving.right })), 'x', () => moving.right, (rect) => rect.left, (rect) => (Math.max(moving.top, rect.top) + Math.min(moving.bottom, rect.bottom)) / 2);
    addNearest(this.drag.targets.rects.filter((rect) => rect.bottom <= moving.top && horizontalOverlap(rect) > 0).map((rect) => ({ rect, gap: moving.top - rect.bottom })), 'y', (rect) => rect.bottom, () => moving.top, (rect) => (Math.max(moving.left, rect.left) + Math.min(moving.right, rect.right)) / 2);
    addNearest(this.drag.targets.rects.filter((rect) => rect.top >= moving.bottom && horizontalOverlap(rect) > 0).map((rect) => ({ rect, gap: rect.top - moving.bottom })), 'y', () => moving.bottom, (rect) => rect.top, (rect) => (Math.max(moving.left, rect.left) + Math.min(moving.right, rect.right)) / 2);
    return result;
  }

  smartSnap(dx, dy) {
    const tolerance = 5;
    const rect = this.drag.groupRect;
    const movingX = [rect.left + dx, (rect.left + rect.right) / 2 + dx, rect.right + dx];
    const movingY = [rect.top + dy, (rect.top + rect.bottom) / 2 + dy, rect.bottom + dy];
    const bestX = this.closest(movingX, this.drag.targets.x, tolerance);
    const bestY = this.closest(movingY, this.drag.targets.y, tolerance);
    return {
      dx: dx + (bestX?.delta ?? 0), dy: dy + (bestY?.delta ?? 0),
      guides: { x: bestX?.target ?? null, y: bestY?.target ?? null },
    };
  }

  closest(moving, targets, tolerance) {
    let best = null;
    moving.forEach((point) => targets.forEach((target) => {
      const delta = target - point;
      if (Math.abs(delta) <= tolerance && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, target };
    }));
    return best;
  }

  applyStates(states) {
    states.forEach(({ model, x, y }) => this.apply(model.element, x, y));
    this.events.emit('selection:refresh');
  }

  apply(element, x, y) {
    element.dataset.editorX = x;
    element.dataset.editorY = y;
    element.style.setProperty('--editor-x', `${x}px`);
    element.style.setProperty('--editor-y', `${y}px`);
  }

  snap(value) {
    return Math.round(value / this.gridSize) * this.gridSize;
  }

  cancel() {
    window.removeEventListener('pointermove', this.onPointerMove);
    this.events.emit('guides:hide');
    this.events.emit('measurements:hide');
    this.drag = null;
  }
}
