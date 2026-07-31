import Pickr from '../../node_modules/@simonwep/pickr/dist/pickr.min.mjs';

const capabilityGroups = {
  size: {
    label: '尺寸',
    icon: 'size',
    paired: true,
    fields: [
      ['width', '宽度', 'number', { min: 0, step: 1, unit: 'px', compact: 'W' }],
      ['height', '高度', 'number', { min: 0, step: 1, unit: 'px', compact: 'H' }],
    ],
  },
  text: {
    label: '文字',
    icon: 'type',
    fields: [
      ['fontFamily', '字体', 'text', { icon: 'type' }], ['fontSize', '字号', 'number', { min: 1, step: 1, unit: 'px', icon: 'type' }],
      ['fontWeight', '字重', 'text', { icon: 'bold' }], ['lineHeight', '行高', 'text', { icon: 'height' }], ['color', '颜色', 'color', { icon: 'palette' }],
    ],
  },
  textAlign: {
    label: '文字对齐',
    icon: 'alignLeft',
    fields: [
      ['textAlign', '文字对齐', 'segmented', { options: ['left', 'center', 'right', 'justify'], icons: ['alignLeft', 'alignCenter', 'alignRight', 'justify'], hideLabel: true }],
    ],
  },
  image: {
    label: '图片',
    icon: 'image',
    fields: [],
  },
  box: {
    label: '外观',
    icon: 'paint',
    fields: [
      ['backgroundColor', '填充颜色', 'color', { icon: 'paint' }],
      ['borderRadius', '圆角', 'number', { min: 0, step: 1, unit: 'px', icon: 'radius' }],
      ['borderColor', '描边颜色', 'color', { icon: 'border' }],
      ['borderWidth', '描边宽度', 'number', { min: 0, step: 1, unit: 'px', icon: 'width' }],
      ['borderStyle', '描边样式', 'select', { options: ['none', 'solid', 'dashed', 'dotted'], icon: 'border' }],
    ],
  },
  appearance: {
    label: '显示',
    icon: 'blend',
    fields: [['opacity', '不透明度', 'range', { min: 0, max: 1, step: 0.05, icon: 'blend' }]],
  },
  transform: {
    label: '旋转',
    icon: 'rotate',
    fields: [
      ['rotate', '旋转角度', 'number', { step: 1, unit: 'deg', icon: 'rotate' }],
    ],
  },
};

const iconNodes = {
  type: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  bold: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  width: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  height: '<path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/>',
  paint: '<path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z"/><path d="m5 2 5 5"/><path d="M2 13h15"/><path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z"/>',
  eyedropper: '<path d="m19 3 2 2-9.5 9.5-3-3L18 2a1.4 1.4 0 0 1 1 1Z"/><path d="m7.5 12.5-4 4V20h3.5l4-4"/><path d="M3.5 20.5h7"/>',
  radius: '<path d="M20.34 17.52a10 10 0 1 0-2.82 2.82"/><circle cx="19" cy="19" r="2"/><path d="m13.41 13.41 4.18 4.18"/><circle cx="12" cy="12" r="2"/>',
  border: '<path d="M5 3a2 2 0 0 0-2 2M19 3a2 2 0 0 1 2 2M21 19a2 2 0 0 1-2 2M5 21a2 2 0 0 1-2-2"/><path d="M9 3h1M14 3h1M9 21h1M14 21h1M3 9v1M3 14v1M21 9v1M21 14v1"/>',
  blend: '<circle cx="9" cy="9" r="7"/><circle cx="15" cy="15" r="7"/>',
  rotate: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  move: '<path d="M12 2v20M2 12h20"/><path d="m15 19-3 3-3-3M19 9l3 3-3 3M5 9l-3 3 3 3M9 5l3-3 3 3"/>',
  position: '<circle cx="12" cy="12" r="10"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>',
  size: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 3v18M3 8h18"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  alignLeft: '<path d="M15 12H3M17 18H3M21 6H3"/>',
  alignCenter: '<path d="M17 12H7M19 18H5M21 6H3"/>',
  alignRight: '<path d="M21 12H9M21 18H7M21 6H3"/>',
  justify: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  alignTop: '<rect width="6" height="16" x="4" y="6" rx="2"/><rect width="6" height="9" x="14" y="6" rx="2"/><path d="M22 2H2"/>',
  alignMiddle: '<path d="M2 12h20"/><path d="M10 16v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4M10 8V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v4M20 16v1a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-1M14 8V7c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v1"/>',
  alignBottom: '<rect width="6" height="16" x="4" y="2" rx="2"/><rect width="6" height="9" x="14" y="9" rx="2"/><path d="M22 22H2"/>',
};

