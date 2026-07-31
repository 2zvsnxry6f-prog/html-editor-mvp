const icon = (content) => `<svg class="editor-toolbar-icon" viewBox="0 0 24 24" aria-hidden="true">${content}</svg>`;
const icons = {
  undo: icon('<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 1 1 0 14h-1"/>'),
  redo: icon('<path d="m15 14 5-5-5-5"/><path d="M20 9h-9a7 7 0 1 0 0 14h1"/>'),
  upload: icon('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>'),
  download: icon('<path d="M12 4v12"/><path d="m17 11-5 5-5-5"/><path d="M5 20h14"/>'),
  copy: icon('<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  delete: icon('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6 18 20H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>'),
  down: icon('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>'),
  up: icon('<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>'),
};
const button = (action, glyph, label) => `<button type="button" data-action="${action}" title="${label}" aria-label="${label}">${glyph}</button>`;

export class Toolbar {
  constructor({ mount, events }) {
    this.events = events;
    this.element = document.createElement('header');
    this.element.className = 'editor-toolbar';
    this.element.dataset.editorUi = 'toolbar';
    this.element.innerHTML = `<div class="editor-brand"><span class="editor-mark">编</span><strong>HTML 编辑器</strong></div>
      <div class="editor-tools" role="toolbar" aria-label="编辑器命令">
        <div class="editor-navigation-tools"><button type="button" class="editor-tool-text" data-action="toggle-layers" title="显示或隐藏图层">图层</button><button type="button" class="editor-tool-text" data-action="toggle-projects" title="项目与页面">项目</button><button type="button" class="editor-tool-text" data-action="toggle-backups" title="备份与恢复">备份</button></div>
        <div>${button('undo', icons.undo, '撤销')}${button('redo', icons.redo, '重做')}</div>
        <div class="editor-project-tools"><button type="button" class="editor-tool-text" data-action="save-project" title="保存项目">保存</button>${button('import-project-picker', icons.upload, '导入项目')}${button('download-project', icons.download, '下载项目 JSON')}</div>
        <div class="editor-source-tools"><button type="button" class="editor-tool-text" data-action="link-source" title="关联 HTML 源文件">关联源码</button><button type="button" class="editor-tool-text" data-action="write-source" title="将当前画布写回源文件" disabled>写回源码</button></div>
        <div>${button('duplicate', icons.copy, '创建副本')}${button('delete', icons.delete, '删除组件')}</div>
        <div>${button('backward', icons.down, '下移一层')}${button('forward', icons.up, '上移一层')}</div>
      </div>
      <div class="editor-toolbar-end"><span class="editor-status" aria-live="polite">就绪</span><button class="editor-preview-button" data-action="preview">预览</button><button class="editor-export-button" data-action="export">导出 HTML</button></div>
      <input type="file" data-project-file accept="application/json,.json" hidden>`;
    mount.append(this.element);
    this.element.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'import-project-picker') {
        this.element.querySelector('[data-project-file]').click();
        return;
      }
      if (action) events.emit(`action:${action}`);
    });
    this.element.querySelector('[data-project-file]').addEventListener('change', (event) => {
      events.emit('action:import-project', event.target.files[0]);
      event.target.value = '';
    });
    events.on('history:change', ({ canUndo, canRedo, label }) => {
      this.element.querySelector('[data-action="undo"]').disabled = !canUndo;
      this.element.querySelector('[data-action="redo"]').disabled = !canRedo;
      this.setStatus(label || '就绪');
    });
    events.on('status', (value) => this.setStatus(value));
    events.on('export:start', () => this.setStatus('正在导出'));
    events.on('export:success', () => this.setStatus('导出完成'));
    events.on('project:dirty', () => this.setStatus('有未保存修改'));
    events.on('project:saved', () => this.setStatus('已保存'));
    events.on('project:restored', () => this.setStatus('已恢复项目'));
    events.on('project:imported', () => this.setStatus('项目已导入'));
    events.on('project:downloaded', () => this.setStatus('项目已下载'));
    events.on('project:error', (message) => this.setStatus(message));
    events.on('source:linked', ({ name }) => {
      this.element.querySelector('[data-action="write-source"]').disabled = false;
      this.setStatus(`已关联 ${name}`);
    });
    events.on('source:bridge-ready', ({ target }) => {
      const linkButton = this.element.querySelector('[data-action="link-source"]');
      linkButton.textContent = `已连接 ${target}`;
      linkButton.title = `已连接 ${target}`;
      linkButton.setAttribute('aria-label', `源码已连接：${target}`);
      linkButton.classList.add('editor-source-connected');
      linkButton.disabled = true;
      this.element.querySelector('[data-action="write-source"]').disabled = false;
      this.setStatus(`已连接 ${target}`);
    });
    events.on('source:writing', () => this.setStatus('正在写回源码'));
    events.on('source:written', ({ name }) => this.setStatus(`已写回 ${name}`));
    events.on('source:unsupported', () => {
      this.element.querySelectorAll('.editor-source-tools button').forEach((item) => { item.disabled = true; });
      this.element.querySelector('[data-action="link-source"]').title = '当前浏览器不支持源码写回';
    });
    events.on('source:error', (message) => this.setStatus(message));
    events.on('backup:created', () => this.setStatus('备份已创建'));
    events.on('backup:restored', () => this.setStatus('备份恢复完成'));
    events.on('backup:removed', () => this.setStatus('备份已删除'));
    events.on('backup:downloaded', () => this.setStatus('完整工作区已下载'));
    events.on('backup:error', (message) => this.setStatus(message));
    events.on('recovery:success', (message) => this.setStatus(message));
    events.on('recovery:fallback', (message) => this.setStatus(message));
  }

  setStatus(value) {
    this.element.querySelector('.editor-status').textContent = String(value);
  }
}
