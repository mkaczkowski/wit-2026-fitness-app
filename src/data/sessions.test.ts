// Records the values passed to `.insert().values()` and returns a synthetic
// inserted row from `.returning()`, so the test observes that createSession
// stamps the current unit (M5) rather than asserting the mock.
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
          returning: () => Promise.resolve(state.returnEmpty ? [] : [{ id: 7 }]),
        };
      },
    }),
  };
  return { db, __state: state };
});

jest.mock('@/data/preferences', () => ({
  getPreferences: jest.fn(),
}));

// eslint-disable-next-line import/first -- jest.mock must be hoisted above these imports.
import { getPreferences } from './preferences';
// eslint-disable-next-line import/first
import { createSession } from './sessions';

type MockState = { lastValues: Record<string, unknown> | undefined; returnEmpty: boolean };

function mockState(): MockState {
  return (jest.requireMock('@/data/db') as { __state: MockState }).__state;
}

const getPreferencesMock = getPreferences as jest.MockedFunction<typeof getPreferences>;

beforeEach(() => {
  const state = mockState();
  state.lastValues = undefined;
  state.returnEmpty = false;
  getPreferencesMock.mockReset();
  getPreferencesMock.mockResolvedValue({ unit: 'kg', themeMode: 'system' });
});

describe('createSession', () => {
  it('stamps the new session with the current unit preference', async () => {
    getPreferencesMock.mockResolvedValue({ unit: 'lb', themeMode: 'system' });

    const id = await createSession();

    expect(mockState().lastValues).toEqual({ unit: 'lb' });
    expect(id).toBe(7);
  });

  it('throws when the insert returns no row', async () => {
    mockState().returnEmpty = true;
    await expect(createSession()).rejects.toThrow('insert returned no row');
  });
});
