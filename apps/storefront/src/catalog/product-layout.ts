/**
 * Sizes that the real parts and their grey placeholders must share, so that nothing moves
 * when the products arrive.
 */

/** The columns of a product list. */
export const PRODUCT_GRID_CLASS =
  'grid grid-cols-2 gap-x-2 gap-y-5 sm:gap-x-4 sm:gap-y-6 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5';

/** The width of one card in a row that scrolls sideways. */
export const SHELF_SLIDE_CLASS =
  'basis-[42%] sm:basis-[30%] md:basis-1/4 lg:basis-1/5 xl:basis-1/6';

/** The shape of the picture on a product page, for photos, videos and drawings alike. */
export const PRODUCT_STAGE_CLASS = 'aspect-6/5 w-full rounded-xl';

/** The picture and the buying details of a product page, side by side on wide screens. */
export const PRODUCT_COLUMNS_CLASS =
  'mt-1 grid gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-[minmax(0,33rem)_minmax(0,1fr)] lg:gap-x-12';
