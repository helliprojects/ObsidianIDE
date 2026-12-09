// A typed, instance-scoped bus for internal lifecycle notifications.
export class EventBus<Events extends object> {
  private listeners = new Map<keyof Events, Set<(payload: unknown) => void>>();

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): () => void {
    const wrapped = (payload: unknown) => listener(payload as Events[K]);
    const listeners = this.listeners.get(event) ?? new Set<(payload: unknown) => void>();
    listeners.add(wrapped);
    this.listeners.set(event, listeners);
    return () => {
      listeners.delete(wrapped);
      if (!listeners.size && this.listeners.get(event) === listeners) this.listeners.delete(event);
    };
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    for (const listener of [...(this.listeners.get(event) ?? [])]) listener(payload);
  }

  clear(): void { this.listeners.clear(); }
}

export type LifecycleEvents = { layoutChange: undefined };
