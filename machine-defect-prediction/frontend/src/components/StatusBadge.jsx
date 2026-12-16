import { statusOf } from './status';

export default function StatusBadge({ status }) {
  const { key, label, Icon } = statusOf(status);
  return (
    <span className={`badge tone-${key}`}>
      <Icon size={13} aria-hidden="true" /> {label}
    </span>
  );
}
