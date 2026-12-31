import {
  findFestivalId,
  getStoreDate,
  type FestivalId,
} from './festival-calendar';

export type FestivalArtName =
  | 'fireworks'
  | 'kites'
  | 'bunting'
  | 'lanterns'
  | 'colours'
  | 'garland'
  | 'wheat'
  | 'rakhi'
  | 'feathers'
  | 'flowers'
  | 'dandiya'
  | 'lamps'
  | 'snow';

/** Products a festival can put forward. The words for each are in home/hero-slides.ts. */
export type ProductPick =
  | 'kurtas'
  | 'printedKurtas'
  | 'sarees'
  | 'shirts'
  | 'cookware'
  | 'pans'
  | 'bedding'
  | 'quilts'
  | 'speakers'
  | 'headphones'
  | 'sandals'
  | 'sneakers';

export interface FestivalTheme {
  greeting: string;
  text: string;
  /** The product next to the greeting. */
  lead: ProductPick;
  /** One more slide for each. */
  picks: [ProductPick, ProductPick];
  art: FestivalArtName;
  /** The background of each slide. All three need text in the same colour. */
  backgrounds: [string, string, string];
  /** Light text, for dark backgrounds. */
  isDark: boolean;
  /** A deep colour for the header, footer, buttons and links of the whole shop. */
  brand: string;
  /** A bright colour for counts, the coloured band on the home page and the splash screen. */
  highlight: string;
  /** For the decorations and the thin line above the header. */
  colours: [string, string, string];
}

