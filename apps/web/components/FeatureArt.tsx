/** Small pictures for the "What you get" cards, in the same order as the list on the home page. */
export function FeatureArt({ index }: { index: number }) {
  const art = [
    <div className="fa-mail" key="mail">
      <span className="fa-from">New review from Sarah M.</span>
      <b>Approve</b>
    </div>,
    <div className="fa-block" key="block">
      <span>Glad your <s>root canal</s> went well</span>
      <b>Blocked</b>
    </div>,
    <div className="fa-tone" key="tone">
      <span>Formal</span>
      <span className="on">Warm</span>
      <span>Playful</span>
    </div>,
    <div className="fa-call" key="call">
      <span className="fa-stars">★★<em>★★★</em></span>
      <svg viewBox="0 0 24 24" width="44" height="44">
        <path
          d="M6.6 2.5 9.5 3l1.5 5-2.5 2a13 13 0 0 0 5.5 5.5l2-2.5 5 1.5.5 2.9a3 3 0 0 1-3 3.6C10 21 3 14 3 5.5a3 3 0 0 1 3.6-3z"
          fill="#12302B"
        />
      </svg>
    </div>,
    <div className="fa-old" key="old">
      <i />
      <i className="flag" />
      <i />
      <svg viewBox="0 0 48 48" width="52" height="52">
        <circle cx="20" cy="20" r="14" fill="#5FD3B4" fillOpacity=".3" stroke="#12302B" strokeWidth="4" />
        <path d="m31 31 12 12" stroke="#12302B" strokeWidth="6" strokeLinecap="round" />
      </svg>
    </div>,
    <div className="fa-live" key="live">
      <svg viewBox="0 0 48 48" width="44" height="44">
        <circle cx="24" cy="24" r="22" fill="#5FD3B4" />
        <path className="draw" pathLength="1" d="m14 25 7 7 13-15" fill="none" stroke="#12302B" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Live on Google</span>
    </div>,
  ];
  return (
    <div className="feature-art" aria-hidden="true">
      {art[index]}
    </div>
  );
}
