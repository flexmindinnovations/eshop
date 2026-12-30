import type { ReactNode } from 'react';

/**
 * Drawings of the sample products, used until the API has photos. Each one is drawn on a
 * 200 x 200 canvas and takes the colour of the chosen variant.
 */
type Illustration = (colour: string) => ReactNode;

const INK = '#0a0a0a';
const outline = {
  stroke: INK,
  strokeOpacity: 0.14,
  strokeWidth: 1.5,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;
const shade = { fill: INK, fillOpacity: 0.12 } as const;
const shine = { fill: '#ffffff', fillOpacity: 0.28 } as const;
const seam = {
  fill: 'none',
  stroke: INK,
  strokeOpacity: 0.4,
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** The soft shadow a product casts on the ground. */
function groundShadow(y: number, width: number): ReactNode {
  return (
    <ellipse
      cx="100"
      cy={y}
      rx={width / 2}
      ry="6"
      fill={INK}
      fillOpacity="0.1"
    />
  );
}

const shirt: Illustration = (colour) => (
  <>
    <path
      d="M76 34 48 48 24 108l24 9 11-26v81h82V91l11 26 24-9-24-60-28-14-24 14Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M59 91v81h20c-10-30-14-58-20-81Zm82 0v81h-14c8-28 10-56 14-81Z"
      {...shade}
    />
    <path d="m76 34 24 14 24-14-6-6H82Z" {...shade} />
    <path d="m76 34 12 24 12-10 12 10 12-24" {...seam} />
    <path d="M100 48v124M110 82h20v22l-10 6-10-6Z" {...seam} />
    {[66, 88, 110, 132, 154].map((y) => (
      <circle key={y} cx="96" cy={y} r="1.8" fill={INK} fillOpacity="0.55" />
    ))}
  </>
);

const kurta: Illustration = (colour) => (
  <>
    <path
      d="M80 24 54 38 32 118l20 7 12-38-6 97h84l-6-97 12 38 20-7-22-80-26-14Z"
      fill={colour}
      {...outline}
    />
    <path
      d="m64 87-6 97h18c-8-32-10-66-12-97Zm72 0 6 97h-14c6-32 8-66 8-97Z"
      {...shade}
    />
    <path
      d="M84 24c4 9 28 9 32 0v10c-6 8-26 8-32 0Z"
      fill={colour}
      {...outline}
    />
    <path d="M94 40v56h12V40M62 150v34M138 150v34" {...seam} />
    {[52, 66, 80].map((y) => (
      <circle key={y} cx="100" cy={y} r="2" fill="#ffffff" fillOpacity="0.9" />
    ))}
    <path d="m35 108 20 7m110-7-20 7" {...seam} strokeWidth="3" />
  </>
);

const printedKurta: Illustration = (colour) => (
  <>
    <path
      d="M80 26 56 40 36 100l19 8 11-27-26 103h120L134 81l11 27 19-8-20-60-24-14c-6 12-34 12-40 0Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M66 81 40 184h22c0-36 2-70 4-103Zm68 0 26 103h-18c-2-36-4-70-8-103Z"
      {...shade}
    />
    <path d="M80 26c6 12 34 12 40 0" {...seam} strokeWidth="3" />
    {[
      [88, 62],
      [112, 62],
      [78, 88],
      [100, 84],
      [122, 88],
      [72, 116],
      [92, 112],
      [112, 112],
      [130, 118],
      [62, 144],
      [84, 142],
      [106, 140],
      [130, 146],
    ].map(([x, y]) => (
      <g key={`${x}-${y}`} fill="#ffffff" fillOpacity="0.75">
        <circle cx={x - 3} cy={y} r="2.4" />
        <circle cx={x + 3} cy={y} r="2.4" />
        <circle cx={x} cy={y - 3} r="2.4" />
        <circle cx={x} cy={y + 3} r="2.4" />
      </g>
    ))}
    <path d="M45 166h110l3 11H42Z" fill="#ffffff" fillOpacity="0.55" />
  </>
);

const chinos: Illustration = (colour) => (
  <>
    <path
      d="M64 22h72l8 158h-32L100 74 88 180H56Z"
      fill={colour}
      {...outline}
    />
    <path d="M64 22h72l1 13H63Z" {...shade} />
    <path
      d="M100 74 88 180H74c10-34 18-70 26-106Zm36-39 8 145h-12c4-48 4-98 4-145Z"
      {...shade}
    />
    <path
      d="M100 35v39M66 38c2 14 10 20 18 22M134 38c-2 14-10 20-18 22"
      {...seam}
    />
    <path d="M100 35c8 6 9 18 0 28M57 170h32M112 170h31" {...seam} />
    <circle cx="100" cy="29" r="2.6" fill={INK} fillOpacity="0.6" />
    <path d="M78 20v17M122 20v17" stroke={colour} strokeWidth="5" />
    <path d="M75 20v17h6V20M119 20v17h6V20" {...seam} />
  </>
);

const saree: Illustration = (colour) => (
  <>
    {groundShadow(172, 150)}
    <path
      d="M34 118h132v44c0 5-4 8-8 8H42c-4 0-8-3-8-8Z"
      fill={colour}
      {...outline}
    />
    <path d="M30 78h140v44H30Z" fill={colour} {...outline} />
    <path
      d="M36 42h128c4 0 7 3 7 7v32H29V49c0-4 3-7 7-7Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M30 110h140v12H30ZM34 158h132v5c0 4-3 7-7 7H41c-4 0-7-3-7-7Z"
      {...shade}
    />
    <path d="M118 42h32v128h-32Z" fill="#d9a63a" {...outline} />
    <path
      d="M124 42v128M144 42v128"
      stroke="#8a5f12"
      strokeOpacity="0.7"
      strokeWidth="1.5"
    />
    {[54, 72, 90, 108, 126, 144, 160].map((y) => (
      <path
        key={y}
        d={`m134 ${y - 6} 6 6-6 6-6-6Z`}
        fill="#8a5f12"
        fillOpacity="0.75"
      />
    ))}
    {[50, 74, 98].map((x) =>
      [60, 98, 138].map((y) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#e9c46a" />
      )),
    )}
  </>
);

const top: Illustration = (colour) => (
  <>
    <path
      d="M74 40 46 54 28 94l28 12 6-10-4 74c28 8 56 8 84 0l-4-74 6 10 28-12-18-40-28-14-26 34Z"
      fill={colour}
      {...outline}
    />
    <path
      d="m62 96-4 74 18 4c-8-26-12-52-14-78Zm76 0 4 74-14 4c6-26 9-52 10-78Z"
      {...shade}
    />
    <path d="m74 40 26 34 26-34" {...seam} strokeWidth="4" />
    <path
      d="M84 172c-4-18-4-34-2-50M116 172c4-18 4-34 2-50M100 174v-44"
      {...seam}
      strokeOpacity="0.2"
    />
  </>
);

const sneakers: Illustration = (colour) => (
  <>
    {groundShadow(152, 168)}
    <path
      d="M26 78c10 6 22 6 32-4l8-12c4-4 10-4 13 0l30 32c18 10 38 12 54 18 10 4 14 12 13 22H24c-4-20-2-40 2-56Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M26 78c-4 16-6 36-2 56h28c-6-22-8-40-4-54-8 4-16 2-22-2Z"
      {...shade}
    />
    <path d="M140 105c-6 8-8 18-6 29h42c1-10-3-18-13-22Z" {...shine} />
    <path d="M140 105c-6 8-8 18-6 29" {...seam} />
    <path
      d="M22 132h155c3 10-2 18-12 18H32c-8 0-12-8-10-18Z"
      fill="#ffffff"
      {...outline}
    />
    <path d="M22 140h156" stroke="#0a0a0a" strokeWidth="3" />
    <path
      d="m74 78 14-8M84 88l14-8M94 98l14-8M104 106l12-9"
      stroke="#ffffff"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="m74 78 14-8M84 88l14-8M94 98l14-8M104 106l12-9"
      {...seam}
      strokeOpacity="0.5"
    />
  </>
);

const slipOns: Illustration = (colour) => (
  <>
    {groundShadow(152, 168)}
    <path
      d="M24 84c12-10 30-12 46-6l26 10c26 8 52 10 70 22 10 7 14 16 12 26H22c-4-18-4-38 2-52Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M24 84c14 8 44 8 60-1l-14-5c-16-6-34-4-46 6Z"
      fill={INK}
      fillOpacity="0.55"
    />
    <path
      d="M22 136c-4-18-4-38 2-52 6 4 10 5 16 6-4 14-4 30 0 46Z"
      {...shade}
    />
    {[0, 1, 2, 3, 4].map((row) => (
      <path
        key={row}
        d={`M${88 - row * 4} ${96 + row * 8}c24 4 50 6 ${76 + row * 6} ${16 - row * 1.5}`}
        {...seam}
        strokeOpacity="0.2"
      />
    ))}
    <path
      d="M18 134h161c2 12-5 17-16 17H34c-10 0-16-6-16-17Z"
      fill="#ffffff"
      {...outline}
    />
    <path
      d="M40 142h20m12 0h20m12 0h20m12 0h20"
      {...seam}
      strokeOpacity="0.25"
    />
  </>
);

/** One sandal seen from above. The straps are drawn on top. */
function sandalSole(colour: string): ReactNode {
  return (
    <>
      <path
        d="M52 20c22-2 32 20 30 50-1 18-8 26-6 44 2 20 6 32 2 48-3 14-12 18-22 18s-20-6-22-20c-3-18 4-34 2-54C34 84 24 78 24 54c0-20 12-33 28-34Z"
        fill="#6b4423"
        {...outline}
      />
      <path
        d="M52 27c17-1 25 17 23 43-1 17-8 26-6 44 2 20 6 32 2 47-2 9-8 12-15 12s-14-4-15-14c-3-18 4-34 2-54-2-20-12-28-12-50 0-17 9-27 21-28Z"
        fill={colour}
      />
    </>
  );
}

const kolhapuris: Illustration = (colour) => {
  const sandal = (
    <>
      {sandalSole(colour)}
      <path
        d="M26 74c14-12 36-12 54 0l-1 16c-18-10-36-10-49 0Z"
        fill="#8a5a2b"
        {...outline}
      />
      <path
        d="M28 81c16-9 34-9 51 0"
        stroke="#e9c46a"
        strokeWidth="2.5"
        strokeDasharray="4 3"
        fill="none"
      />
      <path
        d="M42 28c2 12 12 12 16 1l5 3c-5 16-23 16-27-1Z"
        fill="#8a5a2b"
        {...outline}
      />
      <path d="M50 38v36" stroke="#8a5a2b" strokeWidth="7" />
    </>
  );
  return (
    <>
      <g transform="translate(-4 0)">{sandal}</g>
      <g transform="translate(204 0) scale(-1 1)">{sandal}</g>
    </>
  );
};

const trailSandals: Illustration = (colour) => {
  const sandal = (
    <>
      {sandalSole('#6f757d')}
      <path
        d="M25 42c18-6 38-4 56 4v16c-18-8-38-10-56-4Z"
        fill={colour}
        {...outline}
      />
      <path
        d="M26 72c18-4 36-2 54 6l-4 15c-14-8-28-10-42-7Z"
        fill={colour}
        {...outline}
      />
      <path
        d="M34 130c14-6 28-6 44 0v15c-14-6-30-6-44 0Z"
        fill={colour}
        {...outline}
      />
      <path
        d="M46 40h14v17H46ZM46 73h14v13H46ZM48 127h14v13H48Z"
        fill="#a8c8ff"
        {...outline}
      />
    </>
  );
  return (
    <>
      <g transform="translate(-4 0)">{sandal}</g>
      <g transform="translate(204 0) scale(-1 1)">{sandal}</g>
    </>
  );
};

const kadhai: Illustration = () => (
  <>
    {groundShadow(156, 120)}
    <path
      d="M34 82c-20-6-28 18-8 26l14 4M166 82c20-6 28 18 8 26l-14 4"
      fill="none"
      stroke="#2b2f36"
      strokeWidth="8"
      strokeLinecap="round"
    />
    <path
      d="M28 84h144c-2 46-32 72-72 72S30 130 28 84Z"
      fill="#343940"
      {...outline}
    />
    <ellipse cx="100" cy="84" rx="72" ry="19" fill="#4a5058" {...outline} />
    <ellipse cx="100" cy="87" rx="61" ry="14" fill="#1f2328" />
    <path d="M44 108c6 20 18 32 32 38-14-14-20-26-22-38Z" {...shine} />
  </>
);

const saucepan: Illustration = () => (
  <>
    {groundShadow(160, 120)}
    <path d="M136 92h54c6 0 6 12 0 12h-54Z" fill="#2b2f36" {...outline} />
    <path
      d="M28 78h112v66c0 9-7 15-16 15H44c-9 0-16-6-16-15Z"
      fill="#cfd5db"
      {...outline}
    />
    <path
      d="M40 80h14v78H46c-4 0-6-4-6-8Zm70 0h8v78h-8Z"
      fill="#ffffff"
      fillOpacity="0.7"
    />
    <path d="M126 80h14v64c0 9-7 15-14 15Z" {...shade} />
    <path
      d="M24 78c4-20 30-30 60-30s56 10 60 30Z"
      fill="#e4e8ec"
      {...outline}
    />
    <path d="M24 74h120v8H24Z" fill="#aeb6bf" {...outline} />
    <path d="M74 48v-8h20v8" fill="#2b2f36" />
    <rect x="68" y="32" width="32" height="10" rx="5" fill="#2b2f36" />
  </>
);

const tawa: Illustration = () => (
  <>
    {groundShadow(164, 130)}
    <path d="m140 122 40 34c6 6-2 14-8 9l-40-32Z" fill="#6b4423" {...outline} />
    <circle cx="88" cy="94" r="68" fill="#343940" {...outline} />
    <circle cx="88" cy="92" r="60" fill="#24282e" />
    <circle cx="88" cy="92" r="42" fill="#e8c07d" {...outline} />
    {[
      [70, 78, 6],
      [96, 70, 4],
      [108, 92, 7],
      [84, 98, 4],
      [72, 112, 5],
      [100, 116, 5],
    ].map(([x, y, radius]) => (
      <circle
        key={`${x}-${y}`}
        cx={x}
        cy={y}
        r={radius}
        fill="#a8682a"
        fillOpacity="0.6"
      />
    ))}
  </>
);

const bedsheets: Illustration = (colour) => (
  <>
    {groundShadow(170, 160)}
    {[132, 98, 64].map((y) => (
      <g key={y}>
        <path
          d={`M30 ${y}h132c14 0 14 34 0 34H30c-8 0-8-34 0-34Z`}
          fill={colour}
          {...outline}
        />
        <path
          d={`M30 ${y + 17}h138M34 ${y + 26}h132M34 ${y + 9}h132`}
          {...seam}
          strokeOpacity="0.2"
        />
        <path
          d={`M30 ${y + 24}h136c-1 6-4 10-7 10H30c-3 0-5-4-6-10Z`}
          {...shade}
        />
      </g>
    ))}
    <path d="M88 36h26v132H88Z" fill="#f54e16" fillOpacity="0.9" />
    <path
      d="M36 64c0-18 10-30 26-30h78c16 0 26 12 26 30Z"
      fill={colour}
      {...outline}
    />
    <path d="M88 34h26v30H88Z" fill="#f54e16" fillOpacity="0.9" />
  </>
);

const quilt: Illustration = (colour) => (
  <>
    {groundShadow(172, 160)}
    <path
      d="M30 44c0-8 6-12 14-12h112c8 0 14 4 14 12v112c0 8-6 14-14 14H44c-8 0-14-6-14-14Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M30 78 76 32M30 124l92-92M30 168 168 34M76 170l94-92M122 170l48-46M30 124l46 46M30 78l92 92M34 36l134 132M76 32l94 92M122 32l48 46"
      stroke="#ffffff"
      strokeOpacity="0.55"
      strokeWidth="2"
    />
    {[55, 100, 145].map((x) =>
      [55, 100, 145].map((y) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="7" fill="#ffffff" fillOpacity="0.85" />
          <circle cx={x} cy={y} r="3" fill="#ff7f52" />
        </g>
      )),
    )}
    <path
      d="M170 120v36c0 8-6 14-14 14h-50c40-4 56-20 64-50Z"
      fill="#ffe5da"
      {...outline}
    />
  </>
);

