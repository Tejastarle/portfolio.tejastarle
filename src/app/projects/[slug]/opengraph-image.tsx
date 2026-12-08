import { ImageResponse } from "next/og";
import { getProject } from "@/lib/data";
import { site } from "@/lib/site";

export const alt = `Project by ${site.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** A share card per project, so each case study previews with its own title. */
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProject(slug);

  const title = project?.title ?? "Project";
  const tagline = project?.tagline ?? "";
  const stack = project?.stack.slice(0, 5) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background:
            "radial-gradient(circle at 88% 12%, rgba(194,65,106,0.35), transparent 45%), linear-gradient(135deg, #0a0710 0%, #1c1224 55%, #130c18 100%)",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#e9be6c" }}>
          {site.name} — {site.jobTitle}
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 18 ? 84 : 108,
              fontWeight: 800,
              color: "#f5efe6",
              lineHeight: 1,
              letterSpacing: -4,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              lineHeight: 1.35,
              color: "#9a8fa8",
              marginTop: 28,
              maxWidth: 980,
            }}
          >
            {tagline.length > 150 ? `${tagline.slice(0, 147)}…` : tagline}
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
          {stack.map((s) => (
            <div
              key={s}
              style={{
                display: "flex",
                fontSize: 22,
                color: "#f5efe6",
                border: "1px solid #3a2a4a",
                borderRadius: 8,
                padding: "8px 16px",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
