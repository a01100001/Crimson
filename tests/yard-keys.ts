import { RAGES } from '@/fokus/temper';
export const CROSS_KEYS = ['poke.any', 'poke.cross', 'poke.calm', 'poke.soft', 'poke.away'];
export const RAGE_KEYS = [
  ...RAGES.map((x) => `rage.${x}`), 'rage.cannon.flag', 'rage.cannon.sock', 'rage.cannon.jam', 'rage.armour.visor', 'rage.pillow.after', 'rage.faint.up',
  ...['hen', 'scarecrow', 'veg', 'pond', 'house', 'tree', 'things'].map((x) => `yard.${x}`),
];
