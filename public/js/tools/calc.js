/* Calculators: international GPA / CGPA and temperature. */
(() => {
  'use strict';
  const { h, tool } = window.NX;

  const LETTERS = { 'A+': 4, 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C+': 2.3, 'C': 2, 'C-': 1.7, 'D+': 1.3, 'D': 1, 'D-': 0.7, 'F': 0 };
  // kind: "points" = letter grades, "marks" = percentage average, "german" = 1.0 (best) to 5.0, "school" = SSC/HSC.
  const SCALES = {
    us: { name: 'United States — 4.0', kind: 'points', max: 4, grades: LETTERS },
    s43: { name: '4.3 scale (A+ = 4.3)', kind: 'points', max: 4.3, grades: { ...LETTERS, 'A+': 4.3 } },
    ca: { name: 'Canada (Ontario OMSAS) — 4.0', kind: 'points', max: 4, grades: { ...LETTERS, 'A': 3.9 } },
    uk: { name: 'United Kingdom — degree average %', kind: 'marks', max: 100, note: 'Universities may weight each study year differently.' },
    au: { name: 'Australia — 7 point', kind: 'points', max: 7, grades: { 'HD': 7, 'D': 6, 'C': 5, 'P': 4, 'F': 0 }, note: 'HD High Distinction, D Distinction, C Credit, P Pass, F Fail.' },
    in: { name: 'India (UGC) — 10 point', kind: 'points', max: 10, grades: { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'P': 4, 'F': 0 } },
    bd: { name: 'Bangladesh University — 4.00', kind: 'points', max: 4, grades: { 'A+': 4, 'A': 3.75, 'A-': 3.5, 'B+': 3.25, 'B': 3, 'B-': 2.75, 'C+': 2.5, 'C': 2.25, 'D': 2, 'F': 0 },
      marks: { 'A+': '80–100', 'A': '75–79', 'A-': '70–74', 'B+': '65–69', 'B': '60–64', 'B-': '55–59', 'C+': '50–54', 'C': '45–49', 'D': '40–44', 'F': '0–39' } },
    ssc: { name: 'Bangladesh SSC / HSC — 5.00', kind: 'school', max: 5, grades: { 'A+': 5, 'A': 4, 'A-': 3.5, 'B': 3, 'C': 2, 'D': 1, 'F': 0 },
      marks: { 'A+': '80–100', 'A': '70–79', 'A-': '60–69', 'B': '50–59', 'C': '40–49', 'D': '33–39', 'F': '0–32' } },
    pk: { name: 'Pakistan (HEC) — 4.00', kind: 'points', max: 4, note: 'Marks bands and points differ between universities. Check your transcript, or use the custom scale.',
      grades: { 'A': 4, 'A-': 3.67, 'B+': 3.33, 'B': 3, 'B-': 2.67, 'C+': 2.33, 'C': 2, 'C-': 1.67, 'D+': 1.3, 'D': 1, 'F': 0 },
      marks: { 'A': '85–100', 'A-': '80–84', 'B+': '75–79', 'B': '71–74', 'B-': '68–70', 'C+': '64–67', 'C': '61–63', 'C-': '58–60', 'D+': '54–57', 'D': '50–53', 'F': '0–49' } },
    idn: { name: 'Indonesia (IPK) — A, A-, B+', kind: 'points', max: 4, note: 'Score bands follow Universitas Indonesia; other campuses set their own.',
      grades: { 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C+': 2.3, 'C': 2, 'D': 1, 'E': 0 },
      marks: { 'A': '85–100', 'A-': '80–<85', 'B+': '75–<80', 'B': '70–<75', 'B-': '65–<70', 'C+': '60–<65', 'C': '55–<60', 'D': '40–<55', 'E': '0–<40' } },
    idab: { name: 'Indonesia (IPK) — A, AB, B, BC', kind: 'points', max: 4, note: 'Used by campuses such as ITB. Score bands differ between campuses.',
      grades: { 'A': 4, 'AB': 3.5, 'B': 3, 'BC': 2.5, 'C': 2, 'D': 1, 'E': 0 } },
    my: { name: 'Malaysia — 4.00', kind: 'points', max: 4, note: 'Based on the Universiti Teknologi Malaysia table; other universities may differ.',
      grades: { 'A+': 4, 'A': 4, 'A-': 3.67, 'B+': 3.33, 'B': 3, 'B-': 2.67, 'C+': 2.33, 'C': 2, 'C-': 1.67, 'D+': 1.33, 'D': 1, 'D-': 0.67, 'E': 0 },
      marks: { 'A+': '90–100', 'A': '80–89', 'A-': '75–79', 'B+': '70–74', 'B': '65–69', 'B-': '60–64', 'C+': '55–59', 'C': '50–54', 'C-': '45–49', 'D+': '40–44', 'D': '35–39', 'D-': '30–34', 'E': '0–29' } },
    de: { name: 'Germany — 1.0 to 5.0', kind: 'german', max: 5, note: '1.0 is best. Grades above 4.0 are fails and are left out of the average.' },
    pct: { name: 'Percentage average (any country)', kind: 'marks', max: 100 },
    custom: { name: 'Custom scale (set your own points)', kind: 'points' }
  };
  // Two decimals, rounding halves up without floating point surprises.
  const two = n => (Math.round((n + 1e-9) * 100) / 100).toFixed(2);
  const remember = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage may be blocked */ } } };

  tool('gpa-calculator', ui => {
    const scale = ui.select('Country / grading system', Object.entries(SCALES).map(([k, s]) => [k, s.name]));
    ui.row(scale);
    const saved = remember.get('nx-gpa-scale');
    if (SCALES[saved]) scale.control.value = saved;
    const custom = ui.add(ui.area('Your grades, one per line (Grade = Points)', { class: 'tp-code', value: remember.get('nx-gpa-custom') || 'A = 5\nB = 4\nC = 3\nD = 2\nF = 0' }));
    const note = ui.add(h('small', { class: 'muted' }));
    const rows = ui.add(h('div', { class: 'gpa-rows' }));
    ui.actions(ui.button('+ Add subject', () => { addRow(); update(); }, 'alt'));
    const optional = ui.select('4th (optional) subject grade', [['', 'No 4th subject']]);
    const optionalBox = ui.row(optional);
    const prevGpa = ui.input('Previous CGPA / average (optional)', { type: 'number', min: '0', step: '0.01', inputMode: 'decimal' });
    const prevCredits = ui.input('Credits already completed', { type: 'number', min: '0', step: 'any', inputMode: 'decimal' });
    const previous = ui.row(prevGpa, prevCredits);
    const guide = ui.add(h('details', { class: 'gpa-guide' }));

    const current = () => SCALES[scale.control.value];
    const customGrades = () => Object.fromEntries(custom.control.value.split('\n').map(line => line.match(/^\s*([^=:]{1,12}?)\s*[=:]\s*(\d+(?:\.\d+)?)\s*$/))
      .filter(Boolean).map(m => [m[1], Number(m[2])]));
    const gradesOf = () => scale.control.value === 'custom' ? customGrades() : current().grades || {};
    const maxOf = () => scale.control.value === 'custom' ? Math.max(0, ...Object.values(customGrades())) : current().max;
    const gradeOptions = () => [h('option', { value: '' }, 'Grade'), ...Object.entries(gradesOf()).map(([g, p]) => h('option', { value: g }, `${g} (${p.toFixed(2)})`))];

    const gradeControl = () => {
      const kind = current().kind;
      if (kind === 'marks') return h('input', { type: 'number', min: '0', max: '100', step: 'any', inputMode: 'decimal', placeholder: 'Mark %', 'aria-label': 'Grade' });
      if (kind === 'german') return h('input', { type: 'number', min: '1', max: '5', step: '0.1', inputMode: 'decimal', placeholder: '1.0–5.0', 'aria-label': 'Grade' });
      return h('select', { 'aria-label': 'Grade' }, gradeOptions());
    };

    const addRow = () => {
      const number = rows.children.length + 1;
      const name = h('input', { type: 'text', placeholder: `Subject ${number}`, 'aria-label': 'Subject name', maxLength: 60 });
      const credit = h('input', { type: 'number', min: '0', step: 'any', value: '3', inputMode: 'decimal', 'aria-label': 'Credits' });
      const grade = gradeControl();
      const row = h('div', { class: 'gpa-row' }, name, credit, grade,
        h('button', { type: 'button', class: 'tp-btn alt tp-mini', 'aria-label': 'Remove subject', onclick: () => { row.remove(); if (!rows.children.length) addRow(); update(); } }, '✕'));
      [credit, grade].forEach(c => c.addEventListener('input', update));
      rows.append(row);
    };

    const show = (value, items, title, { max, percent, suffix = '' }) => {
      const text = `${two(value)}${suffix}`;
      ui.out.replaceChildren(
        h('div', { class: 'calc-hero' }, h('span', {}, title), h('strong', { class: 'gpa-value' }, text), max ? h('small', {}, max) : null,
          h('div', { class: 'tp-progress' }, h('i', { style: `width:${Math.max(0, Math.min(100, percent))}%` }))),
        ui.stats(items),
        h('div', { class: 'tp-actions' }, ui.copyButton(() => `${title}: ${text} (${current().name})`, 'Copy result')));
    };
    const fail = message => { ui.out.replaceChildren(); ui.say(message, 'err'); };

    function update() {
      ui.say('');
      const data = current(), kind = data.kind, points = gradesOf(), max = maxOf();
      if (scale.control.value === 'custom' && !(max > 0)) return fail('Write at least one grade like  A = 5  with points above 0.');
      const list = [...rows.children].map(row => {
        const [, credit, grade] = row.children;
        return { credit: kind === 'school' ? 1 : Number(credit.value), grade: grade.value };
      }).filter(r => r.grade !== '');
      if (!list.length) { ui.out.replaceChildren(); ui.say('Enter a grade for each subject to see your result.'); return; }
      if (list.some(r => !(r.credit > 0))) return fail('Each graded subject needs credits greater than 0.');

      if (kind === 'school') {
        // Failing a main subject fails the whole result. The 4th subject adds only points above 2.00.
        const total = list.reduce((s, r) => s + points[r.grade], 0);
        const failed = list.some(r => r.grade === 'F');
        const fourth = optional.control.value;
        const bonus = fourth ? Math.max(0, points[fourth] - 2) : 0;
        const gpa = failed ? 0 : Math.min(5, (total + bonus) / list.length);
        const letter = failed ? 'F' : gpa >= 5 ? 'A+' : gpa >= 4 ? 'A' : gpa >= 3.5 ? 'A-' : gpa >= 3 ? 'B' : gpa >= 2 ? 'C' : 'D';
        show(gpa, [['Letter grade', letter], ['Main subjects', list.length], ['4th subject bonus', failed ? '0.00' : two(bonus)]],
          failed ? 'Result: Fail (F in a main subject)' : 'Your GPA', { max: 'out of 5.00', percent: gpa * 20 });
        return;
      }

      let counted = list.map(r => ({ credit: r.credit, value: kind === 'points' ? points[r.grade] : Number(r.grade) }));
      if (kind === 'marks' && counted.some(r => !(r.value >= 0 && r.value <= 100))) return fail('Marks must be between 0 and 100.');
      let failedModules = 0;
      if (kind === 'german') {
        if (counted.some(r => !(r.value >= 1 && r.value <= 5))) return fail('German grades must be between 1.0 and 5.0.');
        failedModules = counted.filter(r => r.value > 4).length;
        counted = counted.filter(r => r.value <= 4);
        if (!counted.length) return fail('There is no passed module to average yet.');
      }
      const credits = counted.reduce((s, r) => s + r.credit, 0);
      const quality = counted.reduce((s, r) => s + r.credit * r.value, 0);
      const average = quality / credits;
      const items = [['Credits', +credits.toFixed(2)], ['Subjects', counted.length]];
      if (kind === 'points') items.push(['Grade points', two(quality)]);
      if (failedModules) items.push(['Failed (not counted)', failedModules]);
      // Class bands use the same two-decimal value that is shown.
      const shown = Number(two(average));
      if (scale.control.value === 'uk') items.push(['Class', shown >= 70 ? 'First (1st)' : shown >= 60 ? 'Upper second (2:1)' : shown >= 50 ? 'Lower second (2:2)' : shown >= 40 ? 'Third (3rd)' : 'Fail']);
      if (kind === 'german') items.push(['Grade', shown <= 1.5 ? 'Sehr gut' : shown <= 2.5 ? 'Gut' : shown <= 3.5 ? 'Befriedigend' : 'Ausreichend']);

      const before = prevGpa.control.value, done = prevCredits.control.value;
      if (before !== '' || done !== '') {
        const b = Number(before), d = Number(done), low = kind === 'german' ? 1 : 0;
        if (before === '' || done === '' || !(b >= low && b <= max) || !(d > 0)) ui.say(`To combine, enter your previous result (${low}–${max}) and completed credits.`, 'err');
        else items.push(['New cumulative', two((b * d + quality) / (d + credits))], ['Total credits', +(d + credits).toFixed(2)]);
      }
      if (kind === 'marks') show(average, items, 'Weighted average', { percent: average, suffix: '%' });
      else if (kind === 'german') show(average, items, 'Your average grade', { max: '1.00 is best', percent: (5 - average) / 4 * 100 });
      else show(average, items, 'Your GPA', { max: `out of ${max.toFixed(2)}`, percent: average / max * 100 });
    }

    // Rebuild the grade inputs and tables for the chosen system.
    const change = () => {
      const data = current(), school = data.kind === 'school';
      rows.classList.toggle('no-credit', school);
      [...rows.children].forEach(row => row.children[2].replaceWith(gradeControl()));
      [...rows.children].forEach(row => row.children[2].addEventListener('input', update));
      custom.hidden = scale.control.value !== 'custom';
      note.textContent = data.note || '';
      optionalBox.hidden = !school;
      previous.hidden = school;
      prevGpa.control.value = prevCredits.control.value = '';
      optional.control.replaceChildren(h('option', { value: '' }, 'No 4th subject'), ...gradeOptions().slice(1));
      guide.hidden = !data.grades;
      if (data.grades) guide.replaceChildren(h('summary', {}, 'Grade point table'),
        h('table', { class: 'tp-table' }, h('tr', {}, h('th', {}, 'Grade'), data.marks ? h('th', {}, 'Marks') : null, h('th', {}, 'Point')),
          Object.entries(data.grades).map(([g, p]) => h('tr', {}, h('td', {}, g), data.marks ? h('td', {}, data.marks[g]) : null, h('td', {}, p.toFixed(2))))));
      update();
    };
    scale.control.addEventListener('change', () => { remember.set('nx-gpa-scale', scale.control.value); change(); });
    custom.control.addEventListener('input', () => { remember.set('nx-gpa-custom', custom.control.value); change(); });
    [optional, prevGpa, prevCredits].forEach(f => f.control.addEventListener('input', update));
    ui.actions(ui.button('Reset', () => {
      rows.replaceChildren();
      for (let i = 0; i < 4; i++) addRow();
      prevGpa.control.value = prevCredits.control.value = optional.control.value = '';
      update();
    }, 'alt'));
    for (let i = 0; i < 4; i++) addRow();
    change();
  });

  tool('celsius-to-fahrenheit', ui => {
    const UNITS = { c: ['Celsius', '°C', -273.15], f: ['Fahrenheit', '°F', -459.67] };
    const clean = n => String(Number((Math.round(n * 100) / 100).toFixed(2)));
    const box = key => ui.input(`${UNITS[key][0]} (${UNITS[key][1]})`, { inputMode: 'decimal', autocomplete: 'off', placeholder: '0' });
    const c = box('c'), f = box('f');
    ui.add(h('div', { class: 'temp-grid' }, c, h('div', { class: 'temp-equals', 'aria-hidden': 'true' }, '⇄'), f));
    let source = 'c';

    const convert = () => {
      const from = source === 'c' ? c : f, to = source === 'c' ? f : c;
      const raw = from.control.value.trim().replace(/,/g, '.').replace(/−/g, '-');
      ui.say('');
      if (raw === '' || raw === '-' || raw === '.') { to.control.value = ''; ui.out.replaceChildren(); return; }
      if (!/^-?(\d+\.?\d*|\.\d+)$/.test(raw) || Math.abs(Number(raw)) > 1e12) {
        to.control.value = ''; ui.out.replaceChildren(); ui.say('Please enter a valid number.', 'err'); return;
      }
      const value = Number(raw);
      const celsius = source === 'c' ? value : (value - 32) * 5 / 9;
      const fahrenheit = source === 'c' ? value * 9 / 5 + 32 : value;
      to.control.value = clean(source === 'c' ? fahrenheit : celsius);
      const steps = source === 'c'
        ? `°F = (${raw} × 9 ÷ 5) + 32 = ${clean(fahrenheit)}`
        : `°C = (${raw} − 32) × 5 ÷ 9 = ${clean(celsius)}`;
      const answer = source === 'c' ? `${raw} °C = ${clean(fahrenheit)} °F` : `${raw} °F = ${clean(celsius)} °C`;
      const feel = celsius <= 0 ? ['Freezing', '#2563eb'] : celsius < 15 ? ['Cold', '#0891b2'] : celsius < 28 ? ['Comfortable', '#16a34a'] : celsius < 38 ? ['Hot', '#ea580c'] : ['Very hot', '#dc2626'];
      const level = Math.max(3, Math.min(100, (celsius + 30) / 130 * 100));
      ui.out.replaceChildren(
        h('div', { class: 'calc-hero' }, h('strong', { class: 'temp-answer' }, answer), h('span', { style: `color:${feel[1]};font-weight:700` }, feel[0]),
          h('div', { class: 'tp-progress' }, h('i', { style: `width:${level}%;background:${feel[1]}` })),
          h('small', {}, steps)),
        ui.stats([['Kelvin', clean(celsius + 273.15) + ' K']]),
        h('div', { class: 'tp-actions' }, ui.copyButton(() => answer, 'Copy result')));
      if (value < UNITS[source][2]) ui.say('This is below absolute zero, so it cannot exist in nature.', 'err');
    };

    c.control.addEventListener('input', () => { source = 'c'; convert(); });
    f.control.addEventListener('input', () => { source = 'f'; convert(); });
    // Some phone number keyboards have no minus key.
    ui.actions(ui.button('± Change sign', () => {
      const input = (source === 'c' ? c : f).control;
      input.value = input.value.startsWith('-') ? input.value.slice(1) : '-' + input.value;
      convert();
    }, 'alt'), ui.button('Clear', () => { c.control.value = f.control.value = ''; convert(); }, 'alt'));
    ui.add(h('div', { class: 'tp-chips' }, [[0, 'Water freezes'], [20, 'Room'], [37, 'Body'], [100, 'Water boils'], [-40, 'Same in both']].map(([v, label]) =>
      h('button', { type: 'button', onclick: () => { source = 'c'; c.control.value = String(v); convert(); } }, `${label} ${v}°C`))));
    // The chart sits below the result.
    ui.out.after(h('div', { class: 'tp-scroll' }, h('table', { class: 'tp-table' },
      h('tr', {}, h('th', {}, 'Celsius'), h('th', {}, 'Fahrenheit')),
      [-40, -20, -10, 0, 10, 20, 25, 30, 37, 40, 50, 100].map(v => h('tr', {}, h('td', {}, v + ' °C'), h('td', {}, clean(v * 9 / 5 + 32) + ' °F'))))));
    c.control.value = '37';
    convert();
  });
})();
