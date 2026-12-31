# ui-tokens

Design tokens and the Tailwind 4 preset shared by the storefront and the admin portal.

| File in `src/styles`  | What it holds                                                              |
| --------------------- | -------------------------------------------------------------------------- |
| `tokens.css`          | Every value, as `--es-*` CSS custom properties. Change values here.        |
| `base.css`            | Page defaults: body text, headings, focus ring, scrollbars, reduced motion |
| `utilities.css`       | `glass*`, `mesh-*`, `focus-ring`, `tap-target` and `price`                 |
| `tailwind-preset.css` | Loads Tailwind, the fonts and the files above, and names the utilities     |

## The look

Minimal, with colour used on purpose:

1. **The interface is black, white and grey.** Buttons, links and selected states are black.
2. **Products bring the colour.** The tile behind a product is tinted with the product's own colour.
3. **One bright accent**, vermilion, for offers and counts. Never for ordinary buttons or links.
4. **One loud moment per screen**, a stage: a flat colour field with one large picture.
5. **Space instead of boxes.** Separate blocks with `space-y-section` or a hairline, not with bordered cards or shadows.
6. **As dense as a large shop.** Text is 14px, section titles `text-3xl` and page titles `text-4xl`. Only a stage uses `text-5xl` or `text-6xl`. Gaps between products are 8px on phones and 16px on larger screens. The scale follows eBay's published design system.

## Use it in an app

Import the preset in the app's global stylesheet, then tell Tailwind which folder to scan:

```css
@import '../../../libs/ui-tokens/src/styles/tailwind-preset.css';
@source '.';
```

Nx cannot see CSS imports, so the app's `project.json` also needs
`"implicitDependencies": ["ui-tokens"]`. Without it, Nx reuses old builds after a token changes.

## Classes

- **Surfaces:** `bg-surface`, `bg-surface-raised`, `bg-surface-sunken`
- **Text:** `text-foreground`, `text-foreground-muted`, `text-link`
- **Borders:** `border-border` for decoration, `border-border-strong` for inputs and controls
- **Actions:** `bg-primary text-on-primary hover:bg-primary-hover`, and the same for `accent` and `danger`
- **Status badges:** `bg-success-subtle text-success`, and the same for `warning`, `info` and `danger`
- **Glass:** `glass` (75% opaque) or `glass-strong` (85%). Use `glass-flat` (75%, no blur) for
  anything that moves or repeats, because blur makes animations stutter
- **Stages:** `bg-stage-orange text-on-stage`, and the same for `pink`, `yellow` and `blue`. One flat colour field behind one large picture
- **Offers:** `text-offer` for savings, `bg-accent text-on-accent` for counts and badges
- **Gradient:** `mesh-soft` with normal text
- **Spacing:** `p-4` and so on, on a 4px grid, plus `px-gutter` and `py-section`
- **Motion:** `duration-fast`, `duration-base`, `duration-slow`, `ease-standard`, `ease-enter`, `ease-exit`

Outside Tailwind, such as in an Angular component's CSS, use the variables: `color: var(--es-foreground)`.

## Rules that keep it accessible

- Use a text colour only on the background it is paired with above. On glass, stick to `text-foreground`,
  `text-foreground-muted` and `text-link`. Give a status message its own `*-subtle` background.
- Every element gets a focus ring by default. Add `focus-ring` if the element also has a `shadow-*` class.
- Set the height of a control with `h-control`, `min-h-control` or `size-control`: 44px for fingers, 36px for a mouse.
- Add `tap-target` to buttons, icon buttons and inputs for the same minimum in both directions.
- The reduced-motion rules cover CSS only. Framer Motion needs `<MotionConfig reducedMotion="user">` as well.

`contrast.spec.ts` checks these pairings in both themes, including text on glass over pure black and pure
white. Add new colour pairings there.

## Dark theme

Light is the default. Set `data-theme="dark"` on `<html>`, or on one section of a page. It does not follow
the system setting by itself.
