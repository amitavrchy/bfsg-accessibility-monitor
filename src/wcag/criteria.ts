import type { BfsgPriority, LocalizedText, Testability, WcagCriterion } from '../types';

/**
 * All 50 WCAG 2.1 success criteria of levels A (30) and AA (20) — the scope referenced by
 * BFSG/BFSGV via EN 301 549 V3.2.1 (chapter 9 mirrors WCAG: clause "9.<criterion>").
 * German titles follow the official German WCAG 2.1 translation.
 *
 * `testability` describes how far axe-core can cover a criterion; `bfsgPriority` its relevance
 * for a shop purchase journey (prioritisation aid, not a legal rating).
 */
const c = (
  id: string,
  level: 'A' | 'AA',
  version: '2.0' | '2.1',
  title: LocalizedText,
  testability: Testability,
  bfsgPriority: BfsgPriority,
  guidance: LocalizedText,
): WcagCriterion => ({
  id,
  level,
  version,
  title,
  en301549: `9.${id}`,
  principle: Number(id.split('.')[0]) as WcagCriterion['principle'],
  testability,
  bfsgPriority,
  guidance,
});

/** Numeric comparison of criterion ids ("1.4.3" < "1.4.10"). Local to avoid a cycle with mapping.ts. */
function compareIds(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const LIST: WcagCriterion[] = [
  // ── Principle 1: Perceivable ──────────────────────────────────────────────
  c('1.1.1', 'A', '2.0', { en: 'Non-text Content', de: 'Nicht-Text-Inhalt' }, 'partial', 'high', {
    en: 'Give every informative image (product photos, icons, logo links) a meaningful alt text that describes its content or function. Mark decorative images with an empty alt attribute (alt="").',
    de: 'Jedes informative Bild (Produktfotos, Icons, Logo-Links) mit einem aussagekräftigen Alternativtext versehen, der Inhalt oder Funktion beschreibt. Rein dekorative Bilder mit leerem alt-Attribut (alt="") auszeichnen.',
  }),
  c('1.2.1', 'A', '2.0', { en: 'Audio-only and Video-only (Prerecorded)', de: 'Reine Audio- und reine Videoinhalte (aufgezeichnet)' }, 'manual', 'low', {
    en: 'Provide a transcript for audio-only content (e.g. podcasts) and a text or audio alternative for silent videos (e.g. product animations without sound).',
    de: 'Für reine Audioinhalte (z. B. Podcasts) ein Transkript bereitstellen, für Videos ohne Ton (z. B. Produktanimationen) eine Text- oder Audioalternative.',
  }),
  c('1.2.2', 'A', '2.0', { en: 'Captions (Prerecorded)', de: 'Untertitel (aufgezeichnet)' }, 'partial', 'medium', {
    en: 'Add synchronised captions to all prerecorded videos with speech, such as product demos or brand videos. Auto-generated captions must be reviewed and corrected.',
    de: 'Alle aufgezeichneten Videos mit Sprache (z. B. Produktdemos, Markenvideos) mit synchronen Untertiteln versehen. Automatisch erzeugte Untertitel prüfen und korrigieren.',
  }),
  c('1.2.3', 'A', '2.0', { en: 'Audio Description or Media Alternative (Prerecorded)', de: 'Audiodeskription oder Medienalternative (aufgezeichnet)' }, 'manual', 'low', {
    en: 'For videos whose visual content carries information not conveyed in the audio, provide an audio description or a full text alternative.',
    de: 'Für Videos, deren visuelle Inhalte Informationen enthalten, die nicht im Ton vorkommen, eine Audiodeskription oder eine vollständige Textalternative bereitstellen.',
  }),
  c('1.2.4', 'AA', '2.0', { en: 'Captions (Live)', de: 'Untertitel (live)' }, 'manual', 'low', {
    en: 'Provide real-time captions for live streams such as live shopping events.',
    de: 'Live-Streams wie Live-Shopping-Events mit Echtzeit-Untertiteln versehen.',
  }),
  c('1.2.5', 'AA', '2.0', { en: 'Audio Description (Prerecorded)', de: 'Audiodeskription (aufgezeichnet)' }, 'manual', 'low', {
    en: 'Provide audio description for prerecorded videos when important visual information (e.g. product details shown only on screen) is not spoken.',
    de: 'Aufgezeichnete Videos mit Audiodeskription versehen, wenn wichtige visuelle Informationen (z. B. nur eingeblendete Produktdetails) nicht gesprochen werden.',
  }),
  c('1.3.1', 'A', '2.0', { en: 'Info and Relationships', de: 'Info und Beziehungen' }, 'partial', 'high', {
    en: 'Convey structure through semantic HTML: real headings, lists, tables with header cells, landmarks and properly associated form labels. Visual styling alone must not carry structure.',
    de: 'Struktur mit semantischem HTML vermitteln: echte Überschriften, Listen, Tabellen mit Kopfzellen, Landmarks und korrekt verknüpfte Formularbeschriftungen. Struktur darf nicht nur optisch erkennbar sein.',
  }),
  c('1.3.2', 'A', '2.0', { en: 'Meaningful Sequence', de: 'Bedeutungstragende Reihenfolge' }, 'manual', 'medium', {
    en: 'Make sure the DOM order matches the visual reading order, e.g. price and add-to-cart button follow the product name. Avoid reordering content only with CSS.',
    de: 'Sicherstellen, dass die DOM-Reihenfolge der visuellen Lesereihenfolge entspricht, z. B. Preis und Warenkorb-Button nach dem Produktnamen. Inhalte nicht nur per CSS umsortieren.',
  }),
  c('1.3.3', 'A', '2.0', { en: 'Sensory Characteristics', de: 'Sensorische Eigenschaften' }, 'manual', 'low', {
    en: 'Do not rely solely on shape, position, size or sound in instructions (e.g. "click the green button on the right"). Always name the control as well.',
    de: 'Anweisungen nicht nur auf Form, Position, Größe oder Ton stützen (z. B. „Klicken Sie auf den grünen Button rechts“). Das Bedienelement immer auch benennen.',
  }),
  c('1.3.4', 'AA', '2.1', { en: 'Orientation', de: 'Ausrichtung' }, 'manual', 'medium', {
    en: 'Do not lock the shop to portrait or landscape mode; content must work in both orientations on mobile devices.',
    de: 'Den Shop nicht auf Hoch- oder Querformat festlegen; Inhalte müssen auf Mobilgeräten in beiden Ausrichtungen funktionieren.',
  }),
  c('1.3.5', 'AA', '2.1', { en: 'Identify Input Purpose', de: 'Bestimmung des Zwecks einer Eingabe' }, 'partial', 'high', {
    en: 'Add correct autocomplete attributes to personal data fields in checkout and account forms (e.g. given-name, family-name, email, street-address, postal-code, tel).',
    de: 'Felder für persönliche Daten in Checkout und Kundenkonto mit korrekten autocomplete-Attributen versehen (z. B. given-name, family-name, email, street-address, postal-code, tel).',
  }),
  c('1.4.1', 'A', '2.0', { en: 'Use of Color', de: 'Benutzung von Farbe' }, 'partial', 'medium', {
    en: 'Never use colour as the only means of conveying information, e.g. for sale prices, stock status, required fields, errors or links in text. Add text, icons or underlines.',
    de: 'Farbe nie als einziges Mittel zur Informationsvermittlung einsetzen, z. B. bei Sale-Preisen, Lagerstatus, Pflichtfeldern, Fehlern oder Links im Fließtext. Zusätzlich Text, Icons oder Unterstreichungen verwenden.',
  }),
  c('1.4.2', 'A', '2.0', { en: 'Audio Control', de: 'Audio-Steuerelement' }, 'partial', 'low', {
    en: 'Avoid auto-playing audio. If audio plays automatically for more than 3 seconds, provide a mechanism to pause, stop or mute it.',
    de: 'Automatisch abspielenden Ton vermeiden. Läuft Ton länger als 3 Sekunden automatisch, eine Möglichkeit zum Pausieren, Stoppen oder Stummschalten anbieten.',
  }),
  c('1.4.3', 'AA', '2.0', { en: 'Contrast (Minimum)', de: 'Kontrast (Minimum)' }, 'automated', 'high', {
    en: 'Ensure a contrast ratio of at least 4.5:1 for normal text and 3:1 for large text (from 24 px, or 18.66 px bold). Check prices, buttons, placeholders, badges and text on images.',
    de: 'Ein Kontrastverhältnis von mindestens 4,5:1 für normalen Text und 3:1 für großen Text (ab 24 px bzw. 18,66 px fett) sicherstellen. Preise, Buttons, Platzhalter, Badges und Text auf Bildern prüfen.',
  }),
  c('1.4.4', 'AA', '2.0', { en: 'Resize Text', de: 'Textgröße ändern' }, 'partial', 'medium', {
    en: 'Text must remain readable and functional when zoomed to 200%. Use relative units and do not disable zoom in the viewport meta tag.',
    de: 'Text muss bei 200 % Vergrößerung lesbar und funktionsfähig bleiben. Relative Einheiten verwenden und Zoomen im Viewport-Meta-Tag nicht unterbinden.',
  }),
  c('1.4.5', 'AA', '2.0', { en: 'Images of Text', de: 'Bilder eines Textes' }, 'manual', 'medium', {
    en: 'Use real text instead of images of text for banners, promotions and size charts; logos are exempt.',
    de: 'Für Banner, Aktionen und Größentabellen echten Text statt Textgrafiken verwenden; Logos sind ausgenommen.',
  }),
  c('1.4.10', 'AA', '2.1', { en: 'Reflow', de: 'Umfließen (Reflow)' }, 'partial', 'high', {
    en: 'At 320 CSS px width (equivalent to 400% zoom) all content must be usable without horizontal scrolling. Use responsive layouts and avoid fixed widths.',
    de: 'Bei 320 CSS-Pixel Breite (entspricht 400 % Zoom) müssen alle Inhalte ohne horizontales Scrollen nutzbar sein. Responsive Layouts verwenden und feste Breiten vermeiden.',
  }),
  c('1.4.11', 'AA', '2.1', { en: 'Non-text Contrast', de: 'Nicht-Text-Kontrast' }, 'manual', 'high', {
    en: 'Ensure at least 3:1 contrast for form field borders, icons, checkboxes, focus indicators and other meaningful graphics against adjacent colours.',
    de: 'Für Rahmen von Formularfeldern, Icons, Checkboxen, Fokusindikatoren und andere bedeutungstragende Grafiken einen Kontrast von mindestens 3:1 zu angrenzenden Farben sicherstellen.',
  }),
  c('1.4.12', 'AA', '2.1', { en: 'Text Spacing', de: 'Textabstand' }, 'partial', 'medium', {
    en: 'Content must not be cut off or overlap when users increase line height (1.5), paragraph spacing (2×), letter spacing (0.12) and word spacing (0.16). Avoid fixed heights on text containers.',
    de: 'Inhalte dürfen nicht abgeschnitten werden oder überlappen, wenn Zeilenhöhe (1,5), Absatzabstand (2×), Zeichenabstand (0,12) und Wortabstand (0,16) erhöht werden. Feste Höhen für Textcontainer vermeiden.',
  }),
  c('1.4.13', 'AA', '2.1', { en: 'Content on Hover or Focus', de: 'Inhalt bei Hover oder Fokus' }, 'manual', 'medium', {
    en: 'Tooltips, flyouts and mega menus that appear on hover or focus must be dismissible (Esc), hoverable and persistent until the user moves away.',
    de: 'Tooltips, Flyouts und Mega-Menüs, die bei Hover oder Fokus erscheinen, müssen schließbar (Esc), mit der Maus erreichbar und dauerhaft sichtbar sein, bis der Nutzer sie verlässt.',
  }),

  // ── Principle 2: Operable ─────────────────────────────────────────────────
  c('2.1.1', 'A', '2.0', { en: 'Keyboard', de: 'Tastatur' }, 'partial', 'high', {
    en: 'All functions — navigation, filters, variant selection, cart and checkout — must be operable with the keyboard alone. Use native buttons and links instead of clickable divs.',
    de: 'Alle Funktionen – Navigation, Filter, Variantenauswahl, Warenkorb und Checkout – müssen allein per Tastatur bedienbar sein. Native Buttons und Links statt klickbarer divs verwenden.',
  }),
  c('2.1.2', 'A', '2.0', { en: 'No Keyboard Trap', de: 'Keine Tastaturfalle' }, 'manual', 'high', {
    en: 'Keyboard focus must never get stuck, e.g. in cookie banners, modals, off-canvas carts or embedded payment widgets. Dialogs must be closable with Esc or a reachable close button.',
    de: 'Der Tastaturfokus darf nie festhängen, z. B. in Cookie-Bannern, Modals, Off-Canvas-Warenkörben oder eingebetteten Zahlungs-Widgets. Dialoge müssen per Esc oder erreichbarem Schließen-Button geschlossen werden können.',
  }),
  c('2.1.4', 'A', '2.1', { en: 'Character Key Shortcuts', de: 'Tastaturkurzbefehle' }, 'manual', 'low', {
    en: 'If single-character keyboard shortcuts exist, allow users to turn them off or remap them, or make them active only when the relevant component has focus.',
    de: 'Gibt es Tastaturkurzbefehle mit einzelnen Zeichen, müssen sie abschaltbar oder neu belegbar sein oder nur bei Fokus auf dem jeweiligen Element wirken.',
  }),
  c('2.2.1', 'A', '2.0', { en: 'Timing Adjustable', de: 'Zeiteinteilung anpassbar' }, 'partial', 'medium', {
    en: 'Warn users before a session or checkout timeout and let them extend it. Avoid time limits on reserved carts where possible.',
    de: 'Vor Ablauf einer Sitzung oder eines Checkout-Timeouts warnen und eine Verlängerung ermöglichen. Zeitlimits für reservierte Warenkörbe möglichst vermeiden.',
  }),
  c('2.2.2', 'A', '2.0', { en: 'Pause, Stop, Hide', de: 'Pausieren, beenden, ausblenden' }, 'partial', 'medium', {
    en: 'Auto-rotating sliders, carousels, tickers and animations lasting longer than 5 seconds need a visible pause/stop control.',
    de: 'Automatisch wechselnde Slider, Karussells, Laufschriften und Animationen, die länger als 5 Sekunden laufen, benötigen eine sichtbare Pause-/Stopp-Funktion.',
  }),
  c('2.3.1', 'A', '2.0', { en: 'Three Flashes or Below Threshold', de: 'Grenzwert von dreimaligem Blitzen oder weniger' }, 'manual', 'low', {
    en: 'Content must not flash more than three times per second, e.g. in promotional animations or videos.',
    de: 'Inhalte dürfen nicht häufiger als dreimal pro Sekunde blitzen, z. B. in Werbeanimationen oder Videos.',
  }),
  c('2.4.1', 'A', '2.0', { en: 'Bypass Blocks', de: 'Blöcke umgehen' }, 'partial', 'medium', {
    en: 'Provide a working "skip to content" link as the first focusable element and structure pages with landmarks (header, nav, main, footer).',
    de: 'Einen funktionierenden „Zum Inhalt springen“-Link als erstes fokussierbares Element anbieten und Seiten mit Landmarks (header, nav, main, footer) strukturieren.',
  }),
  c('2.4.2', 'A', '2.0', { en: 'Page Titled', de: 'Seite mit Titel versehen' }, 'partial', 'medium', {
    en: 'Give every page a unique, descriptive <title>, e.g. "Product name – Category – Shop name"; also reflect checkout steps in the title.',
    de: 'Jeder Seite einen eindeutigen, beschreibenden <title> geben, z. B. „Produktname – Kategorie – Shopname“; auch Checkout-Schritte im Titel abbilden.',
  }),
  c('2.4.3', 'A', '2.0', { en: 'Focus Order', de: 'Fokus-Reihenfolge' }, 'manual', 'high', {
    en: 'Keyboard focus must move in a logical order. When dialogs or off-canvas carts open, move focus into them and return it to the trigger when closed; avoid positive tabindex values.',
    de: 'Der Tastaturfokus muss sich in logischer Reihenfolge bewegen. Beim Öffnen von Dialogen oder Off-Canvas-Warenkörben den Fokus hineinsetzen und beim Schließen zum Auslöser zurückgeben; positive tabindex-Werte vermeiden.',
  }),
  c('2.4.4', 'A', '2.0', { en: 'Link Purpose (In Context)', de: 'Linkzweck (im Kontext)' }, 'partial', 'high', {
    en: 'Every link needs an accessible name that describes its target, especially icon links (cart, account, social media) and generic "more" links.',
    de: 'Jeder Link benötigt einen zugänglichen Namen, der sein Ziel beschreibt – besonders Icon-Links (Warenkorb, Konto, Social Media) und allgemeine „Mehr“-Links.',
  }),
  c('2.4.5', 'AA', '2.0', { en: 'Multiple Ways', de: 'Verschiedene Methoden' }, 'manual', 'low', {
    en: 'Offer at least two ways to find pages and products, e.g. navigation plus search or sitemap.',
    de: 'Mindestens zwei Wege anbieten, um Seiten und Produkte zu finden, z. B. Navigation plus Suche oder Sitemap.',
  }),
  c('2.4.6', 'AA', '2.0', { en: 'Headings and Labels', de: 'Überschriften und Beschriftungen' }, 'manual', 'medium', {
    en: 'Headings and form labels must describe the topic or purpose clearly, e.g. "Shipping address" instead of "Step 2".',
    de: 'Überschriften und Formularbeschriftungen müssen Thema oder Zweck klar beschreiben, z. B. „Lieferadresse“ statt „Schritt 2“.',
  }),
  c('2.4.7', 'AA', '2.0', { en: 'Focus Visible', de: 'Fokus sichtbar' }, 'manual', 'high', {
    en: 'Every focusable element needs a clearly visible focus indicator. Never remove the outline without a sufficiently contrasting replacement (e.g. :focus-visible styles).',
    de: 'Jedes fokussierbare Element benötigt einen deutlich sichtbaren Fokusindikator. Die Outline nie ohne kontrastreichen Ersatz entfernen (z. B. :focus-visible-Stile).',
  }),
  c('2.5.1', 'A', '2.1', { en: 'Pointer Gestures', de: 'Zeigergesten' }, 'manual', 'medium', {
    en: 'Functions that use multipoint or path-based gestures (pinch-zoom in galleries, swipe-only sliders) must also work with a single tap or click, e.g. arrow buttons.',
    de: 'Funktionen mit Mehrpunkt- oder pfadbasierten Gesten (Pinch-Zoom in Galerien, reine Wisch-Slider) müssen auch per einfachem Tippen oder Klicken bedienbar sein, z. B. über Pfeil-Buttons.',
  }),
  c('2.5.2', 'A', '2.1', { en: 'Pointer Cancellation', de: 'Zeigerabbruch' }, 'manual', 'low', {
    en: 'Trigger actions on the up-event (click), not on mousedown/touchstart, so users can cancel by moving the pointer away.',
    de: 'Aktionen beim Loslassen (click) auslösen, nicht bei mousedown/touchstart, damit Nutzer durch Wegbewegen des Zeigers abbrechen können.',
  }),
  c('2.5.3', 'A', '2.1', { en: 'Label in Name', de: 'Beschriftung im Namen' }, 'partial', 'medium', {
    en: 'The accessible name of a control must contain its visible label, ideally at the start, so speech-input users can activate it (e.g. aria-label must not replace "Add to cart" with something else).',
    de: 'Der zugängliche Name eines Bedienelements muss die sichtbare Beschriftung enthalten, idealerweise am Anfang, damit Sprachsteuerung funktioniert (z. B. darf ein aria-label „In den Warenkorb“ nicht durch anderen Text ersetzen).',
  }),
  c('2.5.4', 'A', '2.1', { en: 'Motion Actuation', de: 'Bewegungsaktivierung' }, 'manual', 'low', {
    en: 'Functions triggered by device motion (e.g. shake to undo) need a conventional UI alternative and must be possible to disable.',
    de: 'Durch Gerätebewegung ausgelöste Funktionen (z. B. Schütteln zum Rückgängigmachen) benötigen eine herkömmliche Bedienalternative und müssen deaktivierbar sein.',
  }),

  // ── Principle 3: Understandable ───────────────────────────────────────────
  c('3.1.1', 'A', '2.0', { en: 'Language of Page', de: 'Sprache der Seite' }, 'automated', 'medium', {
    en: 'Set the correct page language on the html element, e.g. <html lang="de">, and adjust it per language version of the shop.',
    de: 'Die korrekte Seitensprache im html-Element angeben, z. B. <html lang="de">, und je Sprachversion des Shops anpassen.',
  }),
  c('3.1.2', 'AA', '2.0', { en: 'Language of Parts', de: 'Sprache von Teilen' }, 'partial', 'low', {
    en: 'Mark passages in another language with a lang attribute, e.g. English product descriptions in a German shop.',
    de: 'Passagen in einer anderen Sprache mit einem lang-Attribut auszeichnen, z. B. englische Produktbeschreibungen in einem deutschen Shop.',
  }),
  c('3.2.1', 'A', '2.0', { en: 'On Focus', de: 'Bei Fokus' }, 'manual', 'medium', {
    en: 'Receiving focus must not trigger a change of context such as opening a new page, submitting a form or opening a pop-up.',
    de: 'Das Erhalten des Fokus darf keinen Kontextwechsel auslösen, etwa das Öffnen einer neuen Seite, das Absenden eines Formulars oder ein Pop-up.',
  }),
  c('3.2.2', 'A', '2.0', { en: 'On Input', de: 'Bei Eingabe' }, 'manual', 'high', {
    en: 'Changing a setting (variant select, sort order, country, quantity) must not cause an unexpected context change such as a page reload or redirect unless users are informed beforehand.',
    de: 'Das Ändern einer Einstellung (Variantenauswahl, Sortierung, Land, Menge) darf keinen unerwarteten Kontextwechsel wie Neuladen oder Weiterleitung auslösen, es sei denn, Nutzer werden vorher darauf hingewiesen.',
  }),
  c('3.2.3', 'AA', '2.0', { en: 'Consistent Navigation', de: 'Konsistente Navigation' }, 'manual', 'low', {
    en: 'Keep repeated navigation (header, main menu, footer) in the same relative order on all pages.',
    de: 'Wiederkehrende Navigation (Header, Hauptmenü, Footer) auf allen Seiten in derselben relativen Reihenfolge halten.',
  }),
  c('3.2.4', 'AA', '2.0', { en: 'Consistent Identification', de: 'Konsistente Erkennung' }, 'manual', 'low', {
    en: 'Label components with the same function consistently, e.g. the cart icon always has the same name and icon.',
    de: 'Komponenten mit gleicher Funktion einheitlich benennen, z. B. hat das Warenkorb-Icon immer denselben Namen und dasselbe Symbol.',
  }),
  c('3.3.1', 'A', '2.0', { en: 'Error Identification', de: 'Fehlererkennung' }, 'manual', 'high', {
    en: 'Identify input errors in text, next to the affected field, and associate the message programmatically (e.g. aria-describedby). Do not rely on red borders alone.',
    de: 'Eingabefehler in Textform beim betroffenen Feld benennen und die Meldung programmatisch verknüpfen (z. B. aria-describedby). Nicht nur rote Rahmen verwenden.',
  }),
  c('3.3.2', 'A', '2.0', { en: 'Labels or Instructions', de: 'Beschriftungen oder Anweisungen' }, 'partial', 'high', {
    en: 'Give every form field a visible label and indicate required fields and expected formats (e.g. date, postcode) before input. Placeholders alone are not enough.',
    de: 'Jedes Formularfeld mit einer sichtbaren Beschriftung versehen und Pflichtfelder sowie erwartete Formate (z. B. Datum, PLZ) vor der Eingabe angeben. Platzhalter allein reichen nicht.',
  }),
  c('3.3.3', 'AA', '2.0', { en: 'Error Suggestion', de: 'Fehlerempfehlung' }, 'manual', 'high', {
    en: 'When an error is detected and a correction is known, suggest it, e.g. "Please enter a 5-digit postcode" instead of "Invalid input".',
    de: 'Wird ein Fehler erkannt und ist eine Korrektur bekannt, diese vorschlagen, z. B. „Bitte eine fünfstellige PLZ eingeben“ statt „Ungültige Eingabe“.',
  }),
  c('3.3.4', 'AA', '2.0', { en: 'Error Prevention (Legal, Financial, Data)', de: 'Fehlervermeidung (rechtlich, finanziell, Daten)' }, 'manual', 'high', {
    en: 'Before a binding order is placed, show a review step where users can check and correct all data, or allow the order to be cancelled.',
    de: 'Vor einer verbindlichen Bestellung eine Übersicht anzeigen, in der Nutzer alle Angaben prüfen und korrigieren können, oder eine Stornierung ermöglichen.',
  }),

  // ── Principle 4: Robust ───────────────────────────────────────────────────
  c('4.1.1', 'A', '2.0', { en: 'Parsing', de: 'Syntaxanalyse' }, 'partial', 'low', {
    en: 'Use valid markup without duplicate IDs or improperly nested elements. (Considered always satisfied in WCAG 2.2, but still listed in EN 301 549 V3.2.1.)',
    de: 'Valides Markup ohne doppelte IDs und ohne fehlerhaft verschachtelte Elemente verwenden. (In WCAG 2.2 als stets erfüllt betrachtet, in EN 301 549 V3.2.1 aber weiterhin enthalten.)',
  }),
  c('4.1.2', 'A', '2.0', { en: 'Name, Role, Value', de: 'Name, Rolle, Wert' }, 'partial', 'high', {
    en: 'Custom components (variant pickers, accordions, tabs, off-canvas menus) must expose name, role and state to assistive technology. Prefer native HTML elements; otherwise use correct ARIA.',
    de: 'Eigene Komponenten (Variantenauswahl, Akkordeons, Tabs, Off-Canvas-Menüs) müssen Name, Rolle und Zustand an assistive Technologien übermitteln. Native HTML-Elemente bevorzugen, sonst korrektes ARIA verwenden.',
  }),
  c('4.1.3', 'AA', '2.1', { en: 'Status Messages', de: 'Statusmeldungen' }, 'manual', 'high', {
    en: 'Announce status messages such as "Added to cart", filter result counts or voucher feedback via live regions (role="status" or aria-live) without moving focus.',
    de: 'Statusmeldungen wie „In den Warenkorb gelegt“, Trefferzahlen nach Filterung oder Gutschein-Rückmeldungen über Live-Regionen (role="status" oder aria-live) ausgeben, ohne den Fokus zu verschieben.',
  }),
];

export const WCAG_CRITERIA: Record<string, WcagCriterion> = Object.fromEntries(LIST.map((x) => [x.id, x]));

/** All WCAG 2.1 A + AA criterion ids, sorted numerically. */
export const WCAG_21_AA_IDS: string[] = LIST.filter((x) => x.level !== 'AAA' && x.version !== '2.2')
  .map((x) => x.id)
  .sort(compareIds);

/** All criteria, sorted numerically by id. */
export function listCriteria(): WcagCriterion[] {
  return [...LIST].sort((a, b) => compareIds(a.id, b.id));
}
