import React from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Wrench,
} from 'lucide-react';
import { PaymentStatus, ReservationStatus, RoomStatus } from '../types/hotel';

type AnyStatus = ReservationStatus | RoomStatus | PaymentStatus;

const STATUS_CONFIG: Record<
  AnyStatus,
  { label: string; textClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  pending: {
    label: 'Pending',
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  checked_in: {
    label: 'Checked In',
    textClass: 'text-[#101B2D] dark:text-[#C6A66B]',
    Icon: KeyRound,
  },
  checked_out: {
    label: 'Checked Out',
    textClass: 'text-[#5C6470] dark:text-[#A0A6B1]',
    Icon: LogOut,
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-red-700 dark:text-red-400',
    Icon: Ban,
  },
  no_show: {
    label: 'No Show',
    textClass: 'text-red-700 dark:text-red-400',
    Icon: AlertTriangle,
  },
  available: {
    label: 'Available',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  occupied: {
    label: 'Occupied',
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: KeyRound,
  },
  maintenance: {
    label: 'Maintenance',
    textClass: 'text-red-700 dark:text-red-400',
    Icon: Wrench,
  },
  unpaid: {
    label: 'Unpaid',
    textClass: 'text-red-700 dark:text-red-400',
    Icon: AlertTriangle,
  },
  partial: {
    label: 'Partial Paid',
    textClass: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  paid: {
    label: 'Paid in Full',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  refunded: {
    label: 'Refunded',
    textClass: 'text-[#5C6470] dark:text-[#A0A6B1]',
    Icon: Ban,
  },
};

export const StatusLabel: React.FC<{ status: AnyStatus; className?: string }> = ({
  status,
  className = '',
}) => {
  const cfg = STATUS_CONFIG[status] || {
    label: String(status),
    textClass: 'text-[#5C6470]',
    Icon: Clock,
  };
  const { Icon } = cfg;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${cfg.textClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
};
