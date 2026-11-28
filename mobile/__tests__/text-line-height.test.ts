import { fitLineHeight } from '../src/design-system/components/Text';

describe('Text keeps big readouts inside their line', () => {
  it('grows the inherited line height for an enlarged font', () => {
    expect(fitLineHeight({ fontSize: 46 }, { fontSize: 46, lineHeight: 24 })).toEqual({ lineHeight: 56 });
  });
  it('leaves an explicit line height and a fitting variant alone', () => {
    expect(fitLineHeight({ fontSize: 46, lineHeight: 50 }, { fontSize: 46, lineHeight: 50 })).toBeUndefined();
    expect(fitLineHeight({ fontSize: 15 }, { fontSize: 15, lineHeight: 24 })).toBeUndefined();
    expect(fitLineHeight(undefined, { fontSize: 16, lineHeight: 24 })).toBeUndefined();
  });
});
