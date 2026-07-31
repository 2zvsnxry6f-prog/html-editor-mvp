export class InteractionGuard {
  constructor({ root, selector }) {
    this.root = root;
    this.selector = selector;
    this.enabled = false;
    this.onClick = this.onClick.bind(this);
    this.onSubmit = this.onSubmit.bind(this);
  }

  enable() {
    if (this.enabled) return;
    this.enabled = true;
    this.root.addEventListener('click', this.onClick, true);
    this.root.addEventListener('submit', this.onSubmit, true);
  }

  disable() {
    this.enabled = false;
    this.root.removeEventListener('click', this.onClick, true);
    this.root.removeEventListener('submit', this.onSubmit, true);
  }

  onClick(event) {
    const component = event.target.closest?.(this.selector);
    if (!component || component.hasAttribute('data-editor-text-editing')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  onSubmit(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
