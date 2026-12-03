import { memo, useCallback, useId, useReducer, useRef, type RefObject } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { getCanonicalBaseType } from '@ddlbuilder/ddl-core';
import type { DatabaseType, EnumValueMeta, FieldRow } from '@ddlbuilder/shared-types';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronDown, ChevronUp, Pencil, Trash2 } from '@/components/icons';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { getDefaultKindLabel, getOnUpdateLabel } from '@/i18n/fieldEnums';
import { cn } from '@/lib/utils';
import { getUiDefaultKindOptions, getUiOnUpdateOptions, toStringSafe } from '@/utils/helpers';
import { LOGICAL_ENUM_BASES } from './columns';
import { EnumSetEditor } from './EnumSetEditor';
import type { UpdateEditableField } from './useFieldRowMutations';

const QUICK_FIELD_TYPES = [
  'BIGINT',
  'INT',
  'TINYINT(1)',
  'VARCHAR(64)',
  'VARCHAR(255)',
  'DECIMAL(10,2)',
  'TEXT',
  'TIMESTAMP',
] as const;

const DESKTOP_EDITOR_BREAKPOINT = 640;

type DraftFieldKey = 'fieldName' | 'fieldType';

type RowDrafts = {
  rowId: string;
  fieldName?: string;
  fieldType?: string;
};

type SheetDialogState = {
  enumEditorOpen: boolean;
  deleteConfirmOpen: boolean;
  drafts: RowDrafts | null;
};

type SheetDialogEvent =
  | { type: 'draftChanged'; rowId: string; field: DraftFieldKey; value: string }
  | { type: 'draftCleared'; field: DraftFieldKey }
  | { type: 'enumEditorToggled'; open: boolean }
  | { type: 'deleteConfirmToggled'; open: boolean }
  | { type: 'sheetReset' };

function sheetDialogReducer(state: SheetDialogState, event: SheetDialogEvent): SheetDialogState {
  switch (event.type) {
    case 'draftChanged': {
      const base: RowDrafts =
        state.drafts?.rowId === event.rowId ? { ...state.drafts } : { rowId: event.rowId };
      base[event.field] = event.value;

      return { ...state, drafts: base };
    }

    case 'draftCleared': {
      if (!state.drafts || state.drafts[event.field] === undefined) return state;
      const next: RowDrafts = { ...state.drafts };
      delete next[event.field];
      const hasRemaining = next.fieldName !== undefined || next.fieldType !== undefined;

      return { ...state, drafts: hasRemaining ? next : null };
    }

    case 'enumEditorToggled':
      return { ...state, enumEditorOpen: event.open };
    case 'deleteConfirmToggled':
      return { ...state, deleteConfirmOpen: event.open };
    case 'sheetReset':
      return initialSheetDialogState;
  }
}

const initialSheetDialogState: SheetDialogState = {
  enumEditorOpen: false,
  deleteConfirmOpen: false,
  drafts: null,
};

interface MobileFieldEditorSheetProps {
  row: FieldRow | null;
  rowIndex: number;
  totalRows: number;
  warnings: string[];
  dbType: DatabaseType;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onUpdateField: UpdateEditableField;
  onUpdateEnumValues: (rowIndex: number, fieldType: string, enumMeta: EnumValueMeta[]) => void;
  onRemoveRow: (rowIndex: number) => void;
}

