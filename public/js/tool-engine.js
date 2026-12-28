
(()=>{
const $=s=>document.querySelector(s), app=$('#toolApp'); if(!app)return;
const slug=location.pathname.split('/').pop().replace('.html','');
const meta=(window.NEXOTILY_TOOL_GROUPS||[]).flatMap(g=>g.tools).find(t=>t.slug===slug)||{name:slug,desc:''};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
app.innerHTML=`<div class="tool-panel"><div class="tool-controls" id="toolControls"></div><div class="tool-actions" id="toolActions"></div><div id="toolStatus" class="tool-status" role="status"></div><div id="toolOutput" class="tool-output" aria-live="polite"></div></div>`;
const controls=$('#toolControls'), actions=$('#toolActions'), output=$('#toolOutput'), status=$('#toolStatus');
const field=(label,id,placeholder='',type='textarea')=>`<label class="field-label">${label}${type==='textarea'?`<textarea id="${id}" placeholder="${placeholder}"></textarea>`:`<input id="${id}" type="${type}" placeholder="${placeholder}">`}</label>`;
const btn=(id,label)=>`<button class="primary-btn" id="${id}" type="button">${label}</button>`;
const input=(id)=>$('#'+id)?.value||'';
const say=s=>status.textContent=s;
const download=(name,blob)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
const textOut=s=>{output.textContent=s;};
const canvasImage=(file,fn)=>{if(!file)return say('Please choose an image first.');const im=new Image(),url=URL.createObjectURL(file);im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);fn(c,x,im);URL.revokeObjectURL(url)};im.onerror=()=>say('Could not read this image.');im.src=url};
const fileField=(accept='*/*',multiple=false)=>`<label class="field-label">Choose file<input id="fileInput" type="file" accept="${accept}" ${multiple?'multiple':''}></label>`;
const textField=()=>field('Enter text','sourceText','Type or paste your content here');
const set=(html,buttons)=>{controls.innerHTML=html;actions.innerHTML=buttons||'';};
const run=(id,fn)=>$('#'+id)?.addEventListener('click',()=>{try{fn()}catch(e){say(e.message||'Something went wrong.')}});
const ai=async(task)=>{const t=input('sourceText');if(!t.trim())return say('Enter some text first.');say('Generating…');try{const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,text:t})});const d=await r.json();if(!r.ok)throw Error(d.error||'AI service unavailable');textOut(d.result||'No result returned.');say('Done.');}catch(e){say(e.message)}};

