const fs = require('fs');
const path = require('path');
const { esc, day, read, send } = require('./_lib');
const page = fs.readFileSync(path.join(__dirname, '_front.html'), 'utf8');

module.exports = async (req, res) => {
  try {
    const items = await read('submissions?journal=eq.chronicle&status=eq.approved&select=slug,title,abstract,field_name,decided_at&order=decided_at.desc');
    const list = items.map((i) => `      <li>
        <p class="piece-meta">${esc([day(i.decided_at), i.field_name].filter(Boolean).join(' · '))}</p>
        <h3><a href="/pieces/${esc(i.slug)}.html">${esc(i.title)}</a></h3>
        <p>${esc(i.abstract)}</p>
      </li>`).join('\n');
    send(res, 200, page.replace('<!--PIECES-->', () => list));
  } catch (error) {
    console.error(error);
    send(res, 503, page.replace('<!--PIECES-->', '<li><p>The publications could not be loaded just now. Please try again in a few minutes.</p></li>'));
  }
};
