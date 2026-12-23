import { Check, ChefHat, Clock, PackageCheck, XCircle } from 'lucide-react';
import type { OrderStatus } from '../types';

const FLOW_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Placed', label: 'Placed' },
  { status: 'Preparing', label: 'Preparing' },
  { status: 'Ready for Pickup', label: 'Ready' },
  { status: 'Completed', label: 'Completed' },
];

export function OrderStatusLabel({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B33A3A]">
        <XCircle className="w-3.5 h-3.5" />
        Cancelled
      </span>
    );
  }
  if (status === 'Ready for Pickup') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F6F4E]">
        <PackageCheck className="w-3.5 h-3.5" />
        Ready for Pickup
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F6F4E]">
        <Check className="w-3.5 h-3.5" />
        Completed
      </span>
    );
  }
  if (status === 'Preparing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B7791F]">
        <ChefHat className="w-3.5 h-3.5" />
        Preparing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B5B4E]">
      <Clock className="w-3.5 h-3.5" />
      Placed
    </span>
  );
}

export function OrderStatusStepper({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <div className="py-2 text-sm text-[#B33A3A] flex items-center gap-2">
        <XCircle className="w-4 h-4 shrink-0" />
        <span>This order was cancelled and will not be prepared at the counter.</span>
      </div>
    );
  }

  const activeIdx = FLOW_STEPS.findIndex((step) => step.status === status);

  return (
    <div className="grid grid-cols-4 gap-2 pt-2">
      {FLOW_STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        const current = idx === activeIdx;
        return (
          <div key={step.status} className="space-y-1.5">
            <div
              className={`h-1.5 rounded-full transition-colors ${
                done
                  ? status === 'Ready for Pickup' || status === 'Completed'
                    ? 'bg-[#2F6F4E]'
                    : 'bg-[#B8502F]'
                  : 'bg-[#E5DACD]'
              }`}
            />
            <span
              className={`block text-[11px] sm:text-xs leading-tight ${
                current
                  ? 'font-semibold text-[#261C15]'
                  : done
                    ? 'text-[#261C15]/80'
                    : 'text-[#6B5B4E]/75'
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
