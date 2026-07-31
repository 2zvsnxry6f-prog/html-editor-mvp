export class AlignmentManager {
  constructor({ selection, history, events }) {
    Object.assign(this, { selection, history, events });
    events.on('action:align', (mode) => this.align(mode));
    events.on('action:distribute', (axis) => this.distribute(axis));
  }

  align(mode) {
    const models = this.selection.all();
    if (models.length < 2) return;
    const items = models.map((model) => ({ model, rect: model.element.getBoundingClientRect(), ...this.position(model) }));
    const bounds = this.bounds(items.map((item) => item.rect));
    const after = items.map((item) => {
      let dx = 0;
      let dy = 0;
      if (mode === 'left') dx = bounds.left - item.rect.left;
      if (mode === 'center') dx = (bounds.left + bounds.right) / 2 - (item.rect.left + item.rect.right) / 2;
      if (mode === 'right') dx = bounds.right - item.rect.right;
      if (mode === 'top') dy = bounds.top - item.rect.top;
      if (mode === 'middle') dy = (bounds.top + bounds.bottom) / 2 - (item.rect.top + item.rect.bottom) / 2;
      if (mode === 'bottom') dy = bounds.bottom - item.rect.bottom;
      return { model: item.model, x: item.x + dx, y: item.y + dy };
    });
    this.commit(items, after, '对齐多个组件');
  }

  distribute(axis) {
    const models = this.selection.all();
    if (models.length < 3) return;
    const horizontal = axis === 'horizontal';
    const items = models.map((model) => ({ model, rect: model.element.getBoundingClientRect(), ...this.position(model) }))
      .sort((a, b) => horizontal ? a.rect.left - b.rect.left : a.rect.top - b.rect.top);
    const start = horizontal ? items[0].rect.left : items[0].rect.top;
    const end = horizontal ? items.at(-1).rect.right : items.at(-1).rect.bottom;
    const total = items.reduce((sum, item) => sum + (horizontal ? item.rect.width : item.rect.height), 0);
    const gap = (end - start - total) / (items.length - 1);
    let cursor = start;
    const after = items.map((item) => {
      const current = horizontal ? item.rect.left : item.rect.top;
      const result = { model: item.model, x: item.x, y: item.y };
      if (horizontal) result.x += cursor - current;
      else result.y += cursor - current;
      cursor += (horizontal ? item.rect.width : item.rect.height) + gap;
      return result;
    });
    this.commit(items, after, horizontal ? '水平等距分布' : '垂直等距分布');
  }

  commit(beforeItems, after, label) {
    const before = beforeItems.map(({ model, x, y }) => ({ model, x, y }));
    const apply = (states) => {
      states.forEach(({ model, x, y }) => {
        model.element.dataset.editorX = x;
        model.element.dataset.editorY = y;
        model.element.style.setProperty('--editor-x', `${x}px`);
        model.element.style.setProperty('--editor-y', `${y}px`);
      });
      this.events.emit('selection:refresh');
    };
    this.history.execute({ label, execute: () => apply(after), undo: () => apply(before) });
  }

  position(model) {
    return { x: Number(model.element.dataset.editorX || 0), y: Number(model.element.dataset.editorY || 0) };
  }

  bounds(rects) {
    return {
      left: Math.min(...rects.map((rect) => rect.left)), top: Math.min(...rects.map((rect) => rect.top)),
      right: Math.max(...rects.map((rect) => rect.right)), bottom: Math.max(...rects.map((rect) => rect.bottom)),
    };
  }
}
