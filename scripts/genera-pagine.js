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
  // Immagine generica già presente nel sito: nessuna persona riconoscibile.
  const immagine = r.startsWith('sicurezza') ? 'assets/sicurezza.jpg'
    : r.startsWith('formazione') ? 'assets/formazione.jpg'
    : 'assets/home-hero.jpg';
  const card = (titolo, testo) => `<div class="card" style="padding:24px"><h3>${esc(titolo)}</h3><p>${esc(testo)}</p></div>`;
  const corpo = [
    `<section class="section-sm bg-ink"><div class="container">`,
    `<div class="eyebrow">Santarelli Consulting · Cassina de’ Pecchi (MI)</div>`,
    `<h1>${esc(nome(r))}</h1>`,
    `<p class="lead">${esc(apriPagina(r))}</p>`,
    `<p><a class="btn btn-primary" href="/contatti">Chiedi un preventivo</a> <a class="btn btn-outline-light" href="/check-obblighi/">Check obblighi gratuito</a></p>`,
    `<img src="${immagine}" alt="Attività di sicurezza sul lavoro in azienda" style="width:100%;max-height:360px;object-fit:cover;border-radius:12px;margin-top:24px">`,
    `</div></section>`,
    `<section class="section"><div class="container">`,
    `<div class="eyebrow">In breve</div>`,
    `<h2 class="section-title">Come lavoriamo</h2>`,
    `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;margin-top:24px">`,
    card('Per chi', s ? s.per : 'Imprese, attività commerciali ed enti con dipendenti.'),
    card('Cosa facciamo', s ? s.cosa : 'Consulenza e formazione sulla sicurezza sul lavoro, costruita sull’attività reale.'),
    card('Come funziona', 'Un unico referente, una verifica preliminare gratuita senza impegno e una proposta chiara.'),
    `</div></div></section>`,
    `<section class="section bg-light"><div class="container container-narrow">`,
    `<div class="eyebrow">Domande frequenti</div>`,
    `<h2 class="section-title">Le risposte in breve</h2>`,
    faq.map((f) => `<details style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:16px 20px;margin-top:12px"><summary style="cursor:pointer;font-weight:600">${esc(f.q)}</summary><p style="margin-top:10px">${esc(f.a)}</p></details>`).join('\n'),
    `</div></section>`,
    `<section class="section"><div class="container container-narrow">`,
    `<h2 class="section-title">Come chiedere un preventivo</h2>`,
    `<p>Scrivi a <a href="mailto:${CONTACTS.email}">${CONTACTS.email}</a> indicando il numero di persone, la sede e il periodo. Ti rispondiamo con una proposta chiara e il tempo necessario, senza impegno.</p>`,
    `<p>Telefono <a href="${CONTACTS.phoneHref}">${CONTACTS.phone}</a></p>`,
    `<p><a class="btn btn-primary" href="/contatti">Vai alla pagina contatti</a></p>`,
    `<aside style="margin-top:32px;padding:20px;border-left:3px solid #c8102e;background:#f5f5f5"><h3>Chi scrive questa pagina</h3><p><strong>Sara Santarelli</strong>, RSPP e formatrice sulla sicurezza sul lavoro, Santarelli Consulting, Cassina de’ Pecchi (MI). Partita IVA ${esc(CONTACTS.piva || '')}.</p><p>Ultimo aggiornamento: 8 dicembre 2026. Le norme citate vanno verificate sui testi ufficiali (Gazzetta Ufficiale, Normattiva) prima di un intervento.</p></aside>`,
    `</div></section>`,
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
