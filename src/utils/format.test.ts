import { formatAddress } from './format';

describe('formatAddress', () => {
  it('formats an address stored as JSON text', () => {
    expect(
      formatAddress(
        '{"addressLine1":"  12 High Street ","addressLine2":"Flat 3","state":"CA","zipCode":"90210","country":"US"}',
      ),
    ).toBe('12 High Street, Flat 3, CA, 90210, US');
  });

  it('formats an already-parsed address and ignores non-string fields', () => {
    expect(
      formatAddress({
        addressLine1: '42 Market Road',
        addressLine2: null,
        state: 'NY',
        zipCode: 10001,
        country: 'US',
      }),
    ).toBe('42 Market Road, NY, US');
  });

  it('preserves non-empty malformed JSON as readable text', () => {
    expect(formatAddress('  42 Market Road, NY  ')).toBe(
      '42 Market Road, NY',
    );
  });

  it.each([null, undefined, '', '   ', {}, { city: 'New York' }])(
    'returns a placeholder for missing or unformattable addresses (%p)',
    value => {
      expect(formatAddress(value)).toBe('—');
    },
  );
});