switch(slug){

case 'hashtag-generator': {
  set(`
    <label class="field-label" for="hashtagTopic">
      Topic or keyword
      <input id="hashtagTopic" type="text" placeholder="e.g. Artificial Intelligence, Travel, Fashion">
    </label>

    <label class="field-label" for="hashtagPlatform">
      Select social media platform
      <select id="hashtagPlatform">
        <option value="instagram">Instagram</option>
        <option value="facebook">Facebook</option>
        <option value="tiktok">TikTok</option>
        <option value="youtube">YouTube</option>
        <option value="x">X (Twitter)</option>
      </select>
    </label>

    <label class="field-label" for="hashtagCount">
      Number of hashtags
      <select id="hashtagCount">
        <option value="10">10 Hashtags</option>
        <option value="15" selected>15 Hashtags</option>
        <option value="20">20 Hashtags</option>
        <option value="25">25 Hashtags</option>
        <option value="30">30 Hashtags</option>
      </select>
    </label>

    <p class="muted">Enter a topic to generate relevant social media hashtags.</p>
  `,btn('generateHashtags','Generate Hashtags'));

  const hashtagSets = {
    ai:['AI','ArtificialIntelligence','MachineLearning','DeepLearning','GenerativeAI','AITools','FutureOfAI','TechInnovation','Automation','DataScience','DigitalTransformation'],
    technology:['Technology','TechNews','Innovation','TechTrends','FutureTechnology','DigitalWorld','TechUpdates','Gadgets','SmartTechnology','EmergingTech'],
    marketing:['DigitalMarketing','MarketingTips','SocialMediaMarketing','OnlineMarketing','ContentMarketing','MarketingStrategy','BrandBuilding','DigitalGrowth','MarketingIdeas'],
    business:['Business','Entrepreneurship','SmallBusiness','BusinessGrowth','Startup','BusinessTips','SuccessMindset','Leadership','Innovation'],
    travel:['Travel','TravelPhotography','TravelDiaries','ExploreTheWorld','TravelInspiration','Adventure','Wanderlust','BeautifulDestinations','TravelLife'],
    food:['Food','Foodie','FoodLovers','FoodPhotography','Delicious','HomeCooking','FoodInspiration','Cooking','FoodBlog','Yummy'],
    fitness:['Fitness','HealthyLifestyle','Workout','FitnessMotivation','Wellness','Exercise','ActiveLifestyle','HealthTips','StayActive'],
    fashion:['Fashion','Style','FashionTrends','OutfitIdeas','FashionInspiration','StreetStyle','StyleInspiration','FashionDaily','OOTD','TrendingFashion'],
    education:['Education','Learning','Knowledge','StudyTips','OnlineLearning','EducationMatters','StudentLife','LearnSomethingNew','SkillsDevelopment'],
    photography:['Photography','PhotographyLovers','PhotoOfTheDay','PhotographyDaily','CreativePhotography','PhotoInspiration','CaptureTheMoment'],
    gaming:['Gaming','Gamer','GamingCommunity','VideoGames','Gameplay','GamingLife','OnlineGaming','GameOn','GamingSetup'],
    nature:['Nature','NaturePhotography','Wildlife','BeautifulNature','Earth','Environment','ExploreNature','NatureLovers','PlanetEarth'],
    social:['SocialMedia','ContentCreator','CreatorCommunity','DigitalCreator','OnlineCommunity','ContentCreation','SocialMediaTips','CreativeContent']
  };

  const platformTags = {
    instagram:['InstaDaily','InstagramContent','InstaGood','InstagramReels'],
    facebook:['FacebookCommunity','FacebookPost','ConnectAndShare'],
    tiktok:['TikTok','TikTokCreator','TikTokTrend','ForYou'],
    youtube:['YouTube','YouTubeCreator','YouTubeChannel','YouTubeContent'],
    x:['XCommunity','TwitterCommunity','DailyUpdates']
  };

  const topicMap = [
    {keys:['artificial intelligence','artificialintelligence','ai ',' ai','machine learning','chatgpt','generative ai'],type:'ai'},
    {keys:['technology','tech','gadget','software','computer','smartphone'],type:'technology'},
    {keys:['marketing','seo','social media','advertising','branding'],type:'marketing'},
    {keys:['business','startup','entrepreneur','company'],type:'business'},
    {keys:['travel','tourism','holiday','vacation','destination'],type:'travel'},
    {keys:['food','recipe','cooking','restaurant'],type:'food'},
    {keys:['fitness','workout','exercise','health'],type:'fitness'},
    {keys:['fashion','clothing','style','outfit','beauty'],type:'fashion'},
    {keys:['education','learning','study','school','course'],type:'education'},
    {keys:['photo','photography','camera'],type:'photography'},
    {keys:['gaming','game','esports'],type:'gaming'},
    {keys:['nature','wildlife','environment','earth','forest'],type:'nature'},
    {keys:['creator','content','influencer','social media'],type:'social'}
  ];

  const makeHashtags = (topic,platform,count) => {
    const normalized=topic.trim().toLowerCase();
    const words=topic.trim()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'')
      .split(/[\s,;.!?()[\]{}"'`]+/)
      .map(w=>w.replace(/[^a-zA-Z0-9]/g,''))
      .filter(w=>w.length>1);

    const matching=topicMap.find(item=>item.keys.some(k=>normalized.includes(k)));
    const category=matching?hashtagSets[matching.type]:[];

    const general=['TrendingNow','ExploreMore','Inspiration','CreativeIdeas','DailyInspiration','DiscoverMore','Community','ShareYourStory','NewIdeas'];

    const combined=[
      words.join(''),
      ...words,
      ...category,
      ...(platformTags[platform]||[]),
      ...general
    ];

    const seen=new Set();
    return combined
      .map(tag=>tag.replace(/[^a-zA-Z0-9]/g,''))
      .filter(tag=>{
        if(!tag)return false;
        const key=tag.toLowerCase();
        if(seen.has(key))return false;
        seen.add(key);
        return true;
      })
      .map(tag=>'#'+tag)
      .slice(0,Math.min(count,30));
  };

  run('generateHashtags',()=>{
    const topic=input('hashtagTopic').trim();
    const platform=input('hashtagPlatform');
    const count=Number(input('hashtagCount'))||15;

    if(!topic)return say('Please enter a topic or keyword first.');

    const hashtags=makeHashtags(topic,platform,count);
    if(!hashtags.length)return say('Could not generate hashtags. Try another keyword.');

    const platformNames={
      instagram:'Instagram',
      facebook:'Facebook',
      tiktok:'TikTok',
      youtube:'YouTube',
      x:'X'
    };

    output.innerHTML=`
      <style>
        .nexo-hashtag-result{
          width:100%;
          box-sizing:border-box;
          padding:16px;
          border:1px solid #e2e8f0;
          border-radius:14px;
          background:#fff;
        }
        .nexo-hashtag-heading{
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:10px;
          flex-wrap:wrap;
          margin-bottom:14px;
        }
        .nexo-hashtag-heading strong{
          font-size:16px;
          color:#172b4d;
        }
        .nexo-hashtag-count{
          font-size:12px;
          color:#155eef;
          background:#eff6ff;
          border-radius:20px;
          padding:5px 10px;
        }
        .nexo-hashtag-grid{
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          gap:8px;
          margin:0 0 18px;
        }
        .nexo-hashtag-chip{
          display:inline-flex;
          align-items:center;
          justify-content:center;
          min-height:34px;
          padding:6px 11px;
          border:1px solid #dbeafe;
          border-radius:8px;
          background:#f1f6ff;
          color:#155eef;
          font-size:13px;
          font-weight:600;
          line-height:1.3;
          cursor:pointer;
          overflow-wrap:anywhere;
          max-width:100%;
          box-sizing:border-box;
        }
        .nexo-hashtag-chip:hover{
          background:#e0ecff;
          border-color:#155eef;
        }
        .nexo-hashtag-copybox{
          padding:13px;
          border:1px solid #e2e8f0;
          border-radius:10px;
          background:#f8fafc;
        }
        .nexo-hashtag-copybox strong{
          font-size:14px;
          color:#172b4d;
        }
        .nexo-hashtag-text{
          margin:10px 0 13px;
          font-size:13px;
          line-height:1.8;
          color:#334155;
          overflow-wrap:anywhere;
        }
        .nexo-hashtag-copybox .primary-btn{
          width:100%;
          max-width:230px;
        }
        @media(max-width:480px){
          .nexo-hashtag-result{padding:12px}
          .nexo-hashtag-grid{gap:7px}
          .nexo-hashtag-chip{font-size:12px;padding:6px 9px}
        }
      </style>

      <section class="nexo-hashtag-result">
        <div class="nexo-hashtag-heading">
          <strong>Generated Hashtags</strong>
          <span class="nexo-hashtag-count">${hashtags.length} Hashtags · ${esc(platformNames[platform])}</span>
        </div>

        <div class="nexo-hashtag-grid">
          ${hashtags.map((tag,index)=>`
            <button type="button"
              class="nexo-hashtag-chip"
              data-index="${index}"
              title="Copy ${esc(tag)}">
              ${esc(tag)}
            </button>
          `).join('')}
        </div>

        <div class="nexo-hashtag-copybox">
          <strong>Copy-ready hashtags</strong>
          <p class="nexo-hashtag-text">${esc(hashtags.join(' '))}</p>
          <button type="button" class="primary-btn" id="copyAllHashtags">
            Copy All Hashtags
          </button>
        </div>

        <p class="muted" style="font-size:12px;margin:12px 0 0">
          Suggestions are generated from your topic. They are not verified live trending hashtags.
        </p>
      </section>
    `;

    const copyText=async(text)=>{
      try{
        if(navigator.clipboard&&window.isSecureContext){
          await navigator.clipboard.writeText(text);
        }else{
          const temp=document.createElement('textarea');
          temp.value=text;
          temp.style.position='fixed';
          temp.style.opacity='0';
          document.body.appendChild(temp);
          temp.select();
          const success=document.execCommand('copy');
          temp.remove();
          if(!success)throw Error('Copy failed');
        }
        return true;
      }catch(e){
        return false;
      }
    };

    $('#copyAllHashtags').addEventListener('click',async()=>{
      const success=await copyText(hashtags.join(' '));
      say(success?'All hashtags copied successfully.':'Could not copy. Please select and copy manually.');
    });

    output.querySelectorAll('.nexo-hashtag-chip').forEach(button=>{
      button.addEventListener('click',async()=>{
        const tag=hashtags[Number(button.dataset.index)];
        const success=await copyText(tag);
        say(success?`${tag} copied successfully.`:'Could not copy this hashtag.');
      });
    });

    say(`${hashtags.length} hashtags generated successfully.`);
  });

  break;
}

case 'word-counter':case 'character-counter':
  set(textField());
  {
    const update=()=>{
      const t=input('sourceText'),words=t.trim()?t.trim().split(/\s+/).length:0;
      output.textContent=`Words: ${words}\nCharacters (with spaces): ${t.length}\nCharacters (without spaces): ${t.replace(/\s/g,'').length}\nSentences: ${(t.match(/[.!?]+/g)||[]).length}\nParagraphs: ${t.trim()?t.split(/\n\s*\n/).filter(Boolean).length:0}\nEstimated reading time: ${Math.max(1,Math.ceil(words/200))} min`;
    };
    $('#sourceText').addEventListener('input',update);
    update();
  }
  break;

case 'text-case-converter':
  set(textField(),['UPPERCASE','lowercase','Title Case','Sentence case','aLtErNaTiNg'].map((x,i)=>`<button class="secondary-btn case-btn" data-case="${i}">${x}</button>`).join(''));
  actions.addEventListener('click',e=>{
    const b=e.target.closest('[data-case]');
    if(!b)return;
    let t=input('sourceText');
    const f=[
      ()=>t.toUpperCase(),
      ()=>t.toLowerCase(),
      ()=>t.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()),
      ()=>t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g,c=>c.toUpperCase()),
      ()=>[...t].map((c,i)=>i%2?c.toLowerCase():c.toUpperCase()).join('')
    ][+b.dataset.case];
    textOut(f());
  });
  break;

