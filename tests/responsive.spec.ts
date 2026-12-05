import { test, expect, Page } from '@playwright/test';

const VIEWPORTS = [
  { name: 'small-mobile', width: 320, height: 568 },
  { name: 'mobile', width: 375, height: 667 },
  { name: 'large-mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'large-tablet', width: 1024, height: 768 },
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'large-desktop', width: 1440, height: 900 },
  { name: 'wide-desktop', width: 1920, height: 1080 },
] as const;

const WORKSPACE_MODULES = [
  { navLabel: 'Overview', headingRegex: /Living Organizational Memory Overview/i },
  { navLabel: 'Ask ECHO', headingRegex: /Ask ECHO — LUMENVERSE Conversational Intelligence/i },
  { navLabel: 'Forgotten Knowledge', headingRegex: /Forgotten Knowledge Discovery/i },
  { navLabel: 'Knowledge Vault', headingRegex: /Organizational Knowledge Vault/i },
  { navLabel: 'Knowledge Graph', headingRegex: /Organizational Memory Constellation/i },
  { navLabel: 'Memory Timeline', headingRegex: /Living Memory Timeline/i },
  { navLabel: 'Decision Intelligence', headingRegex: /Organizational Decision Intelligence/i },
  { navLabel: 'Analytics', headingRegex: /Reporting & Analytics/i },
  { navLabel: 'Team Workspace', headingRegex: /Team Workspace, Governance & Security/i },
  { navLabel: 'Settings', headingRegex: /Settings & LUMENVERSE Design System/i },
] as const;

async function assertZeroHorizontalOverflow(page: Page, contextLabel: string) {
  const layoutAudit = await page.evaluate(() => {
    const docEl = document.documentElement;
    const horizontalOverflow = docEl.scrollWidth > docEl.clientWidth;

    const overflowingElements = [...document.querySelectorAll('*')]
      .filter((el) => {
        const htmlEl = el as HTMLElement;
        const style = window.getComputedStyle(htmlEl);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = htmlEl.getBoundingClientRect();
        const hasScrollableParent = htmlEl.closest('.overflow-x-auto, .overflow-auto');
        if (hasScrollableParent) return false;
        return rect.right > window.innerWidth + 1 || rect.left < -1;
      })
      .slice(0, 15)
      .map((el) => ({
        tag: el.tagName,
        className: (el as HTMLElement).className,
        text: (el.textContent || '').trim().slice(0, 40),
        right: Math.round(el.getBoundingClientRect().right),
        viewportWidth: window.innerWidth,
      }));

    return {
      horizontalOverflow,
      scrollWidth: docEl.scrollWidth,
      clientWidth: docEl.clientWidth,
      overflowingElements,
    };
  });

  expect(
    layoutAudit.horizontalOverflow,
    `[${contextLabel}] Document scrollWidth (${layoutAudit.scrollWidth}) exceeded clientWidth (${layoutAudit.clientWidth})`
  ).toBe(false);

  expect(
    layoutAudit.overflowingElements,
    `[${contextLabel}] Found elements overflowing the viewport`
  ).toEqual([]);
}

test.describe('ECHO — LUMENVERSE Full 12-Page Responsive & Layout Verification', () => {
  for (const vp of VIEWPORTS) {
    test(`Viewport ${vp.name} (${vp.width}x${vp.height}): verify all pages have zero horizontal overflow`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

      // Page 1: Welcome Landing Page
      await expect(page.locator('h1')).toBeVisible();
      await assertZeroHorizontalOverflow(page, `${vp.name} - Welcome Page`);

      // Page 2: Google Login & Zero-Trust Gate
      await page
        .getByRole('button', { name: /Sign In with Google|Authenticate with Google Workspace/i })
        .first()
        .click();
      await expect(
        page.getByRole('heading', { name: /Sign in to ECHO — LUMENVERSE/i })
      ).toBeVisible();
      await assertZeroHorizontalOverflow(page, `${vp.name} - Google Login Gate`);

      // Authenticate into Main LUMENVERSE Workspace
      await page.getByRole('button', { name: /Continue with Google/i }).click();
      await expect(page.locator('#main-workspace-canvas')).toBeVisible();

      // Pages 3 through 12: Verify every single workspace module page
      for (const mod of WORKSPACE_MODULES) {
        if (vp.width < 1024) {
          const menuTrigger = page.getByRole('button', { name: /Toggle navigation menu/i });
          await expect(menuTrigger).toBeVisible();
          await menuTrigger.click();
          await expect(menuTrigger).toHaveAttribute('aria-expanded', 'true');
          await page
            .locator('#lumenverse-navigation-drawer')
            .getByRole('button', { name: mod.navLabel, exact: true })
            .click();
          await expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');
        } else {
          await page
            .locator('#lumenverse-navigation-drawer')
            .getByRole('button', { name: mod.navLabel, exact: true })
            .click();
        }

        await expect(page.getByRole('heading', { name: mod.headingRegex }).first()).toBeVisible();
        await assertZeroHorizontalOverflow(page, `${vp.name} - ${mod.navLabel}`);
      }

      expect(consoleErrors).toEqual([]);
    });
  }
});
