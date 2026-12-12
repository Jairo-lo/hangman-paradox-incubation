import { describe, expect, it } from 'vitest';
import { TypedEventBus } from '../../src/domain/events/TypedEventBus';

// REQ-01.1.2 · CA-01.1.2.1 · TSK-01.1.2.1 · TST-01.1.2.1
describe('TypedEventBus subscription changes', () => {
  it('uses the listeners present at the start of each emission', () => {
    const bus = new TypedEventBus<{ score: number; message: string }>();
    const received: string[] = [];
    const added = (points: number) => received.push(`added:${String(points)}`);
    bus.on('score', (points) => {
      received.push(`first:${String(points)}`);
      unsubscribe();
      bus.on('score', added);
    });
    const unsubscribe = bus.on('score', (points) => received.push(`second:${String(points)}`));
    bus.on('message', (message) => received.push(message));

    bus.emit('score', 2);
    bus.emit('message', 'ready');
    bus.emit('score', 4);

    expect(received).toEqual(['first:2', 'second:2', 'ready', 'first:4', 'added:4']);
  });
});
