// Main-thread side of the Python Blocks worker.  One warm worker keeps the
// local Python runtime loaded between runs; Stop or a time limit terminates it
// and the next run starts a fresh one.  Each run gets fresh variables and a
// fresh turtle module inside the worker.

export const RUN_TIMEOUT_MS = 20000;
export const LOAD_TIMEOUT_MS = 90000;

export class RunCancelled extends Error {
  constructor(reason, message) {super(message); this.reason = reason;}
}

export class TurtleRunner {
  constructor({workerFactory = () => new Worker(new URL('./turtle-worker.js', import.meta.url), {type: 'module'}), runTimeout = RUN_TIMEOUT_MS, loadTimeout = LOAD_TIMEOUT_MS, onState = () => {}} = {}) {
    Object.assign(this, {workerFactory, runTimeout, loadTimeout, onState});
    this.worker = null; this.ready = null; this.id = 0; this.pending = new Map(); this.queue = Promise.resolve(); this.disposed = false; this.state = 'idle';
    this.generation = 0; this.waiting = new Set();
  }

  setState(state) {this.state = state; this.onState(state);}

  ensureWorker() {
    if (this.disposed) throw new RunCancelled('closed', 'Python Blocks has closed.');
    if (this.worker) return this.ready;
    const worker = this.workerFactory();
    this.worker = worker;
    worker.onmessage = ({data}) => {
      const job = this.pending.get(data?.id);
      if (!job || this.worker !== worker) return;
      this.pending.delete(data.id);
      clearTimeout(job.timer);
      if (data.type === 'failed') job.reject(new Error(data.message || 'Python could not start.'));
      else job.resolve(data);
    };
    worker.onerror = event => {
      event?.preventDefault?.();
      if (this.worker === worker) this.reset(new RunCancelled('crashed', 'Python stopped unexpectedly. Run again to restart it.'));
    };
    this.setState('loading');
    this.ready = this.send('load', {}, this.loadTimeout, 'The local Python runtime did not load in time. Prepare the offline pack or try again.')
      .then(() => {if (this.worker === worker) this.setState('ready');}, error => {
        // A failed start must not stick: drop this worker so the next Run tries again.
        if (this.worker === worker) this.reset(error instanceof RunCancelled ? error : new RunCancelled('failed', error?.message || 'Python could not start.'));
        throw error;
      });
    this.ready.catch(() => {});
    return this.ready;
  }

  send(type, payload, timeout, timeoutMessage) {
    const id = ++this.id, worker = this.worker;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.worker === worker) this.reset(new RunCancelled('timeout', timeoutMessage));
      }, timeout);
      this.pending.set(id, {resolve, reject, timer});
      worker.postMessage({id, type, ...payload});
    });
  }

  load() {
    try {return this.ensureWorker();} catch (error) {return Promise.reject(error);}
  }

  // Runs are queued so a target-picture run and a student run never overlap.
  // Stop cancels every run that is still waiting (for Python to load or for an
  // earlier run) at once, and a cancelled run is never sent to the worker.
  run(code, {input = '', seed = null, trace = false, limit = undefined} = {}) {
    const generation = this.generation;
    let cancel;
    const cancelled = new Promise((_, reject) => {cancel = reject;});
    cancelled.catch(() => {});
    this.waiting.add(cancel);
    const stopped = () => new RunCancelled('stopped', 'Stopped.');
    const inner = this.queue.then(async () => {
      if (generation !== this.generation) throw stopped();
      await this.ensureWorker();
      if (generation !== this.generation) throw stopped();
      this.setState('running');
      try {
        return await this.send('run', {code, input, seed, trace, limit}, this.runTimeout, `Stopped after ${Math.round(this.runTimeout / 1000)} seconds. Is there a loop that never ends?`);
      } finally {
        if (this.worker && this.state === 'running') this.setState('ready');
      }
    });
    this.queue = inner.catch(() => {});
    const job = Promise.race([inner, cancelled]);
    job.then(() => this.waiting.delete(cancel), () => this.waiting.delete(cancel));
    return job;
  }

  reset(reason) {
    const worker = this.worker;
    this.worker = null; this.ready = null;
    worker?.terminate();
    for (const job of this.pending.values()) {clearTimeout(job.timer); job.reject(reason);}
    this.pending.clear();
    if (!this.disposed) this.setState('idle');
  }

  stop() {
    this.generation += 1;
    for (const cancel of this.waiting) cancel(new RunCancelled('stopped', 'Stopped.'));
    this.waiting.clear();
    if (this.worker && this.state === 'running') this.reset(new RunCancelled('stopped', 'Stopped.'));
  }

  dispose() {
    this.disposed = true;
    this.reset(new RunCancelled('closed', 'Python Blocks has closed.'));
    this.onState = () => {};
  }
}
