import { useId, useReducer, type ReactNode } from 'react';
import { FieldStandardsButton } from '../field-standards/FieldStandardsButton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AnimatedNumber } from '@/components/ui/animated-number';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from '@/components/ui/dropdown-menu';
import {
  ChevronDown,
  Columns3Cog,
  HardDrive,
  ListPlus,
  Minus,
  Pin,
  Plus,
  TableProperties,
  WandSparkles,
} from '@/components/icons';
import { COLUMN_HEADERS } from '@/utils/constants/uiDefaults';
import { FIELD_COLUMNS, usePreferencesStore } from '@/stores/preferencesStore';
import { FIELD_COLUMN_LABELS } from './fieldColumnLabels';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import type { AICommentMode } from '@ddlbuilder/shared-types';
import type { AppLocale } from '@ddlbuilder/shared-types/locale';

interface DataTableToolbarProps {
  toolbarLeft?: ReactNode;
  onOpenStorageEstimator?: () => void;
  onOpenMockDataGenerator?: () => void;
  onOpenAISchemaPatch?: () => void;
  onGenerateComments?: (mode: AICommentMode, targetLocale?: AppLocale) => void;
  isGeneratingComments?: boolean;
  onOpenAIIndexAdvisor?: () => void;
  freezeEnabled: boolean;
  onFreezeEnabledChange: (value: boolean) => void;
  effectiveFreezeColumns: number;
  onFreezeColumnsChange: (value: number) => void;
  safeAddCount: number;
  onAddCountChange: (value: number) => void;
  onAddRowsClick: () => void;
}

const toolsOpenReducer = (open: boolean) => !open;

