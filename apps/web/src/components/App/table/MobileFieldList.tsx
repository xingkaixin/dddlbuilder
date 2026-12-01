import { memo, useCallback, useMemo, useReducer, useRef } from 'react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { getCanonicalBaseType, getSqlIdentifierKey } from '@ddlbuilder/ddl-core';
import type { DatabaseType, EnumValueMeta, FieldRow } from '@ddlbuilder/shared-types';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ChevronRight, DragDropVerticalIcon, Plus } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { getDefaultKindLabel, getOnUpdateLabel } from '@/i18n/fieldEnums';
import { cn } from '@/lib/utils';
import { useEditorStore } from '@/stores/editorStore';
import { toStringSafe } from '@/utils/helpers';
import { MobileFieldEditorSheet } from './MobileFieldEditorSheet';
import type { UpdateEditableField } from './useFieldRowMutations';
import { useSortableFieldRows } from './useSortableFieldRows';

type MobileListState = {
  editingRowId: string | null;
  reorderMode: boolean;
};

type MobileListEvent =
  | { type: 'rowOpened'; rowId: string }
  | { type: 'sheetClosed' }
  | { type: 'reorderToggled' };

function mobileListReducer(state: MobileListState, event: MobileListEvent): MobileListState {
  switch (event.type) {
    case 'rowOpened':
      return { ...state, editingRowId: event.rowId };
    case 'sheetClosed':
      return { ...state, editingRowId: null };
    case 'reorderToggled':
      return { editingRowId: null, reorderMode: !state.reorderMode };
  }
}

const initialMobileListState: MobileListState = {
  editingRowId: null,
  reorderMode: false,
};

interface MobileFieldListProps {
  rows: FieldRow[];
  setRows: (next: FieldRow[] | ((prev: FieldRow[]) => FieldRow[])) => void;
  rowWarnings: string[][];
  dbType: DatabaseType;
  highlightedRowIndex?: number | null;
  onSelectFieldId: (rowId: string | null) => void;
  onUpdateField: UpdateEditableField;
  onUpdateEnumValues: (rowIndex: number, fieldType: string, enumMeta: EnumValueMeta[]) => void;
  onAddSingleRow: () => { rowIndex: number; rowId: string } | null;
  onRemoveRow: (rowIndex: number) => void;
  onDragResult: (result: { moved: boolean }) => void;
}

interface MobileFieldRowItemProps {
  row: FieldRow;
  rowIndex: number;
  warnings: string[];
  isPrimaryKey: boolean;
  isUniqueKey: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  reorderMode: boolean;
  dragLabel: string;
  onOpen: (rowIndex: number, rowId: string) => void;
}

