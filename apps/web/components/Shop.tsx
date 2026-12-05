import type { ReactNode } from "react";
import type { ShopKind } from "@/lib/samples";

const icons: Record<ShopKind, ReactNode> = {
  dental: (
    <path d="M7 3C4.2 3 2.5 5 2.5 8c0 4 2 5 2.5 9 .3 2.5.8 4 2 4 2 0 1.5-6 5-6s3 6 5 6c1.2 0 1.7-1.5 2-4 .5-4 2.5-5 2.5-9 0-3-1.7-5-4.5-5-2 0-3 1-5 1S9 3 7 3z" />
  ),
  vet: (
    <g fill="currentColor" stroke="none">
      <ellipse cx="4.5" cy="11" rx="2.2" ry="3" />
      <ellipse cx="9" cy="6" rx="2.2" ry="3" />
      <ellipse cx="15" cy="6" rx="2.2" ry="3" />
      <ellipse cx="19.5" cy="11" rx="2.2" ry="3" />
      <path d="M12 11c3 0 6 4 6 7 0 2-1.5 3-3 3s-2-.7-3-.7-1.5.7-3 .7-3-1-3-3c0-3 3-7 6-7z" />
    </g>
  ),
  law: <path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z" />,
  cafe: <path d="M4 8h12v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 2v3M12 2v3" />,
  shop: <path d="M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4" />,
  salon: (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M20 4 8.6 15.4M14.5 14.5 20 20M8.6 8.6 12 12" />
    </>
  ),
};

const looks: Record<ShopKind, { wall: string; awning: string; roof: ReactNode }> = {
  dental: { wall: "#BFE6D8", awning: "#1F7A60", roof: <path d="M8 52 80 14l72 38z" fill="#1F7A60" /> },
  vet: { wall: "#E7E3DC", awning: "var(--shop-dark)", roof: <path d="M4 40h152v14H4z" fill="var(--shop-dark)" /> },
  law: { wall: "#2E9E7E", awning: "var(--shop-dark)", roof: <path d="M20 30h120v10h12v14H8V40h12z" fill="var(--shop-dark)" /> },
  cafe: { wall: "#5FD3B4", awning: "var(--shop-dark)", roof: <path d="M8 54V44a72 26 0 0 1 144 0v10z" fill="#1F7A60" /> },
  shop: { wall: "#DFF3EC", awning: "#2E9E7E", roof: <path d="M4 40h152v14H4z" fill="#5FD3B4" /> },
  salon: { wall: "#1F7A60", awning: "#5FD3B4", roof: <path d="M8 54V28h26v10h92V28h26v26z" fill="var(--shop-dark)" /> },
};

/** One storefront. Purely decorative; the label next to it carries the meaning. */
export function Shop({ kind }: { kind: ShopKind }) {
  const look = looks[kind];
  return (
    <svg className="shop" viewBox="0 0 160 200" aria-hidden="true">
      {look.roof}
      <rect x="12" y="52" width="136" height="148" fill={look.wall} />
      <circle cx="80" cy="79" r="20" fill="#fff" />
      <g
        transform="translate(68 67)"
        color="#12302B"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icons[kind]}
      </g>
      <rect className="shop-window" x="26" y="134" width="64" height="44" rx="3" />
      <path d="M58 134v44" stroke="#12302B" strokeOpacity=".25" strokeWidth="2" />
      <rect x="102" y="134" width="34" height="66" fill="#12302B" />
      <rect className="shop-door" x="102" y="134" width="34" height="66" fill="#fff" />
      <g className="shop-awning">
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M${10 + i * 28} 106h28v16a14 12 0 0 1-28 0z`}
            fill={i % 2 ? "#fff" : look.awning}
          />
        ))}
      </g>
    </svg>
  );
}

/** A row of storefronts, used as a picture. */
export function Street({ kinds }: { kinds: ShopKind[] }) {
  return (
    <div className="street" aria-hidden="true">
      {kinds.map((kind) => (
        <Shop key={kind} kind={kind} />
      ))}
    </div>
  );
}
