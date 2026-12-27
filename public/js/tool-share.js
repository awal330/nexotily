
(() => {
  'use strict';

  const shareUrl = window.location.href;
  const pageTitle = document.title || 'Nexotily Tool';
  const pageDescription =
    document.querySelector('meta[name="description"]')?.content ||
    'Explore free online tools at Nexotily.';

  const shareSection = document.createElement('section');
  shareSection.className = 'tool-page-share';

  const heading = document.createElement('h3');
  heading.textContent = 'Share this tool';

  const description = document.createElement('p');
  description.textContent =
    'Share this useful tool with friends and colleagues.';

  const actions = document.createElement('div');
  actions.className = 'tool-share-actions';

  const shareButton = document.createElement('button');
  shareButton.type = 'button';
  shareButton.className = 'tool-share-btn';
  shareButton.textContent = '↗ Share this tool';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.className = 'tool-copy-btn';
  copyButton.textContent = 'Copy Link';

  const status = document.createElement('p');
  status.className = 'tool-share-status';
  status.setAttribute('aria-live', 'polite');

  shareButton.addEventListener('click', async () => {
    if (!navigator.share) {
      copyButton.click();
      return;
    }

    try {
      await navigator.share({
        title: pageTitle,
        text: pageDescription,
        url: shareUrl
      });
    } catch (error) {
      if (error.name !== 'AbortError') {
        status.textContent = 'Unable to open the share menu.';
      }
    }
  });

  copyButton.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();

        const copied = document.execCommand('copy');
        textarea.remove();

        if (!copied) throw new Error('Copy failed');
      }

      status.textContent = '✓ Link copied successfully!';
      copyButton.textContent = '✓ Copied';

      setTimeout(() => {
        copyButton.textContent = 'Copy Link';
        status.textContent = '';
      }, 2500);

    } catch {
      status.textContent = 'Unable to copy the link.';
    }
  });

  actions.append(shareButton, copyButton);
  shareSection.append(heading, description, actions, status);

  const main =
  document.querySelector('.page-main') ||
  document.querySelector('.global-portal-page main') ||
  document.querySelector('main');

if (main) {
  const backLink = main.querySelector('a.secondary-btn');
  const promo = main.querySelector('.portal-resume-promo');

  if (backLink) {
    let anchor = backLink;
    // Place it before the back link's own block (or the link itself).
    if (anchor.parentNode !== main && anchor.parentNode.tagName === 'P') anchor = anchor.parentNode;
    anchor.parentNode.insertBefore(shareSection, anchor);
  } else if (promo) {
    main.insertBefore(shareSection, promo);
  } else {
    main.appendChild(shareSection);
  }
}
})();
