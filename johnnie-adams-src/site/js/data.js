// Oak Run plans. Specs and starting prices from public listings, December 2026.
// `style` links a plan to a 3D model in the design studio.
export const PLANS = [
  { id: 'ashland', name: 'Ashland', beds: 3, baths: 2.5, sqft: 1445, price: 342950, blurb: 'The lowest starting price in Oak Run, with three bedrooms and two and a half baths.', tags: [] },
  { id: 'whitney', name: 'Whitney', beds: 3, baths: 2, sqft: 1261, price: 348950, blurb: 'The most compact plan on the list: three bedrooms and two full baths.', tags: [] },
  { id: 'greystone', name: 'The Greystone', beds: 4, baths: 3, sqft: 2016, price: 374950, style: 'reverse', garage: 2, blurb: 'A reverse plan with the primary bedroom on the main floor. A two-car garage is standard and a three-car is available.', tags: ['Main-floor primary', 'Walk-in pantry', 'Three-car garage available'] },
  { id: 'springbrook', name: 'The Springbrook', beds: 4, baths: 2.5, sqft: 1940, price: 409950, style: 'two', garage: 3, blurb: 'A two-story with the laundry upstairs by the bedrooms and a sitting area in the primary bath.', tags: ['Upstairs laundry', 'Large primary closet', 'Hardwood floors'] },
  { id: 'brightwood', name: 'The Brightwood', beds: 4, baths: 2.5, sqft: 2063, price: 419950, blurb: 'Four bedrooms and two and a half baths in just over 2,000 square feet.', tags: [] },
  { id: 'hazelwood', name: 'Hazelwood', beds: 4, baths: 3.5, sqft: 2084, price: 419950, blurb: 'Four bedrooms and three and a half baths.', tags: [] },
  { id: 'austin', name: 'Austin', beds: 3, baths: 2, sqft: 1708, price: 429950, style: 'ranch', garage: 3, blurb: 'A true ranch with everything on one level and a three-car garage standard.', tags: ['Covered patio', 'Kitchen island', 'Walk-in pantry', 'Laundry off the primary closet'] },
  { id: 'northbend', name: 'The Northbend', beds: 4, baths: 3.5, sqft: 2298, price: 434950, style: 'model', garage: 3, blurb: 'An open two-story with an office on the first floor and the laundry upstairs. The Oak Run model home is listed at this size: four bedrooms and 2,298 square feet.', tags: ['First-floor office', 'Kitchen island', 'Pantry', 'Hardwood floors', 'Same size as the model home'] },
  { id: 'woodland', name: 'The Woodland II', beds: 4, baths: 3, sqft: 2262, price: 434950, style: 'reverse', garage: 3, blurb: 'A reverse story-and-a-half. The primary suite and a second bedroom or office are on the main level, with a large family room downstairs.', tags: ['Main-level primary', 'Tall main-level ceilings', 'Walk-in pantry', 'Hardwood floors'] },
  { id: 'laurelwood', name: 'Laurelwood II', beds: 4, baths: 2.5, sqft: 2455, price: 461950, blurb: 'An open plan with a formal dining room.', tags: ['Formal dining', 'Hardwood floors'] },
  { id: 'terry', name: 'Terry', beds: 4, baths: 3, sqft: 2901, price: 510950, blurb: 'The largest plan in Oak Run, at 2,901 square feet.', tags: [] },
];
export const STYLE_NAME = { ranch: 'the ranch', two: 'the two-story', reverse: 'the reverse 1.5', model: 'the model home' };
export const planName = (p) => p.name.replace(/^The /, 'the ');
