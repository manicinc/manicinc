'use client';

import React from 'react';

function buildSpiralPath(
  cx: number,
  cy: number,
  turns: number,
  samples: number,
  startRadius: number,
  maxRadius: number,
  phaseDeg: number
): string {
  const phaseRad = (phaseDeg * Math.PI) / 180;
  const maxTheta = turns * Math.PI * 2;
  const parts: string[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const theta = t * maxTheta;
    // Slight logarithmic easing so rings compress toward the center like a wormhole throat
    const radius = startRadius + (maxRadius - startRadius) * Math.pow(t, 1.18);
    const x = cx + radius * Math.cos(theta + phaseRad);
    const y = cy + radius * Math.sin(theta + phaseRad);
    parts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return parts.join(' ');
}

// Precomputed deterministic geometry (zero SSR hydration drift, zero per-frame JS work)
const OUTER_SPIRAL_A = buildSpiralPath(500, 420, 4.2, 140, 18, 490, 0);
const OUTER_SPIRAL_B = buildSpiralPath(500, 420, 4.2, 140, 18, 490, 180);
const INNER_SPIRAL_A = buildSpiralPath(500, 420, 3.6, 110, 12, 340, 60);
const INNER_SPIRAL_B = buildSpiralPath(500, 420, 3.6, 110, 12, 340, 240);

const DEPTH_RINGS = [38, 72, 118, 178, 252, 342, 448];

const RADIAL_RAYS = Array.from({ length: 12 }, (_, idx) => {
  const rad = ((idx * 30 + 15) * Math.PI) / 180;
  return {
    x1: (500 + 26 * Math.cos(rad)).toFixed(1),
    y1: (420 + 26 * Math.sin(rad)).toFixed(1),
    x2: (500 + 490 * Math.cos(rad)).toFixed(1),
    y2: (420 + 490 * Math.sin(rad)).toFixed(1),
  };
});

/**
 * Calm, GPU-composited wormhole / rabbit-hole spiral background overlay for the homepage hero.
 * Uses pure CSS transforms and radial edge masking so it blends subtly behind content
 * without noisy glitch bursts, floating text, or SVG filter rasterization.
 */
export default function RabbitHoleWormhole() {
  return (
    <div className="wormhole-overlay" aria-hidden="true">
      <svg
        className="wormhole-svg"
        viewBox="0 0 1000 840"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="wormholeCoreGlow" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stopColor="var(--wormhole-core)" stopOpacity="0.48" />
            <stop offset="32%" stopColor="var(--wormhole-mid)" stopOpacity="0.22" />
            <stop offset="72%" stopColor="var(--wormhole-outer)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--wormhole-outer)" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="wormholeSpiralPrimary" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--wormhole-a)" stopOpacity="0.8" />
            <stop offset="50%" stopColor="var(--wormhole-b)" stopOpacity="0.65" />
            <stop offset="100%" stopColor="var(--wormhole-c)" stopOpacity="0.75" />
          </linearGradient>

          <linearGradient id="wormholeSpiralSecondary" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--wormhole-c)" stopOpacity="0.7" />
            <stop offset="55%" stopColor="var(--wormhole-d)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--wormhole-a)" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Soft radial tunnel depth glow */}
        <circle cx="500" cy="420" r="470" fill="url(#wormholeCoreGlow)" />

        {/* Subtle vanishing perspective ribs */}
        <g className="wormhole-rays" stroke="var(--wormhole-ring)" strokeWidth="0.8" opacity="0.24">
          {RADIAL_RAYS.map((ray, i) => (
            <line key={i} x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
          ))}
        </g>

        {/* Receding concentric tunnel rings */}
        <g className="wormhole-rings" fill="none" stroke="var(--wormhole-ring)">
          {DEPTH_RINGS.map((r, i) => (
            <ellipse
              key={r}
              cx="500"
              cy="420"
              rx={r}
              ry={Number((r * 0.86).toFixed(1))}
              strokeWidth={i < 2 ? '0.9' : '1.15'}
              strokeDasharray={i % 2 === 1 ? '6 10' : undefined}
              opacity={Number((0.36 - i * 0.032).toFixed(2))}
            />
          ))}
        </g>

        {/* Outer slow clockwise wormhole spirals */}
        <g className="wormhole-spin-outer" fill="none" strokeLinecap="round">
          <path d={OUTER_SPIRAL_A} stroke="url(#wormholeSpiralPrimary)" strokeWidth="1.45" opacity="0.78" />
          <path d={OUTER_SPIRAL_B} stroke="url(#wormholeSpiralPrimary)" strokeWidth="1.15" opacity="0.52" />
        </g>

        {/* Inner counter-rotating spirals for tunnel parallax */}
        <g className="wormhole-spin-inner" fill="none" strokeLinecap="round">
          <path d={INNER_SPIRAL_A} stroke="url(#wormholeSpiralSecondary)" strokeWidth="1.2" opacity="0.66" />
          <path d={INNER_SPIRAL_B} stroke="url(#wormholeSpiralSecondary)" strokeWidth="0.95" opacity="0.44" />
        </g>

        {/* Subtle wormhole throat */}
        <circle cx="500" cy="420" r="16" fill="var(--wormhole-core)" opacity="0.28" />
      </svg>

      <style jsx>{`
        .wormhole-overlay {
          --wormhole-a: #5a6ec0;
          --wormhole-b: #284f44;
          --wormhole-c: #70334a;
          --wormhole-d: #61431f;
          --wormhole-ring: rgba(90, 110, 192, 0.45);
          --wormhole-core: rgba(97, 67, 31, 0.25);
          --wormhole-mid: rgba(40, 79, 68, 0.16);
          --wormhole-outer: rgba(90, 110, 192, 0);

          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
          opacity: 0.18;
          contain: layout paint style;
          -webkit-mask-image: radial-gradient(
            ellipse 76% 68% at 50% 42%,
            rgba(0, 0, 0, 0.96) 0%,
            rgba(0, 0, 0, 0.56) 52%,
            transparent 88%
          );
          mask-image: radial-gradient(
            ellipse 76% 68% at 50% 42%,
            rgba(0, 0, 0, 0.96) 0%,
            rgba(0, 0, 0, 0.56) 52%,
            transparent 88%
          );
        }

        :global(html.dark) .wormhole-overlay {
          --wormhole-a: #c8b6f0;
          --wormhole-b: #7de8c9;
          --wormhole-c: #e85a88;
          --wormhole-d: #f4c892;
          --wormhole-ring: rgba(200, 182, 240, 0.42);
          --wormhole-core: rgba(125, 232, 201, 0.26);
          --wormhole-mid: rgba(232, 90, 136, 0.18);
          --wormhole-outer: rgba(34, 24, 43, 0);
          opacity: 0.24;
        }

        .wormhole-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
        }

        .wormhole-spin-outer {
          transform-origin: 500px 420px;
          animation: wormholeRotateCW 105s linear infinite;
          will-change: transform;
        }

        .wormhole-spin-inner {
          transform-origin: 500px 420px;
          animation: wormholeRotateCCW 145s linear infinite;
          will-change: transform;
        }

        .wormhole-rings {
          transform-origin: 500px 420px;
          animation: wormholeBreath 24s ease-in-out infinite;
        }

        @keyframes wormholeRotateCW {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes wormholeRotateCCW {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }

        @keyframes wormholeBreath {
          0%, 100% {
            transform: scale(0.985);
          }
          50% {
            transform: scale(1.02);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .wormhole-spin-outer,
          .wormhole-spin-inner,
          .wormhole-rings {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
