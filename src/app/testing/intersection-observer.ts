/** Stub do IntersectionObserver para o jsdom. */
export class IntersectionObserverStub {
  static instances: IntersectionObserverStub[] = [];
  constructor(public callback: IntersectionObserverCallback) {
    IntersectionObserverStub.instances.push(this);
  }
  observe() {
    // stub
  }
  unobserve() {
    // stub
  }
  disconnect() {
    // stub
  }
  trigger(isIntersecting = true) {
    this.callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}

export const installIntersectionObserverStub = () => {
  IntersectionObserverStub.instances = [];
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IntersectionObserverStub;
};
