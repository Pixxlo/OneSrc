// Oak Run plans, lowest starting price first. Specs and starting prices from public listings, December 2026.
export const PLANS = [
  { id: 'ashland', name: 'Ashland', beds: 3, baths: 2.5, sqft: 1445, price: 342950, blurb: 'The lowest starting price in Oak Run.' },
  { id: 'whitney', name: 'Whitney', beds: 3, baths: 2, sqft: 1261, price: 348950, blurb: 'The most compact plan, with two full baths.' },
  { id: 'greystone', name: 'The Greystone', beds: 4, baths: 3, sqft: 2016, price: 374950, blurb: 'A reverse plan with the primary bedroom on the main floor.' },
  { id: 'springbrook', name: 'The Springbrook', beds: 4, baths: 2.5, sqft: 1940, price: 409950, blurb: 'A two-story with the laundry upstairs by the bedrooms.' },
  { id: 'brightwood', name: 'The Brightwood', beds: 4, baths: 2.5, sqft: 2063, price: 419950, blurb: 'Four bedrooms in just over 2,000 square feet.' },
  { id: 'hazelwood', name: 'Hazelwood', beds: 4, baths: 3.5, sqft: 2084, price: 419950, blurb: 'Four bedrooms and three and a half baths.' },
  { id: 'austin', name: 'Austin', beds: 3, baths: 2, sqft: 1708, price: 429950, blurb: 'A true ranch, with a three-car garage standard.' },
  { id: 'northbend', name: 'The Northbend', beds: 4, baths: 3.5, sqft: 2298, price: 434950, model: true, blurb: 'An open two-story with a first-floor office. The Oak Run model home is listed at this size.' },
  { id: 'woodland', name: 'The Woodland II', beds: 4, baths: 3, sqft: 2262, price: 434950, blurb: 'A reverse story-and-a-half with the primary suite on the main level.' },
  { id: 'laurelwood', name: 'Laurelwood II', beds: 4, baths: 2.5, sqft: 2455, price: 461950, blurb: 'An open plan with a formal dining room.' },
  { id: 'terry', name: 'Terry', beds: 4, baths: 3, sqft: 2901, price: 510950, blurb: 'The largest plan in Oak Run.' },
];
export const planName = (p) => p.name.replace(/^The /, 'the ');
