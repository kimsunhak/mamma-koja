import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(170deg, #0f1436, #333c85)",
      }}
    >
      <svg width="140" height="140" viewBox="0 0 64 64" aria-hidden="true">
        <path
          d="M45 37.5A17 17 0 1 1 27.5 15a13.5 13.5 0 0 0 17.5 22.5Z"
          fill="#ffe9a8"
        />
        <circle cx="46" cy="17" r="2.5" fill="#fff" />
        <circle cx="52" cy="28" r="1.6" fill="#fff" />
      </svg>
    </div>,
    size,
  );
}
