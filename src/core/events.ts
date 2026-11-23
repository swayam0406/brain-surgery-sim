/**
 * Tiny typed event bus. Tools emit events; the stage system, vitals and
 * mentor panel subscribe. Modules never import each other directly for this.
 */

export interface SimEvents {
  heartbeat: { hr: number };
  retractionChanged: { value: number };
}

type Handler<T> = (payload: T) => void;

class EventBus<E extends object> {
  private map = new Map<keyof E, Set<Handler<any>>>();

  on<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void {
    if (!this.map.has(type)) this.map.set(type, new Set());
    this.map.get(type)!.add(fn);
    return () => this.map.get(type)!.delete(fn);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    this.map.get(type)?.forEach((fn) => fn(payload));
  }
}

export const bus = new EventBus<SimEvents>();
