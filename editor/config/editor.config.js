export const componentDefinitions = {
  text: {
    capabilities: ['size', 'text', 'textAlign', 'appearance', 'transform'],
  },
  image: {
    capabilities: ['size', 'image', 'appearance', 'transform'],
  },
  button: {
    capabilities: ['size', 'box', 'appearance', 'transform', 'interactive'],
  },
  card: {
    capabilities: ['size', 'box', 'appearance', 'transform', 'children'],
  },
  container: {
    capabilities: ['size', 'box', 'appearance', 'transform', 'children'],
  },
  shape: {
    capabilities: ['size', 'box', 'appearance', 'transform'],
  },
};

export const editorConfig = {
  selector: '[data-editor-type]',
  sourceSelector: '[data-editor-canvas]',
  sourceBridgeBase: '/editor-api',
  historyLimit: 100,
  dragTypes: ['text', 'image', 'button', 'card'],
  componentDefinitions,
  project: {
    autoSave: true,
    autoRestore: true,
    debounce: 400,
    storageKey: `html-editor-project:v4:${location.pathname}`,
    workspaceKey: `html-editor-workspace:v4:${location.pathname}`,
    backupKey: `html-editor-backups:v4:${location.pathname}`,
  },
  backup: {
    limit: 10,
    storageKey: `html-editor-backups:v4:${location.pathname}`,
  },
  mode: 'edit',
  gridSize: 1,
};
