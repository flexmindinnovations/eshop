import { getVisiblePages } from './pagination';

it('shows the ends and the neighbours of the current page', () => {
  expect(getVisiblePages(1, 2)).toEqual([1, 2]);
  expect(getVisiblePages(5, 10)).toEqual([1, 4, 5, 6, 10]);
});
