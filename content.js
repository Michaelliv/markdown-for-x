(() => {
  "use strict";

  let isOnArticlesPage = false;
  let editorContent = "";
  let imageCount = 0;

  // ─── URL watcher (SPA-friendly) ───
  const checkPage = () => {
    const onArticles =
      /\/(compose\/article|i\/articles)/.test(location.pathname) ||
      /\/compose\/articles\/edit/.test(location.pathname);
    if (onArticles !== isOnArticlesPage) {
      isOnArticlesPage = onArticles;
      const fab = document.getElementById("xmd-fab");
      if (fab) fab.style.display = onArticles ? "block" : "none";
    }
  };

  setInterval(checkPage, 1000);
  const origPush = history.pushState;
  history.pushState = function () { origPush.apply(this, arguments); checkPage(); };
  const origReplace = history.replaceState;
  history.replaceState = function () { origReplace.apply(this, arguments); checkPage(); };
  window.addEventListener("popstate", checkPage);

  // ─── Build UI ───
  const buildUI = () => {
    // FAB
    const fab = document.createElement("button");
    fab.id = "xmd-fab";
    fab.innerHTML = "M&darr; Write in Markdown";
    fab.addEventListener("click", openModal);
    document.body.appendChild(fab);

    // Overlay
    const overlay = document.createElement("div");
    overlay.id = "xmd-overlay";
    overlay.innerHTML = `
      <div id="xmd-modal">
        <div id="xmd-header">
          <div id="xmd-header-left">
            <h2>Markdown for X</h2>
            <span class="xmd-badge">Articles</span>
          </div>
          <div id="xmd-header-actions">
            <button class="xmd-btn-file" id="xmd-load-file">Load .md file</button>
            <input type="file" id="xmd-file-input" accept=".md,.markdown,.txt" style="display:none">
            <button class="xmd-btn xmd-btn-ghost" id="xmd-close">&times;</button>
          </div>
        </div>

        <div id="xmd-steps">
          <div class="xmd-step active" data-step="1">
            <span class="xmd-step-num">1</span>
            <span>Write markdown</span>
          </div>
          <span class="xmd-step-arrow">&rarr;</span>
          <div class="xmd-step" data-step="2">
            <span class="xmd-step-num">2</span>
            <span>Copy as rich text</span>
          </div>
          <span class="xmd-step-arrow">&rarr;</span>
          <div class="xmd-step" data-step="3">
            <span class="xmd-step-num">3</span>
            <span>Paste into X editor</span>
          </div>
        </div>

        <div id="xmd-tabs">
          <button class="xmd-tab active" data-tab="write">Write</button>
          <button class="xmd-tab" data-tab="preview">Preview</button>
        </div>

        <div id="xmd-body">
          <textarea id="xmd-editor" placeholder="# Your Article Title

Write your article in Markdown here.
The first # heading becomes the title.
The first image becomes the cover.

## Use all the usual formatting

**Bold**, *italic*, [links](url), \`code\`

- Bullet lists
- > Blockquotes

![alt text](image-url)"></textarea>
          <div id="xmd-preview"></div>
          <div id="xmd-copy-done">
            <div class="xmd-done-icon">&#10003;</div>
            <h3>Rich text copied!</h3>
            <p>Click into the X Articles editor and paste:</p>
            <div style="margin: 4px 0"><span class="xmd-kbd">&Cmd;</span> + <span class="xmd-kbd">V</span></div>
            <p id="xmd-images-info" class="xmd-images-note" style="display:none"></p>
            <button class="xmd-btn xmd-btn-primary" id="xmd-done-close" style="margin-top:8px">Got it</button>
          </div>
        </div>

        <div id="xmd-footer">
          <div id="xmd-footer-info">
            <span id="xmd-char-count">0 chars</span>
            <span id="xmd-img-count"></span>
            <span class="xmd-shortcut">&Cmd;+Enter to copy</span>
          </div>
          <button class="xmd-btn xmd-btn-primary" id="xmd-inject">
            Copy as rich text &rarr;
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const toast = document.createElement("div");
    toast.id = "xmd-toast";
    document.body.appendChild(toast);

    // ─── Events ───
    overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
    document.getElementById("xmd-close").addEventListener("click", closeModal);
    document.getElementById("xmd-done-close").addEventListener("click", () => {
      closeModal();
      resetState();
    });

    // Tabs
    document.querySelectorAll(".xmd-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".xmd-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const isPreview = tab.dataset.tab === "preview";
        document.getElementById("xmd-editor").style.display = isPreview ? "none" : "block";
        document.getElementById("xmd-preview").style.display = isPreview ? "block" : "none";
        document.getElementById("xmd-copy-done").style.display = "none";
        if (isPreview) {
          document.getElementById("xmd-preview").innerHTML = renderMarkdown(
            document.getElementById("xmd-editor").value
          );
        }
      });
    });

    // Editor input
    document.getElementById("xmd-editor").addEventListener("input", (e) => {
      editorContent = e.target.value;
      const imgs = (editorContent.match(/!\[/g) || []).length;
      imageCount = imgs;
      document.getElementById("xmd-char-count").textContent = `${editorContent.length} chars`;
      document.getElementById("xmd-img-count").textContent = imgs > 0 ? `${imgs} image${imgs > 1 ? 's' : ''}` : '';
    });

    // File load
    document.getElementById("xmd-load-file").addEventListener("click", () => {
      document.getElementById("xmd-file-input").click();
    });
    document.getElementById("xmd-file-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        document.getElementById("xmd-editor").value = ev.target.result;
        document.getElementById("xmd-editor").dispatchEvent(new Event("input"));
        showToast(`Loaded ${file.name}`);
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    // Inject button
    document.getElementById("xmd-inject").addEventListener("click", injectIntoArticle);

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (!document.getElementById("xmd-overlay").classList.contains("visible")) return;
      if (e.key === "Escape") { closeModal(); resetState(); }
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") injectIntoArticle();
    });
  };

  const openModal = () => {
    resetState();
    document.getElementById("xmd-overlay").classList.add("visible");
    document.getElementById("xmd-editor").focus();
  };

  const closeModal = () => {
    document.getElementById("xmd-overlay").classList.remove("visible");
  };

  const resetState = () => {
    // Reset to step 1
    document.querySelectorAll(".xmd-step").forEach((s) => {
      s.classList.remove("active", "done");
    });
    document.querySelector('[data-step="1"]').classList.add("active");

    // Show editor, hide done screen
    document.getElementById("xmd-editor").style.display = "block";
    document.getElementById("xmd-preview").style.display = "none";
    document.getElementById("xmd-copy-done").style.display = "none";

    // Reset tabs
    document.querySelectorAll(".xmd-tab").forEach((t) => t.classList.remove("active"));
    document.querySelector('[data-tab="write"]').classList.add("active");
  };

  const setStep = (stepNum) => {
    document.querySelectorAll(".xmd-step").forEach((s) => {
      const n = parseInt(s.dataset.step);
      s.classList.remove("active", "done");
      if (n < stepNum) s.classList.add("done");
      if (n === stepNum) s.classList.add("active");
    });
  };

  // ─── Markdown rendering ───
  const renderMarkdown = (md) => {
    if (typeof marked !== "undefined") return marked.parse(md);
    return md
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/^### (.+)$/gm, "<h3>$1</h3>")
      .replace(/^## (.+)$/gm, "<h2>$1</h2>")
      .replace(/^# (.+)$/gm, "<h1>$1</h1>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>")
      .replace(/\n/g, "<br>");
  };

  // ─── Parse markdown ───
  const parseMarkdown = (md) => {
    const lines = md.split("\n");
    let title = "";
    let coverImage = null;
    const bodyLines = [];
    const images = [];
    let foundTitle = false;
    let foundCover = false;

    for (const line of lines) {
      if (!foundTitle && /^# (.+)$/.test(line)) {
        title = line.replace(/^# /, "").trim();
        foundTitle = true;
        continue;
      }
      const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
      if (imgMatch) {
        if (!foundCover) {
          coverImage = { alt: imgMatch[1], src: imgMatch[2] };
          foundCover = true;
        } else {
          images.push({ alt: imgMatch[1], src: imgMatch[2] });
        }
      }
      bodyLines.push(line);
    }

    return { title, coverImage, images, body: bodyLines.join("\n").trim() };
  };

  // ─── Convert to clipboard HTML ───
  const markdownToClipboardHTML = (md) => {
    let html = renderMarkdown(md);
    // Replace <img> with placeholders
    html = html.replace(
      /<img\s+[^>]*?alt="([^"]*?)"[^>]*?src="([^"]*?)"[^>]*?\/?>/gi,
      (_, alt, src) => `<p style="background:#1c2938;border:1px dashed #38444d;border-radius:8px;padding:12px 16px;color:#8899a6;font-size:14px;">&#128247; <strong style="color:#e7e9ea;">${alt || 'Image'}</strong><br><span style="font-size:12px;word-break:break-all;">${src}</span></p>`
    );
    html = html.replace(
      /<img\s+[^>]*?src="([^"]*?)"[^>]*?alt="([^"]*?)"[^>]*?\/?>/gi,
      (_, src, alt) => `<p style="background:#1c2938;border:1px dashed #38444d;border-radius:8px;padding:12px 16px;color:#8899a6;font-size:14px;">&#128247; <strong style="color:#e7e9ea;">${alt || 'Image'}</strong><br><span style="font-size:12px;word-break:break-all;">${src}</span></p>`
    );
    return `<div>${html}</div>`;
  };

  // ─── Find editor elements ───
  const findArticleEditor = () => {
    const selectors = [
      '[data-testid="articleContentEditable"]',
      '[role="textbox"][contenteditable="true"]',
      'div[contenteditable="true"]',
      '.public-DraftEditor-content',
      '[data-contents="true"]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  };

  const findTitleField = () => {
    const selectors = [
      '[data-testid="articleTitleInput"]',
      'input[placeholder*="Title"]',
      'input[placeholder*="title"]',
      'textarea[placeholder*="Title"]',
      '[data-testid="titleTextarea"]',
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    const editables = document.querySelectorAll('[contenteditable="true"]');
    if (editables.length >= 2) return editables[0];
    return null;
  };

  const setFieldValue = (el, value) => {
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        el.tagName === "INPUT" ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, "value"
      )?.set;
      if (nativeSetter) nativeSetter.call(el, value);
      else el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (el.contentEditable === "true") {
      el.focus();
      el.textContent = value;
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
    }
  };

  // ─── Main injection ───
  const injectIntoArticle = async () => {
    const md = document.getElementById("xmd-editor").value;
    if (!md.trim()) { showToast("Nothing to copy"); return; }

    const { title, coverImage, images, body } = parseMarkdown(md);
    const html = markdownToClipboardHTML(body);

    // Step 2: Copy to clipboard
    setStep(2);

    try {
      const blob = new Blob([html], { type: "text/html" });
      const textBlob = new Blob([body], { type: "text/plain" });
      await navigator.clipboard.write([
        new ClipboardItem({ "text/html": blob, "text/plain": textBlob }),
      ]);
    } catch (e) {
      console.error("XMD: Clipboard write failed", e);
      await navigator.clipboard.writeText(body);
    }

    // Set title if possible
    if (title) {
      const titleField = findTitleField();
      if (titleField) {
        setFieldValue(titleField, title);
      }
    }

    // Step 3: Show "paste now" screen
    await sleep(400);
    setStep(3);

    // Hide editor/preview, show done screen
    document.getElementById("xmd-editor").style.display = "none";
    document.getElementById("xmd-preview").style.display = "none";
    const doneScreen = document.getElementById("xmd-copy-done");
    doneScreen.style.display = "flex";

    // Show image info if there are images
    const totalImages = (coverImage ? 1 : 0) + images.length;
    const imgInfo = document.getElementById("xmd-images-info");
    if (totalImages > 0) {
      imgInfo.style.display = "block";
      imgInfo.innerHTML = `${totalImages} image${totalImages > 1 ? 's' : ''} found. After pasting, replace the placeholders with real images using X's media button.`;
      if (coverImage) {
        imgInfo.innerHTML += `<br><br>Cover image: <strong>${coverImage.alt || 'cover'}</strong>`;
      }
    } else {
      imgInfo.style.display = "none";
    }

    // Focus the X editor
    const editor = findArticleEditor();
    if (editor) {
      editor.focus();
      editor.click();
    }
  };

  // ─── Utilities ───
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const showToast = (msg) => {
    const toast = document.getElementById("xmd-toast");
    toast.textContent = msg;
    toast.style.display = "block";
    toast.style.opacity = "1";
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => (toast.style.display = "none"), 300);
    }, 3000);
  };

  // ─── Init ───
  buildUI();
  checkPage();
})();
