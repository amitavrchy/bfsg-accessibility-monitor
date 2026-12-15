import type { BfsgPriority, LocalizedText, PageType } from '../types';

/**
 * Manual audit checklist: what axe-core cannot (fully) detect.
 * Check ids are persisted in the database — never rename an existing id.
 */
export type ManualCheckArea =
  | 'keyboard'
  | 'focus'
  | 'screen-reader'
  | 'visual'
  | 'forms'
  | 'media'
  | 'content'
  | 'checkout'
  | 'timing'
  | 'statement';

export interface ManualCheck {
  /** Stable kebab-case id (stored in DB — never rename). */
  id: string;
  area: ManualCheckArea;
  /** WCAG ids; must exist in WCAG_CRITERIA. */
  criteria: string[];
  /** Where especially relevant. */
  pageTypes?: PageType[];
  priority: BfsgPriority;
  title: LocalizedText;
  /** Concrete test steps, 1–3 sentences. */
  howToTest: LocalizedText;
}

export const MANUAL_CHECK_AREAS: ManualCheckArea[] = [
  'keyboard',
  'focus',
  'screen-reader',
  'visual',
  'forms',
  'checkout',
  'media',
  'timing',
  'content',
  'statement',
];

const JOURNEY: PageType[] = ['home', 'category', 'product', 'cart', 'checkout'];

