import "@mamma-koja/ui/globals.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AutoRefresh } from "@/components/auto-refresh";
import { RecordSheetProvider } from "@/components/record/record-sheet";
import { TabBar } from "@/components/navigation/tab-bar";

const nanumSquareRound = localFont({
  src: [
    { path: "./fonts/NanumSquareRoundR.woff2", weight: "400" },
    { path: "./fonts/NanumSquareRoundB.woff2", weight: "700" },
    { path: "./fonts/NanumSquareRoundEB.woff2", weight: "800" }
  ],
  variable: "--font-nanum-square-round"
});

export const metadata: Metadata = {
  title: "맘마코자",
  description: "우리 아기의 수유, 수면, 기저귀 기록",
  appleWebApp: { capable: true, title: "맘마코자" }
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f4fc" },
    { media: "(prefers-color-scheme: dark)", color: "#11142a" }
  ]
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={nanumSquareRound.variable}>
      <body>
        <RecordSheetProvider>
          <div className="mx-auto min-h-dvh max-w-md pb-[calc(env(safe-area-inset-bottom)+6rem)]">
            {children}
          </div>
          <TabBar />
        </RecordSheetProvider>
        <AutoRefresh />
      </body>
    </html>
  );
}
