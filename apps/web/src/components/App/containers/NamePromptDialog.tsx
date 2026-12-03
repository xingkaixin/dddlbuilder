import { Button } from '@/components/ui/button';
import { FieldMessage } from '@/components/ui/field-message';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface NamePromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  idPrefix: string;
  title: string;
  description: string;
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  error: string;
  disabledHint?: string | null;
  cancelLabel: string;
  confirmLabel: string;
  confirmDisabled?: boolean;
  onConfirm: () => void;
}

const focusOnMount = (element: HTMLElement | null) => {
  element?.focus();
};

export function NamePromptDialog({
  open,
  onOpenChange,
  idPrefix,
  title,
  description,
  label,
  placeholder,
  value,
  onValueChange,
  error,
  disabledHint,
  cancelLabel,
  confirmLabel,
  confirmDisabled,
  onConfirm,
}: NamePromptDialogProps) {
  const inputId = `${idPrefix}-name`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const messageId = error ? errorId : disabledHint ? hintId : undefined;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label htmlFor={inputId}>{label}</Label>
          <Input
            id={inputId}
            value={value}
            onChange={(event) => {
              onValueChange(event.target.value);
            }}
            placeholder={placeholder}
            disabled={Boolean(disabledHint)}
            aria-describedby={messageId}
          />
          <FieldMessage
            // Remount on a new error message so the alert takes focus again.
            key={error || 'hint'}
            id={messageId}
            error={error || undefined}
            hint={disabledHint || undefined}
            errorRef={focusOnMount}
            errorTabIndex={-1}
            assertive
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button onClick={onConfirm} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
