export const SESSION_SEED = Math.floor(Math.random() * 1000000);

export const pseudoRandom = (seed) => {
  const x = Math.sin((seed + SESSION_SEED) * 9999) * 10000;
  return x - Math.floor(x);
};

export const Logo = (
  <div className="logo-block">
    <div className="logo-content">
      <div className="logo-title">Mr.Хомс</div>
      <div className="logo-subtitle">карта — улика</div>
    </div>
    <div className="tracks-bg">
      <svg
        viewBox="0 0 220 140"
        xmlns="http://www.w3.org/2000/svg"
        fill="currentColor"
        preserveAspectRatio="none"
      >
        <g transform="scale(1)">
          <g transform="translate(20,110)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(50,108)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(80,100)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(110,85)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(140,60)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(170,30)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
          <g transform="translate(200,5)">
            <ellipse rx="6" ry="10"/>
            <circle cx="-4" cy="-10" r="2"/>
            <circle cx="0" cy="-12" r="2"/>
            <circle cx="4" cy="-10" r="2"/>
          </g>
        </g>
      </svg>
    </div>
  </div>
);

export const CardBack = () => (
  <svg width="60" height="90" viewBox="0 0 60 90">
    <defs>
      <pattern id="pattern" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#f8f5ef" />
        <path d="M0 16 L16 0" stroke="#d6cfc2" strokeWidth="1"/>
        <circle cx="8" cy="10" r="1.5" fill="#c8bfae" />
      </pattern>
    </defs>
    <rect x="0" y="0" width="80" height="120" rx="10" fill="url(#pattern)" stroke="#d6cfc2" strokeWidth="2" />
    <g transform="translate(30,45) scale(0.6)">
      <g transform="translate(-0.8,-0.8)" opacity="0.35" fill="#ffffff">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>
      </g>
      <g transform="translate(0.8,0.8)" opacity="0.25" fill="#b8ae98">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>
      </g>
      <g fill="#c8bfae" opacity="0.6">
        <ellipse cx="0" cy="5" rx="18" ry="20"/>
        <circle cx="-12" cy="-10" r="6"/>
        <circle cx="12" cy="-10" r="6"/>
        <circle cx="-6" cy="2" r="2.5" fill="#f8f5ef"/>
        <circle cx="6" cy="2" r="2.5" fill="#f8f5ef"/>
        <ellipse cx="0" cy="10" rx="2.5" ry="2"/>
        <g stroke="#c8bfae" strokeWidth="1.2" strokeLinecap="round">
          <line x1="-8" y1="10" x2="-16" y2="8"/>
          <line x1="-8" y1="12" x2="-16" y2="12"/>
          <line x1="8" y1="10" x2="16" y2="8"/>
          <line x1="8" y1="12" x2="16" y2="12"/>
        </g>
      </g>
    </g>
    <rect x="2" y="2" width="56" height="86" rx="7" fill="none" stroke="#d6cfc2" strokeWidth="1.5" />
    <rect x="5" y="5" width="50" height="80" rx="6" fill="none" stroke="#c8bfae" strokeWidth="1" />
    <g stroke="#c8bfae" strokeWidth="1" fill="none" strokeLinecap="round">
      <path d="M8 18 Q8 8 18 8" />
      <path d="M42 8 Q52 8 52 18" />
      <path d="M8 72 Q8 82 18 82" />
      <path d="M42 82 Q52 82 52 72" />
    </g>
  </svg>
);

export function WoodTexture() {
  return (
    <svg
      className="wood-bg"
      viewBox="0 0 1400 820"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7A4A28" />
          <stop offset="30%" stopColor="#5B341D" />
          <stop offset="65%" stopColor="#3F2415" />
          <stop offset="100%" stopColor="#28170E" />
        </linearGradient>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.18" numOctaves="3" seed="9" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <filter id="shadow">
          <feDropShadow dx="0" dy="16" stdDeviation="26" floodColor="black" floodOpacity="0.38" />
        </filter>
        <filter id="innerShadow">
          <feOffset dx="0" dy="2" />
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="arithmetic" k2="-1" k3="1" />
        </filter>
      </defs>
      <rect width="1400" height="820" fill="url(#wood)" />
      <rect width="1400" height="820" fill="url(#grain)" opacity="0.4" />
    </svg>
  );
}

export function TrashBinIcon({ size = 72, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <defs>
        <linearGradient id="metal-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F7FA" />
          <stop offset="18%" stopColor="#D9DEE5" />
          <stop offset="40%" stopColor="#AEB7C2" />
          <stop offset="65%" stopColor="#7B8794" />
          <stop offset="100%" stopColor="#4B5563" />
        </linearGradient>
        <linearGradient id="metal-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A8B2BD" />
          <stop offset="100%" stopColor="#5A6572" />
        </linearGradient>
        <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DADDE2" />
        </linearGradient>
        <filter id="shadow">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="black" floodOpacity="0.25" />
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <path d="M22 18 H50 L47 56 C46.7 59 44.7 61 42 61 H30 C27.3 61 25.3 59 25 56 Z" fill="url(#metal-body)" stroke="#4A5562" strokeWidth="2.4" strokeLinejoin="round" />
        <ellipse cx="36" cy="18" rx="14" ry="4" fill="#1E242B" opacity="0.32" />
        <path d="M22 18C26 20 46 20 50 18" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.6" strokeLinecap="round" />
        <path d="M29 24V54" stroke="url(#metal-dark)" strokeWidth="2" opacity="0.75" strokeLinecap="round" />
        <path d="M36 23V56" stroke="url(#metal-dark)" strokeWidth="2" opacity="0.75" strokeLinecap="round" />
        <path d="M43 24V54" stroke="url(#metal-dark)" strokeWidth="2" opacity="0.75" strokeLinecap="round" />
        <path d="M26 24C27 34 28 46 30 56" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.32" strokeLinecap="round" />
        <path d="M46 24C45 35 44 47 42 56" stroke="#2A3138" strokeWidth="1" opacity="0.24" strokeLinecap="round" />
        <path d="M30 10 L38 12 L41 18 L36 23 L29 21 L27 15 Z" fill="url(#paper)" stroke="#B6BEC7" strokeWidth="1" strokeLinejoin="round" />
        <path d="M34 13L36 16L33 18" stroke="#C8D0D8" strokeWidth="1" opacity="0.8" strokeLinecap="round" />
        <path d="M41 14 L47 16 L48 21 L43 24 L39 22 L38 18 Z" fill="url(#paper)" stroke="#B6BEC7" strokeWidth="1" strokeLinejoin="round" opacity="0.95" />
      </g>
    </svg>
  );
}
