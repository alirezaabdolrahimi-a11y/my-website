const { test, expect } = require('@playwright/test');

test('homepage hero title uses the approved two-line hierarchy at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const response = await page.goto('/');
  expect(response).not.toBeNull();
  expect(response.status()).toBeLessThan(400);

  const heading = page.locator('.hero-copy h1');
  await expect(heading).toBeVisible();

  const layout = await heading.evaluate(element => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const lineTops = [...range.getClientRects()]
      .map(rect => Math.round(rect.top * 10) / 10)
      .filter((top, index, values) => values.indexOf(top) === index)
      .sort((a, b) => a - b);
    const style = getComputedStyle(element);
    const showcase = document.querySelector('.hero-showcase');
    const showcaseRect = showcase?.getBoundingClientRect();
    return {
      text: element.textContent.trim(),
      lineCount: lineTops.length,
      lineTops,
      lineHeight: parseFloat(style.lineHeight),
      headingHeight: element.getBoundingClientRect().height,
      showcaseRatio: showcaseRect ? showcaseRect.width / showcaseRect.height : null
    };
  });

  console.log('[homepage-hero-title-layout]', JSON.stringify(layout));
  expect(layout.lineCount, 'Homepage hero title should wrap to exactly two lines at 1440px').toBe(2);
  expect(layout.showcaseRatio, 'Homepage slideshow must retain the approved 1944:809 ratio')
    .toBeCloseTo(1944 / 809, 2);
});

test('homepage hero retains single-column stacking on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto('/');
  expect(response).not.toBeNull();
  expect(response.status()).toBeLessThan(400);

  const columns = await page.locator('.hero-grid').evaluate(element => getComputedStyle(element).gridTemplateColumns);
  expect(columns.trim().split(/\\s+/)).toHaveLength(1);
  await expect(page.locator('.hero-copy h1')).toBeVisible();
  await expect(page.locator('.hero-showcase')).toBeVisible();
});
