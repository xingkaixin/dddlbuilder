import { memo, useId, useReducer } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  GitCompare,
  History,
  IconSwap,
  Loader2,
  MoreHorizontal,
  Save,
  Share2,
  SlidersHorizontal,
  Table,
  Trash2,
  ViewTable,
  Waypoints,
} from '@/components/icons';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import type { DatabaseType, SchemaObjectType } from '@ddlbuilder/shared-types';
import { DATABASE_OPTIONS } from './databaseOptions';
import { useTranslation } from 'react-i18next';

interface TableConfigProps {
  schemaName: string;
  tableName: string;
  tableComment: string;
  objectType: SchemaObjectType;
  dbType: DatabaseType;
  onSchemaNameChange: (value: string) => void;
  onTableNameChange: (value: string) => void;
  onTableCommentChange: (value: string) => void;
  onObjectTypeChange: (value: SchemaObjectType) => void;
  onDbTypeChange: (value: DatabaseType) => void;
  onClearAll: () => void;
  onSaveCurrent?: () => void;
  onViewDiff?: () => void;
  onViewHistory?: () => void;
  onOpenErDiagram?: () => void;
  onShare?: () => void;
  isSharing?: boolean;
  saveDisabled?: boolean;
  saveDisabledHint?: string;
  showDiffButton?: boolean;
  showHistoryButton?: boolean;
  loadedTableName?: string | null;
  workspaceLabel?: string | null;
}

const detailsOpenReducer = (open: boolean) => !open;

