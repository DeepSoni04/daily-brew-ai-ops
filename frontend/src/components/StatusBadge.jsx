const STATUS_CLASS = {
  packed: "badge-neutral",
  shipped: "badge-warn",
  delivered: "badge-ok",
  returned: "badge-danger",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_CLASS[status] || "badge-neutral"}`}>
      {status}
    </span>
  );
}

