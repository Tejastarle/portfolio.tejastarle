import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Share card, generated at build time. Satori needs `display: flex` on any
 * element with more than one child.
 */
export default async function Image() {
  const rings = [520, 400, 290];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          padding: "76px 84px",
          background:
            "radial-gradient(circle at 80% 45%, rgba(233,190,108,0.22), transparent 38%), radial-gradient(circle at 88% 70%, rgba(194,65,106,0.3), transparent 40%), linear-gradient(135deg, #0a0710 0%, #160d1c 60%, #0a0710 100%)",
        }}
      >
        {rings.map((d, i) => (
          <div
            key={d}
            style={{
              position: "absolute",
              right: 120 - d / 2 + 140,
              top: 315 - d / 2,
              width: d,
              height: d,
              borderRadius: d,
              border: `${i === 1 ? 2 : 1}px solid rgba(233,190,108,${0.18 + i * 0.1})`,
              display: "flex",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            right: 200,
            top: 255,
            width: 120,
            height: 120,
            borderRadius: 120,
            background: "radial-gradient(circle, rgba(255,226,170,0.95), rgba(233,190,108,0.4) 40%, transparent 70%)",
            display: "flex",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#a59bb2" }}>
            <div style={{ display: "flex", width: 12, height: 12, borderRadius: 12, background: "#35d6b0" }} />
            Open to backend and AI roles, Nashik, India
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: 30, fontSize: 132, fontWeight: 700, lineHeight: 0.95, letterSpacing: -5 }}>
            <div style={{ display: "flex", color: "#f5efe6" }}>Tejas Tarle</div>
          </div>

          <div style={{ display: "flex", fontSize: 36, color: "#f5efe6", marginTop: 34 }}>
            Backend Developer
            <span style={{ color: "#c2416a", margin: "0 16px" }}>/</span>
            <span style={{ color: "#e9be6c" }}>Java, Spring Boot, Node.js, AI agents</span>
          </div>

          <div style={{ display: "flex", gap: 40, marginTop: 40, fontSize: 24, color: "#a59bb2" }}>
            <div style={{ display: "flex" }}>2+ years</div>
            <div style={{ display: "flex" }}>15+ client projects</div>
            <div style={{ display: "flex" }}>95% on-time</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
