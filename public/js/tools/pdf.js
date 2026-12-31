/* PDF and document tools. Files are processed in the browser. */
(() => {
  'use strict';
  const { h, size, baseName, load, download, tool } = window.NX;
  const pdfLib = async () => {
    await load('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js');
    return window.PDFLib.PDFDocument;
  };
  const pdfJs = async () => {
    const base = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
    await load(base + 'pdf.min.js');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    return window.pdfjsLib;
  };
  const openPdf = async file => {
    const PDFDocument = await pdfLib();
    try { return await PDFDocument.load(await file.arrayBuffer()); }
    catch (error) {
      throw Error(file.name + (/encrypt/i.test(error.message) ? ' is password protected. Please remove the password first.' : ' is not a readable PDF.'));
    }
  };
  const openForRender = async file => {
    const lib = await pdfJs();
    try { return await lib.getDocument({ data: await file.arrayBuffer() }).promise; }
    catch (error) {
      throw Error(file.name + (error.name === 'PasswordException' ? ' is password protected.' : ' is not a readable PDF.'));
    }
  };
  const done = (ui, name, bytes, message) => {
    const blob = new Blob([bytes], { type: 'application/pdf' });
    ui.out.replaceChildren(h('div', { class: 'tp-actions' }, ui.button(`Download ${name} (${size(blob.size)})`, () => download(name, blob))));
    ui.say(message, 'ok');
  };

  // File list that the user can reorder.
  const orderedList = (ui, files, redraw) => files.map((file, i) => {
    const move = step => { [files[i], files[i + step]] = [files[i + step], files[i]]; redraw(); };
    const button = (label, title, fn, disabled) => h('button', { type: 'button', class: 'tp-btn alt tp-mini', title, 'aria-label': title, disabled, onclick: fn }, label);
    return h('li', {}, h('span', { class: 'grow' }, `${i + 1}. ${file.name}`, h('small', {}, size(file.size))),
      button('↑', 'Move up', () => move(-1), i === 0),
      button('↓', 'Move down', () => move(1), i === files.length - 1),
      button('✕', 'Remove', () => { files.splice(i, 1); redraw(); }));
  });
  const collector = (ui, options) => {
    const files = [], list = h('ul', { class: 'tp-files' });
    const redraw = () => { list.replaceChildren(...orderedList(ui, files, redraw)); ui.clear(); };
    ui.drop({ ...options, multiple: true, onFiles: added => { files.push(...added); redraw(); } });
    ui.add(list);
    return files;
  };

  tool('pdf-merger', ui => {
    const files = collector(ui, { accept: 'application/pdf,.pdf', hint: 'Add two or more PDFs, then set their order' });
    ui.actions(ui.button('Merge PDFs', async () => {
      if (files.length < 2) throw Error('Please add at least two PDF files.');
      ui.say('Merging…');
      const out = await (await pdfLib()).create();
      for (const file of files) {
        const source = await openPdf(file);
        (await out.copyPages(source, source.getPageIndices())).forEach(p => out.addPage(p));
      }
      done(ui, 'merged.pdf', await out.save(), `Merged ${files.length} files into ${out.getPageCount()} pages.`);
    }));
  });

  const parseRanges = (text, total) => {
    const pages = [];
    text.split(',').map(s => s.trim()).filter(Boolean).forEach(part => {
      const match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
      const a = match && Number(match[1]), b = match && Number(match[2] || match[1]);
      if (!match || a < 1 || b < a || b > total) throw Error(`"${part}" is not a valid page or range. This PDF has ${total} page(s).`);
      for (let n = a; n <= b; n++) pages.push(n - 1);
    });
    if (!pages.length) throw Error('Please enter the pages, for example 1-3,5.');
    return [...new Set(pages)];
  };

  tool('pdf-splitter', ui => {
    let file, source;
    const info = h('small', { class: 'muted' });
    ui.drop({ accept: 'application/pdf,.pdf', hint: 'One PDF file', onFiles: async ([f]) => {
      file = f; source = null; ui.clear();
      source = await openPdf(f);
      info.textContent = `${f.name} — ${source.getPageCount()} page(s)`;
    } });
    ui.add(info);
    const pages = ui.input('Pages to extract', { placeholder: 'e.g. 1-3,5' });
    ui.add(pages);
    ui.actions(ui.button('Extract pages', async () => {
      if (!source) throw Error('Please choose a PDF first.');
      const wanted = parseRanges(pages.control.value, source.getPageCount());
      const out = await (await pdfLib()).create();
      (await out.copyPages(source, wanted)).forEach(p => out.addPage(p));
      done(ui, `${baseName(file.name)}-pages.pdf`, await out.save(), `Extracted ${wanted.length} page(s).`);
    }));
  });

  tool('image-to-pdf', ui => {
    const files = collector(ui, { accept: 'image/*', hint: 'JPG, PNG, WebP, GIF — one image per page' });
    const page = ui.select('Page size', [['fit', 'Same as image'], ['a4', 'A4'], ['letter', 'US Letter']]);
    const margin = ui.select('Margin', [['0', 'None'], ['24', 'Small'], ['48', 'Large']]);
    ui.row(page, margin);
    ui.actions(ui.button('Create PDF', async () => {
      if (!files.length) throw Error('Please add at least one image.');
      const pdf = await (await pdfLib()).create();
      for (const [i, file] of files.entries()) {
        ui.say(`Adding image ${i + 1} of ${files.length}…`);
        // PNG files are embedded as they are. Other images are re-drawn, which also applies phone rotation.
        let png = file.type === 'image/png';
        let bytes = png ? await file.arrayBuffer() : null;
        if (!bytes) {
          const url = URL.createObjectURL(file), image = new Image();
          image.src = url;
          try { await image.decode(); } catch { throw Error(file.name + ' is not a readable image.'); }
          const canvas = h('canvas', { width: image.naturalWidth, height: image.naturalHeight });
          canvas.getContext('2d').drawImage(image, 0, 0);
          png = file.type !== 'image/jpeg';
          const blob = await new Promise(r => canvas.toBlob(r, png ? 'image/png' : 'image/jpeg', .92));
          bytes = await blob.arrayBuffer();
          URL.revokeObjectURL(url);
        }
        const image = png ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
        const m = Number(margin.control.value);
        let [w, ht] = page.control.value === 'a4' ? [595.28, 841.89] : page.control.value === 'letter' ? [612, 792] : [image.width + 2 * m, image.height + 2 * m];
        if (page.control.value !== 'fit' && image.width > image.height) [w, ht] = [ht, w];
        const s = page.control.value === 'fit' ? 1 : Math.min((w - 2 * m) / image.width, (ht - 2 * m) / image.height);
        pdf.addPage([w, ht]).drawImage(image, { x: (w - image.width * s) / 2, y: (ht - image.height * s) / 2, width: image.width * s, height: image.height * s });
      }
      done(ui, 'images.pdf', await pdf.save(), `PDF created with ${files.length} page(s).`);
    }));
  });

  tool('pdf-to-image', ui => {
    let file;
    const info = h('small', { class: 'muted' });
    ui.drop({ accept: 'application/pdf,.pdf', hint: 'One PDF file', onFiles: ([f]) => { file = f; info.textContent = `${f.name} (${size(f.size)})`; ui.clear(); } });
    ui.add(info);
    const format = ui.select('Image format', [['image/jpeg', 'JPG'], ['image/png', 'PNG']]);
    const quality = ui.select('Resolution', [['1.5', 'Standard'], ['2', 'High'], ['3', 'Very high']], '2');
    ui.row(format, quality);
    ui.actions(ui.button('Convert to images', async () => {
      if (!file) throw Error('Please choose a PDF first.');
      ui.say('Opening PDF…');
      const pdf = await openForRender(file);
      const results = [], type = format.control.value;
      const list = h('ul', { class: 'tp-files' });
      ui.out.replaceChildren(list);
      for (let n = 1; n <= pdf.numPages; n++) {
        ui.say(`Converting page ${n} of ${pdf.numPages}…`);
        const page = await pdf.getPage(n);
        let viewport = page.getViewport({ scale: Number(quality.control.value) });
        const limit = Math.sqrt(16e6 / (viewport.width * viewport.height));
        if (limit < 1) viewport = page.getViewport({ scale: Number(quality.control.value) * limit });
        const canvas = h('canvas', { width: Math.floor(viewport.width), height: Math.floor(viewport.height) });
        await page.render({ canvasContext: canvas.getContext('2d'), viewport, background: '#ffffff' }).promise;
        const blob = await new Promise(r => canvas.toBlob(r, type, .92));
        const name = `${baseName(file.name)}-page-${n}.${type === 'image/png' ? 'png' : 'jpg'}`;
        results.push({ name, blob });
        list.append(h('li', {}, h('img', { src: URL.createObjectURL(blob), alt: '' }), h('span', { class: 'grow' }, name, h('small', {}, size(blob.size))),
          h('button', { type: 'button', class: 'tp-btn tp-mini', onclick: () => download(name, blob) }, 'Download')));
      }
      if (results.length > 1) ui.out.append(h('div', { class: 'tp-actions' }, ui.button('Download all (ZIP)', async () => {
        await load('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
        const zip = new window.JSZip();
        results.forEach(r => zip.file(r.name, r.blob));
        download(baseName(file.name) + '-images.zip', await zip.generateAsync({ type: 'blob' }));
      })));
      ui.say(`${results.length} page(s) converted.`, 'ok');
    }));
  });

  tool('text-extractor', ui => {
    let file;
    const info = h('small', { class: 'muted' });
    ui.drop({ accept: '.txt,.md,.csv,.pdf,.docx', hint: 'PDF, Word (.docx), TXT, MD or CSV', onFiles: ([f]) => { file = f; info.textContent = `${f.name} (${size(f.size)})`; ui.clear(); } });
    ui.add(info);
    ui.actions(ui.button('Extract text', async () => {
      if (!file) throw Error('Please choose a file first.');
      const name = file.name.toLowerCase();
      ui.say('Reading file…');
      let text = '';
      if (/\.(txt|md|csv)$/.test(name)) text = await file.text();
      else if (name.endsWith('.pdf')) {
        const pdf = await openForRender(file);
        for (let n = 1; n <= pdf.numPages; n++) {
          const content = await (await pdf.getPage(n)).getTextContent();
          text += content.items.map(i => i.str + (i.hasEOL ? '\n' : '')).join('') + '\n\n';
        }
      } else if (name.endsWith('.docx')) {
        await load('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js');
        try { text = (await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value; }
        catch { throw Error('This Word file could not be read.'); }
      } else throw Error('Supported files: PDF, DOCX, TXT, MD and CSV.');
      text = text.trim();
      if (!text) throw Error('No selectable text found. Scanned pages (pictures of text) are not supported.');
      ui.result(text, { file: baseName(file.name) + '.txt' });
      ui.say('Text extracted.', 'ok');
    }));
  });

  tool('pdf-page-counter', ui => {
    ui.drop({ accept: 'application/pdf,.pdf', multiple: true, hint: 'One or more PDF files', onFiles: async files => {
      ui.say('Counting…');
      let total = 0;
      const rows = [];
      for (const file of files) {
        try {
          const pages = (await openPdf(file)).getPageCount();
          total += pages;
          rows.push([file.name, `${pages} page(s) · ${size(file.size)}`]);
        } catch (error) { rows.push([file.name, error.message]); }
      }
      ui.out.replaceChildren(ui.stats([['Files', files.length], ['Total pages', total]]),
        h('ul', { class: 'tp-files' }, rows.map(([name, note]) => h('li', {}, h('span', { class: 'grow' }, name, h('small', {}, note))))));
      ui.say('Done.', 'ok');
    } });
  });
})();
