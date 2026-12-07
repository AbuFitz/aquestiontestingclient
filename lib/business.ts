// ONE shared business/contact record. Home, /visit, /links, booking emails, footer and metadata all read from here.
// Every fact carries its provenance so nothing provisional is presented as verified.

export type Provenance = 'verified' | 'corroborated' | 'provisional';

const AUDIT_DATE = '3 Dec 2026';

export const business = {
  name: 'REPHAIR Barber Studio',
  brand: 'REPHAIR',
  tagline: 'Haircuts and beard work in Hemel Hempstead.',
  locality: 'Hemel Hempstead',
  officialSite: 'https://www.rephair.co',
  proposedLinksUrl: 'https://www.rephair.co/links',

  address: {
    line: 'Marlowes 77',
    detail: 'Rear entrance',
    locality: 'Hemel Hempstead',
    postcode: 'HP1 1LF',
    // Official site and Booksy independently match Marlowes 77, HP1 1LF. The official site also says "77 The Dells":
    // confirm the exact address line with the studio before launch.
    provenance: 'corroborated' as Provenance,
  },
  // Building-level coordinates: Booksy geo and postcodes.io agree to within ~7 m. The rear-entrance point itself is NOT
  // surveyed, and the Google Business Profile pin has not been checked.
  coordinates: { lat: 51.753751, lng: -0.471842, precision: 'building' as const, provenance: 'corroborated' as Provenance },

  entrance: {
    heading: 'Find the rear entrance',
    steps: [
      'Head up the driveway at Marlowes 77, past the main entrance.',
      'Continue to the back of the building.',
      'Take the stairs to the studio.',
    ],
    // The content pack says not to imply step-free access.
    access: 'The studio is up a flight of stairs. Step-free access has not been confirmed.',
  },

  // Booksy listing (dated). Hours are Booksy's; real staff shifts are NOT public and the demo uses synthetic ones.
  hours: {
    source: 'Booksy listing',
    asOf: AUDIT_DATE,
    days: [
      { weekday: 1, label: 'Monday', open: '10:00', close: '19:00' },
      { weekday: 2, label: 'Tuesday', open: '10:00', close: '19:00' },
      { weekday: 3, label: 'Wednesday', open: '10:00', close: '20:00' },
      { weekday: 4, label: 'Thursday', open: '10:00', close: '20:00' },
      { weekday: 5, label: 'Friday', open: '10:00', close: '20:00' },
      { weekday: 6, label: 'Saturday', open: '10:00', close: '17:00' },
      { weekday: 7, label: 'Sunday', open: null, close: null },
    ] as { weekday: number; label: string; open: string | null; close: string | null }[],
  },

  // Verified studio-owned channels only. Jack Gunner's personal accounts are research references and never appear here.
  // Instagram and Facebook are corroborated by two independent sources but were not directly viewed (platform login walls).
  social: [
    { key: 'instagram', name: 'Instagram', handle: '@rephair_', url: 'https://www.instagram.com/rephair_/', provenance: 'corroborated' as Provenance },
    { key: 'facebook', name: 'Facebook', handle: 'RephairHemel', url: 'https://www.facebook.com/RephairHemel/', provenance: 'corroborated' as Provenance },
  ],

  booking: {
    // The approved booking destination for live use. In the demo it is the first-party flow.
    demoPath: '/book',
    booksyListing: 'https://booksy.com/en-gb/179607_rephair_barber_217872_hemel-hempstead',
  },

  reputation: {
    source: 'Booksy',
    url: 'https://booksy.com/en-gb/179607_rephair_barber_217872_hemel-hempstead',
    rating: 5.0,
    reviews: 230,
    asOf: AUDIT_DATE,
    // Google ratings are not shown: that profile has not been verified.
  },

  parking: {
    // Studio's own wording on rephair.co (read 3 Dec 2026).
    text: 'Nearby parking: Water Gardens, Asda, Iceland and NCP car parks. Parking directly outside the building is restricted unless otherwise advised.',
    url: 'https://www.dacorum.gov.uk/home/community-living/parking-and-travel/our-car-parks/car-park-charges',
    provenance: 'verified' as Provenance,
  },
  walkIns: 'Walk-ins are accepted but depend on the team’s availability. To guarantee a haircut, book an appointment.',

  // Contact: no official email or phone number has been verified, so none is displayed. Enquiries go through the
  // channels below; the preview contact form lands in the sandbox outbox.
  contactChannels: ['instagram', 'facebook'] as const,
} as const;

export const directions = {
  googleMaps: `https://www.google.com/maps/dir/?api=1&destination=${business.coordinates.lat},${business.coordinates.lng}`,
  appleMaps: `https://maps.apple.com/?daddr=${business.coordinates.lat},${business.coordinates.lng}&dirflg=d&q=REPHAIR%20Barber%20Studio`,
  openStreetMap: `https://www.openstreetmap.org/?mlat=${business.coordinates.lat}&mlon=${business.coordinates.lng}#map=19/${business.coordinates.lat}/${business.coordinates.lng}`,
};

export const addressOneLine = `${business.address.line} · ${business.address.detail} · ${business.address.postcode}`;
export const addressFull = `${business.address.line}, ${business.address.locality} ${business.address.postcode}`;

// Opening hours rendered as grouped ranges ("Mon–Tue 10:00–19:00").
export function groupedHours() {
  const abbr = (l: string) => l.slice(0, 3);
  const out: { days: string; hours: string }[] = [];
  let i = 0;
  const d = business.hours.days;
  while (i < d.length) {
    let j = i;
    const same = (a: (typeof d)[number], b: (typeof d)[number]) => a.open === b.open && a.close === b.close;
    while (j + 1 < d.length && same(d[i], d[j + 1])) j++;
    out.push({
      days: i === j ? abbr(d[i].label) : `${abbr(d[i].label)}–${abbr(d[j].label)}`,
      hours: d[i].open ? `${d[i].open}–${d[i].close}` : 'Closed',
    });
    i = j + 1;
  }
  return out;
}
