const cloneValue = (value) => JSON.parse(JSON.stringify(value));

const AUTO_TEXT_SELECTOR = [
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'span', 'strong', 'b', 'small', 'em', 'li', 'label', 'time',
  'blockquote', 'figcaption', 'dt', 'dd', 'th', 'td',
].join(',');

const slugify = (value) => value
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 48);

export class ComponentManager {
  constructor({ root, selector, events }) {
    this.root = root;
    this.selector = selector;
    this.events = events;
    this.components = new Map();
    this.registry = new Map();
  }

  register(type, adapter = {}) {
    this.registry.set(type, adapter);
  }

  scan() {
    this.components.clear();
    this.autoMark();
    this.root.querySelectorAll(this.selector).forEach((element, index) => {
      const type = element.dataset.editorType;
      const id = element.dataset.editorId || `${type}-${index + 1}`;
      element.dataset.editorId = id;
      element.dataset.editorEditable ??= 'true';
      this.components.set(id, this.createModel(element));
    });
    this.events.emit('components:change', this.all());
    return this.all();
  }

  autoMark() {
    const usedIds = new Set(
      [...this.root.querySelectorAll('[data-editor-id]')]
        .map((element) => element.dataset.editorId)
        .filter(Boolean),
    );

    this.root.querySelectorAll('button, a[href]').forEach((element) => {
      this.markElement(element, 'button', usedIds);
    });
    this.root.querySelectorAll('img').forEach((element) => {
      this.markElement(element, 'image', usedIds);
    });
    this.root.querySelectorAll(AUTO_TEXT_SELECTOR).forEach((element) => {
      if (element.dataset.editorType) return;
      if (element.closest('button, a[href]')) return;
      const directText = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent)
        .join('')
        .trim();
      if (directText) this.markElement(element, 'text', usedIds);
    });
  }

  markElement(element, type, usedIds) {
    if (element.dataset.editorType) return;
    element.dataset.editorType = type;
    element.dataset.editorEditable ??= 'true';
    if (element.dataset.editorId) return;

    const parentId = element.parentElement?.closest('[data-editor-id]')?.dataset.editorId;
    const semanticName = element.getAttribute('aria-label')
      || [...element.classList][0]
      || element.tagName.toLowerCase();
    const base = [parentId, slugify(semanticName) || type].filter(Boolean).join('-');
    let id = base;
    let index = 2;
    while (!id || usedIds.has(id)) id = `${base || type}-${index++}`;
    element.dataset.editorId = id;
    usedIds.add(id);
  }

  createModel(element) {
    const style = getComputedStyle(element);
    const definition = this.registry.get(element.dataset.editorType) ?? {};
    const declaredCapabilities = element.dataset.editorCapabilities
      ?.split(',')
      .map((capability) => capability.trim())
      .filter(Boolean);
    return {
      id: element.dataset.editorId,
      type: element.dataset.editorType,
      name: element.dataset.editorName || element.dataset.editorId,
      element,
      locked: element.dataset.editorLocked === 'true',
      hidden: element.dataset.editorHidden === 'true' || element.hidden,
      editable: element.dataset.editorEditable !== 'false' && element.dataset.editorLocked !== 'true',
      capabilities: declaredCapabilities ?? [...(definition.capabilities ?? [])],
      position: {
        x: Number(element.dataset.editorX || 0),
        y: Number(element.dataset.editorY || 0),
      },
      style: {
        opacity: style.opacity,
        transform: style.transform,
      },
      animation: {
        name: style.animationName,
        duration: style.animationDuration,
      },
    };
  }

  get(id) {
    return this.components.get(id);
  }

  fromElement(element) {
    return this.get(element?.closest(this.selector)?.dataset.editorId);
  }

  all() {
    return [...this.components.values()];
  }

  tree() {
    const nodes = new Map(this.all().map((model) => [model.id, { model, children: [] }]));
    const roots = [];
    nodes.forEach((node) => {
      const parentElement = node.model.element.parentElement?.closest(this.selector);
      const parent = parentElement ? nodes.get(parentElement.dataset.editorId) : null;
      if (parent && parent !== node) parent.children.push(node);
      else roots.push(node);
    });
    return roots;
  }

  uniqueId(base) {
    let index = 1;
    let id = `${base}-copy`;
    while (this.root.querySelector(`[data-editor-id="${CSS.escape(id)}"]`)) {
      id = `${base}-copy-${index++}`;
    }
    return id;
  }

  clone(model) {
    const adapter = this.registry.get(model.type);
    const element = adapter?.clone?.(model.element) ?? model.element.cloneNode(true);
    element.dataset.editorId = this.uniqueId(model.id);
    const x = model.position.x + 16;
    const y = model.position.y + 16;
    element.dataset.editorX = x;
    element.dataset.editorY = y;
    element.style.setProperty('--editor-x', `${x}px`);
    element.style.setProperty('--editor-y', `${y}px`);
    return element;
  }

  serialize(model) {
    const adapter = this.registry.get(model.type);
    return adapter?.serialize?.(model.element) ?? cloneValue({
      id: model.id,
      type: model.type,
      html: model.element.outerHTML,
    });
  }
}
