'use client';
// The optional AI half of a chat with him. It is asked only when his own lines
// have no answer and the server has a provider set; on her phone only when she
// has switched it on.
// Her safety, her pill and medical questions never get this far.
import { cloudConfigured, sb } from './supabase';

export const aiPossible = () => cloudConfigured && process.env.NEXT_PUBLIC_FOKUS_AI === 'on';

export async function askAi(turns: { role: 'user' | 'assistant'; content: string }[], who: 'her' | 'him' = 'her'): Promise<string | null> {
  try {
    const { data, error } = await sb().functions.invoke('fokus-chat', { body: { turns: turns.slice(-8), who } });
    const t = (data as { text?: unknown } | null)?.text;
    return !error && typeof t === 'string' && t ? t : null;
  } catch {
    return null;
  }
}
