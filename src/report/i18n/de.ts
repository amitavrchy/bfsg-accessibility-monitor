import type { MessageKey } from './en';

export const de: Record<MessageKey, string> = {
  // --- Berichtskopf ---
  'report.title': 'Barrierefreiheits-Bericht (WCAG 2.1 AA / BFSG)',
  'report.subtitle': 'Automatisierte Prüfung von {siteUrl}',
  'report.generatedAt': 'Erstellt am',
  'report.platform': 'Plattform',
  'report.scanPeriod': 'Prüfzeitraum',
  'report.scanId': 'Prüf-ID',
  'report.preparedBy': 'Erstellt von {name}',
  'report.preparedFor': 'Erstellt für {name}',
  'report.disclaimerHeading': 'Wichtiger Hinweis',
  'report.disclaimer':
    'Automatisierte Tests erkennen nur einen Teil aller WCAG-Barrieren (ca. 30–50 %). Für eine vollständige Konformitätsbewertung nach BFSG / EN 301 549 ist eine manuelle Expertenprüfung erforderlich. Dieser Bericht bescheinigt keine Rechtskonformität und stellt keine Rechtsberatung dar.',
  'report.toc': 'Inhalt',

  // --- Zusammenfassung ---
  'summary.heading': 'Zusammenfassung',
  'summary.pages': 'Geprüfte Seiten',
  'summary.pagesFailed': 'Nicht prüfbare Seiten',
  'summary.issues': 'Gefundene Probleme (betroffene Elemente)',
  'summary.uniqueRules': 'Verschiedene Problemarten',
  'summary.new': 'Neu seit letzter Prüfung',
  'summary.resolved': 'Behoben seit letzter Prüfung',
  'summary.persisting': 'Weiterhin offen',
  'summary.regressed': 'Wieder aufgetreten (Regressionen)',
  'summary.score': 'Indikativer Score (automatisierte Prüfung)',
  'summary.scoreNote':
    'Der Score fasst ausschließlich automatisierte Befunde zusammen (0–100, höher ist besser). Er ist kein Maß für Konformität oder Rechtssicherheit.',
  'summary.statement': 'Barrierefreiheitserklärung',
  'summary.bySeverity': 'Befunde nach Priorität',
  'score.band.good': 'gut',
  'score.band.fair': 'ausbaufähig',
  'score.band.poor': 'schwach',
  'score.band.critical': 'kritisch',
  'score.na': 'k. A.',

  // --- Priorität / Schweregrad ---
  'severity.heading': 'Priorität',
  'severity.high': 'Hoch',
  'severity.medium': 'Mittel',
  'severity.low': 'Niedrig',
  'severity.explain':
    'Die Priorität kombiniert den axe-Schweregrad, die Relevanz des WCAG-Kriteriums für Onlineshops und ob die Seite im Kaufprozess liegt (Produkt, Warenkorb, Kasse).',
  'impact.critical': 'Kritisch',
  'impact.serious': 'Schwerwiegend',
  'impact.moderate': 'Mittel',
  'impact.minor': 'Gering',

  // --- Vergleich ---
  'diff.heading': 'Veränderungen seit der letzten Prüfung',
  'diff.firstScan': 'Dies ist die erste Prüfung dieser Website – noch kein Vergleich möglich.',
  'diff.previousScan': 'Verglichen mit der Prüfung vom {date}.',
  'diff.newList': 'Neue Probleme',
  'diff.resolvedList': 'Behobene Probleme',
  'diff.regressedList': 'Wieder aufgetretene Probleme',
  'diff.none': 'Keine.',
  'diff.more': '… und {count} weitere',

  // --- Befunde nach Regel ---
  'rules.heading': 'Befunde nach Problemart',
  'rules.intro': 'Jede Problemart wird einmal aufgeführt – mit Anzahl der betroffenen Elemente und Seiten, WCAG- / EN-301-549-Bezug und Behebungshinweisen.',
  'rules.count': 'Elemente',
  'rules.pages': 'Seiten',
  'rules.fix': 'Behebung',
  'rules.platformHint': 'Hinweis für {platform}',
  'rules.learnMore': 'Technische Details',
  'rules.none': 'Keine automatisch erkennbaren Probleme gefunden.',

  // --- Kriterien ---
  'criteria.heading': 'Betroffene WCAG-Erfolgskriterien',
  'criteria.criterion': 'Kriterium',
  'criteria.level': 'Stufe',
  'criteria.en301549': 'EN 301 549',
  'criteria.count': 'Vorkommen',
  'criteria.bestPractice': 'Best Practice (kein direktes WCAG-2.1-Kriterium)',

  // --- Seiten ---
  'pages.heading': 'Befunde je Seite',
  'pages.noIssues': 'Keine automatisch erkennbaren Probleme gefunden.',
  'pages.error': 'Seite konnte nicht geprüft werden: {error}',
  'pages.notes': 'Hinweise',
  'pages.examples': 'Beispiel-Elemente',
  'pages.moreElements': '+ {count} weitere Elemente',
  'pages.pageScore': 'Seiten-Score: {score}',

  // --- Spalten ---
  'issue.rule': 'Regel',
  'issue.impact': 'Schweregrad',
  'issue.element': 'Element',
  'issue.wcag': 'WCAG',
  'issue.howToFix': 'Behebung',
  'issue.new': 'NEU',
  'issue.regressed': 'WIEDER AUFGETRETEN',
  'issue.page': 'Seite',

  // --- Seitentypen ---
  'pageType.home': 'Startseite',
  'pageType.category': 'Kategorieseite',
  'pageType.product': 'Produktseite',
  'pageType.search': 'Suche',
  'pageType.cart': 'Warenkorb',
  'pageType.checkout': 'Kasse',
  'pageType.accessibility': 'Barrierefreiheitserklärung',
  'pageType.imprint': 'Impressum',
  'pageType.privacy': 'Datenschutzerklärung',
  'pageType.terms': 'AGB',
  'pageType.withdrawal': 'Widerrufsbelehrung',
  'pageType.other': 'Sonstige Seite',

  // --- Plattformen ---
  'platform.shopify': 'Shopify',
  'platform.shopware': 'Shopware',
  'platform.woocommerce': 'WooCommerce',
  'platform.generic': 'Unbekannt / generisch',

  // --- Barrierefreiheitserklärung ---
  'statement.heading': 'Barrierefreiheitserklärung (BFSG)',
  'statement.explain':
    'Nach dem BFSG (§ 14 i. V. m. Anlage 3) müssen Anbieter von Dienstleistungen im elektronischen Geschäftsverkehr Informationen darüber bereitstellen, wie die Dienstleistung die Barrierefreiheitsanforderungen erfüllt – in der Regel als leicht auffindbare Barrierefreiheitserklärung (z. B. im Footer jeder Seite verlinkt).',
  'statement.status.linked': 'Gefunden und von der Startseite verlinkt',
  'statement.status.found_not_linked': 'Seite vorhanden, aber nicht von der Startseite verlinkt',
  'statement.status.missing': 'Nicht gefunden',
  'statement.status.unknown': 'Konnte nicht geprüft werden',
  'statement.url': 'Adresse',
  'statement.linkText': 'Linktext',
  'statement.signal.bfsg': 'Nennt BFSG / European Accessibility Act',
  'statement.signal.contact': 'Enthält Kontakt- / Feedbackmöglichkeit',
  'statement.signal.surveillance': 'Nennt Marktüberwachungsbehörde',
  'statement.yes': 'ja',
  'statement.no': 'nein',
  'statement.adviceMissing':
    'Empfehlung: Eine Barrierefreiheitserklärung veröffentlichen und im Footer jeder Seite verlinken. Aus dieser Prüfung kann ein Entwurf erzeugt werden (als Entwurf gekennzeichnet, muss geprüft werden).',
  'statement.adviceNotLinked': 'Empfehlung: Die Barrierefreiheitserklärung von jeder Seite aus verlinken (z. B. im Footer).',

  // --- Prüfumfang ---
  'scope.heading': 'Prüfumfang und Methode',
  'scope.method':
    'Die Seiten wurden in einem Chromium-Browser (Desktop-Ansicht, deutsche Spracheinstellung) geladen und mit axe-core gegen die Regeln der WCAG 2.1 Stufe A und AA sowie Best Practices geprüft. Die Startseite wurde zusätzlich bei 320 CSS-Pixeln Breite auf Umfließen (Reflow) geprüft. Die Kasse wurde aufgerufen, es wurde jedoch keine Bestellung ausgelöst.',
  'scope.legalPages': 'Gefundene Pflichtseiten',
  'scope.notFound': 'nicht gefunden',
  'scope.consentDismissed': 'Der Cookie-Banner ({cmp}) wurde auf der Startseite mitgeprüft und anschließend geschlossen.',
  'scope.consentNotFound': 'Kein Cookie-Banner erkannt (oder er konnte nicht automatisch geschlossen werden).',
  'scope.cartFilled': 'Ein Produkt wurde in den Warenkorb gelegt; Warenkorb und Kasse wurden daher mit Inhalt geprüft.',
  'scope.cartEmpty': 'Der Warenkorb konnte nicht automatisch befüllt werden; Warenkorb und Kasse wurden ggf. leer geprüft.',
  'scope.robotsSkipped': 'Wegen robots.txt übersprungen: {pages}',
  'scope.truncated.deadline': 'Die Prüfung hat ihr Zeitlimit erreicht; weitere Seiten wurden nicht geprüft.',
  'scope.truncated.page-limit': 'Das Seitenlimit wurde erreicht; niedriger priorisierte Seiten wurden nicht geprüft.',

  // --- Manuelle Checkliste ---
  'manual.heading': 'Manuelle Prüfliste',
  'manual.intro':
    'Die folgenden Prüfungen können automatisierte Werkzeuge nicht zuverlässig leisten. Sie sind Teil der manuellen Prüfung und sollten nach größeren Theme- oder Checkout-Änderungen wiederholt werden.',
  'manual.check': 'Prüfpunkt',
  'manual.howToTest': 'Vorgehen',
  'manual.criteria': 'WCAG',
  'manual.status': 'Status',
  'manual.status.open': 'offen',
  'manual.status.pass': 'bestanden',
  'manual.status.fail': 'nicht bestanden',
  'manual.status.not_applicable': 'nicht anwendbar',
  'manual.area.keyboard': 'Tastatur',
  'manual.area.focus': 'Fokus',
  'manual.area.screen-reader': 'Screenreader',
  'manual.area.visual': 'Darstellung / Zoom',
  'manual.area.forms': 'Formulare',
  'manual.area.media': 'Medien',
  'manual.area.content': 'Inhalte',
  'manual.area.checkout': 'Kasse',
  'manual.area.timing': 'Zeit / Bewegung',
  'manual.area.statement': 'Barrierefreiheitserklärung',

  // --- Fußzeile ---
  'footer.contact': 'Kontakt',
  'footer.page': 'Seite',

  // --- Benachrichtigungen ---
  'email.subject.completed': 'Barrierefreiheits-Monitoring {site}: {new} neu, {resolved} behoben',
  'email.subject.failed': 'Barrierefreiheits-Monitoring {site}: Prüfung fehlgeschlagen',
  'email.greeting': 'Guten Tag,',
  'email.completed': 'die Barrierefreiheitsprüfung von {site} ({url}) ist abgeschlossen.',
  'email.failed': 'die Barrierefreiheitsprüfung von {site} ({url}) konnte nicht abgeschlossen werden: {error}',
  'email.reportLinks': 'Berichte',
  'email.signature': 'Mit freundlichen Grüßen',

  // --- Entwurf Barrierefreiheitserklärung ---
  'stmt.draftBanner': 'ENTWURF – automatisch erstellt, muss vor der Veröffentlichung geprüft und vervollständigt werden. Keine Rechtsberatung.',
  'stmt.title': 'Erklärung zur Barrierefreiheit',
  'stmt.intro':
    '{organisation} ist bemüht, den Onlineshop {url} im Einklang mit dem Barrierefreiheitsstärkungsgesetz (BFSG) und der europäischen Norm EN 301 549 (die die WCAG 2.1 Stufe AA einbezieht) barrierefrei zugänglich zu machen.',
  'stmt.serviceHeading': 'Beschreibung der Dienstleistung',
  'stmt.serviceText':
    '{url} ist ein Onlineshop (Dienstleistung im elektronischen Geschäftsverkehr), in dem Verbraucherinnen und Verbraucher sich über Produkte informieren, Produkte in einen Warenkorb legen und Kaufverträge abschließen können.',
  'stmt.statusHeading': 'Stand der Vereinbarkeit mit den Anforderungen',
  'stmt.statusPartial':
    'Diese Website ist teilweise mit den genannten Anforderungen vereinbar. Die unten aufgeführten Barrieren sind bekannt; an ihrer Beseitigung wird gearbeitet.',
  'stmt.statusPending':
    'Die Bewertung der Vereinbarkeit ist noch nicht abgeschlossen. Eine automatisierte Prüfung hat auf den geprüften Seiten keine Barrieren festgestellt; eine manuelle Prüfung steht aus.',
  'stmt.measuresHeading': 'Wie wir die Barrierefreiheitsanforderungen erfüllen',
  'stmt.measuresText':
    'Wir prüfen unseren Shop regelmäßig (monatliche automatisierte Prüfung des zentralen Kaufprozesses sowie manuelle Prüfungen) und beheben festgestellte Barrieren. Merkmale: {features}',
  'stmt.knownIssuesHeading': 'Nicht barrierefreie Inhalte',
  'stmt.knownIssuesIntro': 'Die folgenden Inhalte sind (Stand {date}) noch nicht vollständig barrierefrei:',
  'stmt.knownIssuesNone': 'Die automatisierte Prüfung hat keine Barrieren festgestellt. Ergebnisse der manuellen Prüfung werden hier ergänzt.',
  'stmt.preparedHeading': 'Erstellung dieser Erklärung',
  'stmt.preparedText':
    'Diese Erklärung wurde am {date} erstellt. Die Bewertung beruht auf einer automatisierten Prüfung der im zugehörigen Bericht aufgeführten Seiten{manual}.',
  'stmt.preparedManual': ' sowie einer manuellen Prüfung',
  'stmt.feedbackHeading': 'Feedback und Kontakt',
  'stmt.feedbackText':
    'Wenn Ihnen Barrieren auf unserer Website auffallen oder Sie Informationen in einem barrierefreien Format benötigen, wenden Sie sich bitte an uns:',
  'stmt.enforcementHeading': 'Marktüberwachungsbehörde',
  'stmt.enforcementText':
    'Wenn Sie der Ansicht sind, dass unsere Dienstleistung die Barrierefreiheitsanforderungen nicht erfüllt, können Sie sich an die zuständige Marktüberwachungsbehörde wenden:',
  'stmt.placeholder': '[bitte ergänzen]',
  'stmt.criterion': 'WCAG {id} {title}',
  'stmt.occurrences': '{count} Vorkommen',

  // --- Dashboard UI ---
  'ui.title': 'Barrierefreiheits-Monitoring',
  'ui.login': 'Anmelden',
  'ui.apiKey': 'API-Schlüssel',
  'ui.logout': 'Abmelden',
  'ui.invalidKey': 'Ungültiger oder widerrufener API-Schlüssel.',
  'ui.loginHelp': 'API-Schlüssel eingeben (Agentur, Kunde oder Admin). Das Dashboard ist schreibgeschützt.',
  'ui.agencies': 'Agenturen',
  'ui.clients': 'Kunden',
  'ui.sites': 'Websites',
  'ui.scans': 'Scans',
  'ui.name': 'Name',
  'ui.status': 'Status',
  'ui.date': 'Datum',
  'ui.platform': 'Plattform',
  'ui.trigger': 'Auslöser',
  'ui.client': 'Kunde',
  'ui.agency': 'Agentur',
  'ui.schedule': 'Zeitplan',
  'ui.reports': 'Berichte',
  'ui.back': 'Zurück',
  'ui.noData': 'Noch keine Daten.',
  'ui.score': 'Score',
  'ui.issues': 'Probleme',
  'ui.site': 'Website',
  'ui.language': 'Sprache',
  'ui.page': 'Seite',
  'ui.prev': 'Zurück',
  'ui.next': 'Weiter',
  'ui.topIssues': 'Häufigste Probleme',
  'ui.readOnly': 'Schreibgeschützte Ansicht. Änderungen erfolgen über die API.',
  'ui.pagesScanned': 'Geprüfte Seiten',
  'ui.skipToContent': 'Zum Inhalt springen',
  'ui.error': 'Fehler',
  'ui.scheduleOff': 'kein Zeitplan',
};
