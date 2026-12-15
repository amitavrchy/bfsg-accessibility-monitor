import type { Page } from 'playwright';

/**
 * Best-effort cookie banner (CMP) handling.
 *
 * Strategy: the home page is scanned WITH the banner visible (banner barriers are a frequent
 * finding), then the banner is dismissed so subsequent pages are not obscured. We prefer
 * "reject / only necessary" buttons over "accept all" to avoid loading tracking scripts.
 * Playwright CSS selectors pierce open shadow roots (Usercentrics renders into one).
 */
export interface CmpDefinition {
  name: string;
  /** Present when this CMP's banner is in the DOM. */
  container: string;
  /** Buttons tried in order (reject/necessary first, then accept as last resort). */
  buttons: string[];
}

export const CMP_DEFINITIONS: CmpDefinition[] = [
  {
    name: 'usercentrics',
    container: '#usercentrics-root, #usercentrics-cmp-ui, #uc-center-container',
    buttons: [
      '[data-testid="uc-deny-all-button"]',
      'button#deny',
      '[data-testid="uc-accept-all-button"]',
      'button#accept',
    ],
  },
  {
    name: 'cookiebot',
    container: '#CybotCookiebotDialog',
    buttons: [
      '#CybotCookiebotDialogBodyButtonDecline',
      '#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll',
      '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowallSelection',
      '#CybotCookiebotDialogBodyLevelButtonLevelOptinAllowAll',
      '#CybotCookiebotDialogBodyButtonAccept',
    ],
  },
  {
    name: 'borlabs',
    container: '#BorlabsCookieBox, .brlbs-cmpnt-container, #BorlabsCookieBoxWrap',
    buttons: [
      '.brlbs-btn-accept-only-essential',
      'a._brlbs-refuse-btn',
      'a[data-cookie-refuse]',
      '[data-borlabs-cookie-actions="accept-essential"]',
      '.brlbs-btn-accept-all',
      'a._brlbs-btn-accept-all',
      'a[data-cookie-accept-all]',
    ],
  },
  {
    name: 'shopify',
    container: '#shopify-pc__banner',
    buttons: ['#shopify-pc__banner__btn-decline', '#shopify-pc__banner__btn-accept'],
  },
  {
    name: 'complianz',
    container: '#cmplz-cookiebanner-container, .cmplz-cookiebanner',
    buttons: ['.cmplz-btn.cmplz-deny', '.cmplz-btn.cmplz-functional', '.cmplz-btn.cmplz-accept'],
  },
  {
    name: 'onetrust',
    container: '#onetrust-banner-sdk, #onetrust-consent-sdk',
    buttons: ['#onetrust-reject-all-handler', '.ot-pc-refuse-all-handler', '#onetrust-accept-btn-handler'],
  },
  {
    name: 'shopware6',
    container: '.cookie-permission-container',
    buttons: ['.js-cookie-permission-button', '.js-cookie-accept-all-button'],
  },
  {
    name: 'shopware5',
    container: '.page-wrap--cookie-permission, .cookie-permission--container',
    buttons: ['.cookie-permission--decline-button', '.cookie-permission--accept-button', '.cookie-permission--close-button'],
  },
  {
    name: 'cookieyes',
    container: '.cky-consent-container, #cookie-law-info-bar',
    buttons: ['.cky-btn-reject', '#cookie_action_close_header_reject', '.cky-btn-accept', '#cookie_action_close_header'],
  },
  {
    name: 'real-cookie-banner',
    container: '[id^="rcb-"], .rcb-banner, #real-cookie-banner',
    buttons: ['a[data-rcb-skip]', '[data-rcb-skip]', 'a[href="#consent-accept-essentials"]', 'a[href="#consent-accept-all"]'],
  },
  {
    name: 'consentmanager',
    container: '#cmpbox, #cmpwrapper',
    buttons: ['.cmpboxbtnno', '#cmpbntnotxt', '.cmpboxbtnyes', '#cmpwelcomebtnyes a'],
  },
  {
    name: 'didomi',
    container: '#didomi-host, #didomi-notice',
    buttons: ['#didomi-notice-disagree-button', '.didomi-continue-without-agreeing', '#didomi-notice-agree-button'],
  },
  {
    name: 'klaro',
    container: '.klaro .cookie-notice, .klaro .cookie-modal',
    buttons: ['.cm-btn-decline', '.cn-decline', '.cm-btn-accept-all', '.cm-btn-success'],
  },
  {
    name: 'cookie-notice',
    container: '#cookie-notice',
    buttons: ['#cn-refuse-cookie', '#cn-accept-cookie'],
  },
];

/** Generic fallback: visible buttons with typical labels inside cookie/consent containers. */
export const GENERIC_CONSENT_CONTAINER =
  '[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i], [aria-label*="cookie" i], [role="dialog"]';
export const GENERIC_CONSENT_LABELS = [
  /^(nur )?(notwendige|essenzielle|erforderliche)( cookies)?( akzeptieren| zulassen| erlauben)?$/i,
  /^alle ablehnen$/i,
  /^ablehnen$/i,
  /^reject( all)?$/i,
  /^(decline|deny)( all)?$/i,
  /^weigeren$/i,
  /^alle akzeptieren$/i,
  /^akzeptieren$/i,
  /^alle cookies akzeptieren$/i,
  /^accept( all)?( cookies)?$/i,
  /^einverstanden$/i,
  /^zustimmen$/i,
  /^ok$/i,
  /^accepteren$/i,
];

async function clickIfVisible(page: Page, selector: string): Promise<boolean> {
  const loc = page.locator(selector).first();
  if (!(await loc.isVisible({ timeout: 500 }).catch(() => false))) return false;
  await loc.click({ timeout: 3_000 }).catch(() => undefined);
  return true;
}

/**
 * Try to dismiss a cookie banner. Returns the CMP name if a button was clicked.
 * Never throws: consent handling must not break a scan.
 */
export async function dismissConsent(page: Page): Promise<{ dismissed: boolean; cmp?: string }> {
  try {
    // CMPs often inject their UI after load.
    await page.waitForTimeout(1_200);
    for (const cmp of CMP_DEFINITIONS) {
      const present = await page.locator(cmp.container).first().count().catch(() => 0);
      if (!present) continue;
      for (const button of cmp.buttons) {
        if (await clickIfVisible(page, button)) {
          await page.waitForTimeout(800);
          return { dismissed: true, cmp: cmp.name };
        }
      }
    }
    const containers = page.locator(GENERIC_CONSENT_CONTAINER);
    const count = Math.min(await containers.count().catch(() => 0), 15);
    for (const label of GENERIC_CONSENT_LABELS) {
      for (let i = 0; i < count; i++) {
        const btn = containers.nth(i).getByRole('button', { name: label }).first();
        if (await btn.isVisible({ timeout: 200 }).catch(() => false)) {
          await btn.click({ timeout: 3_000 }).catch(() => undefined);
          await page.waitForTimeout(800);
          return { dismissed: true, cmp: 'generic' };
        }
      }
    }
  } catch {
    // ignore: best effort
  }
  return { dismissed: false };
}
