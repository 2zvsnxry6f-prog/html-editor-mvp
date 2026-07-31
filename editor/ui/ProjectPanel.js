export class ProjectPanel {
  constructor({ mount, project, events }) {
    Object.assign(this, { project, events });
    this.element = document.createElement('aside');
    this.element.className = 'editor-project-panel';
    this.element.dataset.editorUi = 'projects';
    this.element.hidden = true;
    mount.append(this.element);
    this.onClick = this.onClick.bind(this);
    this.element.addEventListener('click', this.onClick);
    this.off = [
      events.on('workspace:change', () => this.render()),
      events.on('action:toggle-projects', () => this.toggle()),
    ];
    this.render();
  }

  render() {
    const { workspace, project, page } = this.project.summary();
    this.element.innerHTML = `<header><div><span>项目与页面</span><b>${this.escape(project.name)} / ${this.escape(page.name)}</b></div><button type="button" data-workspace-action="close" title="关闭" aria-label="关闭">&#10005;</button></header>
      <section><div class="editor-project-heading"><span>项目</span><button type="button" data-workspace-action="new-project">新建项目</button></div>
        <div class="editor-project-list">${workspace.projects.map((item) => this.projectRow(item, project.id)).join('')}</div></section>
      <section><div class="editor-project-heading"><span>页面</span><button type="button" data-workspace-action="new-page">新建页面</button></div>
        <div class="editor-project-list">${project.pages.map((item) => this.pageRow(item, page.id)).join('')}</div></section>`;
  }

  projectRow(project, activeId) {
    return `<div class="editor-project-row ${project.id === activeId ? 'is-active' : ''}" data-project-id="${project.id}"><button type="button" class="editor-project-name" data-workspace-action="switch-project">${this.escape(project.name)}</button><small>${project.pages.length} 页</small><button type="button" data-workspace-action="rename-project" title="重命名">改</button><button type="button" data-workspace-action="delete-project" title="删除">删</button></div>`;
  }

  pageRow(page, activeId) {
    return `<div class="editor-project-row ${page.id === activeId ? 'is-active' : ''}" data-page-id="${page.id}"><button type="button" class="editor-project-name" data-workspace-action="switch-page">${this.escape(page.name)}</button><button type="button" data-workspace-action="duplicate-page" title="复制页面">复</button><button type="button" data-workspace-action="rename-page" title="重命名">改</button><button type="button" data-workspace-action="delete-page" title="删除">删</button></div>`;
  }

  onClick(event) {
    const action = event.target.closest('[data-workspace-action]')?.dataset.workspaceAction;
    if (!action) return;
    const projectId = event.target.closest('[data-project-id]')?.dataset.projectId;
    const pageId = event.target.closest('[data-page-id]')?.dataset.pageId;
    if (action === 'close') this.close();
    if (action === 'new-project') this.project.createProject();
    if (action === 'switch-project') this.project.switchProject(projectId);
    if (action === 'rename-project') this.rename('project', projectId);
    if (action === 'delete-project' && confirm('确定删除这个项目及其所有页面吗？')) this.project.deleteProject(projectId);
    if (action === 'new-page') this.project.createPage();
    if (action === 'switch-page') this.project.switchPage(pageId);
    if (action === 'duplicate-page') this.project.duplicatePage(pageId);
    if (action === 'rename-page') this.rename('page', pageId);
    if (action === 'delete-page' && confirm('确定删除这个页面吗？')) this.project.deletePage(pageId);
  }

  rename(type, id) {
    const current = type === 'project'
      ? this.project.workspace.projects.find((item) => item.id === id)
      : this.project.activeProject().pages.find((item) => item.id === id);
    const name = prompt(type === 'project' ? '请输入项目名称' : '请输入页面名称', current?.name ?? '');
    if (name?.trim()) type === 'project' ? this.project.renameProject(id, name) : this.project.renamePage(id, name);
  }

  toggle() {
    this.element.hidden = !this.element.hidden;
  }

  close() {
    this.element.hidden = true;
  }

  escape(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[character]);
  }

  destroy() {
    this.off.forEach((unsubscribe) => unsubscribe());
    this.element.removeEventListener('click', this.onClick);
    this.element.remove();
  }
}
