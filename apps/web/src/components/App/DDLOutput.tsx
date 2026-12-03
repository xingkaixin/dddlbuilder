import { lazy, memo, Suspense } from 'react';
import type { DatabaseType, SqlFormatMode } from '@ddlbuilder/shared-types';
import type {
  DDLReviewResult,
  DDLReviewStructuredSuggestion,
} from '@ddlbuilder/shared-types/ddl-review';
import type { ORMTarget } from '@ddlbuilder/ddl-core';
import type { PartialReviewResult } from '@/utils/parsePartialJson';
import type { SchemaLintIssue } from '@/utils/schemaLint';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isOutputTab, type OutputTab } from '@/utils/presetTemplates';
import { useTranslation } from 'react-i18next';
import { DdlOutputPanel } from './ddl-output/DdlOutputPanel';
import { SqlCodeBlockFallback } from './ddl-output/OutputPrimitives';

function OutputPanelFallback({ code }: { code?: string }) {
  return (
    <div className="flex flex-col">
      <div className="flex min-h-8 items-center justify-end gap-1.5 pb-2">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
      <div
        className={
          code !== undefined
            ? 'relative flex-1 rounded-lg bg-muted py-2.5 pr-3'
            : 'relative min-h-40 flex-1 rounded-lg bg-muted py-2.5 pr-3'
        }
      >
        {code !== undefined ? (
          <SqlCodeBlockFallback code={code} />
        ) : (
          <div className="space-y-2.5 px-4 py-1">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        )}
      </div>
    </div>
  );
}

const DclOutputPanel = lazy(() =>
  import('./ddl-output/DclOutputPanel').then((m) => ({ default: m.DclOutputPanel })),
);
const OrmOutputPanel = lazy(() =>
  import('./ddl-output/OrmOutputPanel').then((m) => ({ default: m.OrmOutputPanel })),
);
const RoutineOutputPanel = lazy(() =>
  import('./ddl-output/RoutineOutputPanel').then((m) => ({ default: m.RoutineOutputPanel })),
);

interface DDLOutputProps {
  generatedSql: string;
  generatedDcl: string;
  dbType: DatabaseType;
  routineTableNameDefault?: string;
  sqlFormatMode: SqlFormatMode;
  onSqlFormatModeChange: (mode: SqlFormatMode) => void;
  onCopySql: () => Promise<boolean>;
  onCopyDcl: () => Promise<boolean>;
  generateOrm: () => string;
  ormTarget: ORMTarget;
  onOrmTargetChange: (target: ORMTarget) => void;
  onCopyOrm: () => Promise<boolean>;
  isReviewing: boolean;
  reviewThinking?: string;
  reviewPartialResult: PartialReviewResult | null;
  reviewResult: DDLReviewResult | null;
  reviewError: string | null;
  schemaLintIssues: SchemaLintIssue[];
  onStartReview: () => void;
  onViewReviewHistory?: () => void;
  onApplySuggestion?: (suggestion: DDLReviewStructuredSuggestion) => void;
  outputTab?: OutputTab;
  onOutputTabChange?: (tab: OutputTab) => void;
}

export const DDLOutput = memo<DDLOutputProps>((props) => {
  const { t } = useTranslation();

  const tabs = [
    { value: 'ddl', label: t('ddlOutput.ddlTab') },
    { value: 'dcl', label: t('ddlOutput.dclTab') },
    { value: 'orm', label: t('ddlOutput.ormTab') },
    { value: 'routine', label: t('ddlOutput.routineTab') },
  ] as const;

  const resolvedOutputTab: OutputTab | undefined =
    props.outputTab === undefined
      ? undefined
      : props.dbType === 'sqlite' && (props.outputTab === 'dcl' || props.outputTab === 'routine')
        ? 'ddl'
        : props.outputTab;

  return (
    <div className="relative flex w-full min-w-0 flex-col bg-background">
      <Tabs
        key={props.dbType}
        defaultValue={resolvedOutputTab === undefined ? 'ddl' : undefined}
        value={resolvedOutputTab}
        onValueChange={(value) => {
          if (props.onOutputTabChange && isOutputTab(value)) props.onOutputTabChange(value);
        }}
        className="relative flex flex-col"
      >
        <div className="sticky top-0 z-10 bg-background pb-2">
          <div className="flex items-center gap-2 text-muted-foreground">
            <TabsList className="min-w-0 max-w-full justify-start overflow-x-auto p-0">
              {tabs.flatMap(({ value, label }) =>
                props.dbType === 'sqlite' && (value === 'dcl' || value === 'routine')
                  ? []
                  : [
                      <TabsTrigger key={value} value={value} className="h-9 shrink-0">
                        <span>{label}</span>
                      </TabsTrigger>,
                    ],
              )}
            </TabsList>
          </div>
        </div>
        <TabsContent value="ddl" className="mt-0">
          <DdlOutputPanel
            code={props.generatedSql}
            dbType={props.dbType}
            formatMode={props.sqlFormatMode}
            onFormatModeChange={props.onSqlFormatModeChange}
            onCopy={props.onCopySql}
            isReviewing={props.isReviewing}
            reviewPartialResult={props.reviewPartialResult}
            reviewThinking={props.reviewThinking}
            reviewResult={props.reviewResult}
            reviewError={props.reviewError}
            onStartReview={props.onStartReview}
            onViewReviewHistory={props.onViewReviewHistory}
            onApplySuggestion={props.onApplySuggestion}
          />
        </TabsContent>
        <TabsContent value="dcl" className="mt-0">
          <Suspense
            fallback={<OutputPanelFallback code={props.generatedDcl || t('ddlOutput.emptyDcl')} />}
          >
            <DclOutputPanel
              code={props.generatedDcl}
              dbType={props.dbType}
              onCopy={props.onCopyDcl}
            />
          </Suspense>
        </TabsContent>
        <TabsContent value="orm" className="mt-0">
          <Suspense fallback={<OutputPanelFallback />}>
            <OrmOutputPanel
              dbType={props.dbType}
              generateCode={props.generateOrm}
              target={props.ormTarget}
              onTargetChange={props.onOrmTargetChange}
              onCopy={props.onCopyOrm}
            />
          </Suspense>
        </TabsContent>
        <TabsContent value="routine" className="mt-0">
          <Suspense fallback={<OutputPanelFallback />}>
            <RoutineOutputPanel
              dbType={props.dbType}
              tableNameDefault={props.routineTableNameDefault}
            />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
});