const MobileFieldRowItem = memo<MobileFieldRowItemProps>(function MobileFieldRowItem({
  row,
  rowIndex,
  warnings,
  isPrimaryKey,
  isUniqueKey,
  isSelected,
  isHighlighted,
  reorderMode,
  dragLabel,
  onOpen,
}) {
  const { t } = useTranslation();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: row.id,
    disabled: !reorderMode,
  });

  const fieldName = toStringSafe(row.fieldName).trim();
  const fieldComment = toStringSafe(row.fieldComment).trim();
  const fieldType = toStringSafe(row.fieldType).trim();
  const canonical = getCanonicalBaseType(fieldType);

  const hasEnumMeta =
    canonical === 'enum' || canonical === 'set' || (row.enumMeta?.length ?? 0) > 0;

  const summaryParts: string[] = [];

  if (fieldComment) {
    summaryParts.push(fieldComment);
  }

  summaryParts.push(
    row.nullable ? t('dataTable.mobile.nullableShort') : t('dataTable.mobile.notNullShort'),
  );

  if (row.defaultKind === 'constant' || row.defaultKind === 'expression') {
    const val = toStringSafe(row.defaultValue).trim();

    if (val) summaryParts.push(`DEFAULT ${val}`);
  } else if (row.defaultKind && row.defaultKind !== 'none') {
    summaryParts.push(getDefaultKindLabel(row.defaultKind, t));
  }

  if (row.onUpdate && row.onUpdate !== 'none') {
    summaryParts.push(`ON UPDATE ${getOnUpdateLabel(row.onUpdate, t)}`);
  }

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      data-row-index={rowIndex}
      className={cn(
        'border-b border-border/60 last:border-b-0 transition-colors',
        isHighlighted && 'bg-blue-500/10 animate-row-highlight',
        isSelected &&
          'bg-[color-mix(in_srgb,var(--mark)_45%,var(--surface))] shadow-[inset_3px_0_0_var(--blue)]',
        isDragging && 'bg-card opacity-85 shadow-md',
      )}
    >
      {reorderMode ? (
        <div className="flex min-h-[54px] items-center gap-2.5 px-3 py-2.5">
          <button
            type="button"
            className="inline-flex h-9 w-9 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground active:bg-muted"
            aria-label={dragLabel}
            {...attributes}
            {...listeners}
          >
            <DragDropVerticalIcon className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'truncate font-mono text-[13.5px] font-semibold',
                  !fieldName && 'font-normal text-muted-foreground',
                )}
              >
                {fieldName || t('dataTable.mobile.unnamedField')}
              </span>
            </div>
            <p className="truncate text-xs text-muted-foreground">{summaryParts.join(' · ')}</p>
          </div>
          <span
            className={cn(
              'shrink-0 rounded px-2 py-0.5 font-mono text-xs',
              fieldType
                ? 'bg-[color-mix(in_srgb,var(--blue-wash)_14%,transparent)] text-[var(--blue)]'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {fieldType || t('dataTable.mobile.noType')}
          </span>
        </div>
      ) : (
        <button
          type="button"
          data-testid={`mobile-field-row-${rowIndex}`}
          onClick={() => onOpen(rowIndex, row.id)}
          className="flex min-h-[54px] w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors touch-manipulation select-none active:bg-[color-mix(in_srgb,var(--mark)_35%,var(--surface))]"
        >
          <span className="w-5 shrink-0 text-center font-mono text-xs tabular-nums text-muted-foreground">
            {rowIndex + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'truncate font-mono text-[13.5px] font-semibold text-foreground',
                  !fieldName && 'font-normal text-muted-foreground',
                )}
              >
                {fieldName || t('dataTable.mobile.unnamedField')}
              </span>
              {isPrimaryKey && (
                <span className="shrink-0 rounded bg-[var(--mark)] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-[var(--blue-strong)]">
                  PK
                </span>
              )}
              {!isPrimaryKey && isUniqueKey && (
                <span className="shrink-0 rounded bg-[var(--mark)] px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-[var(--blue-strong)]">
                  UK
                </span>
              )}
              {hasEnumMeta && (
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-muted-foreground">
                  ENUM
                </span>
              )}
              {warnings.length > 0 && (
                <AlertTriangle
                  className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-label={warnings.join(' · ')}
                />
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {summaryParts.join(' · ')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <span
              className={cn(
                'max-w-[116px] truncate rounded px-2 py-0.5 font-mono text-xs',
                fieldType
                  ? 'bg-[color-mix(in_srgb,var(--blue-wash)_14%,transparent)] text-[var(--blue)]'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              {fieldType || t('dataTable.mobile.noType')}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/70" />
          </div>
        </button>
      )}
    </div>
  );
});

MobileFieldRowItem.displayName = 'MobileFieldRowItem';

export const MobileFieldList = memo<MobileFieldListProps>(function MobileFieldList({
  rows,
  setRows,
  rowWarnings,
  dbType,
  highlightedRowIndex,
  onSelectFieldId,
  onUpdateField,
  onUpdateEnumValues,
  onAddSingleRow,
  onRemoveRow,
  onDragResult,
}) {
  const { t } = useTranslation();
  const listRef = useRef<HTMLElement | null>(null);
  const indexes = useEditorStore((state) => state.indexes);

  const [{ editingRowId, reorderMode }, dispatch] = useReducer(
    mobileListReducer,
    initialMobileListState,
  );

  const { primaryKeyFields, uniqueKeyFields } = useMemo(() => {
    const pk = new Set<string>();
    const uk = new Set<string>();

    for (const index of indexes) {
      for (const field of index.fields) {
        const key = getSqlIdentifierKey(field.name, dbType);

        if (!key) continue;

        if (index.kind === 'primary') pk.add(key);
        else if (index.kind !== 'index') uk.add(key);
      }
    }

    return { primaryKeyFields: pk, uniqueKeyFields: uk };
  }, [dbType, indexes]);

  const { sensors, rowIds, resetDragTarget, handleDragMove, handleDragEnd } = useSortableFieldRows({
    rows,
    setRows,
    onDragResult,
  });

  const activeRowIndex = editingRowId ? rows.findIndex((row) => row.id === editingRowId) : -1;
  const activeRow = activeRowIndex >= 0 ? (rows[activeRowIndex] ?? null) : null;

  const handleOpenRow = useCallback(
    (_rowIndex: number, rowId: string) => {
      onSelectFieldId(rowId);
      dispatch({ type: 'rowOpened', rowId });
    },
    [onSelectFieldId],
  );

  const handleCloseSheet = useCallback(() => {
    dispatch({ type: 'sheetClosed' });
  }, []);

  const handleNavigate = useCallback(
    (nextIndex: number) => {
      const target = rows[nextIndex];

      if (!target) return;
      onSelectFieldId(target.id);
      dispatch({ type: 'rowOpened', rowId: target.id });
    },
    [onSelectFieldId, rows],
  );

  const handleAddField = useCallback(() => {
    const added = onAddSingleRow();

    if (added) {
      onSelectFieldId(added.rowId);
      dispatch({ type: 'rowOpened', rowId: added.rowId });
    }
  }, [onAddSingleRow, onSelectFieldId]);

  const namedFieldCount = useMemo(
    () => rows.filter((row) => toStringSafe(row.fieldName).trim()).length,
    [rows],
  );

  return (
    <section
      ref={listRef}
      aria-label={t('dataTable.mobile.listLabel')}
      data-testid="mobile-field-list"
      className="py-2 pb-[var(--mobile-nav-clearance)]"
    >
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2">
          <span className="text-xs font-medium tabular-nums text-muted-foreground">
            {t('dataTable.mobile.fieldSummary', { count: namedFieldCount || rows.length })}
          </span>
          <Button
            type="button"
            variant={reorderMode ? 'default' : 'outline'}
            size="sm"
            className="h-8 gap-1 px-2.5 text-xs touch-manipulation"
            aria-pressed={reorderMode}
            onClick={() => dispatch({ type: 'reorderToggled' })}
          >
            <DragDropVerticalIcon className="h-3.5 w-3.5" />
            {reorderMode ? t('dataTable.mobile.doneReorder') : t('dataTable.mobile.reorder')}
          </Button>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={resetDragTarget}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={resetDragTarget}
        >
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            <div>
              {rows.map((row, rowIndex) => {
                const nameKey = getSqlIdentifierKey(toStringSafe(row.fieldName), dbType);

                return (
                  <MobileFieldRowItem
                    key={row.id}
                    row={row}
                    rowIndex={rowIndex}
                    warnings={rowWarnings[rowIndex] ?? []}
                    isPrimaryKey={Boolean(nameKey && primaryKeyFields.has(nameKey))}
                    isUniqueKey={Boolean(nameKey && uniqueKeyFields.has(nameKey))}
                    isSelected={activeRow?.id === row.id}
                    isHighlighted={highlightedRowIndex === rowIndex}
                    reorderMode={reorderMode}
                    dragLabel={t('dataTable.dragField')}
                    onOpen={handleOpenRow}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>

        <button
          type="button"
          data-testid="mobile-add-field-button"
          onClick={handleAddField}
          className="flex h-11 w-full items-center justify-center gap-1.5 border-t border-dashed bg-muted/25 text-sm font-medium text-primary transition-colors touch-manipulation select-none active:bg-muted/50"
        >
          <Plus className="h-4 w-4" />
          <span>{t('dataTable.mobile.addField')}</span>
        </button>
      </div>

      <MobileFieldEditorSheet
        row={activeRow}
        rowIndex={activeRowIndex}
        totalRows={rows.length}
        warnings={activeRowIndex >= 0 ? (rowWarnings[activeRowIndex] ?? []) : []}
        dbType={dbType}
        containerRef={listRef}
        onClose={handleCloseSheet}
        onNavigate={handleNavigate}
        onUpdateField={onUpdateField}
        onUpdateEnumValues={onUpdateEnumValues}
        onRemoveRow={onRemoveRow}
      />
    </section>
  );
});

MobileFieldList.displayName = 'MobileFieldList';