function FieldColumnsMenu() {
  const { t } = useTranslation();
  const hidden = usePreferencesStore((state) => state.hiddenFieldColumns);
  const setPreference = usePreferencesStore((state) => state.setPreference);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="tool" className="hidden @min-[640px]/editor:inline-flex">
          <Columns3Cog className="h-3.5 w-3.5" />
          {t('dataTable.columns')}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {FIELD_COLUMNS.map((column) => (
          <DropdownMenuCheckboxItem
            key={column}
            checked={!hidden.includes(column)}
            closeOnClick={false}
            onCheckedChange={(visible) =>
              setPreference(
                'hiddenFieldColumns',
                visible ? hidden.filter((item) => item !== column) : [...hidden, column],
              )
            }
          >
            {t(`dataTable.headers.${FIELD_COLUMN_LABELS[column]}`)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function DataTableToolbar({
  toolbarLeft,
  onOpenStorageEstimator,
  onOpenMockDataGenerator,
  onOpenAISchemaPatch,
  onGenerateComments,
  isGeneratingComments = false,
  onOpenAIIndexAdvisor,
  freezeEnabled,
  onFreezeEnabledChange,
  effectiveFreezeColumns,
  onFreezeColumnsChange,
  safeAddCount,
  onAddCountChange,
  onAddRowsClick,
}: DataTableToolbarProps) {
  const { t } = useTranslation();
  const [toolsOpen, toggleTools] = useReducer(toolsOpenReducer, false);
  const toolsId = useId();
  const freezeId = useId();

  return (
    <div className="relative py-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          aria-expanded={toolsOpen}
          aria-controls={toolsId}
          onClick={toggleTools}
          className="h-11 gap-1.5 px-2 text-xs @min-[640px]/editor:hidden"
        >
          {t('dataTable.fieldTools')}
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none',
              toolsOpen && 'rotate-180',
            )}
          />
        </Button>
        <div
          id={toolsId}
          data-open={toolsOpen ? 'true' : 'false'}
          className="lm-collapse order-2 w-full @min-[640px]/editor:visible @min-[640px]/editor:order-none @min-[640px]/editor:w-auto @min-[640px]/editor:grid-rows-[1fr]"
        >
          <div className="lm-collapse__inner @min-[640px]/editor:overflow-visible">
            <div className="flex flex-wrap items-center gap-2">
              {toolbarLeft}
              <FieldStandardsButton />
              {(onOpenAISchemaPatch || onGenerateComments || onOpenAIIndexAdvisor) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="tool">
                      <WandSparkles className="h-3.5 w-3.5" />
                      {t('dataTable.aiTools')}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {onOpenAISchemaPatch && (
                      <DropdownMenuItem onClick={onOpenAISchemaPatch}>
                        {t('dataTable.toolbar.aiPatch')}
                      </DropdownMenuItem>
                    )}
                    {onGenerateComments && (
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger disabled={isGeneratingComments}>
                          {t(
                            isGeneratingComments
                              ? 'dataTable.toolbar.aiCommentsRunning'
                              : 'dataTable.toolbar.aiComments',
                          )}
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          <DropdownMenuItem onClick={() => onGenerateComments('fill_missing')}>
                            {t('dataTable.toolbar.aiCommentsFillMissing')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onGenerateComments('translate', 'zh-CN')}
                          >
                            {t('dataTable.toolbar.aiCommentsTranslateZh')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onGenerateComments('translate', 'en-US')}
                          >
                            {t('dataTable.toolbar.aiCommentsTranslateEn')}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onGenerateComments('translate', 'ja-JP')}
                          >
                            {t('dataTable.toolbar.aiCommentsTranslateJa')}
                          </DropdownMenuItem>
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )}
                    {onOpenAIIndexAdvisor && (
                      <DropdownMenuItem onClick={onOpenAIIndexAdvisor}>
                        {t('dataTable.toolbar.aiIndexAdvisor')}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {(onOpenStorageEstimator || onOpenMockDataGenerator) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="tool">
                      <TableProperties className="h-3.5 w-3.5" />
                      {t('dataTable.dataTools')}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuGroup fluidHover>
                      {onOpenStorageEstimator && (
                        <DropdownMenuItem onClick={onOpenStorageEstimator}>
                          <HardDrive className="h-4 w-4" />
                          {t('dataTable.toolbar.storageEstimator')}
                        </DropdownMenuItem>
                      )}
                      {onOpenMockDataGenerator && (
                        <DropdownMenuItem onClick={onOpenMockDataGenerator}>
                          <TableProperties className="h-4 w-4" />
                          {t('dataTable.toolbar.mockData')}
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              <FieldColumnsMenu />
            </div>
          </div>
        </div>

        <div className="contents @min-[640px]/editor:flex @min-[640px]/editor:flex-wrap @min-[640px]/editor:items-center @min-[640px]/editor:gap-2">
          <div
            id={freezeId}
            className="hidden h-7 items-center rounded-md border bg-background @min-[640px]/editor:flex"
          >
            <div className="flex h-full items-center gap-2 border-r bg-muted/30 px-2 pl-2.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Label
                    htmlFor="field-freeze-switch"
                    className="flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground select-none"
                  >
                    <Pin className="h-3.5 w-3.5" />
                    {t('dataTable.toolbar.freeze')}
                  </Label>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('dataTable.toolbar.freezeTip')}</p>
                </TooltipContent>
              </Tooltip>
              <Switch
                id="field-freeze-switch"
                checked={freezeEnabled}
                onCheckedChange={onFreezeEnabledChange}
                className="scale-75 data-checked:bg-primary"
                aria-label={t('dataTable.toolbar.freezeAria')}
              />
            </div>
            <div className="flex h-full items-center gap-1 px-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-7 @min-[640px]/editor:h-5 @min-[640px]/editor:w-5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                    disabled={!freezeEnabled || effectiveFreezeColumns <= 1}
                    onClick={() => onFreezeColumnsChange(Math.max(1, effectiveFreezeColumns - 1))}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('dataTable.toolbar.freezeDecrease')}</p>
                </TooltipContent>
              </Tooltip>
              <span
                className={cn(
                  'min-w-[1.25rem] text-center text-xs font-medium tabular-nums',
                  !freezeEnabled && 'text-muted-foreground opacity-50',
                )}
              >
                <AnimatedNumber
                  value={effectiveFreezeColumns}
                  format={{ useGrouping: false, maximumFractionDigits: 0 }}
                />
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-7 @min-[640px]/editor:h-5 @min-[640px]/editor:w-5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                    disabled={!freezeEnabled || effectiveFreezeColumns >= COLUMN_HEADERS.length}
                    onClick={() =>
                      onFreezeColumnsChange(
                        Math.min(COLUMN_HEADERS.length, effectiveFreezeColumns + 1),
                      )
                    }
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('dataTable.toolbar.freezeIncrease')}</p>
                </TooltipContent>
              </Tooltip>
              <Label
                className={cn(
                  'ml-0.5 text-xs text-muted-foreground',
                  !freezeEnabled && 'opacity-50',
                )}
              >
                {t('dataTable.toolbar.columnUnit')}
              </Label>
            </div>
          </div>

          <div className="flex h-11 items-center rounded-md border bg-background @min-[640px]/editor:h-7">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={onAddRowsClick}
                  variant="ghost"
                  size="sm"
                  className="h-full rounded-none rounded-l-md border-r px-3 text-xs font-medium hover:bg-muted/50"
                >
                  <ListPlus className="mr-1.5 h-3.5 w-3.5" />
                  {t('dataTable.toolbar.addRows')}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('dataTable.toolbar.addRowsTip')}</p>
              </TooltipContent>
            </Tooltip>
            <div className="flex h-full items-center gap-1 px-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-7 @min-[640px]/editor:h-5 @min-[640px]/editor:w-5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    disabled={safeAddCount <= 1}
                    onClick={() => onAddCountChange(Math.max(1, safeAddCount - 1))}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('dataTable.toolbar.addCountDecrease')}</p>
                </TooltipContent>
              </Tooltip>
              <span className="min-w-[1.25rem] text-center text-xs font-medium tabular-nums">
                <AnimatedNumber
                  value={safeAddCount}
                  format={{ useGrouping: false, maximumFractionDigits: 0 }}
                />
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-7 @min-[640px]/editor:h-5 @min-[640px]/editor:w-5 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    onClick={() => onAddCountChange(safeAddCount + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('dataTable.toolbar.addCountIncrease')}</p>
                </TooltipContent>
              </Tooltip>
              <span className="ml-0.5 text-xs text-muted-foreground">
                {t('dataTable.toolbar.rowUnit')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
