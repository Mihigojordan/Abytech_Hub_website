// Lightweight display metadata for Document Studio's templates and header/footer
// themes — used by the "Start a new document" gallery, which renders simple
// CSS mockups and must not depend on the full editor engine being mounted.
// The engine (DocumentStudioPage.jsx -> mountDocumentStudio) keeps its own
// copy alongside the actual block-building functions.

export const THEME_META = [
  { id: 'dark-slash', name: 'Dark Slash', swatch: 'linear-gradient(120deg,#0e1a24,#17283a)' },
  { id: 'teal-gradient', name: 'Teal Gradient', swatch: 'linear-gradient(135deg,#1a5c78,#0e1a24)' },
  { id: 'cream-soft', name: 'Cream Soft', swatch: 'linear-gradient(135deg,#f5efe6,#ede5da)' },
  { id: 'minimal-line', name: 'Minimal Line', swatch: '#ffffff' },
  { id: 'bold-stripe', name: 'Bold Stripe', swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)' },
  { id: 'radar-ring', name: 'Radar Ring', swatch: 'radial-gradient(circle at 80% 50%, rgba(232,98,26,.35), #0a1420 60%)' },
  { id: 'blueprint-grid', name: 'Blueprint Grid', swatch: 'linear-gradient(#0a1420,#0a1420), repeating-linear-gradient(90deg, rgba(26,92,120,.5) 0 1px, transparent 1px 20px)' },
  { id: 'serif-elegance', name: 'Serif Elegance', swatch: 'linear-gradient(90deg,#0d3040 45%,#f5efe6 45%)' },
];

export const TEMPLATE_META = [
  { id: 'invoice', name: 'Invoice', pair: 'dark-slash', desc: 'Billed-to parties, itemized table, totals, sign-off.',
    swatch: 'linear-gradient(120deg,#0e1a24,#17283a)' },
  { id: 'receipt', name: 'Receipt', pair: 'cream-soft', desc: 'Payment confirmation with amount paid and reference.',
    swatch: 'linear-gradient(135deg,#f5efe6,#ede5da)' },
  { id: 'proposal', name: 'Proposal', pair: 'bold-stripe', desc: 'Scope note, phased delivery table, sign-off.',
    swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)' },
  { id: 'letter', name: 'Formal Letter', pair: 'minimal-line', desc: 'Authorization / business letter — plain, formal tone.',
    swatch: '#ffffff' },
  { id: 'certificate', name: 'Certificate', pair: 'teal-gradient', desc: 'Centered award/completion layout.',
    swatch: 'linear-gradient(135deg,#1a5c78,#0e1a24)' },
  { id: 'quote', name: 'Quote / Estimate', pair: 'radar-ring', desc: 'Estimated cost breakdown with a validity window.',
    swatch: 'radial-gradient(circle at 80% 50%, rgba(232,98,26,.35), #0a1420 60%)' },
  { id: 'reminder', name: 'Payment Reminder', pair: 'bold-stripe', desc: 'Overdue-balance notice with a clear call to action.',
    swatch: 'linear-gradient(120deg,#0e1a24,#1a2c3d)' },
  { id: 'offer', name: 'Offer Letter', pair: 'serif-elegance', desc: 'Internship / job offer — warm, editorial tone.',
    swatch: 'linear-gradient(90deg,#0d3040 45%,#f5efe6 45%)' },
  { id: 'report', name: 'Monthly Report', pair: 'blueprint-grid', desc: 'Metrics table with a highlighted callout.',
    swatch: 'linear-gradient(#0a1420,#0a1420), repeating-linear-gradient(90deg, rgba(26,92,120,.5) 0 1px, transparent 1px 20px)' },
  { id: 'agreement', name: 'Service Agreement', pair: 'minimal-line', desc: 'Scope, term and payment terms — plain legal tone.',
    swatch: '#ffffff' },
];
