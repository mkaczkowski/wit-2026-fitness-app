// Per-test factory overriding the moduleNameMapper seam for this file. It
// records the values passed to `.insert().values()` and returns a synthetic
// inserted row from `.returning()`, so the test observes what the mutation
// itself does (validate/trim/stamp isCustom) rather than asserting the mock.
jest.mock('@/data/db', () => {
  const state: { lastValues: Record<string, unknown> | undefined; returnEmpty: boolean } = {
    lastValues: undefined,
    returnEmpty: false,
  };
  const db = {
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        state.lastValues = values;
        return {
          returning: () =>
            Promise.resolve(state.returnEmpty ? [] : [{ id: 42, instructions: '', ...values }]),
        };
      },
    }),
  };
  return { db, __state: state };
});

// eslint-disable-next-line import/first -- jest.mock must be hoisted above this import.
import { createCustomExercise } from './exercises';

type MockState = { lastValues: Record<string, unknown> | undefined; returnEmpty: boolean };

function mockState(): MockState {
  return (jest.requireMock('@/data/db') as { __state: MockState }).__state;
}

beforeEach(() => {
  const state = mockState();
  state.lastValues = undefined;
  state.returnEmpty = false;
});

describe('createCustomExercise', () => {
  it('inserts a trimmed, custom-flagged row and returns it', async () => {
    const created = await createCustomExercise({
      name: '  Bench Press  ',
      category: 'Gym',
      type: '  Chest  ',
    });

    expect(mockState().lastValues).toEqual({
      name: 'Bench Press',
      category: 'Gym',
      type: 'Chest',
      isCustom: true,
    });
    expect(created).toMatchObject({ id: 42, name: 'Bench Press', isCustom: true });
  });

  it('rejects invalid input before touching the DB', async () => {
    await expect(
      createCustomExercise({ name: '   ', category: 'Gym', type: '' }),
    ).rejects.toThrow();
    expect(mockState().lastValues).toBeUndefined();
  });

  it('throws when the insert returns no row', async () => {
    mockState().returnEmpty = true;
    await expect(
      createCustomExercise({ name: 'Squat', category: 'Gym', type: '' }),
    ).rejects.toThrow('insert returned no row');
  });
});
