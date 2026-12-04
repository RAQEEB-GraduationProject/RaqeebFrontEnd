import { Clock3 } from "lucide-react";

import { Panel, WaitingBadge } from "./SummaryCard";

/*
  Overview › Recent Activity. Placeholder: there is no activity log endpoint in
  the backend, and the history is not assembled from other modules' records.
  Nothing is requested or shown as data until a dedicated Activity Log API
  exists.
*/
const RecentActivity = ({ className }) => (
  <Panel icon={Clock3} title="Recent Activity" className={className}>
    <div className="space-y-2">
      <WaitingBadge />
      <p className="text-sm font-medium text-ink">Waiting for Backend Implementation</p>
      <p className="text-xs text-muted-strong">
        Activity history will be available once the dedicated backend Activity Log API is
        implemented.
      </p>
    </div>
  </Panel>
);

export default RecentActivity;
