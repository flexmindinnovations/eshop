/** The filters of a list page, as they appear in the page address. */
export interface ListParams {
  q?: string;
  page?: string;
  [filter: string]: string | undefined;
}

export const PAGE_SIZE = 20;

/** Query parameters for the API: leaves out empty filters and adds the page size. */
export function toApiParams(params: ListParams): Record<string, string> {
  const result: Record<string, string> = { page_size: String(PAGE_SIZE) };
  for (const [name, value] of Object.entries(params)) {
    if (value) {
      result[name] = value;
    }
  }
  return result;
}
