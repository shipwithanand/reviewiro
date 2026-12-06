import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Reviewiro: Reply warmly. Reveal nothing.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture shown when a reviewiro.com link is shared. */
const star = (
  <svg width="26" height="26" viewBox="0 0 24 24">
    <path fill="#b4790f" d="m12 2 2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" />
  </svg>
);

export default async function OpengraphImage() {
  const font = (file: string) => readFile(join(process.cwd(), "assets/fonts", file));
  const [regular, bold] = await Promise.all([font("Inter-Regular.otf"), font("Inter-Bold.otf")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#12302B", padding: 72, fontFamily: "Inter" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 64, height: 64, borderRadius: 16, background: "#2a5c51", display: "flex",
                alignItems: "center", justifyContent: "center", position: "relative",
              }}
            >
              <span style={{ color: "#fff", fontSize: 42, fontWeight: 700 }}>R</span>
              <div style={{ position: "absolute", right: 10, bottom: 12, width: 10, height: 10, borderRadius: 5, background: "#5FD3B4" }} />
            </div>
            <span style={{ color: "#fff", fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>reviewiro</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ color: "#fff", fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Reply warmly.</span>
            <span style={{ color: "#5FD3B4", fontSize: 76, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Reveal nothing.</span>
            <span style={{ color: "#cfe5dd", fontSize: 28, marginTop: 24, lineHeight: 1.35 }}>
              Privacy-safe replies to your Google reviews, approved with one tap.
            </span>
          </div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", width: 440, background: "#fff", borderRadius: 28, padding: 32, gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 22, background: "#5FD3B4", display: "flex", alignItems: "center", justifyContent: "center", color: "#12302B", fontSize: 22, fontWeight: 700 }}>S</div>
              <span style={{ fontSize: 24, fontWeight: 700, color: "#1B2421" }}>Sarah M.</span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 2 }}>{[0, 1, 2, 3, 4].map((i) => <div key={i} style={{ display: "flex" }}>{star}</div>)}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", background: "#f1faf7", borderRadius: 16, padding: 20 }}>
              <span style={{ fontSize: 18, fontWeight: 700, color: "#1F7A60" }}>Your reply</span>
              <span style={{ fontSize: 22, lineHeight: 1.4, color: "#1B2421", marginTop: 6 }}>
                Thank you for the kind words! Our team works hard to make everyone feel calm and comfortable.
              </span>
            </div>
            <div style={{ display: "flex", background: "#12302B", color: "#fff", borderRadius: 14, padding: "16px 0", justifyContent: "center", fontSize: 22, fontWeight: 700 }}>
              Approve and post
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
