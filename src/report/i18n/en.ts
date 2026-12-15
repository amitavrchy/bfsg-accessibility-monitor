export const en = {
  // --- Report header ---
  'report.title': 'Accessibility Report (WCAG 2.1 AA / BFSG)',
  'report.subtitle': 'Automated check of {siteUrl}',
  'report.generatedAt': 'Generated at',
  'report.platform': 'Platform',
  'report.scanPeriod': 'Scan period',
  'report.scanId': 'Scan ID',
  'report.preparedBy': 'Prepared by {name}',
  'report.preparedFor': 'Prepared for {name}',
  'report.disclaimerHeading': 'Important notice',
  'report.disclaimer':
    'Automated tests detect only part of all WCAG barriers (approx. 30–50%). A manual expert audit is required for a full conformity assessment under BFSG / EN 301 549. This report does not certify legal compliance and is not legal advice.',
  'report.toc': 'Contents',

  // --- Summary ---
  'summary.heading': 'Summary',
  'summary.pages': 'Pages scanned',
  'summary.pagesFailed': 'Pages that could not be scanned',
  'summary.issues': 'Issues found (affected elements)',
  'summary.uniqueRules': 'Distinct problem types',
  'summary.new': 'New since last scan',
  'summary.resolved': 'Resolved since last scan',
  'summary.persisting': 'Still open',
  'summary.regressed': 'Reappeared (regressions)',
  'summary.score': 'Indicative score (automated checks)',
  'summary.scoreNote':
    'The score summarises automated findings only (0–100, higher is better). It is not a measure of conformity or legal compliance.',
  'summary.statement': 'Accessibility statement',
  'summary.bySeverity': 'Findings by priority',
  'score.band.good': 'good',
  'score.band.fair': 'fair',
  'score.band.poor': 'poor',
  'score.band.critical': 'critical',
  'score.na': 'n/a',

  // --- Severity / impact ---
  'severity.heading': 'Priority',
  'severity.high': 'High',
  'severity.medium': 'Medium',
  'severity.low': 'Low',
  'severity.explain':
    'Priority combines the axe impact, the relevance of the WCAG criterion for online shops and whether the page is on the purchase path (product, cart, checkout).',
  'impact.critical': 'Critical',
  'impact.serious': 'Serious',
  'impact.moderate': 'Moderate',
  'impact.minor': 'Minor',

  // --- Diff ---
  'diff.heading': 'Changes since the last scan',
  'diff.firstScan': 'This is the first scan of this site — no comparison available yet.',
  'diff.previousScan': 'Compared with the scan of {date}.',
  'diff.newList': 'New issues',
  'diff.resolvedList': 'Resolved issues',
  'diff.regressedList': 'Reappeared issues',
  'diff.none': 'None.',
  'diff.more': '… and {count} more',

  // --- Findings by rule ---
  'rules.heading': 'Findings by problem type',
  'rules.intro': 'Each problem type is listed once with the number of affected elements and pages, the WCAG / EN 301 549 references and remediation guidance.',
  'rules.count': 'Elements',
  'rules.pages': 'Pages',
  'rules.fix': 'How to fix',
  'rules.platformHint': 'Hint for {platform}',
  'rules.learnMore': 'Technical details',
  'rules.none': 'No automatically detectable issues found.',

  // --- Criteria ---
  'criteria.heading': 'Affected WCAG success criteria',
  'criteria.criterion': 'Criterion',
  'criteria.level': 'Level',
  'criteria.en301549': 'EN 301 549',
  'criteria.count': 'Occurrences',
  'criteria.bestPractice': 'Best practice (no direct WCAG 2.1 criterion)',

  // --- Pages ---
  'pages.heading': 'Findings per page',
  'pages.noIssues': 'No automatically detectable issues found.',
  'pages.error': 'Page could not be scanned: {error}',
  'pages.notes': 'Notes',
  'pages.examples': 'Example elements',
  'pages.moreElements': '+ {count} more elements',
  'pages.pageScore': 'Page score: {score}',

  // --- Issue columns ---
  'issue.rule': 'Rule',
  'issue.impact': 'Impact',
  'issue.element': 'Element',
  'issue.wcag': 'WCAG',
  'issue.howToFix': 'How to fix',
  'issue.new': 'NEW',
  'issue.regressed': 'REAPPEARED',
  'issue.page': 'Page',

  // --- Page types ---
  'pageType.home': 'Home page',
  'pageType.category': 'Category page',
  'pageType.product': 'Product page',
  'pageType.search': 'Search',
  'pageType.cart': 'Cart',
  'pageType.checkout': 'Checkout',
  'pageType.accessibility': 'Accessibility statement',
  'pageType.imprint': 'Legal notice (Impressum)',
  'pageType.privacy': 'Privacy policy',
  'pageType.terms': 'Terms and conditions',
  'pageType.withdrawal': 'Right of withdrawal',
  'pageType.other': 'Other page',

  // --- Platforms ---
  'platform.shopify': 'Shopify',
  'platform.shopware': 'Shopware',
  'platform.woocommerce': 'WooCommerce',
  'platform.generic': 'Unknown / generic',

  // --- Accessibility statement ---
  'statement.heading': 'Accessibility statement (BFSG)',
  'statement.explain':
    'Under the BFSG (§ 14 with annex 3), providers of e-commerce services must publish information on how the service meets the accessibility requirements, typically as an accessibility statement that is easy to find (e.g. linked in the footer of every page).',
  'statement.status.linked': 'Found and linked from the home page',
  'statement.status.found_not_linked': 'Page exists but is not linked from the home page',
  'statement.status.missing': 'Not found',
  'statement.status.unknown': 'Could not be checked',
  'statement.url': 'Address',
  'statement.linkText': 'Link text',
  'statement.signal.bfsg': 'Mentions BFSG / European Accessibility Act',
  'statement.signal.contact': 'Contains contact / feedback option',
  'statement.signal.surveillance': 'Mentions market surveillance authority',
  'statement.yes': 'yes',
  'statement.no': 'no',
  'statement.adviceMissing':
    'Recommendation: publish an accessibility statement and link it in the footer of every page. A draft can be generated from this scan (marked as draft, requires review).',
  'statement.adviceNotLinked': 'Recommendation: link the accessibility statement from every page (e.g. footer).',

  // --- Scope & crawl notes ---
  'scope.heading': 'Scope and method',
  'scope.method':
    'Pages were loaded in a Chromium browser (desktop viewport, German locale) and checked with axe-core against WCAG 2.1 level A and AA rules plus best practices. The home page was additionally checked for reflow at 320 CSS px width. The checkout was opened but no order was placed.',
  'scope.legalPages': 'Mandatory pages found',
  'scope.notFound': 'not found',
  'scope.consentDismissed': 'Cookie banner ({cmp}) was scanned on the home page and then dismissed.',
  'scope.consentNotFound': 'No cookie banner detected (or it could not be dismissed automatically).',
  'scope.cartFilled': 'A product was added to the cart, so cart and checkout were scanned with content.',
  'scope.cartEmpty': 'The cart could not be filled automatically; cart and checkout may have been scanned empty.',
  'scope.robotsSkipped': 'Skipped because of robots.txt: {pages}',
  'scope.truncated.deadline': 'The scan reached its time limit; remaining pages were not scanned.',
  'scope.truncated.page-limit': 'The page limit was reached; lower-priority pages were not scanned.',

  // --- Manual checklist ---
  'manual.heading': 'Manual checklist',
  'manual.intro':
    'The following checks cannot be performed reliably by automated tools. They are part of a manual audit and should be repeated after major theme or checkout changes.',
  'manual.check': 'Check',
  'manual.howToTest': 'How to test',
  'manual.criteria': 'WCAG',
  'manual.status': 'Status',
  'manual.status.open': 'open',
  'manual.status.pass': 'passed',
  'manual.status.fail': 'failed',
  'manual.status.not_applicable': 'not applicable',
  'manual.area.keyboard': 'Keyboard',
  'manual.area.focus': 'Focus',
  'manual.area.screen-reader': 'Screen reader',
  'manual.area.visual': 'Visual / zoom',
  'manual.area.forms': 'Forms',
  'manual.area.media': 'Media',
  'manual.area.content': 'Content',
  'manual.area.checkout': 'Checkout',
  'manual.area.timing': 'Timing / motion',
  'manual.area.statement': 'Accessibility statement',

  // --- Footer ---
  'footer.contact': 'Contact',
  'footer.page': 'Page',

  // --- Notifications ---
  'email.subject.completed': 'Accessibility monitoring {site}: {new} new, {resolved} resolved',
  'email.subject.failed': 'Accessibility monitoring {site}: scan failed',
  'email.greeting': 'Hello,',
  'email.completed': 'the accessibility scan of {site} ({url}) has finished.',
  'email.failed': 'the accessibility scan of {site} ({url}) could not be completed: {error}',
  'email.reportLinks': 'Reports',
  'email.signature': 'Best regards',

  // --- Accessibility statement draft ---
  'stmt.draftBanner': 'DRAFT — generated automatically, must be reviewed and completed before publication. Not legal advice.',
  'stmt.title': 'Accessibility statement',
  'stmt.intro':
    '{organisation} is committed to making its online shop {url} accessible in accordance with the German Accessibility Strengthening Act (BFSG) and the European standard EN 301 549 (which incorporates WCAG 2.1 level AA).',
  'stmt.serviceHeading': 'Description of the service',
  'stmt.serviceText':
    '{url} is an online shop (e-commerce service) in which consumers can find information about products, put products in a cart and conclude purchase contracts.',
  'stmt.statusHeading': 'Status of compatibility',
  'stmt.statusPartial':
    'This website is partially compliant with the requirements listed above. The barriers listed below are known; we are working on removing them.',
  'stmt.statusPending':
    'The assessment of compatibility is still in progress. An automated check found no barriers on the tested pages; a manual audit is pending.',
  'stmt.measuresHeading': 'How we meet the accessibility requirements',
  'stmt.measuresText':
    'We check our shop regularly (automated monthly checks of the main purchase journey and manual audits) and fix identified barriers. Features include: {features}',
  'stmt.knownIssuesHeading': 'Non-accessible content',
  'stmt.knownIssuesIntro': 'The following content is not yet fully accessible (as of {date}):',
  'stmt.knownIssuesNone': 'No barriers were found by the automated check. Results of the manual audit will be added here.',
  'stmt.preparedHeading': 'Preparation of this statement',
  'stmt.preparedText':
    'This statement was prepared on {date}. The assessment is based on an automated check of the pages listed in the accompanying report{manual}.',
  'stmt.preparedManual': ' and a manual audit',
  'stmt.feedbackHeading': 'Feedback and contact',
  'stmt.feedbackText':
    'If you notice barriers on our website or need information in an accessible format, please contact us:',
  'stmt.enforcementHeading': 'Market surveillance authority',
  'stmt.enforcementText':
    'If you believe that our service does not meet the accessibility requirements, you can contact the competent market surveillance authority:',
  'stmt.placeholder': '[please complete]',
  'stmt.criterion': 'WCAG {id} {title}',
  'stmt.occurrences': '{count} occurrences',

  // --- Dashboard UI ---
  'ui.title': 'Accessibility monitoring',
  'ui.login': 'Sign in',
  'ui.apiKey': 'API key',
  'ui.logout': 'Sign out',
  'ui.invalidKey': 'Invalid or revoked API key.',
  'ui.loginHelp': 'Enter your API key (agency, client or admin). The dashboard is read-only.',
  'ui.agencies': 'Agencies',
  'ui.clients': 'Clients',
  'ui.sites': 'Sites',
  'ui.scans': 'Scans',
  'ui.name': 'Name',
  'ui.status': 'Status',
  'ui.date': 'Date',
  'ui.platform': 'Platform',
  'ui.trigger': 'Trigger',
  'ui.client': 'Client',
  'ui.agency': 'Agency',
  'ui.schedule': 'Schedule',
  'ui.reports': 'Reports',
  'ui.back': 'Back',
  'ui.noData': 'No data yet.',
  'ui.score': 'Score',
  'ui.issues': 'Issues',
  'ui.site': 'Site',
  'ui.language': 'Language',
  'ui.page': 'Page',
  'ui.prev': 'Previous',
  'ui.next': 'Next',
  'ui.topIssues': 'Most frequent problems',
  'ui.readOnly': 'Read-only view. Use the API to change data.',
  'ui.pagesScanned': 'Pages scanned',
  'ui.skipToContent': 'Skip to content',
  'ui.error': 'Error',
  'ui.scheduleOff': 'no schedule',
} as const;

export type MessageKey = keyof typeof en;
