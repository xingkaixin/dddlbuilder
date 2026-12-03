import { lazy, Suspense, useMemo, useReducer } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from '@/components/icons';
import { isCnyFireworksEnabled } from '@/config/featureFlags';
import { useAppRoute } from '@/hooks/useAppRoute';
import { useAppUiStore } from '@/stores/appUiStore';
import { usePreferencesStore, type EditorLayout } from '@/stores/preferencesStore';
import {
  applyWorkspaceLayoutChange,
  EditorLayoutControl,
  resolveWorkspaceLayout,
  useNarrowViewport,
} from './EditorLayoutControl';
import { EditorSurface } from './EditorSurface';
import { Header } from './Header';
import { MainWorkspaceSkeleton } from './MainWorkspaceSkeleton';
import { MobileBottomNav } from './MobileBottomNav';
import { SavedTablesDrawer } from './SavedTablesDrawer';
import { TabBar } from './TabBar';
import { WorkspaceEmptyState } from './WorkspaceEmptyState';
import { WorkspaceSidebar } from './WorkspaceSidebar';
import type { AppWorkspaceModel } from './buildAppWorkspaceModel';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { Notice } from '@/components/ui/notice';
import { Button } from '@/components/ui/button';

const FireworksOverlay = lazy(() =>
  import('@/components/FireworksOverlay').then((m) => ({ default: m.FireworksOverlay })),
);
const ErPage = lazy(() => import('./ErPage').then((m) => ({ default: m.ErPage })));
const SettingsPage = lazy(() =>
  import('./settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const ToolsPage = lazy(() =>
  import('@/components/schema-tools/ToolsPage').then((m) => ({ default: m.ToolsPage })),
);

interface AppWorkspaceProps {
  model: AppWorkspaceModel;
}

const shareLayoutReducer = (_layout: EditorLayout, next: EditorLayout) => next;

export function AppWorkspace({ model }: AppWorkspaceProps) {
  const {
    erPage,
    toolActions,
    drawer,
    sidebar,
    tabBar,
    emptyState,
    view,
    editorSurface,
    celebration,
  } = model;
  const { t } = useTranslation();
  const route = useAppRoute();

  const { isShareView } = view;
  const isNarrow = useNarrowViewport();
  const savedLayout = usePreferencesStore((state) => state.layout);
  const setPreference = usePreferencesStore((state) => state.setPreference);
  const mobilePaneOverride = useAppUiStore((state) => state.mobilePaneOverride);
  const setMobilePaneOverride = useAppUiStore((state) => state.setMobilePaneOverride);
  const [shareLayout, setShareLayout] = useReducer(shareLayoutReducer, 'output');

  const effectiveLayout: EditorLayout = isShareView
    ? isNarrow
      ? shareLayout === 'design'
        ? 'design'
        : 'output'
      : shareLayout
    : resolveWorkspaceLayout(savedLayout, isNarrow, mobilePaneOverride);
  const showLayoutControl = !view.shouldShowWorkspaceSkeleton && (view.hasTabs || view.isShareView);

  const setLayout = useMemo(
    () =>
      isShareView
        ? setShareLayout
        : (next: EditorLayout) =>
            applyWorkspaceLayoutChange({
              next,
              savedLayout,
              isNarrow,
              setMobilePaneOverride,
              setSavedLayout: (value) => setPreference('layout', value),
            }),
    [isNarrow, isShareView, savedLayout, setMobilePaneOverride, setPreference],
  );

  const layoutControl = useMemo(
    () =>
      showLayoutControl ? (
        <EditorLayoutControl value={effectiveLayout} onChange={setLayout} />
      ) : null,
    [effectiveLayout, setLayout, showLayoutControl],
  );
  const expandSidebarLabel = t('savedTables.expand');

  const expandSidebarButton = useMemo(
    () =>
      view.workspaceSidebarOpen ? undefined : (
        <button
          type="button"
          className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          onClick={view.expandSidebar}
          aria-label={expandSidebarLabel}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      ),
    [expandSidebarLabel, view.expandSidebar, view.workspaceSidebarOpen],
  );

  return (
    <>
      <Header
        onPlayFireworks={isCnyFireworksEnabled ? celebration.handlePlayFireworks : undefined}
      />

      {view.isShareView && (
        <Notice className="mx-3 mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('app.shareBanner')}</p>
          <Button size="sm" variant="secondary" className="shrink-0" onClick={view.openSaveDialog}>
            {t('app.saveAsCopy')}
          </Button>
        </Notice>
      )}

      {isCnyFireworksEnabled && view.showFireworks && (
        <Suspense fallback={<div className="fixed inset-0 z-[100] bg-black/70" />}>
          <FireworksOverlay onComplete={celebration.handleFireworksComplete} />
        </Suspense>
      )}

      <SavedTablesDrawer {...drawer} />

      {route.view === 'tables' ? (
        <div className="relative flex min-h-0 flex-1 flex-row">
          {!view.isShareView && view.workspaceSidebarOpen && <WorkspaceSidebar {...sidebar} />}

          <div className="flex min-h-0 min-w-0 flex-1 flex-col" data-testid="workspace-content">
            {!view.isShareView && (
              <TabBar
                leadingAction={expandSidebarButton}
                trailingAction={layoutControl}
                {...tabBar}
              />
            )}
            {view.isShareView && layoutControl && (
              <div className="flex shrink-0 justify-end border-b bg-muted/20 px-2 py-1">
                {layoutControl}
              </div>
            )}
            <div className="flex min-h-0 flex-1 flex-col pb-[var(--mobile-nav-clearance)] sm:overflow-auto sm:pb-0">
              {view.shouldShowWorkspaceSkeleton ? (
                <div className="flex min-h-0 flex-1 flex-col">
                  <MainWorkspaceSkeleton layout={effectiveLayout} />
                </div>
              ) : !view.hasTabs && !view.isShareView ? (
                <WorkspaceEmptyState {...emptyState} toolActions={toolActions} />
              ) : (
                <div className="flex min-h-0 flex-1 flex-col">
                  <EditorSurface model={editorSurface} layout={effectiveLayout} />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <main
          className={
            route.view === 'er'
              ? 'flex min-h-0 flex-1 flex-col overflow-hidden pb-[var(--mobile-nav-clearance)] sm:pb-0'
              : 'flex min-h-0 flex-1 flex-col pb-[var(--mobile-nav-clearance)] sm:overflow-auto sm:pb-0'
          }
        >
          <AppErrorBoundary
            variant="section"
            key={route.view === 'tools' ? `tools:${route.toolId ?? ''}` : route.view}
          >
            <Suspense fallback={<MainWorkspaceSkeleton />}>
              {route.view === 'er' && <ErPage key={erPage.scopeKey} {...erPage} />}
              {route.view === 'tools' && <ToolsPage toolId={route.toolId} actions={toolActions} />}
              {route.view === 'settings' && <SettingsPage />}
            </Suspense>
          </AppErrorBoundary>
        </main>
      )}

      <MobileBottomNav isShareView={view.isShareView} />
    </>
  );
}
