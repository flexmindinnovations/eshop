import type { ReactNode } from 'react';
import { cn } from '../core/cn';
import type { FestivalArtName } from './festivals';

/**
 * Decorations behind the product in the home page banner, one for each kind of festival.
 * Each one is drawn on a 400 x 400 canvas. The product covers the middle, so the drawing
 * keeps to the outside. Keep every shape inside the canvas, or the banner cuts it off. Only
 * strings may leave it at the top, to hang from the edge. None shows a deity or the national flag.
 */
type Art = (colours: string[]) => ReactNode;

const CENTRE = 200;

/** Repeats a shape around the centre of the canvas. */
function repeatInCircle(
  count: number,
  draw: (index: number) => ReactNode,
): ReactNode {
  return Array.from({ length: count }, (_, index) => (
    <g
      key={index}
      transform={`rotate(${(360 / count) * index} ${CENTRE} ${CENTRE})`}
    >
      {draw(index)}
    </g>
  ));
}

function star(x: number, y: number, size: number, colour: string): ReactNode {
  const inner = size * 0.28;
  return (
    <path
      key={`${x}-${y}`}
      d={`M${x} ${y - size}L${x + inner} ${y - inner}L${x + size} ${y}L${x + inner} ${y + inner}L${x} ${y + size}L${x - inner} ${y + inner}L${x - size} ${y}L${x - inner} ${y - inner}Z`}
      fill={colour}
    />
  );
}

const fireworks: Art = ([gold, pink, blue]) => {
  const bursts = [
    { x: 200, y: 200, radius: 170, colour: gold, rays: 28 },
    { x: 60, y: 90, radius: 58, colour: pink, rays: 16 },
    { x: 350, y: 80, radius: 46, colour: blue, rays: 14 },
    { x: 350, y: 320, radius: 52, colour: pink, rays: 16 },
  ];
  return bursts.map((burst) => (
    <g key={`${burst.x}-${burst.y}`}>
      {Array.from({ length: burst.rays }, (_, index) => {
        const reach = burst.radius * (index % 2 === 0 ? 1 : 0.8);
        return (
          <g
            key={index}
            transform={`translate(${burst.x} ${burst.y}) rotate(${(360 / burst.rays) * index})`}
          >
            <line
              x1={burst.radius * 0.45}
              x2={reach}
              stroke={burst.colour}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx={reach + 9} r="3.5" fill={burst.colour} />
          </g>
        );
      })}
    </g>
  ));
};

const kites: Art = ([first, second, third]) => {
  const shapes = [
    { x: 70, y: 90, size: 52, turn: -18, colour: first, inner: second },
    { x: 330, y: 70, size: 44, turn: 20, colour: second, inner: third },
    { x: 345, y: 262, size: 36, turn: 12, colour: third, inner: first },
    { x: 50, y: 270, size: 32, turn: -10, colour: second, inner: first },
  ];
  return shapes.map(({ x, y, size, turn, colour, inner }) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path
        d={`M0 ${size}q${size * 0.46} ${size * 0.65} ${size * -0.12} ${size * 1.2}t${size * 0.12} ${size * 1.1}`}
        fill="none"
        stroke="#0a0a0a"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <path
        d={`M0 ${-size}L${size * 0.8} 0L0 ${size}L${-size * 0.8} 0Z`}
        fill={colour}
      />
      <path d={`M0 ${-size}L${size * 0.8} 0H${-size * 0.8}Z`} fill={inner} />
      <path d={`M0 ${size}l-12 20h24Z`} fill={colour} />
    </g>
  ));
};

const bunting: Art = (colours) =>
  [150, 90].map((depth, row) => (
    <g key={depth}>
      <path
        d={`M-20 -10Q200 ${depth * 2} 420 -10`}
        fill="none"
        stroke="#0a0a0a"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
      {Array.from({ length: 10 }, (_, index) => {
        const x = 11 + index * 42;
        const place = (x + 20) / 440;
        const top = (depth + 5) * 4 * place * (1 - place) - 10;
        return (
          <path
            key={index}
            d={`M${x - 15} ${top}h30l-15 34Z`}
            fill={colours[(index + row) % colours.length]}
          />
        );
      })}
    </g>
  ));