const pillows: Illustration = () => (
  <>
    {groundShadow(164, 160)}
    <path
      d="M44 42c30 6 84 6 118 0 10-2 14 8 10 18-6 14-6 30 0 44 4 10 0 18-10 16-34-6-88-6-118 0-10 2-14-6-10-16 6-14 6-30 0-44-4-10 0-20 10-18Z"
      fill="#dfe5ec"
      {...outline}
    />
    <path
      d="M32 84c30 6 90 6 122 0 12-2 16 8 12 18-6 14-6 30 0 44 4 10 0 18-12 16-32-6-92-6-122 0-10 2-14-6-10-16 6-14 6-30 0-44-4-10 0-20 10-18Z"
      fill="#ffffff"
      {...outline}
    />
    <path
      d="M36 92c20 14 34 16 48 14M150 92c-14 12-26 14-38 13M40 152c14-10 24-12 34-12M148 152c-12-8-20-10-30-10"
      {...seam}
      strokeOpacity="0.22"
    />
  </>
);

const headphones: Illustration = (colour) => (
  <>
    {groundShadow(178, 110)}
    <path
      d="M40 116V98c0-36 26-62 60-62s60 26 60 62v18"
      fill="none"
      stroke={INK}
      strokeOpacity="0.35"
      strokeWidth="17"
    />
    <path
      d="M40 116V98c0-36 26-62 60-62s60 26 60 62v18"
      fill="none"
      stroke={colour}
      strokeWidth="14"
    />
    <path
      d="M62 56c10-10 22-16 38-16s28 6 38 16"
      fill="none"
      stroke="#ffffff"
      strokeOpacity="0.35"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <rect
      x="24"
      y="102"
      width="40"
      height="66"
      rx="18"
      fill={colour}
      {...outline}
    />
    <rect
      x="136"
      y="102"
      width="40"
      height="66"
      rx="18"
      fill={colour}
      {...outline}
    />
    <rect
      x="56"
      y="106"
      width="15"
      height="58"
      rx="7"
      fill="#565a61"
      {...outline}
    />
    <rect
      x="129"
      y="106"
      width="15"
      height="58"
      rx="7"
      fill="#565a61"
      {...outline}
    />
    <path d="M32 118c0-6 4-9 8-9v52c-4 0-8-4-8-9Z" {...shine} />
  </>
);

