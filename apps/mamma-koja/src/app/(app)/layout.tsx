import { AutoRefresh } from "@/components/auto-refresh";
import { TabBar } from "@/components/navigation/tab-bar";
import { RecordSheetProvider } from "@/components/record/record-sheet";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <RecordSheetProvider>
        <div className="mx-auto min-h-dvh max-w-md pb-[calc(env(safe-area-inset-bottom)+6rem)]">
          {children}
        </div>
        <TabBar />
      </RecordSheetProvider>
      <AutoRefresh />
    </>
  );
}
