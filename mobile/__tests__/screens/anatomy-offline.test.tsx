import { fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  }),
  useLocalSearchParams: () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-US' }],
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import Anatomy from '../../app/anatomy-offline/index';
import { anatomyParts } from '../../src/data';
import { legacyPick } from '../../src/i18n/languages';
import { renderWithProviders } from '../../src/test-utils';
import { partVisuals } from '../../../src/data/anatomy-visuals';
import { hotspotLayout, nearestSpot } from '../../src/anatomy/YachtHotspots';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Anatomy offline schema screen', () => {
  it('renders the parts count summary', async () => {
    const view = renderWithProviders(<Anatomy />);
    await waitFor(() =>
      view.getByText(new RegExp(`${anatomyParts.length} parts`)),
    );
  });

  it('renders the first part name in EN', async () => {
    const view = renderWithProviders(<Anatomy />);
    const firstName = legacyPick(anatomyParts[0]!, 'name', 'en');
    await waitFor(() => view.getByText(firstName));
  });

  it('renders website poster previews in EN', async () => {
    const view = renderWithProviders(<Anatomy />);
    await waitFor(() => view.getByText('Sailing Yacht - Main Elements'));
    expect(view.getByText('Deck and Cockpit')).toBeTruthy();
  });

  it('marks every part on the shared drawing its card uses: deck parts on the plan, the rest on the profile', async () => {
    const view = renderWithProviders(<Anatomy />);
    await waitFor(() => view.getByTestId('yacht-hotspots'));
    for (const part of anatomyParts) {
      const visuals = partVisuals(part.id);
      if (!visuals) continue;
      const drawing = view.getByTestId(`yacht-drawing-${visuals.drawing.view}`);
      expect(drawing.findAll((n: { props: { testID?: string } }) => n.props.testID === `yacht-spot-${part.id}`).length).toBeGreaterThan(0);
    }
    expect(view.getAllByTestId(/^yacht-spot-/)).toHaveLength(anatomyParts.filter((p) => partVisuals(p.id)).length);
  });

  it('a dot opens its part card; a tap between two dots picks the nearer one', async () => {
    const view = renderWithProviders(<Anatomy />);
    await waitFor(() => view.getByTestId('yacht-spot-mast'));
    fireEvent.press(view.getByTestId('yacht-spot-mast'), { nativeEvent: { locationX: 22, locationY: 22 } });
    await waitFor(() => expect(view.getByTestId('yacht-spot-mast').props.accessibilityState).toMatchObject({ selected: true }));
    // The shrouds dot sits just below the mast's: a tap on the mast button's lower edge is nearer the shrouds.
    fireEvent.press(view.getByTestId('yacht-spot-mast'), { nativeEvent: { locationX: 22, locationY: 43 } });
    await waitFor(() => expect(view.getByTestId('yacht-spot-shrouds').props.accessibilityState).toMatchObject({ selected: true }));
  });

  it('the two drawings fit the width and stay under the height cap', () => {
    const wide = hotspotLayout(350, 1000);
    expect(wide.widths[0]! + wide.widths[1]! + 8).toBeLessThanOrEqual(350.01);
    expect(hotspotLayout(350, 200).height).toBe(200);
    expect(nearestSpot([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 10, y: 0 }], 6, 1)?.id).toBe('b');
  });
});

