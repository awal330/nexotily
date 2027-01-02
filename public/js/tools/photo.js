/* Photo tools: exact-size compressor, job application resizer and passport photo maker.
   Everything runs in the browser; files are never uploaded. */
(() => {
  'use strict';
  const { h, size, baseName, load, download, tool } = window.NX;
  const DPI = 300;
  const ACCEPT = 'image/*,.heic,.heif';
  const isHeic = file => /\.(heic|heif)$/i.test(file.name) || /hei[cf]/.test(file.type);
  const mmToPx = mm => Math.round(mm / 25.4 * DPI);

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
    return { image, width: image.naturalWidth || 512, height: image.naturalHeight || 512 };
  };

  const blank = (width, height) => {
    const canvas = h('canvas', { width, height }), ctx = canvas.getContext('2d');
    if (!ctx) throw Error('This image is too large for your browser.');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    return canvas;
  };

  const jpeg = (canvas, quality) => new Promise((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(Error('This image is too large to export.')), 'image/jpeg', quality));

  // Best JPEG quality between low and high that fits in maxBytes, or null.
  const fit = async (canvas, maxBytes, low, high = .95) => {
    let best = await jpeg(canvas, high);
    if (best.size <= maxBytes) return best;
    best = await jpeg(canvas, low);
    if (best.size > maxBytes) return null;
    for (let i = 0; i < 7; i++) {
      const mid = (low + high) / 2, blob = await jpeg(canvas, mid);
      if (blob.size <= maxBytes) { best = blob; low = mid; } else high = mid;
    }
    return best;
  };

  // Marks the JPEG as 300 DPI so it prints at the intended physical size.
  const withDpi = async blob => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes[3] !== 0xE0 || String.fromCharCode(...bytes.slice(6, 10)) !== 'JFIF') return blob;
    bytes.set([1, DPI >> 8, DPI & 255, DPI >> 8, DPI & 255], 13);
    return new Blob([bytes], { type: 'image/jpeg' });
  };

  const maxBytesFrom = field => {
    const kb = field.control.valueAsNumber;
    if (!(kb >= 5 && kb <= 10240)) throw Error('Maximum size must be between 5 and 10240 KB.');
    return Math.floor(kb * 1024);
  };

  const fileItem = (name, blob, note) => h('li', {},
    h('img', { src: URL.createObjectURL(blob), alt: '' }),
    h('span', { class: 'grow' }, name, h('small', {}, note)),
    h('button', { type: 'button', class: 'tp-btn tp-mini', onclick: () => download(name, blob) }, 'Download'));

  // Fixed-shape frame: drag to move the photo, slider to zoom.
  const framer = (ui, label) => {
    const canvas = h('canvas', { class: 'tp-frame', role: 'img', 'aria-label': label });
    const zoom = ui.input('Zoom', { type: 'range', min: '0.4', max: '5', step: '0.01', value: '1' });
    const box = h('div', { class: 'tp-stack', hidden: true }, canvas, h('small', { class: 'tp-hint' }, 'Drag the photo to move it. Use the slider to zoom.'), zoom);
    let source, shape = { w: 1, h: 1 }, guide = null, center, drag;

    const paint = (ctx, width, height) => {
      const scale = Math.max(width / source.width, height / source.height) * Number(zoom.control.value);
      ctx.drawImage(source.image, width / 2 - center.x * scale, height / 2 - center.y * scale, source.width * scale, source.height * scale);
      return scale;
    };
    const draw = () => {
      if (!source) return;
      const ratio = shape.w / shape.h;
      canvas.width = ratio >= 1 ? 800 : Math.round(800 * ratio);
      canvas.height = ratio >= 1 ? Math.round(800 / ratio) : 800;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      paint(ctx, canvas.width, canvas.height);
      if (guide) {
        // Head guide: the top of the head and the chin belong between the two ovals.
        ctx.strokeStyle = '#155eef';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 9]);
        guide.forEach(part => {
          const ry = canvas.height * part / 2;
          ctx.beginPath();
          ctx.ellipse(canvas.width / 2, canvas.height * .48, ry * .74, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    };
    zoom.control.addEventListener('input', draw);
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag || !source) return;
      const rect = canvas.getBoundingClientRect(), unit = canvas.width / rect.width;
      const scale = Math.max(canvas.width / source.width, canvas.height / source.height) * Number(zoom.control.value);
      center.x = Math.min(source.width, Math.max(0, center.x - (e.clientX - drag.x) * unit / scale));
      center.y = Math.min(source.height, Math.max(0, center.y - (e.clientY - drag.y) * unit / scale));
      drag = { x: e.clientX, y: e.clientY };
      draw();
    });
    ['pointerup', 'pointercancel'].forEach(name => canvas.addEventListener(name, () => { drag = null; }));

    return {
      box,
      get ready() { return Boolean(source); },
      async open(file) {
        source = await loadImage(file);
        center = { x: source.width / 2, y: source.height / 2 };
        zoom.control.value = '1';
        box.hidden = false;
        draw();
      },
      shape(w, ht, ovals = null) { shape = { w, h: ht }; guide = ovals; draw(); },
      render(width, height) {
        if (!source) throw Error('Please choose a photo first.');
        const out = blank(width, height);
        paint(out.getContext('2d'), width, height);
        return out;
      }
    };
  };

  const pixelInput = (ui, label, value) => ui.input(label, { type: 'number', value: String(value), min: '20', max: '4000' });
  const pixels = field => {
    const value = Math.round(field.control.valueAsNumber);
    if (!(value >= 20 && value <= 4000)) throw Error('Width and height must be between 20 and 4000 pixels.');
    return value;
  };

  // ---------- 1. Compress to an exact size ----------
  const compressTo = async (source, maxBytes) => {
    let scale = Math.min(1, Math.sqrt(16e6 / (source.width * source.height)));
    for (;;) {
      const width = Math.max(1, Math.round(source.width * scale)), height = Math.max(1, Math.round(source.height * scale));
      const canvas = blank(width, height);
      canvas.getContext('2d').drawImage(source.image, 0, 0, width, height);
      const small = Math.min(width, height) <= 60;
      const blob = await fit(canvas, maxBytes, small ? .05 : .5);
      if (blob) return { blob, width, height };
      if (small) throw Error('This image cannot be made that small. Try a larger size.');
      const test = await jpeg(canvas, .5);
      scale *= Math.min(.93, Math.max(.4, Math.sqrt(maxBytes / test.size)));
    }
  };

  tool('compress-image-to-kb', ui => {
    let files = [];
    const chosen = h('ul', { class: 'tp-files' });
    ui.drop({ accept: ACCEPT, multiple: true, hint: 'JPG, PNG, WebP or HEIC', onFiles: list => {
      files = list;
      chosen.replaceChildren(...list.map(f => h('li', {}, h('span', { class: 'grow' }, f.name, h('small', {}, size(f.size))))));
      ui.clear();
    } });
    ui.add(chosen);
    const limit = ui.input('Maximum size (KB)', { type: 'number', value: '100', min: '5', max: '10240' });
    const presets = h('div', { class: 'tp-chips' }, [20, 50, 100, 200, 500].map(kb =>
      h('button', { type: 'button', onclick: () => { limit.control.value = kb; } }, kb + ' KB')));
    ui.add(presets);
    ui.row(limit);
    ui.actions(ui.button('Compress to size', async () => {
      if (!files.length) throw Error('Please choose at least one image.');
      const max = maxBytesFrom(limit), items = [], failed = [];
      for (const [i, file] of files.entries()) {
        ui.say(`Processing ${i + 1} of ${files.length}…`);
        try {
          if (file.type === 'image/jpeg' && file.size <= max) {
            items.push(fileItem(file.name, file, `Already under the limit — original kept (${size(file.size)})`));
            continue;
          }
          const source = await loadImage(file);
          const { blob, width, height } = await compressTo(source, max);
          items.push(fileItem(`${baseName(file.name)}-${limit.control.value}kb.jpg`, blob, `${size(file.size)} → ${size(blob.size)} · ${width}×${height}`));
        } catch (error) { failed.push(error.message); }
      }
      if (!items.length) throw Error(failed.join(' '));
      ui.out.replaceChildren(h('ul', { class: 'tp-files' }, items));
      ui.say(failed.length ? failed.join(' ') : `${items.length} image(s) ready.`, failed.length ? 'err' : 'ok');
    }));
  });

  // ---------- 2. Job application photo and signature ----------
  // Whitens the paper behind a signature.
  const cleanPaper = canvas => {
    const ctx = canvas.getContext('2d'), data = ctx.getImageData(0, 0, canvas.width, canvas.height), px = data.data;
    const light = new Uint8Array(px.length / 4);
    for (let i = 0; i < light.length; i++) light[i] = px[i * 4] * .299 + px[i * 4 + 1] * .587 + px[i * 4 + 2] * .114;
    const paper = light.slice().sort()[Math.floor(light.length * .7)];
    for (let i = 0; i < light.length; i++) {
      if (light[i] > paper * .8) px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
    }
    ctx.putImageData(data, 0, 0);
  };

  tool('job-photo-signature-resizer', ui => {
    const PRESETS = {
      bd: { photo: [300, 300, 100], sign: [300, 80, 60] },
      custom: null
    };
    const preset = ui.select('Requirement', [['bd', 'Bangladesh government jobs (Teletalk)'], ['custom', 'Custom size']]);
    ui.row(preset);
    const part = (title, file, [width, height, kb], isSign) => {
      ui.add(h('strong', {}, title));
      const view = framer(ui, title + ' preview');
      const w = pixelInput(ui, 'Width (px)', width), ht = pixelInput(ui, 'Height (px)', height);
      const limit = ui.input('Maximum size (KB)', { type: 'number', value: String(kb), min: '5', max: '10240' });
      const clean = h('input', { type: 'checkbox', checked: true });
      const reshape = () => { const a = w.control.valueAsNumber, b = ht.control.valueAsNumber; if (a >= 20 && b >= 20) view.shape(a, b); };
      [w, ht].forEach(f => f.control.addEventListener('input', reshape));
      view.shape(width, height);
      ui.drop({ accept: ACCEPT, hint: isSign ? 'A photo of your signature on white paper' : 'A clear front-facing photo', onFiles: async ([f]) => {
        ui.say('Opening…');
        await view.open(f);
        ui.clear();
      } });
      ui.add(view.box);
      ui.row(w, ht, limit);
      if (isSign) ui.add(h('label', { class: 'tp-check' }, clean, 'Make the paper background white'));
      ui.actions(ui.button(`Create ${title.toLowerCase()}`, async () => {
        const canvas = view.render(pixels(w), pixels(ht));
        if (isSign && clean.checked) cleanPaper(canvas);
        const blob = await fit(canvas, maxBytesFrom(limit), .05, .95);
        if (!blob) throw Error('These pixel dimensions cannot fit in that size. Raise the KB limit.');
        ui.out.querySelector(`[data-part="${file}"]`)?.remove();
        const list = h('ul', { class: 'tp-files', 'data-part': file }, fileItem(`${file}-${canvas.width}x${canvas.height}.jpg`, blob, `${canvas.width}×${canvas.height} px · ${size(blob.size)}`));
        ui.out.append(list);
        ui.say(`${title} ready. It is listed at the bottom.`, 'ok');
      }));
      return ([a, b, c]) => { w.control.value = a; ht.control.value = b; limit.control.value = c; reshape(); };
    };
    const setPhoto = part('Photo', 'photo', PRESETS.bd.photo, false);
    const setSign = part('Signature', 'signature', PRESETS.bd.sign, true);
    preset.control.addEventListener('change', () => {
      const chosen = PRESETS[preset.control.value];
      if (chosen) { setPhoto(chosen.photo); setSign(chosen.sign); }
    });
  });

  // ---------- 3. Passport and visa photo ----------
  // mm: printed size. head: accepted chin-to-crown height in mm. px: digital upload size.
  const COUNTRIES = [
    { id: 'us', name: 'USA passport / visa — 2×2 in', mm: [50.8, 50.8], head: [25, 35] },
    { id: 'usd', name: 'USA visa (DS-160) upload — 600×600 px', px: [600, 600], frac: [.5, .69], kb: 240 },
    { id: 'uk', name: 'United Kingdom — 35×45 mm', mm: [35, 45], head: [29, 34] },
    { id: 'eu', name: 'Schengen / Europe — 35×45 mm', mm: [35, 45], head: [32, 36] },
    { id: 'in', name: 'India — 35×45 mm', mm: [35, 45], frac: [.7, .8] },
    { id: 'ind', name: 'India passport upload — 630×810 px', px: [630, 810], frac: [.7, .8], kb: 250 },
    { id: 'ca', name: 'Canada — 50×70 mm', mm: [50, 70], head: [31, 36] },
    { id: 'au', name: 'Australia — 35×45 mm', mm: [35, 45], head: [32, 36] },
    { id: 'cn', name: 'China — 33×48 mm', mm: [33, 48], head: [28, 33] },
    { id: 'my', name: 'Malaysia — 35×50 mm', mm: [35, 50] },
    { id: 'pp', name: 'Passport size — 35×45 mm', mm: [35, 45], head: [32, 36] },
    { id: 'st', name: 'Stamp size — 20×25 mm', mm: [20, 25] },
    { id: 'custom', name: 'Custom size (mm)' }
  ];

  // Repeats the photo on a paper sheet in whichever orientation holds more copies.
  const sheet = (photo, paperW, paperH) => {
    const gap = 30, count = (paper, side) => Math.floor((paper - gap) / (side + gap));
    let best;
    [[paperW, paperH], [paperH, paperW]].forEach(([w, ht]) => {
      const cols = count(w, photo.width), rows = count(ht, photo.height);
      if (!best || cols * rows > best.cols * best.rows) best = { w, ht, cols, rows };
    });
    const total = best.cols * best.rows;
    if (!total) return null;
    const canvas = blank(best.w, best.ht), ctx = canvas.getContext('2d');
    const left = (best.w - best.cols * (photo.width + gap) + gap) / 2, top = (best.ht - best.rows * (photo.height + gap) + gap) / 2;
    ctx.strokeStyle = '#999';
    for (let i = 0; i < total; i++) {
      const x = Math.round(left + (i % best.cols) * (photo.width + gap)), y = Math.round(top + Math.floor(i / best.cols) * (photo.height + gap));
      ctx.drawImage(photo, x, y);
      ctx.strokeRect(x - .5, y - .5, photo.width + 1, photo.height + 1);
    }
    return { canvas, total };
  };

  tool('passport-photo-maker', ui => {
    const country = ui.select('Country and size', COUNTRIES.map(c => [c.id, c.name]));
    const mmW = ui.input('Width (mm)', { type: 'number', value: '35', min: '10', max: '100' });
    const mmH = ui.input('Height (mm)', { type: 'number', value: '45', min: '10', max: '100' });
    const info = h('small', { class: 'tp-hint' });
    const view = framer(ui, 'Passport photo preview');
    const spec = () => {
      const found = COUNTRIES.find(c => c.id === country.control.value);
      if (found.id !== 'custom') return found;
      const mm = [mmW.control.valueAsNumber, mmH.control.valueAsNumber];
      if (!mm.every(v => v >= 10 && v <= 100)) throw Error('Custom width and height must be between 10 and 100 mm.');
      return { ...found, mm };
    };
    const update = () => {
      mmW.hidden = mmH.hidden = country.control.value !== 'custom';
      let s;
      try { s = spec(); } catch { return; }
      const [w, ht] = s.px || s.mm;
      view.shape(w, ht, s.head ? s.head.map(v => v / s.mm[1]) : s.frac || null);
      info.textContent = (s.head ? `Head height (chin to top of head): ${s.head[0]}–${s.head[1]} mm. Fit the head between the two dotted ovals.`
        : s.frac ? 'Fit the head between the two dotted ovals.' : 'Keep the face centred with a little space above the head.');
    };
    [country, mmW, mmH].forEach(f => f.control.addEventListener('input', update));
    ui.row(country, mmW, mmH);
    ui.add(info);
    ui.drop({ accept: ACCEPT, hint: 'Front-facing photo against a plain wall', onFiles: async ([f]) => {
      ui.say('Opening…');
      await view.open(f);
      ui.clear();
    } });
    ui.add(view.box);
    update();
    ui.actions(ui.button('Create photo', async () => {
      const s = spec();
      const [width, height] = s.px || s.mm.map(mmToPx);
      const photo = view.render(width, height);
      ui.clear();
      ui.say('Creating your photo…');
      let blob = s.kb ? await fit(photo, s.kb * 1024, .3) : await jpeg(photo, .95);
      if (!blob) throw Error('Could not fit the photo in the size limit.');
      if (!s.px) blob = await withDpi(blob);
      const items = [fileItem(`passport-photo-${s.id}.jpg`, blob, `${width}×${height} px · ${size(blob.size)}${s.px ? ' · for online upload' : ' · 300 DPI'}`)];
      if (!s.px) {
        for (const [id, label, w, ht] of [['4x6', '4×6 inch print sheet', 1800, 1200], ['a4', 'A4 print sheet', 2480, 3508]]) {
          const page = sheet(photo, w, ht);
          if (page) items.push(fileItem(`passport-${s.id}-${id}-sheet.jpg`, await withDpi(await jpeg(page.canvas, .95)), `${label} · ${page.total} photos`));
        }
      }
      ui.out.replaceChildren(h('ul', { class: 'tp-files' }, items));
      ui.say('Ready. Print sheets at 100% (actual size), not "fit to page".', 'ok');
    }));
  });
})();
