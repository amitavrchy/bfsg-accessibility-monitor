import type { LocalizedText, Platform } from '../types';
import { WCAG_CRITERIA } from './criteria';

export type ShopPlatform = Exclude<Platform, 'generic'>;

export interface RuleGuidance {
  /** Short human name of the problem. */
  title: LocalizedText;
  /** 1–3 sentences: how to fix. */
  fix: LocalizedText;
  /** Concrete per-platform hint where meaningful. */
  platforms?: Partial<Record<ShopPlatform, LocalizedText>>;
}

type P = Partial<Record<ShopPlatform, LocalizedText>>;

const g = (titleEn: string, titleDe: string, fixEn: string, fixDe: string, platforms?: P): RuleGuidance => ({
  title: { en: titleEn, de: titleDe },
  fix: { en: fixEn, de: fixDe },
  ...(platforms ? { platforms } : {}),
});

const t = (en: string, de: string): LocalizedText => ({ en, de });

/** Shared platform hints for ARIA/markup issues that usually live in theme templates or apps. */
const THEME_MARKUP: P = {
  shopify: t(
    'Locate the element under Online Store > Themes > Edit code (sections/*.liquid, snippets/*.liquid). If it is injected by an app, ask the app vendor for a fix.',
    'Element unter Onlineshop > Themes > Code bearbeiten suchen (sections/*.liquid, snippets/*.liquid). Stammt es von einer App, den App-Anbieter um eine Korrektur bitten.',
  ),
  shopware: t(
    'Override the corresponding Storefront Twig block in your theme plugin (src/Resources/views/storefront/...). If an extension renders it, contact its vendor.',
    'Den entsprechenden Storefront-Twig-Block im Theme-Plugin überschreiben (src/Resources/views/storefront/...). Wird es von einer Erweiterung ausgegeben, deren Hersteller kontaktieren.',
  ),
  woocommerce: t(
    'Fix it in a child theme: copy the template into your-child-theme/woocommerce/ (or the theme part) and adjust it. If a plugin outputs it, report it to the plugin author.',
    'Im Child-Theme korrigieren: Template nach child-theme/woocommerce/ (bzw. das Theme-Template) kopieren und anpassen. Gibt ein Plugin es aus, an den Plugin-Autor melden.',
  ),
};

const IMAGE_ALT: P = {
  shopify: t(
    'Products > select product > click the media item > "Add alt text". For theme images: Online Store > Themes > Customize > image block > alt text field (if the theme offers one), or edit sections/*.liquid to output image.alt.',
    'Produkte > Produkt wählen > Medium anklicken > „Alt-Text hinzufügen“. Für Theme-Bilder: Onlineshop > Themes > Anpassen > Bild-Block > Alt-Text-Feld (falls vom Theme angeboten) oder in sections/*.liquid image.alt ausgeben.',
  ),
  shopware: t(
    'Administration > Content > Media: select the image and fill in "Alt text" (and title). Shopping Experiences image elements use the media alt text.',
    'Administration > Inhalte > Medien: Bild auswählen und „Alternativtext“ (sowie Titel) pflegen. Bild-Elemente in Erlebniswelten verwenden den Alternativtext des Mediums.',
  ),
  woocommerce: t(
    'Media > Library: open the image and fill in "Alternative Text". For product galleries, edit the product images in the same way; check page builder image widgets separately.',
    'Medien > Mediathek: Bild öffnen und „Alternativtext“ ausfüllen. Für Produktgalerien die Produktbilder ebenso pflegen; Bild-Widgets von Page-Buildern separat prüfen.',
  ),
};

