export class ExportManager {
  constructor({ root, events }) {
    Object.assign(this, { root, events });
  }

  exportHtml(filename = '已编辑页面.html') {
    this.events.emit('export:start');
    const documentClone = document.cloneNode(true);
    documentClone.querySelectorAll('[data-editor-ui], [data-editor-shell], script[data-editor-runtime], link[data-editor-runtime]').forEach((node) => node.remove());
    documentClone.querySelectorAll('[data-editor-selected], [data-editor-dragging], [data-editor-text-editing]').forEach((node) => {
      node.removeAttribute('data-editor-selected');
      node.removeAttribute('data-editor-dragging');
      node.removeAttribute('data-editor-text-editing');
      node.removeAttribute('contenteditable');
    });
    documentClone.documentElement.classList.remove('editor-mode', 'preview-mode');
    const movementStyle = documentClone.createElement('style');
    movementStyle.textContent = '[data-editor-type]{translate:var(--editor-x,0px) var(--editor-y,0px)}';
    documentClone.head.append(movementStyle);
    const html = `<!doctype html>\n${documentClone.documentElement.outerHTML}`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
    this.events.emit('export:success', { filename, size: blob.size });
  }
}
