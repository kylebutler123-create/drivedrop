import type {Metadata} from 'next';

// Use the public domain, never a preview URL or a request-supplied host.
export const SITE_URL = 'https://moveamotor.co.uk';
export const SITE_NAME = 'MoveAMotor';
export const SITE_ICON = '/market/pin.png';
export const SITE_LOGO_URL = `${SITE_URL}${SITE_ICON}`;

export const publicPages = {
  '/': {
    title: 'UK Vehicle Transport Quotes & Scrap Car Offers | MoveAMotor',
    description: 'Compare free quotes to move a car, van or motorbike, or get scrap offers with collection included. Message transporters and agree a price directly.',
  },
  '/get-quotes': {
    title: 'Get Free UK Vehicle Transport Quotes | MoveAMotor',
    description: 'Enter your route, vehicle and collection dates. Choose one or more suitable transport types, then compare prices from independent UK transporters.',
  },
  '/scrap-my-car': {
    title: 'Scrap My Car | Compare UK Offers with Collection | MoveAMotor',
    description: 'List your car for free and compare offers from buyers who collect it. Choose a collection window and arrange payment directly with your buyer.',
  },
  '/non-running-car-transport': {
    title: 'Non-Running Car Transport & Recovery Quotes | MoveAMotor',
    description: 'Need to move a car that won’t start? Get quotes for planned collection and delivery. Tell transporters whether your car can roll, steer and brake.',
  },
  '/for-customers': {
    title: 'Compare Car Delivery Quotes & Transporters | MoveAMotor',
    description: 'Compare transport prices, profiles and reviews. Choose who to message, then agree collection, delivery and payment directly with your transporter.',
  },
  '/for-transporters': {
    title: 'UK Vehicle Transport Jobs | No Commission | MoveAMotor',
    description: 'Find jobs near your route, send quotes and make offers on scrap vehicles. Join free with no subscription or commission. Agree payment directly.',
  },
  '/how-it-works': {
    title: 'How MoveAMotor Works | Transport Quotes & Scrap Offers',
    description: 'See how to request transport, sell a vehicle for scrap or find jobs. Compare prices, message each other and agree collection and payment directly.',
  },
  '/about': {
    title: 'About MoveAMotor | UK Vehicle Transport & Scrap Sales',
    description: 'MoveAMotor is a free UK marketplace connecting vehicle owners with independent transporters and scrap buyers. MoveAMotor charges no commission.',
  },
  '/help': {
    title: 'Help with Transport Quotes, Scrap Offers & Jobs | MoveAMotor',
    description: 'Find answers about collection dates, transport options, scrap offers and direct payments. Learn what happens to messages when a request expires.',
  },
  '/advertise': {
    title: 'Advertise with MoveAMotor | UK Vehicle Transport',
    description: 'Reach UK vehicle owners, transporters and scrap buyers. Compare advertising placements and monthly guide prices, then send an enquiry to MoveAMotor.',
  },
  '/contact': {
    title: 'Contact MoveAMotor | Customer & Transporter Support',
    description: 'Contact the MoveAMotor team about your account, a vehicle transport quote, a scrap offer or a problem with a listing or message.',
  },
  '/terms': {
    title: 'Terms & Conditions | MoveAMotor',
    description: 'Read the terms for using the MoveAMotor UK vehicle transport marketplace, including customer and transporter responsibilities, scrap offers and direct arrangements.',
  },
  '/privacy': {
    title: 'Privacy Policy | MoveAMotor',
    description: 'Read how MoveAMotor handles personal information when you use its UK vehicle transport marketplace, including account, listing and communication data.',
  },
} as const;

export type PublicPage = keyof typeof publicPages;

export function isProductionSite() {
  return process.env.VERCEL_ENV === 'production';
}

// New account/workspace routes remain unindexed unless explicitly opted in below.
export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: 'Free UK marketplace for vehicle transport quotes and scrap offers.',
  robots: {index: false, follow: false},
  verification: {google: 'sFEt5nX8vD5287y68MkBXq6-DKsMVApWiAusEQvVkMo'},
};

export function publicPageMetadata(path: PublicPage): Metadata {
  const {title, description} = publicPages[path];
  const url = `${SITE_URL}${path === '/' ? '' : path}`;
  return {
    title,
    description,
    alternates: {canonical: url},
    robots: isProductionSite()
      ? {index: true, follow: true, 'max-image-preview': 'large'}
      : {index: false, follow: false},
    openGraph: {
      type: 'website', locale: 'en_GB', siteName: SITE_NAME,
      title, description, url,
      images: [{url: SITE_LOGO_URL, width: 1200, height: 1200, alt: 'MoveAMotor logo'}],
    },
    twitter: {
      card: 'summary', title, description,
      images: [{url: SITE_LOGO_URL, alt: 'MoveAMotor logo'}],
    },
  };
}

// Only verified brand facts; no sample reviews, ratings, prices or delivery counts.
export const homeStructuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization', '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME, url: SITE_URL, logo: SITE_LOGO_URL,
      description: 'A free UK marketplace connecting vehicle owners with independent transporters and scrap buyers.',
    },
    {
      '@type': 'WebSite', '@id': `${SITE_URL}/#website`,
      name: SITE_NAME, url: SITE_URL, inLanguage: 'en-GB',
      publisher: {'@id': `${SITE_URL}/#organization`},
    },
  ],
};
