export class ImageManager {
  constructor({ selection, history, events }) {
    Object.assign(this, { selection, history, events });
  }

  async replace(file) {
    const model = this.selection.active;
    if (!model || model.type !== 'image' || !file) return;
    const src = await this.read(file);
    const before = model.element.getAttribute('src') || '';
    this.history.execute({
      label: '替换图片',
      execute: () => { model.element.src = src; this.events.emit('selection:refresh'); },
      undo: () => { model.element.src = before; this.events.emit('selection:refresh'); },
    });
  }

  read(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}