const earbuds: Illustration = (colour) => (
  <>
    {groundShadow(174, 130)}
    <path
      d="M36 112h128v34c0 16-12 26-28 26H64c-16 0-28-10-28-26Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M36 112c0-28 10-44 28-44h72c18 0 28 16 28 44Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M46 108c2-20 8-30 20-30h68c12 0 18 10 20 30Z"
      fill={INK}
      fillOpacity="0.35"
    />
    <ellipse cx="100" cy="114" rx="60" ry="9" fill="#565a61" />
    <circle cx="100" cy="142" r="3.5" fill="#a8c8ff" />
    {[72, 128].map((x) => (
      <g key={x}>
        <rect
          x={x - 6}
          y="52"
          width="12"
          height="46"
          rx="6"
          fill={colour}
          {...outline}
        />
        <circle cx={x} cy="50" r="17" fill={colour} {...outline} />
        <circle cx={x} cy="50" r="8" {...shade} />
        <circle cx={x - 5} cy="43" r="4" {...shine} />
      </g>
    ))}
  </>
);

const speaker: Illustration = (colour) => (
  <>
    {groundShadow(158, 164)}
    <rect
      x="16"
      y="58"
      width="168"
      height="96"
      rx="46"
      fill={colour}
      {...outline}
    />
    <rect x="42" y="68" width="116" height="76" rx="32" {...shade} />
    {[82, 95, 108, 121, 134].map((y) =>
      [58, 72, 86, 100, 114, 128, 142].map((x) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y - 2}
          r="2.6"
          fill={INK}
          fillOpacity="0.4"
        />
      )),
    )}
    <ellipse cx="29" cy="106" rx="8" ry="30" fill={INK} fillOpacity="0.35" />
    <ellipse cx="171" cy="106" rx="8" ry="30" fill={INK} fillOpacity="0.35" />
    <path
      d="M56 58c8-28 80-28 88 0"
      fill="none"
      stroke={INK}
      strokeOpacity="0.7"
      strokeWidth="7"
    />
    <path
      d="M52 64h96"
      stroke="#ffffff"
      strokeOpacity="0.4"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </>
);

