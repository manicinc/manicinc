// The company's contact details, as every page and the structured data print them.
export const company = {
  legalName: 'Manic Agency LLC',
  street: '2831 St Rose Parkway, Suite 200',
  city: 'Henderson',
  region: 'NV',
  regionName: 'Nevada',
  postalCode: '89052',
  country: 'US',
  countryName: 'United States',
  phone: '(702) 589-4847',
  phoneE164: '+17025894847',
  email: 'team@manic.agency',
} as const;

export const companyCityLine = `${company.city}, ${company.region} ${company.postalCode}`;
