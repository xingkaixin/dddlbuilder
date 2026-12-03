import { memo, useCallback, type ReactNode } from 'react';
import { DndContext, useDroppable } from '@dnd-kit/core';
import { useTranslation } from 'react-i18next';
import type { FolderTreeNode } from '@/hooks/useFolders';
import type { SavedTableSummary } from '@/hooks/useSavedTables';
import { cn } from '@/lib/utils';
import { FolderTree } from '../FolderTree';
import { ROOT_DROP_ID } from './dnd';
import type { useWorkspaceTreeControls } from './useWorkspaceTreeControls';

type FolderActions = {
  create?: (parentId?: string) => void;
  rename?: (folder: FolderTreeNode) => void;
  delete?: (folder: FolderTreeNode) => void;
};

interface WorkspaceTreeViewProps {
  controls: ReturnType<typeof useWorkspaceTreeControls>;
  folderActions: FolderActions;
  renderTableList: (items: SavedTableSummary[]) => ReactNode;
  rootDropZoneTestId: string;
  dragFeedbackTestId: string;
  className?: string;
}

const RootDropZone = memo<{ disabled: boolean; testId: string }>(({ disabled, testId }) => {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: ROOT_DROP_ID, disabled });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-md border border-dashed px-2.5 py-1.5 text-xs font-medium transition-colors',
        disabled && 'border-border/70 bg-muted/20 text-muted-foreground/70',
        !disabled && isOver && 'border-primary bg-primary/10 text-primary',
        !disabled && !isOver && 'border-border/80 bg-muted/20 text-muted-foreground',
      )}
      aria-disabled={disabled}
      data-drag-over={isOver ? 'true' : 'false'}
      data-testid={testId}
    >
      {t('savedTables.rootDropzone')}
    </div>
  );
});
RootDropZone.displayName = 'RootDropZone';

export function WorkspaceTreeView({
  controls,
  folderActions,
  renderTableList,
  rootDropZoneTestId,
  dragFeedbackTestId,
  className,
}: WorkspaceTreeViewProps) {
  const {
    sensors,
    handleDragEnd,
    isSearching,
    dragFeedback,
    filteredItems,
    foldersWithCount,
    expandedFolders,
    selectedFolderId,
    toggleFolder,
    setSelectedFolderId,
    itemsByFolder,
    ungroupedItems,
  } = controls;
  const { create, rename, delete: remove } = folderActions;
  const canManageFolders = create && rename && remove;

  const renderTables = useCallback(
    (folderId?: string, depth = 0) => {
      const folderItems = folderId ? (itemsByFolder.get(folderId) ?? []) : ungroupedItems;

      if (folderItems.length === 0 || isSearching) return null;
      if (!folderId) return renderTableList(folderItems);

      return (
        <div style={{ marginLeft: `${(depth + 1) * 16}px` }}>{renderTableList(folderItems)}</div>
      );
    },
    [isSearching, itemsByFolder, renderTableList, ungroupedItems],
  );

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="relative mb-3">
        <RootDropZone disabled={isSearching} testId={rootDropZoneTestId} />
        {dragFeedback && (
          <div
            role={dragFeedback.type === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-none absolute inset-x-0 top-0 z-10 flex min-h-full items-center whitespace-normal [overflow-wrap:anywhere] rounded-md border bg-background/95 px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-xs',
              dragFeedback.type === 'success' &&
                'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
              dragFeedback.type === 'blocked' && 'lm-chip-warning',
              dragFeedback.type === 'error' &&
                'border-destructive/30 bg-destructive/15 text-destructive',
            )}
            data-testid={dragFeedbackTestId}
          >
            <span className="min-w-0">{dragFeedback.message}</span>
          </div>
        )}
      </div>
      <div className={className}>
        {isSearching ? (
          renderTableList(filteredItems)
        ) : foldersWithCount.length > 0 && canManageFolders ? (
          <FolderTree
            folders={foldersWithCount}
            expandedFolders={expandedFolders}
            selectedFolderId={selectedFolderId}
            dragDisabled={isSearching}
            onToggleFolder={toggleFolder}
            onSelectFolder={setSelectedFolderId}
            onCreateFolder={create}
            onRenameFolder={rename}
            onDeleteFolder={remove}
            renderTables={renderTables}
          />
        ) : (
          renderTableList(filteredItems)
        )}
      </div>
    </DndContext>
  );
}