export const FESTIVALS: Record<FestivalId, FestivalTheme> = {
  'new-year': {
    greeting: 'Happy New Year',
    text: 'Start the year with something you will use every day.',
    lead: 'headphones',
    picks: ['speakers', 'sneakers'],
    brand: '#1b1b4b',
    highlight: '#ffcb47',
    art: 'fireworks',
    backgrounds: ['#1b1b4b', '#3a1a55', '#123a52'],
    isDark: true,
    colours: ['#ffcb47', '#ff7ab0', '#7fd4ff'],
  },
  harvest: {
    greeting: 'Happy Pongal, Lohri and Sankranti',
    text: 'New clothes and good pots for the harvest feast.',
    lead: 'cookware',
    picks: ['kurtas', 'sarees'],
    brand: '#0b4f7d',
    highlight: '#ffd35c',
    art: 'kites',
    backgrounds: ['#8fd3f5', '#ffd35c', '#ffb48a'],
    isDark: false,
    colours: ['#e8432e', '#1f8a4c', '#7a3fb0'],
  },
  'republic-day': {
    greeting: 'Happy Republic Day',
    text: 'Cotton and linen for a long weekend at home.',
    lead: 'kurtas',
    picks: ['shirts', 'bedding'],
    brand: '#1e3a6e',
    highlight: '#ffb066',
    art: 'bunting',
    backgrounds: ['#ffc48a', '#f3efe4', '#b5dfb8'],
    isDark: false,
    colours: ['#f47a1f', '#ffffff', '#1f8a4c'],
  },
  ramadan: {
    greeting: 'Ramadan Mubarak',
    text: 'For quiet mornings and shared evenings.',
    lead: 'pans',
    picks: ['kurtas', 'bedding'],
    brand: '#0f3d3a',
    highlight: '#f2c14e',
    art: 'lanterns',
    backgrounds: ['#0f3d3a', '#1a2f57', '#3b2a5c'],
    isDark: true,
    colours: ['#f2c14e', '#ffe6a3', '#5cc2a8'],
  },
  'eid-ul-fitr': {
    greeting: 'Eid Mubarak',
    text: 'New clothes for the day and the visits after it.',
    lead: 'kurtas',
    picks: ['sarees', 'sandals'],
    brand: '#0b5a46',
    highlight: '#f7cf6b',
    art: 'lanterns',
    backgrounds: ['#0b5a46', '#1d4468', '#5a2f5f'],
    isDark: true,
    colours: ['#f7cf6b', '#fff0c2', '#8fdcc4'],
  },
  holi: {
    greeting: 'Happy Holi',
    text: 'Easy cottons to play in, and speakers to dance to.',
    lead: 'speakers',
    picks: ['printedKurtas', 'shirts'],
    brand: '#8e1257',
    highlight: '#ffd93d',
    art: 'colours',
    backgrounds: ['#ffe066', '#ffb3d1', '#a5e3f0'],
    isDark: false,
    colours: ['#f0307a', '#12a5c8', '#7ac043'],
  },
  'regional-new-year': {
    greeting: 'Happy Ugadi and Gudi Padwa',
    text: 'A fresh start, with silk, cotton and a good pan.',
    lead: 'sarees',
    picks: ['kurtas', 'cookware'],
    brand: '#7a3206',
    highlight: '#ffc24d',
    art: 'garland',
    backgrounds: ['#ffd76a', '#ffb98f', '#c9e29a'],
    isDark: false,
    colours: ['#f28c1c', '#2f7d3b', '#d9480f'],
  },
  'spring-harvest': {
    greeting: 'Happy Baisakhi, Vishu and Bihu',
    text: 'Bright cottons for the fairs and the feast.',
    lead: 'printedKurtas',
    picks: ['kurtas', 'pans'],
    brand: '#2f5a1e',
    highlight: '#ffcf5a',
    art: 'wheat',
    backgrounds: ['#ffcf5a', '#bfe3a1', '#ffc199'],
    isDark: false,
    colours: ['#b5720d', '#e0572a', '#2f7d3b'],
  },
  'eid-ul-adha': {
    greeting: 'Bakrid Mubarak',
    text: 'For the feast, the family and the guests.',
    lead: 'cookware',
    picks: ['kurtas', 'bedding'],
    brand: '#1d3f5e',
    highlight: '#f2c14e',
    art: 'lanterns',
    backgrounds: ['#1d3f5e', '#14524a', '#57344a'],
    isDark: true,
    colours: ['#f2c14e', '#ffe6a3', '#7cc7e8'],
  },
  'raksha-bandhan': {
    greeting: 'Happy Raksha Bandhan',
    text: 'Gifts for brothers and sisters, near or far.',
    lead: 'headphones',
    picks: ['kurtas', 'printedKurtas'],
    brand: '#8c1446',
    highlight: '#ffc85c',
    art: 'rakhi',
    backgrounds: ['#ffc0cf', '#ffd98a', '#c9c4f5'],
    isDark: false,
    colours: ['#c2185b', '#f29a1f', '#6a3fb0'],
  },
  'independence-day': {
    greeting: 'Happy Independence Day',
    text: 'Cotton, linen and handloom for the long weekend.',
    lead: 'kurtas',
    picks: ['shirts', 'sarees'],
    brand: '#0f5132',
    highlight: '#ffb066',
    art: 'kites',
    backgrounds: ['#bfe5c3', '#ffd0a1', '#f3efe4'],
    isDark: false,
    colours: ['#f47a1f', '#1f8a4c', '#ffffff'],
  },
  janmashtami: {
    greeting: 'Happy Janmashtami',
    text: 'Festive clothes and a fresh home for the day.',
    lead: 'sarees',
    picks: ['kurtas', 'bedding'],
    brand: '#12396b',
    highlight: '#f5c542',
    art: 'feathers',
    backgrounds: ['#12396b', '#0f4f5c', '#3d2f73'],
    isDark: true,
    colours: ['#39b68d', '#f5c542', '#3a8fe0'],
  },
  'ganesh-chaturthi': {
    greeting: 'Happy Ganesh Chaturthi',
    text: 'Dress up the family and get the kitchen ready.',
    lead: 'pans',
    picks: ['printedKurtas', 'kurtas'],
    brand: '#8f2d0a',
    highlight: '#ffc233',
    art: 'garland',
    backgrounds: ['#ffb36b', '#ffdb70', '#ffb9b0'],
    isDark: false,
    colours: ['#e8590c', '#2f7d3b', '#f7b500'],
  },
  onam: {
    greeting: 'Happy Onam',
    text: 'Silk and cotton for the day, pans for the sadya.',
    lead: 'sarees',
    picks: ['pans', 'shirts'],
    brand: '#1f5a2c',
    highlight: '#ffd35c',
    art: 'flowers',
    backgrounds: ['#fff0c4', '#ffd35c', '#cfe8a9'],
    isDark: false,
    colours: ['#f28c1c', '#d6336c', '#f7c600'],
  },
  navratri: {
    greeting: 'Happy Navratri and Dussehra',
    text: 'Colours for nine nights of dancing.',
    lead: 'printedKurtas',
    picks: ['sarees', 'speakers'],
    brand: '#7a1746',
    highlight: '#ffc53d',
    art: 'dandiya',
    backgrounds: ['#7a1746', '#5b2380', '#8a2a14'],
    isDark: true,
    colours: ['#ffc53d', '#ff6fa3', '#5fd3c4'],
  },
  diwali: {
    greeting: 'Happy Diwali',
    text: 'New clothes, a bright home and gifts to share.',
    lead: 'sarees',
    picks: ['bedding', 'kurtas'],
    brand: '#5a1440',
    highlight: '#ffb52e',
    art: 'lamps',
    backgrounds: ['#5a1440', '#3b1d66', '#7a2a12'],
    isDark: true,
    colours: ['#ffb52e', '#ff6b35', '#ffe08a'],
  },
  gurpurab: {
    greeting: 'Happy Gurpurab',
    text: 'For the langar, the lights and the family.',
    lead: 'cookware',
    picks: ['kurtas', 'quilts'],
    brand: '#173b73',
    highlight: '#ffb52e',
    art: 'lamps',
    backgrounds: ['#173b73', '#7a3b0c', '#14524a'],
    isDark: true,
    colours: ['#ffb52e', '#ff8c42', '#ffe08a'],
  },
  christmas: {
    greeting: 'Merry Christmas',
    text: 'Warm quilts, good sound and gifts that last.',
    lead: 'quilts',
    picks: ['headphones', 'bedding'],
    brand: '#8a1622',
    highlight: '#f7c948',
    art: 'snow',
    backgrounds: ['#0f4a34', '#7a1620', '#1c3a5e'],
    isDark: true,
    colours: ['#e5484d', '#ffffff', '#f7c948'],
  },
};

/** The theme for today, or null on an ordinary day. */
export function getActiveFestival(): FestivalTheme | null {
  const festivalId = findFestivalId(getStoreDate());
  return festivalId === null ? null : FESTIVALS[festivalId];
}
