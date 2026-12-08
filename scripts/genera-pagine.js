// Crea una pagina HTML vera per ogni indirizzo interno della sitemap (chi-siamo, sicurezza/dvr, ...).
// Perché: il sito è una "single page app" e GitHub Pages risponde 404 agli indirizzi interni aperti
// direttamente (anche da Google). Con un file per indirizzo la risposta diventa 200.
// Ogni pagina contiene il testo vero (servizi e domande frequenti) già nell'HTML, così Google e le AI
// lo leggono senza eseguire il sito. Uso: node scripts/genera-pagine.js (lo lancia anche npm run deploy).
const fs = require('fs'), path = require('path'), vm = require('vm');

const DOMINIO = 'https://consultingsantarelli.it';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Dati veri dal sito (stessa fonte di genera-seo.js).
const src = fs.readFileSync('data.jsx', 'utf8');
const ctx = { window: {} };
vm.runInNewContext(src.replace(/^const /gm, 'var ') + '\nthis.out={SERVIZI_HOME,FAQ_SERVIZI,FAQ_GENERAL,CONTACTS};', ctx);
const { SERVIZI_HOME, FAQ_SERVIZI, FAQ_GENERAL, CONTACTS } = ctx.out;
const faq = FAQ_SERVIZI.concat(FAQ_GENERAL);

const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
const indirizzi = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const rotte = indirizzi
  .map((u) => u.replace(DOMINIO, '').replace(/^\/+|\/+$/g, ''))
  .filter((r) => r && !fs.existsSync(path.join(r, 'index.html')));

const titoli = {
  'chi-siamo': 'Chi siamo',
  sicurezza: 'Sicurezza sul lavoro',
  antincendio: 'Antincendio',
  formazione: 'Formazione',
  medicina: 'Medicina del lavoro',
  certificazioni: 'Certificazioni',
  contatti: 'Contatti',
  'formazione/blsd': 'Corso BLSD',
  'sicurezza/rspp-esterno': 'RSPP esterno',
  'sicurezza/dvr': 'DVR, valutazione dei rischi',
  'sicurezza/duvri': 'DUVRI',
  'sicurezza/valutazioni-rischi': 'Valutazioni dei rischi',
  'sicurezza/piani-emergenza': 'Piani di emergenza e planimetrie',
  'sicurezza/sicurezza-cantieri': 'Sicurezza nei cantieri',
  'sicurezza/assistenza-ispezioni': 'Assistenza alle ispezioni',
  'sicurezza/eventi': 'Sicurezza per eventi',
  'sicurezza/protezione-civile': 'Protezione civile',
  'sicurezza/manuale-haccp': 'Manuale HACCP',
};
const nome = (r) => titoli[r] || r.split('/').pop().replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

// Il testo di servizio di ogni pagina: la descrizione vera del servizio, da data.jsx.
// Prima la corrispondenza esatta (es. formazione/blsd), poi quella per prefisso (es. sicurezza/dvr -> sicurezza).
const servizioPer = (r) => SERVIZI_HOME.find((s) => s.target === r) ||
  SERVIZI_HOME.find((s) => s.target && s.target.includes('/') && r.startsWith(s.target + '/'));

// Una frase d'apertura per pagina, scritta solo con i fatti già presenti nel sito.
const apertura = {
  'chi-siamo': 'Sara Santarelli è RSPP e formatrice sulla sicurezza sul lavoro. Segue le imprese con un unico referente, dall’analisi all’assistenza nel tempo.',
  sicurezza: 'Consulenza sulla sicurezza sul lavoro per imprese, attività commerciali ed enti: valutazione dei rischi, RSPP esterno e piani di emergenza.',
  formazione: 'Corsi sulla sicurezza per lavoratori, preposti e dirigenti, con primo soccorso, BLSD e defibrillatore.',
  antincendio: 'Valutazione del rischio incendio, misure di prevenzione e formazione degli addetti antincendio.',
  contatti: 'Scrivi o chiama: ti rispondiamo con una proposta chiara e il tempo necessario, senza impegno.',
};
const apriPagina = (r) => apertura[r] || apertura[r.split('/')[0]] || (servizioPer(r) ? servizioPer(r).cosa : '');

const base = fs.readFileSync('index.html', 'utf8');

for (const r of rotte) {
  const titolo = nome(r) + ' | Santarelli Consulting';
  const s = servizioPer(r);
  const corpo = [
    `<h1>${esc(nome(r))}</h1>`,
    `<p>${esc(apriPagina(r))} Santarelli Consulting opera a Cassina de’ Pecchi (MI) e in tutta Italia.</p>`,
    s ? `<h2>${esc(s.titolo)}</h2><p>${esc(s.cosa)}</p><p><strong>Per chi:</strong> ${esc(s.per)}.</p>${s.prezzo ? `<p><strong>Prezzo indicativo:</strong> ${esc(s.prezzo)} ${esc(s.formula || '')}, IVA esclusa.</p>` : ''}` : '',
    `<h2>Tutti i servizi</h2><ul>${SERVIZI_HOME.map((v) => `<li><strong>${esc(v.titolo)}</strong>: ${esc(v.cosa)}</li>`).join('')}</ul>`,
    `<h2>Domande frequenti</h2>${faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('\n')}`,
    `<h2>Come chiedere un preventivo</h2><p>Scrivi a ${CONTACTS.email} indicando il numero di persone, la sede e il periodo che ti interessa. Ti rispondiamo con una proposta chiara e il tempo necessario, senza impegno.</p>`,
    `<aside><h2>Chi scrive questa pagina</h2><p><strong>Sara Santarelli</strong>, RSPP e formatrice sulla sicurezza sul lavoro, Santarelli Consulting, Cassina de’ Pecchi (MI). Partita IVA ${esc(CONTACTS.piva || '')}.</p><p>Ultimo aggiornamento: 8 dicembre 2026. Le norme citate vanno verificate sui testi ufficiali (Gazzetta Ufficiale, Normattiva) prima di un intervento.</p></aside>`,
    `<h2>Contatti</h2><p>Telefono <a href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a> · <a href="mailto:${CONTACTS.email}">${CONTACTS.email}</a> · <a href="/check-obblighi/">Check obblighi gratuito</a></p>`,
    `<p><a href="/">Torna alla home</a></p>`,
  ].filter(Boolean).join('\n');

  let h = base;
  h = h.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n  <base href="/" />');
  h = h.replace(/<title>[\s\S]*?<\/title>/, '<title>' + titolo + '</title>');
  h = h.replace(/<link rel="canonical" href="[^"]*" \/>/, '<link rel="canonical" href="' + DOMINIO + '/' + r + '" />');
  h = h.replace(/\s*<script type="application\/ld\+json" data-gen>[\s\S]*?<\/script>/g, '');
  h = h.replace(/<div id="root">[\s\S]*?<\/main><\/div>/, '<div id="root"><main data-statico="seo">\n' + corpo + '\n</main></div>');
  const file = r + '.html';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, h);
}
console.log('Pagine create: ' + rotte.length);
