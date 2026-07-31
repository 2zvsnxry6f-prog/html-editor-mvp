export class SourceManager {
  constructor({ root, events, selector = '[data-editor-canvas]', bridgeBase = '/editor-api' }) {
    Object.assign(this, { root, events, selector, bridgeBase });
    this.handle = null;
    this.bridge = null;
    this.off = [
      events.on('action:link-source', () => this.link()),
      events.on('action:write-source', () => this.write()),
    ];
    this.initialize();
  }

  async initialize() {
    try {
      const response = await fetch(`${this.bridgeBase}/status`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Bridge unavailable');
      this.bridge = await response.json();
      this.events.emit('source:bridge-ready', this.bridge);
    } catch (error) {
      if (!('showOpenFilePicker' in window)) this.events.emit('source:unsupported');
    }
  }

  async link() {
    if (!('showOpenFilePicker' in window)) {
      this.events.emit('source:error', '当前浏览器不支持源码写回');
      return false;
    }
    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [{ description: 'HTML 页面', accept: { 'text/html': ['.html', '.htm'] } }],
      });
      const source = await this.read(handle);
      this.parse(source);
      this.handle = handle;
      this.events.emit('source:linked', { name: handle.name });
      return true;
    } catch (error) {
      if (error.name !== 'AbortError') this.events.emit('source:error', '关联源码失败');
      return false;
    }
  }

  async write() {
    if (this.bridge) return this.writeThroughBridge();
    if (!this.handle) {
      const linked = await this.link();
      if (!linked) return false;
    }
    if (!window.confirm(`确定将当前画布写回“${this.handle.name}”吗？`)) return false;
    try {
      this.events.emit('backup:request', '源码写回前自动备份');
      this.events.emit('source:writing', { name: this.handle.name });
      const source = await this.read(this.handle);
      const sourceDocument = this.parse(source);
      const sourceCanvas = sourceDocument.querySelector(this.selector);
      sourceCanvas.innerHTML = this.cleanCanvas().innerHTML;
      sourceDocument.documentElement.classList.remove('editor-mode', 'preview-mode', 'editor-layers-collapsed', 'editor-layers-mobile-open');
      const writable = await this.handle.createWritable();
      await writable.write(`<!doctype html>\n${sourceDocument.documentElement.outerHTML}`);
      await writable.close();
      this.events.emit('source:written', { name: this.handle.name });
      return true;
    } catch (error) {
      this.events.emit('source:error', error.name === 'NotAllowedError' ? '没有源码写入权限' : '源码写回失败');
      return false;
    }
  }

  async writeThroughBridge() {
    if (!window.confirm(`确定将当前画布写回“${this.bridge.target}”吗？`)) return false;
    try {
      this.events.emit('backup:request', '源码写回前自动备份');
      this.events.emit('source:writing', { name: this.bridge.target });
      const sourceResponse = await fetch(`${this.bridgeBase}/source`, { cache: 'no-store' });
      if (!sourceResponse.ok) throw new Error('无法读取源码');
      const source = await sourceResponse.json();
      const sourceDocument = this.parse(source.html);
      sourceDocument.querySelector(this.selector).innerHTML = this.cleanCanvas().innerHTML;
      sourceDocument.documentElement.classList.remove('editor-mode', 'preview-mode', 'editor-layers-collapsed', 'editor-layers-mobile-open');
      const html = `<!doctype html>\n${sourceDocument.documentElement.outerHTML}`;
      const writeResponse = await fetch(`${this.bridgeBase}/write`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ html, baseHash: source.hash }),
      });
      const result = await writeResponse.json();
      if (!writeResponse.ok) throw new Error(result.error || '源码写回失败');
      this.bridge.hash = result.hash;
      this.events.emit('source:written', { name: result.target, backup: result.backup });
      return true;
    } catch (error) {
      this.events.emit('source:error', error.message || '源码写回失败');
      return false;
    }
  }

  async read(handle) {
    return (await handle.getFile()).text();
  }

  parse(source) {
    const sourceDocument = new DOMParser().parseFromString(source, 'text/html');
    if (!sourceDocument.querySelector(this.selector)) throw new Error('Missing editor canvas');
    return sourceDocument;
  }

  cleanCanvas() {
    const canvas = this.root.cloneNode(true);
    canvas.querySelectorAll('[data-editor-selected], [data-editor-dragging], [data-editor-text-editing], [data-editor-resizing], [contenteditable]').forEach((element) => {
      element.removeAttribute('data-editor-selected');
      element.removeAttribute('data-editor-dragging');
      element.removeAttribute('data-editor-text-editing');
      element.removeAttribute('data-editor-resizing');
      element.removeAttribute('contenteditable');
    });
    return canvas;
  }

  destroy() {
    this.off.forEach((unsubscribe) => unsubscribe());
    this.handle = null;
  }
}