function lantern(
  x: number,
  length: number,
  scale: number,
  colours: string[],
): ReactNode {
  const [frame, light, glass] = colours;
  return (
    <g key={x}>
      <line
        x1={x}
        x2={x}
        y1="-300"
        y2={length}
        stroke={frame}
        strokeWidth="2"
      />
      <g transform={`translate(${x} ${length}) scale(${scale})`}>
        <path d="M-14 14Q0 -12 14 14Z" fill={frame} />
        <path d="M-20 18H20L26 58 16 84H-16L-26 58Z" fill={glass} />
        <path d="M-9 24H9L13 56 8 78H-8L-13 56Z" fill={light} />
        <path d="M-22 14H22V20H-22ZM-18 82H18V89H-18Z" fill={frame} />
        <circle cy="96" r="4" fill={frame} />
      </g>
    </g>
  );
}

const lanterns: Art = (colours) => (
  <>
    <path
      d="M262 52A160 160 0 1 0 352 268 130 130 0 1 1 262 52Z"
      fill={colours[0]}
      fillOpacity="0.9"
    />
    {lantern(44, 90, 1, colours)}
    {lantern(330, 60, 1.15, colours)}
    {lantern(378, 170, 0.8, colours)}
    {star(270, 40, 11, colours[1])}
    {star(92, 40, 8, colours[1])}
    {star(376, 340, 10, colours[1])}
    {star(26, 270, 7, colours[1])}
  </>
);

const colours: Art = (palette) => {
  const clouds = [
    { x: 90, y: 100, size: 74 },
    { x: 310, y: 90, size: 82 },
    { x: 330, y: 290, size: 70 },
    { x: 80, y: 300, size: 78 },
    { x: 200, y: 50, size: 50 },
  ];
  const drawing = clouds.map(({ x, y, size }, index) => {
    const colour = palette[index % palette.length];
    return (
      <g key={`${x}-${y}`} fill={colour}>
        <circle cx={x} cy={y} r={size * 0.62} fillOpacity="0.85" />
        <circle
          cx={x + size * 0.5}
          cy={y + 12}
          r={size * 0.42}
          fillOpacity="0.6"
        />
        <circle
          cx={x - size * 0.45}
          cy={y + 18}
          r={size * 0.45}
          fillOpacity="0.6"
        />
        <circle
          cx={x + 6}
          cy={y - size * 0.5}
          r={size * 0.36}
          fillOpacity="0.6"
        />
        {Array.from({ length: 11 }, (_, dot) => {
          const angle = (dot * 2 * Math.PI) / 11;
          const distance = size * (dot % 2 === 0 ? 1.1 : 1.3);
          return (
            <circle
              key={dot}
              // Rounded, because the server and the browser can differ in the last digits.
              cx={Math.round(x + Math.cos(angle) * distance)}
              cy={Math.round(y + Math.sin(angle) * distance)}
              r={dot % 3 === 0 ? 5 : 3}
            />
          );
        })}
      </g>
    );
  });
  // The powder spreads past the canvas, so it is drawn a little smaller.
  return <g transform="translate(28 28) scale(0.86)">{drawing}</g>;
};

function marigold(
  x: number,
  y: number,
  radius: number,
  colour: string,
): ReactNode {
  return (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      {Array.from({ length: 10 }, (_, index) => (
        <circle
          key={index}
          cx={radius * 0.68}
          r={radius * 0.36}
          fill={colour}
          transform={`rotate(${index * 36})`}
        />
      ))}
      <circle r={radius * 0.72} fill={colour} />
      <circle r={radius * 0.42} fill="#0a0a0a" fillOpacity="0.12" />
    </g>
  );
}

const garland: Art = ([flower, leaf, second]) => (
  <>
    {Array.from({ length: 9 }, (_, index) => {
      const x = 8 + index * 48;
      const isLong = index % 2 === 0;
      return (
        <g key={index}>
          <path
            d={`M${x} 26q-20 34 0 ${isLong ? 84 : 62}q20 -${isLong ? 50 : 28} 0 -${isLong ? 84 : 62}Z`}
            fill={leaf}
          />
          <path
            d={`M${x} 34v${isLong ? 58 : 40}`}
            stroke="#ffffff"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          {marigold(x, 24, 21, index % 2 === 0 ? flower : second)}
        </g>
      );
    })}
    {[30, 370].map((x) =>
      Array.from({ length: 7 }, (_, index) =>
        marigold(x, 130 + index * 34, 17, index % 2 === 0 ? flower : second),
      ),
    )}
  </>
);

