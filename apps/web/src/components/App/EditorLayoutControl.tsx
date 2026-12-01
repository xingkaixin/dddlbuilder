import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Code2, LayoutTwoColumn, LayoutTwoRow, Table } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { MobilePaneOverride } from '@/stores/appUiStore';
import type { EditorLayout } from '@/stores/preferencesStore';

const LAYOUTS = [
  { layout: 'side', Icon: LayoutTwoColumn },
  { layout: 'split', Icon: LayoutTwoRow },
  { layout: 'design', Icon: Table },
  { layout: 'output', Icon: Code2 },
] as const;

const NARROW_VIEWPORT_QUERY = '(max-width: 639px)';

function subscribeNarrowViewport(callback: () => void) {
  const media = window.matchMedia?.(NARROW_VIEWPORT_QUERY);

  if (!media) return () => {};

  media.addEventListener?.('change', callback);

  return () => media.removeEventListener?.('change', callback);
}

function getNarrowViewportSnapshot() {
  return window.matchMedia?.(NARROW_VIEWPORT_QUERY).matches ?? false;
}

export function useNarrowViewport() {
  return useSyncExternalStore(subscribeNarrowViewport, getNarrowViewportSnapshot);
}

export function resolveWorkspaceLayout(
  savedLayout: EditorLayout,
  isNarrow: boolean,
  mobilePaneOverride: MobilePaneOverride | null,
): EditorLayout {
  if (!isNarrow) return savedLayout;

  if (mobilePaneOverride?.baseLayout === savedLayout) return mobilePaneOverride.pane;

  return savedLayout === 'output' ? 'output' : 'design';
}

export function applyWorkspaceLayoutChange({
  next,
  savedLayout,
  isNarrow,
  setMobilePaneOverride,
  setSavedLayout,
}: {
  next: EditorLayout;
  savedLayout: EditorLayout;
  isNarrow: boolean;
  setMobilePaneOverride: (override: MobilePaneOverride | null) => void;
  setSavedLayout: (layout: EditorLayout) => void;
}) {
  if (
    isNarrow &&
    (savedLayout === 'side' || savedLayout === 'split') &&
    (next === 'design' || next === 'output')
  ) {
    setMobilePaneOverride({ baseLayout: savedLayout, pane: next });

    return;
  }

  setMobilePaneOverride(null);
  setSavedLayout(next);
}

export function EditorLayoutControl({
  value,
  onChange,
}: {
  value: EditorLayout;
  onChange: (layout: EditorLayout) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 gap-0.5" role="group" aria-label={t('editorLayout.label')}>
      {LAYOUTS.map(({ layout, Icon }) => {
        const isActive = value === layout;

        return (
          <Button
            key={layout}
            variant="ghost"
            size="icon"
            aria-label={t(`editorLayout.${layout}`)}
            title={t(`editorLayout.${layout}`)}
            aria-pressed={isActive}
            onClick={() => onChange(layout)}
            className={cn(
              'h-8 w-8 text-muted-foreground',
              (layout === 'side' || layout === 'split') && 'hidden sm:inline-flex',
              isActive && 'lm-hatch text-foreground',
            )}
          >
            <Icon className="h-4 w-4" />
          </Button>
        );
      })}
    </div>
  );
}
