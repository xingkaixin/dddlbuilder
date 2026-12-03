import { ToolLayout } from './ToolLayout';
import { useReducer } from 'react';
import { useTranslation } from 'react-i18next';
import type { PersistedState } from '@ddlbuilder/shared-types';
import { buildSqliteProject } from '@ddlbuilder/ddl-core';
import { TableSource } from './TableSource';
import { Button } from '@/components/ui/button';
import { FieldMessage } from '@/components/ui/field-message';
import { downloadFile } from '@/utils/mockDataGenerator';

type SqliteExportState = { target: 'sqlite' | 'd1'; tables: PersistedState[] };

type SqliteExportEvent =
  | { type: 'targetChosen'; target: SqliteExportState['target'] }
  | { type: 'tablesSelected'; tables: PersistedState[] };

function sqliteExportReducer(
  state: SqliteExportState,
  event: SqliteExportEvent,
): SqliteExportState {
  switch (event.type) {
    case 'targetChosen':
      return { ...state, target: event.target };
    case 'tablesSelected':
      return { ...state, tables: event.tables };
  }
}

export function SqliteExportTool() {
  const { t } = useTranslation();

  const [{ target, tables }, dispatch] = useReducer(sqliteExportReducer, {
    target: 'd1',
    tables: [],
  });
  let result: ReturnType<typeof buildSqliteProject> | null = null;
  let error = '';

  try {
    if (tables.length) result = buildSqliteProject(tables, target);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : t('schemaTools.failed');
  }

  return (
    <ToolLayout
      title={t('modelTools.sqlite')}
      description={t('modelTools.sqliteHint')}
      source={
        <>
          <label className="grid gap-2 text-sm">
            {t('modelTools.sqliteTarget')}
            <select
              aria-label={t('modelTools.sqliteTarget')}
              className="h-9 rounded border bg-background px-2"
              value={target}
              onChange={(event) =>
                dispatch({
                  type: 'targetChosen',
                  target: event.target.value === 'sqlite' ? 'sqlite' : 'd1',
                })
              }
            >
              <option value="d1">Cloudflare D1</option>
              <option value="sqlite">SQLite</option>
            </select>
          </label>
          <FieldMessage hint={target === 'd1' ? t('modelTools.d1Limits') : undefined} />
          <TableSource
            value={tables}
            onChange={(next) => dispatch({ type: 'tablesSelected', tables: next })}
          />
        </>
      }
    >
      <p className="rounded border p-3 text-sm">{t('modelTools.sqliteScope')}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {result && (
        <>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => downloadFile(result.sql, '0001_init.sql', 'text/plain')}>
              {t('modelTools.initSql')}
            </Button>
            <Button
              variant="outline"
              onClick={() => downloadFile(result.schema, 'schema.ts', 'text/plain')}
            >
              {t('modelTools.drizzleSchema')}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadFile(t('modelTools.sqliteReadme'), 'README.md', 'text/markdown')
              }
            >
              {t('modelTools.instructions')}
            </Button>
          </div>
          <h3 className="text-sm font-semibold">0001_init.sql</h3>
          <pre className="max-h-80 overflow-auto rounded bg-muted p-4 text-xs">{result.sql}</pre>
          <h3 className="text-sm font-semibold">schema.ts</h3>
          <pre className="max-h-80 overflow-auto rounded bg-muted p-4 text-xs">{result.schema}</pre>
        </>
      )}
    </ToolLayout>
  );
}
