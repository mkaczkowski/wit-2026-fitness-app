import { exerciseEditSchema, exerciseFormSchema } from './exercise-schema';

describe('exerciseFormSchema', () => {
  it('accepts a valid exercise and trims name + type', () => {
    const result = exerciseFormSchema.parse({
      name: '  Bench Press  ',
      category: 'Gym',
      type: '  Chest  ',
    });
    expect(result).toEqual({ name: 'Bench Press', category: 'Gym', type: 'Chest' });
  });

  it('allows an empty type (optional field)', () => {
    const result = exerciseFormSchema.parse({ name: 'Running', category: 'Cardio', type: '' });
    expect(result.type).toBe('');
  });

  it('rejects a whitespace-only name (trim happens before the min check)', () => {
    const result = exerciseFormSchema.safeParse({ name: '   ', category: 'Gym', type: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Name is required');
    }
  });

  it('rejects a category outside Cardio/Gym', () => {
    const result = exerciseFormSchema.safeParse({ name: 'Yoga', category: 'Mobility', type: '' });
    expect(result.success).toBe(false);
  });

  it('rejects a name longer than 80 characters', () => {
    const result = exerciseFormSchema.safeParse({
      name: 'a'.repeat(81),
      category: 'Gym',
      type: '',
    });
    expect(result.success).toBe(false);
  });
});

describe('exerciseEditSchema', () => {
  it('keeps the base rules and trims instructions', () => {
    const result = exerciseEditSchema.parse({
      name: '  Back Squat  ',
      category: 'Gym',
      type: '  Legs  ',
      instructions: '  Brace and descend.  ',
    });
    expect(result).toEqual({
      name: 'Back Squat',
      category: 'Gym',
      type: 'Legs',
      instructions: 'Brace and descend.',
    });
  });

  it('allows empty instructions', () => {
    const result = exerciseEditSchema.safeParse({
      name: 'Running',
      category: 'Cardio',
      type: '',
      instructions: '',
    });
    expect(result.success).toBe(true);
  });

  it('rejects instructions longer than 1000 characters', () => {
    const result = exerciseEditSchema.safeParse({
      name: 'Plank',
      category: 'Gym',
      type: '',
      instructions: 'a'.repeat(1001),
    });
    expect(result.success).toBe(false);
  });
});
