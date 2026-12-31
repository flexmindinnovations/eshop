export const HEADER_ID = 'site-header';
export const HEADER_LAYER_CLASS = 'header-layer';
/** The most slides that the home page banner can have. */
export const HEADER_LAYER_COUNT = 4;

/** Empty layers behind the header's content. home/header-colour.tsx colours them. */
export function HeaderLayers() {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-1">
      {Array.from({ length: HEADER_LAYER_COUNT }, (_, index) => (
        <div
          key={index}
          className={`${HEADER_LAYER_CLASS} absolute inset-0 opacity-0`}
        />
      ))}
    </div>
  );
}
