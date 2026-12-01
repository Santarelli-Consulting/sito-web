// Genera il contenuto leggibile dai motori di ricerca e dalle AI dentro index.html
// partendo da data.jsx, così servizi e FAQ restano allineati. Uso: node scripts/genera-seo.js
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('data.jsx', 'utf8');
const ctx = { window: {} }; vm.runInNewContext(src.replace(/^const /gm, 'var ') + '\nthis.out={SERVIZI_HOME,FAQ_SERVIZI,FAQ_GENERAL,CONTACTS};', ctx);
const { SERVIZI_HOME, FAQ_SERVIZI, FAQ_GENERAL, CONTACTS } = ctx.out;
const faq = FAQ_SERVIZI.concat(FAQ_GENERAL);
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ld = [
  {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': 'https://www.santarelliconsulting.it/#studio',
    name: 'Santarelli Consulting', url: 'https://www.santarelliconsulting.it/',
    description: 'Sicurezza sul lavoro, formazione dei lavoratori, BLSD, primo soccorso, DVR, antincendio, planimetrie di emergenza e RSPP esterno per aziende e attività.',
    founder: { '@type': 'Person', name: 'Sara Santarelli', jobTitle: 'RSPP e formatrice sulla sicurezza' },
    address: { '@type': 'PostalAddress', addressLocality: 'Cassina de’ Pecchi', addressRegion: 'MI', addressCountry: 'IT' },
    areaServed: ['Lombardia', 'Lazio', 'Abruzzo', 'Italia'],
    email: CONTACTS.email, telephone: '+393881260689', vatID: CONTACTS.piva,
    knowsAbout: ['Sicurezza sul lavoro', 'D.Lgs. 81/2008', 'Formazione dei lavoratori', 'BLSD', 'Primo soccorso', 'DVR', 'Antincendio', 'RSPP'],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Servizi', itemListElement: SERVIZI_HOME.map(v => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: v.titolo, description: v.cosa, audience: { '@type': 'Audience', audienceType: v.per } } })) },
  },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
];

const html = `<main data-statico="seo">
<h1>Santarelli Consulting: sicurezza sul lavoro, formazione e assistenza tecnica</h1>
<p>Sara Santarelli, RSPP e formatrice, affianca aziende, attività commerciali ed enti a Cassina de’ Pecchi (Milano) e in tutta Italia.</p>
<h2>Servizi</h2>
<ul>${SERVIZI_HOME.map(v => `<li><strong>${esc(v.titolo)}</strong>: ${esc(v.cosa)} Per chi: ${esc(v.per)}.</li>`).join('')}</ul>
<p><a href="/check-obblighi/">Check obblighi gratuito</a></p>
<h2>Domande frequenti</h2>
${faq.map(f => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('\n')}
<h2>Contatti</h2>
<p>Telefono <a href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a> · <a href="mailto:${CONTACTS.email}">${CONTACTS.email}</a></p>
</main>`;

let idx = fs.readFileSync('index.html', 'utf8');
idx = idx.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, '');
idx = idx.replace(/\s*<script type="application\/ld\+json" data-gen>[\s\S]*?<\/script>/g, '');
idx = idx.replace('<link rel="stylesheet" href="styles.css" />', ld.map(o => `<script type="application/ld+json" data-gen>${JSON.stringify(o)}</script>`).join('\n  ') + '\n\n  <link rel="stylesheet" href="styles.css" />');
idx = idx.replace(/<div id="root">[\s\S]*?<\/div>\n/, `<div id="root">${html}</div>\n`);
fs.writeFileSync('index.html', idx);
console.log('ok', faq.length, 'FAQ,', SERVIZI_HOME.length, 'servizi');