export const MobileFieldEditorSheet = memo<MobileFieldEditorSheetProps>(
  ({
    row,
    rowIndex,
    totalRows,
    warnings,
    dbType,
    containerRef,
    onClose,
    onNavigate,
    onUpdateField,
    onUpdateEnumValues,
    onRemoveRow,
  }) => {
    const { t } = useTranslation();
    const popupRef = useRef<HTMLDivElement | null>(null);
    const skipNextBlurFieldRef = useRef<DraftFieldKey | null>(null);
    const suppressedEscapeEventRef = useRef<Event | null>(null);

    const [{ enumEditorOpen, deleteConfirmOpen, drafts }, dispatch] = useReducer(
      sheetDialogReducer,
      initialSheetDialogState,
    );

    const nameId = useId();
    const commentId = useId();
    const typeId = useId();
    const nullableId = useId();
    const defaultKindId = useId();
    const defaultValueId = useId();
    const onUpdateId = useId();

    const open = row !== null && rowIndex >= 0;
    const committedName = row ? toStringSafe(row.fieldName) : '';
    const fieldComment = row ? toStringSafe(row.fieldComment) : '';
    const committedType = row ? toStringSafe(row.fieldType) : '';
    const activeNameDraft = row && drafts?.rowId === row.id ? drafts.fieldName : undefined;
    const activeTypeDraft = row && drafts?.rowId === row.id ? drafts.fieldType : undefined;
    const displayedName = activeNameDraft ?? committedName;
    const displayedType = activeTypeDraft ?? committedType;
    const normalizedType = displayedType.trim().toUpperCase();
    const canonical = getCanonicalBaseType(committedType);
    const isEnumOrSet = canonical === 'enum' || canonical === 'set';
    const isLogicalEnum = !isEnumOrSet && LOGICAL_ENUM_BASES.has(canonical);
    const enumCount = row?.enumMeta?.length ?? 0;

    const defaultKind = row?.defaultKind ?? 'none';
    const defaultKindOptions = getUiDefaultKindOptions(dbType, canonical);
    const defaultValueDisabled = defaultKind !== 'constant' && defaultKind !== 'expression';
    const onUpdateOptions = getUiOnUpdateOptions(dbType, canonical);
    const onUpdateDisabled = defaultKind === 'uuid' || onUpdateOptions.length <= 1;
    const hasContent = Boolean(displayedName.trim() || fieldComment.trim());

    const commitFieldName = useCallback(() => {
      if (!row || activeNameDraft === undefined) return;
      dispatch({ type: 'draftCleared', field: 'fieldName' });

      if (activeNameDraft !== committedName) {
        onUpdateField(rowIndex, 'fieldName', activeNameDraft);
      }
    }, [activeNameDraft, committedName, onUpdateField, row, rowIndex]);

    const commitFieldType = useCallback(() => {
      if (!row || activeTypeDraft === undefined) return;
      dispatch({ type: 'draftCleared', field: 'fieldType' });

      if (activeTypeDraft !== committedType) {
        onUpdateField(rowIndex, 'fieldType', activeTypeDraft);
      }
    }, [activeTypeDraft, committedType, onUpdateField, row, rowIndex]);

    const flushDrafts = useCallback(() => {
      commitFieldName();
      commitFieldType();
    }, [commitFieldName, commitFieldType]);

    const handleClose = useCallback(() => {
      flushDrafts();
      skipNextBlurFieldRef.current = null;
      suppressedEscapeEventRef.current = null;
      dispatch({ type: 'sheetReset' });
      onClose();
    }, [flushDrafts, onClose]);

    // Close the portal sheet if the editor container widens past the mobile breakpoint.
    const attachDesktopGuard = useCallback(
      (node: HTMLDivElement | null) => {
        if (!node) return undefined;

        const editorSurface = containerRef.current?.closest<HTMLElement>(
          '[data-testid="editor-surface"]',
        );

        if (!editorSurface || !globalThis.ResizeObserver) return undefined;

        const closeIfDesktop = (width: number) => {
          if (width >= DESKTOP_EDITOR_BREAKPOINT) {
            handleClose();
          }
        };

        closeIfDesktop(editorSurface.getBoundingClientRect().width);

        const observer = new ResizeObserver((entries) => {
          for (const entry of entries) {
            closeIfDesktop(entry.contentRect.width);
          }
        });

        observer.observe(editorSurface);

        return () => observer.disconnect();
      },
      [containerRef, handleClose],
    );

    const handleNavigate = useCallback(
      (nextIndex: number) => {
        flushDrafts();
        skipNextBlurFieldRef.current = null;
        suppressedEscapeEventRef.current = null;
        dispatch({ type: 'sheetReset' });
        onNavigate(nextIndex);
      },
      [flushDrafts, onNavigate],
    );

    const handleDraftBlur = (field: DraftFieldKey) => {
      if (skipNextBlurFieldRef.current === field) {
        skipNextBlurFieldRef.current = null;

        return;
      }

      if (field === 'fieldName') commitFieldName();
      else commitFieldType();
    };

    const handleDraftKeyDown = (
      field: DraftFieldKey,
      event: React.KeyboardEvent<HTMLInputElement>,
    ) => {
      // Safari can emit key='Enter' with isComposing=false and keyCode=229 while confirming IME input.
      if (
        event.nativeEvent.isComposing ||
        event.key === 'Process' ||
        event.nativeEvent.keyCode === 229
      ) {
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        skipNextBlurFieldRef.current = field;

        if (field === 'fieldName') commitFieldName();
        else commitFieldType();

        event.currentTarget.blur();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        skipNextBlurFieldRef.current = field;
        suppressedEscapeEventRef.current = event.nativeEvent;
        dispatch({ type: 'draftCleared', field });
        event.currentTarget.blur();
        popupRef.current?.focus();
      }
    };

    const handleDeleteClick = () => {
      flushDrafts();

      if (hasContent) {
        dispatch({ type: 'deleteConfirmToggled', open: true });

        return;
      }

      dispatch({ type: 'sheetReset' });
      onRemoveRow(rowIndex);
      onClose();
    };

    return (
      <>
        <DialogPrimitive.Root
          open={open}
          onOpenChange={(nextOpen, eventDetails) => {
            if (!nextOpen) {
              if (
                eventDetails.reason === 'escape-key' &&
                eventDetails.event === suppressedEscapeEventRef.current
              ) {
                suppressedEscapeEventRef.current = null;
                eventDetails.cancel();

                return;
              }

              handleClose();
            }
          }}
        >
          <DialogPrimitive.Portal>
            <DialogPrimitive.Backdrop className="t-base-overlay fixed inset-0 z-50 bg-black/25 dark:bg-black/50" />
            <DialogPrimitive.Popup
              ref={popupRef}
              tabIndex={-1}
              initialFocus={popupRef}
              data-testid="mobile-field-editor-sheet"
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[84dvh] flex-col rounded-t-2xl border-t bg-background shadow-2xl outline-none transition-transform duration-200 ease-out data-ending-style:pointer-events-none data-ending-style:translate-y-full data-starting-style:translate-y-full motion-reduce:transition-none"
            >
              {row && (
                <>
                  <div
                    ref={attachDesktopGuard}
                    className="mx-auto mt-2.5 mb-1 h-1 w-9 shrink-0 rounded-full bg-border"
                    aria-hidden
                  />
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 pb-3 pt-1">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 touch-manipulation"
                        disabled={rowIndex <= 0}
                        onClick={() => handleNavigate(rowIndex - 1)}
                        aria-label={t('dataTable.mobile.prevField')}
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 touch-manipulation"
                        disabled={rowIndex >= totalRows - 1}
                        onClick={() => handleNavigate(rowIndex + 1)}
                        aria-label={t('dataTable.mobile.nextField')}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="min-w-0 flex-1 text-center">
                      <DialogPrimitive.Title className="truncate font-mono text-sm font-semibold text-foreground">
                        {displayedName.trim() || t('dataTable.mobile.unnamedField')}
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="text-xs tabular-nums text-muted-foreground">
                        {t('dataTable.mobile.sheetPosition', {
                          current: rowIndex + 1,
                          total: totalRows,
                        })}
                      </DialogPrimitive.Description>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      className="h-9 px-3.5 text-sm touch-manipulation"
                      onClick={handleClose}
                    >
                      {t('dataTable.mobile.done')}
                    </Button>
                  </div>

                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
                    <div
                      className="lm-collapse"
                      data-open={warnings.length > 0 ? 'true' : 'false'}
                      aria-hidden={warnings.length === 0}
                    >
                      <div className="lm-collapse__inner">
                        {warnings.length > 0 && (
                          <div
                            role="status"
                            className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200"
                          >
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            <span>{warnings.join(' · ')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={nameId} className="text-xs font-medium text-muted-foreground">
                        {t('dataTable.headers.fieldName')}
                      </Label>
                      <Input
                        id={nameId}
                        value={displayedName}
                        onChange={(event) =>
                          dispatch({
                            type: 'draftChanged',
                            rowId: row.id,
                            field: 'fieldName',
                            value: event.target.value,
                          })
                        }
                        onBlur={() => handleDraftBlur('fieldName')}
                        onKeyDown={(event) => handleDraftKeyDown('fieldName', event)}
                        placeholder={t('dataTable.placeholder.fieldName')}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="done"
                        data-1p-ignore="true"
                        data-op-ignore="true"
                        className="h-11 font-mono text-base"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={commentId}
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t('dataTable.headers.fieldComment')}
                      </Label>
                      <Input
                        id={commentId}
                        value={fieldComment}
                        onChange={(event) =>
                          onUpdateField(rowIndex, 'fieldComment', event.target.value)
                        }
                        placeholder={t('dataTable.placeholder.fieldComment')}
                        autoComplete="off"
                        enterKeyHint="done"
                        data-1p-ignore="true"
                        data-op-ignore="true"
                        className="h-11 text-base"
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex min-h-7 items-center justify-between gap-2">
                        <Label
                          htmlFor={typeId}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          {t('dataTable.headers.fieldType')}
                        </Label>
                        {(isEnumOrSet || isLogicalEnum) && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1 px-2 text-xs text-primary touch-manipulation"
                            onClick={() => {
                              flushDrafts();
                              dispatch({ type: 'enumEditorToggled', open: true });
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                            {enumCount > 0
                              ? t('dataTable.mobile.enumCount', { count: enumCount })
                              : t('dataTable.mobile.configureEnum')}
                          </Button>
                        )}
                      </div>
                      <Input
                        id={typeId}
                        value={displayedType}
                        onChange={(event) =>
                          dispatch({
                            type: 'draftChanged',
                            rowId: row.id,
                            field: 'fieldType',
                            value: event.target.value,
                          })
                        }
                        onBlur={() => handleDraftBlur('fieldType')}
                        onKeyDown={(event) => handleDraftKeyDown('fieldType', event)}
                        placeholder={t('dataTable.placeholder.fieldType')}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="done"
                        data-1p-ignore="true"
                        data-op-ignore="true"
                        className="h-11 font-mono text-base"
                      />
                      <div
                        className="flex flex-wrap gap-1.5"
                        role="group"
                        aria-label={t('dataTable.mobile.quickTypes')}
                      >
                        {QUICK_FIELD_TYPES.map((preset) => {
                          const active = normalizedType === preset;

                          return (
                            <button
                              key={preset}
                              type="button"
                              aria-pressed={active}
                              onPointerDown={() => {
                                skipNextBlurFieldRef.current = 'fieldType';
                              }}
                              onPointerCancel={() => {
                                if (skipNextBlurFieldRef.current === 'fieldType') {
                                  skipNextBlurFieldRef.current = null;
                                }
                              }}
                              onClick={() => {
                                skipNextBlurFieldRef.current = null;
                                dispatch({ type: 'draftCleared', field: 'fieldType' });
                                onUpdateField(rowIndex, 'fieldType', preset);
                              }}
                              className={cn(
                                'h-8 rounded-full border px-2.5 font-mono text-xs transition-colors touch-manipulation select-none active:scale-95',
                                active
                                  ? 'border-primary bg-primary/12 font-semibold text-primary'
                                  : 'border-border bg-muted/40 text-muted-foreground',
                              )}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3 py-2.5">
                      <div className="min-w-0">
                        <Label htmlFor={nullableId} className="text-sm font-medium text-foreground">
                          {t('dataTable.headers.nullable')}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {t('dataTable.mobile.nullableHint')}
                        </p>
                      </div>
                      <Switch
                        id={nullableId}
                        checked={Boolean(row.nullable)}
                        onCheckedChange={(checked) => onUpdateField(rowIndex, 'nullable', checked)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label
                          htmlFor={defaultKindId}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          {t('dataTable.headers.defaultKind')}
                        </Label>
                        <select
                          id={defaultKindId}
                          value={defaultKind}
                          onChange={(event) =>
                            onUpdateField(rowIndex, 'defaultKind', event.target.value)
                          }
                          className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {defaultKindOptions.map((option) => (
                            <option key={option} value={option}>
                              {getDefaultKindLabel(option, t)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label
                          htmlFor={defaultValueId}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          {t('dataTable.headers.defaultValue')}
                        </Label>
                        <Input
                          id={defaultValueId}
                          value={toStringSafe(row.defaultValue)}
                          disabled={defaultValueDisabled}
                          onChange={(event) =>
                            onUpdateField(rowIndex, 'defaultValue', event.target.value)
                          }
                          placeholder={
                            defaultValueDisabled ? '' : t('dataTable.placeholder.defaultValue')
                          }
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          enterKeyHint="done"
                          data-1p-ignore="true"
                          data-op-ignore="true"
                          className="h-11 font-mono text-base"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={onUpdateId}
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t('dataTable.headers.onUpdate')}
                      </Label>
                      <select
                        id={onUpdateId}
                        value={row.onUpdate ?? 'none'}
                        disabled={onUpdateDisabled}
                        onChange={(event) =>
                          onUpdateField(rowIndex, 'onUpdate', event.target.value)
                        }
                        className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {onUpdateDisabled ? (
                          <option value="none">{getOnUpdateLabel('none', t)}</option>
                        ) : (
                          onUpdateOptions.map((option) => (
                            <option key={option} value={option}>
                              {getOnUpdateLabel(option, t)}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 w-full gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive touch-manipulation"
                      onClick={handleDeleteClick}
                    >
                      <Trash2 className="h-4 w-4" />
                      {t('dataTable.mobile.deleteField')}
                    </Button>
                  </div>
                </>
              )}
            </DialogPrimitive.Popup>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>

        {row && enumEditorOpen && (
          <EnumSetEditor
            open={enumEditorOpen}
            onOpenChange={(nextOpen) => dispatch({ type: 'enumEditorToggled', open: nextOpen })}
            fieldType={committedType}
            enumMeta={row.enumMeta}
            onSave={(nextType, meta) => onUpdateEnumValues(rowIndex, nextType, meta)}
            mode={isEnumOrSet ? 'native' : 'logical'}
          />
        )}

        <AlertDialog
          open={deleteConfirmOpen}
          onOpenChange={(nextOpen) => dispatch({ type: 'deleteConfirmToggled', open: nextOpen })}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('dataTable.rowActions.removeFieldRow')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('dataTable.rowActions.removeFieldRowConfirm')}
                <br />
                <span className="mt-2 block text-foreground">
                  {t('dataTable.rowActions.fieldName', {
                    name: displayedName || t('dataTable.rowActions.empty'),
                  })}
                </span>
                <span className="block text-foreground">
                  {t('dataTable.rowActions.fieldComment', {
                    comment: fieldComment || t('dataTable.rowActions.empty'),
                  })}
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('dataTable.rowActions.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  dispatch({ type: 'sheetReset' });
                  onRemoveRow(rowIndex);
                  onClose();
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {t('dataTable.rowActions.confirmDelete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  },
);

MobileFieldEditorSheet.displayName = 'MobileFieldEditorSheet';
