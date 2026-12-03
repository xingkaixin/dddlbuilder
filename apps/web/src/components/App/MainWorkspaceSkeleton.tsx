import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useAppUiStore } from '@/stores/appUiStore';
import { usePreferencesStore, type EditorLayout } from '@/stores/preferencesStore';
import { resolveWorkspaceLayout, useNarrowViewport } from './EditorLayoutControl';

const FIELD_ROW_COUNT = 6;

export function MainWorkspaceSkeleton({ layout: layoutProp }: { layout?: EditorLayout } = {}) {
  const { t } = useTranslation();
  const isNarrow = useNarrowViewport();
  const storedLayout = usePreferencesStore((state) => state.layout);
  const mobilePaneOverride = useAppUiStore((state) => state.mobilePaneOverride);
  const layout = layoutProp ?? resolveWorkspaceLayout(storedLayout, isNarrow, mobilePaneOverride);
  const paired = layout === 'side' || layout === 'split';

  return (
    <div
      className="t-loading-surface @container/editor flex min-h-0 flex-1 flex-col bg-background"
      aria-busy="true"
    >
      <output className="sr-only" aria-live="polite">
        {t('app.loadingWorkspace')}
      </output>

      <div className="shrink-0 px-4 pb-2 pt-2.5">
        <section
          data-testid="main-skeleton-table-config"
          className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/80 px-3 py-2"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Skeleton className="h-8 w-44 max-w-full" />
            <Skeleton className="hidden h-7 w-52 sm:block" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-36" />
            <Skeleton className="hidden h-8 w-16 md:block" />
            <Skeleton className="h-9 w-20" />
          </div>
        </section>
      </div>

      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col sm:overflow-auto',
          layout === 'side'
            ? '@min-[980px]/editor:flex-row @min-[980px]/editor:overflow-hidden'
            : 'sm:overflow-hidden',
        )}
      >
        <div
          hidden={layout === 'output'}
          className={cn(
            'lm-scroll-gutter min-h-0 min-w-0 overflow-x-clip px-4 pb-2 sm:overflow-auto',
            layout === 'design' && 'flex-1',
            layout === 'split' && 'sm:min-h-0',
            layout === 'side' && 'sm:min-h-[26rem] sm:shrink-0 @min-[980px]/editor:min-h-0',
          )}
          style={paired ? { flexBasis: '55%' } : undefined}
        >
          <section
            data-testid="main-skeleton-fields"
            className="relative min-h-[420px] rounded-lg border bg-card/95 shadow-lg shadow-primary/5"
          >
            <div className="border-b border-primary/10 p-2">
              <div className="grid grid-cols-4 gap-1 rounded-md bg-muted p-1 text-sm">
                <span className="rounded bg-background px-3 py-2 font-medium text-foreground">
                  {t('builderTabs.fields')}
                </span>
                <span className="rounded px-3 py-2 text-muted-foreground">
                  {t('builderTabs.indexes')}
                </span>
                <span className="rounded px-3 py-2 text-muted-foreground">
                  {t('builderTabs.auth')}
                </span>
                <span className="rounded px-3 py-2 text-muted-foreground">
                  {t('builderTabs.misc')}
                </span>
              </div>
            </div>

            <div className="border-b border-primary/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {t('dataTable.toolbar.freeze')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {t('dataTable.toolbar.addRows')}
                </span>
              </div>
            </div>

            <div className="p-4">
              <div className="overflow-hidden rounded-md border border-border/60">
                <div className="grid grid-cols-[48px_1.2fr_1.2fr_1.2fr_0.9fr_1fr_1fr_1fr_64px] gap-2 border-b border-border/60 bg-muted/30 px-2 py-2 text-xs text-muted-foreground">
                  <span>{t('dataTable.headers.order')}</span>
                  <span>{t('dataTable.headers.fieldName')}</span>
                  <span>{t('dataTable.headers.fieldComment')}</span>
                  <span>{t('dataTable.headers.fieldType')}</span>
                  <span>{t('dataTable.headers.nullable')}</span>
                  <span>{t('dataTable.headers.defaultKind')}</span>
                  <span>{t('dataTable.headers.defaultValue')}</span>
                  <span>{t('dataTable.headers.onUpdate')}</span>
                  <span />
                </div>

                {Array.from({ length: FIELD_ROW_COUNT }).map((_, index) => (
                  <div
                    key={`main-workspace-skeleton-row-${index + 1}`}
                    className="grid grid-cols-[48px_1.2fr_1.2fr_1.2fr_0.9fr_1fr_1fr_1fr_64px] gap-2 border-b border-border/30 px-2 py-2 last:border-b-0"
                  >
                    <Skeleton className="h-6 w-8" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-10" />
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        {paired && (
          <div
            aria-hidden="true"
            className={cn(
              'hidden shrink-0 items-center justify-center',
              layout === 'side' ? 'w-3 @min-[980px]/editor:flex' : 'h-3 sm:flex',
            )}
          >
            <span className={cn('bg-border', layout === 'side' ? 'h-full w-px' : 'h-px w-full')} />
          </div>
        )}

        <div
          hidden={layout === 'design'}
          className={cn(
            'lm-scroll-gutter min-h-0 min-w-0 flex-1 overflow-x-clip px-4 pb-2 sm:overflow-auto',
            layout === 'split' && 'sm:min-h-0 sm:shrink',
            layout === 'side' &&
              'sm:min-h-[20rem] sm:shrink-0 @min-[980px]/editor:min-h-0 @min-[980px]/editor:shrink',
          )}
        >
          <section
            data-testid="main-skeleton-ddl-output"
            className="relative flex h-full w-full flex-col rounded-lg border bg-card/95 shadow-lg shadow-primary/5"
          >
            <div className="border-b border-primary/10 p-4">
              <div className="grid w-full grid-cols-2 gap-1 rounded-md bg-muted p-1 text-sm">
                <span className="rounded bg-background px-3 py-2 font-medium text-foreground">
                  {t('ddlOutput.ddlTab')}
                </span>
                <span className="rounded px-3 py-2 text-muted-foreground">
                  {t('ddlOutput.dclTab')}
                </span>
              </div>
            </div>

            <div className="border-b border-primary/10 px-4 py-2">
              <p className="text-sm font-semibold">{t('ddlOutput.ddlTitle')}</p>
            </div>

            <div className="flex-1 space-y-2 p-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-10/12" />
              <Skeleton className="h-4 w-4/6" />
              <Skeleton className="h-4 w-9/12" />
              <Skeleton className="h-4 w-3/6" />
            </div>
          </section>
        </div>
      </div>

      <footer
        aria-hidden="true"
        className="flex h-8 shrink-0 items-center justify-between gap-4 bg-muted px-4"
      >
        <Skeleton className="h-3.5 w-28" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3.5 w-14" />
        </div>
      </footer>
    </div>
  );
}