export const TableConfig = memo<TableConfigProps>(
  ({
    schemaName,
    tableName,
    tableComment,
    objectType,
    dbType,
    onSchemaNameChange,
    onTableNameChange,
    onTableCommentChange,
    onObjectTypeChange,
    onDbTypeChange,
    onClearAll,
    onSaveCurrent,
    onViewDiff,
    onViewHistory,
    onOpenErDiagram,
    onShare,
    isSharing = false,
    saveDisabled = false,
    saveDisabledHint,
    showDiffButton = false,
    showHistoryButton = false,
    workspaceLabel,
    loadedTableName,
  }) => {
    const { t } = useTranslation();
    const [detailsOpen, toggleDetails] = useReducer(detailsOpenReducer, false);
    const detailsId = useId();
    const selectedDbOption = DATABASE_OPTIONS.find((option) => option.value === dbType);

    return (
      <div className="flex items-start gap-3 @min-[640px]/editor:items-center">
        <div className="min-w-0 flex-1">
          <Button
            variant="ghost"
            aria-label={t('tableConfig.editDetails')}
            aria-expanded={detailsOpen}
            aria-controls={detailsId}
            onClick={toggleDetails}
            className="h-11 w-full justify-start gap-2 px-1 @min-[640px]/editor:hidden"
          >
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate text-sm font-semibold">
                {tableName ||
                  t(objectType === 'view' ? 'tableConfig.viewName' : 'tableConfig.tableName')}
              </span>
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {selectedDbOption?.label}
                {tableComment ? ` · ${tableComment}` : ''}
              </span>
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none',
                detailsOpen && 'rotate-180',
              )}
            />
          </Button>
          <div
            id={detailsId}
            data-open={detailsOpen ? 'true' : 'false'}
            className="lm-collapse @min-[640px]/editor:visible @min-[640px]/editor:grid-rows-[1fr]"
          >
            <div className="lm-collapse__inner @min-[640px]/editor:overflow-visible">
              <div
                className={cn(
                  'flex max-h-[50dvh] flex-wrap items-center justify-between gap-x-3 gap-y-2 overflow-y-auto pt-2 @min-[640px]/editor:max-h-none @min-[640px]/editor:overflow-visible @min-[640px]/editor:pt-0',
                )}
              >
                <div className="flex min-w-0 flex-1 basis-72 items-baseline gap-3">
                  <div className="flex min-w-0 items-center gap-1">
                    {schemaName && (
                      <span
                        className="max-w-32 truncate text-sm text-muted-foreground"
                        title={schemaName}
                      >
                        {schemaName} /
                      </span>
                    )}
                    <Input
                      id="table-name"
                      aria-label={t(
                        objectType === 'view' ? 'tableConfig.viewName' : 'tableConfig.tableName',
                      )}
                      placeholder={t(
                        objectType === 'view'
                          ? 'tableConfig.viewNamePlaceholder'
                          : 'tableConfig.tableNamePlaceholder',
                      )}
                      value={tableName}
                      onChange={(event) => onTableNameChange(event.target.value)}
                      className="h-8 min-w-[14ch] w-[min(24ch,100%)] border-0 bg-transparent px-1 font-mono text-xl shadow-none hover:border-input focus:border-input"
                    />
                  </div>
                  <Input
                    id="table-comment"
                    aria-label={t(
                      objectType === 'view'
                        ? 'tableConfig.viewComment'
                        : 'tableConfig.tableComment',
                    )}
                    placeholder={t('tableConfig.tableCommentPlaceholder')}
                    value={tableComment}
                    onChange={(event) => onTableCommentChange(event.target.value)}
                    className="h-7 min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-muted-foreground shadow-none hover:border-input focus:border-input"
                  />
                  {(workspaceLabel || loadedTableName) && (
                    <span className="sr-only">{workspaceLabel || loadedTableName}</span>
                  )}
                </div>
                <div
                  className="flex flex-wrap items-center gap-1"
                  data-testid="table-config-actions"
                >
                  <div className="mr-2 w-36">
                    <SearchableSelect
                      value={dbType}
                      onValueChange={(value) => {
                        const option = DATABASE_OPTIONS.find(
                          (candidate) => candidate.value === value,
                        );

                        if (option) onDbTypeChange(option.value);
                      }}
                      options={DATABASE_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                      }))}
                      id="db-type-select"
                      data-testid="db-type-selector"
                      aria-label={t('tableConfig.dbType')}
                      triggerClassName="h-10 rounded-md px-3 text-sm"
                      emptyMessage={t('searchableSelect.empty')}
                      renderTrigger={() => {
                        if (!selectedDbOption) return t('tableConfig.dbTypePlaceholder');
                        const Icon = selectedDbOption.icon;

                        return (
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate font-medium">{selectedDbOption.label}</span>
                          </div>
                        );
                      }}
                      renderItem={(option) => {
                        const dbOption = DATABASE_OPTIONS.find((opt) => opt.value === option.value);

                        if (!dbOption) return <span>{option.label}</span>;
                        const Icon = dbOption.icon;

                        return (
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 text-primary" />
                            <span className="font-medium">{option.label}</span>
                          </div>
                        );
                      }}
                    />
                  </div>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="tool">
                        <SlidersHorizontal className="h-4 w-4" />
                        {t('tableConfig.properties')}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="object-type-select">{t('tableConfig.objectType')}</Label>
                        <SearchableSelect
                          value={objectType}
                          onValueChange={(value) => {
                            if (value === 'table' || value === 'view') onObjectTypeChange(value);
                          }}
                          options={[
                            { value: 'table', label: t('tableConfig.objectTable') },
                            { value: 'view', label: t('tableConfig.objectView') },
                          ]}
                          id="object-type-select"
                          emptyMessage={t('searchableSelect.empty')}
                          triggerClassName="h-8 text-sm"
                          renderTrigger={() => {
                            const Icon = objectType === 'view' ? ViewTable : Table;

                            return (
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4 text-primary" />
                                <span className="font-medium">
                                  {objectType === 'view'
                                    ? t('tableConfig.objectView')
                                    : t('tableConfig.objectTable')}
                                </span>
                              </div>
                            );
                          }}
                          renderItem={(option) => {
                            const Icon = option.value === 'view' ? ViewTable : Table;

                            return (
                              <div className="flex items-center gap-2">
                                <Icon className="h-4 w-4 text-primary" />
                                <span className="font-medium">{option.label}</span>
                              </div>
                            );
                          }}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="schema-name">{t('tableConfig.schemaName')}</Label>
                        <Input
                          id="schema-name"
                          placeholder={t('tableConfig.schemaNamePlaceholder')}
                          value={schemaName}
                          onChange={(event) => onSchemaNameChange(event.target.value)}
                        />
                      </div>
                    </PopoverContent>
                  </Popover>
                  {showHistoryButton && onViewHistory && (
                    <Button variant="ghost" size="tool" onClick={onViewHistory}>
                      <History className="h-4 w-4" />
                      {t('savedTables.history')}
                    </Button>
                  )}
                  {onShare && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="tool"
                          onClick={onShare}
                          disabled={isSharing}
                          aria-busy={isSharing}
                          aria-label={t(
                            isSharing ? 'header.generatingShareLink' : 'header.shareLink',
                          )}
                        >
                          <IconSwap state={isSharing}>
                            {isSharing ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            ) : (
                              <Share2 className="h-4 w-4" aria-hidden />
                            )}
                          </IconSwap>
                          {t('tableConfig.share')}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          {t(isSharing ? 'header.generatingShareLink' : 'header.generateShareLink')}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="tool" aria-label={t('tableConfig.more')}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup fluidHover>
                        {onOpenErDiagram && (
                          <DropdownMenuItem onClick={onOpenErDiagram}>
                            <Waypoints className="h-4 w-4" />
                            {t('tableConfig.erDiagram')}
                          </DropdownMenuItem>
                        )}
                        {showDiffButton && onViewDiff && (
                          <DropdownMenuItem onClick={onViewDiff}>
                            <GitCompare className="h-4 w-4" />
                            {t('tableConfig.viewDiff')}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                      <DropdownMenuItem onClick={onClearAll} className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                        {t('tableConfig.clearAll')}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        </div>
        {onSaveCurrent && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Button
                  data-shortcut="save-current"
                  className="h-11 w-11 shrink-0 gap-1.5 px-0 @min-[640px]/editor:h-10 @min-[640px]/editor:w-auto @min-[640px]/editor:px-4"
                  onClick={onSaveCurrent}
                  disabled={saveDisabled}
                >
                  <Save className="h-4 w-4 @min-[640px]/editor:hidden" />
                  <span className="sr-only @min-[640px]/editor:not-sr-only">
                    {t(
                      objectType === 'view'
                        ? 'tableConfig.saveCurrentView'
                        : 'tableConfig.saveCurrent',
                    )}
                  </span>
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {saveDisabled
                ? (saveDisabledHint ?? t('dialogs.save.disabledTip'))
                : t('tableConfig.saveCurrent')}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    );
  },
);
