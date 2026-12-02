import { fireEvent, waitFor } from '@testing-library/react-native';
import { Path, Stop, G } from 'react-native-svg';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-US' }],
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import Basics from '../../app/simulator-basics/index';
import { TOP_SEA } from '../../../src/lib/basics-radar';
import { renderWithProviders } from '../../src/test-utils';

type View = ReturnType<typeof renderWithProviders>;

const boatTransform = (view: View) =>
  String(view.UNSAFE_getAllByType(G).find((g) => g.props.testID === 'basics-boat')?.props.transform);

/** x of the boom's outer end in the boat's frame (bow up, starboard +x). */
const boomEndX = (view: View) => {
  const boom = view.UNSAFE_getAllByType(Path).find((p) => p.props.testID === 'basics-boom');
  const end = String(boom?.props.d).split('L')[1]!.trim().split(' ');
  return Number(end[0]);
};

beforeEach(async () => {
  await AsyncStorage.clear();
  // The first-open hint covers the scene; mark it seen.
  await AsyncStorage.setItem('regatta.basics.hint.v1', '1');
});

describe('Basics offline screen: the "Learn to steer" radar', () => {
  it('stands on the deep water every top view shares', async () => {
    const view = renderWithProviders(<Basics />);
    await waitFor(() => view.getByText('Port tack'));
    const stops = view.UNSAFE_getAllByType(Stop).map((s) => s.props.stopColor);
    expect(stops.slice(0, 2)).toEqual([TOP_SEA.centre, TOP_SEA.edge]);
  });

  it('starts on a beam reach, port tack, with the boom out to starboard', async () => {
    const view = renderWithProviders(<Basics />);
    await waitFor(() => view.getByText('Port tack'));
    expect(boatTransform(view)).toMatch(/rotate\(90\)$/);
    expect(boomEndX(view)).toBeGreaterThan(0);
    expect(view.getAllByText('90°').length).toBeGreaterThanOrEqual(1);
  });

  it('into the wind the sails luff and the boom goes slack', async () => {
    const view = renderWithProviders(<Basics />);
    await waitFor(() => view.getByText('Port tack'));
    fireEvent.press(view.getByLabelText('Into wind'));
    await waitFor(() => expect(boatTransform(view)).toMatch(/rotate\(0\)$/));
    const groups = view.UNSAFE_getAllByType(G).map((g) => g.props.testID);
    expect(groups).toContain('basics-sails-luffing');
    expect(groups).not.toContain('basics-sails');
  });

  it('reset brings the boat back to 90 degrees', async () => {
    const view = renderWithProviders(<Basics />);
    await waitFor(() => view.getByText('Port tack'));
    fireEvent.press(view.getByLabelText('Into wind'));
    fireEvent.press(view.getByLabelText('Reset (90°)'));
    await waitFor(() => expect(boatTransform(view)).toMatch(/rotate\(90\)$/));
  });
});
