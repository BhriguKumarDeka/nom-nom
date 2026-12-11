export function NomNomMascot({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="8"
        y="8"
        width="112"
        height="112"
        rx="28"
        fill="#FFE49A"
        stroke="#493C35"
        strokeWidth="5"
      />
      <circle
        cx="86"
        cy="40"
        r="14"
        fill="#F28B72"
        stroke="#493C35"
        strokeWidth="4"
      />
      <path
        d="M84 27C84 23 89 21 91 24C88 26 87 28 86 29"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse
        cx="45"
        cy="39"
        rx="13"
        ry="17"
        transform="rotate(-14 45 39)"
        fill="#B9D4AE"
        stroke="#493C35"
        strokeWidth="4"
      />
      <path
        d="M44 27L47 45"
        stroke="#493C35"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M27 50C27 46.6863 29.6863 44 33 44H95C98.3137 44 101 46.6863 101 50L96 96C95.3 101.8 90.4 106 84.5 106H43.5C37.6 106 32.7 101.8 32 96L27 50Z"
        fill="#FFFCF7"
        stroke="#493C35"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path
        d="M48 44V37C48 28.7157 54.7157 22 63 22H65C73.2843 22 80 28.7157 80 37V44"
        stroke="#493C35"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="51" cy="70" r="4" fill="#493C35" />
      <circle cx="77" cy="70" r="4" fill="#493C35" />
      <ellipse cx="43.5" cy="76" rx="4.5" ry="2.8" fill="#F28B72" fillOpacity="0.65" />
      <ellipse cx="84.5" cy="76" rx="4.5" ry="2.8" fill="#F28B72" fillOpacity="0.65" />
      <path
        d="M56 76C58.5 81 69.5 81 72 76"
        stroke="#493C35"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EmptyBasketIllustration({
  className = 'w-28 h-28',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="80" cy="122" rx="48" ry="8" fill="#EFE6DA" />
      {/* Little floating sparkles */}
      <path
        d="M34 42L36.5 47.5L42 50L36.5 52.5L34 58L31.5 52.5L26 50L31.5 47.5L34 42Z"
        fill="#FFE49A"
        stroke="#493C35"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="126" cy="46" r="5" fill="#D8CCF2" stroke="#493C35" strokeWidth="2" />
      {/* Basket handle */}
      <path
        d="M54 58C54 40 65 30 80 30C95 30 106 40 106 58"
        stroke="#493C35"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      {/* Basket body */}
      <path
        d="M36 60C36 56.6863 38.6863 54 42 54H118C121.314 54 124 56.6863 124 60L116 106C115.1 111.2 110.6 115 105.3 115H54.7C49.4 115 44.9 111.2 44 106L36 60Z"
        fill="#FFFCF7"
        stroke="#493C35"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Rim */}
      <rect
        x="32"
        y="50"
        width="96"
        height="13"
        rx="6.5"
        fill="#FFE49A"
        stroke="#493C35"
        strokeWidth="3.5"
      />
      {/* Cute face */}
      <circle cx="67" cy="83" r="3.5" fill="#493C35" />
      <circle cx="93" cy="83" r="3.5" fill="#493C35" />
      <ellipse cx="60" cy="89" rx="4.5" ry="2.5" fill="#F28B72" fillOpacity="0.6" />
      <ellipse cx="100" cy="89" rx="4.5" ry="2.5" fill="#F28B72" fillOpacity="0.6" />
      <path
        d="M73 89C75.5 93.5 84.5 93.5 87 89"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AllDoneIllustration({
  className = 'w-28 h-28',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 160 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <ellipse cx="80" cy="122" rx="48" ry="8" fill="#EFE6DA" />
      <circle
        cx="80"
        cy="66"
        r="40"
        fill="#E9F2E4"
        stroke="#B9D4AE"
        strokeWidth="3"
      />
      <path
        d="M52 64L59 38C60.5 33 65 30 70 30H90C95 30 99.5 33 101 38L108 64"
        stroke="#493C35"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect
        x="43"
        y="54"
        width="74"
        height="56"
        rx="16"
        fill="#FFFCF7"
        stroke="#493C35"
        strokeWidth="4"
      />
      {/* Happy closed eyes */}
      <path
        d="M61 77C63 73.5 68 73.5 70 77"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M90 77C92 73.5 97 73.5 99 77"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <ellipse cx="58" cy="84" rx="4.5" ry="2.5" fill="#F28B72" fillOpacity="0.6" />
      <ellipse cx="102" cy="84" rx="4.5" ry="2.5" fill="#F28B72" fillOpacity="0.6" />
      <path
        d="M72 86C75 91.5 85 91.5 88 86"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Checkmark badge */}
      <circle
        cx="115"
        cy="42"
        r="15"
        fill="#B9D4AE"
        stroke="#493C35"
        strokeWidth="3.5"
      />
      <path
        d="M108 42.5L113 47.5L122 37.5"
        stroke="#493C35"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
