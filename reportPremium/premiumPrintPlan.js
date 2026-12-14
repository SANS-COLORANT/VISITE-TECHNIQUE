/**
 * Batch landscape appendices without changing their individual page starts.
 * Only the first appendix has a TOC destination; later fragments can share a
 * print job without estimating a title's page or requiring PDF annotations.
 */
export const PREMIUM_APPENDIX_LIMITS = Object.freeze({ fragments: 6, rows: 360, htmlChars: 512 * 1024 });

export function regrouperAnnexesPremium(fragments = []) {
  const result = [];
  let pending = null;
  const finish = () => { if (pending) result.push(pending); pending = null; };
  for (const fragment of fragments) {
    if (fragment.type !== 'annexe') { finish(); result.push(fragment); continue; }
    const rows = [...String(fragment.html || '').matchAll(/<tr(?:\s|>)/g)].length;
    const chars = String(fragment.html || '').length;
    if (pending && (fragment.cle || pending.sourceFragments >= PREMIUM_APPENDIX_LIMITS.fragments
        || pending.rows + rows > PREMIUM_APPENDIX_LIMITS.rows
        || pending.html.length + chars > PREMIUM_APPENDIX_LIMITS.htmlChars)) finish();
    if (!pending) pending = { ...fragment, rows, sourceFragments: 1 };
    else {
      // The former job started on a new sheet. Preserve exactly that boundary,
      // including its title, site/local identity and original table markup.
      pending.html += '<div style="break-before:page;page-break-before:always">' + fragment.html + '</div>';
      pending.rows += rows;
      pending.sourceFragments++;
    }
  }
  finish();
  return result;
}
