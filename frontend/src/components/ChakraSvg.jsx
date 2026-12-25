const spokeAngles = Array.from({ length: 16 }, (_, index) => index * 22.5);

export default function ChakraSvg({ className = "", title }) {
  return (
    <svg
      aria-hidden={title ? undefined : "true"}
      aria-label={title}
      className={`chakra-svg ${className}`}
      fill="none"
      role={title ? "img" : undefined}
      viewBox="0 0 220 220"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g className="chakra-drawing" stroke="currentColor">
        <circle cx="110" cy="110" r="100" />
        <circle cx="110" cy="110" r="88" />
        <circle cx="110" cy="110" r="55" />
        <circle cx="110" cy="110" r="43" />
        <circle cx="110" cy="110" r="12" />
        {spokeAngles.map((angle) => (
          <line
            key={angle}
            x1="110"
            x2="110"
            y1="22"
            y2="65"
            transform={`rotate(${angle} 110 110)`}
          />
        ))}
        {spokeAngles.filter((_, index) => index % 2 === 0).map((angle) => (
          <circle
            key={`point-${angle}`}
            cx="110"
            cy="10"
            r="2"
            transform={`rotate(${angle} 110 110)`}
          />
        ))}
      </g>
    </svg>
  );
}
