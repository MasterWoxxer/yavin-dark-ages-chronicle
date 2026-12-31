const fs = require('fs');
const path = require('path');
const { esc, paragraphs, section, day, iso, read, send } = require('./_lib');
const page = fs.readFileSync(path.join(__dirname, '_piece.html'), 'utf8');
const fill = (head, mast, body) => page.replace('<!--HEAD-->', () => head).replace('<!--MAST-->', () => mast).replace('<!--BODY-->', () => body);
const note = (title, text) => fill(`<title>${title}</title>`, `  <h1>${title}</h1>`, `<section><p>${text}</p></section>`);

const tagLink = (key, tag) => `<a href="/?${key}=${encodeURIComponent(tag)}#publications">${esc(tag)}</a>`;

module.exports = async (req, res) => {
  const slug = String(req.query.slug || '').replace(/\.html$/, '');
  try {
    const [i] = /^[a-z0-9-]+$/.test(slug)
      ? await read(`submissions?journal=eq.chronicle&status=eq.approved&slug=eq.${slug}&select=*,submission_links(label,url,position)`.replace('*', 'title,abstract,plain_summary,submitter_name,field_name,fields,issues,discovery_note,field_implication,claimed_confidence,remaining_ignorance,institutions,downstream,recommendation,corrections,decided_at'))
      : [];
    if (!i) return send(res, 404, note('No such piece', 'This piece does not exist, or it is no longer published.'));
    const links = i.submission_links.sort((a, b) => a.position - b.position);
    const head = `<title>${esc(i.title)}</title>
<meta name="description" content="${esc(i.plain_summary || i.abstract)}">
<link rel="canonical" href="https://yavin-dark-ages-chronicle.vercel.app/pieces/${slug}.html">
<meta name="citation_title" content="${esc(i.title)}">
<meta name="citation_author" content="${esc(i.submitter_name || 'Yavin Institute')}">
<meta name="citation_journal_title" content="The Dark Ages Chronicle">
<meta name="citation_publication_date" content="${iso(i.decided_at).replace(/-/g, '/')}">`;
    const mast = `  ${i.field_name ? `<div class="kicker">${esc(i.field_name)}</div>\n  ` : ''}<h1>${esc(i.title)}</h1>
  <p class="sub">${i.submitter_name ? `${esc(i.submitter_name)} · ` : ''}<time datetime="${iso(i.decided_at)}">${day(i.decided_at)}</time></p>${i.fields.length + i.issues.length ? `
  <p class="tags">${[...i.fields.map((t) => tagLink('field', t)), ...i.issues.map((t) => tagLink('issue', t))].join(' · ')}</p>` : ''}`;
    const body = `${i.plain_summary ? `
  <section>
    <h2>In plain words</h2>
    <p class="lead">${esc(i.plain_summary)}</p>
  </section>
  <section>
    <h2>Technical summary</h2>
    ${paragraphs(i.abstract)}
  </section>` : `
  <p class="lead">${esc(i.abstract)}</p>`}
  <section>
    <h2>Sources</h2>
    <ul class="sources">
${links.map((l) => `        <li><a href="${esc(l.url)}">${esc(l.label)}</a><span>${esc(l.url)}</span></li>`).join('\n')}
    </ul>
  </section>${section('Where it was found', i.discovery_note)}${section('What it means for the field', i.field_implication)}${section('Claimed confidence', i.claimed_confidence)}${section('What remains unknown', i.remaining_ignorance)}${section('Institutions', i.institutions)}${section('Downstream consequences', i.downstream)}${section('What should be studied or falsified', i.recommendation)}${section('Corrections', i.corrections || 'No corrections.')}`;
    send(res, 200, fill(head, mast, body));
  } catch (error) {
    console.error(error);
    send(res, 503, note('Not available just now', 'The Chronicle could not be loaded. Please try again in a few minutes.'));
  }
};
