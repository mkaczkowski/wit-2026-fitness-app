// Per-test factory overriding the moduleNameMapper seam for this file. It
// records the values passed to `.update().set()` and returns a synthetic updated
// row from `.returning()`, so the test observes what the mutation itself does
// (validate/trim, leave isCustom untouched, throw on a missing row) rather than
// asserting the mock.
jest.mock('@/data/db', () => {
  const state: { lastValues: Record<string, unknown> | undefined; returnEmpty: boolean } = {
    lastValues: undefined,
    returnEmpty: false,
  };
  const db = {
    update: () => ({
      set: (values: Record<string, unknown>) => {
        state.lastValues = values;
        return {
          where: () => ({
            returning: () =>
              Promise.resolve(state.returnEmpty ? [] : [{ id: 7, isCustom: false, ...values }]),
          }),
        };
      },
    }),
  };
  return { db, __state: state };
});

// eslint-disable-next-line import/first -- jest.mock must be hoisted above this import.
import { updateExercise } from './exercises';

type MockState = { lastValues: Record<string, unknown> | undefined; returnEmpty: boolean };

function mockState(): MockState {
  return (jest.requireMock('@/data/db') as { __state: MockState }).__state;
}

beforeEach(() => {
  const state = mockState();
  state.lastValues = undefined;
  state.returnEmpty = false;
});

describe('updateExercise', () => {
  it('writes trimmed values (name, category, type, instructions) and returns the row', async () => {
    const updated = await updateExercise(7, {
      name: '  Back Squat  ',
      category: 'Gym',
      type: '  Legs  ',
      instructions: '  Brace and descend.  ',
    });

    expect(mockState().lastValues).toEqual({
      name: 'Back Squat',
      category: 'Gym',
      type: 'Legs',
      instructions: 'Brace and descend.',
    });
    // isCustom is never part of the update payload: an edit must not reclassify a
    // seeded vs. custom exercise.
    expect(mockState().lastValues).not.toHaveProperty('isCustom');
    expect(updated).toMatchObject({ id: 7, name: 'Back Squat', isCustom: false });
  });

  it('rejects invalid input before touching the DB', async () => {
    await expect(
      updateExercise(7, { name: '   ', category: 'Gym', type: '', instructions: '' }),
    ).rejects.toThrow();
    expect(mockState().lastValues).toBeUndefined();
  });

  it('throws when no exercise matches the id', async () => {
    mockState().returnEmpty = true;
    await expect(
      updateExercise(99, { name: 'Squat', category: 'Gym', type: '', instructions: '' }),
    ).rejects.toThrow('no exercise with id 99');
  });
});
