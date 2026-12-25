/**
 * Tiny typed event bus. Tools emit events; the stage system, vitals and
 * mentor panel subscribe. Modules never import each other directly for this.
 */
import type { Mesh, Vector3 } from 'three';
import type { ToolId } from './state';

export interface SimEvents {
  clipChanged: Record<string, never>;
  procedureChanged: { active: number };
  alarm: Record<string, never>;
  injury: { object: Mesh; point: Vector3; normal: Vector3; pierce: boolean };
  heartbeat: { hr: number };
  toolChanged: { tool: ToolId };
  retractionChanged: { value: number };
  arachnoidCut: { index: number; total: number };
  csfDrained: { level: number; slack: number };
  coagulate: { kind: string; id: string; point: Vector3 };
  adhesionReleased: { index: number; total: number };
  domeHandled: { speed: number; rough: boolean };
  /** Something touched with a tool (used later for "identify" goals). */
  touched: { tool: ToolId; kind: string; id: string; point: Vector3 };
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
