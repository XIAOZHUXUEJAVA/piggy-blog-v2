/**
 * These constructs are supported by the published MDX renderer, but a generic
 * Tiptap schema cannot round-trip them without a dedicated extension.
 */
export function hasUnsupportedVisualSyntax(source) {
  const prose = source.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1\s*$/gm, '');
  return /(^|\n)\s*>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(prose)
    || /<\/?[A-Za-z][^>]*>/.test(prose)
    || /\$\$?[\s\S]*?\$\$?/.test(prose);
}
