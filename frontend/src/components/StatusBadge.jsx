const STATUS_STYLES = {
  packed: "bg-[#efe6da] text-[#3a2114] border-[#d9cbb8]",
  shipped: "bg-amber-50 text-amber-800 border-amber-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  returned: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        STATUS_STYLES[status] || STATUS_STYLES.packed
      }`}
    >
      {status}
    </span>
  );
}
