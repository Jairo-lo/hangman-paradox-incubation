export class TypedEventBus<Events extends object> {
  private readonly listeners: { [K in keyof Events]?: Set<(payload: Events[K]) => void> } = {};

  on<K extends keyof Events>(type: K, listener: (payload: Events[K]) => void): () => void {
    const group = (this.listeners[type] ??= new Set());
    group.add(listener);
    return () => {
      group.delete(listener);
    };
  }

  emit<K extends keyof Events>(type: K, payload: Events[K]): void {
    const group = this.listeners[type];
    if (group) for (const listener of [...group]) listener(payload);
  }
}