case 'url-encoder':
  set(textField(),btn('enc','Encode')+btn('dec','Decode'));
  run('enc',()=>textOut(encodeURIComponent(input('sourceText'))));
  run('dec',()=>{try{textOut(decodeURIComponent(input('sourceText')))}catch{textOut('Invalid encoded URL text.')}});
  break;

case 'json-formatter':
  set(textField(),btn('pretty','Format JSON')+btn('minify','Minify JSON')+btn('validate','Validate'));
  run('pretty',()=>textOut(JSON.stringify(JSON.parse(input('sourceText')),null,2)));
  run('minify',()=>textOut(JSON.stringify(JSON.parse(input('sourceText')))));
  run('validate',()=>{JSON.parse(input('sourceText'));say('Valid JSON ✓');});
  break;

case 'markdown-to-html':
  set(textField(),btn('convert','Preview HTML')+btn('copy','Copy HTML'));
  let html='';
  run('convert',()=>{
    html=input('sourceText').split('\n').map(l=>
      l.startsWith('### ')?`<h3>${esc(l.slice(4))}</h3>`:
      l.startsWith('## ')?`<h2>${esc(l.slice(3))}</h2>`:
      l.startsWith('# ')?`<h1>${esc(l.slice(2))}</h1>`:
      `<p>${esc(l).replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')}</p>`
    ).join('');
    output.innerHTML=html;
    say('Basic Markdown preview generated.');
  });
  run('copy',()=>navigator.clipboard.writeText(html).then(()=>say('HTML copied.')).catch(()=>say('Clipboard permission unavailable.')));
  break;

