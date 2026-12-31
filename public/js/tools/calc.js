/* Calculators: GPA / CGPA and temperature. */
(() => {
  'use strict';
  const { h, tool } = window.NX;

  // Grade → points for each letter-grade scale.
  const SCALES = {
    us: { name: 'US 4.0 scale', weight: 'Credit hours', grades: { 'A+': 4, 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C+': 2.3, 'C': 2, 'C-': 1.7, 'D+': 1.3, 'D': 1, 'D-': 0.7, 'F': 0 } },
    bd: { name: 'Bangladesh University 4.00', weight: 'Credits', grades: { 'A+': 4, 'A': 3.75, 'A-': 3.5, 'B+': 3.25, 'B': 3, 'B-': 2.75, 'C+': 2.5, 'C': 2.25, 'D': 2, 'F': 0 },
      marks: { 'A+': '80–100', 'A': '75–79', 'A-': '70–74', 'B+': '65–69', 'B': '60–64', 'B-': '55–59', 'C+': '50–54', 'C': '45–49', 'D': '40–44', 'F': '0–39' } },
    ssc: { name: 'SSC / HSC 5.00', grades: { 'A+': 5, 'A': 4, 'A-': 3.5, 'B': 3, 'C': 2, 'D': 1, 'F': 0 },
      marks: { 'A+': '80–100', 'A': '70–79', 'A-': '60–69', 'B': '50–59', 'C': '40–49', 'D': '33–39', 'F': '0–32' } }
  };
  // Two decimals, rounding halves up without floating point surprises.
  const two = n => (Math.round((n + 1e-9) * 100) / 100).toFixed(2);

  tool('gpa-calculator', ui => {
    const scale = ui.select('Grading system', Object.entries(SCALES).map(([k, s]) => [k, s.name]));
    ui.row(scale);
    const rows = ui.add(h('div', { class: 'gpa-rows' }));
    const addButton = ui.button('+ Add subject', () => { addRow(); update(); }, 'alt');
    ui.actions(addButton);
    const optionalBox = ui.add(h('div', { class: 'tp-row' }));
    const optional = ui.select('4th (optional) subject grade', [['', 'No 4th subject']]);
    optionalBox.append(optional);
    const prevGpa = ui.input('Previous CGPA (optional)', { type: 'number', min: '0', max: '4', step: '0.01', inputMode: 'decimal' });
    const prevCredits = ui.input('Credits already completed', { type: 'number', min: '0', step: 'any', inputMode: 'decimal' });
    const previous = ui.row(prevGpa, prevCredits);
    const guide = ui.add(h('details', { class: 'gpa-guide' }));

    const gradeOptions = () => [h('option', { value: '' }, 'Grade'),
      ...Object.entries(SCALES[scale.control.value].grades).map(([g, p]) => h('option', { value: g }, `${g} (${p.toFixed(2)})`))];

    const addRow = () => {
      const number = rows.children.length + 1;
      const name = h('input', { type: 'text', placeholder: `Subject ${number}`, 'aria-label': 'Subject name', maxLength: 60 });
      const credit = h('input', { type: 'number', min: '0', step: 'any', value: '3', inputMode: 'decimal', 'aria-label': 'Credits' });
      const grade = h('select', { 'aria-label': 'Grade' }, gradeOptions());
      const row = h('div', { class: 'gpa-row' }, name, credit, grade,
        h('button', { type: 'button', class: 'tp-btn alt tp-mini', 'aria-label': 'Remove subject', onclick: () => { row.remove(); if (!rows.children.length) addRow(); update(); } }, '✕'));
      [credit, grade].forEach(c => c.addEventListener('input', update));
      rows.append(row);
    };

    const show = (gpa, items, note) => {
      const max = scale.control.value === 'ssc' ? 5 : 4;
      ui.out.replaceChildren(
        h('div', { class: 'calc-hero' }, h('span', {}, note), h('strong', { class: 'gpa-value' }, two(gpa)), h('small', {}, `out of ${max.toFixed(2)}`),
          h('div', { class: 'tp-progress' }, h('i', { style: `width:${Math.min(100, gpa / max * 100)}%` }))),
        ui.stats(items),
        h('div', { class: 'tp-actions' }, ui.copyButton(() => `GPA: ${two(gpa)} / ${max.toFixed(2)} (${SCALES[scale.control.value].name})`, 'Copy result')));
    };

    function update() {
      ui.say('');
      const key = scale.control.value, points = SCALES[key].grades;
      const list = [...rows.children].map(row => {
        const [, credit, grade] = row.children;
        return { credit: key === 'ssc' ? 1 : Number(credit.value), grade: grade.value };
      }).filter(r => r.grade);
      if (!list.length) { ui.out.replaceChildren(); ui.say('Choose a grade for each subject to see your GPA.'); return; }
      if (list.some(r => !(r.credit > 0))) { ui.out.replaceChildren(); ui.say('Each graded subject needs credits greater than 0.', 'err'); return; }

      if (key === 'ssc') {
        // Failing a main subject fails the whole result. The 4th subject adds only points above 2.00.
        const total = list.reduce((s, r) => s + points[r.grade], 0);
        const failed = list.some(r => r.grade === 'F');
        const fourth = optional.control.value;
        const bonus = fourth ? Math.max(0, points[fourth] - 2) : 0;
        const gpa = failed ? 0 : Math.min(5, (total + bonus) / list.length);
        const letter = failed ? 'F' : gpa >= 5 ? 'A+' : gpa >= 4 ? 'A' : gpa >= 3.5 ? 'A-' : gpa >= 3 ? 'B' : gpa >= 2 ? 'C' : 'D';
        show(gpa, [['Letter grade', letter], ['Main subjects', list.length], ['4th subject bonus', failed ? '0.00' : two(bonus)]],
          failed ? 'Result: Fail (F in a main subject)' : 'Your GPA');
        return;
      }

      const credits = list.reduce((s, r) => s + r.credit, 0);
      const quality = list.reduce((s, r) => s + r.credit * points[r.grade], 0);
      const gpa = quality / credits;
      const items = [['Credits', +credits.toFixed(2)], ['Grade points', two(quality)], ['Subjects', list.length]];
      const before = prevGpa.control.value, done = prevCredits.control.value;
      if (before !== '' || done !== '') {
        const b = Number(before), d = Number(done);
        if (before === '' || done === '' || !(b >= 0 && b <= 4) || !(d > 0)) ui.say('For CGPA, enter a previous CGPA (0–4) and completed credits.', 'err');
        else items.push(['New CGPA', two((b * d + quality) / (d + credits))], ['Total credits', +(d + credits).toFixed(2)]);
      }
      show(gpa, items, 'Your GPA');
    }

    const change = () => {
      const key = scale.control.value, data = SCALES[key], school = key === 'ssc';
      rows.classList.toggle('no-credit', school);
      [...rows.children].forEach(row => row.children[2].replaceChildren(...gradeOptions()));
      optionalBox.hidden = !school;
      previous.hidden = school;
      optional.control.replaceChildren(h('option', { value: '' }, 'No 4th subject'), ...gradeOptions().slice(1));
      guide.replaceChildren(h('summary', {}, 'Grade point table'),
        h('table', { class: 'tp-table' }, h('tr', {}, h('th', {}, 'Grade'), data.marks ? h('th', {}, 'Marks') : null, h('th', {}, 'Point')),
          Object.entries(data.grades).map(([g, p]) => h('tr', {}, h('td', {}, g), data.marks ? h('td', {}, data.marks[g]) : null, h('td', {}, p.toFixed(2))))));
      update();
    };
    scale.control.addEventListener('change', change);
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
