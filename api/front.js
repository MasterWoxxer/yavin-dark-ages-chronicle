const fs = require('fs');
const path = require('path');
const { esc, day, read, send } = require('./_lib');
const page = fs.readFileSync(path.join(__dirname, '_front.html'), 'utf8');
const fill = (pinned, index, showing, list) => page.replace('<!--PINNED-->', () => pinned)
  .replace('<!--INDEX-->', () => index).replace('<!--SHOWING-->', () => showing).replace('<!--PIECES-->', () => list);

const link = (field, issue) => {
  const query = [field && `field=${encodeURIComponent(field)}`, issue && `issue=${encodeURIComponent(issue)}`].filter(Boolean).join('&');
  return esc(`/${query ? `?${query}` : ''}#publications`);
};

// Tags with the most pieces first; the catch-all tags stay at the bottom.
function count(items, key) {
  const totals = new Map();
  for (const item of items) for (const tag of item[key]) totals.set(tag, (totals.get(tag) || 0) + 1);
  const last = (tag) => (tag.startsWith('Other') ? 1 : 0);
  return [...totals].sort((a, b) => last(a[0]) - last(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0]));
}

const group = (title, rows, chosen, href) => (rows.length === 0 ? '' : `
    <h3>${title}</h3>
    <ul>
${rows.map(([tag, n]) => `      <li><a href="${href(tag === chosen ? '' : tag)}"${tag === chosen ? ' aria-current="true"' : ''}>${esc(tag)} <span>${n}</span></a></li>`).join('\n')}
    </ul>`);

module.exports = async (req, res) => {
  const one = (value) => String((Array.isArray(value) ? value[0] : value) || '').slice(0, 80);
  const field = one(req.query.field);
  const issue = one(req.query.issue);
  try {
    const items = await read('submissions?journal=eq.chronicle&status=eq.approved&select=slug,title,abstract,plain_summary,pinned,field_name,fields,issues,decided_at&order=decided_at.desc');
    const inField = items.filter((i) => !field || i.fields.includes(field));
    const inIssue = items.filter((i) => !issue || i.issues.includes(issue));
    const shown = inField.filter((i) => inIssue.includes(i));
    // Each list counts what a click would show, given the choice made in the other list.
    const index = `<details class="index" id="index">
    <summary>Index</summary>
    <ul><li><a href="/#publications"${field || issue ? '' : ' aria-current="true"'}>All pieces <span>${items.length}</span></a></li></ul>${group('Field', count(inIssue, 'fields'), field, (tag) => link(tag, issue))}${group('What went wrong', count(inField, 'issues'), issue, (tag) => link(field, tag))}
</details>
<script>if (matchMedia('(min-width: 1000px)').matches) document.getElementById('index').open = true;</script>`;
    const top = items.find((i) => i.pinned);
    const pinned = top ? `<aside class="pinned" aria-label="Pinned">
    <p class="pinned-label">Pinned</p>
    <h2><a href="/pieces/${esc(top.slug)}.html">${esc(top.title)}</a></h2>
    <p class="pinned-text">${esc(top.plain_summary || top.abstract)}</p>
    <p><a href="/pieces/${esc(top.slug)}.html">Read it</a></p>
</aside>` : '';
    const showing = field || issue
      ? `    <p class="showing">Showing ${shown.length} of ${items.length}: <b>${esc([field, issue].filter(Boolean).join(' · '))}</b>. <a href="/#publications">Show all</a></p>`
      : '';
    const list = shown.map((i) => `      <li>
        <p class="piece-meta">${esc([day(i.decided_at), i.field_name].filter(Boolean).join(' · '))}</p>
        <h3><a href="/pieces/${esc(i.slug)}.html">${esc(i.title)}</a></h3>
        <p>${esc(i.abstract)}</p>
      </li>`).join('\n');
    send(res, 200, fill(pinned, index, showing, list));
  } catch (error) {
    console.error(error);
    send(res, 503, fill('', '', '', '<li><p>The publications could not be loaded just now. Please try again in a few minutes.</p></li>'));
  }
};