case 'ai-email-writer':case 'paragraph-rewriter':case 'text-summarizer':case 'caption-generator':case 'blog-title-generator':
  set(textField(),btn('generate','Generate'));
  run('generate',()=>ai(({
    'ai-email-writer':'email',
    'paragraph-rewriter':'rewrite',
    'text-summarizer':'summarize',
    'caption-generator':'caption',
    'blog-title-generator':'title'
  })[slug]));
  break;

case 'unit-converter':
  set(`<label class="field-label">Value<input id="val" type="number" value="1"></label><label class="field-label">Convert<input id="unitFrom" value="km"></label><label class="field-label">To<input id="unitTo" value="mile"></label>`,btn('convert','Convert'));
  run('convert',()=>{
    const v=+input('val'),a=input('unitFrom').toLowerCase(),b=input('unitTo').toLowerCase(),u={m:1,km:1000,cm:.01,mm:.001,mile:1609.344,ft:.3048,inch:.0254,kg:1,g:.001,lb:.453592,l:1,ml:.001};
    const kind=x=>['kg','g','lb'].includes(x)?'mass':['l','ml'].includes(x)?'volume':'length';
    if(!(a in u&&b in u)||kind(a)!==kind(b))return say('Supported groups: length (m, km, cm, mm, mile, ft, inch), mass (kg, g, lb), volume (l, ml).');
    textOut(`${v} ${a} = ${v*u[a]/u[b]} ${b}`);
  });
  break;

