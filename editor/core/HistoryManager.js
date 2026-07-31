export class HistoryManager {
  constructor({ limit = 100, events }) {
    this.limit = limit;
    this.events = events;
    this.undoStack = [];
    this.redoStack = [];
  }

  execute(command) {
    command.execute();
    this.undoStack.push(command);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
    this.notify(command.label);
  }

  record(command) {
    this.undoStack.push(command);
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
    this.notify(command.label);
  }

  undo() {
    const command = this.undoStack.pop();
    if (!command) return;
    command.undo();
    this.redoStack.push(command);
    this.notify(`已撤销：${command.label}`);
  }

  redo() {
    const command = this.redoStack.pop();
    if (!command) return;
    command.execute();
    this.undoStack.push(command);
    this.notify(`已重做：${command.label}`);
  }

  clear() {
    this.undoStack = [];
    this.redoStack = [];
    this.notify();
  }

  notify(label = '') {
    this.events.emit('history:change', {
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      label,
    });
  }
}
