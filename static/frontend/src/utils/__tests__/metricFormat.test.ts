import {
  GAP_DETAIL,
  formatGapAverage,
  formatPercent,
  formatSigned,
  formatValue,
} from '../metricFormat';

const EMPTY = '—';
const MINUS = '−'; // U+2212, not a hyphen

describe('formatValue', () => {
  it('shows an em dash when there is no value', () => {
    expect(formatValue(null)).toBe(EMPTY);
  });

  it('always shows one decimal', () => {
    expect(formatValue(4)).toBe('4.0');
    expect(formatValue(3.5)).toBe('3.5');
  });

  it('rounds to one decimal', () => {
    expect(formatValue(3.26)).toBe('3.3');
    expect(formatValue(3.24)).toBe('3.2');
  });

  it('keeps zero and negative values', () => {
    expect(formatValue(0)).toBe('0.0');
    expect(formatValue(-1.25)).toBe('-1.3');
  });
});

describe('formatSigned', () => {
  it('shows an em dash when there is no value', () => {
    expect(formatSigned(null)).toBe(EMPTY);
  });

  it('prefixes positive values with a plus sign', () => {
    expect(formatSigned(0.5)).toBe('+0.5');
  });

  it('prefixes negative values with a typographic minus, not a hyphen', () => {
    expect(formatSigned(-0.5)).toBe(`${MINUS}0.5`);
  });

  it('treats zero as positive', () => {
    expect(formatSigned(0)).toBe('+0.0');
    expect(formatSigned(-0)).toBe('+0.0');
  });

  it('rounds to one decimal', () => {
    expect(formatSigned(1.04)).toBe('+1.0');
    expect(formatSigned(-1.26)).toBe(`${MINUS}1.3`);
  });

  it('drops the minus sign of a negative value that rounds to zero', () => {
    expect(formatSigned(-0.04)).toBe('+0.0');
  });
});

describe('formatPercent', () => {
  it('shows an em dash when there is no value', () => {
    expect(formatPercent(null)).toBe(EMPTY);
  });

  it('appends a percent sign without rounding', () => {
    expect(formatPercent(80)).toBe('80%');
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(33.3)).toBe('33.3%');
  });
});

describe('formatGapAverage', () => {
  it('shows only the em dash, without AVG, when there is no value', () => {
    expect(formatGapAverage(null)).toBe(EMPTY);
  });

  it('adds AVG to a signed gap', () => {
    expect(formatGapAverage(0.4)).toBe('+0.4 AVG');
    expect(formatGapAverage(-0.4)).toBe(`${MINUS}0.4 AVG`);
    expect(formatGapAverage(0)).toBe('+0.0 AVG');
  });
});

describe('GAP_DETAIL', () => {
  it('describes every gap direction', () => {
    expect(GAP_DETAIL).toEqual({
      SELF_HIGHER: 'People rate themselves higher',
      PEERS_HIGHER: 'People rate themselves lower',
      EQUAL: 'No difference',
    });
  });
});
