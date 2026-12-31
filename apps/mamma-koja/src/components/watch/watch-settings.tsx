import type { Watch } from "@/lib/api/watch-types";
import { ConnectWatchForm } from "./connect-watch-form";
import { ConnectedWatch } from "./connected-watch";

export function WatchSettings({ watches }: { watches: Watch[] }) {
  return (
    <div className="space-y-4">
      {watches.length > 0 && (
        <ul
          aria-label="연결된 워치"
          className="divide-y divide-line rounded-3xl bg-surface shadow-card"
        >
          {watches.map((watch) => (
            <ConnectedWatch key={watch.id} watch={watch} />
          ))}
        </ul>
      )}
      <ConnectWatchForm />
    </div>
  );
}
