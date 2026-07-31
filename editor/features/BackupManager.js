const BACKUP_SCHEMA = 'html-editor-backup';
const BACKUP_VERSION = 1;

export class BackupManager {
  constructor({ project, events, options = {} }) {
    Object.assign(this, { project, events, options });
    this.off = [
      events.on('backup:request', (reason) => this.create(reason)),
      events.on('action:create-backup', () => this.create('手动备份')),
      events.on('action:download-workspace', () => this.downloadWorkspace()),
    ];
  }

  create(reason = '自动备份') {
    try {
      const { project, page } = this.project.summary();
      const backup = {
        schema: BACKUP_SCHEMA,
        version: BACKUP_VERSION,
        id: this.id(),
        createdAt: new Date().toISOString(),
        reason,
        projectId: project.id,
        projectName: project.name,
        pageName: page.name,
        workspace: this.project.captureWorkspace(),
      };
      const backups = [backup, ...this.list()].filter((item, index, all) => {
        const sameProjectBefore = all.slice(0, index).filter((previous) => previous.projectId === item.projectId).length;
        return sameProjectBefore < (this.options.limit ?? 10);
      });
      localStorage.setItem(this.options.storageKey, JSON.stringify(backups));
      this.events.emit('backup:created', backup);
      this.notify();
      return backup;
    } catch (error) {
      this.events.emit('backup:error', '备份失败，浏览器存储空间可能不足');
      return null;
    }
  }

  restore(id) {
    const backup = this.list().find((item) => item.id === id);
    if (!backup) return this.events.emit('backup:error', '找不到这个备份');
    try {
      this.create('恢复前自动备份');
      this.project.replaceWorkspace(backup.workspace);
      this.events.emit('backup:restored', backup);
      this.notify();
    } catch (error) {
      this.events.emit('backup:error', '备份损坏，无法恢复');
    }
  }

  list() {
    try {
      const backups = JSON.parse(localStorage.getItem(this.options.storageKey) || '[]');
      return Array.isArray(backups) ? backups.filter((item) => item?.schema === BACKUP_SCHEMA && item.version === BACKUP_VERSION && item.workspace) : [];
    } catch (error) {
      return [];
    }
  }

  remove(id) {
    try {
      const backups = this.list().filter((item) => item.id !== id);
      localStorage.setItem(this.options.storageKey, JSON.stringify(backups));
      this.events.emit('backup:removed');
      this.notify();
    } catch (error) {
      this.events.emit('backup:error', '删除备份失败');
    }
  }

  downloadWorkspace() {
    try {
      const payload = {
        schema: BACKUP_SCHEMA,
        version: BACKUP_VERSION,
        createdAt: new Date().toISOString(),
        workspace: this.project.captureWorkspace(),
        backups: this.list(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `HTML编辑器完整工作区-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 0);
      this.events.emit('backup:downloaded');
    } catch (error) {
      this.events.emit('backup:error', '工作区下载失败');
    }
  }

  notify() {
    this.events.emit('backup:change', this.list());
  }

  id() {
    return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  destroy() {
    this.off.forEach((unsubscribe) => unsubscribe());
  }
}
