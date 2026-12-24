// Снять токены Delamoda: :root переменные обеих тем, шкалы шрифтов/радиусов/отступов/высот, частоты цветов.
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'https://delamoda.com.ua/ru';
  const b = await chromium.launch({ headless: true, channel: 'chrome' });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(3000);

  const out = await page.evaluate(() => {
    const vars = {};
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
      for (const r of rules || []) {
        if (!r.style || !r.selectorText) continue;
        if (!/:root|html|\.dark|\[data-theme/.test(r.selectorText)) continue;
        for (const p of r.style) if (p.startsWith('--')) {
          (vars[r.selectorText] = vars[r.selectorText] || {})[p] = r.style.getPropertyValue(p).trim();
        }
      }
    }
    const count = (arr) => Object.entries(arr.reduce((a, v) => (a[v] = (a[v] || 0) + 1, a), {}))
      .sort((x, y) => y[1] - x[1]);
    const nodes = [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length);
    const fonts = [], radii = [], pads = [], gaps = [], colors = [], bgs = [], heights = [], borders = [];
    for (const e of nodes) {
      const s = getComputedStyle(e);
      if (e.textContent && e.children.length === 0 && e.textContent.trim())
        fonts.push(`${parseFloat(s.fontSize)}/${s.fontWeight}/${s.lineHeight}/${s.fontFamily.split(',')[0]}/${s.textTransform}/${s.letterSpacing}`);
      if (s.borderTopLeftRadius !== '0px') radii.push(s.borderTopLeftRadius);
      for (const p of ['paddingTop','paddingRight','paddingBottom','paddingLeft']) if (s[p] !== '0px') pads.push(s[p]);
      if (s.gap && s.gap !== 'normal' && s.gap !== '0px') gaps.push(s.gap);
      if (s.color) colors.push(s.color);
      if (s.backgroundColor && s.backgroundColor !== 'rgba(0, 0, 0, 0)') bgs.push(s.backgroundColor);
      if (s.borderTopWidth !== '0px' && s.borderTopStyle !== 'none') borders.push(s.borderTopWidth + ' ' + s.borderTopColor);
      const tag = e.tagName.toLowerCase();
      if (['button','a','input','select'].includes(tag) && e.getBoundingClientRect().height)
        heights.push(Math.round(e.getBoundingClientRect().height) + 'px/' + tag);
    }
    return {
      vars,
      fonts: count(fonts).slice(0, 30), radii: count(radii), pads: count(pads).slice(0, 20),
      gaps: count(gaps).slice(0, 15), colors: count(colors).slice(0, 20), bgs: count(bgs).slice(0, 20),
      borders: count(borders).slice(0, 10), heights: count(heights).slice(0, 15),
      nodes: nodes.length,
    };
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
