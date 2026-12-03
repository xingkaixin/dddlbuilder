import { lazy, Suspense, useCallback, useReducer } from 'react';
import type { DatabaseType } from '@ddlbuilder/shared-types';
import { Check, Copy, Download, IconSwap } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { DATABASE_OPTIONS } from '../databaseOptions';
import type { CodeBlockLanguage } from '../SqlCodeBlock';
import { useTimers } from '@/hooks/useTimers';
import { useToast } from '@/hooks/useToast';
import { useTranslation } from 'react-i18next';

const SqlCodeBlock = lazy(() =>
  import('../SqlCodeBlock').then((m) => ({ default: m.SqlCodeBlock })),
);

export function SqlCodeBlockFallback({ code }: { code: string }) {
  const lines = code.split('\n');
  const digits = String(lines.length).length;

  return (
    <pre className="[overflow-wrap:anywhere] m-0 font-mono text-[13px] leading-[22px] text-muted-foreground whitespace-pre-wrap sm:overflow-auto sm:[overflow-wrap:normal]">
      <code style={{ fontFamily: 'inherit' }}>
        {lines.map((line, lineIndex) => (
          <span
            key={lineIndex}
            className="relative block min-h-[1lh]"
            style={{ paddingLeft: `${digits + 2.25}ch` }}
          >
            <span
              aria-hidden="true"
              data-line={lineIndex + 1}
              className="pointer-events-none absolute left-0 select-none pr-[1em] text-right opacity-50 before:content-[attr(data-line)]"
              style={{ width: `${digits + 1.25}ch` }}
            />
            {line}
            {lineIndex < lines.length - 1 ? '\n' : null}
          </span>
        ))}
      </code>
    </pre>
  );
}

export function OutputCode({
  code,
  activeLine,
  language = 'sql',
}: {
  code: string;
  activeLine?: number;
  language?: CodeBlockLanguage;
}) {
  return (
    <div
      data-testid="ddl-output"
      className="lm-scroll-gutter relative flex-1 rounded-lg bg-muted py-2.5 pr-3 sm:overflow-auto"
    >
      <Suspense fallback={<SqlCodeBlockFallback code={code} />}>
        <SqlCodeBlock code={code} activeLine={activeLine} language={language} />
      </Suspense>
    </div>
  );
}

export function DownloadOutputButton({ code, filename }: { code: string; filename: string }) {
  const { t } = useTranslation();

  const handleDownload = useCallback(() => {
    if (!code.trim()) return;

    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [code, filename]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={t('mockData.download')}
          disabled={!code.trim()}
          onClick={handleDownload}
        >
          <Download className="h-3.5 w-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>{t('mockData.downloadTip')}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function DatabaseBadge({ dbType }: { dbType: DatabaseType }) {
  const option = DATABASE_OPTIONS.find((item) => item.value === dbType);
  const Icon = option?.icon;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {option?.label ?? dbType.toUpperCase()}
    </span>
  );
}

const copiedReducer = (_copied: boolean, event: 'copied' | 'expired') => event === 'copied';

export function CopyOutputButton({
  copy,
  label,
  tooltip,
}: {
  copy: () => Promise<boolean>;
  label: string;
  tooltip: string;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [copied, dispatchCopied] = useReducer(copiedReducer, false);
  const { schedule, clearAll } = useTimers();

  const handleCopy = useCallback(async () => {
    if (!(await copy())) {
      showToast(t('ddlOutput.copyFailed'));

      return;
    }

    clearAll();
    dispatchCopied('copied');
    schedule(() => dispatchCopied('expired'), 3000);
  }, [clearAll, copy, schedule, showToast, t]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto h-8 gap-1.5 px-3"
          onClick={handleCopy}
        >
          <IconSwap state={copied}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </IconSwap>
          <span className="inline-grid items-center justify-items-center">
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {label}
            </span>
            <span aria-hidden="true" className="invisible col-start-1 row-start-1">
              {t('ddlOutput.copied')}
            </span>
            <span className="col-start-1 row-start-1">
              {copied ? t('ddlOutput.copied') : label}
            </span>
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>{tooltip}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function OutputHeading({
  title,
  description,
  dbType,
  actions,
}: {
  title: string;
  description: string;
  dbType?: DatabaseType;
  actions: React.ReactNode;
}) {
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-1 pb-2">
      <h2 className="sr-only">{title}</h2>
      <p className="sr-only">{description}</p>
      {dbType && (
        <span className="sr-only">
          <DatabaseBadge dbType={dbType} />
        </span>
      )}
      {actions}
    </div>
  );
}
