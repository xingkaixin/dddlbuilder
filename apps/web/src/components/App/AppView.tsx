import { WorkspaceBootstrapScreen } from '@/components/WorkspaceBootstrapScreen';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAppRoute } from '@/hooks/useAppRoute';
import { cn } from '@/lib/utils';
import { AppDialogLayer } from './AppDialogLayer';
import { AppWorkspace } from './AppWorkspace';
import { useAppController } from './useAppController';

export function AppView() {
  const { workspaceView, dialogLayer, hydrationFailed, retryHydration } = useAppController();
  const route = useAppRoute();

  if (hydrationFailed) return <WorkspaceBootstrapScreen failed onRetry={retryHydration} />;

  return (
    <TooltipProvider>
      <div
        className={cn(
          'flex flex-col bg-background text-foreground sm:h-dvh sm:min-h-0 sm:overflow-hidden',
          route.view === 'er' ? 'h-dvh min-h-0 overflow-hidden' : 'min-h-dvh',
        )}
      >
        <AppWorkspace model={workspaceView} />
        <AppDialogLayer model={dialogLayer} />
      </div>
    </TooltipProvider>
  );
}
