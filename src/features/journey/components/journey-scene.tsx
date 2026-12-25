import { JOURNEY_LENGTH, LEVEL_ENDS } from "../lib/levels";

const HORIZON = 82;
const NEAREST = 240;
const MIDDLE = 670;

type Stone = { day: number; x: number; y: number; size: number };

/** One stone per day. The further along the path, the smaller and closer. */
const STONES: Stone[] = Array.from({ length: JOURNEY_LENGTH }, (_, index) => {
  const size = 1 / (1 + index * 0.062);
  const bend = Math.sin(index * 0.2 + 0.3) * 170 * size ** 0.6;
  return {
    day: index + 1,
    x: Math.round((MIDDLE + bend) * 10) / 10,
    y: Math.round((HORIZON + NEAREST * size) * 10) / 10,
    size,
  };
});

type JourneySceneProps = { day: number; className?: string };

/**
 * A stone path to the horizon, lit up to the given day, with a flag at every
 * checkpoint. It is an illustration with colours of its own, the same in both
 * themes. The text next to it says the same in words.
 */
export function JourneyScene({ day, className }: JourneySceneProps) {
  return (
    <svg
      viewBox="0 0 1200 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="journey-sky" x2="0" y2="1">
          <stop offset="0" stopColor="#d98a57" />
          <stop offset="0.4" stopColor="#f6cf9a" />
        </linearGradient>
        <linearGradient id="journey-ground" x2="0" y2="1">
          <stop offset="0" stopColor="#c06a40" />
          <stop offset="1" stopColor="#5a2a1a" />
        </linearGradient>
      </defs>

      <rect width="1200" height="320" fill="url(#journey-sky)" />
      <circle cx="640" cy="98" r="96" fill="#fbe3b8" opacity="0.45" />
      <circle cx="640" cy="98" r="58" fill="#fff3d6" />
      <path
        d="M0 84C140 30 290 40 420 92S620 124 700 100 930 28 1200 62V320H0Z"
        fill="#6f8f78"
      />
      <path
        d="M0 124C150 70 330 78 470 116S760 122 880 92 1090 60 1200 92V320H0Z"
        fill="#47695a"
      />
      <path
        d="M0 168C190 96 400 108 580 114S980 130 1200 128V320H0Z"
        fill="url(#journey-ground)"
      />
      <path d="M0 160C150 150 320 190 420 320H0Z" fill="#2f4c3e" />
      <path d="M1200 150C1060 156 920 214 868 320H1200Z" fill="#3b1f16" />

      {STONES.map(({ day: stoneDay, x, y, size }) => (
        <ellipse
          key={stoneDay}
          cx={x}
          cy={y}
          rx={17 * size}
          ry={7 * size}
          className={
            stoneDay <= day ? "fill-lime" : "fill-[#f3dcc2] opacity-45"
          }
        />
      ))}
      {/* Far flags first, so that nearer ones stand in front of them. */}
      {LEVEL_ENDS.toReversed().map((lastDay) => {
        const { x, y, size } = STONES[lastDay - 1];
        const scale = 0.35 + size;
        return (
          <g
            key={lastDay}
            transform={`translate(${x} ${y}) scale(${scale.toFixed(3)})`}
          >
            <path d="M0 0V-44" stroke="#fff7ea" strokeWidth="2.5" />
            <path
              d="M0 -44L26 -35L0 -26Z"
              className={lastDay <= day ? "fill-lime" : "fill-[#f3dcc2]"}
            />
          </g>
        );
      })}
    </svg>
  );
}
