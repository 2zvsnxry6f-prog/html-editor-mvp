const typeNames = { text: '文', image: '图', button: '按', card: '卡', container: '容', shape: '形' };
const icons = {
  visible: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>',
  hidden: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>',
  locked: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  unlocked: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>',
};

export class LayerPanel {
  constructor({ mount, components, selection, history, events }) {
    Object.assign(this, { components, selection, history, events });
    this.collapsed = new Set();
    this.selected = new Set();
    this.selectingFromPanel = false;
    this.locateFrame = 0;
    this.element = document.createElement('aside');
    this.element.className = 'editor-layer-panel';
    this.element.dataset.editorUi = 'layers';
    mount.append(this.element);
    this.onClick = this.onClick.bind(this);
    this.element.addEventListener('click', this.onClick);
    this.off = [
      events.on('components:change', () => this.render()),
      events.on('selection:group', (models) => this.updateSelection(models)),
      events.on('action:toggle-layers', () => this.togglePanel()),
    ];
    this.render();
  }

  render() {
    const previousTree = this.element.querySelector('.editor-layer-tree');
    const scrollPosition = previousTree
      ? { top: previousTree.scrollTop, left: previousTree.scrollLeft }
      : null;
    const tree = this.components.tree();
    this.element.innerHTML = `<header><span>图层</span><b>${this.components.all().length}</b><button type="button" data-layer-action="close" title="收起图层" aria-label="收起图层">&#10005;</button></header>
      <div class="editor-layer-tree" role="tree">${tree.length ? tree.map((node) => this.renderNode(node, 0)).join('') : '<div class="editor-layer-empty">暂无组件</div>'}</div>`;
    if (scrollPosition) {
      const nextTree = this.element.querySelector('.editor-layer-tree');
      nextTree.scrollTop = scrollPosition.top;
      nextTree.scrollLeft = scrollPosition.left;
    }
  }

  renderNode(node, depth) {
    const { model, children } = node;
    const isCollapsed = this.collapsed.has(model.id);
    const classes = ['editor-layer-row'];
    if (this.selected.has(model.id)) classes.push('is-selected');
    if (model.locked) classes.push('is-locked');
    if (model.hidden) classes.push('is-hidden');
    return `<div class="editor-layer-node" role="treeitem" aria-expanded="${children.length ? !isCollapsed : 'false'}">
      <div class="${classes.join(' ')}" data-layer-id="${this.escape(model.id)}" style="--layer-depth:${depth}">
        <button type="button" class="editor-layer-toggle" data-layer-action="toggle" ${children.length ? '' : 'disabled'} title="展开或收起">${children.length ? (isCollapsed ? '&#9656;' : '&#9662;') : ''}</button>
        <span class="editor-layer-type">${typeNames[model.type] ?? '?'}</span>
        <button type="button" class="editor-layer-name" data-layer-action="select" title="${this.escape(model.id)}">${this.escape(model.name)}</button>
        <button type="button" class="editor-layer-state" data-layer-action="hide" aria-pressed="${model.hidden}" aria-label="${model.hidden ? '显示组件' : '隐藏组件'}" title="${model.hidden ? '显示组件' : '隐藏组件'}">${model.hidden ? icons.hidden : icons.visible}</button>
        <button type="button" class="editor-layer-state" data-layer-action="lock" aria-pressed="${model.locked}" aria-label="${model.locked ? '解锁组件' : '锁定组件'}" title="${model.locked ? '解锁组件' : '锁定组件'}">${model.locked ? icons.locked : icons.unlocked}</button>
      </div>
      ${children.length && !isCollapsed ? `<div role="group">${children.map((child) => this.renderNode(child, depth + 1)).join('')}</div>` : ''}
    </div>`;
  }

  onClick(event) {
    const button = event.target.closest('[data-layer-action]');
    if (!button) return;
    const action = button.dataset.layerAction;
    if (action === 'close') return this.closePanel();
    const row = button.closest('[data-layer-id]');
    const model = this.components.get(row?.dataset.layerId);
    if (!model) return;
    if (action === 'toggle') {
      this.collapsed.has(model.id) ? this.collapsed.delete(model.id) : this.collapsed.add(model.id);
      this.render();
    }
    if (action === 'select' && !model.locked && !model.hidden) {
      this.selectingFromPanel = true;
      this.selection.select(model, { additive: event.shiftKey });
      this.selectingFromPanel = false;
      if (this.isMobile()) this.closePanel();
    }
    if (action === 'lock') this.setState(model, 'locked', !model.locked);
    if (action === 'hide') this.setState(model, 'hidden', !model.hidden);
  }

  setState(model, state, value) {
    const element = model.element;
    const apply = (next) => {
      this.selection.clear();
      if (state === 'locked') {
        if (next) element.dataset.editorLocked = 'true';
        else element.removeAttribute('data-editor-locked');
      } else {
        if (next) {
          element.dataset.editorHidden = 'true';
          element.hidden = true;
        } else {
          element.removeAttribute('data-editor-hidden');
          element.hidden = false;
        }
      }
      this.components.scan();
      this.locate(model.id);
    };
    this.history.execute({
      label: `${value ? (state === 'locked' ? '锁定' : '隐藏') : (state === 'locked' ? '解锁' : '显示')}组件`,
      execute: () => apply(value),
      undo: () => apply(!value),
    });
  }

  updateSelection(models) {
    this.selected = new Set(models.map((model) => model.id));
    const active = models.at(-1);
    if (!active) {
      this.updateSelectedRows();
      return;
    }
    const expanded = this.expandAncestors(active);
    if (expanded) this.render();
    else this.updateSelectedRows();
    if (!this.selectingFromPanel) this.locate(active.id);
  }

  updateSelectedRows() {
    this.element.querySelectorAll('[data-layer-id]').forEach((row) => row.classList.toggle('is-selected', this.selected.has(row.dataset.layerId)));
  }

  expandAncestors(model) {
    let expanded = false;
    let parent = model.element.parentElement?.closest(this.components.selector);
    while (parent) {
      const id = parent.dataset.editorId;
      if (id && this.collapsed.delete(id)) expanded = true;
      parent = parent.parentElement?.closest(this.components.selector);
    }
    return expanded;
  }

  locate(id) {
    cancelAnimationFrame(this.locateFrame);
    this.locateFrame = requestAnimationFrame(() => {
      const row = [...this.element.querySelectorAll('[data-layer-id]')].find((candidate) => candidate.dataset.layerId === id);
      if (!row || document.documentElement.classList.contains('editor-layers-collapsed')) return;
      row.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
  }

  togglePanel() {
    if (this.isMobile()) document.documentElement.classList.toggle('editor-layers-mobile-open');
    else document.documentElement.classList.toggle('editor-layers-collapsed');
  }

  closePanel() {
    if (this.isMobile()) document.documentElement.classList.remove('editor-layers-mobile-open');
    else document.documentElement.classList.add('editor-layers-collapsed');
  }

  isMobile() {
    return matchMedia('(max-width: 760px)').matches;
  }

  escape(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
  }

  destroy() {
    cancelAnimationFrame(this.locateFrame);
    this.off.forEach((unsubscribe) => unsubscribe());
    this.element.removeEventListener('click', this.onClick);
    this.element.remove();
    document.documentElement.classList.remove('editor-layers-collapsed', 'editor-layers-mobile-open');
  }
}
