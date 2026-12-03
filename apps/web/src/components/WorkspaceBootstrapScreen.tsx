import { useTranslation } from 'react-i18next';
import { MainWorkspaceSkeleton } from '@/components/App/MainWorkspaceSkeleton';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

type WorkspaceBootstrapScreenProps = {
  failed: boolean;
  onRetry: () => void;
};

/** 写入目标分区确定之前替代整个 App 的整页状态，确保窗口期没有任何可点击的写入入口。 */
export function WorkspaceBootstrapScreen({ failed, onRetry }: WorkspaceBootstrapScreenProps) {
  const { t } = useTranslation();

  if (failed) {
    return (
      <div
        data-testid="workspace-bootstrap-error"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center text-foreground"
      >
        <h1 className="text-2xl font-semibold">{t('workspaceYDoc.bootstrap.errorTitle')}</h1>
        <p className="max-w-md text-sm text-muted-foreground">
          {t('workspaceYDoc.bootstrap.errorDescription')}
        </p>
        <Button onClick={onRetry}>{t('workspaceYDoc.bootstrap.retry')}</Button>
      </div>
    );
  }

  return (
    <div
      data-testid="workspace-bootstrap-loading"
      className="flex min-h-dvh flex-col bg-background text-foreground sm:h-dvh sm:overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="flex min-h-16 shrink-0 items-center justify-between border-b border-border/60 px-3 sm:px-5"
      >
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="hidden h-5 w-20 sm:block" />
          <Skeleton className="hidden h-8 w-44 md:block" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-md" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div
          aria-hidden="true"
          className="hidden w-[220px] shrink-0 flex-col gap-3 border-r border-border/60 p-3 sm:flex"
        >
          <div className="flex gap-2">
            <Skeleton className="h-8 flex-1" />
            <Skeleton className="h-8 w-16" />
          </div>
          <Skeleton className="h-9 w-full" />
          <div className="space-y-2 pt-2">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-5/6" />
            <Skeleton className="h-6 w-2/3" />
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div aria-hidden="true" className="flex h-[42px] shrink-0 items-center gap-2 px-3 pt-2">
            <Skeleton className="h-[34px] w-32 rounded-md" />
            <Skeleton className="h-[34px] w-28 rounded-md" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col pb-[var(--mobile-nav-clearance)] sm:overflow-auto sm:pb-0">
            <MainWorkspaceSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
