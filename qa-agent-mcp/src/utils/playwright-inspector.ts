/**
 * Playwright page inspector utility.
 * Dynamically imports Playwright, launches headless Chromium, and extracts
 * interactive elements, forms, and tables from a page via accessibility tree
 * and page.evaluate() calls.
 */

import path from 'node:path';
import { createLogger } from '../utils/logger.js';

const log = createLogger('playwright-inspector');

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SelectorRanking {
  type: string;
  selector: string;
  rank: number;
}

export interface PageElement {
  tag: string;
  role: string;
  name: string;
  category: 'clickable' | 'fillable' | 'readable' | 'other';
  bestSelector: string;
  fallbackSelector: string;
  visible: boolean;
  enabled: boolean;
}

export interface FormInfo {
  action: string;
  method: string;
  fields: Array<{
    tag: string;
    type: string;
    name: string;
    placeholder: string;
    required: boolean;
  }>;
}

export interface TableInfo {
  headers: string[];
  rowCount: number;
  selector: string;
}

export interface PageInspection {
  url: string;
  title: string;
  interactiveElementCount: number;
  elements: PageElement[];
  forms: FormInfo[];
  tables: TableInfo[];
}

// ── Selector ranking ──────────────────────────────────────────────────────────

const SELECTOR_RANK_MAP: Record<string, number> = {
  role: 1,
  label: 2,
  placeholder: 3,
  text: 4,
  testid: 5,
  css: 6,
  xpath: 7,
};

/**
 * Rank a selector by its type, following Playwright best-practice hierarchy.
 * Lower rank = more preferred.
 */
export function rankSelector(type: string, selector: string, name?: string): SelectorRanking {
  const rank = SELECTOR_RANK_MAP[type] ?? 8;
  return { type, selector: name ? `${selector} "${name}"` : selector, rank };
}

// ── Element categorisation ────────────────────────────────────────────────────

const CLICKABLE_ROLES = new Set([
  'button',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'switch',
  'tab',
  'checkbox',
  'combobox',
]);

const FILLABLE_ROLES = new Set(['textbox', 'searchbox', 'spinbutton', 'slider']);

const FILLABLE_TAGS = new Set(['input', 'textarea', 'select']);

const READABLE_ROLES = new Set([
  'heading',
  'cell',
  'columnheader',
  'rowheader',
  'gridcell',
  'status',
  'alert',
  'log',
  'marquee',
  'timer',
  'tooltip',
  'img',
]);

/**
 * Categorise an element based on its HTML tag and ARIA role.
 */
export function categorizeElement(
  tagName: string,
  role: string
): 'clickable' | 'fillable' | 'readable' | 'other' {
  const lowerTag = tagName.toLowerCase();
  const lowerRole = role.toLowerCase();

  if (CLICKABLE_ROLES.has(lowerRole)) return 'clickable';
  if (lowerTag === 'a' || lowerTag === 'button') return 'clickable';
  if (FILLABLE_ROLES.has(lowerRole)) return 'fillable';
  if (FILLABLE_TAGS.has(lowerTag)) return 'fillable';
  if (READABLE_ROLES.has(lowerRole)) return 'readable';

  return 'other';
}

// ── Accessibility tree walker ─────────────────────────────────────────────────

interface A11yNode {
  role: string;
  name: string;
  children?: A11yNode[];
  focused?: boolean;
  disabled?: boolean;
  [key: string]: unknown;
}

/**
 * Build the best and fallback selectors for an accessibility node.
 */
