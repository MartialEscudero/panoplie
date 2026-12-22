import { spawn } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';

const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

export class Chrome {
  lastId = 0;
  rest = '';
  pending = new Map();
  listeners = [];
  stopped = null;
  process;

  constructor(profile) {
    // Loading an extension over the protocol is only allowed through a pipe.
    this.process = spawn(
      chromePath,
      [
        '--headless=new',
        '--remote-debugging-pipe',
        '--enable-unsafe-extension-debugging',
        '--no-first-run',
        '--hide-scrollbars',
        `--user-data-dir=${profile}`,
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
    );
    const stop = (error) => {
      this.stopped ??= error;
      for (const { reject } of this.pending.values()) {
        reject(error);
      }
      this.pending.clear();
    };
    this.process.on('error', (cause) =>
      stop(
        new Error(`Chrome did not start. Give its path in CHROME_PATH: ${chromePath}`, { cause }),
      ),
    );
    this.process.on('exit', () => stop(new Error(`Chrome has stopped: ${chromePath}`)));
    this.process.stdio[3].on('error', (cause) =>
      stop(new Error(`Chrome cannot be reached: ${chromePath}`, { cause })),
    );
    const output = this.process.stdio[4];
    output.setEncoding('utf8');
    output.on('data', (text) => this.receive(text));
  }

  receive(text) {
    const messages = (this.rest + text).split('\0');
    this.rest = messages.pop() ?? '';
    for (const raw of messages) {
      const message = JSON.parse(raw);
      const request = message.id === undefined ? undefined : this.pending.get(message.id);
      if (message.id === undefined || request === undefined) {
        this.listeners.forEach((listener) => listener(message));
        continue;
      }
      this.pending.delete(message.id);
      if (message.error) {
        request.reject(new Error(message.error.message));
      } else {
        request.resolve(message.result ?? {});
      }
    }
  }

  send(method, params = {}, sessionId) {
    if (this.stopped) {
      return Promise.reject(this.stopped);
    }
    const id = ++this.lastId;
    const input = this.process.stdio[3];
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      input.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
  }

  onMessage(listener) {
    this.listeners.push(listener);
  }

  async loadExtension(path) {
    return (await this.send('Extensions.loadUnpacked', { path })).id;
  }

  async open(url = 'about:blank') {
    const { targetId } = await this.send('Target.createTarget', { url });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    return new Tab(this, targetId, sessionId);
  }

  async close() {
    const { pid, exitCode, signalCode } = this.process;
    if (pid === undefined || exitCode !== null || signalCode !== null) {
      return;
    }
    const exit = new Promise((resolve) => this.process.once('exit', resolve));
    this.process.kill();
    await exit;
  }
}

export class Tab {
  chrome;
  targetId;
  sessionId;

  constructor(chrome, targetId, sessionId) {
    this.chrome = chrome;
    this.targetId = targetId;
    this.sessionId = sessionId;
  }

  send(method, params = {}) {
    return this.chrome.send(method, params, this.sessionId);
  }

  async activate() {
    await this.chrome.send('Target.activateTarget', { targetId: this.targetId });
  }

  async resize(width, height, deviceScaleFactor = 2) {
    const metrics = { width, height, deviceScaleFactor, mobile: false };
    await this.send('Emulation.setDeviceMetricsOverride', metrics);
  }

  // The function runs in the tab: it only knows its arguments.
  async run(code, ...args) {
    const answer = await this.send('Runtime.evaluate', {
      expression: `(${code})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (answer.exceptionDetails !== undefined) {
      throw new Error(`Failed in the tab: ${JSON.stringify(answer.exceptionDetails)}`);
    }
    return answer.result?.value;
  }

  async waitFor(selector) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if (await this.run((value) => document.querySelector(value) !== null, selector)) {
        return;
      }
      await wait(100);
    }
    throw new Error(`Not found in the tab: ${selector}`);
  }

  // Ends once the content has been still for a moment.
  async settle() {
    let previous = '';
    let still = 0;
    for (let attempt = 0; attempt < 60 && still < 4; attempt += 1) {
      await wait(150);
      const content = await this.run(() => document.body.innerHTML);
      still = content === previous ? still + 1 : 0;
      previous = content;
    }
    if (still < 4) {
      throw new Error('The content of the tab never stops changing.');
    }
  }

  async mouse(type, point) {
    await this.send('Input.dispatchMouseEvent', {
      type: `mouse${type}`,
      ...point,
      button: type === 'Moved' ? 'none' : 'left',
      buttons: type === 'Pressed' ? 1 : 0,
      clickCount: type === 'Moved' ? 0 : 1,
    });
  }

  async click(point) {
    await this.mouse('Pressed', point);
    await this.mouse('Released', point);
  }

  async screenshot() {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    return Buffer.from(data, 'base64');
  }
}
