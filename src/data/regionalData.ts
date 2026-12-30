export type LocaleCode = 'US' | 'UK' | 'CA' | 'AU';

interface CityRegionEntry {
  city: string;
  region: string;
  areaCodes: string[];
  postalGenerator: (rng: () => number) => string;
}

interface LocaleProfile {
  label: string;
  streetPrefixes: string[];
  streetNames: string[];
  streetSuffixes: string[];
  regions: CityRegionEntry[];
  formatPhone: (areaCode: string, rng: () => number) => string;
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function digits(count: number, rng: () => number): string {
  let out = '';
  for (let i = 0; i < count; i++) {
    out += String(Math.floor(rng() * 10));
  }
  return out;
}

function nonZeroDigit(rng: () => number): string {
  return String(Math.floor(rng() * 8) + 2);
}

const UK_POSTCODE_LETTERS = 'ABDEFGHJLNPQRSTUWXYZ';

function ukLetter(rng: () => number): string {
  return UK_POSTCODE_LETTERS[Math.floor(rng() * UK_POSTCODE_LETTERS.length)];
}

const CA_POSTCODE_LETTERS = 'ABCEGHJKLMNPRSTVWXYZ';

function caLetter(rng: () => number): string {
  return CA_POSTCODE_LETTERS[Math.floor(rng() * CA_POSTCODE_LETTERS.length)];
}

export const LOCALE_PROFILES: Record<LocaleCode, LocaleProfile> = {
  US: {
    label: 'United States',
    streetPrefixes: ['', '', '', 'N ', 'S ', 'E ', 'W '],
    streetNames: [
      'Oak', 'Maple', 'Cedar', 'Pine', 'Elm', 'Washington', 'Park', 'Lakeview',
      'Highland', 'Sunset', 'Meadow', 'Ridge', 'Chestnut', 'Spruce', 'Willow',
      'Walnut', 'Sycamore', 'River', 'Madison', 'Franklin', 'Lincoln', 'Adams',
    ],
    streetSuffixes: ['St', 'Ave', 'Blvd', 'Ln', 'Dr', 'Ct', 'Way', 'Pl'],
    regions: [
      {
        city: 'Austin',
        region: 'TX',
        areaCodes: ['512', '737'],
        postalGenerator: (rng) => `787${digits(2, rng)}`,
      },
      {
        city: 'Seattle',
        region: 'WA',
        areaCodes: ['206'],
        postalGenerator: (rng) => `981${digits(2, rng)}`,
      },
      {
        city: 'Chicago',
        region: 'IL',
        areaCodes: ['312', '773'],
        postalGenerator: (rng) => `606${digits(2, rng)}`,
      },
      {
        city: 'Boston',
        region: 'MA',
        areaCodes: ['617', '857'],
        postalGenerator: (rng) => `021${digits(2, rng)}`,
      },
      {
        city: 'Denver',
        region: 'CO',
        areaCodes: ['303', '720'],
        postalGenerator: (rng) => `802${digits(2, rng)}`,
      },
      {
        city: 'Atlanta',
        region: 'GA',
        areaCodes: ['404', '470'],
        postalGenerator: (rng) => `303${digits(2, rng)}`,
      },
      {
        city: 'Portland',
        region: 'OR',
        areaCodes: ['503', '971'],
        postalGenerator: (rng) => `972${digits(2, rng)}`,
      },
      {
        city: 'San Diego',
        region: 'CA',
        areaCodes: ['619', '858'],
        postalGenerator: (rng) => `921${digits(2, rng)}`,
      },
      {
        city: 'Charlotte',
        region: 'NC',
        areaCodes: ['704', '980'],
        postalGenerator: (rng) => `282${digits(2, rng)}`,
      },
      {
        city: 'Phoenix',
        region: 'AZ',
        areaCodes: ['602', '480'],
        postalGenerator: (rng) => `850${digits(2, rng)}`,
      },
    ],
    formatPhone: (areaCode, rng) => {
      const exchange = `${nonZeroDigit(rng)}${digits(1, rng)}${Math.floor(rng() * 8) + 2}`;
      const line = digits(4, rng);
      return `+1 (${areaCode}) ${exchange}-${line}`;
    },
  },

  UK: {
    label: 'United Kingdom',
    streetPrefixes: ['', '', '', 'High ', 'Station ', 'Church ', 'Victoria '],
    streetNames: [
      'King', 'Queen', 'Oakfield', 'Mill', 'Green', 'Bridge', 'Park',
      'Albert', 'George', 'Windsor', 'Richmond', 'Clarence', 'York', 'Camden',
      'Manor', 'Grange', 'Meadow', 'Orchard', 'Abbey', 'Regent',
    ],
    streetSuffixes: ['Rd', 'St', 'Ln', 'Ave', 'Close', 'Way', 'Crescent', 'Grove'],
    regions: [
      {
        city: 'London',
        region: 'Greater London',
        areaCodes: ['20 7', '20 8', '77', '78'],
        postalGenerator: (rng) =>
          `${pick(['SW1', 'NW1', 'SE1', 'E1', 'W1', 'N1'], rng)}${ukLetter(rng)} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
      {
        city: 'Manchester',
        region: 'Greater Manchester',
        areaCodes: ['161', '77', '79'],
        postalGenerator: (rng) =>
          `M${Math.floor(rng() * 9) + 1} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
      {
        city: 'Bristol',
        region: 'Bristol',
        areaCodes: ['117', '77', '78'],
        postalGenerator: (rng) =>
          `BS${Math.floor(rng() * 8) + 1} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
      {
        city: 'Edinburgh',
        region: 'Scotland',
        areaCodes: ['131', '77', '79'],
        postalGenerator: (rng) =>
          `EH${Math.floor(rng() * 9) + 1} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
      {
        city: 'Leeds',
        region: 'West Yorkshire',
        areaCodes: ['113', '78', '79'],
        postalGenerator: (rng) =>
          `LS${Math.floor(rng() * 9) + 1} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
      {
        city: 'Birmingham',
        region: 'West Midlands',
        areaCodes: ['121', '77', '78'],
        postalGenerator: (rng) =>
          `B${Math.floor(rng() * 9) + 1} ${Math.floor(rng() * 9) + 1}${ukLetter(rng)}${ukLetter(rng)}`,
      },
    ],
    formatPhone: (areaCode, rng) => {
      if (areaCode.startsWith('7')) {
        return `+44 ${areaCode}${digits(2, rng)} ${digits(6, rng)}`;
      }
      if (areaCode.includes(' ')) {
        return `+44 ${areaCode}${digits(3, rng)} ${digits(4, rng)}`;
      }
      return `+44 ${areaCode} ${digits(3, rng)} ${digits(4, rng)}`;
    },
  },

  CA: {
    label: 'Canada',
    streetPrefixes: ['', '', '', 'Rue ', 'N ', 'W '],
    streetNames: [
      'King', 'Queen', 'Yonge', 'Spadina', 'Dundas', 'Laurier', 'Wellington',
      'Maple', 'Cedar', 'Pine', 'Bayview', 'Broadway', 'Granville', 'Portage',
      'Jasper', 'Elgin', 'Rideau', 'Harbour', 'College', 'Bloor',
    ],
    streetSuffixes: ['St', 'Ave', 'Rd', 'Blvd', 'Dr', 'Cres'],
    regions: [
      {
        city: 'Toronto',
        region: 'ON',
        areaCodes: ['416', '647'],
        postalGenerator: (rng) =>
          `M${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
      {
        city: 'Vancouver',
        region: 'BC',
        areaCodes: ['604', '778'],
        postalGenerator: (rng) =>
          `V${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
      {
        city: 'Montreal',
        region: 'QC',
        areaCodes: ['514', '438'],
        postalGenerator: (rng) =>
          `H${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
      {
        city: 'Calgary',
        region: 'AB',
        areaCodes: ['403', '587'],
        postalGenerator: (rng) =>
          `T${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
      {
        city: 'Ottawa',
        region: 'ON',
        areaCodes: ['613', '343'],
        postalGenerator: (rng) =>
          `K${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
      {
        city: 'Halifax',
        region: 'NS',
        areaCodes: ['902', '782'],
        postalGenerator: (rng) =>
          `B${Math.floor(rng() * 9) + 1}${caLetter(rng)} ${Math.floor(rng() * 9) + 1}${caLetter(rng)}${Math.floor(rng() * 9) + 1}`,
      },
    ],
    formatPhone: (areaCode, rng) => {
      const exchange = `${nonZeroDigit(rng)}${digits(1, rng)}${Math.floor(rng() * 8) + 2}`;
      const line = digits(4, rng);
      return `+1 (${areaCode}) ${exchange}-${line}`;
    },
  },

  AU: {
    label: 'Australia',
    streetPrefixes: ['', '', '', 'Old ', 'New '],
    streetNames: [
      'George', 'Bourke', 'Collins', 'Flinders', 'Pitt', 'Elizabeth',
      'Victoria', 'King', 'William', 'Macquarie', 'Swanston', 'Oxford',
      'Crown', 'Bridge', 'Darling', 'Adelaide', 'Wattle', 'Banksia',
    ],
    streetSuffixes: ['St', 'Rd', 'Ave', 'Pde', 'Dr', 'Ct', 'Ln'],
    regions: [
      {
        city: 'Sydney',
        region: 'NSW',
        areaCodes: ['41', '42', '43'],
        postalGenerator: (rng) => `20${digits(2, rng)}`,
      },
      {
        city: 'Melbourne',
        region: 'VIC',
        areaCodes: ['40', '41', '43'],
        postalGenerator: (rng) => `30${digits(2, rng)}`,
      },
      {
        city: 'Brisbane',
        region: 'QLD',
        areaCodes: ['41', '42', '48'],
        postalGenerator: (rng) => `40${digits(2, rng)}`,
      },
      {
        city: 'Perth',
        region: 'WA',
        areaCodes: ['40', '41', '47'],
        postalGenerator: (rng) => `60${digits(2, rng)}`,
      },
      {
        city: 'Adelaide',
        region: 'SA',
        areaCodes: ['40', '42', '49'],
        postalGenerator: (rng) => `50${digits(2, rng)}`,
      },
      {
        city: 'Canberra',
        region: 'ACT',
        areaCodes: ['41', '42', '46'],
        postalGenerator: (rng) => `26${digits(2, rng)}`,
      },
    ],
    formatPhone: (areaCode, rng) =>
      `+61 ${areaCode}${digits(1, rng)} ${digits(3, rng)} ${digits(3, rng)}`,
  },
};

export function generateRegionalContact(
  locale: LocaleCode,
  rng: () => number
): { phone: string; address: string } {
  const profile = LOCALE_PROFILES[locale] ?? LOCALE_PROFILES.US;
  const region = pick(profile.regions, rng);
  const areaCode = pick(region.areaCodes, rng);
  const phone = profile.formatPhone(areaCode, rng);

  const houseNumber = Math.floor(rng() * 890) + 12;
  const prefix = pick(profile.streetPrefixes, rng);
  const street = pick(profile.streetNames, rng);
  const suffix = pick(profile.streetSuffixes, rng);
  const postal = region.postalGenerator(rng);

  const streetLine =
    locale === 'CA' && prefix === 'Rue '
      ? `${houseNumber} ${prefix}${street}`
      : `${houseNumber} ${prefix}${street} ${suffix}`;

  const address = `${streetLine}, ${region.city}, ${region.region} ${postal}`;
  return { phone, address };
}
