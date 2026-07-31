const LEGACY_SCHEMA = 'html-editor-project';
const PROJECT_SCHEMA = 'html-editor-multipage-project';
const WORKSPACE_SCHEMA = 'html-editor-workspace';
const VERSION = 1;

export class ProjectManager {
  constructor({ root, events, options = {} }) {
    Object.assign(this, { root, events, options });
    this.initialCanvasHtml = root.innerHTML;
    this.timer = null;
    this.off = [];
    this.restored = false;
    this.dirty = false;
    this.onBeforeUnload = this.onBeforeUnload.bind(this);
  }

  restore() {
    if (!this.options.autoRestore) return false;
    try {
      const raw = localStorage.getItem(this.options.workspaceKey);
      if (raw) {
        this.workspace = JSON.parse(raw);
        this.validateWorkspace(this.workspace);
      } else {
        this.workspace = this.migrateLegacy() ?? this.createWorkspace();
      }
      this.activePage().canvasHtml = this.sanitizeCanvasHtml(this.activePage().canvasHtml);
      this.root.innerHTML = this.activePage().canvasHtml;
      this.restored = true;
      return true;
    } catch (error) {
      const recovered = this.recoverLatestBackup();
      this.workspace = recovered ?? this.createWorkspace();
      this.activePage().canvasHtml = this.sanitizeCanvasHtml(this.activePage().canvasHtml);
      this.root.innerHTML = this.activePage().canvasHtml;
      this.recoveryStatus = recovered ? 'backup' : 'reset';
      return Boolean(this.recoveryStatus === 'backup');
    }
  }

  connect({ components, selection, history }) {
    Object.assign(this, { components, selection, history });
    this.off.push(this.events.on('history:change', ({ label }) => {
      if (label && this.options.autoSave) this.schedule();
    }));
    this.off.push(this.events.on('action:save-project', () => this.save()));
    this.off.push(this.events.on('action:download-project', () => this.download()));
    this.off.push(this.events.on('action:import-project', (file) => this.import(file)));
    window.addEventListener('beforeunload', this.onBeforeUnload);
    this.persist(false);
    this.notify();
    if (this.restored) this.events.emit('project:restored', this.summary());
    if (this.recoveryStatus === 'backup') this.events.emit('recovery:success', '主存档损坏，已恢复最近有效备份');
    if (this.recoveryStatus === 'reset') this.events.emit('recovery:fallback', '存档和备份均不可用，已创建安全工作区');
  }

  schedule() {
    clearTimeout(this.timer);
    this.dirty = true;
    this.events.emit('project:dirty');
    this.timer = setTimeout(() => this.save(), this.options.debounce ?? 400);
  }

  save() {
    clearTimeout(this.timer);
    try {
      this.activePage().canvasHtml = this.cleanCanvasHtml();
      this.activePage().updatedAt = new Date().toISOString();
      this.persist(false);
      this.dirty = false;
      this.events.emit('project:saved', this.summary());
      this.notify();
      return this.activePage();
    } catch (error) {
      this.events.emit('project:error', '项目保存失败');
      return null;
    }
  }

  createProject(name = this.nextName('项目', this.workspace.projects)) {
    this.save();
    const page = this.newPage('页面 1', '');
    const project = { id: this.id(), name, activePageId: page.id, pages: [page], createdAt: new Date().toISOString() };
    this.workspace.projects.push(project);
    this.workspace.activeProjectId = project.id;
    this.applyActivePage();
    this.persist();
  }

  switchProject(id) {
    if (id === this.workspace.activeProjectId || !this.workspace.projects.some((item) => item.id === id)) return;
    this.save();
    this.workspace.activeProjectId = id;
    this.applyActivePage();
    this.persist();
  }

  renameProject(id, name) {
    const project = this.workspace.projects.find((item) => item.id === id);
    if (!project || !name?.trim()) return;
    project.name = name.trim();
    this.persist();
  }

