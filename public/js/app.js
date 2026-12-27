
(() => {
  'use strict';

  const groups = window.NEXOTILY_TOOL_GROUPS || [];
  const root = document.getElementById('toolGroups');

  if (!root) return;

  // Get the correct URL for each tool.
  const getToolUrl = (tool) => {
    if (tool.slug === 'career-portal' || tool.slug === 'job-search') {
      return '/global-job-search.html';
    }

    return '/tools/' + encodeURIComponent(tool.slug) + '.html';
  };

  // Copy text with a fallback for browsers without Clipboard API.
  const copyToClipboard = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';

    document.body.appendChild(textarea);
    textarea.select();

    const copied = document.execCommand('copy');
    textarea.remove();

    if (!copied) {
      throw new Error('Copy failed');
    }

    return true;
  };

  // Share a tool.
  const shareTool = async (tool, url, button) => {
    const shareData = {
      title: tool.name + ' — Nexotily',
      text: tool.desc,
      url: url
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }

      await copyToClipboard(url);
      button.textContent = '✓ Copied';

    } catch (error) {
      if (error.name === 'AbortError') return;

      try {
        await copyToClipboard(url);
        button.textContent = '✓ Copied';
      } catch {
        button.textContent = 'Copy failed';
      }
    }

    setTimeout(() => {
      button.textContent = '↗ Share';
    }, 2000);
  };

  // Render all tool categories.
  const render = (query = '') => {
    root.innerHTML = '';

    let count = 0;
    const searchQuery = query.trim().toLowerCase();

    groups.forEach(group => {
      const tools = Array.isArray(group.tools) ? group.tools : [];

      const matches = tools.filter(tool =>
        (tool.name + ' ' + tool.desc)
          .toLowerCase()
          .includes(searchQuery)
      );

      if (!matches.length) return;

      count += matches.length;

      const section = document.createElement('section');
      section.className = 'tool-group';

      const heading = document.createElement('h3');
      heading.textContent = group.name;

      const grid = document.createElement('div');
      grid.className = 'tool-grid';

      matches.forEach(tool => {
        // Card wrapper.
        const wrapper = document.createElement('div');
        wrapper.className = 'tool-card-wrap';

        // Tool link.
        const link = document.createElement('a');
        link.className = 'tool-card';
        link.href = getToolUrl(tool);

        const icon = document.createElement('span');
        icon.className = 'tool-icon';
        icon.textContent = tool.icon || '🔧';

        const copy = document.createElement('span');
        copy.className = 'tool-card-copy';

        const title = document.createElement('b');
        title.textContent = tool.name;

        const description = document.createElement('small');
        description.textContent = tool.desc;

        copy.append(title, description);
        link.append(icon, copy);

        // Share button.
        const shareButton = document.createElement('button');
        shareButton.type = 'button';
        shareButton.className = 'tool-share-btn';
        shareButton.textContent = '↗ Share';
        shareButton.setAttribute(
          'aria-label',
          'Share ' + tool.name
        );

        shareButton.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();

          const url = new URL(
            getToolUrl(tool),
            window.location.origin
          ).href;

          shareTool(tool, url, shareButton);
        });

        wrapper.append(link, shareButton);
        grid.append(wrapper);
      });

      section.append(heading, grid);
      root.append(section);
    });

    const countElement = document.getElementById('toolCount');

    if (countElement) {
      countElement.textContent = count + ' tools';
    }

    if (count === 0 && searchQuery) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No tools found. Try another search.';
      root.append(empty);
    }
  };

  // Initial render.
  render();

  // Tool search.
  document.getElementById('toolSearch')?.addEventListener(
    'input',
    event => render(event.target.value)
  );

  // Ctrl/Cmd + K focuses the search box.
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      document.getElementById('toolSearch')?.focus();
    }
  });

  // Mobile navigation.
  document.getElementById('menuToggle')?.addEventListener(
    'click',
    () => {
      document.getElementById('mainNav')?.classList.toggle('open');
    }
  );

  // Current year.
  const year = document.getElementById('year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }

})();
