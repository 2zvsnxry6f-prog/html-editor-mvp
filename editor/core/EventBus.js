export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    const handlers = this.listeners.get(event) ?? new Set();
    handlers.add(handler);
    this.listeners.set(event, handlers);
    return () => handlers.delete(handler);
  }

  emit(event, detail) {
    this.listeners.get(event)?.forEach((handler) => handler(detail));
  }

  clear() {
    this.listeners.clear();
  }
}