const icon = (name) => `<svg class="editor-property-icon" viewBox="0 0 24 24" aria-hidden="true">${iconNodes[name] ?? iconNodes.position}</svg>`;

const normalizeColor = (value) => {
  if (/^#[\da-f]{6}$/i.test(value)) return value.toUpperCase();
  if (/^#[\da-f]{3}$/i.test(value)) return `#${[...value.slice(1)].map((channel) => channel.repeat(2)).join('')}`.toUpperCase();
  const context = normalizeColor.context ??= document.createElement('canvas').getContext('2d');
  context.fillStyle = '#000000';
  context.fillStyle = value || '#000000';
  const normalized = context.fillStyle;
  if (normalized.startsWith('#')) return normalized.toUpperCase();
  const channels = normalized.match(/[\d.]+/g)?.slice(0, 3).map(Number);
  if (!channels || channels.length < 3) return '#000000';
  return `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
};

const isHexColor = (value) => /^#[\da-f]{3}([\da-f]{3})?$/i.test(value.trim());

const optionNames = {
  static: '静态', relative: '相对定位', absolute: '绝对定位', fixed: '固定定位', sticky: '粘性定位',
  none: '无描边', solid: '实线', dashed: '虚线', dotted: '点线',
};
const alignmentNames = { left: '左对齐', center: '居中', right: '右对齐', justify: '两端对齐' };

export class Inspector {
  constructor({ mount, events, history, imageManager }) {
    Object.assign(this, { mount, events, history, imageManager });
    this.model = null;
    this.colorPickers = [];
    this.element = document.createElement('aside');
    this.element.className = 'editor-inspector';
    this.element.dataset.editorUi = 'inspector';
    this.mount.append(this.element);
    events.on('selection:group', (models) => this.renderSelection(models));
    events.on('selection:refresh', () => this.sync());
    this.render(null);
  }

  renderSelection(models) {
    if (models.length > 1) {
      this.renderMultiple(models);
      return;
    }
    this.render(models[0] ?? null);
  }

  renderMultiple(models) {
    this.destroyColorPickers();
    this.model = null;
    this.element.dataset.open = 'true';
    const action = (name, label, actionIcon) => `<button type="button" data-align="${name}">${icon(actionIcon)}<span>${label}</span></button>`;
    this.element.innerHTML = `<header><span>属性面板</span><b>多选</b></header>
      <div class="editor-object-meta"><span>数量</span><code>${models.length} 个组件</code></div>
      <section><h3 class="editor-section-heading">${icon('move')}<span>对齐</span></h3><div class="editor-align-grid">
        ${action('left', '左对齐', 'alignLeft')}${action('center', '水平居中', 'alignCenter')}${action('right', '右对齐', 'alignRight')}
        ${action('top', '顶对齐', 'alignTop')}${action('middle', '垂直居中', 'alignMiddle')}${action('bottom', '底对齐', 'alignBottom')}
      </div></section>
      <section><h3 class="editor-section-heading">${icon('width')}<span>分布</span></h3><div class="editor-align-grid editor-align-grid-two">
        <button type="button" data-distribute="horizontal" ${models.length < 3 ? 'disabled' : ''}>${icon('width')}<span>水平等距</span></button>
        <button type="button" data-distribute="vertical" ${models.length < 3 ? 'disabled' : ''}>${icon('height')}<span>垂直等距</span></button>
      </div></section>`;
    this.element.querySelectorAll('[data-align]').forEach((button) => button.addEventListener('click', () => this.events.emit('action:align', button.dataset.align)));
    this.element.querySelectorAll('[data-distribute]').forEach((button) => button.addEventListener('click', () => this.events.emit('action:distribute', button.dataset.distribute)));
  }

  render(model) {
    this.destroyColorPickers();
    this.model = model;
    this.element.dataset.open = String(Boolean(model));
    if (!model) {
      this.element.innerHTML = '<header><span>属性面板</span><b>未选择</b></header><div class="editor-empty"><strong>请选择一个组件</strong><span>画布中已标记的节点均可编辑。</span></div>';
      return;
    }
    const groups = model.capabilities
      .map((capability) => [capability, capabilityGroups[capability]])
      .filter(([, group]) => group?.fields?.length);
    const typeNames = { text: '文字', image: '图片', button: '按钮', card: '卡片', container: '容器', shape: '形状' };
    this.element.innerHTML = `<header><span>属性面板</span><b>${typeNames[model.type] ?? model.type}</b></header>
      <div class="editor-object-meta"><span class="editor-property-label">${icon('hash')}<span>标识</span></span><code>${model.id}</code></div>
      ${groups.map(([capability, group]) => this.group(group.label, group.fields, capability, group.icon, group.paired)).join('')}
      ${model.type === 'image' ? `<section><h3 class="editor-section-heading">${icon('image')}<span>图片资源</span></h3><label class="editor-file"><input data-image-file type="file" accept="image/*"><span>替换图片</span></label></section>` : ''}`;
    this.element.querySelectorAll('input[data-style], select[data-style]').forEach((input) => {
      if (input.tagName === 'SELECT') {
        input.addEventListener('change', () => this.commitStyle(input));
        return;
      }
      input.addEventListener('input', () => this.previewStyle(input));
      input.addEventListener('change', () => this.commitStyle(input));
      input.addEventListener('blur', () => this.commitStyle(input));
    });
    this.element.querySelectorAll('.editor-segmented [data-value]').forEach((button) => button.addEventListener('click', () => this.commitSegmented(button.closest('.editor-segmented'), button.dataset.value)));
    this.sync();
    this.setupColorPickers();
    this.element.querySelector('[data-image-file]')?.addEventListener('change', (event) => this.imageManager.replace(event.target.files[0]));
  }

  group(label, list, capability = '', groupIcon = 'position', paired = false) {
    if (!list.length) return '';
    return `<details class="editor-property-group" data-capability="${capability}" open><summary><span class="editor-property-summary-label">${icon(groupIcon)}<span>${label}</span></span><span class="editor-property-chevron" aria-hidden="true">&#9662;</span></summary><div class="editor-property-fields ${paired ? 'is-paired' : ''}">${list.map(([property, name, type, config = {}]) => {
      const fieldLabel = config.compact
        ? `<span class="editor-compact-label" title="${name}">${config.compact}</span>`
        : `<span class="editor-property-label">${icon(config.icon)}<span>${name}</span></span>`;
      if (type === 'segmented') return `<div class="editor-segmented-row ${config.hideLabel ? 'is-label-hidden' : ''}">${config.hideLabel ? '' : `<span class="editor-property-label">${icon(config.icon || 'alignLeft')}<span>${name}</span></span>`}<div class="editor-segmented" data-style="${property}">${config.options.map((option, index) => `<button type="button" data-value="${option}" title="${alignmentNames[option]}" aria-label="${alignmentNames[option]}">${icon(config.icons[index])}</button>`).join('')}</div></div>`;
      if (type === 'select') return `<label>${fieldLabel}<select data-style="${property}">${config.options.map((option) => `<option value="${option}">${optionNames[option] ?? option}</option>`).join('')}</select></label>`;
      const { unit, icon: fieldIcon, compact, hideLabel, ...inputConfig } = config;
      const attrs = Object.entries(inputConfig).map(([key, value]) => `${key}="${value}"`).join(' ');
      const inputType = type === 'color' ? 'text' : type;
      const input = `<input data-style="${property}" ${unit ? `data-unit="${unit}"` : ''} ${type === 'color' ? 'data-color-value spellcheck="false" maxlength="7" aria-label="十六进制色值"' : ''} type="${inputType}" ${attrs}>`;
      const control = type === 'color'
        ? `<span class="editor-color-control"><button class="editor-color-picker" data-color-picker type="button" title="打开颜色选择器" aria-label="打开颜色选择器"></button>${input}</span>`
        : input;
      return `<label>${fieldLabel}${unit ? `<span class="editor-unit-input">${input}<em>${unit}</em></span>` : control}</label>`;
    }).join('')}</div></details>`;
  }

  sync() {
    if (!this.model?.element.isConnected) return;
    const computed = getComputedStyle(this.model.element);
    this.element.querySelectorAll('input[data-style], select[data-style]').forEach((input) => {
      let value = this.model.element.style[input.dataset.style] || computed[input.dataset.style] || '';
      if (input.dataset.colorValue !== undefined) {
        value = normalizeColor(value);
        const colorPicker = this.colorPickers.find((entry) => entry.input === input);
        if (colorPicker) {
          colorPicker.picker.setColor(value, true);
          colorPicker.trigger.style.backgroundColor = value;
        }
      }
      if (input.dataset.unit) value = parseFloat(value) || 0;
      if (input !== document.activeElement) input.value = value;
    });
    this.element.querySelectorAll('.editor-segmented').forEach((control) => {
      let value = this.model.element.style[control.dataset.style] || computed[control.dataset.style] || '';
      if (value === 'start') value = 'left';
      if (value === 'end') value = 'right';
      control.querySelectorAll('[data-value]').forEach((button) => {
        const selected = button.dataset.value === value;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
    });
  }

  commitSegmented(control, after) {
    const element = this.model.element;
    const property = control.dataset.style;
    const before = element.style[property] || '';
    if (before === after) return;
    const apply = (value) => {
      element.style[property] = value;
      this.events.emit('selection:refresh');
    };
    this.history.execute({ label: '修改文字对齐', execute: () => apply(after), undo: () => apply(before) });
  }

  async pickColor(input) {
    if (!input || !this.model) return;
    const model = this.model;
    const canvas = document.querySelector('[data-editor-canvas]');
    if (!canvas) return;
    const property = input.dataset.style;
    const finish = () => {
      document.removeEventListener('pointerdown', sample, true);
      document.removeEventListener('keydown', cancel, true);
      canvas.removeAttribute('data-editor-picking-color');
    };
    const cancel = (event) => {
      if (event.key === 'Escape') finish();
    };
    const sample = (event) => {
      const canvasTarget = document.elementsFromPoint(event.clientX, event.clientY).find((element) => canvas.contains(element));
      if (!canvasTarget) return;
      event.preventDefault();
      event.stopPropagation();
      if (this.model !== model || !input.isConnected) return finish();
      let target = canvasTarget;
      let value = '';
      if (property === 'backgroundColor') {
        while (target && target !== canvas.parentElement) {
          const candidate = getComputedStyle(target).backgroundColor;
          if (candidate && candidate !== 'transparent' && !/^rgba\([^)]*,\s*0\s*\)$/.test(candidate)) {
            value = candidate;
            break;
          }
          target = target.parentElement;
        }
      } else {
        value = getComputedStyle(target)[property] || getComputedStyle(target).color;
      }
      input.value = normalizeColor(value);
      this.previewStyle(input);
      this.commitStyle(input);
      finish();
    };
    canvas.setAttribute('data-editor-picking-color', 'true');
    document.addEventListener('pointerdown', sample, true);
    document.addEventListener('keydown', cancel, true);
    this.events.emit('status', '请点击画布中的颜色，按 Esc 取消');
  }

  setupColorPickers() {
    this.element.querySelectorAll('[data-color-picker]').forEach((trigger) => {
      const valueInput = trigger.nextElementSibling;
      const model = this.model;
      let initialized = false;
      let open = false;
      const picker = Pickr.create({
        el: trigger,
        useAsButton: true,
        theme: 'nano',
        appClass: 'editor-pickr',
        default: valueInput.value || '#000000',
        defaultRepresentation: 'HEX',
        lockOpacity: true,
        comparison: false,
        position: 'left-middle',
        components: {
          preview: true,
          hue: true,
          interaction: { hex: true, input: true },
        },
      });
      picker.on('init', (instance) => {
        const interaction = instance.getRoot().interaction;
        const eyedropper = document.createElement('button');
        eyedropper.type = 'button';
        eyedropper.className = 'pcr-eyedropper';
        eyedropper.title = '吸取画布颜色';
        eyedropper.setAttribute('aria-label', '吸取画布颜色');
        eyedropper.innerHTML = icon('eyedropper');
        eyedropper.addEventListener('click', () => {
          if (this.model !== model || !valueInput.isConnected) return;
          instance.hide();
          this.pickColor(valueInput);
        });
        interaction.result.before(eyedropper);
        initialized = true;
      }).on('show', (_, instance) => {
        if (!initialized || this.model !== model || !valueInput.isConnected) return;
        open = true;
        instance.setColor(valueInput.value, true);
      }).on('hide', () => {
        open = false;
      }).on('change', (color) => {
        if (!initialized || !open || this.model !== model || !valueInput.isConnected) return;
        valueInput.value = color.toHEXA().toString().slice(0, 7).toUpperCase();
        this.previewStyle(valueInput);
      }).on('changestop', () => {
        if (!initialized || !open || this.model !== model || !valueInput.isConnected) return;
        this.commitStyle(valueInput);
      });
      this.colorPickers.push({ picker, input: valueInput, trigger });
    });
  }

  destroyColorPickers() {
    this.colorPickers.forEach(({ picker }) => picker.destroyAndRemove());
    this.colorPickers = [];
  }

  supportsStyle(model, property) {
    return Boolean(model?.capabilities.some((capability) => capabilityGroups[capability]?.fields
      ?.some(([field]) => field === property)));
  }

  previewStyle(input) {
    if (!this.model || !input.isConnected || !this.supportsStyle(this.model, input.dataset.style)) return;
    if (input.dataset.colorValue !== undefined && !isHexColor(input.value)) return;
    if (!Object.hasOwn(input.dataset, 'before')) input.dataset.before = this.model.element.style[input.dataset.style] || '';
    this.model.element.style[input.dataset.style] = this.styleValue(input);
    if (input.dataset.colorValue !== undefined) {
      const value = normalizeColor(input.value);
      const colorPicker = this.colorPickers.find((entry) => entry.input === input);
      if (colorPicker) {
        colorPicker.picker.setColor(value, true);
        colorPicker.trigger.style.backgroundColor = value;
      }
    }
    this.events.emit('selection:refresh');
  }

  commitStyle(input) {
    if (!this.model || !input.isConnected || !this.supportsStyle(this.model, input.dataset.style)) return;
    const element = this.model.element;
    const property = input.dataset.style;
    const hasPreview = Object.hasOwn(input.dataset, 'before');
    if (input.dataset.colorValue !== undefined && !isHexColor(input.value)) {
      if (hasPreview) element.style[property] = input.dataset.before;
      delete input.dataset.before;
      this.sync();
      this.events.emit('selection:refresh');
      return;
    }
    if (input.tagName !== 'SELECT' && !hasPreview) return;
    const before = hasPreview ? input.dataset.before : (element.style[property] ?? '');
    const after = this.styleValue(input);
    delete input.dataset.before;
    if (before === after) return;
    const apply = (value) => {
      element.style[property] = value;
      this.events.emit('selection:refresh');
    };
    apply(after);
    this.history.record({ label: `修改${input.closest('label')?.querySelector('span')?.textContent || '属性'}`, execute: () => apply(after), undo: () => apply(before) });
  }

  styleValue(input) {
    if (input.dataset.colorValue !== undefined) return normalizeColor(input.value);
    return input.dataset.unit ? `${input.value}${input.dataset.unit}` : input.value;
  }
}