  deleteProject(id) {
    if (this.workspace.projects.length === 1) return this.events.emit('project:error', '至少保留一个项目');
    const index = this.workspace.projects.findIndex((item) => item.id === id);
    if (index < 0) return;
    this.events.emit('backup:request', '删除项目前自动备份');
    this.workspace.projects.splice(index, 1);
    if (id === this.workspace.activeProjectId) {
      this.workspace.activeProjectId = this.workspace.projects[Math.max(0, index - 1)].id;
      this.applyActivePage();
    }
    this.persist();
  }

  createPage(name = this.nextName('页面', this.activeProject().pages)) {
    this.save();
    const page = this.newPage(name, '');
    const project = this.activeProject();
    project.pages.push(page);
    project.activePageId = page.id;
    this.applyActivePage();
    this.persist();
  }

  duplicatePage(id = this.activePage().id) {
    this.save();
    const project = this.activeProject();
    const source = project.pages.find((item) => item.id === id);
    if (!source) return;
    const page = this.newPage(`${source.name} 副本`, source.canvasHtml);
    project.pages.splice(project.pages.indexOf(source) + 1, 0, page);
    project.activePageId = page.id;
    this.applyActivePage();
    this.persist();
  }

  switchPage(id) {
    const project = this.activeProject();
    if (id === project.activePageId || !project.pages.some((item) => item.id === id)) return;
    this.save();
    project.activePageId = id;
    this.applyActivePage();
    this.persist();
  }

  renamePage(id, name) {
    const page = this.activeProject().pages.find((item) => item.id === id);
    if (!page || !name?.trim()) return;
    page.name = name.trim();
    this.persist();
  }

  deletePage(id) {
    const project = this.activeProject();
    if (project.pages.length === 1) return this.events.emit('project:error', '至少保留一个页面');
    const index = project.pages.findIndex((item) => item.id === id);
    if (index < 0) return;
    this.events.emit('backup:request', '删除页面前自动备份');
    project.pages.splice(index, 1);
    if (id === project.activePageId) {
      project.activePageId = project.pages[Math.max(0, index - 1)].id;
      this.applyActivePage();
    }
    this.persist();
  }

  download() {
    this.save();
    const project = structuredClone(this.activeProject());
    const payload = { schema: PROJECT_SCHEMA, version: VERSION, editorVersion: '1.5.3', exportedAt: new Date().toISOString(), project };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${this.slug(project.name)}.editor.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
    this.events.emit('project:downloaded', this.summary());
  }

