export class TextEditor {
  constructor({ root, components, selection, history, events }) {
    Object.assign(this, { root, components, selection, history, events });
    this.active = null;
    this.before = '';
    this.onDoubleClick = this.onDoubleClick.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onBlur = this.onBlur.bind(this);
  }

  enable() {
    this.root.addEventListener('dblclick', this.onDoubleClick);
  }

  disable() {
    this.root.removeEventListener('dblclick', this.onDoubleClick);
    this.finish();
  }

  onDoubleClick(event) {
    const model = this.components.fromElement(event.target);
    if (!model || !['text', 'button'].includes(model.type)) return;
    this.active = model.element;
    this.before = this.active.innerHTML;
    this.active.contentEditable = 'true';
    this.active.setAttribute('data-editor-text-editing', 'true');
    this.active.addEventListener('keydown', this.onKeyDown);
    this.active.addEventListener('blur', this.onBlur, { once: true });
    this.active.focus();
    event.stopPropagation();
  }

  onKeyDown(event) {
    if (event.key === 'Escape') {
      this.active.innerHTML = this.before;
      this.finish();
    }
  }

  onBlur() {
    if (!this.active) return;
    const element = this.active;
    const before = this.before;
    const after = element.innerHTML;
    this.finish();
    if (before !== after) {
      this.history.record({
        label: '编辑文字',
        execute: () => { element.innerHTML = after; },
        undo: () => { element.innerHTML = before; },
      });
    }
  }

  finish() {
    if (!this.active) return;
    this.active.removeEventListener('keydown', this.onKeyDown);
    this.active.removeAttribute('contenteditable');
    this.active.removeAttribute('data-editor-text-editing');
    this.active = null;
  }
}
