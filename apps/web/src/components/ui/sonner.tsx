import { useTheme } from 'next-themes';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ position = 'bottom-right', ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme();

  const toasterTheme: ToasterProps['theme'] =
    theme === 'light' || theme === 'dark' || theme === 'system' ? theme : 'system';

  return (
    <Sonner
      theme={toasterTheme}
      className="toaster group"
      position={position}
      closeButton
      toastOptions={{
        duration: 3000,
        classNames: {
          toast:
            'group toast !bg-[hsl(var(--card))] !text-foreground !border !border-border !border-l-4 !border-l-primary !shadow-lg !rounded-lg !p-4',
          title: '!text-sm !font-semibold',
          description: '!text-sm !text-muted-foreground',
          actionButton:
            '!bg-primary !text-primary-foreground hover:!bg-primary/90 !text-xs !px-3 !py-1.5 !rounded-md !font-medium',
          cancelButton:
            '!bg-muted !text-muted-foreground hover:!bg-muted/80 !text-xs !px-3 !py-1.5 !rounded-md !font-medium',
          closeButton:
            '!text-muted-foreground hover:!text-foreground [@media(hover:hover)]:!opacity-0 [@media(hover:hover)]:group-hover:!opacity-100 focus-visible:!opacity-100 !transition-opacity',
          success: '!border-l-emerald-500 !bg-emerald-100 dark:!bg-emerald-950',
          error: '!border-l-destructive !bg-red-100 dark:!bg-red-950',
          warning: '!border-l-[var(--warning)] !bg-[hsl(var(--popover))]',
          info: '!border-l-primary !bg-[hsl(var(--popover))]',
          loader: '!text-primary',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
