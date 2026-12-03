import { memo, useReducer, useCallback, useMemo } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronRight,
  DragDropVerticalIcon,
  Folder,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Trash2,
} from '@/components/icons';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { FolderTreeNode } from '@/hooks/useFolders';
import { useTranslation } from 'react-i18next';
import { toFolderDragId } from './saved-tables/dnd';

interface FolderTreeProps {
  folders: FolderTreeNode[];
  expandedFolders: Set<string>;
  selectedFolderId?: string | null;
  dragDisabled?: boolean;
  onToggleFolder: (folderId: string) => void;
  onSelectFolder: (folderId: string | undefined) => void;
  onCreateFolder: (parentId?: string) => void;
  onRenameFolder: (folder: FolderTreeNode) => void;
  onDeleteFolder: (folder: FolderTreeNode) => void;
  renderTables: (folderId?: string, depth?: number) => React.ReactNode;
}

interface FolderNodeProps {
  folder: FolderTreeNode;
  depth: number;
  level: number;
  isExpanded: boolean;
  isSelected: boolean;
  dragDisabled: boolean;
  onToggle: () => void;
  onSelect: () => void;
  onCreateSubfolder: () => void;
  onRename: () => void;
  onDelete: () => void;
  children?: React.ReactNode;
}

const drawerInteractiveButtonClass =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50';

const FolderNode = memo<FolderNodeProps>(
  ({
    folder,
    depth,
    level,
    isExpanded,
    isSelected,
    dragDisabled,
    onToggle,
    onSelect,
    onCreateSubfolder,
    onRename,
    onDelete,
    children,
  }) => {
    const { t } = useTranslation();
    const hasChildren = folder.children.length > 0 || (folder.tableCount && folder.tableCount > 0);
    const dragId = toFolderDragId(folder.id);

    const { setNodeRef: setDropRef, isOver } = useDroppable({
      id: dragId,
      disabled: dragDisabled,
    });
    const {
      attributes,
      listeners,
      setNodeRef: setDragRef,
      transform,
    } = useDraggable({
      id: dragId,
      disabled: dragDisabled,
    });
    const setNodeRef = useCallback(
      (node: HTMLDivElement | null) => {
        setDropRef(node);
        setDragRef(node);
      },
      [setDropRef, setDragRef],
    );

    return (
      <div
        role="treeitem"
        aria-expanded={hasChildren ? isExpanded : undefined}
        aria-level={level}
        aria-selected={isSelected}
        tabIndex={isSelected ? 0 : -1}
      >
        <div
          ref={setNodeRef}
          className={cn(
            'group flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-[13px] leading-5 transition-colors hover:bg-accent focus-within:bg-accent',
            isSelected && 'bg-accent',
            isOver && !dragDisabled && 'ring-1 ring-primary bg-primary/10',
          )}
          style={{
            paddingLeft: `${depth * 16 + 8}px`,
            transform: CSS.Transform.toString(transform),
          }}
          data-testid={`folder-row:${folder.id}`}
        >
          <button
            type="button"
            className={cn(
              'inline-flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
              drawerInteractiveButtonClass,
              dragDisabled && 'cursor-not-allowed opacity-40 hover:bg-transparent',
            )}
            aria-label={t('savedTables.dragFolder')}
            disabled={dragDisabled}
            {...attributes}
            {...listeners}
            data-testid={`drag-handle-folder:${folder.id}`}
          >
            <DragDropVerticalIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
              drawerInteractiveButtonClass,
              !hasChildren && 'invisible',
            )}
            onClick={onToggle}
            aria-label={
              isExpanded
                ? t('savedTables.collapseFolder', { name: folder.name })
                : t('savedTables.expandFolder', { name: folder.name })
            }
          >
            <ChevronRight
              className={cn(
                'h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none',
                isExpanded && 'rotate-90',
              )}
            />
          </button>

          <button
            type="button"
            className={cn(
              'flex flex-1 items-center gap-1 rounded-sm text-left',
              drawerInteractiveButtonClass,
            )}
            onClick={onSelect}
          >
            <Folder
              className="h-4 w-4 text-amber-500"
              data-state={isExpanded ? 'open' : undefined}
            />
            <span className="flex-1 truncate font-normal">{folder.name}</span>
            {folder.tableCount !== undefined && folder.tableCount > 0 && (
              <span className="tabular-nums text-xs text-muted-foreground">
                {folder.tableCount}
              </span>
            )}
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  'touch-reveal h-6 w-6 text-muted-foreground opacity-70 transition-opacity hover:text-foreground group-hover:opacity-100',
                  drawerInteractiveButtonClass,
                )}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={onCreateSubfolder}>
                <FolderPlus className="mr-2 h-4 w-4" />
                {t('savedTables.createSubfolder')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onRename}>
                <Pencil className="mr-2 h-4 w-4" />
                {t('savedTables.rename')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {t('savedTables.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div
          className="lm-collapse"
          data-open={isExpanded ? 'true' : 'false'}
          aria-hidden={!isExpanded}
          inert={!isExpanded}
        >
          <fieldset className="lm-collapse__inner m-0 min-w-0 border-0 p-0">{children}</fieldset>
        </div>
      </div>
    );
  },
);
FolderNode.displayName = 'FolderNode';

