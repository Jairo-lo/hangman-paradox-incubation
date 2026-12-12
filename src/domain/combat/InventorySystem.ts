import balance from '../config/balance.json';

export type Weapon = keyof typeof balance.weapons;
export type Pickup = Weapon | 'calmer';
export interface InventorySnapshot {
  weapon: Weapon | null;
  durability: number;
  calmers: number;
}

export class InventorySystem {
  private state: InventorySnapshot = { weapon: null, durability: 0, calmers: 0 };

  snapshot(): InventorySnapshot {
    return { ...this.state };
  }

  restore(state: InventorySnapshot): void {
    const maxDurability = state.weapon ? balance.weapons[state.weapon].durability : 0;
    const durability = Number.isFinite(state.durability)
      ? Math.max(0, Math.min(maxDurability, Math.floor(state.durability)))
      : 0;
    this.state = {
      weapon: durability > 0 ? state.weapon : null,
      durability,
      calmers: Number.isFinite(state.calmers)
        ? Math.max(0, Math.min(balance.campaign.maxCalmers, Math.floor(state.calmers)))
        : 0,
    };
  }

  pick(item: Pickup): boolean {
    if (item === 'calmer') {
      if (this.state.calmers >= balance.campaign.maxCalmers) return false;
      this.state.calmers += 1;
    } else {
      this.state.weapon = item;
      this.state.durability = balance.weapons[item].durability;
    }
    return true;
  }

  consume(): boolean {
    if (this.state.calmers === 0) return false;
    this.state.calmers -= 1;
    return true;
  }

  swing(): void {
    if (this.state.weapon === null) return;
    this.state.durability = Math.max(0, this.state.durability - 1);
    if (this.state.durability === 0) this.state.weapon = null;
  }
}
