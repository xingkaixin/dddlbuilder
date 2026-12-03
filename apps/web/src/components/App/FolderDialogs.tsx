import { memo, useReducer, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { FieldMessage } from '@/components/ui/field-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FolderTreeNode } from '@/hooks/useFolders';
import { useTranslation } from 'react-i18next';

interface FolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'rename';
  parentFolder?: FolderTreeNode | null;
  targetFolder?: FolderTreeNode | null;
  onConfirm: (name: string) => Promise<void>;
}

type FolderFormState = { name: string; error: string; loading: boolean };

type FolderFormEvent =
  | { type: 'nameChanged'; name: string }
  | { type: 'submitStarted' }
  | { type: 'submitFailed'; error: string }
  | { type: 'submitSettled' };

function folderFormReducer(state: FolderFormState, event: FolderFormEvent): FolderFormState {
  switch (event.type) {
    case 'nameChanged':
      return { ...state, name: event.name, error: '' };
    case 'submitStarted':
      return { ...state, loading: true, error: '' };
    case 'submitFailed':
      return { ...state, error: event.error };
    case 'submitSettled':
      return { ...state, loading: false };
  }
}

const deletingReducer = (_deleting: boolean, event: 'started' | 'settled') => event === 'started';

export const FolderDialog = memo<FolderDialogProps>(
  ({ open, onOpenChange, mode, parentFolder, targetFolder, onConfirm }) => {
    const { t } = useTranslation();

    const [{ name, error, loading }, dispatch] = useReducer(
      folderFormReducer,
      mode === 'rename' && targetFolder ? targetFolder.name : '',
      (initialName): FolderFormState => ({ name: initialName, error: '', loading: false }),
    );

    const handleConfirm = useCallback(async () => {
      if (loading) return;
      const trimmed = name.trim();

      if (!trimmed) {
        dispatch({ type: 'submitFailed', error: t('savedTables.folderDialog.nameRequired') });

        return;
      }

      dispatch({ type: 'submitStarted' });

      try {
        await onConfirm(trimmed);
        onOpenChange(false);
      } catch (err) {
        dispatch({
          type: 'submitFailed',
          error: err instanceof Error ? err.message : t('savedTables.folderDialog.actionFailed'),
        });
      } finally {
        dispatch({ type: 'submitSettled' });
      }
    }, [loading, name, onConfirm, onOpenChange, t]);

    const title =
      mode === 'create'
        ? t('savedTables.folderDialog.createTitle')
        : t('savedTables.folderDialog.renameTitle');
    const description =
      mode === 'create'
        ? parentFolder
          ? t('savedTables.folderDialog.createInParent', {
              name: parentFolder.name,
            })
          : t('savedTables.folderDialog.createRoot')
        : t('savedTables.folderDialog.renameDescription', {
            name: targetFolder?.name ?? '',
          });

    return (
      <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="folder-name">{t('savedTables.folderDialog.nameLabel')}</Label>
              <Input
                id="folder-name"
                value={name}
                onChange={(e) => dispatch({ type: 'nameChanged', name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    void handleConfirm();
                  }
                }}
                placeholder={t('savedTables.folderDialog.namePlaceholder')}
                autoFocus
              />
              <FieldMessage error={error} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              {t('savedTables.folderDialog.cancel')}
            </Button>
            <Button
              onClick={handleConfirm}
              loading={loading}
              loadingLabel={t('savedTables.folderDialog.processing')}
            >
              {t('savedTables.folderDialog.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  },
);

FolderDialog.displayName = 'FolderDialog';

interface DeleteFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder: FolderTreeNode | null;
  tableCount: number;
  onConfirm: () => Promise<boolean>;
}

export const DeleteFolderDialog = memo<DeleteFolderDialogProps>(
  ({ open, onOpenChange, folder, tableCount, onConfirm }) => {
    const { t } = useTranslation();
    const [loading, dispatchDeleting] = useReducer(deletingReducer, false);

    const handleConfirm = useCallback(async () => {
      if (loading) return;
      dispatchDeleting('started');

      try {
        if (await onConfirm()) {
          onOpenChange(false);
        }
      } finally {
        dispatchDeleting('settled');
      }
    }, [loading, onConfirm, onOpenChange]);

    if (!folder) return null;

    const hasContent = tableCount > 0 || folder.children.length > 0;

    return (
      <AlertDialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('savedTables.deleteFolderDialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('savedTables.deleteFolderDialog.description', {
                name: folder.name,
              })}
              {hasContent && (
                <>
                  <br />
                  <span className="text-[var(--warning)]">
                    {t('savedTables.deleteFolderDialog.contentPrefix')}
                    {tableCount > 0 &&
                      t('savedTables.deleteFolderDialog.containsTables', {
                        count: tableCount,
                      })}
                    {tableCount > 0 &&
                      folder.children.length > 0 &&
                      t('savedTables.deleteFolderDialog.and')}
                    {folder.children.length > 0 &&
                      t('savedTables.deleteFolderDialog.containsChildren', {
                        count: folder.children.length,
                      })}
                    {t('savedTables.deleteFolderDialog.contentSuffix')}
                  </span>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>
              {t('savedTables.deleteFolderDialog.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirm();
              }}
              disabled={loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading
                ? t('savedTables.deleteFolderDialog.deleting')
                : t('savedTables.deleteFolderDialog.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  },
);

DeleteFolderDialog.displayName = 'DeleteFolderDialog';
