/* Image tools. Everything runs in the browser; files are never uploaded. */
(() => {
  'use strict';
  const { h, size, baseName, load, download, tool } = window.NX;
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const isHeic = file => /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type);

  const loadImage = async file => {
    let source = file;
    if (isHeic(file)) {
      await load('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
      try { source = [].concat(await window.heic2any({ blob: file, toType: 'image/png' }))[0]; }
      catch { throw Error(file.name + ': could not read this HEIC file.'); }
    }
    const url = URL.createObjectURL(source), image = new Image();
    image.src = url;
    try { await image.decode(); }
    catch { URL.revokeObjectURL(url); throw Error(file.name + ': this is not an image your browser can read.'); }
    return { image, url, width: image.naturalWidth || 512, height: image.naturalHeight || 512 };
  };

  const draw = (image, width, height, { type, crop } = {}) => {
    const canvas = h('canvas', { width, height }), ctx = canvas.getContext('2d');
    if (!ctx) throw Error('This image is too large for your browser.');
    if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); }
    ctx.imageSmoothingQuality = 'high';
    if (crop) ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, 0, 0, width, height);
    else ctx.drawImage(image, 0, 0, width, height);
    return canvas;
  };

  const toBlob = (canvas, type, quality) => new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob && blob.type === type) resolve(blob);
    else reject(Error(blob ? 'Your browser cannot save this format. Please choose JPG or PNG.' : 'This image is too large to export.'));
  }, type, quality));

  const showFiles = async (ui, results) => {
    const list = h('ul', { class: 'tp-files' }, results.map(r => h('li', {},
      h('img', { src: URL.createObjectURL(r.blob), alt: '' }),
      h('span', { class: 'grow' }, r.name, h('small', {}, r.note)),
      h('button', { type: 'button', class: 'tp-btn tp-mini', onclick: () => download(r.name, r.blob) }, 'Download'))));
    ui.out.replaceChildren(list);
    if (results.length > 1) ui.out.append(h('div', { class: 'tp-actions' }, ui.button('Download all (ZIP)', () => zip('images.zip', results))));
  };

  const zip = async (name, results) => {
    await load('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
    const archive = new window.JSZip(), used = new Set();
    results.forEach((r, i) => {
      let file = r.name;
      if (used.has(file)) file = i + 1 + '-' + file;
      used.add(file);
      archive.file(file, r.blob);
    });
    download(name, await archive.generateAsync({ type: 'blob' }));
  };

  // Shared flow for tools that process many images with the same settings.
  const batch = (ui, { accept, hint, label, process }) => {
    let files = [];
    const chosen = h('ul', { class: 'tp-files' });
    ui.drop({ accept, multiple: true, hint, onFiles: list => {
      files = list;
      chosen.replaceChildren(...list.map(f => h('li', {}, h('span', { class: 'grow' }, f.name, h('small', {}, size(f.size))))));
      ui.clear();
    } });
    ui.add(chosen);
    return () => ui.actions(ui.button(label, async () => {
      if (!files.length) throw Error('Please choose at least one image.');
      const results = [], failed = [];
      for (const [i, file] of files.entries()) {
        ui.say(`Processing ${i + 1} of ${files.length}…`);
        try {
          const source = await loadImage(file);
          results.push(await process(source, file));
          URL.revokeObjectURL(source.url);
        } catch (error) { failed.push(error.message); }
      }
      if (!results.length) throw Error(failed.join(' '));
      await showFiles(ui, results);
      ui.say(failed.length ? failed.join(' ') : `${results.length} image(s) ready.`, failed.length ? 'err' : 'ok');
    }));
  };

  const qualityField = ui => {
    const field = ui.input('Quality: 80%', { type: 'range', min: '10', max: '100', value: '80' });
    field.control.addEventListener('input', () => { field.firstChild.textContent = `Quality: ${field.control.value}%`; });
    return field;
  };
  const outputType = file => EXT[file.type] ? file.type : isHeic(file) ? 'image/jpeg' : 'image/png';

  tool('image-converter', ui => {
    const format = ui.select('Convert to', [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']]);
    const quality = qualityField(ui);
    const finish = batch(ui, {
      accept: 'image/*,.heic,.heif', hint: 'HEIC, JPG, PNG, WebP, GIF, BMP or SVG', label: 'Convert images',
      process: async ({ image, width, height }, file) => {
        const type = format.control.value;
        const blob = await toBlob(draw(image, width, height, { type }), type, quality.control.value / 100);
        return { name: `${baseName(file.name)}.${EXT[type]}`, blob, note: `${width}×${height} · ${size(blob.size)}` };
      }
    });
    ui.row(format, quality);
    finish();
  });

  tool('image-compressor', ui => {
    const quality = qualityField(ui);
    const format = ui.select('Output format', [['keep', 'Best for each file'], ['image/jpeg', 'JPG'], ['image/webp', 'WebP (smaller)']]);
    const finish = batch(ui, {
      accept: 'image/*,.heic,.heif', hint: 'JPG, PNG, WebP or HEIC', label: 'Compress images',
      process: async ({ image, width, height }, file) => {
        // PNG has no quality setting, so WebP is used to keep transparency and shrink it.
        let type = format.control.value;
        if (type === 'keep') type = file.type === 'image/png' || file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        let blob = await toBlob(draw(image, width, height, { type }), type, quality.control.value / 100);
        if (blob.size >= file.size && !isHeic(file)) {
          return { name: file.name, blob: file, note: `Already well compressed — original kept (${size(file.size)})` };
        }
        const saved = Math.round((1 - blob.size / file.size) * 100);
        return { name: `${baseName(file.name)}-compressed.${EXT[type]}`, blob, note: `${size(file.size)} → ${size(blob.size)}${saved > 0 ? ` (${saved}% smaller)` : ''}` };
      }
    });
    ui.row(quality, format);
    finish();
  });

  tool('image-resizer', ui => {
    const mode = ui.select('Resize by', [['fit', 'Width × height'], ['percent', 'Percentage']]);
    const width = ui.input('Max width (px)', { type: 'number', value: '1080', min: '1' });
    const height = ui.input('Max height (px)', { type: 'number', value: '1080', min: '1' });
    const percent = ui.input('Scale (%)', { type: 'number', value: '50', min: '1', max: '400' });
    percent.hidden = true;
    const keep = h('input', { type: 'checkbox', checked: true });
    const keepLabel = h('label', { class: 'tp-check' }, keep, 'Keep original shape (no stretching)');
    mode.control.addEventListener('change', () => {
      const p = mode.control.value === 'percent';
      percent.hidden = !p; width.hidden = height.hidden = keepLabel.hidden = p;
    });
    const finish = batch(ui, {
      accept: 'image/*,.heic,.heif', hint: 'JPG, PNG, WebP or HEIC', label: 'Resize images',
      process: async (source, file) => {
        let w, ht;
        if (mode.control.value === 'percent') {
          const s = percent.control.valueAsNumber / 100;
          if (!(s > 0 && s <= 4)) throw Error('Scale must be between 1 and 400%.');
          w = source.width * s; ht = source.height * s;
        } else {
          w = width.control.valueAsNumber; ht = height.control.valueAsNumber;
          if (!(w >= 1 && ht >= 1)) throw Error('Please enter a width and height.');
          if (keep.checked) { const s = Math.min(w / source.width, ht / source.height); w = source.width * s; ht = source.height * s; }
        }
        w = Math.max(1, Math.round(w)); ht = Math.max(1, Math.round(ht));
        if (w * ht > 50e6) throw Error('That output size is too large.');
        const type = outputType(file);
        const blob = await toBlob(draw(source.image, w, ht, { type }), type, .92);
        return { name: `${baseName(file.name)}-${w}x${ht}.${EXT[type]}`, blob, note: `${source.width}×${source.height} → ${w}×${ht} · ${size(blob.size)}` };
      }
    });
    ui.row(mode, width, height, percent);
    ui.add(keepLabel);
    finish();
  });

  tool('image-cropper', ui => {
    let source, file, box, stage, frame;
    const ratio = ui.select('Shape', [['free', 'Free'], ['1', 'Square 1:1'], ['1.7778', '16:9'], ['0.5625', '9:16 (Story)'], ['0.8', '4:5 (Instagram)'], ['1.3333', '4:3']]);
    const apply = () => {
      const { x, y, w, h: ht } = box;
      Object.assign(frame.style, { left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: ht * 100 + '%' });
    };
    // box is stored as fractions of the picture.
    const reset = () => {
      if (!source) return;
      const r = Number(ratio.control.value);
      let w = .8, ht = .8;
      if (r) {
        const picture = source.width / source.height;
        if (r > picture) { w = .9; ht = w * picture / r; }
        else { ht = .9; w = ht * r / picture; }
      }
      box = { x: (1 - w) / 2, y: (1 - ht) / 2, w, h: ht };
      apply();
    };
    ui.drop({ accept: 'image/*,.heic,.heif', hint: 'JPG, PNG, WebP or HEIC', onFiles: async ([f]) => {
      ui.say('Opening image…');
      source = await loadImage(f); file = f;
      frame = h('div', { class: 'box' }, h('div', { class: 'handle' }));
      stage.replaceChildren(h('img', { src: source.url, alt: 'Image to crop', draggable: false }), frame);
      stage.hidden = false;
      reset();
      ui.clear();
      ui.say('Drag the box to move it. Drag the blue corner to resize.');
      let drag;
      frame.addEventListener('pointerdown', e => {
        e.preventDefault();
        frame.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, start: { ...box }, resize: e.target !== frame };
      });
      frame.addEventListener('pointermove', e => {
        if (!drag) return;
        const rect = stage.getBoundingClientRect(), s = drag.start;
        const dx = (e.clientX - drag.x) / rect.width, dy = (e.clientY - drag.y) / rect.height;
        if (!drag.resize) {
          box.x = Math.min(1 - s.w, Math.max(0, s.x + dx));
          box.y = Math.min(1 - s.h, Math.max(0, s.y + dy));
        } else {
          let w = Math.min(1 - s.x, Math.max(.05, s.w + dx)), ht = Math.min(1 - s.y, Math.max(.05, s.h + dy));
          const r = Number(ratio.control.value);
          if (r) {
            const picture = source.width / source.height;
            ht = w * picture / r;
            if (ht > 1 - s.y) { ht = 1 - s.y; w = ht * r / picture; }
          }
          box = { x: s.x, y: s.y, w, h: ht };
        }
        apply();
      });
      ['pointerup', 'pointercancel'].forEach(n => frame.addEventListener(n, () => { drag = null; }));
    } });
    ui.row(ratio);
    stage = ui.add(h('div', { class: 'tp-crop', hidden: true }));
    ratio.control.addEventListener('change', reset);
    ui.actions(ui.button('Crop image', async () => {
      if (!source) throw Error('Please choose an image first.');
      const crop = { x: Math.round(box.x * source.width), y: Math.round(box.y * source.height), w: Math.max(1, Math.round(box.w * source.width)), h: Math.max(1, Math.round(box.h * source.height)) };
      const type = outputType(file);
      const blob = await toBlob(draw(source.image, crop.w, crop.h, { type, crop }), type, .92);
      await showFiles(ui, [{ name: `${baseName(file.name)}-cropped.${EXT[type]}`, blob, note: `${crop.w}×${crop.h} · ${size(blob.size)}` }]);
      ui.say('Cropped image ready.', 'ok');
    }), ui.button('Reset box', reset, 'alt'));
  });

  // An .ico file is a small header followed by PNG images.
  const makeIco = async entries => {
    const data = await Promise.all(entries.map(async e => new Uint8Array(await e.blob.arrayBuffer())));
    const header = new DataView(new ArrayBuffer(6 + 16 * entries.length));
    header.setUint16(2, 1, true);
    header.setUint16(4, entries.length, true);
    let offset = header.byteLength;
    entries.forEach((e, i) => {
      const at = 6 + 16 * i;
      header.setUint8(at, e.px);
      header.setUint8(at + 1, e.px);
      header.setUint16(at + 4, 1, true);
      header.setUint16(at + 6, 32, true);
      header.setUint32(at + 8, data[i].length, true);
      header.setUint32(at + 12, offset, true);
      offset += data[i].length;
    });
    return new Blob([header, ...data], { type: 'image/x-icon' });
  };

  tool('favicon-generator', ui => {
    let source;
    ui.drop({ accept: 'image/*', hint: 'Best: a square logo, 512×512 or larger', onFiles: async ([f]) => {
      source = await loadImage(f);
      ui.clear();
      ui.say(`${f.name} selected (${source.width}×${source.height}).`);
    } });
    ui.actions(ui.button('Generate favicons', async () => {
      if (!source) throw Error('Please choose an image first.');
      const sizes = [[16, 'favicon-16x16.png'], [32, 'favicon-32x32.png'], [48, 'favicon-48x48.png'], [180, 'apple-touch-icon.png'], [192, 'android-chrome-192x192.png'], [512, 'android-chrome-512x512.png']];
      const results = [];
      for (const [px, name] of sizes) {
        // Fit inside a transparent square so logos are never stretched.
        const canvas = h('canvas', { width: px, height: px }), ctx = canvas.getContext('2d');
        const s = Math.min(px / source.width, px / source.height), w = source.width * s, ht = source.height * s;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source.image, (px - w) / 2, (px - ht) / 2, w, ht);
        results.push({ px, name, blob: await toBlob(canvas, 'image/png'), note: `${px}×${px}` });
      }
      const ico = await makeIco(results.slice(0, 3));
      results.unshift({ name: 'favicon.ico', blob: ico, note: '16, 32 and 48 px in one file' });
      await showFiles(ui, results);
      const code = '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">';
      ui.out.append(h('strong', {}, 'Add this inside <head>'), h('div', { class: 'tp-result tp-code' }, code), h('div', { class: 'tp-actions' }, ui.copyButton(() => code, 'Copy code')));
      ui.say('Favicon package ready.', 'ok');
    }));
  });
})();
