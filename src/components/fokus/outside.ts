import type { Role } from '@/lib/types';
import type { Vault } from '@/lib/vault';

/** She has never opened the door to him. Until she does, nothing in the app says his name. */
export const isOutside = (vault: Vault, role: Role): boolean => role === 'tracker' && !vault.list('fokusState').some((x) => x.data.arrived ?? x.data.met);
