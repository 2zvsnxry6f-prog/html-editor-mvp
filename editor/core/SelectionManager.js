export class SelectionManager {
  constructor({ root, components, events }) {
    this.root = root;
    this.components = components;
    this.events = events;
    this.active = null;
    this.selected = new Map();
    this.enabled = false;
    this.onPointerDown = this.onPointerDown.bind(this);
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.root.addEventListener('pointerdown', this.onPointerDown);
  }

  disable() {
    this.enabled = false;
    this.root.removeEventListener('pointerdown', this.onPointerDown);
    this.clear();
  }

  onPointerDown(event) {
    if (event.button !== 0) return;
    const model = this.components.fromElement(event.target);
    if (!model || !model.editable) {
      if (!event.shiftKey) this.clear();
      return;
    }
    if (!event.shiftKey && this.selected.size > 1 && this.selected.has(model.id)) {
      this.active = model;
      this.notify();
      return;
    }
    this.select(model, { additive: event.shiftKey });
  }

  select(model, { additive = false } = {}) {
    if (!model) return;
    if (!additive) this.clearAttributes();
    if (additive && this.selected.has(model.id)) {
      model.element.removeAttribute('data-editor-selected');
      this.selected.delete(model.id);
      this.active = this.all().at(-1) ?? null;
    } else {
      this.selected.set(model.id, model);
      model.element.setAttribute('data-editor-selected', 'true');
      this.active = model;
    }
    this.notify();
  }

  selectMany(models, { additive = false } = {}) {
    if (!additive) this.clearAttributes();
    models.forEach((model) => {
      if (!model?.editable) return;
      this.selected.set(model.id, model);
      model.element.setAttribute('data-editor-selected', 'true');
    });
    this.active = this.all().at(-1) ?? null;
    this.notify();
  }

  all() {
    return [...this.selected.values()];
  }

  clearAttributes() {
    this.selected.forEach((model) => model.element.removeAttribute('data-editor-selected'));
    this.selected.clear();
    this.active = null;
  }

  clear() {
    if (!this.selected.size && !this.active) return;
    this.clearAttributes();
    this.notify();
  }

  notify() {
    const group = this.all();
    this.events.emit('selection:change', this.active);
    this.events.emit('selection:group', group);
  }
}
