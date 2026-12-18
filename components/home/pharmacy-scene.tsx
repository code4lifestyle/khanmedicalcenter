export function PharmacyScene() {
  return (
    <div className="pharmacy-scene glass-panel relative h-52 overflow-hidden rounded-3xl" aria-hidden="true">
      <svg viewBox="0 0 360 200" className="h-full w-full">
        <circle className="pharmacy-ring" cx="180" cy="108" r="78" />
        <circle className="pharmacy-ring pharmacy-ring-inner" cx="180" cy="108" r="52" />

        <g className="pharmacy-pill pharmacy-pill-a">
          <rect x="38" y="46" width="54" height="22" rx="11" />
          <line x1="65" y1="46" x2="65" y2="68" />
        </g>
        <g className="pharmacy-pill pharmacy-pill-b">
          <rect x="268" y="38" width="48" height="20" rx="10" />
          <line x1="292" y1="38" x2="292" y2="58" />
        </g>
        <g className="pharmacy-pill pharmacy-pill-c">
          <circle cx="292" cy="132" r="11" />
          <path d="M286 132h12M292 126v12" />
        </g>

        <g className="pharmacy-mortar">
          <path d="M132 118h96l-12 42c-2 8-10 14-36 14s-34-6-36-14z" />
          <ellipse cx="180" cy="118" rx="48" ry="10" />
          <ellipse className="pharmacy-mortar-well" cx="180" cy="118" rx="30" ry="6" />
        </g>
        <g className="pharmacy-pestle">
          <rect x="196" y="42" width="14" height="78" rx="7" />
          <ellipse cx="203" cy="124" rx="16" ry="7" />
        </g>
        <circle className="pharmacy-drop" cx="180" cy="78" r="4" />
      </svg>
    </div>
  )
}
