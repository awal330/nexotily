/* Video utilities. */
(() => {
  'use strict';
  const { h, size, baseName, download, tool } = window.NX;

  tool('video-format-info', ui => {
    const rows = [
      ['MP4', 'H.264 / H.265 / AV1 + AAC', 'Works almost everywhere', 'Sharing, social media, phones'],
      ['WebM', 'VP8 / VP9 / AV1 + Opus', 'Modern browsers', 'Websites'],
      ['MOV', 'H.264 / HEVC / ProRes', 'Apple devices, editors', 'Editing, iPhone recordings'],
      ['MKV', 'Almost any codec', 'Desktop players', 'Multiple audio and subtitle tracks'],
      ['AVI', 'Older codecs', 'Limited on phones and web', 'Old archives'],
      ['3GP', 'H.263 / H.264', 'Old mobile phones', 'Very small files']
    ];
    const search = ui.input('Search a format or use', { type: 'search', placeholder: 'e.g. mp4, iPhone, website' });
    ui.add(search);
    const show = () => {
      const q = search.control.value.toLowerCase();
      const found = rows.filter(r => r.join(' ').toLowerCase().includes(q));
      ui.out.replaceChildren(found.length ? h('div', { class: 'tp-scroll' }, h('table', { class: 'tp-table' },
        h('tr', {}, ['Format', 'Usual codecs', 'Support', 'Good for'].map(c => h('th', {}, c))),
        found.map(r => h('tr', {}, r.map((c, i) => h(i ? 'td' : 'th', {}, c)))))) : h('p', {}, 'No matching format.'));
    };
    search.control.addEventListener('input', show);
    show();
  });

  tool('video-size-calculator', ui => {
    const preset = ui.select('Quality preset', [['', 'Custom'], ['2.5', '480p'], ['5', '720p'], ['8', '1080p'], ['16', '1440p'], ['40', '4K']], '8');
    const video = ui.input('Video bitrate (Mbps)', { type: 'number', value: '8', min: '0', step: 'any' });
    const audio = ui.input('Audio bitrate (kbps)', { type: 'number', value: '128', min: '0', step: 'any' });
    const hours = ui.input('Hours', { type: 'number', value: '0', min: '0' });
    const minutes = ui.input('Minutes', { type: 'number', value: '10', min: '0' });
    const seconds = ui.input('Seconds', { type: 'number', value: '0', min: '0' });
    ui.row(preset, video, audio);
    ui.row(hours, minutes, seconds);
    const calc = () => {
      const n = f => Math.max(0, f.control.valueAsNumber || 0);
      const time = n(hours) * 3600 + n(minutes) * 60 + n(seconds);
      const bytes = (n(video) * 1e6 + n(audio) * 1e3) * time / 8;
      ui.out.replaceChildren(ui.stats([['Megabytes', (bytes / 1e6).toFixed(1)], ['Gigabytes', (bytes / 1e9).toFixed(2)], ['Duration (sec)', time]]));
    };
    preset.control.addEventListener('change', () => { if (preset.control.value) video.control.value = preset.control.value; calc(); });
    video.control.addEventListener('input', () => { preset.control.value = ''; });
    [video, audio, hours, minutes, seconds].forEach(f => f.control.addEventListener('input', calc));
    calc();
  });

  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${Math.floor(s * 10 % 10)}`;

  // Loads a chosen file into a <video> and resolves once duration and size are known.
  const openVideo = (player, file) => new Promise((resolve, reject) => {
    if (player.src) URL.revokeObjectURL(player.src);
    player.onloadedmetadata = () => {
      // Recorded WebM files can report Infinity until the player seeks to the end.
      if (player.duration === Infinity) {
        player.ondurationchange = () => {
          if (player.duration !== Infinity) { player.ondurationchange = null; player.currentTime = 0; resolve(); }
        };
        player.currentTime = 1e9;
      } else resolve();
    };
    player.onerror = () => reject(Error('Your browser cannot play this video format. Try an MP4 or WebM file.'));
    player.src = URL.createObjectURL(file);
  });

  const picker = (ui, onOpen) => {
    const player = h('video', { class: 'tp-preview', controls: true, playsInline: true, preload: 'metadata', hidden: true });
    const state = { file: null, player };
    ui.drop({ accept: 'video/*', hint: 'MP4, WebM or MOV', onFiles: async ([file]) => {
      state.file = null; ui.clear();
      await openVideo(player, file);
      state.file = file; player.hidden = false;
      onOpen(state);
    } });
    ui.add(player);
    return state;
  };

  tool('video-metadata-viewer', ui => {
    picker(ui, ({ file, player }) => {
      const w = player.videoWidth, ht = player.videoHeight;
      const gcd = (a, b) => b ? gcd(b, a % b) : a;
      const g = gcd(w, ht) || 1;
      const items = [['Duration', clock(player.duration)], ['Resolution', `${w}×${ht}`], ['Aspect ratio', `${w / g}:${ht / g}`],
        ['File size', size(file.size)], ['Average bitrate', (file.size * 8 / player.duration / 1e6).toFixed(2) + ' Mbps'], ['Type', file.type || 'Unknown']];
      const text = [['File', file.name], ...items].map(i => i.join(': ')).join('\n');
      ui.out.replaceChildren(ui.stats(items), h('div', { class: 'tp-actions' }, ui.copyButton(() => text, 'Copy details')));
    });
  });

  tool('video-link-organizer', ui => {
    const links = ui.area('Video links (one per line)', { placeholder: 'https://…' });
    try { links.control.value = localStorage.getItem('nx-video-links') || ''; } catch { /* storage may be blocked */ }
    links.control.addEventListener('input', () => { try { localStorage.setItem('nx-video-links', links.control.value); } catch { /* ignore */ } });
    ui.add(links);
    ui.actions(ui.button('Organize links', () => {
      const found = [...new Set((links.control.value.match(/https?:\/\/[^\s<>"']+/g) || []))];
      if (!found.length) throw Error('No links found. Links must start with http:// or https://');
      const groups = {};
      found.forEach(u => {
        let host = 'other';
        try { host = new URL(u).hostname.replace(/^www\./, ''); } catch { /* keep */ }
        (groups[host] = groups[host] || []).push(u);
      });
      const text = Object.keys(groups).sort().map(k => `# ${k}\n${groups[k].join('\n')}`).join('\n\n');
      ui.result(text, { file: 'video-links.txt' });
      ui.say(`${found.length} unique link(s) from ${Object.keys(groups).length} site(s).`, 'ok');
    }), ui.button('Clear', () => { links.control.value = ''; try { localStorage.removeItem('nx-video-links'); } catch { /* ignore */ } ui.clear(); }, 'alt'));
  });

  // Plays [start, end] onto a canvas and records it with sound.
  const record = async (player, { start, end, width, height, bitrate, onProgress }) => {
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
      .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    const canvas = h('canvas', { width, height });
    if (!type || !canvas.captureStream) throw Error('Your browser cannot export video. Please use the latest Chrome, Edge, Firefox or Safari.');
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(30);
    // Audio is routed to the recorder only, so nothing plays through the speakers.
    if (!player.nxAudio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      const context = new Audio();
      const source = context.createMediaElementSource(player);
      source.connect(context.destination);
      player.nxAudio = { context, source };
    }
    const { context, source } = player.nxAudio;
    const sink = context.createMediaStreamDestination();
    source.disconnect();
    source.connect(sink);
    sink.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    let timer;
    try {
      await context.resume();
      player.controls = false;
      await new Promise(resolve => {
        if (Math.abs(player.currentTime - start) < .01) return resolve();
        player.onseeked = () => { player.onseeked = null; resolve(); };
        player.currentTime = start;
      });
      const chunks = [];
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
      recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
      const stopped = new Promise((resolve, reject) => { recorder.onstop = resolve; recorder.onerror = () => reject(Error('Recording failed.')); });
      ctx.drawImage(player, 0, 0, width, height);
      await player.play();
      recorder.start(500);
      timer = setInterval(() => {
        ctx.drawImage(player, 0, 0, width, height);
        onProgress(Math.min(1, (player.currentTime - start) / (end - start)));
        if (player.currentTime >= end || player.ended) {
          clearInterval(timer);
          player.pause();
          if (recorder.state !== 'inactive') recorder.stop();
        }
      }, 1000 / 30);
      await stopped;
      return new Blob(chunks, { type: type.split(';')[0] });
    } finally {
      clearInterval(timer);
      player.pause();
      player.controls = true;
      source.disconnect();
      source.connect(context.destination);
      stream.getTracks().forEach(t => t.stop());
    }
  };

  const exporter = (ui, label, suffix, getOptions) => {
    const bar = h('i'), progress = h('div', { class: 'tp-progress', hidden: true }, bar);
    ui.add(progress);
    ui.actions(ui.button(label, async () => {
      const { state, options } = getOptions();
      ui.out.replaceChildren();
      progress.hidden = false; bar.style.width = '0';
      ui.say('Exporting… this takes as long as the video itself. Keep this tab open and visible.');
      try {
        const blob = await record(state.player, { ...options, onProgress: p => { bar.style.width = p * 100 + '%'; } });
        const name = `${baseName(state.file.name)}-${suffix}.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
        ui.out.replaceChildren(h('video', { class: 'tp-preview', controls: true, src: URL.createObjectURL(blob) }),
          h('div', { class: 'tp-actions' }, ui.button(`Download (${size(blob.size)})`, () => download(name, blob))));
        const bigger = suffix === 'compressed' && blob.size >= state.file.size;
        ui.say(bigger ? 'The result is not smaller than the original. Try a lower quality or resolution.' : `Done: ${size(state.file.size)} → ${size(blob.size)}.`, bigger ? 'err' : 'ok');
      } finally { progress.hidden = true; }
    }));
  };

  const even = n => Math.max(2, Math.round(n / 2) * 2);

  tool('video-trimmer', ui => {
    let start, end;
    const state = picker(ui, ({ player }) => {
      start.control.value = '0';
      end.control.value = player.duration.toFixed(1);
      ui.say(`Length: ${clock(player.duration)}. Choose the part to keep.`);
    });
    start = ui.input('Start (seconds)', { type: 'number', min: '0', step: '0.1', value: '0' });
    end = ui.input('End (seconds)', { type: 'number', min: '0', step: '0.1', value: '0' });
    ui.row(start, end);
    const need = () => { if (!state.file) throw Error('Please choose a video first.'); };
    ui.actions(ui.button('Set start at current time', () => { need(); start.control.value = state.player.currentTime.toFixed(1); }, 'alt'),
      ui.button('Set end at current time', () => { need(); end.control.value = state.player.currentTime.toFixed(1); }, 'alt'));
    exporter(ui, 'Trim video', 'trimmed', () => {
      need();
      const a = start.control.valueAsNumber, b = Math.min(end.control.valueAsNumber, state.player.duration);
      if (!(a >= 0 && b - a >= .2)) throw Error('End time must be after start time.');
      const w = state.player.videoWidth, ht = state.player.videoHeight;
      return { state, options: { start: a, end: b, width: even(w), height: even(ht), bitrate: Math.min(12e6, Math.max(1e6, w * ht * 4)) } };
    });
  });

  tool('video-compressor', ui => {
    const state = picker(ui, ({ file, player }) => ui.say(`${player.videoWidth}×${player.videoHeight}, ${clock(player.duration)}, ${size(file.size)}`));
    const height = ui.select('Resolution', [['0', 'Keep original'], ['1080', '1080p'], ['720', '720p'], ['480', '480p'], ['360', '360p']], '720');
    const level = ui.select('Quality', [['0.75', 'High'], ['0.5', 'Balanced'], ['0.3', 'Smallest file']], '0.5');
    ui.row(height, level);
    exporter(ui, 'Compress video', 'compressed', () => {
      if (!state.file) throw Error('Please choose a video first.');
      const p = state.player, target = Number(height.control.value) || p.videoHeight;
      const s = Math.min(1, target / Math.min(p.videoWidth, p.videoHeight));
      const w = even(p.videoWidth * s), ht = even(p.videoHeight * s);
      const original = state.file.size * 8 / p.duration;
      const bitrate = Math.round(Math.max(150e3, Math.min(w * ht * 4, original) * Number(level.control.value)));
      return { state, options: { start: 0, end: p.duration, width: w, height: ht, bitrate } };
    });
  });

  // Saves a video from a direct file link. Platform pages (YouTube etc.) are not extracted.
  tool('universal-video-downloader', ui => {
    const url = ui.input('Direct video file link', { type: 'url', placeholder: 'https://example.com/video.mp4' });
    const allowed = h('input', { type: 'checkbox' });
    ui.add(url, h('label', { class: 'tp-check' }, allowed, 'I own this video or have permission to download it'));
    const bar = h('i'), progress = h('div', { class: 'tp-progress', hidden: true }, bar);
    ui.add(progress);
    const platforms = {
      'youtube.com': 'For your own videos use YouTube Studio → Content → ⋮ → Download, or Google Takeout.',
      'youtu.be': 'For your own videos use YouTube Studio → Content → ⋮ → Download, or Google Takeout.',
      'facebook.com': 'For your own videos use Facebook’s “Download your information” option.',
      'fb.watch': 'For your own videos use Facebook’s “Download your information” option.',
      'instagram.com': 'For your own posts use Instagram’s “Download your information” option.',
      'tiktok.com': 'Use the Save video option inside TikTok when the creator allows it.'
    };
    ui.actions(ui.button('Get video', async () => {
      ui.out.replaceChildren();
      let link;
      try { link = new URL(url.control.value.trim()); if (!/^https?:$/.test(link.protocol)) throw 0; }
      catch { throw Error('Please paste a full link starting with https://'); }
      const host = link.hostname.replace(/^(www|m)\./, '');
      const platform = Object.keys(platforms).find(d => host === d || host.endsWith('.' + d));
      if (platform) throw Error('This tool does not download from ' + platform + '. ' + platforms[platform]);
      if (!allowed.checked) throw Error('Please confirm that you have permission to download this video.');
      const name = decodeURIComponent(link.pathname.split('/').pop() || '').replace(/[^\w.\- ]+/g, '_') || 'video.mp4';
      const fallback = () => {
        ui.out.replaceChildren(h('video', { class: 'tp-preview', controls: true, src: link.href }),
          h('div', { class: 'tp-actions' }, h('a', { class: 'tp-btn', href: link.href, target: '_blank', rel: 'noopener noreferrer' }, 'Open video in new tab')));
        ui.say('That website does not allow direct saving here. Open the video, then use your browser’s download option.');
      };
      ui.say('Checking link…');
      let response;
      try { response = await fetch(link.href); } catch { return fallback(); }
      if (!response.ok) throw Error(`The server returned an error (${response.status}).`);
      const type = response.headers.get('content-type') || '';
      if (!/^video\//i.test(type) && !(/octet-stream/i.test(type) && /\.(mp4|webm|mov|mkv|m4v|ogv)$/i.test(name))) {
        response.body?.cancel();
        throw Error('This link is a web page, not a video file. Use a link that points to the video file itself (ending in .mp4, .webm, …).');
      }
      const total = Number(response.headers.get('content-length')) || 0;
      const reader = response.body.getReader(), chunks = [];
      let received = 0;
      progress.hidden = false; bar.style.width = '0';
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          if (received > 1024 * 1024 * 1024) { reader.cancel(); return fallback(); }
          if (total) bar.style.width = received / total * 100 + '%';
          ui.say(`Downloading… ${size(received)}${total ? ' of ' + size(total) : ''}`);
        }
      } finally { progress.hidden = true; }
      const blob = new Blob(chunks, { type });
      const file = /\.\w{2,4}$/.test(name) ? name : name + (type.includes('webm') ? '.webm' : '.mp4');
      ui.out.replaceChildren(h('video', { class: 'tp-preview', controls: true, src: URL.createObjectURL(blob) }),
        h('div', { class: 'tp-actions' }, ui.button(`Save ${file} (${size(blob.size)})`, () => download(file, blob))));
      ui.say('Video ready. Press Save.', 'ok');
    }));
  });
})();
