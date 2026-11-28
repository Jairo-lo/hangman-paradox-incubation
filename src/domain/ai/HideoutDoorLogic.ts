import balance from '../config/balance.json';

export type DoorState = 'closed' | 'available' | 'occupied';
export class HideoutDoorLogic {
  private remaining = 0;
  private cooldown = 0;
  private active: number | null = null;

  get hidden(): boolean {
    return this.active !== null;
  }

  state(id: number, available: boolean): DoorState {
    if (this.active === id) return 'occupied';
    return available && this.cooldown === 0 ? 'available' : 'closed';
  }

  use(id: number, available: boolean): boolean {
    if (this.active !== null) {
      this.leave();
      return true;
    }
    if (!available || this.cooldown > 0) return false;
    this.active = id;
    this.remaining = balance.campaign.hideSeconds;
    return true;
  }

  tick(seconds: number): void {
    this.cooldown = Math.max(0, this.cooldown - seconds);
    if (this.active === null) return;
    this.remaining -= seconds;
    if (this.remaining <= 0) this.leave();
  }

  reset(): void {
    this.active = null;
    this.remaining = 0;
    this.cooldown = 0;
  }

  private leave(): void {
    this.reset();
    this.cooldown = 3;
  }
}
