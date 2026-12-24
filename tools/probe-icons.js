const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ headless: true, channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('https://delamoda.com.ua/ru', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(3000);
  const icons = await page.evaluate(() => {
    const out = [];
    const seen = new Set();
    for (const svg of document.querySelectorAll('svg')) {
      const html = svg.outerHTML.replace(/\s+/g, ' ').trim();
      if (html.length > 1800) continue;
      const key = html.replace(/class="[^"]*"/g, '');
      if (seen.has(key)) continue;
      seen.add(key);
      const host = svg.closest('a,button,[aria-label]');
      out.push({
        hint: (host && (host.getAttribute('aria-label') || host.getAttribute('href') || host.textContent.trim().slice(0, 25))) || '',
        box: Math.round(svg.getBoundingClientRect().width),
        svg: html,
      });
    }
    return out;
  });
  console.log(JSON.stringify(icons, null, 1));
  await b.close();
})();
