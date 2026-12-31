/* Text, writing and developer tools. */
(() => {
  'use strict';
  const { h, load, copy, tool } = window.NX;
  const CDN = 'https://cdn.jsdelivr.net/npm/';

  tool(['ai-email-writer', 'paragraph-rewriter', 'text-summarizer', 'caption-generator', 'blog-title-generator'], (ui, slug) => {
    const [task, label, placeholder, button] = {
      'ai-email-writer': ['email', 'What should the email say?', 'e.g. Ask my manager for two days of leave next week', 'Write email'],
      'paragraph-rewriter': ['rewrite', 'Paragraph to rewrite', 'Paste your paragraph here', 'Rewrite'],
      'text-summarizer': ['summarize', 'Text to summarize', 'Paste a long article or note here', 'Summarize'],
      'caption-generator': ['caption', 'What is your post about?', 'e.g. A sunset photo from my village', 'Generate captions'],
      'blog-title-generator': ['title', 'Blog topic', 'e.g. Healthy breakfast ideas for students', 'Generate titles']
    }[slug];
    const text = ui.area(label, { placeholder, maxLength: 12000 });
    const counter = h('small', { class: 'muted' }, '0 / 12000 characters');
    text.control.addEventListener('input', () => { counter.textContent = text.control.value.length + ' / 12000 characters'; });
    ui.add(text, counter);
    ui.actions(ui.button(button, async () => {
      if (!text.control.value.trim()) throw Error('Please enter some text first.');
      ui.say('Writing… this can take a few seconds.');
      let response, data;
      try {
        response = await fetch('/api/ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task, text: text.control.value })
        });
        data = await response.json();
      } catch { throw Error('The AI service could not be reached. Please try again.'); }
      if (!response.ok || !data.result) throw Error('The AI service is busy or unavailable. Please try again shortly.');
      ui.result(String(data.result).trim(), { file: slug + '.txt' });
      ui.say('Done. Please check the text before using it.', 'ok');
    }));
  });

  tool(['word-counter', 'character-counter'], ui => {
    const text = ui.area('Your text', { placeholder: 'Type or paste your text here' });
    ui.add(text);
    ui.actions(ui.copyButton(() => text.control.value, 'Copy text'),
      ui.button('Clear', () => { text.control.value = ''; update(); }, 'alt'));
    const update = () => {
      const t = text.control.value;
      const words = (t.match(/[^\s]+/g) || []).length;
      ui.out.replaceChildren(ui.stats([
        ['Words', words],
        ['Characters', Array.from(t).length],
        ['Without spaces', Array.from(t.replace(/\s/g, '')).length],
        ['Sentences', (t.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/g) || []).filter(s => s.trim()).length],
        ['Paragraphs', t.split(/\n\s*\n/).filter(p => p.trim()).length],
        ['Reading time', words ? Math.ceil(words / 200) + ' min' : '0 min']
      ]));
    };
    text.control.addEventListener('input', update);
    update();
  });

  tool('text-case-converter', ui => {
    const text = ui.area('Your text', { placeholder: 'Type or paste your text here' });
    ui.add(text);
    const words = t => t.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(w => w.toLowerCase());
    const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
    const modes = {
      'UPPERCASE': t => t.toUpperCase(),
      'lowercase': t => t.toLowerCase(),
      'Title Case': t => t.toLowerCase().replace(/(^|[\s\-(\["])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
      'Sentence case': t => t.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
      'camelCase': t => words(t).map((w, i) => i ? cap(w) : w).join(''),
      'snake_case': t => words(t).join('_'),
      'kebab-case': t => words(t).join('-')
    };
    ui.actions(...Object.entries(modes).map(([name, convert]) => ui.button(name, () => {
      if (!text.control.value) throw Error('Please enter some text first.');
      ui.result(convert(text.control.value));
      ui.say(name + ' applied.', 'ok');
    }, 'alt')));
  });

  tool('markdown-to-html', ui => {
    const text = ui.area('Markdown', { placeholder: '# Heading\n\nWrite **bold**, _italic_, lists and [links](https://example.com).', class: 'tp-code' });
    ui.add(text);
    const render = async () => {
      if (!text.control.value.trim()) throw Error('Please enter some Markdown first.');
      await load(CDN + 'marked@12.0.2/marked.min.js');
      await load(CDN + 'dompurify@3.1.6/dist/purify.min.js');
      return window.DOMPurify.sanitize(window.marked.parse(text.control.value));
    };
    ui.actions(
      ui.button('Preview', async () => {
        const preview = h('div', { class: 'tp-result', style: 'white-space:normal' });
        preview.innerHTML = await render();
        ui.out.replaceChildren(preview);
        ui.say('Preview ready.', 'ok');
      }),
      ui.button('Show HTML code', async () => { ui.result(await render(), { file: 'page.html', code: true }); ui.say('HTML ready.', 'ok'); }, 'alt'));
  });

  tool('hashtag-generator', ui => {
    const topic = ui.input('Topic or keywords', { placeholder: 'e.g. travel photography' });
    const platform = ui.select('Platform', ['Instagram', 'Facebook', 'TikTok', 'YouTube', 'X']);
    const count = ui.select('How many', ['10', '15', '20', '25', '30'], '15');
    ui.add(topic);
    ui.row(platform, count);
    const sets = [
      [['ai', 'artificial intelligence', 'machine learning', 'chatgpt'], 'AI ArtificialIntelligence MachineLearning DeepLearning GenerativeAI AITools FutureOfAI TechInnovation Automation DataScience'],
      [['tech', 'technology', 'gadget', 'software', 'computer', 'smartphone'], 'Technology TechNews Innovation TechTrends FutureTechnology DigitalWorld Gadgets SmartTechnology'],
      [['marketing', 'seo', 'advertising', 'branding'], 'DigitalMarketing MarketingTips SocialMediaMarketing OnlineMarketing ContentMarketing MarketingStrategy BrandBuilding'],
      [['business', 'startup', 'entrepreneur', 'company'], 'Business Entrepreneurship SmallBusiness BusinessGrowth Startup BusinessTips Leadership'],
      [['travel', 'tourism', 'holiday', 'vacation'], 'Travel TravelPhotography TravelDiaries ExploreTheWorld TravelInspiration Adventure Wanderlust'],
      [['food', 'recipe', 'cooking', 'restaurant'], 'Food Foodie FoodLovers FoodPhotography HomeCooking FoodInspiration Yummy'],
      [['fitness', 'workout', 'exercise', 'health'], 'Fitness HealthyLifestyle Workout FitnessMotivation Wellness ActiveLifestyle'],
      [['fashion', 'clothing', 'style', 'outfit', 'beauty'], 'Fashion Style FashionTrends OutfitIdeas FashionInspiration StreetStyle OOTD'],
      [['education', 'learning', 'study', 'school', 'course'], 'Education Learning Knowledge StudyTips OnlineLearning StudentLife'],
      [['photo', 'photography', 'camera'], 'Photography PhotographyLovers PhotoOfTheDay CreativePhotography PhotoInspiration'],
      [['gaming', 'game', 'games', 'esports'], 'Gaming Gamer GamingCommunity VideoGames Gameplay GameOn'],
      [['nature', 'wildlife', 'environment', 'forest'], 'Nature NaturePhotography Wildlife BeautifulNature Environment NatureLovers']
    ];
    const extra = { Instagram: 'InstaDaily InstaGood Reels', Facebook: 'FacebookPost', TikTok: 'TikTok ForYou', YouTube: 'YouTube YouTubeCreator Shorts', X: 'DailyUpdates' };
    ui.actions(ui.button('Generate hashtags', () => {
      const raw = topic.control.value.trim();
      if (!raw) throw Error('Please enter a topic first.');
      const clean = w => w.replace(/[^\p{L}\p{M}\p{N}_]/gu, '');
      const words = raw.split(/[\s,;]+/).map(clean).filter(w => w.length > 1);
      const padded = ' ' + raw.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ') + ' ';
      const related = sets.filter(([keys]) => keys.some(k => padded.includes(' ' + k + ' '))).flatMap(([, tags]) => tags.split(' '));
      const all = [words.join(''), ...words, ...related, ...extra[platform.control.value].split(' '),
        ...words.flatMap(w => [w + 'Lovers', w + 'Life', w + 'Daily', w + 'Tips', w + 'Community'])];
      const seen = new Set();
      const tags = all.filter(t => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))
        .slice(0, Number(count.control.value)).map(t => '#' + t);
      if (!tags.length) throw Error('Please try a different keyword.');
      ui.out.replaceChildren(
        h('div', { class: 'tp-chips' }, tags.map(tag => h('button', { type: 'button', onclick: () => copy(tag).then(() => ui.say(tag + ' copied.', 'ok')) }, tag))),
        h('div', { class: 'tp-result' }, tags.join(' ')),
        h('div', { class: 'tp-actions' }, ui.copyButton(() => tags.join(' '), 'Copy all')));
      ui.say(tags.length + ' hashtags created from your topic. They are suggestions, not live trend data.', 'ok');
    }));
  });

  tool('json-formatter', ui => {
    const text = ui.area('JSON', { placeholder: '{"name":"Nexotily"}', class: 'tp-code', spellcheck: false });
    ui.add(text);
    const indent = ui.select('Indent', [['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tab']]);
    ui.row(indent);
    const parse = () => {
      if (!text.control.value.trim()) throw Error('Please paste some JSON first.');
      try { return JSON.parse(text.control.value); }
      catch (error) { throw Error('Invalid JSON: ' + error.message); }
    };
    ui.actions(
      ui.button('Format', () => {
        const data = parse();
        ui.result(JSON.stringify(data, null, indent.control.value === 'tab' ? '\t' : Number(indent.control.value)), { file: 'data.json', code: true });
        ui.say('Valid JSON, formatted.', 'ok');
      }),
      ui.button('Minify', () => { ui.result(JSON.stringify(parse()), { file: 'data.min.json', code: true }); ui.say('Minified.', 'ok'); }, 'alt'),
      ui.button('Validate', () => { parse(); ui.out.replaceChildren(); ui.say('Valid JSON ✓', 'ok'); }, 'alt'));
  });

  tool('url-encoder', ui => {
    const text = ui.area('Text or URL', { placeholder: 'https://example.com/search?q=hello world' });
    ui.add(text);
    const full = h('input', { type: 'checkbox' });
    ui.add(h('label', { class: 'tp-check' }, full, 'Keep URL structure (do not encode / ? & =)'));
    const need = () => { if (!text.control.value) throw Error('Please enter some text first.'); return text.control.value; };
    ui.actions(
      ui.button('Encode', () => { ui.result((full.checked ? encodeURI : encodeURIComponent)(need())); ui.say('Encoded.', 'ok'); }),
      ui.button('Decode', () => {
        try { ui.result((full.checked ? decodeURI : decodeURIComponent)(need())); }
        catch (error) { throw error instanceof URIError ? Error('This text is not valid URL encoding.') : error; }
        ui.say('Decoded.', 'ok');
      }, 'alt'));
  });

  // Keeps <pre>, <textarea>, <script> and <style> exactly as written.
  const minifyHtml = source => {
    const kept = [];
    let s = source.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, block => {
      if (block.startsWith('<!--')) return /^<!--\[if/i.test(block) ? '\u0000' + (kept.push(block) - 1) + '\u0000' : '';
      return '\u0000' + (kept.push(block) - 1) + '\u0000';
    });
    s = s.replace(/[ \t\r\n]+/g, ' ').trim();
    return s.replace(/\u0000(\d+)\u0000/g, (m, i) => kept[i]);
  };

  tool(['html-minifier', 'css-minifier', 'javascript-minifier'], (ui, slug) => {
    const [name, file, placeholder] = {
      'html-minifier': ['HTML', 'index.min.html', '<div>\n  <p>Hello</p>\n</div>'],
      'css-minifier': ['CSS', 'styles.min.css', 'body {\n  margin: 0;\n}'],
      'javascript-minifier': ['JavaScript', 'script.min.js', 'function add(a, b) {\n  // sum\n  return a + b;\n}']
    }[slug];
    const text = ui.area(name + ' code', { placeholder, class: 'tp-code', spellcheck: false });
    ui.add(text);
    ui.actions(ui.button('Minify ' + name, async () => {
      const source = text.control.value;
      if (!source.trim()) throw Error('Please paste some code first.');
      let result;
      if (slug === 'html-minifier') result = minifyHtml(source);
      else if (slug === 'css-minifier') {
        await load(CDN + 'csso@5.0.5/dist/csso.js');
        try { result = window.csso.minify(source).css; }
        catch (error) { throw Error('CSS error: ' + error.message); }
      } else {
        await load(CDN + '@jridgewell/source-map@0.3.6/dist/source-map.umd.js');
        await load(CDN + 'terser@5.31.6/dist/bundle.min.js');
        try { result = (await window.Terser.minify(source)).code; }
        catch (error) { throw Error('JavaScript error' + (error.line ? ' on line ' + error.line : '') + ': ' + error.message); }
      }
      ui.result(result, { file, code: true });
      const before = new Blob([source]).size, after = new Blob([result]).size;
      ui.say(`Reduced from ${before} to ${after} bytes (${Math.max(0, Math.round((1 - after / before) * 100))}% smaller).`, 'ok');
    }));
  });

  tool('unit-converter', ui => {
    const groups = {
      Length: { Meter: 1, Kilometer: 1000, Centimeter: .01, Millimeter: .001, Mile: 1609.344, Yard: .9144, Foot: .3048, Inch: .0254 },
      Weight: { Kilogram: 1, Gram: .001, Milligram: .000001, Pound: .45359237, Ounce: .028349523125, 'Metric ton': 1000 },
      Volume: { Liter: 1, Milliliter: .001, 'Gallon (US)': 3.785411784, 'Quart (US)': .946352946, 'Cup (US)': .2365882365, 'Cubic meter': 1000 },
      Area: { 'Square meter': 1, 'Square kilometer': 1e6, 'Square foot': .09290304, Acre: 4046.8564224, Hectare: 10000, 'Decimal (শতাংশ)': 40.468564224 },
      Temperature: { Celsius: 1, Fahrenheit: 1, Kelvin: 1 },
      Data: { Byte: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }
    };
    const category = ui.select('Category', Object.keys(groups));
    const value = ui.input('Value', { type: 'number', value: '1', step: 'any' });
    const from = ui.select('From', []), to = ui.select('To', []);
    ui.row(category, value);
    ui.row(from, to);
    const convert = () => {
      const v = value.control.valueAsNumber, a = from.control.value, b = to.control.value;
      if (Number.isNaN(v)) return ui.out.replaceChildren();
      let r;
      if (category.control.value === 'Temperature') {
        const c = a === 'Celsius' ? v : a === 'Fahrenheit' ? (v - 32) * 5 / 9 : v - 273.15;
        r = b === 'Celsius' ? c : b === 'Fahrenheit' ? c * 9 / 5 + 32 : c + 273.15;
      } else r = v * groups[category.control.value][a] / groups[category.control.value][b];
      const text = `${v} ${a} = ${Number(r.toPrecision(10))} ${b}`;
      ui.out.replaceChildren(h('div', { class: 'tp-result', style: 'font-size:20px;font-weight:700' }, text),
        h('div', { class: 'tp-actions' }, ui.copyButton(() => text)));
    };
    const fill = () => {
      const units = Object.keys(groups[category.control.value]);
      [from, to].forEach((s, i) => { s.control.replaceChildren(...units.map(u => h('option', { value: u }, u))); s.control.value = units[i]; });
      convert();
    };
    category.control.addEventListener('change', fill);
    [value, from, to].forEach(f => f.control.addEventListener('input', convert));
    ui.actions(ui.button('⇅ Swap units', () => { [from.control.value, to.control.value] = [to.control.value, from.control.value]; convert(); }, 'alt'));
    fill();
  });

  tool('color-picker', ui => {
    const picker = ui.input('Choose a color', { type: 'color', value: '#155eef' });
    const hex = ui.input('Or type a HEX code', { value: '#155EEF', maxLength: 7 });
    ui.row(picker, hex);
    const hsl = (r, g, b) => {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
      let hue = 0;
      if (d) hue = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
      return `hsl(${Math.round(hue)}, ${Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0)}%, ${Math.round(l * 100)}%)`;
    };
    const show = value => {
      const n = parseInt(value.slice(1), 16), rgb = [n >> 16, n >> 8 & 255, n & 255];
      const mix = (target, amount) => '#' + rgb.map(c => Math.round(c + (target - c) * amount).toString(16).padStart(2, '0')).join('').toUpperCase();
      const swatch = color => h('button', { type: 'button', title: 'Copy ' + color,
        style: `background:${color};height:52px;border:1px solid #cbd5e1;border-radius:10px;cursor:pointer`,
        onclick: () => copy(color).then(() => ui.say(color + ' copied.', 'ok')) });
      ui.out.replaceChildren(
        h('div', { style: `height:120px;border-radius:14px;background:${value};border:1px solid #cbd5e1` }),
        h('ul', { class: 'tp-files' }, [['HEX', value.toUpperCase()], ['RGB', `rgb(${rgb.join(', ')})`], ['HSL', hsl(...rgb)]].map(([k, v]) =>
          h('li', {}, h('span', { class: 'grow' }, h('small', {}, k), v), ui.copyButton(() => v)))),
        h('strong', {}, 'Shades and tints (tap to copy)'),
        h('div', { style: 'display:grid;grid-template-columns:repeat(7,1fr);gap:6px' },
          [mix(0, .6), mix(0, .4), mix(0, .2), mix(0, 0), mix(255, .25), mix(255, .5), mix(255, .75)].map(swatch)));
    };
    picker.control.addEventListener('input', () => { hex.control.value = picker.control.value.toUpperCase(); show(picker.control.value); });
    hex.control.addEventListener('input', () => {
      const v = '#' + hex.control.value.replace('#', '');
      if (/^#[0-9a-f]{6}$/i.test(v)) { picker.control.value = v; ui.say(''); show(v); }
    });
    show('#155EEF');
  });

  tool('qr-code-generator', ui => {
    const type = ui.select('QR type', [['text', 'Link or text'], ['wifi', 'Wi-Fi'], ['email', 'Email'], ['tel', 'Phone number']]);
    const main = ui.input('Link or text', { placeholder: 'https://example.com' });
    const password = ui.input('Wi-Fi password', { placeholder: 'Leave empty for an open network' });
    password.hidden = true;
    const color = ui.input('Color', { type: 'color', value: '#000000' });
    const sizeSelect = ui.select('Image size', [['512', '512 px'], ['1024', '1024 px'], ['2048', '2048 px']], '1024');
    ui.row(type); ui.add(main, password); ui.row(color, sizeSelect);
    type.control.addEventListener('change', () => {
      const labels = { text: ['Link or text', 'https://example.com'], wifi: ['Wi-Fi name (SSID)', 'MyHomeWiFi'], email: ['Email address', 'name@example.com'], tel: ['Phone number', '+8801XXXXXXXXX'] };
      main.firstChild.textContent = labels[type.control.value][0];
      main.control.placeholder = labels[type.control.value][1];
      password.hidden = type.control.value !== 'wifi';
      ui.clear();
    });
    ui.actions(ui.button('Generate QR code', async () => {
      const v = main.control.value.trim();
      if (!v) throw Error('Please fill in the field first.');
      const esc = s => s.replace(/([\\;,:"])/g, '\\$1');
      const data = type.control.value === 'wifi'
        ? `WIFI:T:${password.control.value ? 'WPA' : 'nopass'};S:${esc(v)};P:${esc(password.control.value)};;`
        : type.control.value === 'email' ? 'mailto:' + v : type.control.value === 'tel' ? 'tel:' + v : v;
      await load(CDN + 'qrcode-generator@1.4.4/qrcode.js');
      window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
      const qr = window.qrcode(0, 'M');
      qr.addData(data);
      try { qr.make(); } catch { throw Error('This text is too long for a QR code.'); }
      const count = qr.getModuleCount(), margin = 4, total = count + margin * 2;
      let path = '';
      for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (qr.isDark(y, x)) path += `M${x + margin} ${y + margin}h1v1h-1z`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path fill="${color.control.value}" d="${path}"/></svg>`;
      const px = Number(sizeSelect.control.value), canvas = h('canvas', { width: px, height: px, class: 'tp-preview', style: 'width:260px' });
      const ctx = canvas.getContext('2d'), cell = px / total;
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, px, px); ctx.fillStyle = color.control.value;
      for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (qr.isDark(y, x)) {
        const x0 = Math.round((x + margin) * cell), y0 = Math.round((y + margin) * cell);
        ctx.fillRect(x0, y0, Math.round((x + margin + 1) * cell) - x0, Math.round((y + margin + 1) * cell) - y0);
      }
      ui.out.replaceChildren(canvas, h('div', { class: 'tp-actions' },
        ui.button('Download PNG', () => new Promise(done => canvas.toBlob(b => { window.NX.download('qr-code.png', b); done(); }))),
        ui.button('Download SVG', () => window.NX.download('qr-code.svg', svg, 'image/svg+xml'), 'alt')));
      ui.say('QR code ready. It is created in your browser.', 'ok');
    }));
  });
})();
