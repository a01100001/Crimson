import { describe, expect, it } from 'vitest';
import { readMenu, removeDinner, writeDish } from '@/lib/menu';
import type { Vault } from '@/lib/vault';
import { pair } from './fake-server';

const evening = async () => {
  const p = await pair();
  const id = await p.him.put('fokusGift', { text: 'See you there', at: '2026-12-24T10:00:00.000Z', dinner: { date: '2026-12-31', time: '20:00', menu: ['Fish', 'Salad'], arrives: '2026-12-30' } });
  await p.him.sync();
  await p.her.sync();
  const both = async () => {
    for (let i = 0; i < 2; i++) {
      await p.him.sync();
      await p.her.sync();
    }
  };
  return { ...p, id, both };
};
const on = (v: Vault, id: string) => readMenu(v, id).on.map((d) => d.text);
const dish = (v: Vault, id: string, text: string) => readMenu(v, id).on.find((d) => d.text === text)!.id;

describe('one menu, two phones', () => {
  it('both can add, change and take off dishes, and see the same page', async () => {
    const { her, him, id, both } = await evening();
    await writeDish(her, id, 'tracker', 'Pumpkin soup');
    await writeDish(her, id, 'tracker', 'Fish with lemon', dish(her, id, 'Fish'));
    await both();
    expect(on(him, id)).toEqual(['Fish with lemon', 'Salad', 'Pumpkin soup']);
    expect(readMenu(him, id).on[0].from).toBe('tracker');
    await writeDish(him, id, 'partner', '', dish(him, id, 'Salad'));
    await both();
    expect(on(her, id)).toEqual(['Fish with lemon', 'Pumpkin soup']);
    expect(readMenu(her, id).off).toMatchObject([{ text: 'Salad', from: 'partner' }]);
  });

  it('keeps both versions when they change the same dish at the same time', async () => {
    const { her, him, server, id, both } = await evening();
    server.down = true;
    await writeDish(her, id, 'tracker', 'Grilled fish', dish(her, id, 'Fish'));
    await writeDish(him, id, 'partner', 'Fish pie', dish(him, id, 'Fish'));
    server.down = false;
    await both();
    expect(on(her, id).slice(0, 2).sort()).toEqual(['Fish pie', 'Grilled fish']);
    expect(on(her, id)).toEqual(on(him, id));
    expect(on(her, id)).toHaveLength(3);
  });

  it('a dish that one takes off while the other rewrites it stays on the menu', async () => {
    const { her, him, server, id, both } = await evening();
    server.down = true;
    await writeDish(him, id, 'partner', '', dish(him, id, 'Fish'));
    await writeDish(her, id, 'tracker', 'Fish and chips', dish(her, id, 'Fish'));
    server.down = false;
    await both();
    expect(on(him, id)).toContain('Fish and chips');
    expect(on(her, id)).toEqual(on(him, id));
  });

  it('puts a dish back in its old place, and keeps menus apart', async () => {
    const { her, him, id, both } = await evening();
    const other = await him.put('fokusGift', { text: '', at: '2026-12-24T11:00:00.000Z', dinner: { date: '2027-02-14', time: '19:00', menu: ['Chicken'], arrives: '2027-02-13' } });
    await writeDish(him, id, 'partner', '', dish(him, id, 'Fish'));
    await both();
    const gone = readMenu(her, id).off[0];
    await writeDish(her, id, 'tracker', gone.text, gone.id);
    await both();
    expect(on(him, id)).toEqual(['Fish', 'Salad']);
    expect(readMenu(him, id).off).toEqual([]);
    expect(on(her, other)).toEqual(['Chicken']);
    await removeDinner(him, id);
    await both();
    expect(her.list('fokusGift').map((x) => x.id)).toEqual([other]);
  });
});
