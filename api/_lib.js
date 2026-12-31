// Reads published records from the journals database. The key is the public,
// read-only one: the database itself refuses pending work and private fields.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paragraphs = (v) => String(v ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('\n    ');
const section = (title, body) => (String(body ?? '').trim() ? `\n  <section>\n    <h2>${esc(title)}</h2>\n    ${paragraphs(body)}\n  </section>` : '');
const day = (v) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(v));
const iso = (v) => new Date(v).toISOString().slice(0, 10);

async function read(query, tries = 3) {
  const res = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${query}`, {
    headers: { apikey: process.env.SUPABASE_PUBLISHABLE_KEY },
    signal: AbortSignal.timeout(8000),
  }).catch((error) => { if (tries <= 1) throw error; return null; });
  if (!res || (res.status >= 500 && tries > 1)) return read(query, tries - 1);
  if (!res.ok) throw new Error(`database ${res.status}: ${await res.text()}`);
  return res.json();
}

function send(res, status, html) {
  res.statusCode = status;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  // Edits and take-downs show within about 30 seconds.
  res.setHeader('cache-control', status === 200 ? 'public, max-age=0, s-maxage=30' : 'no-store');
  res.end(html);
}

module.exports = { esc, paragraphs, section, day, iso, read, send };