  async import(file) {
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      let project;
      if (payload.schema === PROJECT_SCHEMA && payload.version === VERSION) project = payload.project;
      else if (payload.schema === LEGACY_SCHEMA && typeof payload.canvasHtml === 'string') {
        const page = this.newPage('页面 1', payload.canvasHtml);
        project = { id: this.id(), name: payload.page?.title || '导入项目', activePageId: page.id, pages: [page], createdAt: new Date().toISOString() };
      } else throw new Error('Invalid project');
      project.id = this.id();
      project.pages.forEach((page) => { page.id = this.id(); });
      project.activePageId = project.pages[0].id;
      this.workspace.projects.push(project);
      this.workspace.activeProjectId = project.id;
      this.applyActivePage();
      this.persist();
      this.events.emit('project:imported', this.summary());
    } catch (error) {
      this.events.emit('project:error', '项目文件无效');
    }
  }

  applyActivePage() {
    this.selection?.clear();
    this.activePage().canvasHtml = this.sanitizeCanvasHtml(this.activePage().canvasHtml);
    this.root.innerHTML = this.activePage().canvasHtml;
    this.components?.scan();
    this.history?.clear();
    this.events.emit('selection:refresh');
  }

  activeProject() {
    return this.workspace.projects.find((item) => item.id === this.workspace.activeProjectId) ?? this.workspace.projects[0];
  }

  activePage() {
    const project = this.activeProject();
    return project.pages.find((item) => item.id === project.activePageId) ?? project.pages[0];
  }

  summary() {
    return { workspace: this.workspace, project: this.activeProject(), page: this.activePage() };
  }

  captureWorkspace() {
    this.activePage().canvasHtml = this.cleanCanvasHtml();
    this.activePage().updatedAt = new Date().toISOString();
    return structuredClone(this.workspace);
  }

  replaceWorkspace(workspace) {
    this.validateWorkspace(workspace);
    this.workspace = structuredClone(workspace);
    this.applyActivePage();
    this.persist();
    this.events.emit('project:saved', this.summary());
  }

  notify() {
    this.events.emit('workspace:change', this.summary());
  }

  persist(notify = true) {
    localStorage.setItem(this.options.workspaceKey, JSON.stringify(this.workspace));
    if (notify) this.notify();
  }

  createWorkspace() {
    const page = this.newPage('页面 1', this.initialCanvasHtml);
    const project = { id: this.id(), name: document.title || '未命名项目', activePageId: page.id, pages: [page], createdAt: new Date().toISOString() };
    return { schema: WORKSPACE_SCHEMA, version: VERSION, activeProjectId: project.id, projects: [project] };
  }

  migrateLegacy() {
    const raw = localStorage.getItem(this.options.storageKey);
    if (!raw) return null;
    const legacy = JSON.parse(raw);
    if (legacy.schema !== LEGACY_SCHEMA || typeof legacy.canvasHtml !== 'string') return null;
    const page = this.newPage('页面 1', legacy.canvasHtml);
    const project = { id: this.id(), name: legacy.page?.title || document.title, activePageId: page.id, pages: [page], createdAt: legacy.savedAt };
    return { schema: WORKSPACE_SCHEMA, version: VERSION, activeProjectId: project.id, projects: [project] };
  }

  validateWorkspace(workspace) {
    if (workspace?.schema !== WORKSPACE_SCHEMA || workspace.version !== VERSION || !workspace.projects?.length) throw new Error('Invalid workspace');
    workspace.projects.forEach((project) => {
      if (!project.id || !project.pages?.length || project.pages.some((page) => typeof page.canvasHtml !== 'string')) throw new Error('Invalid project');
    });
  }

  recoverLatestBackup() {
    try {
      const backups = JSON.parse(localStorage.getItem(this.options.backupKey) || '[]');
      for (const backup of backups) {
        try {
          this.validateWorkspace(backup.workspace);
          return structuredClone(backup.workspace);
        } catch (error) {
          // Continue until the newest valid snapshot is found.
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  newPage(name, canvasHtml) {
    const now = new Date().toISOString();
    return { id: this.id(), name, canvasHtml, createdAt: now, updatedAt: now };
  }

  cleanCanvasHtml() {
    const canvas = this.root.cloneNode(true);
    canvas.querySelectorAll('[data-editor-selected], [data-editor-dragging], [data-editor-text-editing], [data-editor-resizing], [contenteditable]').forEach((element) => {
      ['data-editor-selected', 'data-editor-dragging', 'data-editor-text-editing', 'data-editor-resizing', 'contenteditable'].forEach((attribute) => element.removeAttribute(attribute));
    });
    canvas.querySelectorAll('[data-editor-type="text"]').forEach((element) => element.style.removeProperty('background-color'));
    return canvas.innerHTML;
  }

  sanitizeCanvasHtml(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    template.content.querySelectorAll('[data-editor-type="text"]').forEach((element) => element.style.removeProperty('background-color'));
    return template.innerHTML;
  }

  nextName(prefix, items) {
    let index = items.length + 1;
    while (items.some((item) => item.name === `${prefix} ${index}`)) index += 1;
    return `${prefix} ${index}`;
  }

  id() {
    return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  slug(value) {
    return value.trim().replace(/\s+/g, '-').replace(/[^\w\u4e00-\u9fa5-]/g, '').toLowerCase() || 'html-editor-project';
  }

  onBeforeUnload() {
    if (this.dirty) this.save();
  }

  destroy() {
    clearTimeout(this.timer);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    this.off.forEach((unsubscribe) => unsubscribe());
  }
}
