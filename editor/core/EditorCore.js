import { editorConfig } from '../config/editor.config.js?v=1.5.7';
import { EventBus } from './EventBus.js?v=1.5.3';
import { HistoryManager } from './HistoryManager.js?v=1.5.3';
import { ComponentManager } from './ComponentManager.js?v=1.5.7';
import { SelectionManager } from './SelectionManager.js?v=1.5.3';
import { DragManager } from '../features/DragManager.js?v=1.5.3';
import { TextEditor } from '../features/TextEditor.js?v=1.5.3';
import { ImageManager } from '../features/ImageManager.js?v=1.5.3';
import { ClipboardManager } from '../features/ClipboardManager.js?v=1.5.3';
import { ExportManager } from '../features/ExportManager.js?v=1.5.3';
import { GeometryManager } from '../features/GeometryManager.js?v=1.5.3';
import { MarqueeManager } from '../features/MarqueeManager.js?v=1.5.3';
import { AlignmentManager } from '../features/AlignmentManager.js?v=1.5.3';
import { InteractionGuard } from '../features/InteractionGuard.js?v=1.5.3';
import { ProjectManager } from '../features/ProjectManager.js?v=1.5.3';
import { SourceManager } from '../features/SourceManager.js?v=1.5.3';
import { BackupManager } from '../features/BackupManager.js?v=1.5.3';
import { Toolbar } from '../ui/Toolbar.js?v=1.5.3';
import { LayerPanel } from '../ui/LayerPanel.js?v=1.7.3';
import { ProjectPanel } from '../ui/ProjectPanel.js?v=1.5.3';
import { BackupPanel } from '../ui/BackupPanel.js?v=1.5.3';
import { Inspector } from '../ui/Inspector.js?v=1.7.4';
import { SelectionBox } from '../ui/SelectionBox.js?v=1.5.3';
import { GuideLayer } from '../ui/GuideLayer.js?v=1.5.3';

export class EditorCore {
  static init(options = {}) {
    return new EditorCore(options).init();
  }

  constructor(options = {}) {
    this.config = { ...editorConfig, ...options };
    this.root = options.root ?? document.querySelector('[data-editor-canvas]') ?? document.body;
    this.uiRoot = options.uiRoot ?? document.querySelector('[data-editor-shell]') ?? document.body;
    this.mode = 'edit';
    this.onKeyDown = this.onKeyDown.bind(this);
  }

  init() {
    this.events = new EventBus();
    this.history = new HistoryManager({ limit: this.config.historyLimit, events: this.events });
    this.project = new ProjectManager({ root: this.root, events: this.events, options: this.config.project });
    this.project.restore();
    this.components = new ComponentManager({ root: this.root, selector: this.config.selector, events: this.events });
    Object.entries(this.config.componentDefinitions).forEach(([type, definition]) => this.components.register(type, definition));
    this.selection = new SelectionManager({ root: this.root, components: this.components, events: this.events });
    this.drag = new DragManager({ root: this.root, components: this.components, selection: this.selection, history: this.history, events: this.events, dragTypes: this.config.dragTypes, gridSize: this.config.gridSize });
    this.text = new TextEditor({ root: this.root, components: this.components, selection: this.selection, history: this.history, events: this.events });
    this.images = new ImageManager({ selection: this.selection, history: this.history, events: this.events });
    this.clipboard = new ClipboardManager({ components: this.components, selection: this.selection, history: this.history, events: this.events });
    this.exporter = new ExportManager({ root: this.root, events: this.events });
    this.source = new SourceManager({ root: this.root, events: this.events, selector: this.config.sourceSelector, bridgeBase: this.config.sourceBridgeBase });
    this.toolbar = new Toolbar({ mount: this.uiRoot, events: this.events });
    this.layers = new LayerPanel({ mount: this.uiRoot, components: this.components, selection: this.selection, history: this.history, events: this.events });
    this.selectionBox = new SelectionBox({ events: this.events });
    this.guideLayer = new GuideLayer({ events: this.events });
    this.geometry = new GeometryManager({ selection: this.selection, selectionBox: this.selectionBox, history: this.history, events: this.events, gridSize: this.config.gridSize });
    this.marquee = new MarqueeManager({ root: this.root, components: this.components, selection: this.selection, events: this.events });
    this.alignment = new AlignmentManager({ selection: this.selection, history: this.history, events: this.events });
    this.interactions = new InteractionGuard({ root: this.root, selector: this.config.selector });
    this.inspector = new Inspector({ mount: this.uiRoot, events: this.events, history: this.history, imageManager: this.images });
    this.bindActions();
    this.components.scan();
    this.setMode('edit');
    document.addEventListener('keydown', this.onKeyDown);
    this.history.notify();
    this.events.emit('status', `${this.components.all().length} 个组件`);
    this.project.connect({ components: this.components, selection: this.selection, history: this.history });
    this.backup = new BackupManager({ project: this.project, events: this.events, options: this.config.backup });
    this.projectPanel = new ProjectPanel({ mount: this.uiRoot, project: this.project, events: this.events });
    this.backupPanel = new BackupPanel({ mount: this.uiRoot, backup: this.backup, events: this.events });
    return this;
  }

