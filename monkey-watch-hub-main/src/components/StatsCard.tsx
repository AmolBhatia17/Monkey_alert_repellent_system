interface Props {
  label: string;
  value: string | number;
  icon: string;
  accent?: "primary" | "warning" | "danger";
}

const accentMap = {
  primary: "border-primary/30 bg-primary/5",
  warning: "border-warning/30 bg-warning/5",
  danger: "border-danger/30 bg-danger/5",
};

const StatsCard = ({ label, value, icon, accent = "primary" }: Props) => (
  <div className={`rounded-xl border p-5 ${accentMap[accent]}`}>
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <span className="text-2xl">{icon}</span>
    </div>
    <p className="mt-2 font-display text-3xl font-bold text-foreground">{value}</p>
  </div>
);

export default StatsCard;