export const RULE_GUIDANCE: Record<string, RuleGuidance> = {
  // ── Contrast & colour ────────────────────────────────────────────────────
  'color-contrast': g(
    'Insufficient colour contrast',
    'Unzureichender Farbkontrast',
    'Increase the contrast between text and background to at least 4.5:1 (3:1 for large text). Typical culprits: light grey text, sale badges, placeholders, prices and text on banner images.',
    'Kontrast zwischen Text und Hintergrund auf mindestens 4,5:1 erhöhen (3:1 bei großem Text). Typische Fälle: hellgraue Schrift, Sale-Badges, Platzhalter, Preise und Text auf Bannerbildern.',
    {
      shopify: t(
        'Online Store > Themes > Customize > Theme settings > Colors: adjust the colour schemes for text, buttons and badges. Check every colour scheme used in sections.',
        'Onlineshop > Themes > Anpassen > Theme-Einstellungen > Farben: Farbschemata für Text, Buttons und Badges anpassen. Alle in Abschnitten verwendeten Farbschemata prüfen.',
      ),
      shopware: t(
        'Administration > Content > Themes > your theme > Colours: adjust primary/secondary, text and button colours; for finer control override SCSS variables in the theme plugin.',
        'Administration > Inhalte > Themes > eigenes Theme > Farben: Primär-/Sekundär-, Text- und Buttonfarben anpassen; für Feinanpassungen SCSS-Variablen im Theme-Plugin überschreiben.',
      ),
      woocommerce: t(
        'Appearance > Customize (or Site Editor > Styles for block themes) > Colours; for remaining cases add CSS in the child theme.',
        'Design > Customizer (bzw. Website-Editor > Stile bei Block-Themes) > Farben; verbleibende Fälle per CSS im Child-Theme korrigieren.',
      ),
    },
  ),
  'link-in-text-block': g(
    'Link only distinguishable by colour',
    'Link nur durch Farbe erkennbar',
    'Make links within text distinguishable without colour, e.g. by underlining them, or ensure 3:1 contrast to surrounding text plus a non-colour indicator on hover and focus.',
    'Links im Fließtext nicht nur über Farbe kenntlich machen, z. B. durch Unterstreichung, oder 3:1 Kontrast zum umgebenden Text plus nicht-farbliche Hervorhebung bei Hover und Fokus sicherstellen.',
    {
      shopify: t(
        'Add `text-decoration: underline` for links in rich text (e.g. .rte a) in assets/base.css or via Customize > Theme settings > Custom CSS.',
        '`text-decoration: underline` für Links in Fließtext (z. B. .rte a) in assets/base.css oder über Anpassen > Theme-Einstellungen > Benutzerdefiniertes CSS ergänzen.',
      ),
      shopware: t(
        'Override the link styles for CMS text elements in the theme SCSS (e.g. .cms-element-text a) to show an underline.',
        'Link-Stile für CMS-Textelemente im Theme-SCSS überschreiben (z. B. .cms-element-text a), sodass eine Unterstreichung angezeigt wird.',
      ),
      woocommerce: t(
        'Appearance > Customize > Additional CSS (or child theme style.css): underline links inside content, e.g. `.entry-content a { text-decoration: underline; }`.',
        'Design > Customizer > Zusätzliches CSS (oder style.css im Child-Theme): Links im Inhalt unterstreichen, z. B. `.entry-content a { text-decoration: underline; }`.',
      ),
    },
  ),

  // ── Text alternatives ────────────────────────────────────────────────────
  'image-alt': g(
    'Image without alternative text',
    'Bild ohne Alternativtext',
    'Add an alt attribute to every <img>: describe the content or function for informative images (e.g. product name and variant), use alt="" for purely decorative images.',
    'Jedem <img> ein alt-Attribut geben: bei informativen Bildern Inhalt oder Funktion beschreiben (z. B. Produktname und Variante), bei rein dekorativen Bildern alt="" setzen.',
    IMAGE_ALT,
  ),
  'input-image-alt': g(
    'Image button without alternative text',
    'Grafischer Button ohne Alternativtext',
    'Give <input type="image"> an alt attribute describing the action, e.g. alt="Search".',
    '<input type="image"> ein alt-Attribut geben, das die Aktion beschreibt, z. B. alt="Suchen".',
  ),
  'role-img-alt': g(
    'Element with role="img" has no text alternative',
    'Element mit role="img" ohne Textalternative',
    'Add aria-label or aria-labelledby to elements with role="img", or hide them with aria-hidden="true" if decorative.',
    'Elementen mit role="img" ein aria-label oder aria-labelledby geben bzw. sie mit aria-hidden="true" ausblenden, wenn sie dekorativ sind.',
  ),
  'svg-img-alt': g(
    'SVG graphic without text alternative',
    'SVG-Grafik ohne Textalternative',
    'Give informative SVGs with role="img" a <title> or aria-label; mark decorative icons with aria-hidden="true" and focusable="false".',
    'Informativen SVGs mit role="img" einen <title> oder ein aria-label geben; dekorative Icons mit aria-hidden="true" und focusable="false" auszeichnen.',
    THEME_MARKUP,
  ),
  'object-alt': g(
    'Embedded object without text alternative',
    'Eingebettetes Objekt ohne Textalternative',
    'Provide a text alternative for <object> elements via aria-label, title or fallback content.',
    '<object>-Elementen über aria-label, title oder Ersatzinhalt eine Textalternative geben.',
  ),
  'area-alt': g(
    'Image map area without alternative text',
    'Image-Map-Bereich ohne Alternativtext',
    'Give every <area> of an image map an alt text describing the link target.',
    'Jedem <area> einer Image-Map einen Alternativtext geben, der das Linkziel beschreibt.',
  ),
  'image-redundant-alt': g(
    'Alt text repeats surrounding text',
    'Alternativtext wiederholt umgebenden Text',
    'Avoid repeating the adjacent link or caption text in the alt attribute; use alt="" if the image adds no information.',
    'Den benachbarten Link- oder Bildunterschriftstext nicht im alt-Attribut wiederholen; alt="" setzen, wenn das Bild keine zusätzliche Information liefert.',
  ),
  'server-side-image-map': g(
    'Server-side image map',
    'Serverseitige Image-Map',
    'Replace server-side image maps (ismap) with client-side maps or regular links that are keyboard accessible.',
    'Serverseitige Image-Maps (ismap) durch clientseitige Maps oder normale, tastaturbedienbare Links ersetzen.',
  ),

  // ── Names of interactive elements ────────────────────────────────────────
  'link-name': g(
    'Link without accessible name',
    'Link ohne zugänglichen Namen',
    'Give every link discernible text. Icon links (cart, account, wishlist, social media) need visually hidden text or an aria-label; image links need alt text on the image.',
    'Jedem Link einen erkennbaren Text geben. Icon-Links (Warenkorb, Konto, Merkzettel, Social Media) benötigen visuell versteckten Text oder ein aria-label; Bild-Links einen Alternativtext am Bild.',
    {
      shopify: t(
        'Typical sources: header icons in sections/header.liquid and social icons in sections/footer.liquid. Add <span class="visually-hidden">…</span> (most Shopify themes ship this class) inside the link.',
        'Typische Quellen: Header-Icons in sections/header.liquid und Social-Icons in sections/footer.liquid. Im Link <span class="visually-hidden">…</span> ergänzen (die meisten Shopify-Themes bringen diese Klasse mit).',
      ),
      shopware: t(
        'Override the relevant blocks (e.g. layout/header/actions/*.html.twig, layout/footer) in the theme plugin and add text with the "visually-hidden" class or an aria-label using a snippet translation.',
        'Die betroffenen Blöcke (z. B. layout/header/actions/*.html.twig, layout/footer) im Theme-Plugin überschreiben und Text mit der Klasse „visually-hidden“ oder ein aria-label über einen Textbaustein ergänzen.',
      ),
      woocommerce: t(
        'Check header/footer templates or menu items in the child theme; for menu icons, enter a navigation label. Screen-reader-only text can use the WordPress class "screen-reader-text".',
        'Header-/Footer-Templates bzw. Menüpunkte im Child-Theme prüfen; bei Menü-Icons eine Navigationsbeschriftung eintragen. Für reinen Screenreader-Text die WordPress-Klasse „screen-reader-text“ verwenden.',
      ),
    },
  ),
  'button-name': g(
    'Button without accessible name',
    'Button ohne zugänglichen Namen',
    'Give every button a discernible name — visible text, visually hidden text or aria-label. Common cases: close (×), quantity +/−, slider arrows, search and menu toggles.',
    'Jedem Button einen erkennbaren Namen geben – sichtbaren Text, visuell versteckten Text oder aria-label. Häufige Fälle: Schließen (×), Menge +/−, Slider-Pfeile, Such- und Menü-Toggles.',
    {
      shopify: t(
        'Search in snippets/ and sections/ (e.g. quantity-input, cart-drawer, header) for icon-only <button> elements and add visually hidden text; use translation keys from locales/*.json.',
        'In snippets/ und sections/ (z. B. quantity-input, cart-drawer, header) nach reinen Icon-<button>-Elementen suchen und visuell versteckten Text ergänzen; Übersetzungsschlüssel aus locales/*.json verwenden.',
      ),
      shopware: t(
        'Override the Twig block of the affected button (e.g. off-canvas close, quantity select, slider controls) and add an aria-label via a snippet ({{ "…"|trans }}).',
        'Den Twig-Block des betroffenen Buttons überschreiben (z. B. Off-Canvas-Schließen, Mengenauswahl, Slider-Steuerung) und ein aria-label über einen Textbaustein ({{ "…"|trans }}) ergänzen.',
      ),
      woocommerce: t(
        'Override the template in your child theme (e.g. woocommerce/global/quantity-input.php or theme header parts) and add text with the class "screen-reader-text".',
        'Template im Child-Theme überschreiben (z. B. woocommerce/global/quantity-input.php oder Header-Teile des Themes) und Text mit der Klasse „screen-reader-text“ ergänzen.',
      ),
    },
  ),
  'input-button-name': g(
    'Input button without accessible name',
    'Eingabe-Button ohne zugänglichen Namen',
    'Give <input type="button|submit|reset"> a non-empty value or aria-label.',
    '<input type="button|submit|reset"> einen nicht leeren value oder ein aria-label geben.',
  ),
  'aria-command-name': g(
    'ARIA command without accessible name',
    'ARIA-Bedienelement ohne zugänglichen Namen',
    'Elements with role="button", "link" or "menuitem" need text content, aria-label or aria-labelledby.',
    'Elemente mit role="button", „link“ oder „menuitem“ benötigen Textinhalt, aria-label oder aria-labelledby.',
    THEME_MARKUP,
  ),
  'aria-input-field-name': g(
    'ARIA input field without accessible name',
    'ARIA-Eingabefeld ohne zugänglichen Namen',
    'Custom input widgets (role="combobox", "textbox", "slider", "spinbutton", "listbox", "searchbox") need a name via aria-label or aria-labelledby.',
    'Eigene Eingabe-Widgets (role="combobox", „textbox“, „slider“, „spinbutton“, „listbox“, „searchbox“) benötigen einen Namen über aria-label oder aria-labelledby.',
  ),
  'aria-toggle-field-name': g(
    'ARIA toggle without accessible name',
    'ARIA-Umschalter ohne zugänglichen Namen',
    'Custom checkboxes, switches, radios and menuitemcheckboxes need an accessible name, e.g. via aria-labelledby pointing to the visible label.',
    'Eigene Checkboxen, Switches, Radiobuttons und menuitemcheckbox-Elemente benötigen einen zugänglichen Namen, z. B. über aria-labelledby mit Verweis auf die sichtbare Beschriftung.',
  ),
  'aria-dialog-name': g(
    'Dialog without accessible name',
    'Dialog ohne zugänglichen Namen',
    'Give role="dialog"/"alertdialog" elements (cart drawer, quick view, newsletter pop-up) a name with aria-labelledby referencing the dialog heading.',
    'Elementen mit role="dialog"/"alertdialog" (Warenkorb-Drawer, Schnellansicht, Newsletter-Pop-up) über aria-labelledby mit Verweis auf die Dialogüberschrift einen Namen geben.',
  ),
  'aria-treeitem-name': g(
    'Tree item without accessible name',
    'Baumelement ohne zugänglichen Namen',
    'Give every role="treeitem" element (e.g. in category trees) a text or aria-label.',
    'Jedem Element mit role="treeitem" (z. B. in Kategoriebäumen) einen Text oder ein aria-label geben.',
  ),
  'aria-tooltip-name': g(
    'Tooltip without accessible name',
    'Tooltip ohne zugänglichen Namen',
    'Ensure role="tooltip" elements contain text or have aria-label/aria-labelledby.',
    'Sicherstellen, dass Elemente mit role="tooltip" Text enthalten oder aria-label/aria-labelledby besitzen.',
  ),
  'aria-progressbar-name': g(
    'Progress bar without accessible name',
    'Fortschrittsbalken ohne zugänglichen Namen',
    'Give role="progressbar" elements (e.g. free-shipping progress, checkout steps) an aria-label or aria-labelledby.',
    'Elementen mit role="progressbar" (z. B. Fortschritt bis zum Gratisversand, Checkout-Schritte) ein aria-label oder aria-labelledby geben.',
  ),
  'aria-meter-name': g(
    'Meter without accessible name',
    'Messanzeige ohne zugänglichen Namen',
    'Give role="meter" elements (e.g. stock level indicators) an aria-label or aria-labelledby.',
    'Elementen mit role="meter" (z. B. Lagerbestandsanzeigen) ein aria-label oder aria-labelledby geben.',
  ),
  'summary-name': g(
    'Summary element without accessible name',
    'summary-Element ohne zugänglichen Namen',
    'Give every <summary> (accordion header, e.g. product details or FAQ) visible text.',
    'Jedem <summary> (Akkordeon-Kopf, z. B. Produktdetails oder FAQ) einen sichtbaren Text geben.',
  ),
  'frame-title': g(
    'Frame without title',
    'Frame ohne Titel',
    'Give every <iframe> a descriptive title attribute, e.g. title="Product video" or "PayPal payment"; hide purely technical iframes with aria-hidden and tabindex="-1" only if they contain nothing interactive.',
    'Jedem <iframe> ein beschreibendes title-Attribut geben, z. B. title="Produktvideo" oder „PayPal-Zahlung“; rein technische iframes nur dann mit aria-hidden und tabindex="-1" ausblenden, wenn sie nichts Interaktives enthalten.',
    {
      shopify: t(
        'For videos embedded via theme sections, add a title to the iframe in sections/*.liquid or snippets (e.g. video embeds). Iframes from apps or payment providers must be fixed by the vendor.',
        'Bei Videos aus Theme-Abschnitten dem iframe in sections/*.liquid bzw. Snippets (z. B. Video-Einbettungen) einen title geben. iframes von Apps oder Zahlungsanbietern muss der Anbieter korrigieren.',
      ),
      shopware: t(
        'For YouTube/Vimeo CMS elements, override the corresponding Twig template (element/cms-element-youtube-video / -vimeo-video) and add a title attribute.',
        'Für YouTube-/Vimeo-CMS-Elemente das entsprechende Twig-Template (element/cms-element-youtube-video / -vimeo-video) überschreiben und ein title-Attribut ergänzen.',
      ),
      woocommerce: t(
        'For oEmbeds, recent WordPress versions add titles automatically; for manual embeds add title="…" in the block or HTML. Plugin iframes (maps, payments) must be fixed by the plugin vendor.',
        'Bei oEmbeds ergänzt WordPress in aktuellen Versionen den Titel automatisch; bei manuellen Einbettungen title="…" im Block bzw. HTML ergänzen. Plugin-iframes (Karten, Zahlungen) muss der Plugin-Anbieter korrigieren.',
      ),
    },
  ),
  'frame-focusable-content': g(
    'Frame with focusable content is removed from tab order',
    'Frame mit fokussierbarem Inhalt aus der Tab-Reihenfolge entfernt',
    'Do not set tabindex="-1" on iframes that contain interactive content; keyboard users must be able to reach it.',
    'Kein tabindex="-1" auf iframes setzen, die interaktive Inhalte enthalten; Tastaturnutzer müssen diese erreichen können.',
  ),

  // ── Forms ────────────────────────────────────────────────────────────────
  label: g(
    'Form field without label',
    'Formularfeld ohne Beschriftung',
    'Associate a visible <label for="…"> with every input (search, newsletter, quantity, checkout fields). Placeholders and aria-label alone are not sufficient for sighted users.',
    'Jedem Eingabefeld (Suche, Newsletter, Menge, Checkout-Felder) ein sichtbares <label for="…"> zuordnen. Platzhalter oder aria-label allein reichen für sehende Nutzer nicht aus.',
    {
      shopify: t(
        'Typical places: search (snippets/header-search or predictive-search), newsletter (sections/newsletter.liquid, footer) and quantity inputs. Note: the checkout itself is controlled by Shopify, not the theme.',
        'Typische Stellen: Suche (snippets/header-search bzw. predictive-search), Newsletter (sections/newsletter.liquid, Footer) und Mengenfelder. Hinweis: Den Checkout selbst steuert Shopify, nicht das Theme.',
      ),
      shopware: t(
        'Override the form blocks in the theme plugin (e.g. layout/header/search.html.twig, component/address/address-personal.html.twig) so each field has a <label> bound via id.',
        'Formularblöcke im Theme-Plugin überschreiben (z. B. layout/header/search.html.twig, component/address/address-personal.html.twig), sodass jedes Feld ein per id verknüpftes <label> hat.',
      ),
      woocommerce: t(
        'Checkout fields can be adjusted with the woocommerce_checkout_fields filter (label, required); for search/newsletter forms adjust the widget or child theme template (searchform.php).',
        'Checkout-Felder lassen sich über den Filter woocommerce_checkout_fields (label, required) anpassen; Such-/Newsletter-Formulare im Widget bzw. Child-Theme-Template (searchform.php) korrigieren.',
      ),
    },
  ),
  'select-name': g(
    'Select field without label',
    'Auswahlfeld ohne Beschriftung',
    'Give every <select> (variant, sorting, country, quantity) a visible associated <label>.',
    'Jedem <select> (Variante, Sortierung, Land, Menge) ein sichtbares, verknüpftes <label> geben.',
    {
      shopify: t(
        'Check variant pickers (snippets/product-variant-picker.liquid or similar) and sorting in sections/main-collection*.liquid; ensure each <select> has a <label for>.',
        'Variantenauswahl (snippets/product-variant-picker.liquid o. ä.) und Sortierung in sections/main-collection*.liquid prüfen; jedes <select> braucht ein <label for>.',
      ),
      shopware: t(
        'Override the sorting block (component/sorting.html.twig) and variant/quantity selects on the product detail page (page/product-detail/buy-widget*.html.twig) and add labels.',
        'Sortierungsblock (component/sorting.html.twig) sowie Varianten- und Mengenauswahl auf der Produktdetailseite (page/product-detail/buy-widget*.html.twig) überschreiben und Beschriftungen ergänzen.',
      ),
      woocommerce: t(
        'Sorting comes from woocommerce/loop/orderby.php, variation selects from woocommerce/single-product/add-to-cart/variable.php — override them in the child theme and add a label.',
        'Die Sortierung stammt aus woocommerce/loop/orderby.php, Variantenauswahlen aus woocommerce/single-product/add-to-cart/variable.php – im Child-Theme überschreiben und ein Label ergänzen.',
      ),
    },
  ),
  'autocomplete-valid': g(
    'Invalid autocomplete value',
    'Ungültiger autocomplete-Wert',
    'Use valid HTML autocomplete tokens on personal data fields (e.g. given-name, family-name, email, tel, street-address, postal-code, address-level2, country). Do not invent values or use "off" on address fields.',
    'Gültige HTML-autocomplete-Werte für persönliche Datenfelder verwenden (z. B. given-name, family-name, email, tel, street-address, postal-code, address-level2, country). Keine eigenen Werte erfinden und bei Adressfeldern kein „off“ setzen.',
    {
      shopify: t(
        'Fix customer account/registration and contact forms in templates/customers/*.liquid or sections/main-*.liquid; the Shopify checkout sets autocomplete itself.',
        'Kundenkonto-/Registrierungs- und Kontaktformulare in templates/customers/*.liquid bzw. sections/main-*.liquid korrigieren; der Shopify-Checkout setzt autocomplete selbst.',
      ),
      shopware: t(
        'Override the address/registration Twig templates (component/address/*.html.twig, page/account/register) in the theme plugin and set correct autocomplete attributes.',
        'Adress-/Registrierungs-Twig-Templates (component/address/*.html.twig, page/account/register) im Theme-Plugin überschreiben und korrekte autocomplete-Attribute setzen.',
      ),
      woocommerce: t(
        'Set the "autocomplete" key per field via the woocommerce_checkout_fields / woocommerce_default_address_fields filters in the child theme functions.php.',
        'Den Schlüssel „autocomplete“ je Feld über die Filter woocommerce_checkout_fields / woocommerce_default_address_fields in der functions.php des Child-Themes setzen.',
      ),
    },
  ),
  'label-title-only': g(
    'Field labelled only by title attribute',
    'Feld nur über title-Attribut beschriftet',
    'Replace title-only labelling with a visible <label>; tooltips are not reliably available to all users.',
    'Beschriftung allein über title durch ein sichtbares <label> ersetzen; Tooltips sind nicht für alle Nutzer zuverlässig verfügbar.',
  ),
  'label-content-name-mismatch': g(
    'Accessible name does not contain visible label',
    'Zugänglicher Name enthält sichtbare Beschriftung nicht',
    'Make sure aria-label/aria-labelledby include the visible text of the control, ideally at the beginning, so voice control users can activate it.',
    'Sicherstellen, dass aria-label/aria-labelledby den sichtbaren Text des Bedienelements enthalten, idealerweise am Anfang, damit Sprachsteuerung funktioniert.',
  ),
  'form-field-multiple-labels': g(
    'Form field has multiple labels',
    'Formularfeld mit mehreren Beschriftungen',
    'Associate exactly one <label> with each field; put additional hints in a description linked via aria-describedby.',
    'Jedem Feld genau ein <label> zuordnen; zusätzliche Hinweise als Beschreibung über aria-describedby verknüpfen.',
  ),

  // ── ARIA ─────────────────────────────────────────────────────────────────
  'aria-required-attr': g(
    'Required ARIA attribute missing',
    'Erforderliches ARIA-Attribut fehlt',
    'Add the attributes the role requires, e.g. aria-checked for role="checkbox", aria-expanded for role="combobox", aria-valuenow for role="slider".',
    'Die für die Rolle erforderlichen Attribute ergänzen, z. B. aria-checked bei role="checkbox", aria-expanded bei role="combobox", aria-valuenow bei role="slider".',
    THEME_MARKUP,
  ),
  'aria-required-children': g(
    'ARIA role is missing required child roles',
    'ARIA-Rolle fehlen erforderliche Kindelemente',
    'Ensure container roles contain their required children, e.g. role="list" → listitem, role="tablist" → tab, role="menu" → menuitem. Prefer native elements.',
    'Sicherstellen, dass Container-Rollen ihre erforderlichen Kindelemente enthalten, z. B. role="list" → listitem, role="tablist" → tab, role="menu" → menuitem. Native Elemente bevorzugen.',
    THEME_MARKUP,
  ),
  'aria-required-parent': g(
    'ARIA role is missing required parent role',
    'ARIA-Rolle fehlt das erforderliche Elternelement',
    'Place elements like role="tab", "listitem", "option" or "menuitem" inside their required parent role (tablist, list, listbox, menu).',
    'Elemente wie role="tab", „listitem“, „option“ oder „menuitem“ innerhalb der erforderlichen Elternrolle (tablist, list, listbox, menu) platzieren.',
    THEME_MARKUP,
  ),
  'aria-valid-attr': g(
    'Invalid ARIA attribute',
    'Ungültiges ARIA-Attribut',
    'Correct misspelled or non-existent aria-* attributes (e.g. aria-labeledby → aria-labelledby).',
    'Falsch geschriebene oder nicht existierende aria-*-Attribute korrigieren (z. B. aria-labeledby → aria-labelledby).',
    THEME_MARKUP,
  ),
  'aria-valid-attr-value': g(
    'Invalid ARIA attribute value',
    'Ungültiger ARIA-Attributwert',
    'Use allowed values only, e.g. aria-expanded="true|false", and make sure ID references (aria-controls, aria-labelledby) point to existing elements.',
    'Nur zulässige Werte verwenden, z. B. aria-expanded="true|false", und sicherstellen, dass ID-Referenzen (aria-controls, aria-labelledby) auf existierende Elemente verweisen.',
    THEME_MARKUP,
  ),
  'aria-allowed-attr': g(
    'ARIA attribute not allowed for this role',
    'ARIA-Attribut für diese Rolle nicht zulässig',
    'Remove ARIA attributes the element role does not support, or change to an appropriate role.',
    'ARIA-Attribute entfernen, die von der Rolle des Elements nicht unterstützt werden, oder eine passende Rolle verwenden.',
    THEME_MARKUP,
  ),
  'aria-prohibited-attr': g(
    'Prohibited ARIA attribute',
    'Unzulässiges ARIA-Attribut',
    'Do not use aria-label/aria-labelledby on elements that cannot be named (e.g. generic div or span without role); use visible text or a suitable role instead.',
    'aria-label/aria-labelledby nicht auf Elementen verwenden, die keinen Namen tragen dürfen (z. B. div oder span ohne Rolle); stattdessen sichtbaren Text oder eine passende Rolle nutzen.',
  ),
  'aria-roles': g(
    'Invalid ARIA role',
    'Ungültige ARIA-Rolle',
    'Use only valid, non-abstract ARIA role values; remove or correct misspelled roles.',
    'Nur gültige, nicht abstrakte ARIA-Rollen verwenden; falsch geschriebene Rollen entfernen oder korrigieren.',
  ),
  'aria-allowed-role': g(
    'ARIA role not appropriate for element',
    'ARIA-Rolle für Element nicht geeignet',
    'Do not override native semantics with conflicting roles (e.g. role="button" on a link that navigates). Use the matching native element instead.',
    'Native Semantik nicht durch widersprüchliche Rollen überschreiben (z. B. role="button" auf einem navigierenden Link). Stattdessen das passende native Element verwenden.',
  ),
  'aria-hidden-focus': g(
    'Focusable element inside aria-hidden container',
    'Fokussierbares Element in aria-hidden-Bereich',
    'Content hidden with aria-hidden="true" must not contain focusable elements. Hide closed drawers/menus with display:none, the hidden attribute or inert, or remove aria-hidden.',
    'Mit aria-hidden="true" ausgeblendete Inhalte dürfen keine fokussierbaren Elemente enthalten. Geschlossene Drawer/Menüs per display:none, hidden-Attribut oder inert ausblenden oder aria-hidden entfernen.',
    {
      shopify: t(
        'Often caused by closed cart drawers, menu drawers or duplicated slider slides. Check the related JS/Liquid (e.g. cart-drawer, menu-drawer, slideshow) and toggle visibility/inert along with aria-hidden.',
        'Häufig verursacht durch geschlossene Warenkorb-/Menü-Drawer oder duplizierte Slider-Slides. Zugehöriges JS/Liquid (z. B. cart-drawer, menu-drawer, slideshow) prüfen und Sichtbarkeit/inert zusammen mit aria-hidden umschalten.',
      ),
      shopware: t(
        'Typical sources: off-canvas menu/cart and tiny-slider clones. Adjust the plugin JS in the theme or override the Twig block so hidden elements also get tabindex="-1" or inert.',
        'Typische Quellen: Off-Canvas-Menü/-Warenkorb und tiny-slider-Klone. Plugin-JS im Theme anpassen oder Twig-Block überschreiben, sodass versteckte Elemente zusätzlich tabindex="-1" oder inert erhalten.',
      ),
      woocommerce: t(
        'Usually from slider plugins or theme mobile menus. Update the plugin/theme first; otherwise adjust the child theme template or report it to the vendor.',
        'Meist durch Slider-Plugins oder mobile Menüs des Themes. Zuerst Plugin/Theme aktualisieren; sonst Child-Theme-Template anpassen oder an den Hersteller melden.',
      ),
    },
  ),
  'aria-hidden-body': g(
    'Document body hidden from assistive technology',
    'Seiteninhalt für assistive Technologien ausgeblendet',
    'Remove aria-hidden="true" from <body>; modal scripts must hide only background content, not the body itself.',
    'aria-hidden="true" vom <body> entfernen; Modal-Skripte dürfen nur Hintergrundinhalte ausblenden, nicht den Body selbst.',
  ),
  'aria-text': g(
    'role="text" contains focusable elements',
    'role="text" enthält fokussierbare Elemente',
    'Use role="text" only on elements without focusable descendants, or remove the role.',
    'role="text" nur auf Elementen ohne fokussierbare Nachfahren verwenden oder die Rolle entfernen.',
  ),
  'presentation-role-conflict': g(
    'Presentational element still exposed',
    'Präsentationselement wird dennoch ausgegeben',
    'Elements with role="presentation"/"none" must not be focusable or carry global ARIA attributes; otherwise remove the role.',
    'Elemente mit role="presentation"/"none" dürfen weder fokussierbar sein noch globale ARIA-Attribute tragen; andernfalls die Rolle entfernen.',
  ),

  // ── Document & language ──────────────────────────────────────────────────
  'document-title': g(
    'Page without title',
    'Seite ohne Titel',
    'Give every page a unique, descriptive <title> (e.g. "Product – Category – Shop").',
    'Jeder Seite einen eindeutigen, beschreibenden <title> geben (z. B. „Produkt – Kategorie – Shop“).',
    {
      shopify: t(
        'The <title> is set in layout/theme.liquid from page_title; maintain SEO titles under Products/Collections/Pages > "Search engine listing".',
        'Der <title> wird in layout/theme.liquid aus page_title gesetzt; SEO-Titel unter Produkte/Kollektionen/Seiten > „Suchmaschinen-Eintrag“ pflegen.',
      ),
      shopware: t(
        'Maintain meta titles in the Administration (product, category, Shopping Experience SEO tab); the base template is layout/meta.html.twig.',
        'Meta-Titel in der Administration pflegen (Produkt, Kategorie, SEO-Tab der Erlebniswelt); das Basis-Template ist layout/meta.html.twig.',
      ),
      woocommerce: t(
        'Ensure the theme declares add_theme_support("title-tag"); maintain titles with your SEO plugin if one is used.',
        'Sicherstellen, dass das Theme add_theme_support("title-tag") deklariert; Titel ggf. über das eingesetzte SEO-Plugin pflegen.',
      ),
    },
  ),
  'html-has-lang': g(
    'Page language not set',
    'Seitensprache nicht angegeben',
    'Add a lang attribute to the <html> element, e.g. <html lang="de">.',
    'Dem <html>-Element ein lang-Attribut geben, z. B. <html lang="de">.',
    {
      shopify: t(
        'In layout/theme.liquid use <html lang="{{ request.locale.iso_code }}">; also check alternate layouts (e.g. password.liquid).',
        'In layout/theme.liquid <html lang="{{ request.locale.iso_code }}"> verwenden; auch alternative Layouts (z. B. password.liquid) prüfen.',
      ),
      shopware: t(
        'The base template (base.html.twig) outputs the language of the sales channel domain; check the domain language in Administration > Sales Channels and any template overrides.',
        'Das Basis-Template (base.html.twig) gibt die Sprache der Verkaufskanal-Domain aus; Domain-Sprache unter Administration > Verkaufskanäle sowie eigene Template-Überschreibungen prüfen.',
      ),
      woocommerce: t(
        'Use <html <?php language_attributes(); ?>> in header.php of the (child) theme and set the site language under Settings > General.',
        'In header.php des (Child-)Themes <html <?php language_attributes(); ?>> verwenden und die Website-Sprache unter Einstellungen > Allgemein setzen.',
      ),
    },
  ),
  'html-lang-valid': g(
    'Invalid page language',
    'Ungültige Seitensprache',
    'Use a valid BCP 47 language code in <html lang>, e.g. "de", "de-DE", "de-AT", "nl".',
    'Einen gültigen BCP-47-Sprachcode in <html lang> verwenden, z. B. „de“, „de-DE“, „de-AT“, „nl“.',
  ),
  'valid-lang': g(
    'Invalid language code on element',
    'Ungültiger Sprachcode an Element',
    'Correct lang attributes on content parts to valid BCP 47 codes (e.g. lang="en").',
    'lang-Attribute an Inhaltsteilen auf gültige BCP-47-Codes korrigieren (z. B. lang="en").',
  ),
  'meta-viewport': g(
    'Zoom disabled',
    'Zoomen deaktiviert',
    'Remove user-scalable=no and maximum-scale below 2 from the viewport meta tag so users can zoom.',
    'user-scalable=no und maximum-scale unter 2 aus dem Viewport-Meta-Tag entfernen, damit Nutzer zoomen können.',
    {
      shopify: t('Edit the <meta name="viewport"> tag in layout/theme.liquid.', 'Das <meta name="viewport">-Tag in layout/theme.liquid bearbeiten.'),
      shopware: t(
        'Override the viewport meta block in layout/meta.html.twig in your theme plugin.',
        'Den Viewport-Meta-Block in layout/meta.html.twig im Theme-Plugin überschreiben.',
      ),
      woocommerce: t(
        'Edit the viewport meta tag in header.php of the child theme (or find the theme/plugin option that adds it).',
        'Das Viewport-Meta-Tag in header.php des Child-Themes bearbeiten (bzw. die Theme-/Plugin-Option finden, die es setzt).',
      ),
    },
  ),
  'meta-viewport-large': g(
    'Zoom restricted',
    'Zoomen eingeschränkt',
    'Allow scaling up to at least 500% (maximum-scale ≥ 5 or omit maximum-scale).',
    'Vergrößerung auf mindestens 500 % zulassen (maximum-scale ≥ 5 oder maximum-scale weglassen).',
  ),
  'meta-refresh': g(
    'Automatic page refresh or redirect',
    'Automatische Aktualisierung oder Weiterleitung',
    'Remove timed <meta http-equiv="refresh">; use server-side redirects instead.',
    'Zeitgesteuertes <meta http-equiv="refresh"> entfernen; stattdessen serverseitige Weiterleitungen nutzen.',
  ),

  // ── Structure ────────────────────────────────────────────────────────────
  list: g(
    'Incorrect list structure',
    'Fehlerhafte Listenstruktur',
    '<ul> and <ol> may only contain <li>, <script> or <template> elements directly. Wrap other children in <li>.',
    '<ul> und <ol> dürfen direkt nur <li>, <script> oder <template> enthalten. Andere Kindelemente in <li> einschließen.',
    {
      shopify: t(
        'Typical in menus, product grids and footers (sections/header.liquid, main-collection-product-grid.liquid, footer.liquid): check that every child of <ul> is an <li>.',
        'Typisch in Menüs, Produktrastern und Footern (sections/header.liquid, main-collection-product-grid.liquid, footer.liquid): prüfen, dass jedes Kind von <ul> ein <li> ist.',
      ),
      shopware: t(
        'Override the affected navigation or listing Twig block (e.g. layout/navigation, component/listing) and fix the list markup.',
        'Den betroffenen Navigations- oder Listing-Twig-Block (z. B. layout/navigation, component/listing) überschreiben und das Listen-Markup korrigieren.',
      ),
      woocommerce: t(
        'Check product loops (woocommerce/loop/loop-start.php, content-product.php) and menu walkers in the child theme.',
        'Produktschleifen (woocommerce/loop/loop-start.php, content-product.php) und Menü-Walker im Child-Theme prüfen.',
      ),
    },
  ),
  listitem: g(
    'List item outside list',
    'Listenelement außerhalb einer Liste',
    'Place <li> elements only inside <ul>, <ol> or <menu>.',
    '<li>-Elemente nur innerhalb von <ul>, <ol> oder <menu> verwenden.',
    THEME_MARKUP,
  ),
  'definition-list': g(
    'Incorrect definition list',
    'Fehlerhafte Definitionsliste',
    '<dl> may only contain <dt>/<dd> groups (optionally wrapped in <div>).',
    '<dl> darf nur <dt>/<dd>-Gruppen enthalten (optional in <div> gruppiert).',
  ),
  dlitem: g(
    'Definition term/description outside list',
    'Begriff/Beschreibung außerhalb einer Definitionsliste',
    'Place <dt> and <dd> only inside a <dl>.',
    '<dt> und <dd> nur innerhalb eines <dl> verwenden.',
  ),
  'heading-order': g(
    'Skipped heading level',
    'Übersprungene Überschriftenebene',
    'Use headings in a logical hierarchy without skipping levels (h1 → h2 → h3). Choose the level by structure, not by font size; style via CSS.',
    'Überschriften in logischer Hierarchie ohne Sprünge verwenden (h1 → h2 → h3). Die Ebene nach Struktur wählen, nicht nach Schriftgröße; Optik per CSS steuern.',
    {
      shopify: t(
        'Many sections hard-code heading tags (e.g. product card titles as h3). Adjust the tags in sections/*.liquid / snippets/card-product.liquid; keep the styling class.',
        'Viele Abschnitte haben fest codierte Überschriften-Tags (z. B. Produktkarten-Titel als h3). Tags in sections/*.liquid / snippets/card-product.liquid anpassen und die Styling-Klasse beibehalten.',
      ),
      shopware: t(
        'Override the relevant Twig blocks (e.g. component/product/card/box-standard.html.twig, CMS element templates) and adjust the heading level.',
        'Die betroffenen Twig-Blöcke (z. B. component/product/card/box-standard.html.twig, CMS-Element-Templates) überschreiben und die Überschriftenebene anpassen.',
      ),
      woocommerce: t(
        'Choose correct levels in the block editor; for product loop titles use the woocommerce_template_loop_product_title hook or override templates in the child theme.',
        'Im Block-Editor korrekte Ebenen wählen; für Produkttitel im Loop den Hook woocommerce_template_loop_product_title nutzen oder Templates im Child-Theme überschreiben.',
      ),
    },
  ),
  'empty-heading': g(
    'Empty heading',
    'Leere Überschrift',
    'Remove empty heading elements or give them text; headings containing only images need alt text on the image.',
    'Leere Überschriften entfernen oder mit Text füllen; Überschriften, die nur ein Bild enthalten, benötigen einen Alternativtext am Bild.',
  ),
  'page-has-heading-one': g(
    'Page without main heading (h1)',
    'Seite ohne Hauptüberschrift (h1)',
    'Give each page exactly one meaningful <h1>, e.g. the product name, category name or "Shopping cart".',
    'Jeder Seite genau eine aussagekräftige <h1> geben, z. B. Produktname, Kategoriename oder „Warenkorb“.',
    THEME_MARKUP,
  ),
  'p-as-heading': g(
    'Styled paragraph used as heading',
    'Formatierter Absatz als Überschrift verwendet',
    'Use real heading elements (h2–h6) instead of bold or enlarged <p> elements for section titles.',
    'Für Abschnittstitel echte Überschriften (h2–h6) statt fetter oder vergrößerter <p>-Elemente verwenden.',
  ),
  'landmark-one-main': g(
    'Main landmark missing',
    'Hauptbereich (main) fehlt',
    'Wrap the main content of each page in exactly one <main> element.',
    'Den Hauptinhalt jeder Seite in genau ein <main>-Element einschließen.',
    {
      shopify: t(
        'In layout/theme.liquid wrap {{ content_for_layout }} in <main id="MainContent">; most current themes already do this, so check custom layouts.',
        'In layout/theme.liquid {{ content_for_layout }} in <main id="MainContent"> einschließen; aktuelle Themes tun das meist bereits, daher eigene Layouts prüfen.',
      ),
      shopware: t(
        'The default Storefront wraps content in <main> (base.html.twig, block base_main); check whether your theme overrides this block.',
        'Die Standard-Storefront schließt Inhalte in <main> ein (base.html.twig, Block base_main); prüfen, ob das Theme diesen Block überschreibt.',
      ),
      woocommerce: t(
        'Ensure the theme/child theme outputs <main> (e.g. in page.php or the woocommerce_before_main_content wrapper); block themes use a Group block with the <main> tag.',
        'Sicherstellen, dass das (Child-)Theme <main> ausgibt (z. B. in page.php oder im Wrapper woocommerce_before_main_content); Block-Themes nutzen einen Gruppen-Block mit dem Tag <main>.',
      ),
    },
  ),
  region: g(
    'Content outside landmarks',
    'Inhalte außerhalb von Landmarks',
    'Place all visible content inside landmarks (header, nav, main, aside, footer). Announcement bars and cookie banners should be inside a landmark or have role="region" with a label.',
    'Alle sichtbaren Inhalte in Landmarks (header, nav, main, aside, footer) platzieren. Ankündigungsleisten und Cookie-Banner sollten in einer Landmark liegen oder role="region" mit Beschriftung erhalten.',
    {
      shopify: t(
        'Check layout/theme.liquid: header groups, announcement bar and footer sections should be inside <header>/<footer>; app embeds may need a vendor fix.',
        'layout/theme.liquid prüfen: Header-Gruppen, Ankündigungsleiste und Footer-Abschnitte sollten in <header>/<footer> liegen; App-Embeds erfordern ggf. eine Korrektur durch den Anbieter.',
      ),
      shopware: t(
        'Check overrides of base.html.twig (blocks base_header, base_navigation, base_footer) and position custom elements inside the existing landmarks.',
        'Überschreibungen von base.html.twig (Blöcke base_header, base_navigation, base_footer) prüfen und eigene Elemente innerhalb der vorhandenen Landmarks platzieren.',
      ),
      woocommerce: t(
        'Check header.php/footer.php of the child theme (or template parts in block themes) and widgets/banners added outside them.',
        'header.php/footer.php des Child-Themes (bzw. Template-Teile bei Block-Themes) sowie außerhalb eingefügte Widgets/Banner prüfen.',
      ),
    },
  ),
  'landmark-unique': g(
    'Landmarks not distinguishable',
    'Landmarks nicht unterscheidbar',
    'Give multiple landmarks of the same type distinct labels, e.g. <nav aria-label="Main menu"> and <nav aria-label="Footer">.',
    'Mehreren Landmarks desselben Typs unterschiedliche Beschriftungen geben, z. B. <nav aria-label="Hauptmenü"> und <nav aria-label="Footer">.',
  ),
  'landmark-no-duplicate-banner': g(
    'Multiple banner landmarks',
    'Mehrere Banner-Landmarks',
    'Use only one top-level <header>/role="banner" per page.',
    'Pro Seite nur ein <header>/role="banner" auf oberster Ebene verwenden.',
  ),
  'landmark-no-duplicate-contentinfo': g(
    'Multiple contentinfo landmarks',
    'Mehrere contentinfo-Landmarks',
    'Use only one top-level <footer>/role="contentinfo" per page.',
    'Pro Seite nur ein <footer>/role="contentinfo" auf oberster Ebene verwenden.',
  ),
  'landmark-complementary-is-top-level': g(
    'Complementary landmark nested',
    'Ergänzender Bereich (aside) verschachtelt',
    'Place <aside>/role="complementary" at top level, not inside other landmarks.',
    '<aside>/role="complementary" auf oberster Ebene platzieren, nicht innerhalb anderer Landmarks.',
  ),
  bypass: g(
    'No way to skip repeated content',
    'Keine Möglichkeit, wiederholte Inhalte zu überspringen',
    'Add a "Skip to content" link as the first focusable element pointing to <main>, and use landmarks and headings.',
    'Einen „Zum Inhalt springen“-Link als erstes fokussierbares Element mit Ziel <main> ergänzen sowie Landmarks und Überschriften verwenden.',
    THEME_MARKUP,
  ),
  'skip-link': g(
    'Skip link target missing',
    'Sprungziel des Skip-Links fehlt',
    'Make sure the skip link target (href="#…") exists and is focusable (e.g. tabindex="-1" on <main>).',
    'Sicherstellen, dass das Ziel des Skip-Links (href="#…") existiert und fokussierbar ist (z. B. tabindex="-1" auf <main>).',
  ),
  'duplicate-id': g(
    'Duplicate ID',
    'Doppelte ID',
    'Make every id attribute unique on the page; duplicated product cards or sliders often repeat ids.',
    'Jedes id-Attribut auf der Seite eindeutig vergeben; duplizierte Produktkarten oder Slider wiederholen oft IDs.',
  ),
  'duplicate-id-active': g(
    'Duplicate ID on interactive element',
    'Doppelte ID an interaktivem Element',
    'Use unique ids for focusable elements so labels and scripts reference the correct control.',
    'Für fokussierbare Elemente eindeutige IDs verwenden, damit Beschriftungen und Skripte das richtige Element referenzieren.',
  ),
  'duplicate-id-aria': g(
    'Duplicate ID referenced by ARIA or label',
    'Doppelte ID, die von ARIA oder Label referenziert wird',
    'Ids referenced by label for, aria-labelledby or aria-describedby must be unique, otherwise the wrong name is announced — often in repeated quantity or variant fields.',
    'IDs, auf die label for, aria-labelledby oder aria-describedby verweisen, müssen eindeutig sein, sonst wird der falsche Name vorgelesen – häufig bei wiederholten Mengen- oder Variantenfeldern.',
    THEME_MARKUP,
  ),

  // ── Keyboard & focus ─────────────────────────────────────────────────────
  'scrollable-region-focusable': g(
    'Scrollable area not keyboard accessible',
    'Scrollbarer Bereich nicht per Tastatur erreichbar',
    'Make scrollable containers (e.g. size tables, filter lists) reachable by keyboard: tabindex="0" plus an accessible name, or ensure they contain focusable elements.',
    'Scrollbare Container (z. B. Größentabellen, Filterlisten) per Tastatur erreichbar machen: tabindex="0" plus zugänglicher Name, oder sicherstellen, dass sie fokussierbare Elemente enthalten.',
  ),
  'nested-interactive': g(
    'Nested interactive elements',
    'Verschachtelte interaktive Elemente',
    'Do not place buttons or links inside other buttons or links (e.g. a wishlist button inside a product card link). Restructure so each control stands alone.',
    'Keine Buttons oder Links in anderen Buttons oder Links platzieren (z. B. Merkzettel-Button in einem Produktkarten-Link). Struktur so ändern, dass jedes Bedienelement eigenständig ist.',
    {
      shopify: t(
        'Common in snippets/card-product.liquid (quick add/wishlist inside the card link) and in swatches; move controls outside the <a> and use a stretched-link pattern instead.',
        'Häufig in snippets/card-product.liquid (Schnellkauf/Merkzettel im Karten-Link) und bei Farbfeldern; Bedienelemente aus dem <a> herauslösen und stattdessen ein Stretched-Link-Muster nutzen.',
      ),
      shopware: t(
        'Override the product box blocks (component/product/card/*.html.twig) so wishlist and buy buttons are not nested in the product link.',
        'Produktbox-Blöcke (component/product/card/*.html.twig) überschreiben, sodass Merkzettel- und Kaufen-Buttons nicht im Produktlink verschachtelt sind.',
      ),
      woocommerce: t(
        'Check woocommerce/content-product.php and hooks like woocommerce_before_shop_loop_item (which opens the product link) — buttons added by plugins inside that link must be moved.',
        'woocommerce/content-product.php und Hooks wie woocommerce_before_shop_loop_item (öffnet den Produktlink) prüfen – von Plugins innerhalb dieses Links eingefügte Buttons verschieben.',
      ),
    },
  ),
  tabindex: g(
    'Positive tabindex',
    'Positiver tabindex',
    'Remove tabindex values greater than 0; arrange the DOM order to give a logical focus order instead.',
    'tabindex-Werte größer 0 entfernen; stattdessen die DOM-Reihenfolge so gestalten, dass eine logische Fokusreihenfolge entsteht.',
  ),
  'focus-order-semantics': g(
    'Focusable element without suitable role',
    'Fokussierbares Element ohne passende Rolle',
    'Elements in the tab order need an interactive role; use <button>/<a> or add the appropriate role.',
    'Elemente in der Tab-Reihenfolge benötigen eine interaktive Rolle; <button>/<a> verwenden oder die passende Rolle ergänzen.',
  ),
  accesskeys: g(
    'Duplicate accesskey',
    'Doppelter accesskey',
    'Make accesskey values unique or remove them; they can conflict with assistive technology shortcuts.',
    'accesskey-Werte eindeutig vergeben oder entfernen; sie können mit Tastenkürzeln assistiver Technologien kollidieren.',
  ),
  'target-size': g(
    'Touch target too small',
    'Klickfläche zu klein',
    'Make interactive targets at least 24×24 CSS px or give them enough spacing — e.g. quantity buttons, colour swatches, slider dots and close icons. (WCAG 2.2 criterion 2.5.8; recommended, not part of WCAG 2.1 AA.)',
    'Interaktive Flächen mindestens 24×24 CSS-Pixel groß machen oder ausreichend Abstand geben – z. B. Mengen-Buttons, Farbfelder, Slider-Punkte und Schließen-Icons. (WCAG-2.2-Kriterium 2.5.8; empfohlen, nicht Teil von WCAG 2.1 AA.)',
    {
      shopify: t(
        'Increase padding/min-height for the affected controls in assets/*.css or via Customize > Theme settings > Custom CSS.',
        'Padding/min-height der betroffenen Bedienelemente in assets/*.css oder über Anpassen > Theme-Einstellungen > Benutzerdefiniertes CSS erhöhen.',
      ),
      shopware: t(
        'Adjust sizes in the theme SCSS (e.g. variant swatches, quantity buttons, slider dots) in your theme plugin.',
        'Größen im Theme-SCSS des Theme-Plugins anpassen (z. B. Varianten-Farbfelder, Mengen-Buttons, Slider-Punkte).',
      ),
      woocommerce: t(
        'Add CSS in the child theme or Customizer > Additional CSS to enlarge the affected controls.',
        'Per CSS im Child-Theme oder Customizer > Zusätzliches CSS die betroffenen Bedienelemente vergrößern.',
      ),
    },
  ),
  'identical-links-same-purpose': g(
    'Identical link text, different targets',
    'Gleicher Linktext, unterschiedliche Ziele',
    'Links with the same name should lead to the same target; make texts like "More" or "View" specific (e.g. "View product: Name").',
    'Links mit gleichem Namen sollten zum gleichen Ziel führen; Texte wie „Mehr“ oder „Ansehen“ präzisieren (z. B. „Produkt ansehen: Name“).',
  ),

  // ── Tables ───────────────────────────────────────────────────────────────
  'td-headers-attr': g(
    'Table cell references invalid headers',
    'Tabellenzelle verweist auf ungültige Kopfzellen',
    'Ensure ids in a cell\'s headers attribute refer to header cells in the same table.',
    'Sicherstellen, dass die IDs im headers-Attribut einer Zelle auf Kopfzellen derselben Tabelle verweisen.',
  ),
  'th-has-data-cells': g(
    'Header cell without data cells',
    'Kopfzelle ohne Datenzellen',
    'Make sure every <th> describes data cells; do not use tables for layout.',
    'Sicherstellen, dass jede <th> Datenzellen beschreibt; Tabellen nicht für Layout verwenden.',
  ),
  'table-duplicate-name': g(
    'Table caption and summary identical',
    'Tabellenbeschriftung und Zusammenfassung identisch',
    'Do not repeat the <caption> text in the summary attribute.',
    'Den <caption>-Text nicht im summary-Attribut wiederholen.',
  ),
  'empty-table-header': g(
    'Empty table header',
    'Leere Tabellenkopfzelle',
    'Give header cells visible text (e.g. in size charts or cart tables); use <td> if the cell has no header function.',
    'Kopfzellen einen sichtbaren Text geben (z. B. in Größentabellen oder Warenkorbtabellen); <td> verwenden, wenn die Zelle keine Kopffunktion hat.',
  ),

  // ── Media & motion ───────────────────────────────────────────────────────
  'video-caption': g(
    'Video without captions',
    'Video ohne Untertitel',
    'Add a captions track (<track kind="captions">) to videos with speech or use a player with caption support.',
    'Videos mit Sprache eine Untertitelspur (<track kind="captions">) hinzufügen oder einen Player mit Untertitel-Unterstützung nutzen.',
  ),
  'audio-caption': g(
    'Audio without text alternative',
    'Audio ohne Textalternative',
    'Provide a transcript or captions for audio content.',
    'Für Audioinhalte ein Transkript oder Untertitel bereitstellen.',
  ),
  blink: g(
    'Blinking content',
    'Blinkender Inhalt',
    'Remove <blink> elements; use static highlighting instead.',
    '<blink>-Elemente entfernen; stattdessen statische Hervorhebungen verwenden.',
  ),
  marquee: g(
    'Scrolling marquee text',
    'Laufschrift (marquee)',
    'Replace <marquee> with static text or an animation that can be paused.',
    '<marquee> durch statischen Text oder eine pausierbare Animation ersetzen.',
  ),
  'avoid-inline-spacing': g(
    'Text spacing blocked by inline styles',
    'Textabstand durch Inline-Stile blockiert',
    'Do not set line-height, letter-spacing or word-spacing with !important in inline styles, so users can override them.',
    'line-height, letter-spacing oder word-spacing nicht mit !important in Inline-Stilen setzen, damit Nutzer sie überschreiben können.',
  ),

  // ── Custom project rules ─────────────────────────────────────────────────
  'reflow-horizontal-scroll': g(
    'Horizontal scrolling at 320 px width',
    'Horizontales Scrollen bei 320 px Breite',
    'At 320 CSS px viewport width (400% zoom) the page scrolls horizontally. Find elements with fixed widths, wide tables, images or long unbroken strings and make them responsive (max-width: 100%, flexible grids, overflow-wrap).',
    'Bei 320 CSS-Pixel Viewport-Breite (400 % Zoom) scrollt die Seite horizontal. Elemente mit festen Breiten, breite Tabellen, Bilder oder lange ungebrochene Zeichenketten finden und responsiv machen (max-width: 100 %, flexible Raster, overflow-wrap).',
    {
      shopify: t(
        'Typical culprits: custom sections with fixed widths, embedded tables in product descriptions and app widgets. Fix in assets/*.css or Customize > Custom CSS; wrap wide tables in a scroll container.',
        'Typische Ursachen: eigene Abschnitte mit festen Breiten, Tabellen in Produktbeschreibungen und App-Widgets. In assets/*.css oder Anpassen > Benutzerdefiniertes CSS korrigieren; breite Tabellen in einen Scroll-Container einschließen.',
      ),
      shopware: t(
        'Check Shopping Experience layouts and custom CMS elements for fixed widths; fix in the theme SCSS of your theme plugin.',
        'Erlebniswelt-Layouts und eigene CMS-Elemente auf feste Breiten prüfen; im Theme-SCSS des Theme-Plugins korrigieren.',
      ),
      woocommerce: t(
        'Check page builder sections, tables in product descriptions and plugin widgets; add responsive CSS in the child theme or Customizer > Additional CSS.',
        'Page-Builder-Abschnitte, Tabellen in Produktbeschreibungen und Plugin-Widgets prüfen; responsives CSS im Child-Theme oder unter Customizer > Zusätzliches CSS ergänzen.',
      ),
    },
  ),
};

