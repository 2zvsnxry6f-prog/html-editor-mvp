export class GuideLayer {
  constructor({ events }) {
    this.vertical = this.create('vertical');
    this.horizontal = this.create('horizontal');
    this.measurements = document.createElement('div');
    this.measurements.className = 'editor-measurements';
    this.measurements.dataset.editorUi = 'measurements';
    document.body.append(this.measurements);
    events.on('guides:show', ({ x = null, y = null } = {}) => this.show(x, y));
    events.on('guides:hide', () => this.hide());
    events.on('measurements:show', (items = []) => this.showMeasurements(items));
    events.on('measurements:hide', () => this.hideMeasurements());
  }

  create(axis) {
    const line = document.createElement('div');
    line.className = `editor-guide editor-guide-${axis}`;
    line.dataset.editorUi = 'guide';
    line.hidden = true;
    document.body.append(line);
    return line;
  }

  show(x, y) {
    this.vertical.hidden = x === null;
    this.horizontal.hidden = y === null;
    if (x !== null) this.vertical.style.left = `${x}px`;
    if (y !== null) this.horizontal.style.top = `${y}px`;
  }

  hide() {
    this.vertical.hidden = true;
    this.horizontal.hidden = true;
  }

  showMeasurements(items) {
    this.measurements.innerHTML = items.map((item) => {
      const start = Math.min(item.start, item.end);
      const length = Math.abs(item.end - item.start);
      const style = item.axis === 'x'
        ? `left:${start}px;top:${item.cross}px;width:${length}px`
        : `left:${item.cross}px;top:${start}px;height:${length}px`;
      return `<div class="editor-measurement editor-measurement-${item.axis}" style="${style}"><span>${item.value}px</span></div>`;
    }).join('');
  }

  hideMeasurements() {
    this.measurements.replaceChildren();
  }

  destroy() {
    this.vertical.remove();
    this.horizontal.remove();
    this.measurements.remove();
  }
}