function buildSelectors(node: A11yNode, tag: string): { best: string; fallback: string } {
  const role = node.role;
  const name = node.name || '';

  // Best: role-based if name is available
  if (name && role && role !== 'none' && role !== 'generic') {
    return {
      best: `getByRole('${role}', { name: '${escapeSingleQuotes(name)}' })`,
      fallback: `locator('${tag}:has-text("${escapeSingleQuotes(name)}")')`,
    };
  }

  // Fallback to text if name exists but role is generic
  if (name) {
    return {
      best: `getByText('${escapeSingleQuotes(name)}')`,
      fallback: `locator('${tag}:has-text("${escapeSingleQuotes(name)}")')`,
    };
  }

  // No name — use tag as CSS selector
  return {
    best: `locator('${tag}')`,
    fallback: `locator('${tag}')`,
  };
}

function escapeSingleQuotes(s: string): string {
  return s.replace(/'/g, "\\'");
}

/**
 * Map an ARIA role to a plausible HTML tag name.
 * Used when the accessibility tree doesn't provide the actual tag.
 */
function roleToTag(role: string): string {
  const mapping: Record<string, string> = {
    button: 'button',
    link: 'a',
    textbox: 'input',
    searchbox: 'input',
    checkbox: 'input',
    radio: 'input',
    combobox: 'select',
    slider: 'input',
    spinbutton: 'input',
    switch: 'button',
    tab: '[role="tab"]',
    menuitem: '[role="menuitem"]',
    option: 'option',
    heading: 'h2',
    cell: 'td',
    columnheader: 'th',
    rowheader: 'th',
    img: 'img',
    alert: '[role="alert"]',
    status: '[role="status"]',
  };
  return mapping[role] ?? 'div';
}

/**
 * Recursively walk the accessibility tree and extract interactive elements.
 * Skips generic/structural nodes that aren't useful for test authoring.
 */
function walkA11yTree(node: A11yNode, results: PageElement[]): void {
  const role = node.role || '';
  const skipRoles = new Set([
    'none',
    'generic',
    'group',
    'list',
    'listitem',
    'navigation',
    'main',
    'banner',
    'contentinfo',
    'complementary',
    'region',
    'form',
    'separator',
    'presentation',
    'document',
    'application',
    'toolbar',
    'tree',
    'treegrid',
    'grid',
    'row',
    'rowgroup',
    'table',
    'menu',
    'menubar',
    'dialog',
    'tablist',
    'tabpanel',
  ]);

  if (!skipRoles.has(role) && role !== '' && node.name) {
    const tag = roleToTag(role);
    const category = categorizeElement(tag, role);
    const { best, fallback } = buildSelectors(node, tag);

    results.push({
      tag,
      role,
      name: node.name,
      category,
      bestSelector: best,
      fallbackSelector: fallback,
      visible: true, // accessibility tree only contains visible nodes
      enabled: !node.disabled,
    });
  }

  // Recurse into children
  if (node.children) {
    for (const child of node.children) {
      walkA11yTree(child, results);
    }
  }
}

// ── DOM-based helpers ─────────────────────────────────────────────────────────

interface DomElementInfo {
  tag: string;
  role: string;
  name: string;
  visible: boolean;
  enabled: boolean;
  testId: string;
  placeholder: string;
  ariaLabel: string;
  textContent: string;
}

/**
 * Infer an implicit ARIA role from an HTML tag name.
 */
function inferRole(tag: string): string {
  const implicitRoles: Record<string, string> = {
    a: 'link',
    button: 'button',
    input: 'textbox',
    textarea: 'textbox',
    select: 'combobox',
    img: 'img',
    h1: 'heading',
    h2: 'heading',
    h3: 'heading',
    h4: 'heading',
    h5: 'heading',
    h6: 'heading',
    table: 'table',
    th: 'columnheader',
    td: 'cell',
    nav: 'navigation',
    main: 'main',
    form: 'form',
  };
  return implicitRoles[tag] ?? '';
}

/**
 * Build the best and fallback Playwright selectors from DOM-extracted info.
 * Follows the project's selector priority: role > label > placeholder > text > testid > css.
 */
function buildSelectorsFromDom(el: DomElementInfo): { best: string; fallback: string } {
  const role = el.role || inferRole(el.tag);
  const name = el.ariaLabel || el.name;

  // Best: role-based with accessible name
  if (role && name) {
    return {
      best: `getByRole('${role}', { name: '${escapeSingleQuotes(name)}' })`,
      fallback: el.testId
        ? `locator('[data-testid="${el.testId}"]')`
        : `locator('${el.tag}:has-text("${escapeSingleQuotes(name)}")')`,
    };
  }

  // Placeholder-based (for inputs)
  if (el.placeholder) {
    return {
      best: `getByPlaceholder('${escapeSingleQuotes(el.placeholder)}')`,
      fallback: el.testId
        ? `locator('[data-testid="${el.testId}"]')`
        : `locator('${el.tag}[placeholder="${escapeSingleQuotes(el.placeholder)}"]')`,
    };
  }

  // Text-based
  if (el.textContent) {
    return {
      best: `getByText('${escapeSingleQuotes(el.textContent)}')`,
      fallback: el.testId
        ? `locator('[data-testid="${el.testId}"]')`
        : `locator('${el.tag}:has-text("${escapeSingleQuotes(el.textContent)}")')`,
    };
  }

  // data-testid based
  if (el.testId) {
    return {
      best: `locator('[data-testid="${el.testId}"]')`,
      fallback: `locator('${el.tag}[data-testid="${el.testId}"]')`,
    };
  }

  // Bare CSS fallback
  return {
    best: `locator('${el.tag}')`,
    fallback: `locator('${el.tag}')`,
  };
}

// ── Main inspector ────────────────────────────────────────────────────────────

/**
 * Launch a headless browser, navigate to pagePath, and extract page elements,
 * forms, and tables.
 *
 * @param pagePath          Full URL or path to navigate to
 * @param storageStatePath  Optional path to Playwright storage state JSON for auth
 * @returns PageInspection  Structured inspection results
 */
export async function inspectPage(
  pagePath: string,
  storageStatePath?: string
): Promise<PageInspection> {
  log.info(`Inspecting page: ${pagePath}`);

  // Dynamic import — Playwright is a peer dependency, not bundled
  const pw = await import('playwright');

  const browser = await pw.chromium.launch({ headless: true });

  try {
    // Create context with optional storage state (auth cookies/tokens)
    const contextOptions: Record<string, unknown> = {};
    if (storageStatePath) {
      const resolvedPath = path.isAbsolute(storageStatePath)
        ? storageStatePath
        : path.resolve(process.cwd(), storageStatePath);
      contextOptions.storageState = resolvedPath;
      log.debug(`Using storage state from ${resolvedPath}`);
    }

    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();

    // Navigate
    await page.goto(pagePath, { waitUntil: 'networkidle', timeout: 30_000 });
    const currentUrl = page.url();
    const title = await page.title();

    // Detect auth expiry — if we ended up on a login page
    if (currentUrl.includes('/login')) {
      log.warn('Auth expired — redirected to login page');
      return {
        url: currentUrl,
        title: 'AUTH_EXPIRED',
        interactiveElementCount: 0,
        elements: [],
        forms: [],
        tables: [],
      };
    }

    // ── Extract interactive elements via accessibility snapshot ──────────
    const elements: PageElement[] = [];

    // Use the modern ariaSnapshot() API which returns a YAML string,
    // then fall back to DOM-based extraction for structured data.
    // We use page.evaluate() for reliable cross-version compatibility.
    const domElements = await page.evaluate(() => {
      const interactiveSelectors = [
        'a[href]',
        'button',
        'input',
        'textarea',
        'select',
        '[role="button"]',
        '[role="link"]',
        '[role="checkbox"]',
        '[role="radio"]',
        '[role="switch"]',
        '[role="tab"]',
        '[role="menuitem"]',
        '[role="combobox"]',
        '[role="textbox"]',
        '[role="searchbox"]',
        '[role="slider"]',
        '[role="spinbutton"]',
        '[role="option"]',
        '[role="heading"]',
        '[role="alert"]',
        '[role="status"]',
        '[data-testid]',
      ].join(', ');

      const seen = new Set<Element>();
      const results: Array<{
        tag: string;
        role: string;
        name: string;
        visible: boolean;
        enabled: boolean;
        testId: string;
        placeholder: string;
        ariaLabel: string;
        textContent: string;
      }> = [];

      for (const el of document.querySelectorAll(interactiveSelectors)) {
        if (seen.has(el)) continue;
        seen.add(el);

        const htmlEl = el as HTMLElement;
        const rect = htmlEl.getBoundingClientRect();
        const isVisible =
          rect.width > 0 &&
          rect.height > 0 &&
          window.getComputedStyle(htmlEl).visibility !== 'hidden' &&
          window.getComputedStyle(htmlEl).display !== 'none';

        results.push({
          tag: htmlEl.tagName.toLowerCase(),
          role: htmlEl.getAttribute('role') || '',
          name: htmlEl.getAttribute('aria-label') || (htmlEl as HTMLInputElement).name || '',
          visible: isVisible,
          enabled: !(htmlEl as HTMLInputElement).disabled,
          testId: htmlEl.getAttribute('data-testid') || '',
          placeholder: (htmlEl as HTMLInputElement).placeholder || '',
          ariaLabel: htmlEl.getAttribute('aria-label') || '',
          textContent: (htmlEl.textContent || '').trim().slice(0, 100),
        });
      }
      return results;
    });

    for (const domEl of domElements) {
      const role = domEl.role || inferRole(domEl.tag);
      const category = categorizeElement(domEl.tag, role);
      const displayName =
        domEl.ariaLabel ||
        domEl.name ||
        domEl.placeholder ||
        domEl.textContent ||
        domEl.testId ||
        domEl.tag;

      const { best, fallback } = buildSelectorsFromDom(domEl);

      elements.push({
        tag: domEl.tag,
        role,
        name: displayName,
        category,
        bestSelector: best,
        fallbackSelector: fallback,
        visible: domEl.visible,
        enabled: domEl.enabled,
      });
    }

    // ── Extract forms via page.evaluate ─────────────────────────────────
    const forms: FormInfo[] = await page.evaluate(() => {
      const formElements = Array.from(document.querySelectorAll('form'));
      return formElements.map((form) => {
        const fields = Array.from(form.querySelectorAll('input, textarea, select')).map((el) => {
          const htmlEl = el as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
          return {
            tag: htmlEl.tagName.toLowerCase(),
            type: (htmlEl as HTMLInputElement).type || '',
            name: htmlEl.name || '',
            placeholder: (htmlEl as HTMLInputElement).placeholder || '',
            required: htmlEl.required,
          };
        });
        return {
          action: form.action || '',
          method: (form.method || 'GET').toUpperCase(),
          fields,
        };
      });
    });

    // ── Extract tables via page.evaluate ─────────────────────────────────
    const tables: TableInfo[] = await page.evaluate(() => {
      const tableElements = Array.from(document.querySelectorAll('table'));
      return tableElements.map((table, idx) => {
        const headerCells = Array.from(
          table.querySelectorAll('thead th, thead td, tr:first-child th')
        );
        const headers = headerCells.map((th) => (th as HTMLElement).innerText.trim());
        const rows = table.querySelectorAll('tbody tr');
        return {
          headers,
          rowCount: rows.length,
          selector: table.id ? `#${table.id}` : `table:nth-of-type(${idx + 1})`,
        };
      });
    });

    const result: PageInspection = {
      url: currentUrl,
      title,
      interactiveElementCount: elements.length,
      elements,
      forms,
      tables,
    };

    log.info(
      `Inspection complete: ${elements.length} elements, ${forms.length} forms, ${tables.length} tables`
    );
    return result;
  } finally {
    await browser.close();
    log.debug('Browser closed');
  }
}
