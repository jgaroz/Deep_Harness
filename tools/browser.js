/* Drives an installed Chrome, Edge or Chromium through the DevTools protocol, with no dependencies.
   Every page has its own private storage, so several can be tested side by side.

     const browser = await launch('my-tool');
     const page = await browser.page({ width: 375, height: 812, touch: true });
     await page.open(url);
     await page.run(() => document.title);
     await browser.close(); */
const { spawn } = require('node:child_process'),
  { createHash } = require('node:crypto'),
  fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');

const pause = ms => new Promise(r => setTimeout(r, ms));

function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const { env, platform } = process,
    join = (dirs, names) => dirs.filter(Boolean).flatMap(d => names.map(n => path.join(d, n)));
  const places =
    platform === 'win32'
      ? join(
          [env.ProgramFiles, env['ProgramFiles(x86)'], env.LOCALAPPDATA],
          [
            'Google/Chrome/Application/chrome.exe',
            'Microsoft/Edge/Application/msedge.exe',
            'Chromium/Application/chrome.exe',
          ],
        )
      : platform === 'darwin'
        ? join(
            ['/Applications', path.join(os.homedir(), 'Applications')],
            [
              'Google Chrome.app/Contents/MacOS/Google Chrome',
              'Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
              'Chromium.app/Contents/MacOS/Chromium',
            ],
          )
        : join((env.PATH || '').split(':'), [
            'google-chrome',
            'google-chrome-stable',
            'chromium',
            'chromium-browser',
            'microsoft-edge',
          ]);
  const found = places.find(p => fs.existsSync(p));
  if (!found) throw Error('No Chrome, Edge or Chromium found. Install one, or set CHROME_PATH to its program file.');
  return found;
}

/* Starts a browser that talks through a pipe. No port is open, and the browser closes by itself when this program ends,
   even if somebody stops it halfway. Its profile folder is removed at the end. A run that was stopped leaves the folder
   behind, and the next one uses it again, so nothing piles up. */
async function launch(name = 'default') {
  const project = createHash('sha1').update(__dirname).digest('hex').slice(0, 8);
  /* a second run at the same time finds the first folder in use and takes the next one */
  for (let n = 1; ; n++) {
    const browser = await start(path.join(os.tmpdir(), 'deep-harness', project, `${name}-${n}`));
    if (!browser.failed) return browser;
    if (n === 4) throw Error(`The browser closes at once. This is what it said:\n${browser.failed}`);
  }
}

async function start(profile) {
  fs.mkdirSync(profile, { recursive: true });
  const child = spawn(
    findBrowser(),
    [
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--disable-extensions',
      /* no downloads behind our back, and no questions about the passwords on a Mac */
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--use-mock-keychain',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      ...(process.env.CHROME_FLAGS || '').split(' ').filter(Boolean),
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] },
  );
  const [, , errors, input, output] = child.stdio,
    waiting = new Map(),
    listeners = new Map();
  let said = '',
    last = 0,
    part = '';
  errors.setEncoding('utf8').on('data', text => (said = (said + text).slice(-2000)));
  input.on('error', () => {}); /* the browser is gone, and "close" below has more to say about it */
  /* messages are JSON, with a zero byte after each one */
  output.setEncoding('utf8').on('data', text => {
    const messages = (part + text).split('\0');
    part = messages.pop();
    for (const m of messages.map(x => JSON.parse(x))) {
      if (!m.id) {
        listeners.get(m.sessionId)?.(m);
        continue;
      }
      const { resolve, reject, method } = waiting.get(m.id);
      waiting.delete(m.id);
      m.error ? reject(Error(`${method}: ${m.error.message}`)) : resolve(m.result);
    }
  });
  const gone = new Promise(resolve => {
    child.once('error', e => resolve(e.message));
    child.once('exit', code => resolve(`code ${code}. ${said.trim()}`));
  });
  gone.then(why => {
    for (const { reject, method } of waiting.values()) reject(Error(`${method}: the browser has closed, ${why}`));
    waiting.clear();
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject, method });
      input.write(`${JSON.stringify({ id: last, method, params, sessionId })}\0`);
    });

  try {
    await send('Browser.getVersion');
  } catch {
    return { failed: await gone };
  }
  return {
    page: options => openPage(send, listeners, options),
    async close() {
      send('Browser.close').catch(() => {});
      const late = setTimeout(() => child.kill(), 5000);
      await gone;
      clearTimeout(late);
      /* the system can hold on to a file for a moment. If it does not let go, the next run gets the folder */
      await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(() => {});
    },
  };
}

