/** Turns a product name into a web address: "Men's Oxford Shirt" -> "mens-oxford-shirt". */
export function slugFromName(name: string): string {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 220)
    .replace(/^-+|-+$/g, '');
}
