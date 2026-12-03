import { memo, useCallback, useMemo } from 'react';
import { FilePlus, FolderPlus, Search, Workspace, X } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer';
import type { FolderTreeNode } from '@/hooks/useFolders';
import type { SavedTableSummary } from '@/hooks/useSavedTables';
import type { DraftSummary } from '@ddlbuilder/shared-types/workspace';
import { useTranslation } from 'react-i18next';
import { Input } from '../ui/input';
import { TableItem } from './saved-tables/TableItem';
import { WorkspaceTreeView } from './saved-tables/WorkspaceTreeView';
import {
  useWorkspaceTreeControls,
  useWorkspaceTreeState,
  type MoveOperationResult,
} from './saved-tables/useWorkspaceTreeControls';

type TablePresentation = {
  title: string;
  isDirty: boolean;
};

const drawerIconButtonClass =
  'h-7 w-7 text-muted-foreground/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50';

export interface SavedTablesDrawerProps {
  open: boolean;
  loading: boolean;
  error?: string | null;
  items: SavedTableSummary[];
  draftItems?: DraftSummary[];
  activeDraftId?: string | null;
  folders: FolderTreeNode[];
  foldersLoading?: boolean;
  showSearchWhenEmpty?: boolean;
  activeNormalizedName?: string | null;
  activeTableId?: string;
  activeDirty?: boolean;
  tablePresentations?: ReadonlyMap<string, TablePresentation>;
  onOpenChange: (open: boolean) => void;
  onSelectDraft?: (draftId: string) => void;
  onCreateDraft?: () => void;
  onDeleteDraft?: (draftId: string) => void;
  onSelect: (item: SavedTableSummary) => void;
  onRename: (item: SavedTableSummary) => void;
  onDelete: (item: SavedTableSummary) => void;
  onMoveToFolder?: (
    item: SavedTableSummary,
    folderId?: string,
  ) => MoveOperationResult | Promise<MoveOperationResult | undefined> | undefined;
  onMoveFolder?: (
    folder: FolderTreeNode,
    parentId?: string,
  ) => MoveOperationResult | Promise<MoveOperationResult | undefined> | undefined;
  onCreateFolder?: (parentId?: string) => void;
  onRenameFolder?: (folder: FolderTreeNode) => void;
  onDeleteFolder?: (folder: FolderTreeNode) => void;
}

const SavedTablesDrawerBody = memo<
  Omit<SavedTablesDrawerProps, 'open' | 'onOpenChange'> & {
    treeState: ReturnType<typeof useWorkspaceTreeState>;
  }