case 'color-picker': {
  set(`
    <label class="field-label" for="color">Choose a color</label>
    <input id="color" type="color" value="#155eef" aria-label="Choose a color"
      style="display:block;appearance:auto;-webkit-appearance:auto;width:100%;min-height:65px;padding:5px;border:1px solid #cbd5e1;border-radius:12px;background:#ffffff;cursor:pointer;">
    <p class="muted">Tap the color selector to choose any color.</p>
  `);

  const colorInput=$('#color');

  const updateColor=()=>{
    const c=colorInput.value.toUpperCase();
    const r=parseInt(c.slice(1,3),16);
    const g=parseInt(c.slice(3,5),16);
    const b=parseInt(c.slice(5,7),16);

    output.innerHTML=`
      <div style="height:130px;width:100%;border-radius:12px;background:${c};border:1px solid #cbd5e1;margin:12px 0"></div>
      <div style="padding:16px;border-radius:12px;background:#f1f5f9;color:#1e293b;margin-top:12px">
        <div style="margin-bottom:15px">
          <strong>HEX Color Code</strong>
          <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap">
            <code style="font-size:18px;font-weight:700">${c}</code>
            <button type="button" class="secondary-btn" id="copyHex">Copy HEX</button>
          </div>
        </div>
        <div>
          <strong>RGB Color Code</strong>
          <div style="display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap">
            <code style="font-size:16px;font-weight:700">rgb(${r}, ${g}, ${b})</code>
            <button type="button" class="secondary-btn" id="copyRgb">Copy RGB</button>
          </div>
        </div>
      </div>
    `;

    $('#copyHex').addEventListener('click',async()=>{
      try{await navigator.clipboard.writeText(c);say('HEX code copied successfully.')}
      catch{say('Clipboard access unavailable.')}
    });

    $('#copyRgb').addEventListener('click',async()=>{
      try{await navigator.clipboard.writeText(`rgb(${r}, ${g}, ${b})`);say('RGB code copied successfully.')}
      catch{say('Clipboard access unavailable.')}
    });
  };

  colorInput.addEventListener('input',updateColor);
  colorInput.addEventListener('change',updateColor);
  updateColor();
  break;
}

case 'video-format-info':
  textOut('MP4: widely supported; usually H.264/AAC.\nWebM: web-friendly; VP8/VP9/AV1 and Opus/Vorbis.\nMOV: QuickTime container; support varies.\nMKV: flexible container; device support varies.\nAVI: older container; codec compatibility varies.\nNote: container extension alone does not identify the video codec.');
  break;

