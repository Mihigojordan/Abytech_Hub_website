// Canonical, serializable shape for a Document Studio document. The frontend
// editor reads/writes this exact structure (converting its live DOM blocks
// to/from JSON); the backend renders the same structure to a PDF. Keeping
// one shared shape means a document can always be re-opened and re-edited
// after being saved, downloaded or emailed.

export type ThemePairId =
  | 'dark-slash'
  | 'teal-gradient'
  | 'cream-soft'
  | 'minimal-line'
  | 'bold-stripe'
  | 'radar-ring'
  | 'blueprint-grid'
  | 'serif-elegance';

export interface DocBlockHeading { type: 'heading'; text: string }
export interface DocBlockParagraph { type: 'paragraph'; text: string }
export interface DocBlockDivider { type: 'divider' }
export interface DocBlockCallout { type: 'callout'; html: string }
export interface DocBlockTwoCol {
  type: 'twocol';
  leftEyebrow: string; leftName: string; leftDetail: string;
  rightEyebrow: string; rightName: string; rightDetail: string;
}
export interface DocBlockTable { type: 'table'; headers: string[]; rows: string[][] }
export interface DocBlockTotals {
  type: 'totals';
  lines: { k: string; v: string }[];
  grandLabel: string;
  grandAmount: string;
}
export interface DocBlockImage { type: 'image'; src: string; widthPx?: number; heightPx?: number }
export interface DocBlockSignoff {
  type: 'signoff';
  left: { name: string; caption: string; imageSrc?: string };
  right: { name: string; caption: string; imageSrc?: string };
}
export interface DocBlockCertBody { type: 'certbody'; eyebrow: string; name: string; desc: string }
export interface DocBlockList { type: 'list'; ordered: boolean; items: string[] }
export interface DocBlockChecklist { type: 'checklist'; items: string[] }
export interface DocBlockQuote { type: 'quote'; text: string }
export interface DocBlockSpacer { type: 'spacer' }

export type DocBlock =
  | DocBlockHeading
  | DocBlockParagraph
  | DocBlockDivider
  | DocBlockCallout
  | DocBlockTwoCol
  | DocBlockTable
  | DocBlockTotals
  | DocBlockImage
  | DocBlockSignoff
  | DocBlockCertBody
  | DocBlockList
  | DocBlockChecklist
  | DocBlockQuote
  | DocBlockSpacer;

export interface DocPage {
  name: string;
  pairId: ThemePairId;
  title?: string; // the big header title text (e.g. "Invoice") shown when this page's header is "full"
  blocks: DocBlock[];
}

export interface DocStudioData {
  pages: DocPage[];
}
