// Reine Regeln der Umfrage v3, ohne DOM. index.html nutzt sie, scripts/test-umfrage-v3.cjs prueft sie.
(function (ziel) {
  // E-Mail-Feld (nur bei Nein) erst, wenn der Satz in der Datenschutzerklaerung steht (Lucas 09.12.2026).
  var MAIL_AN = false;
  var TEXT_MAX = 800;
  var MAIL_MAX = 120;
  var GETIPPT = 'linup_bewerten_getippt';
  var SPRACHEN = ['de', 'en', 'bg', 'cs', 'da', 'el', 'es', 'fr', 'hu', 'it', 'nl', 'pl', 'pt', 'ro', 'sv', 'tr'];
  var NUTZUNG = ['taeglich', 'woche', 'selten', 'gar_nicht'];
  // Erinnern-Frage nach „Selten“ oder „Gar nicht“ (Lucas 09.12.2026). Den Link
  // liniup://erinnerung versteht die App erst ab 1.2.21, aeltere bekommen die Frage nicht.
  var ERINNERN_BEI = ['selten', 'gar_nicht'];
  var ERINNERN_AB = [1, 2, 21];
  var ANDROID_PAKET = 'de.linup.app';

  function kuerzen(text, max) {
    var t = String(text || '').trim().slice(0, max);
    return t || null;
  }

  // Sprache aus der App (l), sonst Browser, sonst Englisch.
  function sprache(ausApp, browser) {
    var wunsch = [ausApp].concat(browser || []);
    for (var i = 0; i < wunsch.length; i++) {
      var basis = String(wunsch[i] || '').toLowerCase().split(/[-_]/)[0];
      if (SPRACHEN.indexOf(basis) > -1) return basis;
    }
    return 'en';
  }

  // Plattform aus der App (p), sonst am Handy erkannt, sonst null (dann beide Store-Knoepfe).
  function plattform(ausApp, agent) {
    if (ausApp === 'ios' || ausApp === 'android') return ausApp;
    var a = String(agent || '');
    if (/android/i.test(a)) return 'android';
    if (/iphone|ipad|ipod/i.test(a)) return 'ios';
    return null;
  }

  function mailOk(mail) {
    var m = kuerzen(mail, MAIL_MAX);
    return m && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m) ? m : null;
  }

  // Ein Datensatz fuer umfrage_antworten: Schluessel statt Texte, nie Konto oder Name.
  function datenBauen(a, e) {
    var d = {
      runde: 'v3',
      gefaellt: a.gefaellt === 'ja' || a.gefaellt === 'nein' ? a.gefaellt : null,
      text: kuerzen(a.text, TEXT_MAX),
      nutzung: NUTZUNG.indexOf(a.nutzung) > -1 ? a.nutzung : null,
      kontext: e.kontext,
      sitzung: e.sitzung,
      abgebrochen: Boolean(e.abgebrochen)
    };
    if (a.erinnern === 'ja' || a.erinnern === 'nein') d.erinnern = a.erinnern;
    if (e.mailAn && d.gefaellt === 'nein') d.email = mailOk(a.mail);
    if (e.abgebrochen) d.zuletzt_frage = e.zuletzt || null;
    return d;
  }

  // Beim Verlassen nur einmal senden, nie nach oder waehrend dem regulaeren Absenden, nur mit Antwort.
  function sollAbbruchSenden(zustand, a) {
    return !zustand.teilGesendet && !zustand.abgeschickt && Boolean(a.gefaellt);
  }

  // Version „1.2.21“ mindestens ERINNERN_AB? Unbekannt oder kaputt: nein.
  function versionAb(version, ab) {
    var m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version || ''));
    if (!m) return false;
    for (var i = 0; i < 3; i++) {
      var n = Number(m[i + 1]);
      if (n !== ab[i]) return n > ab[i];
    }
    return true;
  }

  // Nur am Handy mit der App ab 1.2.21, nur nach „Selten“ oder „Gar nicht“.
  function erinnernAnbieten(nutzung, version, plattform) {
    return ERINNERN_BEI.indexOf(nutzung) > -1 && (plattform === 'ios' || plattform === 'android') &&
      versionAb(version, ERINNERN_AB);
  }

  // Android: intent-Link, den Chrome sicher an die App gibt. iPhone: das eigene Schema.
  function erinnerungsLink(plattform) {
    if (plattform === 'android') return 'intent://erinnerung#Intent;scheme=liniup;package=' + ANDROID_PAKET + ';end';
    return 'liniup://erinnerung';
  }

  function neueSitzung(krypto) {
    if (krypto && typeof krypto.randomUUID === 'function') return krypto.randomUUID();
    return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function schonGetippt(speicher) {
    try { return speicher.getItem(GETIPPT) === '1'; } catch (e) { return false; }
  }
  function merkeGetippt(speicher) {
    try { speicher.setItem(GETIPPT, '1'); } catch (e) { /* privater Modus: dann eben nicht */ }
  }

  ziel.UMFRAGE_V3 = {
    MAIL_AN: MAIL_AN, TEXT_MAX: TEXT_MAX, NUTZUNG: NUTZUNG,
    sprache: sprache, plattform: plattform, mailOk: mailOk, datenBauen: datenBauen,
    sollAbbruchSenden: sollAbbruchSenden, neueSitzung: neueSitzung,
    versionAb: versionAb, erinnernAnbieten: erinnernAnbieten, erinnerungsLink: erinnerungsLink,
    schonGetippt: schonGetippt, merkeGetippt: merkeGetippt
  };
})(window);
