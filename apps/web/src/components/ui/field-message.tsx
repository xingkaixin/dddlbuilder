import type { ReactNode, Ref } from 'react';

import { cn } from '@/lib/utils';

interface FieldMessageProps {
  id?: string;
  error?: ReactNode;
  hint?: ReactNode;
  className?: string;
  errorRef?: Ref<HTMLParagraphElement>;
  errorTabIndex?: number;
  assertive?: boolean;
}

export function FieldMessage({
  id,
  error,
  hint,
  className,
  errorRef,
  errorTabIndex,
  assertive = false,
}: FieldMessageProps) {
  const hasError = Boolean(error);

  return (
    <p
      id={id}
      ref={hasError ? errorRef : undefined}
      tabIndex={hasError ? errorTabIndex : undefined}
      role={hasError ? 'alert' : undefined}
      aria-live={hasError ? (assertive ? 'assertive' : 'polite') : undefined}
      className={cn(
        'min-h-5 text-xs leading-5',
        hasError ? 'text-destructive' : 'text-muted-foreground',
        className,
      )}
    >
      {hasError ? error : hint || '\u00A0'}
    </p>
  );
}
