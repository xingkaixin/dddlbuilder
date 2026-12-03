import { memo } from 'react';
import { cn } from '@/lib/utils';

interface OrderCellProps {
  order: number;
  warnings: string[];
  className?: string;
}

export const OrderCell = memo<OrderCellProps>(({ order, warnings, className }) => {
  const hasWarnings = warnings.length > 0;
  const tooltipText = warnings.join('，');

  return (
    <div className={cn('grid h-7 w-full grid-cols-[1fr_1rem] items-center gap-0.5', className)}>
      <span className="text-right text-xs tabular-nums text-muted-foreground">{order}</span>
      <span className="flex h-4 w-4 items-center justify-center">
        {hasWarnings && (
          <span
            className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-600 dark:text-amber-400"
            title={tooltipText}
          >
            !
          </span>
        )}
      </span>
    </div>
  );
});

OrderCell.displayName = 'OrderCell';