case 'video-size-calculator':
  set(`<label class="field-label">Bitrate (Mbps)<input id="rate" type="number" value="8" min="0.01" step="0.1"></label><label class="field-label">Duration (minutes)<input id="mins" type="number" value="10" min="0.01"></label>`,btn('calc','Calculate'));
  run('calc',()=>{
    const mb=+input('rate')*+input('mins')*60/8;
    textOut(`Estimated size: ${(mb/1000).toFixed(3)} GB (${mb.toFixed(1)} MB), excluding audio/container overhead.`);
  });
  break;

case 'video-metadata-viewer':
  set(fileField('video/*'));
  actions.innerHTML=btn('inspect','Inspect video');
  run('inspect',()=>{
    const f=$('#fileInput').files[0];
    if(!f)return say('Choose a video file.');
    const v=document.createElement('video');
    v.preload='metadata';
    v.onloadedmetadata=()=>{
      textOut(`Name: ${f.name}\nSize: ${(f.size/1048576).toFixed(2)} MB\nType: ${f.type||'Unknown'}\nDuration: ${v.duration.toFixed(2)} seconds\nDimensions: ${v.videoWidth} × ${v.videoHeight}`);
      URL.revokeObjectURL(v.src);
    };
    v.onerror=()=>say('This browser could not read video metadata.');
    v.src=URL.createObjectURL(f);
  });
  break;

case 'video-link-organizer':
  set(field('Video links (one per line)','sourceText','Paste URLs here'),btn('organize','Organize')+btn('copy','Copy list'));
  let links=[];
  run('organize',()=>{
    links=[...new Set(input('sourceText').split(/\n+/).map(s=>s.trim()).filter(s=>/^https?:\/\//i.test(s)))].sort();
    textOut(links.join('\n')||'No valid http/https links found.');
  });
  run('copy',()=>navigator.clipboard.writeText(links.join('\n')).then(()=>say('Copied.')));
  break;

case 'meta-tag-generator':case 'open-graph-preview':case 'schema-markup-generator':case 'sitemap-generator': {
  const fields=slug==='sitemap-generator'
    ?field('Website URL','url','https://example.com','url')
    :field('Page title','title','Page title')+field('Description','desc','Short page description')+field('Website URL','url','https://example.com','url');
  set(fields,btn('make','Generate'));
  run('make',()=>{
    const url=input('url'),title=input('title'),desc=input('desc');
    let s=slug==='sitemap-generator'
      ?`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(url)}</loc></url></urlset>`
      :slug==='schema-markup-generator'
      ?JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,description:desc,url},null,2)
      :`<title>${esc(title)}</title>\n<meta name="description" content="${esc(desc)}">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(desc)}">\n<meta property="og:url" content="${esc(url)}">`;
    textOut(s);
  });
  break;
}

case 'html-minifier':case 'css-minifier':case 'javascript-minifier':
  set(textField(),btn('minify','Minify'));
  run('minify',()=>{
    let t=input('sourceText');
    t=t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,])\s*/g,'$1').trim();
    textOut(t);
  });
  break;

case 'qr-code-generator':
  set(field('Text or URL','sourceText','https://example.com'),btn('make','Generate QR'));
  run('make',()=>{
    const t=input('sourceText').trim();
    if(!t)return say('Enter text or URL.');
    output.innerHTML=`<img alt="QR code" width="240" height="240" src="https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(t)}"><p>QR image is provided by an external QR service.</p>`;
  });
  break;

