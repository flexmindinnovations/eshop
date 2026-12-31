import type { FestivalTheme } from './festivals';

/** A thin line in the festival's colours, above the header on every page. */
export function FestivalStripe({ festival }: { festival: FestivalTheme }) {
  return (
    <div aria-hidden="true" className="flex h-1">
      {festival.colours.map((colour) => (
        <span
          key={colour}
          className="flex-1"
          style={{ backgroundColor: colour }}
        />
      ))}
    </div>
  );
}
