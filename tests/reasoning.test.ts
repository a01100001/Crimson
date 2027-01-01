import { describe, expect, it } from 'vitest';
import { reasoningFor } from '../supabase/functions/_shared/logic';

describe('reasoningFor', () => {
  it('sends nothing when unset or unknown', () => {
    expect(reasoningFor(undefined)).toEqual({});
    expect(reasoningFor('')).toEqual({});
    expect(reasoningFor('lots')).toEqual({});
  });
  it('passes the known levels on, tidied', () => {
    expect(reasoningFor('none')).toEqual({ reasoning_effort: 'none' });
    expect(reasoningFor(' Low ')).toEqual({ reasoning_effort: 'low' });
  });
});
