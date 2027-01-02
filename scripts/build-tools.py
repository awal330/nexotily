#!/usr/bin/env python3
"""Builds the tool pages in public/tools. Edit TOOLS below, then run: python3 scripts/build-tools.py
The header/menu and ads are added automatically by global-nav.js and the middleware."""
import html, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://nexotily.xyz"
LOCAL = "Your files are processed in your browser and are not uploaded to Nexotily."
AI = "The text you enter is sent to an AI service to create the result. Do not enter passwords or private information."

def T(slug, module, icon, name, title, desc, steps, faq, related, privacy=LOCAL, intro=None):
    return dict(slug=slug, module=module, icon=icon, name=name, title=title, desc=desc,
                steps=steps, faq=faq, related=related, privacy=privacy, intro=intro or desc)

TOOLS = [
 T("ai-email-writer","text","✉️","AI Email Writer","Free AI Email Writer",
   "Turn a short note into a clear, professional email with a subject line, using AI.",
   ["Describe who the email is for and what you want to say.","Press Write email.","Check the draft, then copy it."],
   [("Is the email ready to send?","Read it first. Check names, dates and facts, because AI can make mistakes."),("Can I write my note in simple words?","Yes. A few short points are enough.")],
   ["paragraph-rewriter","text-summarizer","word-counter"], AI),
 T("paragraph-rewriter","text","🔁","Paragraph Rewriter","Free Paragraph Rewriter",
   "Rewrite a paragraph so it reads more clearly and professionally while keeping its meaning.",
   ["Paste your paragraph.","Press Rewrite.","Compare the result with your original and copy it."],
   [("Will the meaning change?","The tool aims to keep it, but always check the result."),("How long can the text be?","Up to 12,000 characters at a time.")],
   ["text-summarizer","ai-email-writer","word-counter"], AI),
 T("text-summarizer","text","📝","Text Summarizer","Free Text Summarizer",
   "Shorten a long article or set of notes into clear bullet points.",
   ["Paste the text.","Press Summarize.","Copy or download the summary."],
   [("Does it keep every detail?","No. A summary keeps the main points only, so check the original for important details."),("Can it read a PDF?","Use the Text Extractor first, then paste the text here.")],
   ["text-extractor","paragraph-rewriter","word-counter"], AI),
 T("caption-generator","text","📣","Social Media Caption Generator","Free Social Media Caption Generator",
   "Get three caption ideas for your next social media post.",
   ["Describe your photo, video or post.","Press Generate captions.","Pick the one you like and edit it."],
   [("Which platforms can I use these on?","Any platform, including Facebook, Instagram, TikTok and X."),("Can I add hashtags?","Use the Hashtag Generator to add them.")],
   ["hashtag-generator","blog-title-generator","image-resizer"], AI),
 T("blog-title-generator","text","💡","Blog Title Generator","Free Blog Title Generator",
   "Brainstorm ten blog title ideas from your topic.",
   ["Type your blog topic.","Press Generate titles.","Choose a title that matches your article."],
   [("What makes a good title?","It says clearly what the reader will get, without promising more than the article gives."),("Can I generate again?","Yes, press the button again for new ideas.")],
   ["meta-tag-generator","caption-generator","word-counter"], AI),
 T("hashtag-generator","text","#️⃣","Hashtag Generator","Free Hashtag Generator",
   "Create hashtag ideas for Instagram, Facebook, TikTok, YouTube and X from your topic.",
   ["Type a topic or a few keywords.","Choose the platform and how many hashtags you want.","Tap one hashtag to copy it, or copy them all."],
   [("Are these trending hashtags?","No. They are suggestions built from your words, not live trend data."),("How many should I use?","A few relevant hashtags usually work better than a long unrelated list.")],
   ["caption-generator","blog-title-generator","word-counter"]),
 T("word-counter","text","🔢","Word Counter","Free Online Word Counter",
   "Count words, characters, sentences, paragraphs and reading time as you type.",
   ["Type or paste your text.","Read the live counts below the box."],
   [("How is reading time worked out?","It assumes about 200 words per minute."),("Does it work with Bangla?","Yes. Words are counted by the spaces between them.")],
   ["character-counter","text-case-converter","text-summarizer"]),
 T("character-counter","text","🔤","Character Counter","Free Character Counter",
   "Count characters with and without spaces, plus words and sentences.",
   ["Type or paste your text.","Watch the counts update instantly."],
   [("Is an emoji one character?","Simple emoji count as one. Combined emoji can count as more."),("Is my text saved?","No. It stays in your browser tab.")],
   ["word-counter","text-case-converter","meta-tag-generator"]),
 T("text-case-converter","text","🔠","Text Case Converter","Text Case Converter",
   "Change text to upper case, lower case, title case, sentence case, camelCase, snake_case or kebab-case.",
   ["Paste your text.","Press the style you want.","Copy the result."],
   [("Does Bangla have upper and lower case?","No, so Bangla letters stay the same."),("Is my original text changed?","No. The result appears separately.")],
   ["word-counter","character-counter","url-encoder"]),
 T("markdown-to-html","text","📄","Markdown to HTML","Markdown to HTML Converter",
   "Preview Markdown and get clean HTML code, including lists, links, tables and code blocks.",
   ["Write or paste Markdown.","Press Preview to check it.","Press Show HTML code to copy or download."],
   [("Are unsafe scripts removed?","Yes. The HTML is cleaned before it is shown."),("Which Markdown is supported?","Common Markdown and GitHub-style tables.")],
   ["html-minifier","text-case-converter","meta-tag-generator"]),
 T("pdf-merger","pdf","📚","PDF Merger","Merge PDF Files Free",
   "Combine several PDF files into one, in the order you choose.",
   ["Add two or more PDF files.","Use the arrows to set the order.","Press Merge PDFs and download."],
   [("Can I merge locked PDFs?","No. Remove the password first."),("Is there a page limit?","No fixed limit. Very large files depend on your device memory.")],
   ["pdf-splitter","image-to-pdf","pdf-page-counter"]),
 T("pdf-splitter","pdf","✂️","PDF Splitter","Split PDF and Extract Pages",
   "Pick the pages you need from a PDF and save them as a new file.",
   ["Choose a PDF.","Type the pages, for example 1-3,5.","Press Extract pages and download."],
   [("Is my original file changed?","No. A new PDF is created."),("Can I change page order?","Yes. Pages are saved in the order you type them.")],
   ["pdf-merger","pdf-page-counter","pdf-to-image"]),
 T("image-to-pdf","pdf","🖼️","Image to PDF","Convert Images to PDF",
   "Turn photos and images into a single PDF with A4, Letter or original page sizes.",
   ["Add your images.","Set their order, page size and margin.","Press Create PDF."],
   [("Which images work?","JPG, PNG, WebP and GIF. For iPhone HEIC photos, convert them with the Image Converter first."),("Is quality reduced?","Images keep their original pixel size.")],
   ["pdf-merger","image-converter","pdf-to-image"]),
 T("pdf-to-image","pdf","📑","PDF to Image","Convert PDF to JPG or PNG",
   "Turn every page of a PDF into a JPG or PNG image and download them one by one or as a ZIP.",
   ["Choose a PDF.","Pick the image format and resolution.","Press Convert to images."],
   [("Which resolution should I use?","High is good for most documents. Very high makes larger files."),("Can I convert a locked PDF?","No. Remove the password first.")],
   ["image-to-pdf","pdf-splitter","image-compressor"]),
 T("text-extractor","pdf","🔎","Text Extractor","Extract Text from PDF and Word Files",
   "Get the text out of PDF, Word (.docx), TXT, Markdown and CSV files.",
   ["Choose a file.","Press Extract text.","Copy or download the text."],
   [("Does it read scanned pages?","No. It reads selectable text only and does not do OCR."),("Are old .doc files supported?","No. Save them as .docx first.")],
   ["text-summarizer","word-counter","pdf-page-counter"]),
 T("pdf-page-counter","pdf","🔢","PDF Page Counter","PDF Page Counter",
   "Count the pages in one or many PDF files at once.",
   ["Choose your PDF files.","See the pages in each file and the total."],
   [("Can I count several files together?","Yes. Select them all at once."),("What about locked files?","They are listed with a message and are not counted.")],
   ["pdf-merger","pdf-splitter","pdf-to-image"]),
 T("image-converter","image","🔄","Image Converter","Image Converter: HEIC, PNG, WebP to JPG",
   "Convert HEIC, JPG, PNG, WebP and other images to JPG, PNG or WebP, several at a time.",
   ["Add your images.","Choose the output format and quality.","Press Convert images and download."],
   [("Can I convert iPhone HEIC photos?","Yes. Choose JPG as the output format."),("What happens to transparency in JPG?","JPG has no transparency, so those areas become white.")],
   ["image-compressor","image-resizer","image-to-pdf"]),
 T("image-compressor","image","🗜️","Image Compressor","Compress Images Online Free",
   "Make JPG, PNG and WebP images smaller and compare the size before and after.",
   ["Add your images.","Move the quality slider.","Press Compress images and download."],
   [("Why did a PNG become WebP?","PNG has no quality setting. WebP keeps transparency and is much smaller."),("What if the result is bigger?","The tool keeps your original file.")],
   ["compress-image-to-kb","image-resizer","image-converter"]),
 T("image-resizer","image","📐","Image Resizer","Resize Images Online Free",
   "Resize images by width and height or by percentage without stretching them.",
   ["Add your images.","Enter the largest width and height, or a percentage.","Press Resize images."],
   [("Will my picture stretch?","Not while Keep original shape is ticked."),("Can I make an image larger?","Yes, up to 400%, but it cannot add detail.")],
   ["image-compressor","image-cropper","image-converter"]),
 T("background-remover","background","✨","Background Remover","AI Image Background Remover",
   "Remove the background from a photo with AI and download a transparent PNG.",
   ["Choose a PNG, JPG or WebP image.","Press Remove Background and wait while the model loads.","Download the transparent PNG."],
   [("Why is the first run slow?","The AI model has to download to your browser first."),("Which photos work best?","A clear subject that stands out from the background.")],
   ["image-cropper","image-resizer","image-compressor"]),
 T("image-cropper","image","✂️","Image Cropper","Crop Images Online Free",
   "Drag a box to crop your picture, with shapes for square, story and widescreen.",
   ["Choose an image.","Pick a shape, then move and resize the box.","Press Crop image and download."],
   [("Can I crop on a phone?","Yes. Drag the box and the blue corner with your finger."),("Is quality kept?","The crop keeps the original pixels.")],
   ["image-resizer","image-compressor","favicon-generator"]),
 T("qr-code-generator","text","▦","QR Code Generator","Free QR Code Generator",
   "Create QR codes for links, text, Wi-Fi, email and phone numbers, and download PNG or SVG.",
   ["Choose the QR type and fill in the details.","Pick a color and size.","Generate, test with your phone, then download."],
   [("Do these QR codes expire?","No. The information is stored in the code itself."),("Which color should I use?","A dark color on white scans most reliably.")],
   ["url-encoder","color-picker","favicon-generator"], "QR codes are created in your browser. Your text is not sent anywhere."),
 T("color-picker","text","🎨","Color Picker","Color Picker: HEX, RGB and HSL",
   "Pick a color and get its HEX, RGB and HSL values with lighter and darker shades.",
   ["Pick a color or type a HEX code.","Tap a value or shade to copy it."],
   [("What is HEX?","A six-character way to write a color, used widely in web design."),("Can I use these in CSS?","Yes. All three formats work in CSS.")],
   ["qr-code-generator","favicon-generator","css-minifier"], "Everything runs in your browser."),
 T("favicon-generator","image","🔷","Favicon Generator","Free Favicon Generator",
   "Make favicon.ico, PNG icons and an Apple touch icon from your logo.",
   ["Choose a square logo.","Press Generate favicons.","Download the ZIP and paste the code into your page."],
   [("What size should my logo be?","512 by 512 pixels or larger is best."),("What if it is not square?","It is centered on a transparent square.")],
   ["image-cropper","image-resizer","meta-tag-generator"]),
 T("meta-tag-generator","seo","🏷️","Meta Tag Generator","Free Meta Tag Generator",
   "Create title, description, canonical, Open Graph and Twitter tags for your web page.",
   ["Enter the title, description and URL.","Press Generate tags.","Paste them inside the head of your page."],
   [("How long should a description be?","Around 120 to 160 characters is a good target."),("Do meta tags guarantee a higher rank?","No. They help search engines and social sites show your page well.")],
   ["open-graph-preview","schema-markup-generator","sitemap-generator"], "Everything runs in your browser."),
 T("open-graph-preview","seo","🌐","Open Graph Preview","Open Graph Preview and Tag Generator",
   "See roughly how your link will look when shared, and copy the Open Graph tags.",
   ["Enter the title, description, URL and image URL.","Check the preview.","Generate and copy the tags."],
   [("Is the preview exact?","No. Each platform styles links a little differently."),("What image size is best?","1200 by 630 pixels.")],
   ["meta-tag-generator","schema-markup-generator","image-resizer"], "Your image is loaded from the URL you enter. Nothing else is sent."),
 T("sitemap-generator","seo","🗺️","Sitemap Generator","XML Sitemap Generator",
   "Turn a list of page URLs into a valid sitemap.xml file.",
   ["Paste one URL per line.","Press Generate sitemap.","Download it and upload it to your website."],
   [("Does it crawl my website?","No. It uses only the URLs you paste."),("Where do I submit it?","In Google Search Console, under Sitemaps.")],
   ["meta-tag-generator","schema-markup-generator","url-encoder"], "Everything runs in your browser."),
 T("schema-markup-generator","seo","🧩","Schema Markup Generator","JSON-LD Schema Markup Generator",
   "Build JSON-LD for articles, organizations, local businesses, products, FAQs and web pages.",
   ["Choose a schema type.","Fill in the fields.","Generate, test and paste it into your page."],
   [("Will I get rich results?","Not always. Search engines decide what to show."),("Should the data match my page?","Yes. Only describe what visitors can see on the page.")],
   ["meta-tag-generator","open-graph-preview","json-formatter"], "Everything runs in your browser."),
 T("html-minifier","text","📦","HTML Minifier","Free HTML Minifier",
   "Remove comments and extra spaces from HTML while keeping pre, textarea, script and style blocks unchanged.",
   ["Paste your HTML.","Press Minify HTML.","Copy or download the result."],
   [("Will my page look the same?","Usually yes. Test pages that rely on special white-space styling."),("Is inline script minified?","No. It is left exactly as you wrote it.")],
   ["css-minifier","javascript-minifier","markdown-to-html"], "Your code stays in your browser."),
 T("css-minifier","text","🎯","CSS Minifier","Free CSS Minifier",
   "Shrink CSS files safely by removing comments and unnecessary characters.",
   ["Paste your CSS.","Press Minify CSS.","Copy or download the result."],
   [("Is it safe?","It uses the CSSO library. Keep your original file and test the result."),("Why smaller CSS?","Smaller files load faster.")],
   ["html-minifier","javascript-minifier","color-picker"], "Your code stays in your browser."),
 T("javascript-minifier","text","⚙️","JavaScript Minifier","Free JavaScript Minifier",
   "Compress JavaScript with a real parser, so comments and strings are handled correctly.",
   ["Paste your JavaScript.","Press Minify JavaScript.","Copy or download the result."],
   [("What if my code has an error?","You will see the error message and line number."),("Which version of JavaScript works?","Modern JavaScript. TypeScript and JSX are not supported.")],
   ["html-minifier","css-minifier","json-formatter"], "Your code stays in your browser."),
 T("json-formatter","text","{ }","JSON Formatter & Validator","JSON Formatter and Validator",
   "Format, minify and check JSON, with clear error messages.",
   ["Paste your JSON.","Press Format, Minify or Validate.","Copy or download the result."],
   [("Why is my JSON invalid?","Common causes are trailing commas, single quotes and missing brackets."),("Is my data uploaded?","No. It stays in your browser.")],
   ["javascript-minifier","url-encoder","schema-markup-generator"], "Your data stays in your browser."),
 T("url-encoder","text","🔗","URL Encoder & Decoder","URL Encoder and Decoder",
   "Encode or decode text for use in web addresses.",
   ["Paste text or a URL.","Press Encode or Decode.","Copy the result."],
   [("When should I keep URL structure?","When you are encoding a whole address, not just one value."),("Why do I see %20?","It is the encoded form of a space.")],
   ["json-formatter","qr-code-generator","sitemap-generator"], "Everything runs in your browser."),
 T("unit-converter","text","📏","Unit Converter","Free Unit Converter",
   "Convert length, weight, volume, area, temperature and data units.",
   ["Choose a category.","Enter a value and pick the units.","Read the result instantly."],
   [("What is a decimal of land?","A land unit used in Bangladesh, about 40.47 square meters."),("Are data units 1024 based?","Yes. 1 KB is treated as 1024 bytes here.")],
   ["video-size-calculator","word-counter","color-picker"], "Everything runs in your browser."),
 T("video-format-info","video","🎞️","Video Format Information","Video Formats Explained",
   "Compare MP4, WebM, MOV, MKV, AVI and 3GP and see where each works.",
   ["Search for a format or a use.","Compare codecs and support."],
   [("Which format is safest to share?","MP4 with H.264 video and AAC audio."),("Does renaming a file convert it?","No. Changing the extension does not change the video.")],
   ["video-metadata-viewer","video-compressor","video-size-calculator"], "Reference information only."),
 T("video-size-calculator","video","🧮","Video File Size Calculator","Video File Size Calculator",
   "Estimate how large a video will be from its bitrate and length.",
   ["Pick a preset or enter the bitrates.","Enter the duration.","Read the estimated size."],
   [("Why is my real file different?","Cameras and editors often use a changing bitrate."),("What is bitrate?","The amount of data used for each second of video.")],
   ["video-compressor","video-metadata-viewer","unit-converter"], "Everything runs in your browser."),
 T("video-metadata-viewer","video","🎬","Video Metadata Viewer","Video Metadata Viewer",
   "See the length, resolution, aspect ratio, size and average bitrate of a video.",
   ["Choose a video.","Read the details and copy them."],
   [("Which videos work?","Formats your browser can play, such as MP4 and WebM."),("Does it show the codec?","No. Browsers do not share that reliably.")],
   ["video-compressor","video-trimmer","video-format-info"]),
 T("video-link-organizer","video","🔖","Video Link Organizer","Video Link Organizer",
   "Paste video links, remove duplicates and group them by website.",
   ["Paste your links.","Press Organize links.","Copy or download the list."],
   [("Are my links saved?","They stay in this browser only, until you press Clear."),("Does it download videos?","No. It only organizes links.")],
   ["universal-video-downloader","video-metadata-viewer","qr-code-generator"], "Links are stored only in your own browser."),
 T("universal-video-downloader","video","📥","Universal Video Downloader","Direct Video File Downloader",
   "Save a video from a direct video file link that you have permission to download.",
   ["Paste a link that points to a video file, such as one ending in .mp4.","Confirm you have permission.","Press Get video, then Save."],
   [("Does it download from YouTube, Facebook or Instagram?","No. These platforms do not allow it. Use their own download options for your own videos."),("Why do I only get an open in new tab button?","Some websites block other sites from reading their files. Your browser can still open the video."),],
   ["video-compressor","video-trimmer","video-metadata-viewer"], "The video goes from its website straight to your browser."),
 T("video-trimmer","video","✂️","Video Trimmer","Trim Video Online Free",
   "Keep only the part of a video you need, directly in your browser.",
   ["Choose a video.","Set the start and end times.","Press Trim video and wait for the export."],
   [("How long does it take?","About as long as the part you keep, because it is recorded as it plays."),("Which format will I get?","MP4 or WebM, depending on your browser.")],
   ["video-compressor","video-metadata-viewer","video-size-calculator"]),
 T("video-compressor","video","🗜️","Video Compressor","Compress Video Online Free",
   "Make a video smaller by lowering its resolution and bitrate in your browser.",
   ["Choose a video.","Pick a resolution and quality.","Press Compress video and download."],
   [("Why must I keep the tab open?","The video is processed as it plays, and hidden tabs slow down."),("Is it good for long videos?","It works best for short clips, because it runs in real time.")],
   ["video-trimmer","video-size-calculator","video-metadata-viewer"]),
 T("gpa-calculator","calc","🎓","GPA Calculator","International GPA and CGPA Calculator",
   "Calculate GPA and CGPA for the US, UK, Canada, Australia, India, Germany, Bangladesh, Pakistan, Indonesia, Malaysia or your own grading scale.",
   ["Choose your country or grading system, or create a custom scale.","Add each subject with its credits and grade or mark.","Read your result instantly. Add your previous result to get the new total."],
   [("How is GPA calculated?","Each grade point is multiplied by the subject credits, the results are added, and the total is divided by the total credits."),("What if my country or university is not listed?","Choose Custom scale and type your own grades and points, or use Percentage average."),("Can I convert my GPA to another country's scale?","This tool does not convert between scales, because each university or evaluation service uses its own method."),("How does the SSC and HSC 4th subject count?","Only its points above 2.00 are added, the total is divided by the number of main subjects, and the highest GPA is 5.00."),("Will this match my official result?","Schools and universities can use different scales and rules, so check yours. The official result always comes first.")],
   ["celsius-to-fahrenheit","unit-converter","mortgage-calculator"], "Everything runs in your browser."),
 T("celsius-to-fahrenheit","calc","🌡️","Celsius to Fahrenheit","Celsius to Fahrenheit Converter",
   "Convert Celsius to Fahrenheit and back instantly, with the formula, Kelvin and a quick chart.",
   ["Type a value in either box.","The other box updates as you type.","Use the ± button for temperatures below zero."],
   [("What is the formula for Celsius to Fahrenheit?","Multiply by 9, divide by 5, then add 32."),("How do I convert Fahrenheit to Celsius?","Subtract 32, multiply by 5, then divide by 9."),("At what temperature are both equal?","At minus 40 degrees.")],
   ["unit-converter","gpa-calculator","mortgage-calculator"], "Everything runs in your browser."),
 T("compress-image-to-kb","photo","🎯","Compress Image to KB","Compress Image to 20KB, 50KB, 100KB Online",
   "Compress a JPG, PNG or HEIC photo to under 20 KB, 50 KB, 100 KB or any size you need.",
   ["Add your images.","Choose a size such as 100 KB, or type your own limit.","Press Compress to size and download."],
   [("Will the file be exactly that size?","It will be at or just under your limit, which is what upload forms check."),("Will the picture get smaller in pixels?","Only when quality alone cannot reach the limit without looking poor."),("What format do I get?","JPG, which almost every form accepts. Transparent areas become white.")],
   ["job-photo-signature-resizer","passport-photo-maker","image-compressor"]),
 T("job-photo-signature-resizer","photo","🪪","Job Photo & Signature Resizer","Job Application Photo and Signature Resizer",
   "Resize your job application photo and signature to the pixels and KB your form asks for, in any country.",
   ["Choose your country and form, or type the sizes from your application.","Add your photo, drag and zoom it in the frame, then press Create photo.","Do the same for your signature, then download both."],
   [("Which countries can I use this in?","Any country. Some forms in Bangladesh, India, Pakistan and Nepal have ready values. For all others, type the pixels and KB from your form."),("Are the ready values official?","The note under the list says how reliable each one is. Rules change, so always check the current job notice."),("What are the Teletalk sizes in Bangladesh?","Usually a 300×300 pixel photo up to 100 KB and a 300×80 pixel signature up to 60 KB."),("How should I photograph my signature?","Sign with a dark pen on white paper and take the picture in good, even light.")],
   ["compress-image-to-kb","passport-photo-maker","image-cropper"]),
 T("passport-photo-maker","photo","🛂","Passport & Visa Photo Maker","Free Passport and Visa Photo Maker",
   "Crop a photo to passport or visa size for the USA, UK, Europe, India, Canada and more, and make a printable sheet.",
   ["Choose the country or size.","Add your photo, then drag and zoom until the head fits the guide.","Press Create photo and download the single photo or a print sheet."],
   [("Will my photo be accepted?","This tool sets the size. Acceptance also depends on lighting, background, expression and current official rules, so check the official page before you apply."),("Can it change the background?","No. Several authorities, including the United States, reject digitally altered photos. Take the picture against a plain wall in the right colour."),("What background colour do I need?","Often white. The UK asks for cream or light grey, and some European countries ask for light grey."),("Should I crop a UK online application photo?","No. The GOV.UK online service asks you not to crop the photo, so upload the original there.")],
   ["compress-image-to-kb","job-photo-signature-resizer","image-resizer"]),
]

