export class ClipboardManager {
  constructor({ components, selection, history, events }) {
    Object.assign(this, { components, selection, history, events });
    this.clipboard = null;
  }

  copy() {
    if (!this.selection.active) return;
    this.clipboard = this.selection.active;
    this.events.emit('status', '组件已复制');
  }

  paste() {
    if (!this.clipboard) return;
    const source = this.components.get(this.clipboard.id) ?? this.clipboard;
    const clone = this.components.clone(source);
    const parent = source.element.parentElement;
    const next = source.element.nextSibling;
    const attach = () => {
      parent.insertBefore(clone, next);
      this.components.scan();
      this.selection.select(this.components.get(clone.dataset.editorId));
    };
    const detach = () => {
      clone.remove();
      this.components.scan();
      this.selection.clear();
    };
    this.history.execute({ label: '粘贴组件', execute: attach, undo: detach });
  }

  duplicate() {
    if (!this.selection.active) return;
    this.clipboard = this.selection.active;
    this.paste();
  }
}
