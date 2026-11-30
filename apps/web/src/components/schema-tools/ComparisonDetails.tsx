import type { SchemaComparison } from '@ddlbuilder/ddl-core';
import { useTranslation } from 'react-i18next';
import { comparisonDetails } from './comparisonReport';

export function ComparisonDetails({ comparison }: { comparison: SchemaComparison }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      {comparison.tables.map((table) => (
        <section key={table.key} className="space-y-2 border-t pt-4">
          <h2 className="font-semibold">
            {table.name} · {t(`schemaTools.compare.${table.status}`)}
          </h2>
          {table.diff ? (
            <>
              <div className="space-y-2.5 sm:hidden">
                {comparisonDetails(table, t).map(([change, object, before, after], index) => (
                  <article key={index} className="space-y-2 rounded-lg border bg-card p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        {change || '—'}
                      </span>
                      <span className="break-all font-mono font-medium">{object || '—'}</span>
                    </div>
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs">
                      <dt className="text-muted-foreground">{t('schemaTools.compare.before')}</dt>
                      <dd className="whitespace-pre-wrap break-words font-mono">{before || '—'}</dd>
                      <dt className="text-muted-foreground">{t('schemaTools.compare.after')}</dt>
                      <dd className="whitespace-pre-wrap break-words font-mono">{after || '—'}</dd>
                    </dl>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      {['change', 'object', 'before', 'after'].map((key) => (
                        <th key={key} className="p-2">
                          {t(`schemaTools.compare.${key}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonDetails(table, t).map((row, index) => (
                      <tr key={index} className="border-t">
                        {row.map((cell, column) => (
                          <td key={column} className="min-w-24 whitespace-pre-wrap p-2 align-top">
                            {cell || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-sm">
              {(table.after ?? table.before)?.rows
                .flatMap((row) =>
                  row.fieldName.trim() ? [`${row.fieldName} ${row.fieldType}`] : [],
                )
                .join(', ')}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