case 'image-converter':case 'image-resizer':case 'image-compressor':case 'image-cropper':case 'favicon-generator':case 'background-remover':
  set(fileField('image/*'));
  if(slug==='image-resizer')controls.insertAdjacentHTML('beforeend',`<label class="field-label">Width (px)<input id="w" type="number" value="800"></label><label class="field-label">Height (px)<input id="h" type="number" value="600"></label>`);
  if(slug==='image-compressor')controls.insertAdjacentHTML('beforeend',`<label class="field-label">JPEG quality<input id="quality" type="range" min="10" max="100" value="75"></label>`);
  if(slug==='image-cropper')controls.insertAdjacentHTML('beforeend',`<p>Center crop to a square.</p>`);
  if(slug==='background-remover')controls.insertAdjacentHTML('beforeend',`<label class="field-label">Background color to remove<input id="keyColor" type="color" value="#ffffff"></label><p class="muted">Basic color-key removal only; this is not AI subject detection.</p>`);
  actions.innerHTML=btn('process','Process image');
  run('process',()=>{
    const f=$('#fileInput').files[0];
    canvasImage(f,(c,x,im)=>{
      if(slug==='image-resizer'){
        const w=Math.max(1,+input('w')),h=Math.max(1,+input('h')),tmp=document.createElement('canvas');
        tmp.width=w;tmp.height=h;
        tmp.getContext('2d').drawImage(im,0,0,w,h);
        c.width=w;c.height=h;x=c.getContext('2d');x.drawImage(tmp,0,0);
      }else if(slug==='image-cropper'){
        const side=Math.min(c.width,c.height),sx=(c.width-side)/2,sy=(c.height-side)/2,tmp=document.createElement('canvas');
        tmp.width=tmp.height=side;
        tmp.getContext('2d').drawImage(c,sx,sy,side,side,0,0,side,side);
        c.width=c.height=side;x=c.getContext('2d');x.drawImage(tmp,0,0);
      }else if(slug==='background-remover'){
        const d=x.getImageData(0,0,c.width,c.height),hex=input('keyColor'),r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
        for(let i=0;i<d.data.length;i+=4)if(Math.abs(d.data[i]-r)<35&&Math.abs(d.data[i+1]-g)<35&&Math.abs(d.data[i+2]-b)<35)d.data[i+3]=0;
        x.putImageData(d,0,0);
      }
      const mime=slug==='image-converter'?'image/png':slug==='favicon-generator'||slug==='background-remover'?'image/png':'image/jpeg',quality=slug==='image-compressor'?+input('quality')/100:.9;
      c.toBlob(blob=>{
        if(!blob)return say('Image export failed.');
        const previewURL=URL.createObjectURL(blob);
        output.innerHTML=`<img alt="Processed image preview" class="processed-image" src="${previewURL}"><p>Output size: ${(blob.size/1024).toFixed(1)} KB</p>`;
        const a=document.createElement('button');
        a.className='secondary-btn';
        a.textContent='Download image';
        a.onclick=()=>download(slug+'-output.'+(mime==='image/png'?'png':'jpg'),blob);
        output.append(a);
        say('Image processed in your browser.');
      },mime,quality);
    });
  });
  break;

