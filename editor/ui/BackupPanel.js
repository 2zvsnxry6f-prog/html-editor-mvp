export class BackupPanel {
  constructor({ mount, backup, events }) {
    Object.assign(this, { backup, events });
    this.element = document.createElement('aside');
    this.element.className = 'editor-backup-panel';
    this.element.dataset.editorUi = 'backups';
    this.element.hidden = true;
    mount.append(this.element);
    this.onClick = this.onClick.bind(this);
    this.element.addEventListener('click', this.onClick);
    this.off = [
      events.on('backup:change', () => this.render()),
      events.on('action:toggle-backups', () => this.toggle()),
    ];
    this.render();
  }

  render() {
    const backups = this.backup.list();
    this.element.innerHTML = `<header><div><span>备份与恢复</span><b>最近 ${backups.length} 个快照</b></div><button type="button" data-backup-action="close" title="关闭" aria-label="关闭">&#10005;</button></header>
      <div class="editor-backup-actions"><button type="button" data-backup-action="create">立即备份</button><button type="button" data-backup-action="download">下载完整工作区</button></div>
      <div class="editor-backup-list">${backups.length ? backups.map((item) => this.row(item)).join('') : '<div class="editor-backup-empty">还没有备份</div>'}</div>`;
  }

  row(item) {
    const time = new Date(item.createdAt).toLocaleString('zh-CN', { hour12: false });
    return `<div class="editor-backup-row" data-backup-id="${item.id}"><div><strong>${this.escape(item.reason)}</strong><span>${this.escape(item.projectName)} / ${this.escape(item.pageName)}</span><small>${time}</small></div><span class="editor-backup-row-actions"><button type="button" data-backup-action="restore">恢复</button><button type="button" data-backup-action="delete">删除</button></span></div>`;
  }

  onClick(event) {
    const action = event.target.closest('[data-backup-action]')?.dataset.backupAction;
    if (!action) return;
    if (action === 'close') this.close();
    if (action === 'create') this.backup.create('手动备份');
    if (action === 'download') this.backup.downloadWorkspace();
    if (action === 'restore') {
      const id = event.target.closest('[data-backup-id]')?.dataset.backupId;
      if (confirm('恢复后将替换当前整个工作区，是否继续？')) this.backup.restore(id);
    }
    if (action === 'delete') {
      const id = event.target.closest('[data-backup-id]')?.dataset.backupId;
      if (confirm('确定永久删除这个备份吗？')) this.backup.remove(id);
    }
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