>(
  ({
    treeState,
    loading,
    error,
    items,
    draftItems = [],
    activeDraftId,
    folders,
    foldersLoading = false,
    showSearchWhenEmpty = true,
    activeNormalizedName,
    activeTableId,
    activeDirty = false,
    tablePresentations,
    onSelectDraft,
    onCreateDraft,
    onDeleteDraft,
    onSelect,
    onRename,
    onDelete,
    onMoveToFolder,
    onMoveFolder,
    onCreateFolder,
    onRenameFolder,
    onDeleteFolder,
  }) => {
    const { t } = useTranslation();

    const draftAsSavedItems = useMemo<SavedTableSummary[]>(
      () =>
        draftItems.map((d) => ({
          tableId: `draft:${d.draftId}`,
          normalizedName: d.draftId,
          name: d.name,
          dbType: d.dbType,
          fieldCount: d.fieldCount,
          updatedAt: d.updatedAt,
          folderId: d.folderId,
          createdAt: d.createdAt,
        })),
      [draftItems],
    );
    const allItems = useMemo(() => [...draftAsSavedItems, ...items], [draftAsSavedItems, items]);

    const draftIdSet = useMemo(
      () => new Set(draftAsSavedItems.map((d) => d.tableId)),
      [draftAsSavedItems],
    );
    const treeControls = useWorkspaceTreeControls({
      treeState,
      items: allItems,
      folders,
      onMoveToFolder,
      onMoveFolder,
    });
    const { searchQuery, setSearchQuery, foldersWithCount, filteredItems, isSearching } =
      treeControls;

    const handleSelectItem = useCallback(
      (item: SavedTableSummary) =>
        draftIdSet.has(item.tableId) ? onSelectDraft?.(item.normalizedName) : onSelect(item),
      [draftIdSet, onSelect, onSelectDraft],
    );
    const handleDeleteItem = useCallback(
      (item: SavedTableSummary) =>
        draftIdSet.has(item.tableId) ? onDeleteDraft?.(item.normalizedName) : onDelete(item),
      [draftIdSet, onDelete, onDeleteDraft],
    );

    const renderTableList = useCallback(
      (tableItems: SavedTableSummary[], depth = 0) => (
        <div className="space-y-2">
          {tableItems.map((item) => {
            const isDraft = draftIdSet.has(item.tableId);

            const isActive = isDraft
              ? activeDraftId === item.normalizedName
              : activeTableId
                ? activeTableId === item.tableId
                : activeNormalizedName === item.normalizedName;

            return (
              <TableItem
                key={item.tableId}
                item={item}
                isActive={isActive}
                activeDirty={isActive && activeDirty}
                displayName={tablePresentations?.get(item.tableId)?.title}
                isDirty={tablePresentations?.get(item.tableId)?.isDirty}
                isDraft={isDraft}
                depth={depth}
                onSelect={handleSelectItem}
                onRename={isDraft ? undefined : onRename}
                onDelete={handleDeleteItem}
                dragDisabled={isSearching || isDraft}
              />
            );
          })}
        </div>
      ),
      [
        activeDirty,
        activeNormalizedName,
        activeTableId,
        activeDraftId,
        draftIdSet,
        isSearching,
        handleDeleteItem,
        onRename,
        handleSelectItem,
        tablePresentations,
      ],
    );

    const hasVisibleContent = filteredItems.length > 0 || foldersWithCount.length > 0;
    const isLoading = loading || foldersLoading;
    const canSearch = allItems.length > 0;

    return (
      <>
        <div className="sr-only">
          <DrawerTitle>{t('savedTables.title')}</DrawerTitle>
          <DrawerDescription>{t('savedTables.drawerDescription')}</DrawerDescription>
        </div>
        <div className="flex items-center justify-between border-b border-primary/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Workspace className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold">{t('savedTables.title')}</span>
            {(items.length > 0 || draftItems.length > 0) && (
              <span className="min-w-[1.5rem] rounded-full bg-primary/10 px-2 py-0.5 text-center text-xs font-medium tabular-nums text-primary">
                {items.length + draftItems.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {onCreateDraft && (
              <Button
                variant="ghost"
                size="icon"
                className={drawerIconButtonClass}
                onClick={() => onCreateDraft()}
                aria-label={t('savedTables.createDraft')}
              >
                <FilePlus className="h-3.5 w-3.5" />
              </Button>
            )}
            {onCreateFolder && (
              <Button
                variant="ghost"
                size="icon"
                className={drawerIconButtonClass}
                onClick={() => onCreateFolder()}
                aria-label={t('savedTables.createFolder')}
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </Button>
            )}
            <DrawerClose asChild>
              <Button
                variant="ghost"
                size="icon"
                className={drawerIconButtonClass}
                aria-label={t('savedTables.close')}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </DrawerClose>
          </div>
        </div>

        {!error && showSearchWhenEmpty && (
          <div className="border-b border-primary/10 px-3 py-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t('savedTables.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={isLoading || !canSearch}
                className="h-8 pl-8 text-xs disabled:cursor-not-allowed disabled:opacity-70"
                data-testid="saved-tables-search"
              />
            </div>
          </div>
        )}

        <div className="lm-scroll-gutter flex-1 overflow-y-auto p-3">
          {isLoading && (
            <output
              aria-live="polite"
              aria-busy="true"
              className="px-2 py-3 text-xs text-muted-foreground"
            >
              {t('savedTables.loading')}
            </output>
          )}
          {!isLoading && error && (
            <div role="alert" className="px-2 py-3 text-xs text-destructive">
              {error}
            </div>
          )}
          {!isLoading && !error && allItems.length === 0 && (
            <div className="px-2 py-3 text-xs text-muted-foreground">
              {t('savedTables.emptyHint')}
            </div>
          )}
          {!isLoading && !error && allItems.length > 0 && filteredItems.length === 0 && (
            <div className="px-2 py-3 text-xs text-muted-foreground">
              {t('savedTables.noMatch')}
            </div>
          )}

          {!isLoading && !error && hasVisibleContent && (
            <WorkspaceTreeView
              controls={treeControls}
              folderActions={{
                create: onCreateFolder,
                rename: onRenameFolder,
                delete: onDeleteFolder,
              }}
              renderTableList={renderTableList}
              rootDropZoneTestId="root-dropzone"
              dragFeedbackTestId="saved-tables-drag-feedback"
            />
          )}
        </div>
      </>
    );
  },
);

SavedTablesDrawerBody.displayName = 'SavedTablesDrawerBody';

export const SavedTablesDrawer = memo<SavedTablesDrawerProps>(({ open, onOpenChange, ...rest }) => {
  const treeState = useWorkspaceTreeState();

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="flex h-full flex-col p-0">
        <SavedTablesDrawerBody {...rest} treeState={treeState} />
      </DrawerContent>
    </Drawer>
  );
});

SavedTablesDrawer.displayName = 'SavedTablesDrawer';