BY = {t["slug"]: t for t in TOOLS}
# Hand-written pages that other pages may link to.
BY["mortgage-calculator"] = {"icon": "🏠", "name": "Mortgage Calculator"}
e = lambda s: html.escape(s, quote=True)

def page(t):
    url = f"{SITE}/tools/{t['slug']}"
    ld = json.dumps({"@context": "https://schema.org", "@graph": [
        {"@type": "WebApplication", "name": t["name"], "url": url, "description": t["desc"],
         "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any",
         "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q,
         "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in t["faq"]]}]},
        ensure_ascii=False).replace("<", "\\u003c")
    script = "background-remover.js" if t["module"] == "background" else f"tools/{t['module']}.js"
    tool_attr = "" if t["module"] == "background" else f' data-tool="{t["slug"]}"'
    core = "" if t["module"] == "background" else '\n<script src="/js/tools/core.js"></script>'
    steps = "".join(f"<li>{e(s)}</li>" for s in t["steps"])
    faq = "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in t["faq"])
    related = "".join(f'<a href="/tools/{s}.html">{e(BY[s]["icon"])} {e(BY[s]["name"])}</a>' for s in t["related"])
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t['title'])} — Nexotily</title>
<meta name="description" content="{e(t['desc'])}">
<meta name="theme-color" content="#155eef">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{e(t['title'])} — Nexotily">
<meta property="og:description" content="{e(t['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}/images/nexotily-logo.png">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/styles.css">
<link rel="stylesheet" href="/css/tools.css">
<script type="application/ld+json">{ld}</script>
</head>
<body class="tp">
<div class="ad-slot" data-ad-slot="tool-top"></div>
<main class="page-main tp-main">
<div class="tp-hero">
<div class="tp-ic" aria-hidden="true">{e(t['icon'])}</div>
<div class="eyebrow">FREE NEXOTILY TOOL</div>
<h1>{e(t['name'])}</h1>
<p>{e(t['intro'])}</p>
</div>
<div id="toolApp"{tool_attr}><noscript>Please turn on JavaScript to use this tool.</noscript></div>
<div class="tp-info">
<section><h2>How to use</h2><ol>{steps}</ol></section>
<section><h2>Common questions</h2>{faq}</section>
<section><h2>Privacy</h2><p>{e(t['privacy'])}</p></section>
<section><h2>Related tools</h2><div class="tp-related">{related}</div></section>
</div>
<p class="tp-back"><a class="secondary-btn" href="/">← Back to all tools</a></p>
</main>
<div class="ad-slot" data-ad-slot="tool-bottom"></div>
<footer><div class="footer-brand"><img src="/images/nexotily-logo.png" alt="Nexotily" class="brand-logo"></div><div class="footer-links"><a href="/about-us.html">About Us</a><a href="/contact-us.html">Contact Us</a><a href="/privacy-policy.html">Privacy Policy</a><a href="/disclaimer.html">Disclaimer</a></div><small>© <span id="year"></span> Nexotily</small></footer>
<script src="/js/global-nav.js" defer></script>
<script src="/js/config.js"></script>{core}
<script src="/js/{script}"></script>
<script>document.getElementById('year').textContent=new Date().getFullYear()</script>
</body>
</html>
"""

if __name__ == "__main__":
    for t in TOOLS:
        (ROOT / "public/tools" / f"{t['slug']}.html").write_text(page(t), encoding="utf-8")
    print(len(TOOLS), "tool pages written")
