const resizeDirections = new Set(['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']);

export class GeometryManager {
  constructor({ selection, selectionBox, history, events, gridSize = 1 }) {
    Object.assign(this, { selection, selectionBox, history, events, gridSize });
    this.enabled = false;
    this.operation = null;
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.selectionBox.element.addEventListener('pointerdown', this.onPointerDown);
  }

  disable() {
    this.enabled = false;
    this.selectionBox.element.removeEventListener('pointerdown', this.onPointerDown);
    this.cancel();
  }

  onPointerDown(event) {
    const handle = event.target.closest('[data-handle]')?.dataset.handle;
    const model = this.selection.active;
    if (!handle || !model || this.selection.all().length !== 1 || event.button !== 0) return;
    const element = model.element;
    const computed = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const state = this.capture(element);
    this.operation = {
      handle,
      model,
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      width: parseFloat(computed.width) || rect.width,
      height: parseFloat(computed.height) || rect.height,
      centerX: rect.left + rect.width / 2,
      centerY: rect.top + rect.height / 2,
      startAngle: Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * 180 / Math.PI,
      state,
    };
    element.setAttribute('data-editor-resizing', 'true');
    event.target.setPointerCapture?.(event.pointerId);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp, { once: true });
    event.preventDefault();
    event.stopPropagation();
  }

  onPointerMove(event) {
    const operation = this.operation;
    if (!operation || event.pointerId !== operation.pointerId) return;
    if (operation.handle === 'rotate') this.rotate(event);
    else if (resizeDirections.has(operation.handle)) this.resize(event);
    this.events.emit('selection:refresh');
  }

  resize(event) {
    const operation = this.operation;
    const { element } = operation.model;
    const direction = operation.handle;
    let dx = event.clientX - operation.clientX;
    let dy = event.clientY - operation.clientY;
    let width = operation.width;
    let height = operation.height;
    let x = operation.state.x;
    let y = operation.state.y;

    if (direction.includes('e')) width = operation.width + dx;
    if (direction.includes('w')) { width = operation.width - dx; x = operation.state.x + dx; }
    if (direction.includes('s')) height = operation.height + dy;
    if (direction.includes('n')) { height = operation.height - dy; y = operation.state.y + dy; }

    if (event.shiftKey && direction.length === 2) {
      const ratio = operation.width / operation.height;
      if (Math.abs(dx) > Math.abs(dy)) height = width / ratio;
      else width = height * ratio;
    }

    width = Math.max(20, this.snap(width));
    height = Math.max(20, this.snap(height));
    if (direction.includes('w') && width === 20) x = operation.state.x + operation.width - 20;
    if (direction.includes('n') && height === 20) y = operation.state.y + operation.height - 20;
    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
    this.applyPosition(element, this.snap(x), this.snap(y));
  }

  rotate(event) {
    const operation = this.operation;
    const angle = Math.atan2(event.clientY - operation.centerY, event.clientX - operation.centerX) * 180 / Math.PI;
    let rotation = operation.state.rotation + angle - operation.startAngle;
    if (event.shiftKey) rotation = Math.round(rotation / 15) * 15;
    operation.model.element.style.rotate = `${Math.round(rotation * 10) / 10}deg`;
  }

  onPointerUp(event) {
    const operation = this.operation;
    if (!operation || event.pointerId !== operation.pointerId) return;
    const element = operation.model.element;
    element.removeAttribute('data-editor-resizing');
    const before = operation.state;
    const after = this.capture(element);
    const label = operation.handle === 'rotate' ? '旋转组件' : '调整组件尺寸';
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      this.history.record({
        label,
        execute: () => this.apply(element, after),
        undo: () => this.apply(element, before),
      });
    }
    this.cancel();
  }

  nudge(dx, dy) {
    const models = this.selection.all();
    if (!models.length) return;
    const before = models.map((model) => ({ model, state: this.capture(model.element) }));
    const after = before.map(({ model, state }) => ({ model, state: { ...state, x: state.x + dx, y: state.y + dy } }));
    const apply = (items) => items.forEach(({ model, state }) => this.apply(model.element, state));
    this.history.execute({
      label: models.length > 1 ? '微调多个组件' : '微调位置',
      execute: () => apply(after),
      undo: () => apply(before),
    });
  }

  capture(element) {
    const rotation = parseFloat(element.style.rotate || getComputedStyle(element).rotate) || 0;
    return {
      width: element.style.width,
      height: element.style.height,
      x: Number(element.dataset.editorX || 0),
      y: Number(element.dataset.editorY || 0),
      rotation,
    };
  }

  apply(element, state) {
    element.style.width = state.width;
    element.style.height = state.height;
    element.style.rotate = state.rotation ? `${state.rotation}deg` : '';
    this.applyPosition(element, state.x, state.y);
    this.events.emit('selection:refresh');
  }

  applyPosition(element, x, y) {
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
    this.operation = null;
  }
}