export const FolderTree = memo<FolderTreeProps>(
  ({
    folders,
    expandedFolders,
    selectedFolderId,
    dragDisabled = false,
    onToggleFolder,
    onSelectFolder,
    onCreateFolder,
    onRenameFolder,
    onDeleteFolder,
    renderTables,
  }) => {
    const { t } = useTranslation();

    const renderFolder = useCallback(
      function renderFolder(
        folder: FolderTreeNode,
        depth: number,
        hiddenByAncestor = false,
      ): React.ReactNode {
        const isExpanded = expandedFolders.has(folder.id);
        const isSelected = selectedFolderId === folder.id;
        const childrenHidden = hiddenByAncestor || !isExpanded;

        return (
          <FolderNode
            key={folder.id}
            folder={folder}
            depth={depth}
            level={depth + 1}
            isExpanded={isExpanded}
            isSelected={isSelected}
            dragDisabled={dragDisabled || hiddenByAncestor}
            onToggle={() => onToggleFolder(folder.id)}
            onSelect={() => onSelectFolder(folder.id)}
            onCreateSubfolder={() => onCreateFolder(folder.id)}
            onRename={() => onRenameFolder(folder)}
            onDelete={() => onDeleteFolder(folder)}
          >
            {folder.children.map((child) => renderFolder(child, depth + 1, childrenHidden))}
            {renderTables(folder.id, depth)}
          </FolderNode>
        );
      },
      [
        expandedFolders,
        selectedFolderId,
        dragDisabled,
        onToggleFolder,
        onSelectFolder,
        onCreateFolder,
        onRenameFolder,
        onDeleteFolder,
        renderTables,
      ],
    );

    return (
      <div className="space-y-0.5">
        {folders.length > 0 && (
          <div role="tree" aria-label={t('savedTables.folderTreeAria')} className="space-y-0.5">
            {folders.map((folder) => renderFolder(folder, 0))}
          </div>
        )}

        {renderTables(undefined, 0)}
      </div>
    );
  },
);

FolderTree.displayName = 'FolderTree';

type FolderExpansionEvent =
  | { type: 'folderToggled'; folderId: string }
  | { type: 'folderExpanded'; folderId: string };

function collapsedFoldersReducer(collapsed: Set<string>, event: FolderExpansionEvent): Set<string> {
  switch (event.type) {
    case 'folderToggled': {
      const next = new Set(collapsed);

      if (next.has(event.folderId)) next.delete(event.folderId);
      else next.add(event.folderId);

      return next;
    }

    case 'folderExpanded': {
      if (!collapsed.has(event.folderId)) return collapsed;
      const next = new Set(collapsed);
      next.delete(event.folderId);

      return next;
    }
  }
}

const createCollapsedFolders = () => new Set<string>();

export function useFolderExpansion() {
  const [collapsedFolders, dispatch] = useReducer(
    collapsedFoldersReducer,
    undefined,
    createCollapsedFolders,
  );

  const toggleFolder = useCallback(
    (folderId: string) => dispatch({ type: 'folderToggled', folderId }),
    [],
  );

  const expandFolder = useCallback(
    (folderId: string) => dispatch({ type: 'folderExpanded', folderId }),
    [],
  );

  return { collapsedFolders, toggleFolder, expandFolder };
}

export function useExpandedFolders(folders: FolderTreeNode[], collapsedFolders: Set<string>) {
  return useMemo(() => {
    const expanded = new Set<string>();

    const visit = (nodes: FolderTreeNode[]) => {
      for (const folder of nodes) {
        if (!collapsedFolders.has(folder.id)) expanded.add(folder.id);
        visit(folder.children);
      }
    };
    visit(folders);

    return expanded;
  }, [folders, collapsedFolders]);
}
