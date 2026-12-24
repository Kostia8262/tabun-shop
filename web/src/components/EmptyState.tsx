import { Icon } from "./Icon";

/**
 * Порожній стан: кошик, обране, пошук без результатів, кабінет без замовлень.
 * actions — кнопки (зазвичай .btn.btn-primary + .btn.btn-secondary).
 */
export function EmptyState({
  icon, title, hint, actions, className = "",
}: { icon?: string; title: React.ReactNode; hint?: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col items-center px-4 py-16 text-center ${className}`}>
      {icon && <Icon name={icon} size={40} className="text-line-strong" />}
      <p className={`h4 ${icon ? "mt-4" : ""}`}>{title}</p>
      {hint && <p className="body-s mt-2 max-w-(--measure-s) text-fg-muted">{hint}</p>}
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
