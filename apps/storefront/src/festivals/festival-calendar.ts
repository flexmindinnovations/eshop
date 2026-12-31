/**
 * When each festival theme shows. The shop reads today's date in India and changes by
 * itself, so there is nothing to switch on.
 */
export type FestivalId =
  | 'new-year'
  | 'harvest'
  | 'republic-day'
  | 'ramadan'
  | 'eid-ul-fitr'
  | 'holi'
  | 'regional-new-year'
  | 'spring-harvest'
  | 'eid-ul-adha'
  | 'raksha-bandhan'
  | 'independence-day'
  | 'janmashtami'
  | 'ganesh-chaturthi'
  | 'onam'
  | 'navratri'
  | 'diwali'
  | 'gurpurab'
  | 'christmas';

interface FestivalPeriod {
  festivalId: FestivalId;
  /** The first and last day of the theme, both included. */
  startsOn: string;
  endsOn: string;
}

/**
 * Festivals that follow the moon move every year, so each year needs its own dates.
 *
 * The 2027 dates come from the central government's holiday list (DoPT, 16 July 2026).
 * The next year's list usually comes out in July. Ramadan and both Eids depend on the
 * moon being seen and can move by a day.
 */
export const MOVING_PERIODS: FestivalPeriod[] = [
  // Ramadan starts around 9 February. Eid ul-Fitr is on 10 March.
  { festivalId: 'ramadan', startsOn: '2027-02-04', endsOn: '2027-03-06' },
  { festivalId: 'eid-ul-fitr', startsOn: '2027-03-07', endsOn: '2027-03-12' },
  // Holika Dahan is on 22 March and Holi on 23 March.
  { festivalId: 'holi', startsOn: '2027-03-13', endsOn: '2027-03-23' },
  // Ugadi, Gudi Padwa and Cheti Chand are on 7 April.
  {
    festivalId: 'regional-new-year',
    startsOn: '2027-03-30',
    endsOn: '2027-04-07',
  },
  // 17 May.
  { festivalId: 'eid-ul-adha', startsOn: '2027-05-08', endsOn: '2027-05-18' },
  // 17 August, with room for Independence Day in between.
  {
    festivalId: 'raksha-bandhan',
    startsOn: '2027-08-02',
    endsOn: '2027-08-11',
  },
  {
    festivalId: 'raksha-bandhan',
    startsOn: '2027-08-16',
    endsOn: '2027-08-17',
  },
  // 25 August.
  { festivalId: 'janmashtami', startsOn: '2027-08-18', endsOn: '2027-08-25' },
  // 4 September.
  {
    festivalId: 'ganesh-chaturthi',
    startsOn: '2027-08-27',
    endsOn: '2027-09-05',
  },
  // 12 September.
  { festivalId: 'onam', startsOn: '2027-09-06', endsOn: '2027-09-12' },
  // Navratri starts at the end of September. Dussehra is on 9 October.
  { festivalId: 'navratri', startsOn: '2027-09-24', endsOn: '2027-10-09' },
  // Diwali is on 29 October and Bhai Dooj on 31 October.
  { festivalId: 'diwali', startsOn: '2027-10-11', endsOn: '2027-10-31' },
  // 14 November.
  { festivalId: 'gurpurab', startsOn: '2027-11-08', endsOn: '2027-11-14' },
];

/** Festivals on nearly the same day every year, as month and day. */
export const YEARLY_PERIODS: FestivalPeriod[] = [
  { festivalId: 'new-year', startsOn: '01-01', endsOn: '01-03' },
  // Lohri, Makar Sankranti, Pongal and Magh Bihu.
  { festivalId: 'harvest', startsOn: '01-07', endsOn: '01-16' },
  { festivalId: 'republic-day', startsOn: '01-20', endsOn: '01-26' },
  // Baisakhi, Vishu, Puthandu, Bohag Bihu and Poila Boishakh.
  { festivalId: 'spring-harvest', startsOn: '04-09', endsOn: '04-15' },
  { festivalId: 'independence-day', startsOn: '08-12', endsOn: '08-15' },
  { festivalId: 'christmas', startsOn: '12-10', endsOn: '12-25' },
  { festivalId: 'new-year', startsOn: '12-26', endsOn: '12-31' },
];

function findPeriod(
  periods: FestivalPeriod[],
  day: string,
): FestivalPeriod | undefined {
  // Dates written as year, month and day sort in the order of the calendar.
  return periods.find(
    (period) => period.startsOn <= day && day <= period.endsOn,
  );
}

/** The festival for a date such as "2027-10-29", or null on an ordinary day. */
export function findFestivalId(date: string): FestivalId | null {
  const monthAndDay = date.slice(5);
  const period =
    findPeriod(MOVING_PERIODS, date) ?? findPeriod(YEARLY_PERIODS, monthAndDay);
  return period?.festivalId ?? null;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today in India. STORE_DATE replaces it, to see the shop as it will look on another day. */
export function getStoreDate(now: Date = new Date()): string {
  const chosenDate = process.env.STORE_DATE ?? '';
  if (DATE_PATTERN.test(chosenDate)) {
    return chosenDate;
  }
  // The Canadian format is year-month-day.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
