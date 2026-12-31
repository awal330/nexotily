/* SEO and website tools. */
(() => {
  'use strict';
  const { h, tool } = window.NX;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  const validUrl = (value, label = 'URL') => {
    try {
      const url = new URL(value.trim());
      if (!/^https?:$/.test(url.protocol)) throw 0;
      return url.href;
    } catch { throw Error(`Please enter a full ${label} starting with https://`); }
  };

  tool(['meta-tag-generator', 'open-graph-preview'], (ui, slug) => {
    const title = ui.input('Page title', { placeholder: 'My page title', maxLength: 120 });
    const desc = ui.area('Description', { placeholder: 'One or two sentences about the page', style: 'min-height:90px', maxLength: 320 });
    const url = ui.input('Page URL', { type: 'url', placeholder: 'https://example.com/page' });
    const image = ui.input('Image URL (optional, 1200×630)', { type: 'url', placeholder: 'https://example.com/cover.jpg' });
    ui.add(title, desc, url, image);
    const hint = h('small', { class: 'muted' });
    ui.add(hint);
    const preview = h('div', { class: 'tp-social' });
    if (slug === 'open-graph-preview') ui.add(preview);
    const update = () => {
      hint.textContent = `Title: ${title.control.value.length} characters (aim for 50–60) · Description: ${desc.control.value.length} characters (aim for 120–160)`;
      let host = 'example.com';
      try { host = new URL(url.control.value).hostname; } catch { /* keep the placeholder */ }
      const img = h('img', { alt: '' });
      if (/^https?:\/\//.test(image.control.value)) img.src = image.control.value;
      preview.replaceChildren(img, h('div', {}, h('small', {}, host), h('b', {}, title.control.value || 'Your page title'), desc.control.value || 'Your description appears here.'));
    };
    [title, desc, url, image].forEach(f => f.control.addEventListener('input', update));
    update();
    ui.actions(ui.button('Generate tags', () => {
      const t = title.control.value.trim(), d = desc.control.value.trim();
      if (!t || !d) throw Error('Please enter a title and a description.');
      const u = validUrl(url.control.value, 'page URL');
      const i = image.control.value.trim() ? validUrl(image.control.value, 'image URL') : '';
      const lines = slug === 'meta-tag-generator'
        ? [`<title>${esc(t)}</title>`, `<meta name="description" content="${esc(d)}">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<link rel="canonical" href="${esc(u)}">`]
        : [];
      lines.push(`<meta property="og:type" content="website">`, `<meta property="og:title" content="${esc(t)}">`,
        `<meta property="og:description" content="${esc(d)}">`, `<meta property="og:url" content="${esc(u)}">`);
      if (i) lines.push(`<meta property="og:image" content="${esc(i)}">`);
      lines.push(`<meta name="twitter:card" content="${i ? 'summary_large_image' : 'summary'}">`, `<meta name="twitter:title" content="${esc(t)}">`, `<meta name="twitter:description" content="${esc(d)}">`);
      if (i) lines.push(`<meta name="twitter:image" content="${esc(i)}">`);
      ui.result(lines.join('\n'), { file: 'meta-tags.html', code: true });
      ui.say('Copy these tags into the <head> of your page.', 'ok');
    }));
  });

  tool('sitemap-generator', ui => {
    const urls = ui.area('Page URLs (one per line)', { placeholder: 'https://example.com/\nhttps://example.com/about', class: 'tp-code' });
    const dated = h('input', { type: 'checkbox' });
    ui.add(urls, h('label', { class: 'tp-check' }, dated, "Add today's date as lastmod"));
    ui.actions(ui.button('Generate sitemap', () => {
      const lines = urls.control.value.split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) throw Error('Please add at least one URL.');
      const list = [...new Set(lines.map(line => validUrl(line, `URL (problem: "${line}")`)))];
      if (list.length > 50000) throw Error('A sitemap can hold at most 50,000 URLs.');
      const date = dated.checked ? `\n    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>` : '';
      ui.result('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        list.map(u => `  <url>\n    <loc>${esc(u)}</loc>${date}\n  </url>`).join('\n') + '\n</urlset>\n', { file: 'sitemap.xml', code: true });
      ui.say(list.length + ' URL(s) added. Upload sitemap.xml to your website root.', 'ok');
    }));
  });

  tool('schema-markup-generator', ui => {
    const forms = {
      Article: [['headline', 'Headline'], ['author', 'Author name'], ['datePublished', 'Publish date', 'date'], ['image', 'Image URL'], ['url', 'Page URL']],
      Organization: [['name', 'Organization name'], ['url', 'Website URL'], ['logo', 'Logo URL']],
      LocalBusiness: [['name', 'Business name'], ['address', 'Street address'], ['city', 'City'], ['country', 'Country'], ['telephone', 'Phone'], ['url', 'Website URL']],
      Product: [['name', 'Product name'], ['description', 'Description'], ['image', 'Image URL'], ['price', 'Price', 'number'], ['currency', 'Currency (e.g. USD)']],
      FAQPage: [['faq', 'One per line: Question | Answer', 'area']],
      WebPage: [['name', 'Page title'], ['description', 'Description'], ['url', 'Page URL']]
    };
    const type = ui.select('Schema type', Object.keys(forms));
    ui.row(type);
    const holder = ui.add(h('div', { class: 'tp-stack' }));
    let fields = {};
    const draw = () => {
      fields = {};
      holder.replaceChildren(...forms[type.control.value].map(([key, label, kind]) => {
        const f = kind === 'area' ? ui.area(label, { placeholder: 'What is this? | It is …' }) : ui.input(label, { type: kind || 'text' });
        fields[key] = f.control;
        return f;
      }));
      ui.clear();
    };
    type.control.addEventListener('change', draw);
    draw();
    ui.actions(ui.button('Generate JSON-LD', () => {
      const kind = type.control.value, v = {};
      Object.entries(fields).forEach(([k, c]) => { if (c.value.trim()) v[k] = c.value.trim(); });
      if (!Object.keys(v).length) throw Error('Please fill in the fields first.');
      let data = { '@context': 'https://schema.org', '@type': kind };
      if (kind === 'FAQPage') {
        const rows = (v.faq || '').split('\n').filter(l => l.trim());
        if (rows.some(l => !l.includes('|'))) throw Error('Each line needs a question, then |, then the answer.');
        data.mainEntity = rows.map(l => ({ '@type': 'Question', name: l.slice(0, l.indexOf('|')).trim(), acceptedAnswer: { '@type': 'Answer', text: l.slice(l.indexOf('|') + 1).trim() } }));
      } else if (kind === 'LocalBusiness') {
        const { address, city, country, ...rest } = v;
        data = { ...data, ...rest };
        if (address || city || country) data.address = { '@type': 'PostalAddress', streetAddress: address, addressLocality: city, addressCountry: country };
      } else if (kind === 'Product') {
        const { price, currency, ...rest } = v;
        data = { ...data, ...rest };
        if (price) data.offers = { '@type': 'Offer', price, priceCurrency: (currency || 'USD').toUpperCase() };
      } else {
        Object.assign(data, v);
        if (v.author) data.author = { '@type': 'Person', name: v.author };
      }
      ui.result('<script type="application/ld+json">\n' + JSON.stringify(data, null, 2).replace(/</g, '\\u003c') + '\n</script>', { file: 'schema.html', code: true });
      ui.say('Test the result with Google Rich Results Test before publishing.', 'ok');
    }));
  });
})();
