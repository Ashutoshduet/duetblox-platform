// Replace every network entry point on the worker global AND on its prototype chain
// with a non-writable, non-configurable stub, so `delete self.fetch` or
// `Object.getPrototypeOf(self).fetch.call(self, …)` cannot bring the real one back.
export function lockNetwork(blocked, scope = globalThis) {
  const stub = async () => blocked();
  const lock = (owner, name, value) => {
    try {Object.defineProperty(owner, name, {value, writable: false, configurable: false});} catch { /* already locked */ }
  };
  const Blocked = function Blocked() {blocked();}; // `new WebSocket(…)` gets the same friendly error
  const names = {fetch: stub, XMLHttpRequest: Blocked, WebSocket: Blocked, EventSource: Blocked, Worker: Blocked,
    SharedWorker: Blocked, importScripts: blocked, WebTransport: Blocked};
  for (const [name, value] of Object.entries(names)) {
    lock(scope, name, value);
    for (let proto = Object.getPrototypeOf(scope); proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
      if (Object.prototype.hasOwnProperty.call(proto, name)) lock(proto, name, value);
    }
  }
  const nav = scope.navigator;
  if (nav) {
    for (let proto = nav; proto && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {
      if (Object.prototype.hasOwnProperty.call(proto, 'sendBeacon')) lock(proto, 'sendBeacon', () => false);
    }
  }
}