export function getRuleGuidance(ruleId: string): RuleGuidance | undefined {
  return Object.prototype.hasOwnProperty.call(RULE_GUIDANCE, ruleId) ? RULE_GUIDANCE[ruleId] : undefined;
}

const GENERIC: RuleGuidance = g(
  'Accessibility issue',
  'Barrierefreiheitsproblem',
  'Review the affected element against the linked rule description and the referenced WCAG criteria, and fix the markup or styling accordingly.',
  'Das betroffene Element anhand der verlinkten Regelbeschreibung und der referenzierten WCAG-Kriterien prüfen und Markup bzw. Gestaltung entsprechend korrigieren.',
);

/**
 * Localised guidance for an issue: rule guidance if known, else the first known criterion's
 * guidance (from WCAG_CRITERIA), else a generic fallback. platformHint only when platform-specific text exists.
 */
export function getFixHint(
  ruleId: string,
  wcag: string[],
  locale: 'de' | 'en',
  platform: Platform,
): { title: string; fix: string; platformHint?: string } {
  const rule = getRuleGuidance(ruleId);
  if (rule) {
    const hint = platform !== 'generic' ? rule.platforms?.[platform] : undefined;
    return { title: rule.title[locale], fix: rule.fix[locale], ...(hint ? { platformHint: hint[locale] } : {}) };
  }
  const crit = wcag.map((id) => WCAG_CRITERIA[id]).find((x) => x !== undefined);
  if (crit) return { title: crit.title[locale], fix: crit.guidance[locale] };
  return { title: GENERIC.title[locale], fix: GENERIC.fix[locale] };
}
