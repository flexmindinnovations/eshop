import {
  findFestivalId,
  getStoreDate,
  MOVING_PERIODS,
  type FestivalId,
} from './festival-calendar';

describe('findFestivalId', () => {
  it.each<[string, FestivalId]>([
    ['2026-12-31', 'new-year'],
    ['2027-01-14', 'harvest'],
    ['2027-02-09', 'ramadan'],
    ['2027-03-10', 'eid-ul-fitr'],
    ['2027-03-23', 'holi'],
    ['2027-05-17', 'eid-ul-adha'],
    ['2027-08-15', 'independence-day'],
    ['2027-08-17', 'raksha-bandhan'],
    ['2027-09-04', 'ganesh-chaturthi'],
    ['2027-10-09', 'navratri'],
    ['2027-10-29', 'diwali'],
    ['2027-12-25', 'christmas'],
  ])('shows on %s the theme for %s', (date, festivalId) => {
    expect(findFestivalId(date)).toBe(festivalId);
  });

  it('starts and ends on the days of the period', () => {
    expect(findFestivalId('2027-10-10')).toBeNull();
    expect(findFestivalId('2027-10-11')).toBe('diwali');
    expect(findFestivalId('2027-10-31')).toBe('diwali');
    expect(findFestivalId('2027-11-01')).toBeNull();
  });

  it('repeats the fixed festivals every year', () => {
    expect(findFestivalId('2030-12-25')).toBe('christmas');
  });

  it('has moving periods in order, without overlaps', () => {
    for (const [index, period] of MOVING_PERIODS.entries()) {
      expect(period.startsOn <= period.endsOn).toBe(true);
      const next = MOVING_PERIODS.at(index + 1);
      if (next !== undefined) {
        expect(period.endsOn < next.startsOn).toBe(true);
      }
    }
  });
});

describe('getStoreDate', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('changes at midnight in India', () => {
    vi.stubEnv('STORE_DATE', '');
    expect(getStoreDate(new Date('2027-10-28T18:29:00Z'))).toBe('2027-10-28');
    expect(getStoreDate(new Date('2027-10-28T18:30:00Z'))).toBe('2027-10-29');
  });

  it('takes a chosen date, and ignores one it cannot read', () => {
    vi.stubEnv('STORE_DATE', '2027-03-23');
    expect(getStoreDate()).toBe('2027-03-23');
    vi.stubEnv('STORE_DATE', 'Holi');
    expect(getStoreDate(new Date('2027-10-29T06:00:00Z'))).toBe('2027-10-29');
  });
});