export const MANUAL_CHECKS: ManualCheck[] = [
  // ── Keyboard ─────────────────────────────────────────────────────────────
  {
    id: 'keyboard-full-journey',
    area: 'keyboard',
    criteria: ['2.1.1'],
    pageTypes: JOURNEY,
    priority: 'high',
    title: { en: 'Complete purchase journey with keyboard only', de: 'Gesamter Kaufprozess nur mit Tastatur' },
    howToTest: {
      en: 'Without a mouse, go from the home page to a product, select a variant, add it to the cart, open the cart and proceed through checkout up to the final order button using Tab, Shift+Tab, Enter, Space and arrow keys. Every step must be possible.',
      de: 'Ohne Maus von der Startseite zu einem Produkt navigieren, Variante wählen, in den Warenkorb legen, Warenkorb öffnen und den Checkout bis zum Bestell-Button mit Tab, Umschalt+Tab, Enter, Leertaste und Pfeiltasten durchlaufen. Jeder Schritt muss möglich sein.',
    },
  },
  {
    id: 'keyboard-no-trap',
    area: 'keyboard',
    criteria: ['2.1.2'],
    pageTypes: ['home', 'product', 'cart', 'checkout'],
    priority: 'high',
    title: { en: 'No keyboard trap (cookie banner, modals, off-canvas cart)', de: 'Keine Tastaturfalle (Cookie-Banner, Modals, Off-Canvas-Warenkorb)' },
    howToTest: {
      en: 'Open the cookie banner, newsletter pop-up, quick view, off-canvas cart and embedded widgets (e.g. payment, maps) and try to leave them with Tab, Shift+Tab and Esc. Focus must never get stuck.',
      de: 'Cookie-Banner, Newsletter-Pop-up, Schnellansicht, Off-Canvas-Warenkorb und eingebettete Widgets (z. B. Zahlung, Karten) öffnen und versuchen, sie mit Tab, Umschalt+Tab und Esc zu verlassen. Der Fokus darf nie festhängen.',
    },
  },
  {
    id: 'keyboard-menu-dropdowns',
    area: 'keyboard',
    criteria: ['2.1.1', '4.1.2', '1.4.13'],
    pageTypes: ['home', 'category'],
    priority: 'high',
    title: { en: 'Mega menu and dropdowns operable by keyboard', de: 'Mega-Menü und Dropdowns per Tastatur bedienbar' },
    howToTest: {
      en: 'Open the main navigation, mega menu, filters and sort dropdowns with the keyboard. Submenus must open via Enter/Space (not only on hover), expose their expanded state, and close with Esc.',
      de: 'Hauptnavigation, Mega-Menü, Filter und Sortier-Dropdowns per Tastatur öffnen. Untermenüs müssen sich per Enter/Leertaste öffnen lassen (nicht nur per Hover), ihren Aufklappzustand ausgeben und sich mit Esc schließen.',
    },
  },
  {
    id: 'keyboard-character-shortcuts',
    area: 'keyboard',
    criteria: ['2.1.4'],
    priority: 'low',
    title: { en: 'Single-character shortcuts can be disabled', de: 'Einzeltasten-Kurzbefehle abschaltbar' },
    howToTest: {
      en: 'Check whether pressing single letter or number keys (outside input fields) triggers actions, e.g. search or chat widgets. If so, they must be disableable, remappable or active only on focus.',
      de: 'Prüfen, ob einzelne Buchstaben- oder Zifferntasten (außerhalb von Eingabefeldern) Aktionen auslösen, z. B. in Such- oder Chat-Widgets. Falls ja, müssen sie abschaltbar, neu belegbar oder nur bei Fokus aktiv sein.',
    },
  },

  // ── Focus ────────────────────────────────────────────────────────────────
  {
    id: 'focus-order-logical',
    area: 'focus',
    criteria: ['2.4.3', '1.3.2'],
    pageTypes: JOURNEY,
    priority: 'high',
    title: { en: 'Logical focus order, focus management in dialogs', de: 'Logische Fokusreihenfolge, Fokusmanagement in Dialogen' },
    howToTest: {
      en: 'Tab through each journey page and check that focus follows the visual reading order. When a dialog or off-canvas cart opens, focus must move into it and return to the trigger after closing.',
      de: 'Jede Seite des Kaufprozesses mit Tab durchlaufen und prüfen, ob der Fokus der visuellen Lesereihenfolge folgt. Beim Öffnen eines Dialogs oder Off-Canvas-Warenkorbs muss der Fokus hineinspringen und nach dem Schließen zum Auslöser zurückkehren.',
    },
  },
  {
    id: 'focus-visible-everywhere',
    area: 'focus',
    criteria: ['2.4.7', '1.4.11'],
    pageTypes: JOURNEY,
    priority: 'high',
    title: { en: 'Focus visible on all interactive elements', de: 'Fokus auf allen interaktiven Elementen sichtbar' },
    howToTest: {
      en: 'Tab through all pages and check that every link, button, form field and custom component (swatches, sliders, accordions) shows a clearly visible focus indicator with at least 3:1 contrast.',
      de: 'Alle Seiten mit Tab durchlaufen und prüfen, ob jeder Link, Button, jedes Formularfeld und jede eigene Komponente (Farbfelder, Slider, Akkordeons) einen deutlich sichtbaren Fokusindikator mit mindestens 3:1 Kontrast zeigt.',
    },
  },
  {
    id: 'focus-not-obscured',
    area: 'focus',
    criteria: ['2.4.7', '2.4.3'],
    pageTypes: JOURNEY,
    priority: 'medium',
    title: { en: 'Focused element not hidden by sticky header or banners', de: 'Fokussiertes Element nicht durch Sticky-Header oder Banner verdeckt' },
    howToTest: {
      en: 'With the cookie banner, sticky header, chat button and sticky add-to-cart bar visible, tab through the page. The focused element must never be completely hidden behind these overlays.',
      de: 'Bei sichtbarem Cookie-Banner, Sticky-Header, Chat-Button und Sticky-Warenkorbleiste die Seite mit Tab durchlaufen. Das fokussierte Element darf nie vollständig hinter diesen Überlagerungen verschwinden.',
    },
  },
  {
    id: 'skip-link-works',
    area: 'focus',
    criteria: ['2.4.1'],
    pageTypes: ['home', 'category', 'product'],
    priority: 'medium',
    title: { en: 'Skip link present and working', de: 'Skip-Link vorhanden und funktionsfähig' },
    howToTest: {
      en: 'Load the page and press Tab once: a visible "Skip to content" link must appear. Activating it must move focus to the main content so the next Tab lands there, not in the header.',
      de: 'Seite laden und einmal Tab drücken: Ein sichtbarer „Zum Inhalt springen“-Link muss erscheinen. Seine Aktivierung muss den Fokus in den Hauptinhalt setzen, sodass der nächste Tab dort landet und nicht im Header.',
    },
  },

  // ── Screen reader ────────────────────────────────────────────────────────
  {
    id: 'screen-reader-product-page',
    area: 'screen-reader',
    criteria: ['4.1.2', '1.3.1', '2.4.6'],
    pageTypes: ['product'],
    priority: 'high',
    title: { en: 'Product page with screen reader (variants, price)', de: 'Produktseite mit Screenreader (Varianten, Preis)' },
    howToTest: {
      en: 'With NVDA (Windows) or VoiceOver (macOS/iOS), navigate the product page: product name, price (including sale/original price), variant options and their selected state, stock status and add-to-cart button must be announced understandably.',
      de: 'Mit NVDA (Windows) oder VoiceOver (macOS/iOS) die Produktseite durchgehen: Produktname, Preis (inkl. Sale-/Streichpreis), Variantenoptionen und deren Auswahlzustand, Lagerstatus und Warenkorb-Button müssen verständlich vorgelesen werden.',
    },
  },
  {
    id: 'status-messages-announced',
    area: 'screen-reader',
    criteria: ['4.1.3'],
    pageTypes: ['product', 'category', 'cart', 'checkout'],
    priority: 'high',
    title: { en: 'Status messages announced (add to cart, filters, vouchers)', de: 'Statusmeldungen werden angesagt (Warenkorb, Filter, Gutscheine)' },
    howToTest: {
      en: 'With a screen reader, add a product to the cart, apply a filter and redeem a voucher. Confirmations, result counts and errors must be announced without the focus having to move to them.',
      de: 'Mit Screenreader ein Produkt in den Warenkorb legen, einen Filter anwenden und einen Gutschein einlösen. Bestätigungen, Trefferzahlen und Fehlermeldungen müssen angesagt werden, ohne dass der Fokus dorthin wandern muss.',
    },
  },
  {
    id: 'mini-cart-dialog-semantics',
    area: 'screen-reader',
    criteria: ['4.1.2', '2.4.3', '2.1.2'],
    pageTypes: ['product', 'cart'],
    priority: 'high',
    title: { en: 'Mini cart / off-canvas as accessible dialog', de: 'Mini-Warenkorb / Off-Canvas als zugänglicher Dialog' },
    howToTest: {
      en: 'Open the mini cart or off-canvas panel with a screen reader. It must be announced as a dialog with a name, background content must not be reachable while open, quantities and remove buttons must have clear names, and Esc must close it.',
      de: 'Mini-Warenkorb bzw. Off-Canvas-Panel mit Screenreader öffnen. Es muss als Dialog mit Namen angesagt werden, Hintergrundinhalte dürfen währenddessen nicht erreichbar sein, Mengen- und Entfernen-Buttons brauchen eindeutige Namen, und Esc muss es schließen.',
    },
  },
  {
    id: 'alt-text-meaningful',
    area: 'screen-reader',
    criteria: ['1.1.1'],
    pageTypes: ['home', 'category', 'product'],
    priority: 'high',
    title: { en: 'Alt texts are meaningful, decorative images hidden', de: 'Alternativtexte aussagekräftig, dekorative Bilder ausgeblendet' },
    howToTest: {
      en: 'Review alt texts of product images, banners, icons and logos: they must describe content or function (not file names like "IMG_1234" or "image"). Purely decorative images must have alt="" or be hidden from assistive technology.',
      de: 'Alternativtexte von Produktbildern, Bannern, Icons und Logos prüfen: Sie müssen Inhalt oder Funktion beschreiben (keine Dateinamen wie „IMG_1234“ oder „Bild“). Rein dekorative Bilder müssen alt="" haben oder für assistive Technologien ausgeblendet sein.',
    },
  },
  {
    id: 'image-gallery-carousel',
    area: 'screen-reader',
    criteria: ['2.2.2', '2.1.1', '4.1.2', '2.5.1'],
    pageTypes: ['home', 'product'],
    priority: 'medium',
    title: { en: 'Image gallery and sliders accessible and pausable', de: 'Bildergalerie und Slider zugänglich und pausierbar' },
    howToTest: {
      en: 'Operate the product gallery and home page sliders with keyboard and screen reader: slides must be reachable via buttons with names, the current slide identifiable, and auto-rotating sliders must have a visible pause control.',
      de: 'Produktgalerie und Startseiten-Slider mit Tastatur und Screenreader bedienen: Slides müssen über benannte Buttons erreichbar, die aktuelle Slide erkennbar und automatisch wechselnde Slider über eine sichtbare Pause-Funktion anhaltbar sein.',
    },
  },

  // ── Visual ───────────────────────────────────────────────────────────────
  {
    id: 'reflow-zoom-400',
    area: 'visual',
    criteria: ['1.4.10', '1.4.4'],
    pageTypes: JOURNEY,
    priority: 'high',
    title: { en: 'Reflow at 400% zoom / 320 px and text resize to 200%', de: 'Reflow bei 400 % Zoom / 320 px und Textvergrößerung auf 200 %' },
    howToTest: {
      en: 'Set the browser window to 1280 px width and zoom to 400%; all content and functions must be usable without horizontal scrolling. Also zoom to 200% and check that no text is cut off or overlapping.',
      de: 'Browserfenster auf 1280 px Breite einstellen und auf 400 % zoomen; alle Inhalte und Funktionen müssen ohne horizontales Scrollen nutzbar sein. Zusätzlich auf 200 % zoomen und prüfen, dass kein Text abgeschnitten wird oder überlappt.',
    },
  },
  {
    id: 'text-spacing',
    area: 'visual',
    criteria: ['1.4.12'],
    pageTypes: ['product', 'checkout'],
    priority: 'medium',
    title: { en: 'Text spacing can be increased without loss', de: 'Textabstände vergrößerbar ohne Informationsverlust' },
    howToTest: {
      en: 'Apply a text spacing bookmarklet (line height 1.5, paragraph spacing 2×, letter spacing 0.12, word spacing 0.16) and check buttons, navigation and badges for clipped or overlapping text.',
      de: 'Ein Textabstand-Bookmarklet anwenden (Zeilenhöhe 1,5, Absatzabstand 2×, Zeichenabstand 0,12, Wortabstand 0,16) und Buttons, Navigation und Badges auf abgeschnittenen oder überlappenden Text prüfen.',
    },
  },
  {
    id: 'hover-focus-content',
    area: 'visual',
    criteria: ['1.4.13'],
    pageTypes: ['home', 'category', 'product'],
    priority: 'medium',
    title: { en: 'Content on hover/focus (tooltips, flyouts)', de: 'Inhalte bei Hover/Fokus (Tooltips, Flyouts)' },
    howToTest: {
      en: 'Trigger tooltips, mini-cart flyouts and mega menus by hover and by focus. They must be closable with Esc without moving the pointer/focus, remain visible when the pointer moves onto them, and not disappear on their own.',
      de: 'Tooltips, Mini-Warenkorb-Flyouts und Mega-Menüs per Hover und per Fokus auslösen. Sie müssen mit Esc schließbar sein, ohne Zeiger/Fokus zu bewegen, sichtbar bleiben, wenn der Zeiger darauf wechselt, und dürfen nicht von selbst verschwinden.',
    },
  },
  {
    id: 'non-text-contrast',
    area: 'visual',
    criteria: ['1.4.11'],
    pageTypes: ['product', 'cart', 'checkout'],
    priority: 'high',
    title: { en: 'Contrast of form fields, icons and focus indicator', de: 'Kontrast von Formularfeldern, Icons und Fokusindikator' },
    howToTest: {
      en: 'Measure with a contrast checker: input borders, checkboxes/radios, quantity buttons, icon-only controls, selected variant state and focus indicator need at least 3:1 against adjacent colours.',
      de: 'Mit einem Kontrastprüfer messen: Rahmen von Eingabefeldern, Checkboxen/Radiobuttons, Mengen-Buttons, reine Icon-Bedienelemente, Auswahlzustand von Varianten und Fokusindikator benötigen mindestens 3:1 zu angrenzenden Farben.',
    },
  },
  {
    id: 'use-of-color',
    area: 'visual',
    criteria: ['1.4.1', '1.3.3'],
    pageTypes: ['category', 'product', 'checkout'],
    priority: 'medium',
    title: { en: 'Information not conveyed by colour alone', de: 'Informationen nicht nur über Farbe vermittelt' },
    howToTest: {
      en: 'View the pages in greyscale (e.g. browser devtools emulation). Sale prices, stock status, selected variants, required fields, errors and links must still be identifiable.',
      de: 'Seiten in Graustufen betrachten (z. B. Emulation in den Browser-Entwicklertools). Sale-Preise, Lagerstatus, gewählte Varianten, Pflichtfelder, Fehler und Links müssen weiterhin erkennbar sein.',
    },
  },
  {
    id: 'orientation-not-locked',
    area: 'visual',
    criteria: ['1.3.4'],
    priority: 'medium',
    title: { en: 'Orientation not locked', de: 'Bildschirmausrichtung nicht gesperrt' },
    howToTest: {
      en: 'On a smartphone and tablet, rotate between portrait and landscape on all journey pages. Content must adapt and remain usable in both orientations.',
      de: 'Auf Smartphone und Tablet auf allen Seiten des Kaufprozesses zwischen Hoch- und Querformat wechseln. Inhalte müssen sich anpassen und in beiden Ausrichtungen nutzbar bleiben.',
    },
  },
  {
    id: 'pointer-gestures',
    area: 'visual',
    criteria: ['2.5.1', '2.5.2', '2.5.4'],
    pageTypes: ['home', 'product'],
    priority: 'medium',
    title: { en: 'Pointer gestures, cancellation and motion actuation', de: 'Zeigergesten, Zeigerabbruch und Bewegungsaktivierung' },
    howToTest: {
      en: 'Check that swipe galleries, pinch-zoom and range sliders (e.g. price filter) also work with single taps/clicks, that actions fire on release (not on press), and that no function relies solely on shaking or tilting the device.',
      de: 'Prüfen, dass Wisch-Galerien, Pinch-Zoom und Bereichsregler (z. B. Preisfilter) auch per einfachem Tippen/Klicken funktionieren, Aktionen beim Loslassen (nicht beim Drücken) auslösen und keine Funktion nur durch Schütteln oder Neigen des Geräts erreichbar ist.',
    },
  },

  // ── Forms & checkout ─────────────────────────────────────────────────────
  {
    id: 'form-labels-instructions',
    area: 'forms',
    criteria: ['3.3.2', '2.4.6', '2.5.3'],
    pageTypes: ['checkout', 'cart'],
    priority: 'high',
    title: { en: 'Labels and instructions in checkout forms', de: 'Beschriftungen und Hinweise in Checkout-Formularen' },
    howToTest: {
      en: 'In the checkout, account registration and newsletter forms, check that every field has a visible, descriptive label (not only a placeholder), required fields are marked in text, and expected formats are stated before input.',
      de: 'In Checkout, Kontoregistrierung und Newsletter-Formular prüfen, dass jedes Feld eine sichtbare, beschreibende Beschriftung hat (nicht nur Platzhalter), Pflichtfelder in Textform gekennzeichnet und erwartete Formate vor der Eingabe angegeben sind.',
    },
  },
  {
    id: 'form-autocomplete',
    area: 'forms',
    criteria: ['1.3.5'],
    pageTypes: ['checkout'],
    priority: 'high',
    title: { en: 'Autocomplete on address and contact fields', de: 'Autovervollständigung bei Adress- und Kontaktfeldern' },
    howToTest: {
      en: 'Fill in the checkout address form using the browser\'s autofill. Name, e-mail, phone, street, postcode, city and country must be filled in correctly (correct autocomplete attributes).',
      de: 'Das Adressformular im Checkout über die Autofill-Funktion des Browsers ausfüllen. Name, E-Mail, Telefon, Straße, PLZ, Ort und Land müssen korrekt befüllt werden (korrekte autocomplete-Attribute).',
    },
  },
  {
    id: 'form-error-handling',
    area: 'forms',
    criteria: ['3.3.1', '3.3.3', '4.1.3'],
    pageTypes: ['checkout', 'cart'],
    priority: 'high',
    title: { en: 'Error identification and suggestions in checkout', de: 'Fehlererkennung und Korrekturvorschläge im Checkout' },
    howToTest: {
      en: 'Submit the checkout and registration forms empty and with invalid data (e-mail, postcode, voucher). Errors must be described in text next to the field, announced by a screen reader, and suggest a correction where possible.',
      de: 'Checkout- und Registrierungsformular leer und mit ungültigen Daten (E-Mail, PLZ, Gutschein) absenden. Fehler müssen in Textform beim Feld beschrieben, vom Screenreader angesagt werden und nach Möglichkeit eine Korrektur vorschlagen.',
    },
  },
  {
    id: 'on-input-no-context-change',
    area: 'forms',
    criteria: ['3.2.2', '3.2.1'],
    pageTypes: ['category', 'product', 'checkout'],
    priority: 'high',
    title: { en: 'No unexpected context change on input or focus', de: 'Kein unerwarteter Kontextwechsel bei Eingabe oder Fokus' },
    howToTest: {
      en: 'Change variant selects, sorting, filters, country and shipping options with the keyboard (arrow keys). The page must not reload, redirect or move focus unexpectedly unless the user is informed beforehand.',
      de: 'Variantenauswahl, Sortierung, Filter, Land und Versandoptionen per Tastatur (Pfeiltasten) ändern. Die Seite darf nicht unerwartet neu laden, weiterleiten oder den Fokus verschieben, sofern nicht vorher darauf hingewiesen wird.',
    },
  },
  {
    id: 'checkout-review-step',
    area: 'checkout',
    criteria: ['3.3.4'],
    pageTypes: ['checkout'],
    priority: 'high',
    title: { en: 'Review step before binding order', de: 'Prüfschritt vor verbindlicher Bestellung' },
    howToTest: {
      en: 'Go through the checkout to the final step. Before the binding "Buy now" button, all order data (items, addresses, payment, shipping, total) must be shown for review and be correctable.',
      de: 'Den Checkout bis zum letzten Schritt durchlaufen. Vor dem verbindlichen „Zahlungspflichtig bestellen“-Button müssen alle Bestelldaten (Artikel, Adressen, Zahlung, Versand, Gesamtsumme) zur Prüfung angezeigt und korrigierbar sein.',
    },
  },
  {
    id: 'checkout-payment-widgets',
    area: 'checkout',
    criteria: ['2.1.1', '4.1.2', '2.4.4'],
    pageTypes: ['checkout', 'cart'],
    priority: 'high',
    title: { en: 'Third-party payment widgets accessible (PayPal, Klarna, etc.)', de: 'Zahlungs-Widgets von Drittanbietern zugänglich (PayPal, Klarna usw.)' },
    howToTest: {
      en: 'Select each payment method with keyboard and screen reader, including express buttons and embedded iframes. Buttons must have names, iframes titles, and pop-up/redirect flows must be completable without a mouse.',
      de: 'Jede Zahlungsart mit Tastatur und Screenreader auswählen, einschließlich Express-Buttons und eingebetteter iframes. Buttons brauchen Namen, iframes Titel, und Pop-up-/Weiterleitungsabläufe müssen ohne Maus abschließbar sein.',
    },
  },
  {
    id: 'captcha-alternative',
    area: 'checkout',
    criteria: ['1.1.1', '2.1.1'],
    pageTypes: ['checkout'],
    priority: 'medium',
    title: { en: 'CAPTCHA has an accessible alternative', de: 'CAPTCHA mit barrierefreier Alternative' },
    howToTest: {
      en: 'Check registration, contact and checkout forms for CAPTCHAs. If present, there must be an alternative (e.g. audio, non-visual challenge or invisible bot protection) that works with keyboard and screen reader.',
      de: 'Registrierungs-, Kontakt- und Checkout-Formulare auf CAPTCHAs prüfen. Falls vorhanden, muss es eine Alternative geben (z. B. Audio, nicht-visuelle Aufgabe oder unsichtbarer Bot-Schutz), die mit Tastatur und Screenreader funktioniert.',
    },
  },

  // ── Timing ───────────────────────────────────────────────────────────────
  {
    id: 'session-timeout',
    area: 'timing',
    criteria: ['2.2.1'],
    pageTypes: ['checkout', 'cart'],
    priority: 'medium',
    title: { en: 'Session and cart timeouts adjustable', de: 'Sitzungs- und Warenkorb-Timeouts anpassbar' },
    howToTest: {
      en: 'Stay idle in the checkout (e.g. 20 minutes) and check for countdowns or reserved-cart timers. Users must be warned before expiry and be able to extend the time, or entered data must be preserved.',
      de: 'Im Checkout untätig bleiben (z. B. 20 Minuten) und auf Countdowns oder Reservierungs-Timer achten. Nutzer müssen vor Ablauf gewarnt werden und die Zeit verlängern können, oder eingegebene Daten müssen erhalten bleiben.',
    },
  },
  {
    id: 'auto-moving-content',
    area: 'timing',
    criteria: ['2.2.2', '2.3.1'],
    pageTypes: ['home', 'category', 'product'],
    priority: 'medium',
    title: { en: 'Moving content can be paused (sliders, tickers, animations)', de: 'Bewegte Inhalte pausierbar (Slider, Laufbänder, Animationen)' },
    howToTest: {
      en: 'Find auto-playing sliders, announcement tickers, countdowns and animations running longer than 5 seconds; each needs a visible pause/stop control. Also check that nothing flashes more than three times per second.',
      de: 'Automatisch laufende Slider, Ankündigungs-Laufbänder, Countdowns und Animationen mit mehr als 5 Sekunden Laufzeit suchen; jede benötigt eine sichtbare Pause-/Stopp-Funktion. Zudem prüfen, dass nichts häufiger als dreimal pro Sekunde blitzt.',
    },
  },

  // ── Media ────────────────────────────────────────────────────────────────
  {
    id: 'video-captions',
    area: 'media',
    criteria: ['1.2.2', '1.2.4'],
    pageTypes: ['home', 'product'],
    priority: 'medium',
    title: { en: 'Captions for product and brand videos', de: 'Untertitel für Produkt- und Markenvideos' },
    howToTest: {
      en: 'Play every video containing speech and switch on captions. Captions must be present, synchronised and accurate (not unreviewed auto-captions); live streams need live captions.',
      de: 'Jedes Video mit Sprache abspielen und Untertitel einschalten. Untertitel müssen vorhanden, synchron und korrekt sein (keine ungeprüften automatischen Untertitel); Live-Streams benötigen Live-Untertitel.',
    },
  },
  {
    id: 'video-audio-description',
    area: 'media',
    criteria: ['1.2.1', '1.2.3', '1.2.5'],
    pageTypes: ['product'],
    priority: 'low',
    title: { en: 'Audio description or text alternative for videos', de: 'Audiodeskription oder Textalternative für Videos' },
    howToTest: {
      en: 'Watch videos with the sound off and then listen without the picture. Information shown only visually (e.g. product features as on-screen text) must also be available via audio description or a text alternative; silent videos need a text description.',
      de: 'Videos ohne Ton ansehen und anschließend ohne Bild anhören. Nur visuell gezeigte Informationen (z. B. eingeblendete Produktmerkmale) müssen auch per Audiodeskription oder Textalternative verfügbar sein; stumme Videos benötigen eine Textbeschreibung.',
    },
  },
  {
    id: 'autoplay-audio-control',
    area: 'media',
    criteria: ['1.4.2'],
    pageTypes: ['home', 'product'],
    priority: 'medium',
    title: { en: 'Auto-playing audio can be stopped', de: 'Automatisch abgespielter Ton abschaltbar' },
    howToTest: {
      en: 'Load pages with videos or background media. Audio must not start automatically for more than 3 seconds, or a mute/pause control must be the first reachable element.',
      de: 'Seiten mit Videos oder Hintergrundmedien laden. Ton darf nicht länger als 3 Sekunden automatisch abspielen, oder eine Stumm-/Pause-Funktion muss als erstes Element erreichbar sein.',
    },
  },

  // ── Content & navigation ─────────────────────────────────────────────────
  {
    id: 'consistent-navigation',
    area: 'content',
    criteria: ['3.2.3', '3.2.4'],
    priority: 'low',
    title: { en: 'Consistent navigation and identification', de: 'Konsistente Navigation und Bezeichnung' },
    howToTest: {
      en: 'Compare header, main menu and footer across journey pages: order must be identical and recurring functions (cart, search, account) must use the same names and icons everywhere, including in the checkout.',
      de: 'Header, Hauptmenü und Footer über die Seiten des Kaufprozesses vergleichen: Die Reihenfolge muss gleich sein, und wiederkehrende Funktionen (Warenkorb, Suche, Konto) müssen überall dieselben Namen und Icons verwenden, auch im Checkout.',
    },
  },
  {
    id: 'multiple-ways',
    area: 'content',
    criteria: ['2.4.5'],
    pageTypes: ['home', 'search', 'category'],
    priority: 'low',
    title: { en: 'Multiple ways to find products', de: 'Mehrere Wege, Produkte zu finden' },
    howToTest: {
      en: 'Verify that products and content pages can be found in at least two ways, e.g. category navigation and a working, accessible search (or sitemap).',
      de: 'Prüfen, dass Produkte und Inhaltsseiten auf mindestens zwei Wegen auffindbar sind, z. B. über Kategorienavigation und eine funktionierende, zugängliche Suche (oder Sitemap).',
    },
  },
  {
    id: 'headings-labels-descriptive',
    area: 'content',
    criteria: ['2.4.6', '2.4.2', '1.3.1', '2.4.4'],
    pageTypes: JOURNEY,
    priority: 'medium',
    title: { en: 'Headings, page titles and link texts descriptive', de: 'Überschriften, Seitentitel und Linktexte aussagekräftig' },
    howToTest: {
      en: 'Use a screen reader\'s headings and links list (or a browser extension): headings must reflect the page structure, page titles must identify the page/checkout step, and link texts must be understandable out of context.',
      de: 'Überschriften- und Linkliste des Screenreaders (oder einer Browser-Erweiterung) nutzen: Überschriften müssen die Seitenstruktur abbilden, Seitentitel die Seite bzw. den Checkout-Schritt benennen und Linktexte auch ohne Kontext verständlich sein.',
    },
  },
  {
    id: 'understandable-service-info',
    area: 'content',
    criteria: ['3.1.2', '2.4.6'],
    pageTypes: ['product', 'checkout', 'terms', 'withdrawal'],
    priority: 'medium',
    title: { en: 'Service information understandable (shipping, returns, costs)', de: 'Informationen zur Dienstleistung verständlich (Versand, Widerruf, Kosten)' },
    howToTest: {
      en: 'Check that key purchase information (total price incl. shipping, delivery time, payment, withdrawal/returns) is clearly worded, structured with headings and lists, available as text (not only images/PDFs), and marked with the correct language.',
      de: 'Prüfen, dass zentrale Kaufinformationen (Gesamtpreis inkl. Versand, Lieferzeit, Zahlung, Widerruf/Rücksendung) klar formuliert, mit Überschriften und Listen gegliedert, als Text (nicht nur als Bild/PDF) verfügbar und mit der korrekten Sprache ausgezeichnet sind.',
    },
  },

  // ── Accessibility statement ──────────────────────────────────────────────
  {
    id: 'statement-present-linked',
    area: 'statement',
    criteria: ['2.4.5', '3.2.3'],
    pageTypes: ['accessibility', 'home'],
    priority: 'high',
    title: { en: 'Accessibility statement present and linked on every page', de: 'Barrierefreiheitserklärung vorhanden und auf jeder Seite verlinkt' },
    howToTest: {
      en: 'Check that a "Barrierefreiheit"/accessibility statement link is reachable from every page (typically the footer, including in the checkout) and that the statement page itself is accessible.',
      de: 'Prüfen, dass ein Link zur Barrierefreiheitserklärung von jeder Seite aus erreichbar ist (typischerweise im Footer, auch im Checkout) und die Erklärungsseite selbst barrierefrei ist.',
    },
  },
  {
    id: 'statement-bfsg-content',
    area: 'statement',
    criteria: ['3.3.2'],
    pageTypes: ['accessibility'],
    priority: 'high',
    title: { en: 'Statement contains BFSG-required information', de: 'Erklärung enthält die nach BFSG erforderlichen Angaben' },
    howToTest: {
      en: 'Read the statement: it must describe the service, explain how accessibility requirements are met (incl. known limitations), provide a contact/feedback option and name the responsible market surveillance authority, in understandable language.',
      de: 'Erklärung lesen: Sie muss die Dienstleistung beschreiben, erläutern, wie die Barrierefreiheitsanforderungen erfüllt werden (inkl. bekannter Einschränkungen), eine Kontakt-/Feedbackmöglichkeit bieten und die zuständige Marktüberwachungsbehörde nennen – in verständlicher Sprache.',
    },
  },
];

export function getManualCheck(id: string): ManualCheck | undefined {
  return MANUAL_CHECKS.find((c) => c.id === id);
}

/** All manual checks, optionally filtered by area, in catalogue order. */
export function listManualChecks(area?: ManualCheckArea): ManualCheck[] {
  return area ? MANUAL_CHECKS.filter((c) => c.area === area) : [...MANUAL_CHECKS];
}
