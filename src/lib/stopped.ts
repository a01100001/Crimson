// Ata can stop the story that comes in chapters, and let it go on later. One
// encrypted `fokusGift` record, like his evenings: nothing new for the server.
import type { Vault } from './vault';

export const isStopped = (vault: Vault): boolean => !!vault.list('fokusGift').find((x) => x.data.stopped !== undefined)?.data.stopped;
export const stopStory = (vault: Vault, stopped: boolean) => vault.put('fokusGift', { text: '', at: new Date().toISOString(), stopped }, { naturalKey: 'story' });
