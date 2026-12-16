import { AlertTriangle, CheckCircle2, CircleDashed, OctagonAlert } from 'lucide-react';

export const STATUS = {
  HEALTHY: { key: 'healthy', label: 'HEALTHY', color: '#22C55E', Icon: CheckCircle2 },
  WARNING: { key: 'warning', label: 'WARNING', color: '#F59E0B', Icon: AlertTriangle },
  'DEFECT DETECTED': { key: 'defect', label: 'DEFECT DETECTED', color: '#EF4444', Icon: OctagonAlert },
};
export const NO_STATUS = { key: 'none', label: 'NO DATA', color: '#94A3B8', Icon: CircleDashed };
export const statusOf = (name) => STATUS[name] || NO_STATUS;