const wheat: Art = ([stalk, flower, leaf]) => (
  <>
    <circle cx="200" cy="190" r="160" fill="#ffffff" fillOpacity="0.45" />
    {[-34, -21, 21, 34].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 200 420)`}>
        <path d="M200 420V90" stroke={leaf} strokeWidth="3" />
        {Array.from({ length: 8 }, (_, index) => (
          <g key={index} fill={stalk}>
            <ellipse
              cx="191"
              cy={70 + index * 18}
              rx="6"
              ry="12"
              transform={`rotate(-24 191 ${70 + index * 18})`}
            />
            <ellipse
              cx="209"
              cy={70 + index * 18}
              rx="6"
              ry="12"
              transform={`rotate(24 209 ${70 + index * 18})`}
            />
          </g>
        ))}
        <ellipse cx="200" cy="52" rx="6" ry="14" fill={stalk} />
      </g>
    ))}
    {marigold(70, 372, 20, flower)}
    {marigold(330, 372, 20, flower)}
  </>
);

const rakhi: Art = ([main, gold, second]) => (
  <>
    <path
      d="M-20 240C50 180 80 230 200 200S360 170 420 214"
      fill="none"
      stroke={main}
      strokeWidth="9"
    />
    <path
      d="M-20 254C50 196 80 246 200 214S360 186 420 230"
      fill="none"
      stroke={gold}
      strokeWidth="5"
    />
    {repeatInCircle(20, (index) => (
      <ellipse
        cx="200"
        cy="52"
        rx="20"
        ry="34"
        fill={index % 2 === 0 ? main : second}
      />
    ))}
    {repeatInCircle(28, () => (
      <circle cx="200" cy="80" r="9" fill={gold} />
    ))}
    <circle cx="200" cy="200" r="114" fill="#ffffff" fillOpacity="0.92" />
    {repeatInCircle(36, () => (
      <circle cx="200" cy="96" r="3.5" fill={main} />
    ))}
  </>
);

const feathers: Art = ([green, gold, blue]) =>
  [-32, -17, 17, 32].map((turn) => (
    <g key={turn} transform={`rotate(${turn} 200 400)`}>
      <path d="M200 400V70" stroke={green} strokeWidth="3" />
      {Array.from({ length: 9 }, (_, index) => {
        const y = 150 + index * 22;
        return (
          <path
            key={index}
            d={`M200 ${y}q-18 -4 -28 -22M200 ${y}q18 -4 28 -22`}
            fill="none"
            stroke={green}
            strokeOpacity="0.7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
      })}
      <path
        d="M200 20C240 50 240 120 200 146C160 120 160 50 200 20Z"
        fill={green}
      />
      <ellipse cx="200" cy="92" rx="23" ry="32" fill={gold} />
      <ellipse cx="200" cy="98" rx="16" ry="22" fill={blue} />
      <path
        d="M200 88c9 -9 17 3 10 13l-10 12-10 -12c-7 -10 1 -22 10 -13Z"
        fill="#0b1f4a"
      />
    </g>
  ));

const flowers: Art = ([orange, pink, yellow]) => (
  <>
    <circle cx="200" cy="200" r="190" fill="#2f7d3b" />
    {repeatInCircle(30, () => (
      <circle cx="200" cy="24" r="17" fill={yellow} />
    ))}
    {repeatInCircle(20, () => (
      <ellipse cx="200" cy="56" rx="20" ry="28" fill={pink} />
    ))}
    {repeatInCircle(20, () => (
      <circle cx="200" cy="80" r="13" fill="#ffffff" />
    ))}
    {repeatInCircle(18, () => (
      <circle cx="200" cy="98" r="17" fill={orange} />
    ))}
    <circle cx="200" cy="200" r="98" fill="#fff8e1" />
  </>
);

const dandiya: Art = ([gold, pink, teal]) => (
  <>
    {repeatInCircle(24, (index) => (
      <>
        <path d="M200 12l17 34h-34Z" fill={index % 2 === 0 ? pink : teal} />
        <circle cx="200" cy="60" r="6" fill={gold} />
      </>
    ))}
    {[-42, 42].map((turn) => (
      <g key={turn} transform={`rotate(${turn} 200 200)`}>
        <rect x="190" y="-10" width="20" height="420" rx="10" fill={gold} />
        {Array.from({ length: 13 }, (_, index) => (
          <path
            key={index}
            d={`M190 ${8 + index * 32}l20 12v10l-20 -12Z`}
            fill={index % 2 === 0 ? pink : teal}
          />
        ))}
      </g>
    ))}
  </>
);

function lamp(
  x: number,
  y: number,
  scale: number,
  colours: string[],
): ReactNode {
  const [flame, clay, light] = colours;
  return (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cy="-30" r="40" fill={light} fillOpacity="0.18" />
      <path
        d="M0 -62C18 -38 14 -18 0 -14C-14 -18 -18 -38 0 -62Z"
        fill={flame}
      />
      <path d="M0 -44C8 -32 7 -22 0 -19C-7 -22 -8 -32 0 -44Z" fill="#fff6d6" />
      <path d="M-46 -14H46C42 14 22 24 0 24S-42 14 -46 -14Z" fill={clay} />
      <ellipse cy="-14" rx="46" ry="8" fill="#0a0a0a" fillOpacity="0.28" />
      <path
        d="M-34 2Q0 16 34 2"
        fill="none"
        stroke={light}
        strokeWidth="3"
        strokeDasharray="1 8"
        strokeLinecap="round"
      />
    </g>
  );
}

const lamps: Art = (palette) => {
  const [flame, , light] = palette;
  return (
    <>
      {repeatInCircle(24, (index) => (
        <path
          d="M200 26q15 22 0 44q-15 -22 0 -44Z"
          fill={index % 2 === 0 ? flame : light}
          fillOpacity="0.75"
        />
      ))}
      {repeatInCircle(48, () => (
        <circle cx="200" cy="84" r="3" fill={light} />
      ))}
      <circle cx="200" cy="200" r="108" fill={light} fillOpacity="0.16" />
      {lamp(62, 312, 0.95, palette)}
      {lamp(200, 322, 0.7, palette)}
      {lamp(338, 312, 0.95, palette)}
    </>
  );
};

function tree(
  x: number,
  y: number,
  scale: number,
  ball: string,
  top: string,
): ReactNode {
  return (
    <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x="-8" y="150" width="16" height="26" fill="#6b4226" />
      <path
        d="M0 0L44 62H22L62 112H34L78 156H-78L-34 112H-62L-22 62H-44Z"
        fill="#2f9e62"
      />
      {[
        [-8, 52],
        [18, 84],
        [-26, 104],
        [6, 126],
        [44, 142],
        [-48, 144],
      ].map(([ballX, ballY]) => (
        <circle
          key={`${ballX}-${ballY}`}
          cx={ballX}
          cy={ballY}
          r="6"
          fill={ball}
        />
      ))}
      {star(0, -4, 17, top)}
    </g>
  );
}

const SNOW = [
  [30, 40],
  [96, 20],
  [150, 62],
  [214, 24],
  [268, 58],
  [322, 22],
  [374, 66],
  [18, 120],
  [382, 140],
  [120, 110],
  [288, 116],
  [200, 96],
];

const snow: Art = ([red, white, gold]) => (
  <>
    <circle cx="200" cy="200" r="150" fill={white} fillOpacity="0.1" />
    {SNOW.map(([x, y], index) => (
      <circle
        key={x}
        cx={x}
        cy={y}
        r={index % 3 === 0 ? 6 : 4}
        fill={white}
        fillOpacity="0.85"
      />
    ))}
    {tree(62, 138, 1.1, red, gold)}
    {tree(340, 154, 1, gold, gold)}
    <ellipse
      cx="200"
      cy="324"
      rx="196"
      ry="16"
      fill={white}
      fillOpacity="0.92"
    />
  </>
);

const ART: Record<FestivalArtName, Art> = {
  fireworks,
  kites,
  bunting,
  lanterns,
  colours,
  garland,
  wheat,
  rakhi,
  feathers,
  flowers,
  dandiya,
  lamps,
  snow,
};

/** These hang from the top edge of the banner. The others go around the product. */
const HANGING: FestivalArtName[] = ['bunting', 'garland'];

export function isHanging(art: FestivalArtName): boolean {
  return HANGING.includes(art);
}

export function FestivalArt({
  art,
  colours: palette,
  className,
}: {
  art: FestivalArtName;
  colours: string[];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden="true"
      className={cn('overflow-visible', className)}
    >
      {ART[art](palette)}
    </svg>
  );
}
