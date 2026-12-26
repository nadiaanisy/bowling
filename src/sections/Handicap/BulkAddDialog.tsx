import type {
  ChangeEvent,
  FormEvent
} from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/dialog';
import { Loader2 } from 'lucide-react';
import { UseHook } from '../../utils/hooks';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import { formatAverage } from '../../utils/functions/formatAverage';
import type { HandicapImportPreview } from '../../utils/interfaces';

interface BulkAddDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  input: string;
  onInputChange: (value: string) => void;
  error: string;
  onErrorChange: (value: string) => void;
  isSaving: boolean;
  fileName: string;
  onFileSelect: (file: File) => void;
  preview: HandicapImportPreview;
  importDisabled: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function BulkAddDialog({
  open,
  onOpenChange,
  input,
  onInputChange,
  error,
  onErrorChange,
  isSaving,
  fileName,
  onFileSelect,
  preview,
  importDisabled,
  onSubmit,
}: BulkAddDialogProps) {
  const { t } = UseHook();

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) onFileSelect(file);

    event.target.value = '';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] overflow-x-hidden overflow-y-auto rounded-md border sm:max-w-5xl top-[6.5%] md:top-[12%] left-[4.5%] md:left-[22%]"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t('HANDICAP.BULK_ADD.TITLE')}</DialogTitle>
          <DialogDescription>
            {t('HANDICAP.BULK_ADD.DESCRIPTION')}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bulk-handicap-file">
              {t('HANDICAP.BULK_ADD.FILE_LABEL')}
            </Label>
            <input
              id="bulk-handicap-file"
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              onChange={handleFileChange}
              disabled={isSaving}
              className="block w-full cursor-pointer text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2"
            />
            {fileName && (
              <p className="text-xs text-muted-foreground">
                {t('HANDICAP.BULK_ADD.SELECTED_FILE').replace(
                  '{{fileName}}',
                  fileName,
                )}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-4">
            <Label htmlFor="bulk-handicap-input">
              {t('HANDICAP.BULK_ADD.INPUT_LABEL')}
            </Label>
            <textarea
              id="bulk-handicap-input"
              className="min-h-[150px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder={'100,40,50\n101,39,49\n102,38,48'}
              value={input}
              onChange={(event) => {
                onInputChange(event.target.value);
                onErrorChange('');
              }}
              spellCheck={false}
              disabled={isSaving}
            />
            <p className="text-xs text-muted-foreground">
              {t('HANDICAP.BULK_ADD.INPUT_HINT')}
            </p>
          </div>

          {input.trim() && (
            <section
              className="space-y-2"
              aria-label={t('HANDICAP.BULK_ADD.PREVIEW_ARIA_LABEL')}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  {t('HANDICAP.BULK_ADD.PREVIEW_TITLE')}
                </h3>

                <div className="flex flex-wrap gap-3 text-xs">
                  <span>
                    {t('HANDICAP.BULK_ADD.DATA_ROWS').replace(
                      '{{count}}',
                      String(preview.dataRowCount),
                    )}
                  </span>

                  <span className="text-emerald-600">
                    {t('HANDICAP.BULK_ADD.VALID_COUNT').replace(
                      '{{count}}',
                      String(preview.validCount),
                    )}
                  </span>

                  <span
                    className={
                      preview.invalidCount
                        ? 'text-destructive'
                        : 'text-muted-foreground'
                    }
                  >
                    {t('HANDICAP.BULK_ADD.INVALID_COUNT').replace(
                      '{{count}}',
                      String(preview.invalidCount),
                    )}
                  </span>
                </div>
              </div>

              {preview.errors.map((message, index) => (
                <p
                  key={`${message}-${index}`}
                  className="text-sm text-destructive"
                >
                  {message}
                </p>
              ))}

              <div className="max-h-64 overflow-auto rounded-md border">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th className="px-3 py-2">
                        {t('HANDICAP.BULK_ADD.COLUMNS.ROW')}
                      </th>
                      <th className="px-3 py-2">
                        {t('HANDICAP.BULK_ADD.COLUMNS.AVERAGE')}
                      </th>
                      <th className="px-3 py-2">
                        {t('HANDICAP.BULK_ADD.COLUMNS.MEN_HANDICAP')}
                      </th>
                      <th className="px-3 py-2">
                        {t('HANDICAP.BULK_ADD.COLUMNS.WOMEN_HANDICAP')}
                      </th>
                      <th className="px-3 py-2">
                        {t('HANDICAP.BULK_ADD.COLUMNS.VALIDATION')}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {preview.rows.map((row) => (
                      <tr key={row.rowNumber} className="border-t align-top">
                        <td className="px-3 py-2">{row.rowNumber}</td>

                        <td className="px-3 py-2">
                          {row.average !== null
                            ? formatAverage(row.average)
                            : row.averageText || '—'}
                        </td>

                        <td className="px-3 py-2">
                          {row.menHandicapText || '—'}
                        </td>

                        <td className="px-3 py-2">
                          {row.womenHandicapText || '—'}
                        </td>

                        <td className="px-3 py-2">
                          {row.errors.length === 0 ? (
                            <span className="text-emerald-600">
                              {t('HANDICAP.BULK_ADD.VALID')}
                            </span>
                          ) : (
                            <ul className="list-disc space-y-1 pl-4 text-destructive">
                              {row.errors.map((rowError, index) => (
                                <li key={`${row.rowNumber}-${index}`}>
                                  {rowError}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
            >
              {t('COMMON.CANCEL')}
            </Button>

            <Button type="submit" disabled={isSaving || importDisabled}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('HANDICAP.BULK_ADD.IMPORTING')}
                </>
              ) : (
                t('HANDICAP.BULK_ADD.IMPORT_ALL')
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