  bindActions() {
    this.events.on('action:undo', () => this.history.undo());
    this.events.on('action:redo', () => this.history.redo());
    this.events.on('action:duplicate', () => this.clipboard.duplicate());
    this.events.on('action:delete', () => this.deleteActive());
    this.events.on('action:forward', () => this.moveLayer('forward'));
    this.events.on('action:backward', () => this.moveLayer('backward'));
    this.events.on('action:preview', () => this.setMode('preview'));
    this.events.on('action:export', () => this.exporter.exportHtml());
  }

  setMode(mode) {
    this.mode = mode;
    const editing = mode === 'edit';
    document.documentElement.classList.toggle('editor-mode', editing);
    document.documentElement.classList.toggle('preview-mode', !editing);
    if (editing) {
      this.selection.enable();
      this.drag.enable();
      this.geometry.enable();
      this.marquee.enable();
      this.text.enable();
      this.interactions.enable();
      this.events.emit('status', `${this.components.all().length} 个组件`);
    } else {
      this.text.disable();
      this.drag.disable();
      this.geometry.disable();
      this.marquee.disable();
      this.selection.disable();
      this.interactions.disable();
    }
  }

  deleteActive() {
    const selected = this.selection.all();
    if (!selected.length) return;
    const models = selected.filter((model) => !selected.some((other) => other !== model && other.element.contains(model.element)));
    const states = models.map((model) => ({ element: model.element, parent: model.element.parentElement, next: model.element.nextSibling }));
    const attach = () => { states.forEach(({ element, parent, next }) => parent.insertBefore(element, next)); this.components.scan(); };
    const detach = () => { states.forEach(({ element }) => element.remove()); this.selection.clear(); this.components.scan(); };
    this.history.execute({ label: models.length > 1 ? '删除多个组件' : '删除组件', execute: detach, undo: attach });
  }

  moveLayer(direction) {
    const model = this.selection.active;
    if (!model) return;
    const element = model.element;
    const computed = getComputedStyle(element);
    const before = { zIndex: element.style.zIndex, position: element.style.position };
    const current = Number(computed.zIndex) || 0;
    const after = {
      zIndex: String(current + (direction === 'forward' ? 1 : -1)),
      position: computed.position === 'static' ? 'relative' : element.style.position,
    };
    const apply = (state) => {
      element.style.zIndex = state.zIndex;
      element.style.position = state.position;
      this.events.emit('selection:refresh');
      this.events.emit('status', `${direction === 'forward' ? '已上移' : '已下移'}至层级 ${state.zIndex || '自动'}`);
    };
    this.history.execute({ label: direction === 'forward' ? '上移一层' : '下移一层', execute: () => apply(after), undo: () => apply(before) });
  }

  onKeyDown(event) {
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    if (this.mode === 'preview') {
      if (event.key === 'Escape') this.setMode('edit');
      return;
    }
    if (event.target.matches('input, select, textarea') || event.target.isContentEditable) return;
    if (command && key === 'z') {
      event.preventDefault();
      event.shiftKey ? this.history.redo() : this.history.undo();
    } else if (command && key === 'c') {
      event.preventDefault(); this.clipboard.copy();
    } else if (command && key === 'v') {
      event.preventDefault(); this.clipboard.paste();
    } else if (command && key === 'd') {
      event.preventDefault(); this.clipboard.duplicate();
    } else if (command && key === 's') {
      event.preventDefault(); this.events.emit('action:save-project');
    } else if (event.key.startsWith('Arrow')) {
      const distance = event.shiftKey ? 10 : 1;
      const movement = {
        ArrowLeft: [-distance, 0], ArrowRight: [distance, 0],
        ArrowUp: [0, -distance], ArrowDown: [0, distance],
      }[event.key];
      if (movement && this.selection.active) {
        event.preventDefault();
        this.geometry.nudge(...movement);
      }
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault(); this.deleteActive();
    }
  }

  destroy() {
    this.text.disable();
    this.drag.disable();
    this.geometry.disable();
    this.marquee.destroy();
    this.interactions.disable();
    this.project.destroy();
    this.backup.destroy();
    this.projectPanel.destroy();
    this.backupPanel.destroy();
    this.source.destroy();
    this.layers.destroy();
    this.selection.disable();
    document.removeEventListener('keydown', this.onKeyDown);
    this.selectionBox.destroy();
    this.guideLayer.destroy();
    this.uiRoot.querySelectorAll('[data-editor-ui]').forEach((node) => node.remove());
    this.events.clear();
    document.documentElement.classList.remove('editor-mode', 'preview-mode');
  }
}
