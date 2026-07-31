export class SelectionBox {
  constructor({ events }) {
    this.element = document.createElement('div');
    this.element.className = 'editor-selection-box';
    this.element.dataset.editorUi = 'selection-box';
    this.element.innerHTML = `<span class="editor-selection-label"></span>
      <button type="button" class="editor-rotate-handle" data-handle="rotate" title="旋转" aria-label="旋转">&#8635;</button>
      ${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((direction) => `<i data-handle="${direction}"></i>`).join('')}`;
    document.body.append(this.element);
    this.active = null;
    this.observer = new ResizeObserver(() => this.refresh());
    events.on('selection:group', (models) => this.set(models));
    events.on('selection:refresh', () => this.refresh());
    this.onViewportChange = () => this.refresh();
    window.addEventListener('resize', this.onViewportChange);
    window.addEventListener('scroll', this.onViewportChange, true);
  }

  set(models = []) {
    this.observer.disconnect();
    this.models = models;
    this.active = models.at(-1) ?? null;
    this.element.hidden = !models.length;
    this.element.dataset.multiple = String(models.length > 1);
    if (models.length) {
      models.forEach((model) => this.observer.observe(model.element));
      const typeNames = { text: '文字', image: '图片', button: '按钮', card: '卡片', container: '容器', shape: '形状' };
      this.element.querySelector('.editor-selection-label').textContent = models.length > 1
        ? `已选择 ${models.length} 个组件`
        : `${typeNames[this.active.type] ?? this.active.type} / ${this.active.id}`;
      this.refresh();
    }
  }

  refresh() {
    const models = (this.models ?? []).filter((model) => model.element.isConnected);
    if (!models.length) return this.set([]);
    const rects = models.map((model) => model.element.getBoundingClientRect());
    const rect = {
      left: Math.min(...rects.map((item) => item.left)),
      top: Math.min(...rects.map((item) => item.top)),
      right: Math.max(...rects.map((item) => item.right)),
      bottom: Math.max(...rects.map((item) => item.bottom)),
    };
    Object.assign(this.element.style, {
      left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.right - rect.left}px`, height: `${rect.bottom - rect.top}px`,
    });
  }

  destroy() {
    this.observer.disconnect();
    window.removeEventListener('resize', this.onViewportChange);
    window.removeEventListener('scroll', this.onViewportChange, true);
    this.element.remove();
  }
}
