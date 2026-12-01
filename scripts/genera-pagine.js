// Crea una pagina HTML vera per ogni indirizzo interno della sitemap (chi-siamo, sicurezza/dvr, ...).
// Perché: il sito è una "single page app" e GitHub Pages risponde 404 agli indirizzi interni aperti
// direttamente (anche da Google). Con un file per indirizzo la risposta diventa 200.
// Uso: node scripts/genera-pagine.js   (si lancia da solo prima di npm run deploy)
const fs = require('fs'), path = require('path');

const DOMINIO = 'https://consultingsantarelli.it';
const sitemap = fs.readFileSync('sitemap.xml', 'utf8');
const indirizzi = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

// Home e pagine che hanno già la loro cartella (es. /check-obblighi/) non si toccano.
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

const base = fs.readFileSync('index.html', 'utf8');

for (const r of rotte) {
  const titolo = nome(r) + ' | Santarelli Consulting';
  let h = base;
  h = h.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n  <base href="/" />');
  h = h.replace(/<title>[\s\S]*?<\/title>/, '<title>' + titolo + '</title>');
  h = h.replace(/<link rel="canonical" href="[^"]*" \/>/, '<link rel="canonical" href="' + DOMINIO + '/' + r + '" />');
  h = h.replace(/\s*<script type="application\/ld\+json" data-gen>[\s\S]*?<\/script>/g, '');
  h = h.replace(
    /<div id="root">[\s\S]*?<\/main><\/div>/,
    '<div id="root"><main data-statico="seo"><h1>' + nome(r) + '</h1><p><a href="/">Santarelli Consulting: sicurezza sul lavoro, formazione e assistenza tecnica</a></p></main></div>'
  );
  const file = r + '.html';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, h);
}
console.log('Pagine create: ' + rotte.length);
