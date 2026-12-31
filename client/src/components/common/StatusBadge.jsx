const labels = {
  pending: "Pending",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  active: "Active",
  completed: "Completed",
  not_started: "Not started",
  return_requested: "Return requested",
  returned: "Returned",
  under_inspection: "Under inspection",
  disputed: "Disputed",
  paid: "Paid",
  refunded: "Refunded",
  failed: "Failed",
  approved: "Approved",
  suspended: "Suspended",
  open: "Open",
  under_review: "Under review",
  resolved: "Resolved",
};

export default function StatusBadge({ status }) {
  const normalizedStatus = status?.replaceAll("_", "-") || "unknown";
  return <span className={`rl-status-badge rl-status-${normalizedStatus}`}>{labels[status] || status || "Unknown"}</span>;
}
