// Per-test factory overriding the moduleNameMapper seam for this file. It
// records the values passed to the upsert (`.values()` + `.onConflictDoUpdate()`)
// and returns a synthetic row from `.returning()`, and serves rows for the read
// chain, so the test observes what the data layer itself does (defaults-when-
// empty, validate, upsert the singleton row) rather than asserting the mock.
jest.mock('@/data/db', () => {
  const state: {
    selectRows: Record<string, unknown>[];
    insertCalled: boolean;
    lastInsertValues: Record<string, unknown> | undefined;
    lastConflictSet: Record<string, unknown> | undefined;
    returnRow: Record<string, unknown> | undefined;
  } = {
    selectRows: [],
    insertCalled: false,
    lastInsertValues: undefined,
    lastConflictSet: undefined,
    returnRow: undefined,
  };
  const db = {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve(state.selectRows),
        }),
      }),
    }),
    insert: () => ({
      values: (values: Record<string, unknown>) => {
        state.insertCalled = true;
        state.lastInsertValues = values;
        return {
          onConflictDoUpdate: ({ set }: { set: Record<string, unknown> }) => {
            state.lastConflictSet = set;
            return {
              returning: () => Promise.resolve(state.returnRow ? [state.returnRow] : []),
            };
          },
        };
      },
    }),
  };
  return { db, __state: state };
});

// eslint-disable-next-line import/first -- jest.mock must be hoisted above this import.
import { getPreferences, updatePreferences } from './preferences';

type MockState = {
  selectRows: Record<string, unknown>[];
  insertCalled: boolean;
  lastInsertValues: Record<string, unknown> | undefined;
  lastConflictSet: Record<string, unknown> | undefined;
  returnRow: Record<string, unknown> | undefined;
};

function mockState(): MockState {
  return (jest.requireMock('@/data/db') as { __state: MockState }).__state;
}

beforeEach(() => {
  const state = mockState();
  state.selectRows = [];
  state.insertCalled = false;
  state.lastInsertValues = undefined;
  state.lastConflictSet = undefined;
  state.returnRow = undefined;
});

describe('getPreferences', () => {
  it('returns the defaults when no row has been persisted', async () => {
    await expect(getPreferences()).resolves.toEqual({ unit: 'kg', themeMode: 'system' });
  });

  it('returns the persisted row, parsed', async () => {
    mockState().selectRows = [{ id: 1, unit: 'lb', themeMode: 'dark' }];
    await expect(getPreferences()).resolves.toEqual({ unit: 'lb', themeMode: 'dark' });
  });

  it('throws on a corrupt stored value rather than passing it through', async () => {
    mockState().selectRows = [{ id: 1, unit: 'stone', themeMode: 'system' }];
    await expect(getPreferences()).rejects.toThrow();
  });
});

describe('updatePreferences', () => {
  it('upserts the singleton row with defaults filled in and the patch applied', async () => {
    mockState().returnRow = { id: 1, unit: 'lb', themeMode: 'system' };

    const result = await updatePreferences({ unit: 'lb' });

    expect(mockState().lastInsertValues).toEqual({ id: 1, unit: 'lb', themeMode: 'system' });
    expect(mockState().lastConflictSet).toEqual({ unit: 'lb' });
    expect(result).toEqual({ unit: 'lb', themeMode: 'system' });
  });

  it('validates the patch before touching the DB', async () => {
    await expect(
      // @ts-expect-error -- invalid unit must be rejected at the boundary
      updatePreferences({ unit: 'stone' }),
    ).rejects.toThrow();
    expect(mockState().insertCalled).toBe(false);
  });

  it('is a no-op for an empty patch, returning current preferences without a write', async () => {
    mockState().selectRows = [{ id: 1, unit: 'lb', themeMode: 'dark' }];

    const result = await updatePreferences({});

    expect(mockState().insertCalled).toBe(false);
    expect(result).toEqual({ unit: 'lb', themeMode: 'dark' });
  });
});