/* scale: device pixels per CSS pixel · touch: a phone · calm: reduced motion · fonts: false blocks the web fonts */
async function openPage(
  send,
  listeners,
  { width = 1280, height = 800, scale = 1, touch = false, calm = false, fonts = true } = {},
) {
  const { browserContextId } = await send('Target.createBrowserContext'),
    { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true }),
    { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }),
    cdp = (method, params) => send(method, params, sessionId),
    problems = [];
  let loaded = () => {};
  listeners.set(sessionId, ({ method, params }) => {
    if (method === 'Page.loadEventFired') loaded();
    if (method === 'Runtime.exceptionThrown') {
      const { exception, text } = params.exceptionDetails;
      problems.push(`Page error: ${exception?.description || text}`);
    }
    if (method === 'Log.entryAdded' && params.entry.level === 'error') {
      const { text, url = '' } = params.entry;
      if (!/favicon|fonts\.g/.test(url)) problems.push(`Console error: ${text} ${url}`);
    }
  });
  for (const domain of ['Page', 'Runtime', 'Log', 'Network']) await cdp(`${domain}.enable`);
  if (calm)
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (!fonts) await cdp('Network.setBlockedURLs', { urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*'] });

  const page = {
    problems,
    pause,
    cdp,
    size: (w, h = height) =>
      cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: touch }),
    /* first: source text to run once, before the scripts of the page */
    async open(url, first = '') {
      const done = new Promise(r => (loaded = r)),
        { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: first }),
        { errorText } = await cdp('Page.navigate', { url });
      if (errorText) throw Error(`${url}: ${errorText}`);
      const late = setTimeout(loaded, 15000);
      await done;
      clearTimeout(late);
      await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      await page.run(() => document.fonts.ready.then(() => new Promise(r => setTimeout(r, 150))));
    },
    /* Runs a function, or source text, in the page. Arguments and the result travel as JSON. */
    async run(code, ...args) {
      const expression = typeof code === 'function' ? `(${code})(...${JSON.stringify(args)})` : code,
        r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    /* the ending of the name chooses the format: .png, .jpeg or .webp */
    async picture(file) {
      const format = path.extname(file).slice(1),
        { data } = await cdp('Page.captureScreenshot', { format, ...(format === 'png' ? {} : { quality: 90 }) });
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    },
    /* the middle of an element, once it has stopped moving and nothing covers it; waits up to three seconds */
    async spot(selector) {
      const at = await page.run(async s => {
        const el = document.querySelector(s);
        if (!el) return 'is missing';
        const seen = el.getBoundingClientRect();
        if (seen.top < 0 || seen.bottom > innerHeight) el.scrollIntoView({ block: 'center', behavior: 'instant' });
        let still = 0,
          old = '',
          over;
        for (const end = performance.now() + 3000; performance.now() < end;) {
          await new Promise(r => requestAnimationFrame(r));
          const { left, top, width, height } = el.getBoundingClientRect(),
            now = [left + width / 2, top + height / 2];
          still = String(now) === old ? still + 1 : 0;
          old = String(now);
          over = document.elementFromPoint(...now);
          if (still >= 3 && over && (el.contains(over) || over.contains(el))) return now;
        }
        return over
          ? `is covered by <${over.tagName} id="${over.id}" class="${over.className}">`
          : 'is outside the window';
      }, selector);
      if (typeof at === 'string') throw Error(`${selector} ${at}`);
      return at;
    },
    async hover(selector) {
      const [x, y] = await page.spot(selector);
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'mouse' });
    },
    async click(selector) {
      const [x, y] = await page.spot(selector),
        at = { x, y, button: 'left', clickCount: 1 };
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, pointerType: 'mouse' });
      await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...at });
      await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at });
      await pause(120);
    },
    async tap(selector) {
      const [x, y] = await page.spot(selector);
      await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await pause(300);
    },
    async press(key) {
      const [code, number, text] = {
        Tab: ['Tab', 9],
        Enter: ['Enter', 13, '\r'],
        Escape: ['Escape', 27],
        ' ': ['Space', 32, ' '],
      }[key] || [`Digit${key}`, key.charCodeAt(0), key];
      const event = { key, code, windowsVirtualKeyCode: number };
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...(text ? { text } : {}) });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
      await pause(150);
    },
    close: () => send('Target.disposeBrowserContext', { browserContextId }),
  };
  await page.size(width, height);
  return page;
}

module.exports = { launch, pause };
