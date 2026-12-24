// Захват страницы сайта в Figma (generate_figma_design) своим Chrome, с лечением CORS.
// node cap.js <url> <captureId> [--m] [--maxh=12000] [--dry=out.png] [--click=sel] [--hover=sel] [--wait=ms] [--hide=sel,sel]
//
// Зачем свой скрипт, а не MCP-браузер: кросс-доменные картинки без CORS «портят» canvas,
// и capture.js выбрасывает их из захвата (Delamoda 19.11.2026 — 4 картинки из 112).
// Лечится перехватом ответов: снять CSP, добавить access-control-allow-origin: *,
// затем перезапросить все <img> с crossOrigin="anonymous".
const { chromium } = require('playwright');

const argv = process.argv.slice(2);
const pos = argv.filter(a => !a.startsWith('--'));
const flag = k => argv.includes('--' + k);
const opt = (k, d) => { const a = argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };

const [url, captureId] = pos;
if (!url) { console.error('usage: node cap.js <url> <captureId> [--m] [--dry=out.png]'); process.exit(2); }

const MOBILE = flag('m');
const VP = MOBILE ? { width: 390, height: 844 } : { width: 1440, height: 900 };
const MAXH = parseInt(opt('maxh', '14000'), 10);
const DRY = opt('dry');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const ctx = await browser.newContext({
    viewport: VP,
    deviceScaleFactor: 1,
    isMobile: MOBILE,
    hasTouch: MOBILE,
    userAgent: MOBILE
      ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      : undefined,
    reducedMotion: 'reduce',
  });

  // снять CSP и открыть CORS для всего, что грузит страница
  await ctx.route('**/*', async route => {
    try {
      const response = await route.fetch({ timeout: 30000 });
      const headers = { ...response.headers() };
      delete headers['content-security-policy'];
      delete headers['content-security-policy-report-only'];
      delete headers['cross-origin-resource-policy'];
      delete headers['x-frame-options'];
      // route.fetch отдаёт тело уже распакованным: оставить content-encoding/length —
      // браузер попытается распаковать ещё раз и покажет пустую страницу (Moskin 19.11.2026)
      delete headers['content-encoding'];
      delete headers['content-length'];
      headers['access-control-allow-origin'] = '*';
      headers['timing-allow-origin'] = '*';
      await route.fulfill({ response, headers });
    } catch (e) { try { await route.continue(); } catch (_) {} }
  });

  const page = await ctx.newPage();
  page.on('dialog', d => d.dismiss().catch(() => {}));
  // Shopify отвечает 429 «Too many requests», если ходить часто — подождать и повторить
  let resp = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  for (let i = 1; i <= 4; i++) {
    const limited = (resp && resp.status() === 429) ||
      await page.evaluate(() => /too many requests|занадто багато запитів/i.test(document.body.innerText.slice(0, 300)));
    if (!limited) break;
    const pause = 45000 * i;
    console.log(`429 — пауза ${pause / 1000} c, попытка ${i}`);
    await page.waitForTimeout(pause);
    resp = await page.goto(url, { waitUntil: 'load', timeout: 90000 });
  }
  await page.waitForTimeout(2500);
  const ok = await page.evaluate(() => document.images.length > 0 || document.documentElement.scrollHeight > 1500);
  if (!ok) console.log('WARN: страница выглядит пустой — захват будет бесполезным');

  // ленивые картинки → сразу, и перезапрос с crossOrigin, чтобы canvas не «портился»
  const prepImages = async (pg) => await pg.evaluate(async () => {
    document.querySelectorAll('img').forEach(i => {
      i.loading = 'eager';
      if (i.dataset && i.dataset.src && !i.src) i.src = i.dataset.src;
    });
    await new Promise(r => setTimeout(r, 300));
    await Promise.all([...document.images].map(i => new Promise(res => {
      const src = i.currentSrc || i.src;
      if (!src || src.startsWith('data:')) return res();
      try {
        i.crossOrigin = 'anonymous';
        i.src = '';
        i.src = src;
      } catch (e) { return res(); }
      if (i.complete) return res();
      i.addEventListener('load', res, { once: true });
      i.addEventListener('error', res, { once: true });
      setTimeout(res, 8000);
    })));
  });
  await prepImages(page);

  // прокрутить до низа и обратно — догрузить то, что висит на observer
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 400));
  });

  // cookie-баннеры: сначала попробовать нажать «принять», остаток — скрыть
  if (!flag('nocookie')) {
    const names = [/^(accept|accept all|allow all|got it|ok)/i, /(akzeptieren|zustimmen|alle erlauben)/i,
      /(прийняти|погоджуюсь|принять|согласен)/i];
    for (const re of names) {
      try { await page.getByRole('button', { name: re }).first().click({ timeout: 2500 }); await page.waitForTimeout(600); break; } catch (e) {}
    }
    await page.evaluate(() => {
      const bad = /cookie|consent|gdpr|privacy-banner/i;
      for (const el of document.querySelectorAll('div,section,aside,dialog')) {
        const id = (el.id || '') + ' ' + (el.className || '').toString();
        if (!bad.test(id)) continue;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.position === 'sticky' || el.tagName === 'DIALOG') {
          el.style.setProperty('display', 'none', 'important');
        }
      }
    });
    await page.waitForTimeout(400);
  }

  // плавающие чат-виджеты и всплывашки подписки — в кадр не нужны
  await page.evaluate(() => {
    const bad = /chat|gorgias|intercom|tidio|zendesk|drift|crisp|tawk|livechat|klaviyo|popup|newsletter-modal/i;
    for (const el of document.querySelectorAll('div,iframe,aside,section,dialog')) {
      const id = (el.id || '') + ' ' + (el.className || '').toString() + ' ' + (el.getAttribute('aria-label') || '');
      if (!bad.test(id)) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || el.tagName === 'DIALOG') el.style.setProperty('display', 'none', 'important');
    }
  });

  for (const sel of (opt('hide', '') ? opt('hide').split(',') : [])) {
    await page.evaluate(s => document.querySelectorAll(s).forEach(e => e.style.display = 'none'), sel).catch(() => {});
  }
  if (opt('click')) { await page.locator(opt('click')).first().click({ timeout: 10000 }).catch(e => console.log('click:', e.message.slice(0, 80))); await page.waitForTimeout(900); }

  if (opt('wait')) await page.waitForTimeout(parseInt(opt('wait'), 10));
  if (opt('hover')) { await page.hover(opt('hover'), { timeout: 10000 }).catch(e => console.log('hover:', e.message.slice(0, 80))); await page.waitForTimeout(900); }

  // окно на всю высоту страницы — иначе захват режется и ленивое не раскрывается
  const full = await page.evaluate(() => document.documentElement.scrollHeight);
  const h = Math.min(full + 100, MAXH);
  if (h > VP.height) { await page.setViewportSize({ width: VP.width, height: h }); await page.waitForTimeout(1200); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(800);

  // сценарий состояния: --steps-file=steps.json — массив шагов по порядку
  // {"click":sel} {"fill":[sel,val]} {"hover":sel} {"press":key} {"wait":ms} {"goto":url} {"eval":"js"}
  const stepsFile = opt('steps-file');
  if (stepsFile) {
    const steps = JSON.parse(require('fs').readFileSync(stepsFile, 'utf8'));
    for (const s of steps) {
      try {
        if (s.click) { await page.locator(s.click).first().click({ timeout: 15000 }); await page.waitForTimeout(s.after || 900); }
        else if (s.fill) { await page.locator(s.fill[0]).first().fill(String(s.fill[1])); await page.waitForTimeout(s.after || 1200); }
        else if (s.hover) { await page.hover(s.hover, { timeout: 15000 }); await page.waitForTimeout(s.after || 900); }
        else if (s.press) { await page.keyboard.press(s.press); await page.waitForTimeout(s.after || 900); }
        else if (s.wait) { await page.waitForTimeout(s.wait); }
        else if (s.goto) { await page.goto(s.goto, { waitUntil: 'load', timeout: 90000 }); await page.waitForTimeout(s.after || 3000); await prepImages(page); }
        else if (s.eval) { await page.evaluate(s.eval); await page.waitForTimeout(s.after || 600); }
        console.log('step ok', JSON.stringify(s).slice(0, 70));
      } catch (e) { console.log('STEP FAIL', JSON.stringify(s).slice(0, 70), '—', e.message.slice(0, 90)); }
    }
    const after = await page.evaluate(() => ({ url: location.pathname, h: document.documentElement.scrollHeight,
      overlay: [...document.querySelectorAll('div,dialog,aside')].some(e => e.getClientRects().length && getComputedStyle(e).position === 'fixed' && e.getBoundingClientRect().height > 300) }));
    console.log('after steps', JSON.stringify(after));
    // подсказки поиска и новые страницы приносят свои картинки — им тоже нужен crossOrigin
    await prepImages(page);
  }
  if (opt('hover')) { await page.hover(opt('hover')).catch(() => {}); await page.waitForTimeout(600); }

  const stat = await page.evaluate(() => {
    const imgs = [...document.images];
    let tainted = 0;
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d');
    for (const i of imgs.slice(0, 40)) {
      if (!i.naturalWidth) continue;
      try { g.drawImage(i, 0, 0, 8, 8); c.toDataURL(); } catch (e) { tainted++; }
    }
    return { h: document.documentElement.scrollHeight, imgs: imgs.length, loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length, taintedOf40: tainted };
  });
  console.log('page', JSON.stringify(stat));

  if (DRY) { await page.screenshot({ path: DRY, fullPage: false }); console.log('dry', DRY); await browser.close(); return; }

  const js = await (await ctx.request.get('https://mcp.figma.com/mcp/html-to-design/capture.js')).text();
  await page.evaluate(t => { const e = document.createElement('script'); e.textContent = t; document.head.appendChild(e); }, js);
  await page.waitForTimeout(1200);
  // панель захвата не должна попасть в кадр
  await page.evaluate(() => {
    document.querySelectorAll('[id*=figma], [class*=figma-capture], [data-figma-capture]').forEach(e => {
      if (e.tagName !== 'SCRIPT') e.style.setProperty('display', 'none', 'important');
    });
  });
  if (opt('hover')) { await page.hover(opt('hover')).catch(() => {}); await page.waitForTimeout(500); }

  try {
    const r = await Promise.race([
      page.evaluate(([id]) => window.figma.captureForDesign({
        captureId: id,
        endpoint: `https://mcp.figma.com/mcp/capture/${id}/submit?bindVariables=true`,
        selector: 'body',
      }), [captureId]),
      new Promise(r => setTimeout(() => r('timeout-40s (захват мог уйти — опросить captureId)'), 40000)),
    ]);
    console.log('ok', JSON.stringify(r).slice(0, 200));
  } catch (e) {
    console.log('evaluate:', e.message.slice(0, 160), '(«context destroyed» — норма, опросить captureId)');
  }
  await page.waitForTimeout(4000);
  process.exit(0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