const charger: Illustration = () => (
  <>
    {groundShadow(172, 110)}
    <path d="M78 24h9v34h-9ZM113 24h9v34h-9Z" fill="#c9a24a" {...outline} />
    <rect
      x="48"
      y="54"
      width="104"
      height="114"
      rx="18"
      fill="#ffffff"
      {...outline}
    />
    <path
      d="M132 54h2c10 0 18 8 18 18v78c0 10-8 18-18 18h-10c6-34 8-78 8-114Z"
      {...shade}
    />
    <rect x="80" y="82" width="40" height="13" rx="6.5" fill="#343940" />
    <rect x="80" y="104" width="40" height="13" rx="6.5" fill="#343940" />
    <rect x="80" y="127" width="40" height="17" rx="2" fill="#343940" />
    <rect x="86" y="131" width="28" height="6" fill="#a8c8ff" />
    <circle cx="100" cy="68" r="3" fill="#5b8def" />
  </>
);

const cable: Illustration = () => (
  <>
    <path
      d="M52 62c-34 40-10 96 46 96s80-52 46-84-92-8-84 34 62 40 72 8-20-42-38-26"
      fill="none"
      stroke="#343940"
      strokeWidth="10"
      strokeLinecap="round"
    />
    <path
      d="M52 62c-34 40-10 96 46 96s80-52 46-84-92-8-84 34 62 40 72 8-20-42-38-26"
      fill="none"
      stroke="#94a3b8"
      strokeWidth="3"
      strokeDasharray="4 5"
    />
    <g transform="rotate(38 52 62)">
      <rect
        x="43"
        y="24"
        width="19"
        height="38"
        rx="5"
        fill="#565a61"
        {...outline}
      />
      <rect
        x="46"
        y="9"
        width="13"
        height="17"
        rx="4"
        fill="#cfd5db"
        {...outline}
      />
    </g>
    <g transform="rotate(-48 96 92)">
      <rect
        x="87"
        y="58"
        width="19"
        height="34"
        rx="5"
        fill="#565a61"
        {...outline}
      />
      <rect
        x="90"
        y="44"
        width="13"
        height="16"
        rx="4"
        fill="#cfd5db"
        {...outline}
      />
    </g>
  </>
);

