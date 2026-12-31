/* Shared helpers for Nexotily tool pages. Each tool registers with NX.tool(slug, init). */
(() => {
  'use strict';

  const h = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) return;
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key === 'class') node.className = value;
      else if (key in node && key !== 'list') node[key] = value;
      else node.setAttribute(key, value);
    });
    children.flat().forEach(child => {
      if (child !== null && child !== undefined && child !== false) node.append(child);
    });
    return node;
  };

  const size = bytes => bytes < 1024 ? bytes + ' B'
    : bytes < 1048576 ? (bytes / 1024).toFixed(1) + ' KB'
    : (bytes / 1048576).toFixed(2) + ' MB';

  const baseName = name => String(name).replace(/\.[^.]+$/, '') || 'file';

  const scripts = {};
  const load = src => scripts[src] || (scripts[src] = new Promise((resolve, reject) => {
    const script = h('script', { src });
    script.onload = resolve;
    script.onerror = () => {
      delete scripts[src];
      script.remove();
      reject(Error('Could not load a required library. Check your internet connection and try again.'));
    };
    document.head.append(script);
  }));

  const download = (name, data, type) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain;charset=utf-8' });
    const link = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };

  const copy = async text => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = h('textarea', { value: text });
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.append(area);
      area.select();
      const done = document.execCommand('copy');
      area.remove();
      if (!done) throw Error('Could not copy. Please select the text and copy it manually.');
    }
  };

  const tools = {};

  const boot = (app, init) => {
    const body = h('div', { class: 'tp-stack' });
    const status = h('div', { class: 'tp-status', role: 'status' });
    const out = h('div', { class: 'tp-out', 'aria-live': 'polite' });
    app.append(h('div', { class: 'tp-card tp-stack' }, body, status, out));

    const ui = {
      body, out,
      say(message, kind = '') {
        status.className = 'tp-status ' + kind;
        status.textContent = message;
      },
      add(...nodes) { body.append(...nodes.filter(Boolean)); return nodes[0]; },
      clear() { out.replaceChildren(); ui.say(''); },
      row(...nodes) { return ui.add(h('div', { class: 'tp-row' }, nodes)); },
      actions(...nodes) { return ui.add(h('div', { class: 'tp-actions' }, nodes)); },
      // Runs an action, shows errors to the user and blocks double clicks.
      button(label, action, variant = '') {
        const button = h('button', { type: 'button', class: 'tp-btn ' + variant }, label);
        button.addEventListener('click', async () => {
          button.disabled = true;
          try { await action(button); }
          catch (error) { ui.say(error.message || 'Something went wrong.', 'err'); }
          finally { button.disabled = false; }
        });
        return button;
      },
      copyButton(getText, label = 'Copy') {
        return ui.button(label, async () => {
          const text = getText();
          if (!text) throw Error('There is nothing to copy yet.');
          await copy(text);
          ui.say('Copied.', 'ok');
        }, 'alt');
      },
      // Shows text output with copy and optional download buttons.
      result(text, { file, code = false } = {}) {
        const actions = h('div', { class: 'tp-actions' }, ui.copyButton(() => text));
        if (file) actions.append(ui.button('Download ' + file, () => download(file, text), 'alt'));
        out.replaceChildren(h('div', { class: 'tp-result' + (code ? ' tp-code' : '') }, text), actions);
      },
      stats(items) {
        return h('div', { class: 'tp-stats' }, items.map(([label, value]) =>
          h('div', { class: 'tp-stat' }, h('b', {}, String(value)), h('span', {}, label))));
      }
    };

    ui.field = (label, control) => h('label', { class: 'tp-field' }, label, control);
    ui.input = (label, props = {}) => {
      const control = h('input', { type: 'text', ...props });
      return ui.field(label, control); // label.control is the native getter
    };
    ui.area = (label, props = {}) => {
      const control = h('textarea', props);
      return ui.field(label, control); // label.control is the native getter
    };
    ui.select = (label, options, value) => {
      const control = h('select', {}, options.map(option => {
        const [v, text] = Array.isArray(option) ? option : [option, option];
        return h('option', { value: v }, text);
      }));
      if (value !== undefined) control.value = value;
      return ui.field(label, control); // label.control is the native getter
    };

    // Drag-and-drop file picker.
    ui.drop = ({ accept, multiple = false, hint, onFiles }) => {
      const input = h('input', { type: 'file', accept, multiple });
      const zone = h('label', { class: 'tp-drop', tabIndex: 0 },
        h('span', { style: 'font-size:30px' }, '📂'),
        h('b', {}, multiple ? 'Choose files or drop them here' : 'Choose a file or drop it here'),
        h('small', {}, hint || ''), input);
      const take = list => {
        const files = Array.from(list || []);
        if (!files.length) return;
        ui.say('');
        Promise.resolve(onFiles(multiple ? files : files.slice(0, 1)))
          .catch(error => ui.say(error.message, 'err'));
      };
      input.addEventListener('change', () => { take(input.files); input.value = ''; });
      zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
      ['dragenter', 'dragover'].forEach(name => zone.addEventListener(name, e => { e.preventDefault(); zone.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(name => zone.addEventListener(name, e => { e.preventDefault(); zone.classList.remove('over'); }));
      zone.addEventListener('drop', e => take(e.dataTransfer.files));
      return ui.add(zone);
    };

    try { init(ui); }
    catch (error) { ui.say(error.message, 'err'); }
  };

  window.NX = {
    h, size, baseName, load, download, copy,
    tool(slugs, init) {
      [].concat(slugs).forEach(slug => { tools[slug] = init; });
      const app = document.getElementById('toolApp');
      const slug = app && app.dataset.tool;
      if (slug && tools[slug] && !app.dataset.booted) {
        app.dataset.booted = "1";
        app.replaceChildren();
        boot(app, ui => tools[slug](ui, slug));
      }
    }
  };

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
