import { ImageResponse } from "next/og";

export const alt = "Vibe2Value: find creators who fit your brand and sell";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0c1110", color: "#e8efec", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 36 }}>
          <div style={{ width: 40, height: 40, borderRadius: 20, background: "#7c82f5" }} />
          <div style={{ width: 40, height: 40, borderRadius: 20, background: "#1fa574", marginLeft: -14, marginRight: 20 }} />
          Vibe2Value
        </div>
        <div style={{ display: "flex", fontSize: 92, lineHeight: 1.05, letterSpacing: -3, maxWidth: 950 }}>
          Describe the creator. See who sells.
        </div>
        <div style={{ display: "flex", height: 16 }}>
          <div style={{ width: "40%", background: "#7c82f5", borderRadius: 8, marginRight: 6 }} />
          <div style={{ width: "60%", background: "#1fa574", borderRadius: 8 }} />
        </div>
      </div>
    ),
    size,
  );
}
