/**
 * Font stacks for code that cannot read CSS variables, such as canvas charts.
 * They repeat --es-font-heading and --es-font-body, and a test keeps them equal.
 */
export const fontFamily = {
  heading: "'Plus Jakarta Sans Variable', system-ui, sans-serif",
  body: "'Inter Variable', system-ui, sans-serif",
} as const;