const laptopStand: Illustration = (colour) => (
  <>
    {groundShadow(170, 160)}
    <path d="m44 42 104-14 12 74-104 16Z" fill="#343940" {...outline} />
    <path d="m51 48 91-12 10 60-91 14Z" fill="#5b8def" />
    <path d="m51 48 91-12 3 17-90 40Z" {...shine} />
    <path d="m40 124 130-22 6 10-132 24Z" fill="#cfd5db" {...outline} />
    <path
      d="M62 132 40 164h18l22-36ZM150 116l-14 46h18l12-49Z"
      fill={colour}
      {...outline}
    />
    <path
      d="M32 160h138c4 0 6 10 0 10H32c-6 0-6-10 0-10Z"
      fill={colour}
      {...outline}
    />
  </>
);

const ILLUSTRATIONS: Record<string, Illustration> = {
  'linen-blend-casual-shirt': shirt,
  'handloom-cotton-kurta': kurta,
  'stretch-cotton-chinos': chinos,
  'block-print-a-line-kurta': printedKurta,
  'chanderi-silk-cotton-saree': saree,
  'relaxed-rayon-top': top,
  'everyday-canvas-sneakers': sneakers,
  'knit-slip-on-shoes': slipOns,
  'leather-kolhapuri-sandals': kolhapuris,
  'trail-strap-sandals': trailSandals,
  'pre-seasoned-cast-iron-kadhai': kadhai,
  'triply-stainless-steel-saucepan': saucepan,
  'cast-iron-dosa-tawa': tawa,
  'cotton-percale-bedsheet-set': bedsheets,
  'jaipuri-reversible-cotton-quilt': quilt,
  'microfibre-pillow-pair': pillows,
  'wireless-noise-cancelling-headphones': headphones,
  'true-wireless-earbuds': earbuds,
  'portable-bluetooth-speaker': speaker,
  '65w-gan-wall-charger': charger,
  'braided-usb-c-cable': cable,
  'adjustable-laptop-stand': laptopStand,
};

/** The drawing for this product, or null when there is none. */
export function drawProduct(
  productSlug: string,
  colour: string,
): ReactNode | null {
  const draw = Object.hasOwn(ILLUSTRATIONS, productSlug)
    ? ILLUSTRATIONS[productSlug]
    : undefined;
  return draw === undefined ? null : draw(colour);
}