case 'image-to-pdf':case 'pdf-merger':case 'pdf-splitter':case 'pdf-to-image':case 'text-extractor':
  set(fileField(slug==='image-to-pdf'?'image/*':slug==='text-extractor'?'.txt,.pdf,.docx':'application/pdf',slug==='pdf-merger'||slug==='image-to-pdf')+(slug==='pdf-splitter'?field('Pages to extract (e.g. 1-3,5)','pages','1-3,5','text'):''));
  output.innerHTML='<p class="muted">PDF operations require the PDF library to load. The selected files are processed in your browser.</p>';
  actions.innerHTML=btn('process','Process files');
  run('process',async()=>{
    const fs=[...$('#fileInput').files];
    if(!fs.length)return say('Choose file(s) first.');
    try{
      await loadScript('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js');
      const {PDFDocument}=PDFLib;
      if(slug==='image-to-pdf'){
        const pdf=await PDFDocument.create();
        for(const f of fs){
          const bytes=await f.arrayBuffer(),img=f.type==='image/png'?await pdf.embedPng(bytes):await pdf.embedJpg(bytes),page=pdf.addPage([img.width,img.height]);
          page.drawImage(img,{x:0,y:0,width:img.width,height:img.height});
        }
        download('images.pdf',new Blob([await pdf.save()],{type:'application/pdf'}));
      }else if(slug==='pdf-merger'){
        const out=await PDFDocument.create();
        for(const f of fs){
          const src=await PDFDocument.load(await f.arrayBuffer()),pages=await out.copyPages(src,src.getPageIndices());
          pages.forEach(p=>out.addPage(p));
        }
        download('merged.pdf',new Blob([await out.save()],{type:'application/pdf'}));
      }else if(slug==='pdf-splitter'){
        const src=await PDFDocument.load(await fs[0].arrayBuffer()),out=await PDFDocument.create(),range=(input('pages')||'1').split(',').flatMap(x=>{
          const m=x.trim().match(/^(\d+)(?:-(\d+))?$/);
          return m?Array.from({length:Math.max(0,+((m[2]||m[1]))-(+m[1])+1)},(_,i)=>+m[1]+i-1):[];
        }).filter(n=>n>=0&&n<src.getPageCount());
        if(!range.length)throw Error('Enter valid page numbers, e.g. 1-3,5.');
        const p=await out.copyPages(src,[...new Set(range)]);
        p.forEach(x=>out.addPage(x));
        download('split-pages.pdf',new Blob([await out.save()],{type:'application/pdf'}));
        say('Selected pages exported.');
      }else if(slug==='pdf-to-image'){
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
        pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        const pdf=await pdfjsLib.getDocument({data:await fs[0].arrayBuffer()}).promise;
        for(let n=1;n<=pdf.numPages;n++){
          const page=await pdf.getPage(n),vp=page.getViewport({scale:1.5}),c=document.createElement('canvas');
          c.width=vp.width;c.height=vp.height;
          await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
          const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
          download(`pdf-page-${n}.png`,blob);
        }
        say(`${pdf.numPages} page image(s) exported.`);
      }else{
        if(fs[0].type==='text/plain'||fs[0].name.endsWith('.txt'))textOut(await fs[0].text());
        else if(fs[0].name.toLowerCase().endsWith('.pdf')){
          await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
          pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          const pdf=await pdfjsLib.getDocument({data:await fs[0].arrayBuffer()}).promise;
          let txt='';
          for(let n=1;n<=pdf.numPages;n++){
            const p=await pdf.getPage(n),c=await p.getTextContent();
            txt+=c.items.map(x=>x.str).join(' ')+'\n';
          }
          textOut(txt||'No selectable text found in this PDF.');
        }else if(fs[0].name.toLowerCase().endsWith('.docx')){
          await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js');
          const r=await mammoth.extractRawText({arrayBuffer:await fs[0].arrayBuffer()});
          textOut(r.value);
        }else say('Supported formats: TXT, PDF and DOCX.');
      }
    }catch(e){say('PDF library or file error: '+e.message)}
  });
  break;

case 'pdf-page-counter':
  set(fileField('application/pdf'),btn('count','Count PDF pages'));
  run('count',async()=>{
    const f=$('#fileInput').files[0];
    if(!f)return say('Choose a PDF file.');
    try{
      await loadScript('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js');
      const pdf=await PDFLib.PDFDocument.load(await f.arrayBuffer());
      textOut(`File: ${f.name}\nPages: ${pdf.getPageCount()}`);
    }catch(e){say('Could not read this PDF: '+e.message)}
  });
  break;

case 'job-search':
  set(field('Job title or keyword','q','e.g. frontend developer','text')+field('Location','loc','Remote or country','text'),btn('search','Search jobs'));
  run('search',async()=>{
    say('Searching…');
    try{
      const r=await fetch('/api/jobs?q='+encodeURIComponent(input('q'))+'&location='+encodeURIComponent(input('loc'))),d=await r.json();
      if(!r.ok)throw Error(d.error||'Job search failed');
      output.innerHTML='';
      d.jobs.forEach(j=>{
        const a=document.createElement('a');
        a.href=j.url;a.target='_blank';a.rel='noopener';a.className='job-card';
        a.innerHTML=`<b>${esc(j.title)}</b><p>${esc(j.company)} · ${esc(j.location)} · ${esc(j.source)}</p><span>View job →</span>`;
        output.append(a);
      });
      say(`${d.jobs.length} jobs found from ${d.sourcesAvailable} sources.`);
    }catch(e){say(e.message)}
  });
  break;

default:
  textOut('This tool is not configured.');
}

function loadScript(src){
  return new Promise((resolve,reject)=>{
    if(document.querySelector(`script[src="${src}"]`))return resolve();
    const s=document.createElement('script');
    s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('Could not load required library'));
    document.head.append(s);
  });
}
})();
