import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import documentStudioService from '../../services/documentStudioService';
import logoImg from '../../assets/tran.png';
import { useDashboardTheme } from '../../utils/dashboardTheme';
import DocumentStudioStartScreen from './DocumentStudioStartScreen';
import './DocumentStudioPage.css';

export default function DocumentStudioPage() {
  const rootRef = useRef(null);
  const navigate = useNavigate();
  const { id } = useParams();
  const { isDark } = useDashboardTheme();
  // Editing an existing document skips straight to the editor; creating a new
  // one starts on the Google-Docs-style gallery until a layout is chosen.
  const [mode, setMode] = useState(id ? 'editor' : 'start');
  const [startChoice, setStartChoice] = useState(null);

  function handleStartChoice(choice) {
    setStartChoice(choice);
    setMode('editor');
  }

  // `useState`'s initializer only runs on first mount — it won't re-run when
  // navigating client-side between routes that render this same component
  // (e.g. clicking a "Recent documents" card on the start screen navigates
  // from /create to /edit/:id without unmounting). Without this, `mode`
  // stayed stuck on 'start' and the URL changed but the screen didn't, until
  // a manual refresh forced a fresh mount. Keep `mode` in sync with `id`.
  useEffect(() => {
    setMode(id ? 'editor' : 'start');
  }, [id]);

  useEffect(() => {
    if (mode !== 'editor') return undefined;
    window.__docStudioApi = documentStudioService;
    window.__docStudioNavigateToList = () => navigate('/admin/dashboard/document-studio');
    window.__docStudioStartTemplateId = startChoice?.type === 'template' ? startChoice.templateId : null;
    let cancelled = false;
    let cleanup = () => {};

    (async () => {
      if (id) {
        try {
          const existing = await window.__docStudioApi.getDocument(id);
          if (cancelled) return;
          window.__docStudioInitialData = existing.data;
          window.__docStudioInitialDocumentId = existing.id;
          window.__docStudioInitialDocumentName = existing.name;
        } catch (err) {
          console.error('Failed to load document for editing:', err);
        }
      }
      if (cancelled) return;
      cleanup = mountDocumentStudio();
    })();

    return () => {
      cancelled = true;
      cleanup();
      delete window.__docStudioApi;
      delete window.__docStudioNavigateToList;
      delete window.__docStudioStartTemplateId;
      delete window.__docStudioInitialData;
      delete window.__docStudioInitialDocumentId;
      delete window.__docStudioInitialDocumentName;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, mode]);

  if (mode === 'start') {
    return <DocumentStudioStartScreen onChoose={handleStartChoice} />;
  }

  return (
    <div className="doc-studio-page ds-root" data-theme={isDark ? 'dark' : 'light'} ref={rootRef}>
      <div className="topbar">
        <div>
          <h1 className="bb">ABYTECH HUB — DOCUMENT STUDIO</h1>
          <p>Templates, free-form editing, header/footer themes, image &amp; table tools, real PDF export.</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => navigate('/admin/dashboard/document-studio')}>← Back</button>
          <span id="saveStatus" className="save-status">All changes saved</span>
          <label className="autosave-toggle" title="Automatically save to the server every 20 seconds">
            <input type="checkbox" id="autoSaveToggle" /> Auto-save
          </label>
          <button type="button" className="btn" id="fitBtn">⤢ Fit width</button>
          <button type="button" className="btn" id="saveTemplateBtn">⭐ Save as Template</button>
          <button type="button" className="btn" id="saveBtn">💾 Save</button>
          <button type="button" className="btn" id="sendEmailBtn">✉ Send Email</button>
          <button type="button" className="btn primary" id="downloadBtn">⬇ Download PDF</button>
        </div>
      </div>

      <div className="format-toolbar" id="formatToolbar">
        <div className="ft-group">
          <button type="button" className="ft-btn" id="undoBtn" title="Undo">↺</button>
          <button type="button" className="ft-btn" id="redoBtn" title="Redo">↻</button>
        </div>
        <div className="ft-group">
          <select className="ft-select" id="zoomSelect" title="Zoom" defaultValue="1">
            <option value="0.6">60%</option>
            <option value="0.8">80%</option>
            <option value="1">100%</option>
            <option value="1.25">125%</option>
          </select>
        </div>
        <div className="ft-group">
          <select className="ft-select" id="styleSelect" title="Text style" defaultValue="normal">
            <option value="normal">Normal text</option>
            <option value="title">Title</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="subtitle">Subtitle</option>
          </select>
        </div>
        <div className="ft-group">
          <select className="ft-select" id="fontSelect" title="Font" defaultValue="Barlow">
            <option value="Barlow">Barlow</option>
            <option value="'Bebas Neue'">Bebas Neue</option>
            <option value="'Barlow Condensed'">Barlow Condensed</option>
            <option value="Arial">Arial</option>
            <option value="Georgia">Georgia</option>
            <option value="'Courier New'">Courier New</option>
          </select>
          <div className="ft-size">
            <button type="button" className="ft-btn" id="fontDecBtn" title="Decrease size">−</button>
            <input type="number" id="fontSizeInput" defaultValue={14} min={8} max={96} />
            <button type="button" className="ft-btn" id="fontIncBtn" title="Increase size">+</button>
          </div>
        </div>
        <div className="ft-group">
          <button type="button" className="ft-btn" id="boldBtn" title="Bold"><b>B</b></button>
          <button type="button" className="ft-btn" id="italicBtn" title="Italic"><i>I</i></button>
          <button type="button" className="ft-btn" id="underlineBtn" title="Underline"><u>U</u></button>
          <div style={{ position: 'relative' }}>
            <button type="button" className="ft-btn" id="colorBtn" title="Text color">A</button>
            <div className="ft-popover" id="colorPopover"></div>
          </div>
          <div style={{ position: 'relative' }}>
            <button type="button" className="ft-btn" id="highlightBtn" title="Highlight color">🖊</button>
            <div className="ft-popover" id="highlightPopover"></div>
          </div>
          <button type="button" className="ft-btn" id="linkBtn" title="Insert link">🔗</button>
        </div>
        <div className="ft-group">
          <select className="ft-select" id="alignSelect" title="Alignment" defaultValue="justifyLeft">
            <option value="justifyLeft">⬅ Left</option>
            <option value="justifyCenter">⬌ Center</option>
            <option value="justifyRight">➡ Right</option>
            <option value="justifyFull">☰ Justify</option>
          </select>
          <select className="ft-select" id="spacingSelect" title="Line spacing" defaultValue="1.5">
            <option value="1">Spacing 1</option>
            <option value="1.5">Spacing 1.5</option>
            <option value="2">Spacing 2</option>
          </select>
        </div>
        <div className="ft-group">
          <button type="button" className="ft-btn" id="bulletBtn" title="Bulleted list">•≡</button>
          <button type="button" className="ft-btn" id="numberBtn" title="Numbered list">1≡</button>
          <button type="button" className="ft-btn" id="checklistBtn" title="Checklist">☑</button>
          <button type="button" className="ft-btn" id="outdentBtn" title="Decrease indent">⇤</button>
          <button type="button" className="ft-btn" id="indentBtn" title="Increase indent">⇥</button>
        </div>
        <div className="ft-group">
          <button type="button" className="ft-btn" id="clearFormatBtn" title="Clear formatting">Tx</button>
        </div>
      </div>

      <div className="layout">
        <div className="sidebar">
          <div className="tabs">
            <button type="button" className="active" data-tab="templates">Templates</button>
            <button type="button" data-tab="theme">Header/Footer</button>
            <button type="button" data-tab="insert">Insert</button>
          </div>

          <div className="tab-panel active" data-panel="templates">
            <div id="templateGallery"></div>
            <div id="customTemplateGallery"></div>
          </div>

          <div className="tab-panel" data-panel="theme">
            <p className="hint" style={{ paddingLeft: 0 }}>Each header comes with its own matching footer — pick one pair.</p>
            <label className="hint-toggle"><input type="checkbox" id="logoToggle" defaultChecked /> Show logo badge</label>
            <div id="roleNote"></div>
            <div id="themeGallery"></div>
          </div>

          <div className="tab-panel" data-panel="insert">
            <p className="hint" style={{ paddingLeft: 0 }}>Adds to the end of the document — drag the ⠿ handle to reposition.</p>
            <div className="insert-grid" id="insertGrid"></div>
          </div>
        </div>

        <div className="canvas-col">
          <div className="page-tabs" id="pageTabs"></div>
          <div className="preview-wrap">
            <div id="pagesWrap"></div>
          </div>
        </div>
      </div>

      <div className="ds-toast" id="dsToast"></div>

      <div className="sig-modal-overlay" id="emailModalOverlay">
        <div className="sig-modal email-modal">
          <div className="email-modal-icon">✉</div>
          <h3>Send by Email</h3>
          <p className="email-modal-sub">Sends a PDF copy of this document as an attachment.</p>
          <div className="field">
            <label htmlFor="emailToInput">Recipient</label>
            <input type="email" className="sig-type-input" id="emailToInput" placeholder="client@example.com" />
          </div>
          <div className="field">
            <label htmlFor="emailSubjectInput">Subject</label>
            <input type="text" className="sig-type-input" id="emailSubjectInput" />
          </div>
          <div className="field">
            <label htmlFor="emailMessageInput">Message</label>
            <textarea className="sig-type-input" id="emailMessageInput" rows={4}></textarea>
          </div>
          <div className="sig-modal-actions">
            <button type="button" className="btn" id="emailCancelBtn">Cancel</button>
            <button type="button" className="btn primary" id="emailSendBtn">✉ Send Email</button>
          </div>
        </div>
      </div>

      <div className="sig-modal-overlay" id="applyTemplateModalOverlay">
        <div className="sig-modal">
          <h3>Change Layout</h3>
          <p className="email-modal-sub" id="applyTemplateModalText">Apply this template's layout?</p>
          <label className="keep-content-check">
            <input type="checkbox" id="keepContentCheckbox" />
            Keep my current content — only change the header/footer style
          </label>
          <div className="sig-modal-actions">
            <button type="button" className="btn" id="applyTemplateCancelBtn">Cancel</button>
            <button type="button" className="btn primary" id="applyTemplateConfirmBtn">Apply</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════ Vanilla editor engine (ported from the prototype) ════════════════════════ */
function mountDocumentStudio() {
  /* ════════════════════════ DATA: THEME PAIRS ════════════════════════ */
  const THEME_PAIRS = [
    { id: 'dark-slash', name: 'Dark Slash', desc: 'Diagonal slash motif, dark navy — the site\'s own hero style.',
      swatch: 'linear-gradient(120deg,#0e1a24,#17283a)' },
    { id: 'teal-gradient', name: 'Teal Gradient', desc: 'Soft teal-to-navy gradient, no hard edges.',
      swatch: 'linear-gradient(135deg,#1a5c78,#0e1a24)' },
    { id: 'cream-soft', name: 'Cream Soft', desc: 'Light letterhead look with an icon contact bar footer.',
      swatch: 'linear-gradient(135deg,#f5efe6,#ede5da)' },
    { id: 'minimal-line', name: 'Minimal Line', desc: 'Plain white, thin rule — formal letter style.',
      swatch: '#ffffff' },
    { id: 'bold-stripe', name: 'Bold Stripe', desc: 'Skewed triple-stripe accent, proposal-style.',
      swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)' },
    { id: 'radar-ring', name: 'Radar Ring', desc: 'Glowing orange ring & scan-lines — from the recruitment banner.',
      swatch: 'radial-gradient(circle at 80% 50%, rgba(232,98,26,.35), #0a1420 60%)' },
    { id: 'blueprint-grid', name: 'Blueprint Grid', desc: 'Technical grid, crosshairs & spec stats — engineering look.',
      swatch: 'linear-gradient(#0a1420,#0a1420), repeating-linear-gradient(90deg, rgba(26,92,120,.5) 0 1px, transparent 1px 20px)' },
    { id: 'serif-elegance', name: 'Serif Elegance', desc: 'Split ink/cream editorial layout, DM Serif Display italics.',
      swatch: 'linear-gradient(90deg,#0d3040 45%,#f5efe6 45%)' },
  ];

  /* ════════════════════════ HEADER / FOOTER BUILDERS ════════════════════════ */
  function buildHeader(pairId) {
    const common = `
      <div class="top-row">
        <div class="badge"><img src="${logoImg}" alt="AbyTech Hub" style="width:100%;height:100%;object-fit:contain;border-radius:50%;" /></div>
        <div>
          <div class="wordmark" contenteditable="true">ABY<span>TECH</span> HUB</div>
          <div class="tagline" contenteditable="true">Technology · Innovation</div>
        </div>
        <div class="contact-block" contenteditable="true">Kigali, Rwanda<br>info@abytechhub.com<br>+250 792 888 980</div>
      </div>
      <div class="big-type"><h2 contenteditable="true" data-placeholder="DOCUMENT TITLE">DOCU<span>MENT</span></h2></div>
    `;

    if (pairId === 'dark-slash') {
      return `<div class="doc-header on-dark" style="background:#0e1a24; color:#fff; border-top:6px solid var(--org);">
        <div class="slash-a"></div><div class="slash-b"></div>${common}</div>`;
    }
    if (pairId === 'teal-gradient') {
      return `<div class="doc-header on-dark" style="background:linear-gradient(135deg,#1a5c78,#0e1a24); color:#fff; border-top:6px solid var(--teal);">
        <div class="dot-grid"></div>${common}</div>`;
    }
    if (pairId === 'cream-soft') {
      return `<div class="doc-header on-light" style="background:#f5efe6; color:#0e1a24; border-bottom:2px solid #e3dccf;">
        <div style="position:absolute; left:0; top:0; bottom:0; width:6px; background:var(--org);"></div>${common}</div>`;
    }
    if (pairId === 'minimal-line') {
      return `<div class="doc-header on-light" style="background:#fff; color:#0e1a24; border-bottom:2px solid #eee; padding-bottom:16px;">${common}</div>`;
    }
    if (pairId === 'bold-stripe') {
      return `<div class="doc-header on-dark" style="background:#0e1a24; color:#fff; border-top:6px solid var(--org);">
        <div class="watermark-a">A</div>
        <div class="stripe-set">
          <div class="s" style="left:0; background:var(--org);"></div>
          <div class="s" style="left:22px; background:var(--org); opacity:.7;"></div>
          <div class="s" style="left:44px; background:rgba(255,255,255,.2);"></div>
        </div>
        ${common}</div>`;
    }
    if (pairId === 'radar-ring') {
      return `<div class="doc-header rr on-dark" style="background:#0a1420; color:#fff;">
        <div class="rr-scan"></div><div class="rr-ring"></div><div class="rr-ring2"></div>
        <div class="top-row">
          <div class="badge"><img src="${logoImg}" alt="AbyTech Hub" style="width:100%;height:100%;object-fit:contain;border-radius:50%;" /></div>
          <div><div class="wordmark" contenteditable="true">ABY<span>TECH</span> HUB</div><div class="tagline" contenteditable="true">Technology · Innovation</div></div>
          <div class="contact-block" contenteditable="true">Kigali, Rwanda<br>info@abytechhub.com<br>+250 792 888 980</div>
        </div>
        <div class="big-type">
          <div class="rr-over">Now Accepting</div>
          <h2 contenteditable="true" data-placeholder="DOCUMENT TITLE">DOCU<span>MENT</span></h2>
          <span class="rr-pill" contenteditable="true">Apply Now</span>
        </div>
      </div>`;
    }
    if (pairId === 'blueprint-grid') {
      return `<div class="doc-header bp on-dark" style="background:#0a1420; color:#fff;">
        <div class="bp-grid"></div><div class="bp-circle"></div>
        <div class="top-row">
          <div class="badge"><img src="${logoImg}" alt="AbyTech Hub" style="width:100%;height:100%;object-fit:contain;border-radius:50%;" /></div>
          <div><div class="wordmark" contenteditable="true">ABY<span>TECH</span> HUB</div><div class="tagline" contenteditable="true">Technology · Innovation</div></div>
          <div class="contact-block" contenteditable="true">Kigali, Rwanda<br>info@abytechhub.com<br>+250 792 888 980</div>
        </div>
        <div class="big-type">
          <div class="bp-num">Technical Document</div>
          <h2 contenteditable="true" data-placeholder="DOCUMENT TITLE"><strong>DOCU</strong><span>MENT</span></h2>
          <div class="bp-spec">
            <div class="bp-spec-item"><span class="bp-spec-val" contenteditable="true">01</span><span class="bp-spec-key">Revision</span></div>
            <div class="bp-spec-item"><span class="bp-spec-val" contenteditable="true">A4</span><span class="bp-spec-key">Format</span></div>
          </div>
        </div>
        <div class="bp-measure"></div>
      </div>`;
    }
    // serif-elegance
    return `<div class="doc-header se">
      <div class="se-ink">
        <div class="badge se-badge"><img src="${logoImg}" alt="AbyTech Hub" style="width:100%;height:100%;object-fit:contain;border-radius:50%;" /></div>
        <div class="se-kicker">Abytech Hub</div>
        <div class="se-ink-h" contenteditable="true">Document<em>Prepared</em></div>
        <div class="se-rule"></div>
        <div class="se-ink-url" contenteditable="true">abytechhub.com</div>
      </div>
      <div class="se-cream">
        <div class="se-deco-a">A</div>
        <div class="se-right-content">
          <div class="se-eyebrow">Now Accepting</div>
          <div class="se-main-h" contenteditable="true" data-placeholder="Document Title">Document<span class="ital">Title</span></div>
          <div class="se-bottom-row">
            <div class="se-mark-name">ABY<span>TECH</span>-HUB</div>
            <div class="se-vert-rule"></div>
            <div class="se-sub" contenteditable="true">Technology · Innovation</div>
          </div>
        </div>
      </div>
      <div class="se-foot-rule"></div>
    </div>`;
  }

  function buildFooter(pairId) {
    const thanks = `<div class="thanks">THANK<span>.</span>YOU</div><div class="contact" contenteditable="true">abytechhub.com · info@abytechhub.com · +250 792 888 980</div>`;
    if (pairId === 'cream-soft') {
      return `<div class="doc-footer" style="background:#0e1a24; color:#fff; justify-content:center;">
        <div class="icon-row">
          <div class="item"><span class="ic">☎</span><span contenteditable="true">+250 792 888 980</span></div>
          <div class="item"><span class="ic">✉</span><span contenteditable="true">info@abytechhub.com</span></div>
          <div class="item"><span class="ic">📍</span><span contenteditable="true">KN 3 Rd, Kigali</span></div>
          <div class="item"><span class="ic">⏱</span><span contenteditable="true">24/7 Available</span></div>
        </div>
      </div>`;
    }
    if (pairId === 'minimal-line') {
      return `<div class="doc-footer" style="background:#fff; color:#0e1a24; border-top:2px solid #eee; justify-content:center;">
        <div class="contact" contenteditable="true" style="text-align:center;">abytechhub.com · info@abytechhub.com · +250 792 888 980</div>
      </div>`;
    }
    if (pairId === 'teal-gradient') {
      return `<div class="doc-footer" style="background:linear-gradient(135deg,#1a5c78,#0e1a24); color:#fff;">${thanks}</div>`;
    }
    if (pairId === 'radar-ring') {
      return `<div class="doc-footer" style="background:#0a1420; color:#fff;">${thanks}</div>`;
    }
    if (pairId === 'blueprint-grid') {
      const spaceThanks = `<div class="thanks" style="font-family:'Space Grotesk',sans-serif; font-size:13px; letter-spacing:2px; text-transform:uppercase;">End<span>.</span>Of Document</div><div class="contact" contenteditable="true" style="font-family:'Space Grotesk',sans-serif;">abytechhub.com · info@abytechhub.com · +250 792 888 980</div>`;
      return `<div class="doc-footer" style="background:#0a1420; color:#fff; border-top:1px solid rgba(26,92,120,.4);">${spaceThanks}</div>`;
    }
    if (pairId === 'serif-elegance') {
      return `<div class="doc-footer" style="background:#f5efe6; color:#0d3040; position:relative; justify-content:center; padding-top:20px;">
        <div style="position:absolute; top:0; left:0; right:0; height:4px; background:linear-gradient(90deg, var(--org) 0%, #ff9a56 100%);"></div>
        <div class="contact" contenteditable="true" style="text-align:center; font-family:'Space Grotesk', sans-serif; letter-spacing:1.5px; text-transform:uppercase; opacity:.6;">abytechhub.com · info@abytechhub.com · +250 792 888 980</div>
      </div>`;
    }
    // dark-slash & bold-stripe
    return `<div class="doc-footer" style="background:#0e1a24; color:#fff;">${thanks}</div>`;
  }

  /* ════════════════════════ PAGES ════════════════════════ */
  let pageSeq = 0;
  let activePageId = null;
  const pagePairMap = new Map();
  const pageNameMap = new Map();
  const pageHistories = new Map();

  const THEME_ACCENTS = {
    'dark-slash': { bg: '#0e1a24', light: true },
    'teal-gradient': { bg: '#1a5c78', light: true },
    'cream-soft': { bg: '#f5efe6', light: false },
    'minimal-line': { bg: '#ffffff', light: false, border: true },
    'bold-stripe': { bg: '#0e1a24', light: true },
    'radar-ring': { bg: '#0a1420', light: true },
    'blueprint-grid': { bg: '#0a1420', light: true },
    'serif-elegance': { bg: '#0d3040', light: true },
  };

  function activePageEl() { return document.querySelector(`.page[data-page-id="${activePageId}"]`); }
  function headerSlotEl() { const p = activePageEl(); return p && p.querySelector('.headerSlot'); }
  function footerSlotEl() { const p = activePageEl(); return p && p.querySelector('.footerSlot'); }
  function bodyBlocksEl() { const p = activePageEl(); return p && p.querySelector('.bodyBlocks'); }

  function createPageElement(pageId) {
    const page = document.createElement('div');
    page.className = 'page';
    page.dataset.pageId = pageId;
    page.innerHTML = `<div class="headerSlot"></div><div class="bodyBlocks"></div><div class="footerSlot"></div>`;
    return page;
  }

  function addPage(pairId) {
    pageSeq += 1;
    const pageId = 'p' + pageSeq;
    const page = createPageElement(pageId);
    document.getElementById('pagesWrap').appendChild(page);
    pagePairMap.set(pageId, pairId || 'dark-slash');
    pageNameMap.set(pageId, 'Page ' + pageSeq);
    pageHistories.set(pageId, { undo: [], redo: [] });
    renderAllPageChrome();
    switchToPage(pageId);
    return pageId;
  }

  function switchToPage(pageId) {
    clearSelection();
    document.querySelectorAll('.page').forEach((p) => p.classList.toggle('active', p.dataset.pageId === pageId));
    activePageId = pageId;
    renderPageTabs();
    renderThemeGallery();
    updateUndoRedoButtons();
  }

  function removePage(pageId) {
    const ids = Array.from(document.querySelectorAll('.page')).map((p) => p.dataset.pageId);
    if (ids.length <= 1) return;
    const el = document.querySelector(`.page[data-page-id="${pageId}"]`);
    if (el) el.remove();
    pagePairMap.delete(pageId); pageNameMap.delete(pageId); pageHistories.delete(pageId);
    renderAllPageChrome();
    if (activePageId === pageId) {
      const remaining = Array.from(document.querySelectorAll('.page'));
      switchToPage(remaining[remaining.length - 1].dataset.pageId);
    } else {
      renderPageTabs();
      renderThemeGallery();
    }
  }

  function renderPageTabs() {
    const host = document.getElementById('pageTabs');
    const ids = Array.from(document.querySelectorAll('.page')).map((p) => p.dataset.pageId);
    host.innerHTML = ids.map((id) => `
      <div class="page-tab ${id === activePageId ? 'active' : ''}" data-page="${id}">
        <span class="pt-name" contenteditable="true" spellcheck="false">${pageNameMap.get(id) || id}</span>
        ${ids.length > 1 ? `<span class="pt-close" data-close="${id}">✕</span>` : ''}
      </div>
    `).join('') + `<button class="page-tab-add" id="addPageBtn" title="Add page">+</button>`;

    host.querySelectorAll('.page-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => { if (!e.target.closest('.pt-close')) switchToPage(tab.dataset.page); });
      const nameEl = tab.querySelector('.pt-name');
      nameEl.addEventListener('blur', () => { pageNameMap.set(tab.dataset.page, nameEl.textContent.trim() || tab.dataset.page); });
      nameEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameEl.blur(); } });
    });
    host.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); removePage(btn.dataset.close); }));
    host.querySelector('#addPageBtn').addEventListener('click', () => addPage(pagePairMap.get(activePageId) || 'dark-slash'));
  }

  /* ════════════════════════ UNDO / REDO ════════════════════════ */
  function pushCommand(pageId, cmd) {
    const h = pageHistories.get(pageId);
    if (!h) return;
    h.undo.push(cmd);
    h.redo.length = 0;
    updateUndoRedoButtons();
    markDirty();
  }
  function customUndo() {
    const h = pageHistories.get(activePageId);
    if (!h || !h.undo.length) return;
    const cmd = h.undo.pop();
    cmd.undo();
    h.redo.push(cmd);
    updateUndoRedoButtons();
    markDirty();
  }
  function customRedo() {
    const h = pageHistories.get(activePageId);
    if (!h || !h.redo.length) return;
    const cmd = h.redo.pop();
    cmd.redo();
    h.undo.push(cmd);
    updateUndoRedoButtons();
    markDirty();
  }
  function pidOf(el) { const p = el.closest('.page'); return p ? p.dataset.pageId : activePageId; }
  function updateUndoRedoButtons() {
    const h = pageHistories.get(activePageId) || { undo: [], redo: [] };
    const u = document.getElementById('undoBtn'); const r = document.getElementById('redoBtn');
    if (u) u.disabled = h.undo.length === 0;
    if (r) r.disabled = h.redo.length === 0;
  }

  /* ════════════════════════ PAGE ROLES ════════════════════════ */
  function computePageRoles() {
    const ids = Array.from(document.querySelectorAll('.page')).map((p) => p.dataset.pageId);
    const total = ids.length;
    const firstId = ids[0];
    const lastId = ids[ids.length - 1];
    const roles = new Map();
    ids.forEach((id, idx) => {
      const headerRole = (id === firstId) ? 'full' : 'simple';
      const footerRole = (id === lastId) ? 'full' : 'simple';
      roles.set(id, { headerRole, footerRole, pageNum: idx + 1, totalPages: total });
    });
    return roles;
  }

  function buildSimpleBar(pairId, num, total, kind) {
    const accent = THEME_ACCENTS[pairId] || THEME_ACCENTS['dark-slash'];
    const textColor = accent.light ? '#fff' : '#0e1a24';
    const borderStyle = accent.border ? `border-${kind === 'header' ? 'bottom' : 'top'}:2px solid #eee;` : '';
    return `<div class="simple-bar" style="background:${accent.bg}; color:${textColor}; ${borderStyle}">
      <span>ABYTECH HUB</span>
      <span>Page ${num} of ${total}</span>
    </div>`;
  }

  /* ════════════════════════ THEME APPLICATION / CHROME RENDERING ════════════════════════ */
  function renderPageChrome(pageId) {
    const page = document.querySelector(`.page[data-page-id="${pageId}"]`);
    if (!page) return;
    const role = computePageRoles().get(pageId);
    if (!role) return;
    const pairId = pagePairMap.get(pageId) || 'dark-slash';
    const headerSlot = page.querySelector('.headerSlot');
    const footerSlot = page.querySelector('.footerSlot');

    const keepTitle = (role.headerRole === 'full') ? headerSlot.querySelector('.big-type h2')?.innerHTML : null;
    const keepSerifTitle = (role.headerRole === 'full') ? headerSlot.querySelector('.se-main-h')?.innerHTML : null;

    if (role.headerRole === 'full') {
      headerSlot.innerHTML = buildHeader(pairId);
      if (pairId === 'serif-elegance' && keepSerifTitle) { const el = headerSlot.querySelector('.se-main-h'); if (el) el.innerHTML = keepSerifTitle; }
      else if (pairId !== 'serif-elegance' && keepTitle) { const h2 = headerSlot.querySelector('.big-type h2'); if (h2) h2.innerHTML = keepTitle; }
    } else {
      headerSlot.innerHTML = buildSimpleBar(pairId, role.pageNum, role.totalPages, 'header');
    }

    footerSlot.innerHTML = role.footerRole === 'full' ? buildFooter(pairId) : buildSimpleBar(pairId, role.pageNum, role.totalPages, 'footer');
  }
  function renderAllPageChrome() {
    Array.from(document.querySelectorAll('.page')).forEach((p) => renderPageChrome(p.dataset.pageId));
  }

  function applyThemePair(pairId, opts) {
    opts = opts || {};
    const page = activePageEl();
    if (!page) return;
    const pageId = page.dataset.pageId;
    const oldPairId = pagePairMap.get(pageId);
    pagePairMap.set(pageId, pairId);
    renderPageChrome(pageId);

    if (!opts.skipHistory && oldPairId !== pairId) {
      pushCommand(pageId, {
        undo: () => { pagePairMap.set(pageId, oldPairId); renderPageChrome(pageId); if (pageId === activePageId) renderThemeGallery(); },
        redo: () => { pagePairMap.set(pageId, pairId); renderPageChrome(pageId); if (pageId === activePageId) renderThemeGallery(); },
      });
    }
    if (!opts.silent) renderThemeGallery();
  }

  /* ════════════════════════ HOVER PREVIEWS (templates / themes / insert items) ════════════════════════ */
  function removeHoverPreview() {
    const el = document.getElementById('hoverPreviewPopover');
    if (el) el.remove();
  }
  function showHoverPreview(anchorEl, buildNode, scale) {
    removeHoverPreview();
    let node;
    try { node = buildNode(); } catch { return; }
    if (!node) return;
    const popover = document.createElement('div');
    popover.className = 'hover-preview-popover doc-studio-page';
    popover.id = 'hoverPreviewPopover';
    const rootTheme = document.querySelector('.doc-studio-page.ds-root')?.getAttribute('data-theme');
    if (rootTheme) popover.setAttribute('data-theme', rootTheme);
    const inner = document.createElement('div');
    inner.className = 'hover-preview-inner';
    inner.style.transform = `scale(${scale})`;
    inner.appendChild(node);
    popover.appendChild(inner);
    document.body.appendChild(popover);

    const rect = anchorEl.getBoundingClientRect();
    const naturalWidth = node.offsetWidth || 850;
    const scaledWidth = naturalWidth * scale;
    popover.style.width = scaledWidth + 'px';
    popover.style.maxHeight = '70vh';
    let left = rect.right + 14;
    if (left + scaledWidth > window.innerWidth - 10) left = Math.max(10, rect.left - scaledWidth - 14);
    popover.style.left = left + 'px';
    popover.style.top = Math.max(10, Math.min(rect.top, window.innerHeight - 10)) + 'px';
  }

  function buildThemePreviewNode(pair) {
    const page = document.createElement('div');
    page.className = 'hover-preview-page';
    page.style.width = '850px';
    page.innerHTML = buildHeader(pair.id);
    const body = document.createElement('div');
    body.className = 'bodyBlocks';
    body.appendChild(makeHeading('Sample Heading'));
    body.appendChild(makeParagraph('This is how body text looks with this header and footer theme.'));
    page.appendChild(body);
    page.insertAdjacentHTML('beforeend', buildFooter(pair.id));
    return page;
  }
  function buildTemplatePreviewNode(tpl) {
    const page = document.createElement('div');
    page.className = 'hover-preview-page';
    page.style.width = '850px';
    page.innerHTML = buildHeader(tpl.pair);
    const body = document.createElement('div');
    body.className = 'bodyBlocks';
    tpl.build().slice(0, 3).forEach((b) => body.appendChild(b));
    page.appendChild(body);
    page.insertAdjacentHTML('beforeend', buildFooter(tpl.pair));
    return page;
  }
  function buildInsertPreviewNode(item) {
    const box = document.createElement('div');
    box.className = 'hover-preview-page';
    box.style.width = '500px';
    const body = document.createElement('div');
    body.className = 'bodyBlocks';
    body.appendChild(item.fn());
    box.appendChild(body);
    return box;
  }

  function renderThemeGallery() {
    const host = document.getElementById('themeGallery');
    const currentPair = pagePairMap.get(activePageId) || 'dark-slash';
    host.innerHTML = THEME_PAIRS.map((p) => `
      <div class="gallery-card ${p.id === currentPair ? 'selected' : ''}" data-pair="${p.id}">
        <div class="thumb" style="background:${p.swatch};">${p.name}</div>
        <div class="name">${p.name}</div>
        <div class="desc">${p.desc}</div>
      </div>
    `).join('');
    host.querySelectorAll('[data-pair]').forEach((el) => {
      el.addEventListener('click', () => applyThemePair(el.dataset.pair));
      const pair = THEME_PAIRS.find((p) => p.id === el.dataset.pair);
      el.addEventListener('mouseenter', () => showHoverPreview(el, () => buildThemePreviewNode(pair), 0.32));
      el.addEventListener('mouseleave', removeHoverPreview);
    });

    const role = computePageRoles().get(activePageId);
    const noteHost = document.getElementById('roleNote');
    if (!role) { noteHost.innerHTML = ''; }
    else if (role.headerRole === 'simple' || role.footerRole === 'simple') {
      const which = role.headerRole === 'simple' && role.footerRole === 'simple' ? 'header and footer'
        : role.headerRole === 'simple' ? 'header' : 'footer';
      noteHost.innerHTML = `<p class="role-note">This page shows a slim page-number ${which} because it's not the ${role.headerRole === 'simple' ? 'first' : 'last'} page in the document. The theme you pick here is kept and used if this page ever becomes first or last.</p>`;
    } else {
      noteHost.innerHTML = '';
    }
  }

  /* ════════════════════════ BLOCK FACTORY ════════════════════════ */
  function wrapBlock(innerEl) {
    const wrap = document.createElement('div');
    wrap.className = 'block-wrap';
    wrap.innerHTML = `<div class="block-toolbar">
      <span class="handle" draggable="true" title="Drag to reorder">⠿</span>
      <button data-act="up" title="Move up">↑</button>
      <button data-act="down" title="Move down">↓</button>
      <button data-act="del" title="Delete">✕</button>
    </div>`;
    wrap.appendChild(innerEl);
    function pid() { const p = wrap.closest('.page'); return p && p.dataset.pageId; }
    wrap.querySelector('[data-act="up"]').addEventListener('click', () => {
      const prev = wrap.previousElementSibling;
      if (!prev) return;
      wrap.parentNode.insertBefore(wrap, prev);
      pushCommand(pid(), {
        undo: () => prev.parentNode.insertBefore(prev, wrap),
        redo: () => wrap.parentNode.insertBefore(wrap, prev),
      });
    });
    wrap.querySelector('[data-act="down"]').addEventListener('click', () => {
      const next = wrap.nextElementSibling;
      if (!next) return;
      wrap.parentNode.insertBefore(next, wrap);
      pushCommand(pid(), {
        undo: () => wrap.parentNode.insertBefore(next, wrap),
        redo: () => wrap.parentNode.insertBefore(wrap, next),
      });
    });
    wrap.querySelector('[data-act="del"]').addEventListener('click', () => {
      const parent = wrap.parentNode; const next = wrap.nextSibling; const id = pid();
      if (selectedBlockWrap === wrap) clearSelection();
      wrap.remove();
      pushCommand(id, { undo: () => parent.insertBefore(wrap, next), redo: () => wrap.remove() });
    });
    const handle = wrap.querySelector('.handle');
    handle.addEventListener('dragstart', (e) => {
      dragSrc = wrap;
      wrap.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    handle.addEventListener('dragend', () => { wrap.classList.remove('dragging'); dragSrc = null; clearDragMarkers(); });
    return wrap;
  }

  function makeHeading(text) {
    const el = document.createElement('h2');
    el.className = 'b-heading'; el.contentEditable = 'true'; el.textContent = text || 'Heading';
    return wrapBlock(el);
  }
  function makeParagraph(text) {
    const el = document.createElement('p');
    el.className = 'b-paragraph'; el.contentEditable = 'true';
    el.setAttribute('data-placeholder', 'Type something…');
    el.textContent = text || '';
    return wrapBlock(el);
  }
  function makeDivider() {
    const el = document.createElement('hr'); el.className = 'b-divider';
    return wrapBlock(el);
  }
  function makeCallout(text) {
    const el = document.createElement('div');
    el.className = 'b-callout'; el.contentEditable = 'true'; el.innerHTML = text || '<b>Note:</b> Add important context here.';
    return wrapBlock(el);
  }
  function makeTwoCol(data) {
    data = data || {};
    const el = document.createElement('div'); el.className = 'b-twocol';
    el.innerHTML = `
      <div class="side">
        <span class="eyebrow" contenteditable="true">${data.leftEyebrow || 'From'}</span>
        <div class="name" contenteditable="true">${data.leftName || 'Abytech Hub Ltd'}</div>
        <div class="detail" contenteditable="true">${data.leftDetail || 'Kigali, Rwanda<br>info@abytechhub.com'}</div>
      </div>
      <div class="side right">
        <span class="eyebrow" contenteditable="true">${data.rightEyebrow || 'To'}</span>
        <div class="name" contenteditable="true">${data.rightName || 'Client Name'}</div>
        <div class="detail" contenteditable="true">${data.rightDetail || 'client@example.com'}</div>
      </div>`;
    return wrapBlock(el);
  }
  function makeSignoff(data) {
    data = data || {};
    const el = document.createElement('div'); el.className = 'b-signoff';
    el.innerHTML = `
      <div class="sig">
        <button type="button" class="sig-add-btn">✎ Add Signature</button>
        <div class="name" contenteditable="true">${data.leftName || 'Ishimwe Serge'}</div>
        <div class="caption" contenteditable="true">${data.leftCaption || 'Authorised Signature — CEO, Abytech Hub'}</div>
      </div>
      <div class="sig">
        <button type="button" class="sig-add-btn">✎ Add Signature</button>
        <div class="name" contenteditable="true">&nbsp;</div>
        <div class="caption" contenteditable="true">${data.rightCaption || 'Client Acceptance'}</div>
      </div>`;
    el.querySelectorAll('.sig-add-btn').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => openSignatureModal(btn.nextElementSibling));
    });
    return wrapBlock(el);
  }
  function makeTable(rows, cols, headerLabels) {
    rows = rows || 3; cols = cols || 3;
    const el = document.createElement('div');
    const table = document.createElement('table'); table.className = 'b-table';
    const thead = document.createElement('thead'); const trh = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const th = document.createElement('th'); th.contentEditable = 'true';
      th.textContent = (headerLabels && headerLabels[c]) || `Column ${c + 1}`;
      trh.appendChild(th);
    }
    thead.appendChild(trh); table.appendChild(thead);
    const tbody = document.createElement('tbody');
    for (let r = 0; r < rows; r++) {
      const tr = document.createElement('tr');
      for (let c = 0; c < cols; c++) { const td = document.createElement('td'); td.contentEditable = 'true'; td.textContent = ''; tr.appendChild(td); }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);

    const toolbar = document.createElement('div'); toolbar.className = 'table-toolbar';
    toolbar.innerHTML = `<button data-t="addrow">+ Row</button><button data-t="delrow">− Row</button><button data-t="addcol">+ Col</button><button data-t="delcol">− Col</button>`;
    toolbar.querySelector('[data-t="addrow"]').onclick = () => {
      const tr = document.createElement('tr');
      const colCount = table.rows[0].cells.length;
      for (let c = 0; c < colCount; c++) { const td = document.createElement('td'); td.contentEditable = 'true'; tr.appendChild(td); }
      tbody.appendChild(tr);
      pushCommand(pidOf(table), { undo: () => tr.remove(), redo: () => tbody.appendChild(tr) });
    };
    toolbar.querySelector('[data-t="delrow"]').onclick = () => {
      if (tbody.rows.length <= 1) return;
      const removed = tbody.rows[tbody.rows.length - 1];
      tbody.removeChild(removed);
      pushCommand(pidOf(table), { undo: () => tbody.appendChild(removed), redo: () => tbody.removeChild(removed) });
    };
    toolbar.querySelector('[data-t="addcol"]').onclick = () => {
      const th = document.createElement('th'); th.contentEditable = 'true'; th.textContent = 'Column'; trh.appendChild(th);
      const newTds = Array.from(tbody.rows).map((r) => { const td = document.createElement('td'); td.contentEditable = 'true'; r.appendChild(td); return td; });
      pushCommand(pidOf(table), {
        undo: () => { th.remove(); newTds.forEach((td) => td.remove()); },
        redo: () => { trh.appendChild(th); Array.from(tbody.rows).forEach((r, i) => r.appendChild(newTds[i])); },
      });
    };
    toolbar.querySelector('[data-t="delcol"]').onclick = () => {
      if (trh.cells.length <= 1) return;
      const removedTh = trh.cells[trh.cells.length - 1];
      const removedTds = Array.from(tbody.rows).map((r) => r.cells[r.cells.length - 1]);
      removedTh.remove(); removedTds.forEach((td) => td.remove());
      pushCommand(pidOf(table), {
        undo: () => { trh.appendChild(removedTh); Array.from(tbody.rows).forEach((r, i) => r.appendChild(removedTds[i])); },
        redo: () => { removedTh.remove(); removedTds.forEach((td) => td.remove()); },
      });
    };
    el.appendChild(toolbar); el.appendChild(table);
    return wrapBlock(el);
  }
  function makeTotals() {
    const el = document.createElement('div'); el.className = 'b-totals';
    const box = document.createElement('div'); box.className = 'box';
    const linesHost = document.createElement('div');
    function addLine(k, v) {
      const line = document.createElement('div'); line.className = 'line';
      line.innerHTML = `<span class="k" contenteditable="true">${k}</span><span class="v" contenteditable="true">${v}</span>`;
      linesHost.appendChild(line);
    }
    addLine('Subtotal', 'RWF 0');
    addLine('VAT (18%)', 'RWF 0');
    box.appendChild(linesHost);
    const addBtn = document.createElement('button'); addBtn.className = 'add-line'; addBtn.textContent = '+ Add line';
    addBtn.onclick = () => addLine('Line', 'Value');
    box.appendChild(addBtn);
    const grand = document.createElement('div'); grand.className = 'grand';
    grand.innerHTML = `<span class="label" contenteditable="true">Total Due</span><span class="amount" contenteditable="true">RWF 0</span>`;
    box.appendChild(grand);
    el.appendChild(box);
    return wrapBlock(el);
  }
  function makeImage() {
    const el = document.createElement('div'); el.className = 'b-image';
    const prompt_ = document.createElement('div'); prompt_.className = 'img-upload-prompt';
    prompt_.textContent = '🖼  Click to upload an image';
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*'; input.style.display = 'none';
    prompt_.onclick = () => input.click();
    input.onchange = () => {
      const file = input.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const oldChildren = Array.from(el.childNodes);
        const box = document.createElement('div'); box.className = 'img-box';
        const img = document.createElement('img'); img.src = ev.target.result; img.style.width = '320px';
        box.appendChild(img);
        el.innerHTML = ''; el.appendChild(box);
        pushCommand(pidOf(el), {
          undo: () => { el.innerHTML = ''; oldChildren.forEach((n) => el.appendChild(n)); },
          redo: () => { el.innerHTML = ''; el.appendChild(box); },
        });
      };
      reader.readAsDataURL(file);
    };
    el.appendChild(prompt_); el.appendChild(input);
    return wrapBlock(el);
  }
  /* ════════════════════════ SIGNATURE CAPTURE ════════════════════════ */
  let sigModalTargetEl = null;
  let sigDrawCtx = null;
  let sigDrawing = false;
  let signatureWindowMouseUpHandler = null;

  // A drawn signature only fills a small part of the fixed-size canvas; a raw
  // toDataURL() export keeps all the blank space around the ink, so the mark
  // ends up floating wherever it was drawn instead of sitting flush on the
  // sign-off line. Crop to the drawn pixels' bounding box (plus a small
  // margin) before exporting.
  function cropCanvasToContent(canvas, padding) {
    padding = padding === undefined ? 6 : padding;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = -1, maxY = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return canvas.toDataURL('image/png');
    minX = Math.max(0, minX - padding);
    minY = Math.max(0, minY - padding);
    maxX = Math.min(width - 1, maxX + padding);
    maxY = Math.min(height - 1, maxY + padding);
    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;
    const out = document.createElement('canvas');
    out.width = cropW; out.height = cropH;
    out.getContext('2d').drawImage(canvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
    return out.toDataURL('image/png');
  }

  function buildSignatureModal() {
    const overlay = document.createElement('div');
    overlay.className = 'sig-modal-overlay doc-studio-page';
    overlay.id = 'sigModalOverlay';
    const rootTheme = document.querySelector('.doc-studio-page.ds-root')?.getAttribute('data-theme');
    if (rootTheme) overlay.setAttribute('data-theme', rootTheme);
    overlay.innerHTML = `
      <div class="sig-modal">
        <h3>ADD SIGNATURE</h3>
        <div class="sig-tabs">
          <button type="button" class="sig-tab-btn active" data-sigtab="draw">Draw</button>
          <button type="button" class="sig-tab-btn" data-sigtab="type">Type</button>
          <button type="button" class="sig-tab-btn" data-sigtab="upload">Upload</button>
        </div>
        <div class="sig-tab-panel active" data-sigpanel="draw">
          <canvas class="sig-canvas" id="sigCanvas" width="420" height="160"></canvas>
          <p class="sig-hint">Draw with your mouse or finger. <a href="#" id="sigClearBtn">Clear</a></p>
        </div>
        <div class="sig-tab-panel" data-sigpanel="type">
          <input type="text" class="sig-type-input" id="sigTypeInput" placeholder="Type your name">
          <div class="sig-type-preview" id="sigTypePreview">Your Name</div>
        </div>
        <div class="sig-tab-panel" data-sigpanel="upload">
          <div class="sig-upload-drop" id="sigUploadDrop">🖼 Click to upload a signature image</div>
          <input type="file" id="sigUploadInput" accept="image/*" style="display:none">
          <img id="sigUploadPreview" class="sig-upload-preview" alt="">
        </div>
        <div class="sig-modal-actions">
          <button type="button" class="btn" id="sigCancelBtn">Cancel</button>
          <button type="button" class="btn primary" id="sigInsertBtn">Insert Signature</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelectorAll('[data-sigtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        overlay.querySelectorAll('[data-sigtab]').forEach((b) => b.classList.remove('active'));
        overlay.querySelectorAll('[data-sigpanel]').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        overlay.querySelector(`[data-sigpanel="${btn.dataset.sigtab}"]`).classList.add('active');
      });
    });

    const canvas = overlay.querySelector('#sigCanvas');
    sigDrawCtx = canvas.getContext('2d');
    sigDrawCtx.strokeStyle = '#0e1a24';
    sigDrawCtx.lineWidth = 2.4;
    sigDrawCtx.lineCap = 'round';
    sigDrawCtx.lineJoin = 'round';
    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: (cx - rect.left) * (canvas.width / rect.width), y: (cy - rect.top) * (canvas.height / rect.height) };
    }
    function startDraw(e) { sigDrawing = true; const p = getPos(e); sigDrawCtx.beginPath(); sigDrawCtx.moveTo(p.x, p.y); e.preventDefault(); }
    function moveDraw(e) { if (!sigDrawing) return; const p = getPos(e); sigDrawCtx.lineTo(p.x, p.y); sigDrawCtx.stroke(); e.preventDefault(); }
    function endDraw() { sigDrawing = false; }
    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    signatureWindowMouseUpHandler = endDraw;
    window.addEventListener('mouseup', signatureWindowMouseUpHandler);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw);
    overlay.querySelector('#sigClearBtn').addEventListener('click', (e) => { e.preventDefault(); sigDrawCtx.clearRect(0, 0, canvas.width, canvas.height); });

    const typeInput = overlay.querySelector('#sigTypeInput');
    const typePreview = overlay.querySelector('#sigTypePreview');
    typeInput.addEventListener('input', () => { typePreview.textContent = typeInput.value.trim() || 'Your Name'; });

    const uploadDrop = overlay.querySelector('#sigUploadDrop');
    const uploadInput = overlay.querySelector('#sigUploadInput');
    const uploadPreview = overlay.querySelector('#sigUploadPreview');
    uploadDrop.addEventListener('click', () => uploadInput.click());
    uploadInput.addEventListener('change', () => {
      const file = uploadInput.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => { uploadPreview.src = ev.target.result; uploadPreview.style.display = 'block'; };
      reader.readAsDataURL(file);
    });

    overlay.querySelector('#sigCancelBtn').addEventListener('click', closeSignatureModal);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) closeSignatureModal(); });

    overlay.querySelector('#sigInsertBtn').addEventListener('click', () => {
      if (!sigModalTargetEl) return closeSignatureModal();
      const activeTab = overlay.querySelector('.sig-tab-btn.active').dataset.sigtab;
      const targetEl = sigModalTargetEl;
      const pageId = pidOf(targetEl);
      const prevHTML = targetEl.innerHTML;
      const prevClass = targetEl.className;
      let newHTML = null;
      let newClass = prevClass;

      if (activeTab === 'draw') {
        const blank = document.createElement('canvas'); blank.width = canvas.width; blank.height = canvas.height;
        if (canvas.toDataURL() === blank.toDataURL()) { alert('Draw a signature first.'); return; }
        newHTML = `<img class="sig-image" src="${cropCanvasToContent(canvas)}" alt="Signature">`;
        newClass = prevClass.replace(/\bsig-typed\b/, '').trim();
      } else if (activeTab === 'type') {
        const text = typeInput.value.trim();
        if (!text) { alert('Type a name first.'); return; }
        newHTML = text;
        newClass = (prevClass + ' sig-typed').trim();
      } else {
        if (!uploadPreview.src || uploadPreview.style.display === 'none') { alert('Upload an image first.'); return; }
        newHTML = `<img class="sig-image" src="${uploadPreview.src}" alt="Signature">`;
        newClass = prevClass.replace(/\bsig-typed\b/, '').trim();
      }

      targetEl.innerHTML = newHTML;
      targetEl.className = newClass;
      pushCommand(pageId, {
        undo: () => { targetEl.innerHTML = prevHTML; targetEl.className = prevClass; },
        redo: () => { targetEl.innerHTML = newHTML; targetEl.className = newClass; },
      });
      closeSignatureModal();
    });

    return overlay;
  }

  function openSignatureModal(targetEl) {
    sigModalTargetEl = targetEl;
    const overlay = document.getElementById('sigModalOverlay') || buildSignatureModal();
    const canvas = overlay.querySelector('#sigCanvas');
    sigDrawCtx.clearRect(0, 0, canvas.width, canvas.height);

    const hasImage = !!targetEl.querySelector('img');
    const existingText = !hasImage ? targetEl.textContent.trim().replace(/ /g, '') : '';
    overlay.querySelector('#sigTypeInput').value = existingText;
    overlay.querySelector('#sigTypePreview').textContent = existingText || 'Your Name';
    overlay.querySelector('#sigUploadPreview').style.display = 'none';
    overlay.querySelector('#sigUploadPreview').src = '';

    overlay.querySelectorAll('[data-sigtab]').forEach((b) => b.classList.remove('active'));
    overlay.querySelectorAll('[data-sigpanel]').forEach((p) => p.classList.remove('active'));
    overlay.querySelector('[data-sigtab="draw"]').classList.add('active');
    overlay.querySelector('[data-sigpanel="draw"]').classList.add('active');

    overlay.classList.add('show');
  }
  function closeSignatureModal() {
    const overlay = document.getElementById('sigModalOverlay');
    if (overlay) overlay.classList.remove('show');
    sigModalTargetEl = null;
  }

  function makeCertBody(data) {
    data = data || {};
    const el = document.createElement('div'); el.className = 'cert-body';
    el.innerHTML = `
      <div class="eyebrow" contenteditable="true">${data.eyebrow || 'Certificate of Completion'}</div>
      <div class="name" contenteditable="true">${data.name || 'Recipient Name'}</div>
      <div class="desc" contenteditable="true">${data.desc || 'has successfully completed the program.'}</div>`;
    return wrapBlock(el);
  }
  function makeList(ordered) {
    const el = document.createElement(ordered ? 'ol' : 'ul');
    el.className = 'b-list'; el.contentEditable = 'true';
    el.innerHTML = '<li>First item</li><li>Second item</li>';
    return wrapBlock(el);
  }
  function makeChecklist() {
    const el = document.createElement('ul');
    el.className = 'b-list b-checklist'; el.contentEditable = 'true';
    el.innerHTML = '<li>First task</li><li>Second task</li>';
    return wrapBlock(el);
  }
  function makeQuote(text) {
    const el = document.createElement('blockquote');
    el.className = 'b-quote'; el.contentEditable = 'true';
    el.textContent = text || 'A short, notable quote goes here.';
    return wrapBlock(el);
  }
  function makeSpacer() {
    const el = document.createElement('div'); el.className = 'b-spacer';
    return wrapBlock(el);
  }

  /* ════════════════════════ SELECTION BOX (Figma-style bounds + resize handles) ════════════════════════ */
  let selectedBlockWrap = null;

  function clearSelection() {
    if (selectedBlockWrap) {
      selectedBlockWrap.classList.remove('selected');
      const box = selectedBlockWrap.querySelector(':scope > .selection-box');
      if (box) box.remove();
    }
    selectedBlockWrap = null;
  }

  function getResizableTarget(wrap) {
    const content = wrap.children[1];
    if (!content) return null;
    if (content.classList.contains('b-image')) {
      const img = content.querySelector('img');
      return img ? { el: img, axes: 'both' } : null;
    }
    if (content.classList.contains('b-spacer')) {
      return { el: content, axes: 'vertical' };
    }
    return null;
  }

  function selectBlock(wrap) {
    if (selectedBlockWrap === wrap) return;
    clearSelection();
    if (!wrap) return;
    selectedBlockWrap = wrap;
    wrap.classList.add('selected');

    const resizable = getResizableTarget(wrap);
    const box = document.createElement('div');
    box.className = 'selection-box';

    const handleDefs = !resizable ? []
      : resizable.axes === 'vertical' ? [['n', 'vertical'], ['s', 'vertical']]
      : [['nw', 'both'], ['n', 'vertical'], ['ne', 'both'], ['e', 'horizontal'], ['se', 'both'], ['s', 'vertical'], ['sw', 'both'], ['w', 'horizontal']];

    handleDefs.forEach(([dir, axis]) => {
      const handle = document.createElement('div');
      handle.className = `selection-handle ${dir}`;
      handle.addEventListener('pointerdown', (e) => startResize(e, wrap, resizable.el, dir, axis));
      box.appendChild(handle);
    });

    wrap.appendChild(box);
  }

  function startResize(e, wrap, el, dir, axis) {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX; const startY = e.clientY;
    const rect = el.getBoundingClientRect();
    const startWidth = rect.width; const startHeight = rect.height;
    const prevWidth = el.style.width; const prevHeight = el.style.height;

    function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

    function onMove(ev) {
      const dx = ev.clientX - startX; const dy = ev.clientY - startY;
      if (axis === 'horizontal' || axis === 'both') {
        const sign = dir.includes('w') ? -1 : 1;
        el.style.width = clamp(startWidth + dx * sign, 40, 800) + 'px';
      }
      if (axis === 'vertical' || axis === 'both') {
        const sign = dir.includes('n') ? -1 : 1;
        el.style.height = clamp(startHeight + dy * sign, el.classList.contains('b-spacer') ? 4 : 40, 900) + 'px';
      }
    }
    function onUp() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      const newWidth = el.style.width; const newHeight = el.style.height;
      if (newWidth === prevWidth && newHeight === prevHeight) return;
      pushCommand(pidOf(wrap), {
        undo: () => { el.style.width = prevWidth; el.style.height = prevHeight; },
        redo: () => { el.style.width = newWidth; el.style.height = newHeight; },
      });
    }
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  function onPagesWrapSelectClick(e) {
    const handle = e.target.closest('.selection-handle');
    if (handle) return; // handled by its own pointerdown listener
    const wrap = e.target.closest('.block-wrap');
    selectBlock(wrap || null);
  }
  document.getElementById('pagesWrap').addEventListener('mousedown', onPagesWrapSelectClick);

  function onDocumentMousedownClearSelection(e) {
    if (!e.target.closest('.block-wrap') && !e.target.closest('.selection-handle')) clearSelection();
  }
  document.addEventListener('mousedown', onDocumentMousedownClearSelection);

  function onEscapeClearSelection(e) {
    if (e.key === 'Escape') clearSelection();
  }
  document.addEventListener('keydown', onEscapeClearSelection);

  /* ════════════════════════ TEXT EDIT UNDO/REDO (coarse, debounced) ════════════════════════ */
  // Typing inside any contenteditable field is coalesced into one undo step
  // per "pause" (800ms of inactivity) rather than per-keystroke, matching
  // how most editors group typing undo.
  const TEXT_UNDO_DEBOUNCE_MS = 800;
  const textEditSnapshots = new Map(); // editable element -> HTML before this edit session
  const textEditTimers = new Map();    // editable element -> pending commit timeout id

  function commitTextEdit(editable) {
    const before = textEditSnapshots.get(editable);
    textEditSnapshots.delete(editable);
    const timer = textEditTimers.get(editable);
    if (timer) { clearTimeout(timer); textEditTimers.delete(editable); }
    if (before === undefined) return;
    const after = editable.innerHTML;
    if (before === after) return;
    const pageId = pidOf(editable);
    pushCommand(pageId, {
      undo: () => { editable.innerHTML = before; },
      redo: () => { editable.innerHTML = after; },
    });
  }
  function onPagesWrapFocusIn(e) {
    const editable = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!editable) return;
    if (!textEditSnapshots.has(editable)) textEditSnapshots.set(editable, editable.innerHTML);
  }
  function onPagesWrapFocusOut(e) {
    const editable = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (editable) commitTextEdit(editable);
  }
  function onPagesWrapTextInput(e) {
    const editable = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!editable) return;
    markDirty();
    if (!textEditSnapshots.has(editable)) textEditSnapshots.set(editable, editable.innerHTML);
    const existing = textEditTimers.get(editable);
    if (existing) clearTimeout(existing);
    textEditTimers.set(editable, setTimeout(() => commitTextEdit(editable), TEXT_UNDO_DEBOUNCE_MS));
  }
  document.getElementById('pagesWrap').addEventListener('focusin', onPagesWrapFocusIn);
  document.getElementById('pagesWrap').addEventListener('focusout', onPagesWrapFocusOut);
  document.getElementById('pagesWrap').addEventListener('input', onPagesWrapTextInput);

  /* ════════════════════════ DRAG REORDER ════════════════════════ */
  let dragSrc = null;
  function clearDragMarkers() {
    document.querySelectorAll('.drag-over-top,.drag-over-bottom').forEach((el) => el.classList.remove('drag-over-top', 'drag-over-bottom'));
  }
  const pagesWrapEl = document.getElementById('pagesWrap');
  function onPagesWrapDragOver(e) {
    const container = e.target.closest('.bodyBlocks');
    if (!container || !dragSrc) return;
    e.preventDefault();
    clearDragMarkers();
    const target = e.target.closest('.block-wrap');
    if (!target || target === dragSrc) return;
    const rect = target.getBoundingClientRect();
    const before = (e.clientY - rect.top) < rect.height / 2;
    target.classList.add(before ? 'drag-over-top' : 'drag-over-bottom');
  }
  function onPagesWrapDrop(e) {
    const container = e.target.closest('.bodyBlocks');
    if (!container || !dragSrc) return;
    e.preventDefault();
    const target = e.target.closest('.block-wrap');
    clearDragMarkers();
    if (!target || target === dragSrc) return;
    const rect = target.getBoundingClientRect();
    const before = (e.clientY - rect.top) < rect.height / 2;
    const refNode = before ? target : target.nextSibling;
    const oldParent = dragSrc.parentNode; const oldNext = dragSrc.nextSibling;
    const pageId = container.closest('.page').dataset.pageId;
    container.insertBefore(dragSrc, refNode);
    pushCommand(pageId, {
      undo: () => oldParent.insertBefore(dragSrc, oldNext),
      redo: () => container.insertBefore(dragSrc, refNode),
    });
  }
  pagesWrapEl.addEventListener('dragover', onPagesWrapDragOver);
  pagesWrapEl.addEventListener('drop', onPagesWrapDrop);

  /* ════════════════════════ INSERT PANEL ════════════════════════ */
  const INSERT_ITEMS = [
    { id: 'heading', ic: 'H', label: 'Heading', fn: () => makeHeading('New Heading') },
    { id: 'paragraph', ic: '¶', label: 'Paragraph', fn: () => makeParagraph('') },
    { id: 'twocol', ic: '⬛⬜', label: 'Two Columns', fn: () => makeTwoCol() },
    { id: 'table', ic: '▦', label: 'Table', fn: () => makeTable(3, 3) },
    { id: 'image', ic: '🖼', label: 'Image', fn: () => makeImage() },
    { id: 'totals', ic: 'Σ', label: 'Totals Block', fn: () => makeTotals() },
    { id: 'callout', ic: '!', label: 'Callout', fn: () => makeCallout() },
    { id: 'signoff', ic: '✎', label: 'Sign-off', fn: () => makeSignoff() },
    { id: 'divider', ic: '—', label: 'Divider', fn: () => makeDivider() },
    { id: 'bullets', ic: '•≡', label: 'Bullet List', fn: () => makeList(false) },
    { id: 'numbers', ic: '1≡', label: 'Numbered List', fn: () => makeList(true) },
    { id: 'checklist', ic: '☑', label: 'Checklist', fn: () => makeChecklist() },
    { id: 'quote', ic: '"', label: 'Quote', fn: () => makeQuote() },
    { id: 'spacer', ic: '↕', label: 'Spacer', fn: () => makeSpacer() },
  ];
  function renderInsertGrid() {
    const host = document.getElementById('insertGrid');
    host.innerHTML = INSERT_ITEMS.map((it) => `<button class="insert-btn" data-ins="${it.id}"><span class="ic">${it.ic}</span>${it.label}</button>`).join('');
    host.querySelectorAll('[data-ins]').forEach((btn) => {
      const item = INSERT_ITEMS.find((i) => i.id === btn.dataset.ins);
      btn.addEventListener('click', () => {
        const node = item.fn();
        const container = bodyBlocksEl();
        const pageId = activePageId;
        container.appendChild(node);
        pushCommand(pageId, { undo: () => node.remove(), redo: () => container.appendChild(node) });
      });
      btn.addEventListener('mouseenter', () => showHoverPreview(btn, () => buildInsertPreviewNode(item), 0.62));
      btn.addEventListener('mouseleave', removeHoverPreview);
    });
  }

  /* ════════════════════════ TEMPLATES ════════════════════════ */
  const TEMPLATES = [
    { id: 'invoice', name: 'Invoice', pair: 'dark-slash', swatch: 'linear-gradient(120deg,#0e1a24,#17283a)',
      desc: 'Billed-to parties, itemized table, totals, sign-off.',
      build: () => [
        makeTwoCol({ leftEyebrow: 'Billed To', leftName: 'Irembo Rwanda Ltd', leftDetail: 'finance@irembo.rw<br>KG 7 Ave, Kigali',
          rightEyebrow: 'Invoice Details', rightName: 'INV-2026-014', rightDetail: 'Issued: 09 Dec 2026<br>Due: 23 Dec 2026' }),
        (() => { const b = makeTable(2, 3, ['Description', 'Qty', 'Amount']);
          const t = b.querySelector('table');
          t.rows[1].cells[0].textContent = 'Website redesign — homepage & 4 inner pages'; t.rows[1].cells[1].textContent = '1'; t.rows[1].cells[2].textContent = 'RWF 1,800,000';
          t.rows[2].cells[0].textContent = 'Monthly hosting & maintenance (Dec)'; t.rows[2].cells[1].textContent = '1'; t.rows[2].cells[2].textContent = 'RWF 150,000';
          return b; })(),
        makeTotals(),
        makeCallout('<b>Notes:</b> Payment due within 14 days via bank transfer or mobile money.'),
        makeSignoff({ leftCaption: 'Authorised Signature — CEO, Abytech Hub', rightCaption: 'Client Acceptance — Irembo Rwanda Ltd' }),
      ] },
    { id: 'receipt', name: 'Receipt', pair: 'cream-soft', swatch: 'linear-gradient(135deg,#f5efe6,#ede5da)',
      desc: 'Payment confirmation with amount paid and reference.',
      build: () => [
        makeTwoCol({ leftEyebrow: 'Received From', leftName: 'Uwase Aline', leftDetail: 'Monthly hosting & maintenance — December 2026',
          rightEyebrow: 'Receipt Details', rightName: '09 Dec 2026', rightDetail: 'MTN Mobile Money<br>Ref: MM-88213740' }),
        makeTotals(),
        makeCallout('<b>Confirmed:</b> This receipt confirms full payment has been received and processed.'),
        makeSignoff({ rightCaption: '&nbsp;' }),
      ] },
    { id: 'proposal', name: 'Proposal', pair: 'bold-stripe', swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)',
      desc: 'Scope note, phased delivery table, sign-off.',
      build: () => [
        makeHeading('Project Proposal'),
        makeParagraph('Abytech Hub is pleased to submit this proposal for your website redesign and ongoing platform support.'),
        makeTwoCol({ leftEyebrow: 'Prepared By', leftName: 'Abytech Hub Ltd', leftDetail: 'Kigali, Rwanda<br>info@abytechhub.com',
          rightEyebrow: 'Prepared For', rightName: 'Client Name', rightDetail: 'client@example.com' }),
        makeCallout('<b>Scope:</b> This proposal covers design, development and a 3-month support window.'),
        (() => { const b = makeTable(4, 2, ['Phase', 'Deliverable']);
          const t = b.querySelector('table');
          t.rows[1].cells[0].textContent = '1. Discovery & Scoping'; t.rows[1].cells[1].textContent = 'Requirements review, sitemap and project plan';
          t.rows[2].cells[0].textContent = '2. Design'; t.rows[2].cells[1].textContent = 'Homepage & inner-page UI mockups, brand assets';
          t.rows[3].cells[0].textContent = '3. Development'; t.rows[3].cells[1].textContent = 'Front-end build, CMS integration, QA testing';
          t.rows[4].cells[0].textContent = '4. Launch & Handover'; t.rows[4].cells[1].textContent = 'Deployment, training and 3-month support window';
          return b; })(),
        makeTotals(),
        makeSignoff({ leftCaption: 'Authorised Signature — CEO, Abytech Hub', rightCaption: 'Client Acceptance' }),
      ] },
    { id: 'letter', name: 'Formal Letter', pair: 'minimal-line', swatch: '#ffffff',
      desc: 'Authorization / business letter — plain, formal tone.',
      build: () => [
        makeParagraph('9 December 2026'),
        makeParagraph('To: Bank of Kigali'),
        makeHeading('Re: Authorization Letter'),
        makeParagraph('This letter serves to authorize the above-named representative to act on behalf of Abytech Hub Ltd in the matter described above.\n\nKindly treat this request with the urgency it deserves. Should you require further verification, please contact us directly using the details below.'),
        makeSignoff({ leftName: 'Ishimwe Serge', leftCaption: 'Chief Executive Officer, Abytech Hub Ltd', rightCaption: 'Company Stamp' }),
      ] },
    { id: 'certificate', name: 'Certificate', pair: 'teal-gradient', swatch: 'linear-gradient(135deg,#1a5c78,#0e1a24)',
      desc: 'Centered award/completion layout.',
      build: () => [
        makeCertBody({ name: 'Mihigo Fololive', desc: 'has successfully completed a 3-month Software Development internship with Abytech Hub, demonstrating strong technical ability and professional commitment.' }),
        makeSignoff({ leftCaption: 'Chief Executive Officer, Abytech Hub Ltd', rightCaption: '&nbsp;' }),
      ] },
    { id: 'quote', name: 'Quote / Estimate', pair: 'radar-ring', swatch: 'radial-gradient(circle at 80% 50%, rgba(232,98,26,.35), #0a1420 60%)',
      desc: 'Estimated cost breakdown with a validity window.',
      build: () => [
        makeTwoCol({ leftEyebrow: 'Prepared For', leftName: 'Client Name', leftDetail: 'client@example.com',
          rightEyebrow: 'Quote Details', rightName: 'QTE-2026-009', rightDetail: 'Issued: 09 Dec 2026<br>Valid Until: 23 Dec 2026' }),
        (() => { const b = makeTable(2, 3, ['Description', 'Qty', 'Estimated Cost']);
          const t = b.querySelector('table');
          t.rows[1].cells[0].textContent = 'Mobile app — iOS & Android (estimate)'; t.rows[1].cells[1].textContent = '1'; t.rows[1].cells[2].textContent = 'RWF 3,200,000';
          t.rows[2].cells[0].textContent = '3 months post-launch support'; t.rows[2].cells[1].textContent = '1'; t.rows[2].cells[2].textContent = 'RWF 400,000';
          return b; })(),
        (() => { const b = makeTotals(); b.querySelector('.grand .label').textContent = 'Estimated Total'; return b; })(),
        makeCallout('<b>Note:</b> This is an estimate only and may change based on final scope.'),
        makeSignoff({ rightCaption: '&nbsp;' }),
      ] },
    { id: 'reminder', name: 'Payment Reminder', pair: 'bold-stripe', swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)',
      desc: 'Overdue-balance notice with a clear call to action.',
      build: () => [
        makeHeading('Payment Reminder'),
        makeParagraph('This is a friendly reminder that payment for the invoice below is now overdue. Kindly arrange payment at your earliest convenience to avoid service interruption.'),
        makeTwoCol({ leftEyebrow: 'Invoice Reference', leftName: 'INV-2026-014', leftDetail: 'Original Due: 23 Nov 2026',
          rightEyebrow: 'Amount Outstanding', rightName: 'RWF 150,000', rightDetail: '12 days overdue' }),
        makeCallout('<b>Action needed:</b> Please settle this balance within 5 business days.'),
        makeSignoff({ rightCaption: '&nbsp;' }),
      ] },
    { id: 'offer', name: 'Offer Letter', pair: 'serif-elegance', swatch: 'linear-gradient(90deg,#0d3040 45%,#f5efe6 45%)',
      desc: 'Internship / job offer — warm, editorial tone.',
      build: () => [
        makeParagraph('9 December 2026'),
        makeParagraph('Dear Uwase Aline,'),
        makeHeading('Internship Offer — Software Development'),
        makeParagraph('We are delighted to offer you a 3-month internship position with Abytech Hub, starting 05 January 2027. We were impressed by your application and look forward to having you join our team.'),
        makeTwoCol({ leftEyebrow: 'Position', leftName: 'Software Development Intern', leftDetail: '3 Months · Full-Time',
          rightEyebrow: 'Start Date', rightName: '05 January 2027', rightDetail: 'Kigali Office' }),
        makeSignoff({ leftCaption: 'Chief Executive Officer, Abytech Hub Ltd', rightCaption: 'Candidate Acceptance' }),
      ] },
    { id: 'report', name: 'Monthly Report', pair: 'blueprint-grid', swatch: 'linear-gradient(#0a1420,#0a1420), repeating-linear-gradient(90deg, rgba(26,92,120,.5) 0 1px, transparent 1px 20px)',
      desc: 'Metrics table with a highlighted callout.',
      build: () => [
        makeHeading('Monthly Progress Report — November 2026'),
        makeParagraph('This report summarizes platform performance and delivery progress for the period covered below.'),
        makeTwoCol({ leftEyebrow: 'Prepared For', leftName: 'Client Name', leftDetail: 'client@example.com',
          rightEyebrow: 'Reporting Period', rightName: '01 – 30 Nov 2026', rightDetail: 'Prepared by Abytech Hub' }),
        (() => { const b = makeTable(2, 3, ['Metric', 'This Month', 'Last Month']);
          const t = b.querySelector('table');
          t.rows[1].cells[0].textContent = 'Avg. page load time'; t.rows[1].cells[1].textContent = '1.2s'; t.rows[1].cells[2].textContent = '1.8s';
          t.rows[2].cells[0].textContent = 'Monthly active users'; t.rows[2].cells[1].textContent = '4,820'; t.rows[2].cells[2].textContent = '4,110';
          return b; })(),
        makeCallout('<b>Highlight:</b> Page load time improved by 32% after the CDN migration.'),
        makeSignoff({ rightCaption: '&nbsp;' }),
      ] },
    { id: 'agreement', name: 'Service Agreement', pair: 'minimal-line', swatch: '#ffffff',
      desc: 'Scope, term and payment terms — plain legal tone.',
      build: () => [
        makeHeading('Service Agreement'),
        makeParagraph('This Service Agreement ("Agreement") is entered into between Abytech Hub Ltd ("Provider") and the Client named below, effective as of the date of signing.'),
        makeTwoCol({ leftEyebrow: 'Provider', leftName: 'Abytech Hub Ltd', leftDetail: 'Kigali, Rwanda',
          rightEyebrow: 'Client', rightName: 'Client Name', rightDetail: 'client@example.com' }),
        makeParagraph('1. Scope of Services\nProvider agrees to deliver the services described in the attached proposal.\n\n2. Term\nThis agreement remains in effect for 12 months from the effective date unless terminated earlier by either party with 30 days written notice.\n\n3. Payment Terms\nClient agrees to pay per the invoice schedule issued by Provider.'),
        makeSignoff({ leftCaption: 'Authorised Signature — CEO, Abytech Hub', rightCaption: 'Client Signature' }),
      ] },
  ];

  function renderTemplateGallery() {
    const host = document.getElementById('templateGallery');
    host.innerHTML = TEMPLATES.map((t) => `
      <div class="gallery-card" data-tpl="${t.id}">
        <div class="thumb" style="background:${t.swatch};">${t.name}</div>
        <div class="name">${t.name}</div>
        <div class="desc">${t.desc}</div>
      </div>
    `).join('');
    host.querySelectorAll('[data-tpl]').forEach((el) => {
      el.addEventListener('click', () => confirmApplyTemplate(el.dataset.tpl));
      const tpl = TEMPLATES.find((t) => t.id === el.dataset.tpl);
      el.addEventListener('mouseenter', () => showHoverPreview(el, () => buildTemplatePreviewNode(tpl), 0.32));
      el.addEventListener('mouseleave', removeHoverPreview);
    });
  }

  let pendingTemplateId = null;
  function confirmApplyTemplate(id) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    pendingTemplateId = id;
    document.getElementById('applyTemplateModalText').textContent = `Apply the "${tpl.name}" layout?`;
    document.getElementById('keepContentCheckbox').checked = false;
    document.getElementById('applyTemplateModalOverlay').classList.add('show');
  }
  document.getElementById('applyTemplateCancelBtn').addEventListener('click', () => {
    document.getElementById('applyTemplateModalOverlay').classList.remove('show');
    pendingTemplateId = null;
  });
  document.getElementById('applyTemplateModalOverlay').addEventListener('mousedown', (e) => {
    if (e.target.id === 'applyTemplateModalOverlay') {
      e.currentTarget.classList.remove('show');
      pendingTemplateId = null;
    }
  });
  document.getElementById('applyTemplateConfirmBtn').addEventListener('click', () => {
    const id = pendingTemplateId;
    const keepContent = document.getElementById('keepContentCheckbox').checked;
    document.getElementById('applyTemplateModalOverlay').classList.remove('show');
    pendingTemplateId = null;
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    if (keepContent) {
      applyThemePair(tpl.pair);
      showToast('success', `Applied "${tpl.name}" style ✓`);
    } else {
      loadTemplate(id);
    }
  });
  const DOC_WORDS = {
    invoice: ['IN', 'VOICE'], receipt: ['RE', 'CEIPT'], proposal: ['PRO', 'POSAL'],
    letter: ['LE', 'TTER'], certificate: ['CERTIFI', 'CATE'],
    quote: ['QUO', 'TE'], reminder: ['RE', 'MINDER'], offer: ['OF', 'FER'],
    report: ['RE', 'PORT'], agreement: ['AGREE', 'MENT'],
  };
  function loadTemplate(id, opts) {
    opts = opts || {};
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    clearSelection();
    const pageId = activePageId;
    const oldChildren = bodyBlocksEl() ? Array.from(bodyBlocksEl().children) : [];

    applyThemePair(tpl.pair, { skipHistory: true });
    const words = DOC_WORDS[id] || ['DOCU', 'MENT'];
    if (tpl.pair === 'serif-elegance') {
      const el = headerSlotEl().querySelector('.se-main-h');
      if (el) el.innerHTML = `Document<span class="ital">${tpl.name}</span>`;
    } else if (tpl.pair === 'blueprint-grid') {
      const h2 = headerSlotEl().querySelector('.big-type h2');
      if (h2) h2.innerHTML = `<strong>${words[0]}</strong><span>${words[1]}</span>`;
    } else {
      const h2 = headerSlotEl().querySelector('.big-type h2');
      if (h2) h2.innerHTML = `${words[0]}<span>${words[1]}</span>`;
    }
    const newChildren = tpl.build();
    const container = bodyBlocksEl();
    container.innerHTML = '';
    newChildren.forEach((b) => container.appendChild(b));
    renderThemeGallery();

    if (!opts.skipHistory) {
      pushCommand(pageId, {
        undo: () => {
          const c = document.querySelector(`.page[data-page-id="${pageId}"] .bodyBlocks`);
          c.innerHTML = ''; oldChildren.forEach((n) => c.appendChild(n));
        },
        redo: () => {
          const c = document.querySelector(`.page[data-page-id="${pageId}"] .bodyBlocks`);
          c.innerHTML = ''; newChildren.forEach((n) => c.appendChild(n));
        },
      });
    }
  }

  /* ════════════════════════ TABS ════════════════════════ */
  document.querySelectorAll('.tabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector(`[data-panel="${btn.dataset.tab}"]`).classList.add('active');
    });
  });

  /* ════════════════════════ LOGO TOGGLE ════════════════════════ */
  document.getElementById('logoToggle').addEventListener('change', (e) => {
    document.getElementById('pagesWrap').classList.toggle('hide-logo', !e.target.checked);
  });

  /* ════════════════════════ FORMAT TOOLBAR ════════════════════════ */
  let savedRange = null;
  function onSelectionChange() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const node = sel.anchorNode;
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (el && el.closest('[contenteditable="true"]') && activePageEl() && activePageEl().contains(el)) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  }
  document.addEventListener('selectionchange', onSelectionChange);
  function restoreSelection() {
    if (!savedRange) return false;
    try {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedRange);
      return true;
    } catch { return false; }
  }
  function getActiveEditableRoot() {
    if (!savedRange) return null;
    const node = savedRange.commonAncestorContainer;
    const el = node.nodeType === 1 ? node : node.parentElement;
    return el ? el.closest('[contenteditable="true"]') : null;
  }
  function exec(cmd, val) {
    if (!restoreSelection()) return;
    document.execCommand(cmd, false, val ?? null);
  }
  function setFontSizePx(px) {
    if (!restoreSelection()) return;
    document.execCommand('fontSize', false, '7');
    const root = getActiveEditableRoot() || activePageEl();
    if (!root) return;
    root.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = document.createElement('span');
      span.style.fontSize = px + 'px';
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
    });
  }
  const STYLE_PRESETS = {
    normal: { size: 13.5, weight: '400', style: 'normal' },
    title: { size: 28, weight: '700', style: 'normal' },
    h1: { size: 20, weight: '700', style: 'normal' },
    h2: { size: 16, weight: '700', style: 'normal' },
    subtitle: { size: 14, weight: '400', style: 'italic' },
  };
  function applyTextStyle(presetKey) {
    const preset = STYLE_PRESETS[presetKey]; if (!preset) return;
    if (!restoreSelection()) return;
    document.execCommand('fontSize', false, '7');
    const root = getActiveEditableRoot() || activePageEl();
    if (!root) return;
    root.querySelectorAll('font[size="7"]').forEach((f) => {
      const span = document.createElement('span');
      span.style.fontSize = preset.size + 'px';
      span.style.fontWeight = preset.weight;
      span.style.fontStyle = preset.style;
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
    });
  }
  function closeAllPopovers() { document.querySelectorAll('.ft-popover').forEach((p) => p.classList.remove('show')); }
  function buildSwatchPopover(host, colors, onPick) {
    host.innerHTML = '';
    const row = document.createElement('div'); row.className = 'ft-color-row';
    colors.forEach((c) => {
      const sw = document.createElement('div'); sw.className = 'ft-swatch'; sw.style.background = c;
      sw.addEventListener('mousedown', (e) => e.preventDefault());
      sw.addEventListener('click', () => { onPick(c); closeAllPopovers(); });
      row.appendChild(sw);
    });
    host.appendChild(row);
  }
  const TEXT_COLORS = ['#0e1a24', '#e8621a', '#1a5c78', '#4a4a4e', '#e84040', '#4ade80'];
  const HILITE_COLORS = ['#fff3b0', '#ffd8b0', '#b0e0ff', '#c9f7c9', '#f0c9f7', 'transparent'];
  buildSwatchPopover(document.getElementById('colorPopover'), TEXT_COLORS, (c) => exec('foreColor', c));
  buildSwatchPopover(document.getElementById('highlightPopover'), HILITE_COLORS, (c) => exec('hiliteColor', c));

  document.querySelectorAll('.ft-btn, .ft-select').forEach((el) => {
    if (el.tagName === 'BUTTON') el.addEventListener('mousedown', (e) => e.preventDefault());
  });

  document.getElementById('undoBtn').addEventListener('click', customUndo);
  document.getElementById('redoBtn').addEventListener('click', customRedo);
  function onGlobalKeydown(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const h = pageHistories.get(activePageId);
    if (e.key.toLowerCase() === 'z' && !e.shiftKey && h && h.undo.length) { e.preventDefault(); customUndo(); }
    else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
      if (h && h.redo.length) { e.preventDefault(); customRedo(); }
    }
  }
  document.addEventListener('keydown', onGlobalKeydown);

  document.getElementById('zoomSelect').addEventListener('change', (e) => {
    document.querySelectorAll('.page').forEach((p) => { p.style.transform = `scale(${e.target.value})`; p.style.transformOrigin = 'top center'; });
  });
  document.getElementById('styleSelect').addEventListener('change', (e) => { applyTextStyle(e.target.value); e.target.value = 'normal'; });
  document.getElementById('fontSelect').addEventListener('change', (e) => exec('fontName', e.target.value));
  document.getElementById('fontIncBtn').addEventListener('mousedown', (e) => e.preventDefault());
  document.getElementById('fontDecBtn').addEventListener('mousedown', (e) => e.preventDefault());
  document.getElementById('fontIncBtn').addEventListener('click', () => {
    const input = document.getElementById('fontSizeInput');
    input.value = Math.min(96, parseInt(input.value || 14, 10) + 1);
    setFontSizePx(input.value);
  });
  document.getElementById('fontDecBtn').addEventListener('click', () => {
    const input = document.getElementById('fontSizeInput');
    input.value = Math.max(8, parseInt(input.value || 14, 10) - 1);
    setFontSizePx(input.value);
  });
  document.getElementById('fontSizeInput').addEventListener('change', (e) => setFontSizePx(e.target.value));
  document.getElementById('boldBtn').addEventListener('click', () => exec('bold'));
  document.getElementById('italicBtn').addEventListener('click', () => exec('italic'));
  document.getElementById('underlineBtn').addEventListener('click', () => exec('underline'));
  document.getElementById('colorBtn').addEventListener('click', () => { const p = document.getElementById('colorPopover'); const open = p.classList.contains('show'); closeAllPopovers(); p.classList.toggle('show', !open); });
  document.getElementById('highlightBtn').addEventListener('click', () => { const p = document.getElementById('highlightPopover'); const open = p.classList.contains('show'); closeAllPopovers(); p.classList.toggle('show', !open); });
  function onDocumentClickClosePopovers(e) {
    if (!e.target.closest('.ft-popover') && !e.target.closest('#colorBtn') && !e.target.closest('#highlightBtn')) closeAllPopovers();
  }
  document.addEventListener('click', onDocumentClickClosePopovers);
  document.getElementById('linkBtn').addEventListener('click', () => {
    if (!restoreSelection()) return;
    const url = prompt('Link URL:', 'https://');
    if (url) exec('createLink', url);
  });
  document.getElementById('alignSelect').addEventListener('change', (e) => exec(e.target.value));
  document.getElementById('spacingSelect').addEventListener('change', (e) => {
    if (!restoreSelection()) return;
    const root = getActiveEditableRoot();
    if (root) root.style.lineHeight = e.target.value;
  });
  document.getElementById('bulletBtn').addEventListener('click', () => exec('insertUnorderedList'));
  document.getElementById('numberBtn').addEventListener('click', () => exec('insertOrderedList'));
  document.getElementById('checklistBtn').addEventListener('click', () => {
    if (!restoreSelection()) return;
    document.execCommand('insertUnorderedList', false, null);
    const root = getActiveEditableRoot();
    if (root) { const ul = root.querySelector('ul'); if (ul) ul.classList.add('b-checklist'); }
  });
  document.getElementById('outdentBtn').addEventListener('click', () => exec('outdent'));
  document.getElementById('indentBtn').addEventListener('click', () => exec('indent'));
  document.getElementById('clearFormatBtn').addEventListener('click', () => exec('removeFormat'));

  /* ════════════════════════ SERIALIZATION (DOM ⇄ JSON) ════════════════════════ */
  function serializeBlock(wrap) {
    const content = wrap.children[1];
    if (!content) return null;
    const tag = content.tagName;

    if (content.classList.contains('b-heading')) return { type: 'heading', text: content.textContent };
    if (content.classList.contains('b-paragraph')) return { type: 'paragraph', text: content.textContent };
    if (tag === 'HR') return { type: 'divider' };
    if (content.classList.contains('b-callout')) return { type: 'callout', html: content.innerHTML };
    if (content.classList.contains('b-twocol')) {
      const sides = content.querySelectorAll('.side');
      const left = sides[0]; const right = sides[1];
      return {
        type: 'twocol',
        leftEyebrow: left?.querySelector('.eyebrow')?.textContent || '',
        leftName: left?.querySelector('.name')?.textContent || '',
        leftDetail: left?.querySelector('.detail')?.innerHTML || '',
        rightEyebrow: right?.querySelector('.eyebrow')?.textContent || '',
        rightName: right?.querySelector('.name')?.textContent || '',
        rightDetail: right?.querySelector('.detail')?.innerHTML || '',
      };
    }
    if (content.querySelector && content.querySelector('table.b-table')) {
      const table = content.querySelector('table.b-table');
      const headers = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent);
      const rows = Array.from(table.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.children).map((td) => td.textContent));
      return { type: 'table', headers, rows };
    }
    if (content.classList.contains('b-totals')) {
      const lines = Array.from(content.querySelectorAll('.line')).map((l) => ({
        k: l.querySelector('.k')?.textContent || '', v: l.querySelector('.v')?.textContent || '',
      }));
      return {
        type: 'totals', lines,
        grandLabel: content.querySelector('.grand .label')?.textContent || '',
        grandAmount: content.querySelector('.grand .amount')?.textContent || '',
      };
    }
    if (content.classList.contains('b-image')) {
      const img = content.querySelector('img');
      if (!img) return null;
      return {
        type: 'image', src: img.src,
        widthPx: parseInt(img.style.width, 10) || undefined,
        heightPx: parseInt(img.style.height, 10) || undefined,
      };
    }
    if (content.classList.contains('b-signoff')) {
      const sigs = content.querySelectorAll('.sig');
      const readSig = (sigEl) => {
        if (!sigEl) return { name: '', caption: '' };
        const nameEl = sigEl.querySelector('.name');
        const img = nameEl?.querySelector('img');
        return {
          name: img ? '' : (nameEl?.textContent.trim() || ''),
          caption: sigEl.querySelector('.caption')?.textContent || '',
          imageSrc: img ? img.src : undefined,
        };
      };
      return { type: 'signoff', left: readSig(sigs[0]), right: readSig(sigs[1]) };
    }
    if (content.classList.contains('cert-body')) {
      return {
        type: 'certbody',
        eyebrow: content.querySelector('.eyebrow')?.textContent || '',
        name: content.querySelector('.name')?.textContent || '',
        desc: content.querySelector('.desc')?.textContent || '',
      };
    }
    if (content.classList.contains('b-checklist')) {
      return { type: 'checklist', items: Array.from(content.querySelectorAll('li')).map((li) => li.textContent) };
    }
    if (content.classList.contains('b-list')) {
      return { type: 'list', ordered: tag === 'OL', items: Array.from(content.querySelectorAll('li')).map((li) => li.textContent) };
    }
    if (content.classList.contains('b-quote')) return { type: 'quote', text: content.textContent };
    if (content.classList.contains('b-spacer')) return { type: 'spacer' };
    return null;
  }

  function serializeDocument() {
    const ids = Array.from(document.querySelectorAll('.page')).map((p) => p.dataset.pageId);
    return {
      pages: ids.map((id) => {
        const page = document.querySelector(`.page[data-page-id="${id}"]`);
        const pairId = pagePairMap.get(id) || 'dark-slash';
        const headerSlot = page.querySelector('.headerSlot');
        const se = headerSlot.querySelector('.se-main-h');
        const h2 = headerSlot.querySelector('.big-type h2');
        const title = (se ? se.textContent : h2 ? h2.textContent : '').trim();
        const blocks = Array.from(page.querySelectorAll('.bodyBlocks > .block-wrap')).map(serializeBlock).filter(Boolean);
        return { name: pageNameMap.get(id) || id, pairId, title, blocks };
      }),
    };
  }

  function buildBlockFromJSON(b) {
    switch (b.type) {
      case 'heading': return makeHeading(b.text);
      case 'paragraph': return makeParagraph(b.text);
      case 'divider': return makeDivider();
      case 'callout': return makeCallout(b.html);
      case 'twocol': return makeTwoCol(b);
      case 'table': {
        const rowsCount = (b.rows || []).length || 1;
        const colsCount = (b.headers || []).length || 1;
        const block = makeTable(rowsCount, colsCount, b.headers);
        const table = block.children[1].querySelector('table');
        (b.rows || []).forEach((row, ri) => {
          row.forEach((cell, ci) => {
            if (table.rows[ri + 1] && table.rows[ri + 1].cells[ci]) table.rows[ri + 1].cells[ci].textContent = cell;
          });
        });
        return block;
      }
      case 'totals': {
        const block = makeTotals();
        const content = block.children[1];
        const box = content.querySelector('.box');
        const linesHost = box.children[0];
        linesHost.innerHTML = '';
        (b.lines || []).forEach((line) => {
          const div = document.createElement('div'); div.className = 'line';
          div.innerHTML = `<span class="k" contenteditable="true">${line.k}</span><span class="v" contenteditable="true">${line.v}</span>`;
          linesHost.appendChild(div);
        });
        box.querySelector('.grand .label').textContent = b.grandLabel || 'Total Due';
        box.querySelector('.grand .amount').textContent = b.grandAmount || 'RWF 0';
        return block;
      }
      case 'image': {
        const block = makeImage();
        if (b.src) {
          const content = block.children[1];
          const box = document.createElement('div'); box.className = 'img-box';
          const img = document.createElement('img'); img.src = b.src; img.style.width = (b.widthPx || 320) + 'px';
          if (b.heightPx) img.style.height = b.heightPx + 'px';
          box.appendChild(img);
          content.innerHTML = ''; content.appendChild(box);
        }
        return block;
      }
      case 'signoff': {
        const block = makeSignoff({ leftName: b.left?.name, leftCaption: b.left?.caption, rightCaption: b.right?.caption });
        const content = block.children[1];
        const names = content.querySelectorAll('.sig .name');
        if (b.left?.imageSrc) names[0].innerHTML = `<img class="sig-image" src="${b.left.imageSrc}" alt="Signature">`;
        if (b.right?.imageSrc) names[1].innerHTML = `<img class="sig-image" src="${b.right.imageSrc}" alt="Signature">`;
        return block;
      }
      case 'certbody': return makeCertBody(b);
      case 'list': {
        const block = makeList(!!b.ordered);
        block.children[1].innerHTML = (b.items || []).map((i) => `<li>${i}</li>`).join('');
        return block;
      }
      case 'checklist': {
        const block = makeChecklist();
        block.children[1].innerHTML = (b.items || []).map((i) => `<li>${i}</li>`).join('');
        return block;
      }
      case 'quote': return makeQuote(b.text);
      case 'spacer': return makeSpacer();
      default: return null;
    }
  }

  function loadDocumentData(data) {
    clearSelection();
    document.querySelectorAll('.page').forEach((p) => p.remove());
    pagePairMap.clear(); pageNameMap.clear(); pageHistories.clear();
    pageSeq = 0;
    let firstId = null;

    (data?.pages || []).forEach((p, idx) => {
      pageSeq += 1;
      const pageId = 'p' + pageSeq;
      const page = createPageElement(pageId);
      document.getElementById('pagesWrap').appendChild(page);
      pagePairMap.set(pageId, p.pairId || 'dark-slash');
      pageNameMap.set(pageId, p.name || ('Page ' + pageSeq));
      pageHistories.set(pageId, { undo: [], redo: [] });
      const container = page.querySelector('.bodyBlocks');
      (p.blocks || []).forEach((bj) => { const node = buildBlockFromJSON(bj); if (node) container.appendChild(node); });
      if (idx === 0) firstId = pageId;
    });

    if (!document.querySelector('.page')) { addPage('dark-slash'); firstId = activePageId; }
    renderAllPageChrome();
    switchToPage(firstId);

    (data?.pages || []).forEach((p, idx) => {
      if (!p.title) return;
      const pageEl = document.querySelector(`.page[data-page-id="p${idx + 1}"]`);
      if (!pageEl) return;
      const se = pageEl.querySelector('.headerSlot .se-main-h');
      const h2 = pageEl.querySelector('.headerSlot .big-type h2');
      if (se) se.textContent = p.title;
      else if (h2) h2.textContent = p.title;
    });
  }

  /* ════════════════════════ SAVE / LOAD / DOWNLOAD / EMAIL (real backend) ════════════════════════ */
  let currentDocumentId = window.__docStudioInitialDocumentId || null;
  let currentDocumentName = window.__docStudioInitialDocumentName || 'Untitled Document';

  /* ───────── Local draft persistence (survives a refresh) + dirty tracking + auto-save ───────── */
  let isDirty = false;
  let isSaving = false;
  let draftSaveTimer = null;
  let autoSaveTimer = null;
  let autoSaveEnabled = localStorage.getItem('docStudioAutoSaveEnabled') !== '0';

  function draftKey() { return `docStudioDraft:${currentDocumentId || 'new'}`; }

  function updateSaveStatusUI() {
    const el = document.getElementById('saveStatus');
    if (!el) return;
    if (isSaving) { el.textContent = 'Saving…'; el.className = 'save-status saving'; }
    else if (isDirty) { el.textContent = 'Unsaved changes'; el.className = 'save-status dirty'; }
    else { el.textContent = 'All changes saved'; el.className = 'save-status'; }
  }

  function markDirty() {
    isDirty = true;
    updateSaveStatusUI();
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(saveDraftToLocalStorage, 1200);
  }

  function saveDraftToLocalStorage() {
    try {
      localStorage.setItem(draftKey(), JSON.stringify({
        data: serializeDocument(), name: currentDocumentName, savedAt: Date.now(),
      }));
    } catch { /* storage full / unavailable — not critical */ }
  }

  function clearDraft(key) {
    try { localStorage.removeItem(key || draftKey()); } catch { /* ignore */ }
  }

  function tryRestoreDraft() {
    try {
      const raw = localStorage.getItem(draftKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.data || !parsed.data.pages || !parsed.data.pages.length) return null;
      return parsed;
    } catch { return null; }
  }

  async function runAutoSave() {
    if (!autoSaveEnabled || !isDirty || isSaving) return;
    isSaving = true;
    updateSaveStatusUI();
    try {
      const data = serializeDocument();
      if (currentDocumentId) {
        await window.__docStudioApi.updateDocument(currentDocumentId, { name: currentDocumentName, data });
      } else {
        const oldKey = draftKey();
        const created = await window.__docStudioApi.createDocument({ name: currentDocumentName, data });
        currentDocumentId = created.id;
        clearDraft(oldKey);
      }
      isDirty = false;
      clearDraft();
    } catch (err) {
      console.error('Auto-save failed:', err);
    } finally {
      isSaving = false;
      updateSaveStatusUI();
    }
  }
  autoSaveTimer = setInterval(runAutoSave, 20000);

  const autoSaveToggleEl = document.getElementById('autoSaveToggle');
  if (autoSaveToggleEl) {
    autoSaveToggleEl.checked = autoSaveEnabled;
    autoSaveToggleEl.addEventListener('change', (e) => {
      autoSaveEnabled = e.target.checked;
      localStorage.setItem('docStudioAutoSaveEnabled', autoSaveEnabled ? '1' : '0');
    });
  }

  function showToast(type, msg) {
    const el = document.getElementById('dsToast');
    if (!el) { alert(msg); return; }
    el.textContent = msg;
    el.className = `ds-toast show ${type}`;
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.className = 'ds-toast'; }, 3500);
  }

  async function downloadCurrentPdf() {
    const btn = document.getElementById('downloadBtn');
    btn.disabled = true; const original = btn.textContent; btn.textContent = 'Generating…';
    try {
      const data = serializeDocument();
      const blob = await window.__docStudioApi.renderPreviewPdf(currentDocumentName, data);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `${currentDocumentName.replace(/[^a-z0-9]+/gi, '-')}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to generate PDF: ' + (err.message || 'unknown error'));
    } finally {
      btn.disabled = false; btn.textContent = original;
    }
  }
  document.getElementById('downloadBtn').addEventListener('click', downloadCurrentPdf);

  async function saveCurrentDocument() {
    const name = prompt('Document name:', currentDocumentName);
    if (name === null) return;
    currentDocumentName = name.trim() || currentDocumentName;
    const data = serializeDocument();
    isSaving = true; updateSaveStatusUI();
    try {
      if (currentDocumentId) {
        await window.__docStudioApi.updateDocument(currentDocumentId, { name: currentDocumentName, data });
      } else {
        const oldKey = draftKey();
        const created = await window.__docStudioApi.createDocument({ name: currentDocumentName, data });
        currentDocumentId = created.id;
        clearDraft(oldKey);
      }
      isDirty = false;
      clearDraft();
      showToast('success', 'Saved ✓');
      setTimeout(() => { window.__docStudioNavigateToList && window.__docStudioNavigateToList(); }, 700);
    } catch (err) {
      showToast('error', err.message || 'Failed to save document');
    } finally {
      isSaving = false; updateSaveStatusUI();
    }
  }
  document.getElementById('saveBtn').addEventListener('click', saveCurrentDocument);

  document.getElementById('saveTemplateBtn').addEventListener('click', async () => {
    const name = prompt('Template name:', currentDocumentName);
    if (!name || !name.trim()) return;
    try {
      await window.__docStudioApi.createTemplate({ name: name.trim(), category: 'custom', data: serializeDocument() });
      showToast('success', 'Saved as template ✓');
      await loadCustomTemplatesIntoGallery();
    } catch (err) {
      showToast('error', err.message || 'Failed to save template');
    }
  });

  document.getElementById('sendEmailBtn').addEventListener('click', () => {
    document.getElementById('emailToInput').value = '';
    document.getElementById('emailSubjectInput').value = `${currentDocumentName} from Abytech Hub`;
    document.getElementById('emailMessageInput').value = 'Please find the attached document.';
    document.getElementById('emailModalOverlay').classList.add('show');
  });
  document.getElementById('emailCancelBtn').addEventListener('click', () => {
    document.getElementById('emailModalOverlay').classList.remove('show');
  });
  document.getElementById('emailSendBtn').addEventListener('click', async () => {
    const to = document.getElementById('emailToInput').value.trim();
    if (!to) { showToast('error', 'Enter a recipient email'); return; }
    const btn = document.getElementById('emailSendBtn');
    btn.disabled = true; const original = btn.textContent; btn.textContent = 'Sending…';
    try {
      if (!currentDocumentId) {
        const oldKey = draftKey();
        const created = await window.__docStudioApi.createDocument({ name: currentDocumentName, data: serializeDocument() });
        currentDocumentId = created.id;
        clearDraft(oldKey);
      } else {
        await window.__docStudioApi.updateDocument(currentDocumentId, { name: currentDocumentName, data: serializeDocument() });
      }
      isDirty = false; clearDraft(); updateSaveStatusUI();
      await window.__docStudioApi.sendEmail(currentDocumentId, {
        to,
        subject: document.getElementById('emailSubjectInput').value.trim(),
        message: document.getElementById('emailMessageInput').value.trim(),
      });
      document.getElementById('emailModalOverlay').classList.remove('show');
      showToast('success', `Sent to ${to} ✓`);
    } catch (err) {
      showToast('error', err.message || 'Failed to send email');
    } finally {
      btn.disabled = false; btn.textContent = original;
    }
  });

  async function loadCustomTemplatesIntoGallery() {
    const host = document.getElementById('customTemplateGallery');
    if (!host) return;
    try {
      const templates = await window.__docStudioApi.getTemplates();
      const custom = templates.filter((t) => !t.isPredefined);
      if (!custom.length) { host.innerHTML = ''; return; }
      host.innerHTML = `<p class="hint" style="padding-left:0;">My Templates</p>` + custom.map((t) => `
        <div class="gallery-card" data-custom-tpl="${t.id}" style="position:relative;">
          <button type="button" class="tpl-delete-btn" data-delete-tpl="${t.id}" title="Delete template">✕</button>
          <div class="thumb" style="background:linear-gradient(120deg,#0e1a24,#1a2c3d);">${t.name}</div>
          <div class="name">${t.name}</div>
          <div class="desc">Saved template</div>
        </div>
      `).join('');
      host.querySelectorAll('[data-custom-tpl]').forEach((el) => {
        el.addEventListener('click', async () => {
          const full = await window.__docStudioApi.getTemplate(el.dataset.customTpl);
          loadDocumentData(full.data);
          currentDocumentId = null;
          currentDocumentName = full.name;
        });
      });
      host.querySelectorAll('[data-delete-tpl]').forEach((btn) => {
        btn.addEventListener('click', async (e) => {
          e.stopPropagation();
          if (!confirm('Delete this template? This cannot be undone.')) return;
          try {
            await window.__docStudioApi.deleteTemplate(btn.dataset.deleteTpl);
            showToast('success', 'Template deleted ✓');
            await loadCustomTemplatesIntoGallery();
          } catch (err) {
            showToast('error', err.message || 'Failed to delete template');
          }
        });
      });
    } catch {
      host.innerHTML = '';
    }
  }

  /* ════════════════════════ INIT ════════════════════════ */
  renderTemplateGallery();
  renderInsertGrid();
  addPage('dark-slash');

  const restoredDraft = tryRestoreDraft();
  if (restoredDraft) {
    loadDocumentData(restoredDraft.data);
    if (restoredDraft.name) currentDocumentName = restoredDraft.name;
    showToast('success', 'Restored your unsaved draft');
  } else if (window.__docStudioInitialData) {
    loadDocumentData(window.__docStudioInitialData);
  } else if (window.__docStudioStartTemplateId) {
    loadTemplate(window.__docStudioStartTemplateId, { skipHistory: true });
  }
  // else: blank document chosen on the start screen — keep the default empty page.
  isDirty = false;
  updateSaveStatusUI();
  pageHistories.get(activePageId).undo.length = 0;
  updateUndoRedoButtons();

  document.getElementById('fitBtn').addEventListener('click', () => {
    const p = activePageEl(); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  loadCustomTemplatesIntoGallery();

  /* ════════════════════════ CLEANUP (returned to React) ════════════════════════ */
  return function cleanupDocumentStudio() {
    clearInterval(autoSaveTimer);
    clearTimeout(draftSaveTimer);
    document.removeEventListener('selectionchange', onSelectionChange);
    document.removeEventListener('keydown', onGlobalKeydown);
    document.removeEventListener('click', onDocumentClickClosePopovers);
    document.removeEventListener('mousedown', onDocumentMousedownClearSelection);
    document.removeEventListener('keydown', onEscapeClearSelection);
    if (signatureWindowMouseUpHandler) window.removeEventListener('mouseup', signatureWindowMouseUpHandler);
    const sigOverlay = document.getElementById('sigModalOverlay');
    if (sigOverlay) sigOverlay.remove();
    removeHoverPreview();
    textEditTimers.forEach((t) => clearTimeout(t));
    textEditTimers.clear();
    textEditSnapshots.clear();
  };
}
