import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type FormEvent
} from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import { toast } from 'sonner';
import {
  emptyRanges,
  type RangeFilters,
  type SortDirection,
  type SortField,
} from '../../utils/constants/handicap';
import { RefreshCw } from 'lucide-react';
import { FormDialog } from './FormDialog';
import { UseHook } from '../../utils/hooks';
import { DeleteDialog } from './DeleteDialog';
import { SharedHeader } from '../SharedHeader';
import { Button } from '../../components/button';
import { MaximumHandicap } from './MaxHandicap';
import { BulkAddDialog } from './BulkAddDialog';
import { HandicapTable } from './HandicapTable';
import { BulkEditDialog } from './BulkEditDialog';
import { HandicapActions } from './HandicapActions';
import { HandicapHistoryPanel } from './HandicapHistoryPanel';
import type { HandicapSetting } from '../../utils/interfaces';
import { HandicapTableFilters } from './HandicapTableFilters';
import { isValidNumber } from '../../utils/functions/isValidNumber';
import { undoHandicapChange } from '../../utils/api/undoHandicapChange';
import { addHandicapSetting } from '../../utils/api/addHandicapSetting';
import { getHandicapSettings } from '../../utils/api/getHandicapSettings';
import { addHandicapSettings } from '../../utils/api/addHandicapSettings';
import { getConfiguredCaps } from '../../utils/functions/getConfiguredCaps';
import { updateHandicapSetting } from '../../utils/api/updateHandicapSetting';
import { deleteHandicapSetting } from '../../utils/api/deleteHandicapSetting';
import { exportRulesCsv } from '../../utils/functions/handlers/ExportRulesCsv';
import { getCapError } from '../../utils/functions/validation-errors/CapError';
import { deleteHandicapSettings } from '../../utils/api/deleteHandicapSettings';
import { saveLeagueSetupProgress } from '../../utils/api/saveLeagueSetupProgress';
import { exportHistoryCsv } from '../../utils/functions/handlers/ExportHistoryCsv';
import { previewHandicapImport } from '../../utils/functions/previewHandicapImport';
import { getHandicapChangeHistory } from '../../utils/api/getHandicapChangeHistory';
import {
  errorToastStyle,
  successToastStyle,
} from '../../utils/constants/toast-styles';
import { exportHandicapJsonBackup } from '../../utils/functions/handlers/ExportHandicapJsonBackup';

interface HandicapProps {
  leagueId: string | number | null;
}

export default function Handicap({ leagueId }: HandicapProps) {
  const {
    t,
    listOfLeaguesByUser,
    setListOfLeaguesByUser,
    search,
    setSearch,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    ranges,
    setRanges,
    historyRows,
    setHistoryRows,
    historyLoading,
    setHistoryLoading,
    historyError,
    setHistoryError,
    restoringHistoryId,
    setRestoringHistoryId,
    rules,
    setRules,
    isLoading,
    setIsLoading,
    loadError,
    setLoadError,
    bulkDialogOpen,
    setBulkDialogOpen,
    bulkInput,
    setBulkInput,
    bulkError,
    setBulkError,
    selectedRuleIds,
    setSelectedRuleIds,
    editingRule,
    setEditingRule,
    ruleToDelete,
    setRuleToDelete,
    average,
    setAverage,
    menHandicap,
    setMenHandicap,
    womenHandicap,
    setWomenHandicap,
    isSaving,
    setIsSaving,
    dialogOpen,
    setDialogOpen,
    deleteDialogOpen,
    setDeleteDialogOpen,
    bulkDeleteDialogOpen,
    setBulkDeleteDialogOpen,
    menMaxHandicap,
    setMenMaxHandicap,
    womenMaxHandicap,
    setWomenMaxHandicap,
    isSavingConfig,
    setIsSavingConfig,
    bulkFileName,
    setBulkFileName,
    bulkEditOpen,
    setBulkEditOpen,
    bulkEditMenValue,
    setBulkEditMenValue,
    bulkEditWomenValue,
    setBulkEditWomenValue,
    bulkEditError,
    setBulkEditError,
  } = UseHook();

  const translate = (
    key: string,
    replacements?: Record<string, string | number>,
  ) =>
    Object.entries(replacements ?? {}).reduce(
      (message, [name, value]) =>
        message.split(`{{${name}}}`).join(String(value)),
      t(key),
    );

  const selectedLeague = listOfLeaguesByUser.find(
    (item) => String(item.id) === String(leagueId),
  );

  const leagueHandicapCaps = useMemo(
    () => getConfiguredCaps(selectedLeague?.setup_config),
    [selectedLeague?.setup_config],
  );

  const loadRules = useCallback(async () => {
    if (leagueId === null) {
      setRules([]);
      setSelectedRuleIds([]);
      setLoadError('');
      setIsLoading(false);
      setMenMaxHandicap('0');
      setWomenMaxHandicap('0');
      return;
    }

    setIsLoading(true);
    setLoadError('');

    try {
      const data = await getHandicapSettings(leagueId);

      const league = listOfLeaguesByUser.find(
        (item) => String(item.id) === String(leagueId),
      );

      setRules([...data].sort((a, b) => a.average - b.average));
      setSelectedRuleIds([]);

      setMenMaxHandicap(String(league?.setup_config?.men_maximum ?? '0'));

      setWomenMaxHandicap(String(league?.setup_config?.ladies_maximum ?? '0'));
    } catch (error) {
      setRules([]);

      setLoadError(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.LOAD_FAILED'),
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    leagueId,
    listOfLeaguesByUser,
    setRules,
    setSelectedRuleIds,
    setLoadError,
    setIsLoading,
    setMenMaxHandicap,
    setWomenMaxHandicap,
  ]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  const bulkPreview = useMemo(
    () =>
      previewHandicapImport(
        bulkInput,
        rules.map((rule) => Number(rule.average)),
        leagueHandicapCaps,
      ),
    [bulkInput, rules, leagueHandicapCaps],
  );

  const resetForm = () => {
    setAverage('');
    setMenHandicap('');
    setWomenHandicap('');
    setEditingRule(null);
  };

  const openAddDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = (rule: HandicapSetting) => {
    setEditingRule(rule);
    setAverage(String(rule.average));
    setMenHandicap(String(rule.men_handicap));
    setWomenHandicap(String(rule.women_handicap ?? ''));
    setDialogOpen(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (leagueId === null) {
      toast.error(t('HANDICAP.MESSAGES.SELECT_LEAGUE'), errorToastStyle);
      return;
    }

    if (!isValidNumber(average, 2)) {
      toast.error(t('HANDICAP.MESSAGES.AVERAGE_INVALID'), errorToastStyle);
      return;
    }

    if (!isValidNumber(menHandicap, 0)) {
      toast.error(t('HANDICAP.MESSAGES.MEN_HANDICAP_INVALID'), errorToastStyle);
      return;
    }

    if (!isValidNumber(womenHandicap, 0)) {
      toast.error(
        t('HANDICAP.MESSAGES.WOMEN_HANDICAP_INVALID'),
        errorToastStyle,
      );
      return;
    }

    const avg = Number(average);
    const men = Number(menHandicap);
    const women = Number(womenHandicap);

    const capError = getCapError(men, women, leagueHandicapCaps);

    if (capError) {
      toast.error(capError, errorToastStyle);
      return;
    }

    const duplicateAverage = rules.some(
      (rule) => Number(rule.average) === avg && rule.id !== editingRule?.id,
    );

    if (duplicateAverage) {
      toast.error(
        translate('HANDICAP.MESSAGES.DUPLICATE_AVERAGE', { average: avg }),
        errorToastStyle,
      );
      return;
    }

    setIsSaving(true);

    try {
      const result = editingRule
        ? await updateHandicapSetting(editingRule.id, leagueId, avg, men, women)
        : await addHandicapSetting(leagueId, avg, men, women);

      setRules((current) =>
        [...current.filter((rule) => rule.id !== result.id), result].sort(
          (a, b) => a.average - b.average,
        ),
      );

      toast.success(
        editingRule
          ? t('HANDICAP.MESSAGES.UPDATED')
          : t('HANDICAP.MESSAGES.ADDED'),
        successToastStyle,
      );

      setDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.SAVE_FAILED'),
        errorToastStyle,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openBulkDialog = () => {
    setBulkInput('');
    setBulkError('');
    setBulkFileName('');
    setBulkDialogOpen(true);
  };

  const handleBulkFileSelect = async (file: File) => {
    setBulkError('');
    setBulkInput('');
    setBulkFileName('');

    if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
      setBulkError(t('HANDICAP.MESSAGES.FILE_TYPE_INVALID'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setBulkError(t('HANDICAP.MESSAGES.FILE_TOO_LARGE'));
      return;
    }

    try {
      const content = await file.text();

      if (!content.trim()) {
        setBulkError(t('HANDICAP.MESSAGES.FILE_EMPTY'));
        return;
      }

      setBulkInput(content);
      setBulkFileName(file.name);
    } catch {
      setBulkError(t('HANDICAP.MESSAGES.FILE_READ_FAILED'));
    }
  };

  const handleBulkAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBulkError('');

    if (leagueId === null) {
      setBulkError(t('HANDICAP.MESSAGES.SELECT_LEAGUE'));
      return;
    }

    const preview = previewHandicapImport(
      bulkInput,
      rules.map((rule) => Number(rule.average)),
      leagueHandicapCaps,
    );

    if (preview.dataRowCount === 0 || preview.rows.length === 0) {
      setBulkError(preview.errors[0] ?? t('HANDICAP.MESSAGES.IMPORT_EMPTY'));
      return;
    }

    if (preview.invalidCount > 0 || preview.errors.length > 0) {
      setBulkError(t('HANDICAP.MESSAGES.IMPORT_INVALID'));
      return;
    }

    const parsed = preview.rows.map((row) => {
      if (
        row.average === null ||
        row.men_handicap === null ||
        row.women_handicap === null
      ) {
        throw new Error(
          translate('HANDICAP.MESSAGES.IMPORT_ROW_INVALID', {
            row: row.rowNumber,
          }),
        );
      }

      return {
        average: row.average,
        men_handicap: row.men_handicap,
        women_handicap: row.women_handicap,
      };
    });

    setIsSaving(true);

    try {
      const latestExisting = new Set(rules.map((rule) => Number(rule.average)));

      if (parsed.some((row) => latestExisting.has(row.average))) {
        setBulkError(t('HANDICAP.MESSAGES.IMPORT_DUPLICATE'));
        return;
      }

      const created = await addHandicapSettings(leagueId, parsed);

      if (created.length !== parsed.length) {
        await loadRules();
        setBulkError(t('HANDICAP.MESSAGES.IMPORT_INCOMPLETE'));
        return;
      }

      setRules((current) =>
        [...current, ...created].sort((a, b) => a.average - b.average),
      );

      toast.success(
        translate('HANDICAP.MESSAGES.IMPORT_SUCCESS', {
          count: created.length,
        }),
        successToastStyle,
      );

      setBulkDialogOpen(false);
      setBulkInput('');
      setBulkFileName('');
    } catch (error) {
      setBulkError(
        error instanceof Error
          ? `${error.message} ${t('HANDICAP.MESSAGES.IMPORT_RETRY_SUFFIX')}`
          : t('HANDICAP.MESSAGES.IMPORT_FAILED'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveConfig = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (leagueId === null) {
      toast.error(t('HANDICAP.MESSAGES.SELECT_LEAGUE'), errorToastStyle);
      return;
    }

    const men = Number(menMaxHandicap);
    const women = Number(womenMaxHandicap);

    if (
      !menMaxHandicap.trim() ||
      !womenMaxHandicap.trim() ||
      !Number.isInteger(men) ||
      men < 0 ||
      !Number.isInteger(women) ||
      women < 0
    ) {
      toast.error(t('HANDICAP.MESSAGES.MAXIMUM_INVALID'), errorToastStyle);
      return;
    }

    if (leagueHandicapCaps.enabled) {
      const overMaximum = rules.filter(
        (rule) =>
          Number(rule.men_handicap) > men ||
          (rule.women_handicap !== null && Number(rule.women_handicap) > women),
      );

      if (overMaximum.length > 0) {
        toast.error(
          translate('HANDICAP.MESSAGES.MAXIMUM_EXCEEDED', {
            averages: overMaximum.map((rule) => rule.average).join(', '),
          }),
          errorToastStyle,
        );
        return;
      }
    }

    setIsSavingConfig(true);

    try {
      const league = listOfLeaguesByUser.find(
        (item) => String(item.id) === String(leagueId),
      );

      if (!league) {
        throw new Error(t('HANDICAP.MESSAGES.LEAGUE_SETTINGS_NOT_FOUND'));
      }

      const setupConfig = {
        ...(league.setup_config ?? {}),
        men_maximum: String(men),
        ladies_maximum: String(women),
      };

      const updatedAt = await saveLeagueSetupProgress(leagueId, setupConfig);

      if (!updatedAt) return;

      setListOfLeaguesByUser((current) =>
        current.map((item) =>
          String(item.id) === String(leagueId)
            ? { ...item, setup_config: setupConfig, updated_at: updatedAt }
            : item,
        ),
      );

      toast.success(t('HANDICAP.MESSAGES.MAXIMUM_SAVED'), successToastStyle);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.MAXIMUM_SAVE_FAILED'),
        errorToastStyle,
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  const openBulkEdit = () => {
    setBulkEditMenValue('');
    setBulkEditWomenValue('');
    setBulkEditError('');
    setBulkEditOpen(true);
  };

  const confirmBulkEdit = async () => {
    setBulkEditError('');

    if (leagueId === null) {
      setBulkEditError(t('HANDICAP.MESSAGES.SELECT_LEAGUE'));
      return;
    }

    if (selectedRuleIds.length === 0) {
      setBulkEditError(t('HANDICAP.MESSAGES.SELECT_RULE'));
      return;
    }

    const hasMenValue = bulkEditMenValue.trim() !== '';
    const hasWomenValue = bulkEditWomenValue.trim() !== '';

    if (!hasMenValue && !hasWomenValue) {
      setBulkEditError(t('HANDICAP.MESSAGES.BULK_EDIT_EMPTY'));
      return;
    }

    if (
      (hasMenValue && !isValidNumber(bulkEditMenValue, 0)) ||
      (hasWomenValue && !isValidNumber(bulkEditWomenValue, 0))
    ) {
      setBulkEditError(t('HANDICAP.MESSAGES.BULK_EDIT_INVALID'));
      return;
    }

    const selectedRules = rules.filter((rule) =>
      selectedRuleIds.includes(rule.id),
    );

    if (selectedRules.length === 0) {
      setBulkEditError(t('HANDICAP.MESSAGES.BULK_EDIT_NOT_FOUND'));
      return;
    }

    const hasMissingPreservedValue = selectedRules.some(
      (rule) =>
        (!hasMenValue && rule.men_handicap === null) ||
        (!hasWomenValue && rule.women_handicap === null),
    );

    if (hasMissingPreservedValue) {
      setBulkEditError(t('HANDICAP.MESSAGES.BULK_EDIT_MISSING_VALUE'));
      return;
    }

    const nextMenValue = hasMenValue ? Number(bulkEditMenValue) : null;
    const nextWomenValue = hasWomenValue ? Number(bulkEditWomenValue) : null;

    const changedRules = selectedRules.filter(
      (rule) =>
        (nextMenValue !== null && Number(rule.men_handicap) !== nextMenValue) ||
        (nextWomenValue !== null &&
          Number(rule.women_handicap) !== nextWomenValue),
    );

    if (changedRules.length === 0) {
      setBulkEditError(t('HANDICAP.MESSAGES.BULK_EDIT_NO_CHANGES'));
      return;
    }

    const capError = changedRules
      .map((rule) =>
        getCapError(
          nextMenValue ?? Number(rule.men_handicap),
          nextWomenValue ?? Number(rule.women_handicap),
          leagueHandicapCaps,
        ),
      )
      .find(Boolean);

    if (capError) {
      setBulkEditError(capError);
      return;
    }

    setIsSaving(true);
    let updatedCount = 0;

    try {
      for (const rule of changedRules) {
        const updated = await updateHandicapSetting(
          rule.id,
          leagueId,
          Number(rule.average),
          nextMenValue !== null ? nextMenValue : Number(rule.men_handicap),
          nextWomenValue !== null
            ? nextWomenValue
            : Number(rule.women_handicap),
        );

        setRules((current) =>
          current
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.average - b.average),
        );

        updatedCount += 1;
      }

      toast.success(
        translate('HANDICAP.MESSAGES.BULK_EDIT_SUCCESS', {
          count: updatedCount,
        }),
        successToastStyle,
      );

      setSelectedRuleIds([]);
      setBulkEditOpen(false);
      setBulkEditMenValue('');
      setBulkEditWomenValue('');
    } catch (error) {
      await loadRules();
      setBulkEditOpen(false);

      toast.error(
        translate('HANDICAP.MESSAGES.BULK_EDIT_PARTIAL', {
          updated: updatedCount,
          total: changedRules.length,
          error:
            error instanceof Error
              ? error.message
              : t('HANDICAP.MESSAGES.BULK_EDIT_FAILED'),
        }),
        errorToastStyle,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const toggleRuleSelection = (id: string | number) => {
    setSelectedRuleIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const clearRuleSelection = () => setSelectedRuleIds([]);

  const toggleSelectAll = (visibleRuleIds: Array<string | number>) => {
    const allVisibleSelected =
      visibleRuleIds.length > 0 &&
      visibleRuleIds.every((id) => selectedRuleIds.includes(id));

    setSelectedRuleIds((current) => {
      if (allVisibleSelected) {
        return current.filter((id) => !visibleRuleIds.includes(id));
      }

      const next = current.slice();

      visibleRuleIds.forEach((id) => {
        if (!next.includes(id)) next.push(id);
      });

      return next;
    });
  };

  const openDeleteDialog = (rule: HandicapSetting) => {
    setRuleToDelete(rule);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!ruleToDelete || leagueId === null) return;

    setIsSaving(true);

    try {
      const deleted = await deleteHandicapSetting(ruleToDelete.id, leagueId);

      if (!deleted) {
        toast.error(t('HANDICAP.MESSAGES.DELETE_FAILED'), errorToastStyle);
        return;
      }

      setRules((current) =>
        current.filter((rule) => rule.id !== ruleToDelete.id),
      );

      setSelectedRuleIds((current) =>
        current.filter((id) => id !== ruleToDelete.id),
      );

      toast.success(t('HANDICAP.MESSAGES.DELETE_SUCCESS'), successToastStyle);

      setRuleToDelete(null);
      setDeleteDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.DELETE_ERROR'),
        errorToastStyle,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const confirmBulkDelete = async (visibleRuleIds: Array<string | number>) => {
    const visibleIds = new Set(visibleRuleIds);
    const idsToDelete = selectedRuleIds.filter((id) => visibleIds.has(id));

    if (leagueId === null || idsToDelete.length === 0) return;

    setIsSaving(true);

    try {
      const ids = [...idsToDelete];
      const count = await deleteHandicapSettings(ids, leagueId);

      if (count === 0) {
        toast.error(t('HANDICAP.MESSAGES.BULK_DELETE_EMPTY'), errorToastStyle);
        return;
      }

      setRules((current) => current.filter((rule) => !ids.includes(rule.id)));
      setSelectedRuleIds([]);

      toast.success(
        translate('HANDICAP.MESSAGES.BULK_DELETE_SUCCESS', { count }),
        successToastStyle,
      );

      setBulkDeleteDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.BULK_DELETE_FAILED'),
        errorToastStyle,
      );
    } finally {
      setIsSaving(false);
    }
  };

  const refreshHistory = async () => {
    if (leagueId === null) return;

    setHistoryLoading(true);
    setHistoryError('');

    try {
      setHistoryRows(await getHandicapChangeHistory(leagueId));
    } catch (error) {
      setHistoryError(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.HISTORY_LOAD_FAILED'),
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRestoreHistory = async (
    entry: Awaited<ReturnType<typeof getHandicapChangeHistory>>[number],
  ) => {
    if (leagueId === null) return;

    setRestoringHistoryId(entry.id);

    try {
      const result = await undoHandicapChange(entry, leagueId);

      if (result.setupConfig) {
        const updatedAt = new Date().toISOString();

        setListOfLeaguesByUser((current) =>
          current.map((league) =>
            String(league.id) === String(leagueId)
              ? {
                ...league,
                setup_config: result.setupConfig,
                updated_at: updatedAt,
              }
              : league,
          ),
        );
      } else {
        await loadRules();
      }

      toast.success(result.message);
      await refreshHistory();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('HANDICAP.MESSAGES.HISTORY_RESTORE_FAILED'),
      );

      await refreshHistory();
    } finally {
      setRestoringHistoryId(null);
    }
  };

  useEffect(() => {
    let isCurrent = true;

    const loadHistory = async () => {
      if (leagueId === null) {
        setHistoryRows([]);
        setHistoryError('');
        setHistoryLoading(false);
        return;
      }

      setHistoryLoading(true);
      setHistoryError('');

      try {
        const rows = await getHandicapChangeHistory(leagueId);
        if (isCurrent) setHistoryRows(rows);
      } catch (error) {
        if (isCurrent) {
          setHistoryError(
            error instanceof Error
              ? error.message
              : t('HANDICAP.MESSAGES.HISTORY_LOAD_FAILED'),
          );
        }
      } finally {
        if (isCurrent) setHistoryLoading(false);
      }
    };

    void loadHistory();

    return () => {
      isCurrent = false;
    };
  }, [leagueId, setHistoryError, setHistoryLoading, setHistoryRows]);

  const wasSavingRef = useRef(false);

  useEffect(() => {
    const isSavingNow = isSaving || isSavingConfig;

    if (wasSavingRef.current && !isSavingNow && leagueId !== null) {
      void getHandicapChangeHistory(leagueId)
        .then(setHistoryRows)
        .catch((error) => {
          setHistoryError(
            error instanceof Error
              ? error.message
              : t('HANDICAP.MESSAGES.HISTORY_REFRESH_FAILED'),
          );
        });
    }

    wasSavingRef.current = isSavingNow;
  }, [isSaving, isSavingConfig, leagueId, setHistoryError, setHistoryRows]);

  useEffect(() => {
    setSearch('');
    setSortField('average');
    setSortDirection('asc');
    setRanges(emptyRanges);
  }, [leagueId, setRanges, setSearch, setSortDirection, setSortField]);

  const invalidRange = (min: string, max: string) =>
    min !== '' && max !== '' && Number(min) > Number(max);

  const hasInvalidRange =
    invalidRange(ranges.averageMin, ranges.averageMax) ||
    invalidRange(ranges.menMin, ranges.menMax) ||
    invalidRange(ranges.womenMin, ranges.womenMax);

  const visibleRules = useMemo(() => {
    if (hasInvalidRange) return [];

    const query = search.trim().toLowerCase();

    const numberInRange = (value: number | null, min: string, max: string) => {
      if (value === null) return min === '' && max === '';

      return (
        (min === '' || value >= Number(min)) &&
        (max === '' || value <= Number(max))
      );
    };

    return rules
      .filter((rule) => {
        const matchesSearch =
          !query ||
          [rule.average, rule.men_handicap, rule.women_handicap].some(
            (value) =>
              value !== null && String(value).toLowerCase().includes(query),
          );

        return (
          matchesSearch &&
          numberInRange(rule.average, ranges.averageMin, ranges.averageMax) &&
          numberInRange(rule.men_handicap, ranges.menMin, ranges.menMax) &&
          numberInRange(rule.women_handicap, ranges.womenMin, ranges.womenMax)
        );
      })
      .sort((a, b) => {
        const aValue = a[sortField];
        const bValue = b[sortField];

        if (aValue === null) return bValue === null ? 0 : 1;
        if (bValue === null) return -1;

        const comparison = aValue - bValue;

        return sortDirection === 'asc' ? comparison : -comparison;
      });
  }, [rules, search, sortField, sortDirection, ranges, hasInvalidRange]);

  const updateSearch = (value: string) => {
    setSearch(value);
    clearRuleSelection();
  };

  const updateRange = (key: keyof RangeFilters, value: string) => {
    setRanges((current) => ({ ...current, [key]: value }));
    clearRuleSelection();
  };

  const updateSortField = (value: SortField) => {
    setSortField(value);
    clearRuleSelection();
  };

  const updateSortDirection = (value: SortDirection) => {
    setSortDirection(value);
    clearRuleSelection();
  };

  const resetTableControls = () => {
    setSearch('');
    setSortField('average');
    setSortDirection('asc');
    setRanges(emptyRanges);
    clearRuleSelection();
  };

  const exportJsonBackup = () => {
    if (leagueId === null) return;

    exportHandicapJsonBackup({
      leagueId,
      rules,
      menMaxHandicap,
      womenMaxHandicap,
      historyRows,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <SharedHeader
          title={t('HANDICAP.PAGE.TITLE')}
          description={t('HANDICAP.PAGE.DESCRIPTION')}
        />

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => {
              void Promise.all([loadRules(), refreshHistory()]);
            }}
            disabled={isLoading || historyLoading || leagueId === null}
            className="gap-2 border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                isLoading || historyLoading ? 'animate-spin' : ''
              }`}
            />
            {t('HANDICAP.PAGE.REFRESH')}
          </Button>

          <HandicapActions
            leagueSelected={leagueId !== null}
            selectedCount={selectedRuleIds.length}
            isSaving={isSaving}
            isLoading={isLoading}
            historyLoading={historyLoading}
            onAddSingle={openAddDialog}
            onBulkAdd={openBulkDialog}
            onBulkDelete={() => setBulkDeleteDialogOpen(true)}
            onBulkEdit={openBulkEdit}
            onExportRules={() => {
              if (leagueId !== null) {
                exportRulesCsv(leagueId, rules);
              }
            }}
            onExportHistory={() => {
              if (leagueId !== null) {
                exportHistoryCsv(leagueId, historyRows);
              }
            }}
            onExportBackup={exportJsonBackup}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <Card className="min-w-0 border-violet-300/10 bg-[#15121c]">
          <CardHeader>
            <CardTitle>{t('HANDICAP.PAGE.TABLE_TITLE')}</CardTitle>
            <CardDescription>
              {t('HANDICAP.PAGE.TABLE_DESCRIPTION')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-1 overflow-hidden">
            <HandicapTableFilters
              search={search}
              onSearchChange={updateSearch}
              sortField={sortField}
              onSortFieldChange={updateSortField}
              sortDirection={sortDirection}
              onSortDirectionChange={updateSortDirection}
              ranges={ranges}
              onRangeChange={updateRange}
              onReset={resetTableControls}
              disabled={isLoading || leagueId === null}
              invalidRange={hasInvalidRange}
              visibleCount={visibleRules.length}
              totalCount={rules.length}
            />

            {loadError ? (
              <div className="rounded-md border border-destructive/30 p-4 text-sm text-destructive">
                <div>{loadError}</div>

                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => void loadRules()}
                >
                  {t('HANDICAP.PAGE.RETRY')}
                </Button>
              </div>
            ) : (
              <div className="min-h-[180px] max-h-[55vh] overflow-auto overscroll-contain rounded-lg">
                <HandicapTable
                  rules={visibleRules}
                  selectedRuleIds={selectedRuleIds}
                  isLoading={isLoading}
                  isSaving={isSaving}
                  onToggleRule={toggleRuleSelection}
                  onToggleAll={() =>
                    toggleSelectAll(visibleRules.map((rule) => rule.id))
                  }
                  onEdit={openEditDialog}
                  onDelete={openDeleteDialog}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          <MaximumHandicap
            leagueId={leagueId}
            menMaxHandicap={menMaxHandicap}
            setMenMaxHandicap={setMenMaxHandicap}
            womenMaxHandicap={womenMaxHandicap}
            setWomenMaxHandicap={setWomenMaxHandicap}
            isSavingConfig={isSavingConfig}
            onSaveConfig={handleSaveConfig}
          />

          <HandicapHistoryPanel
            leagueId={leagueId}
            loading={historyLoading}
            error={historyError}
            rows={historyRows}
            onRefresh={() => void refreshHistory()}
            onRestore={(entry) => void handleRestoreHistory(entry)}
            restoringId={restoringHistoryId}
          />
        </div>
      </div>

      <BulkAddDialog
        open={bulkDialogOpen}
        onOpenChange={setBulkDialogOpen}
        input={bulkInput}
        onInputChange={(value) => {
          setBulkInput(value);
          setBulkFileName('');
        }}
        fileName={bulkFileName}
        onFileSelect={handleBulkFileSelect}
        preview={bulkPreview}
        importDisabled={
          bulkPreview.dataRowCount === 0 ||
          bulkPreview.invalidCount > 0 ||
          bulkPreview.errors.length > 0 ||
          bulkPreview.validCount === 0
        }
        error={bulkError}
        onErrorChange={setBulkError}
        isSaving={isSaving}
        onSubmit={handleBulkAdd}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingRule={editingRule}
        average={average}
        onAverageChange={setAverage}
        menHandicap={menHandicap}
        onMenHandicapChange={setMenHandicap}
        womenHandicap={womenHandicap}
        onWomenHandicapChange={setWomenHandicap}
        isSaving={isSaving}
        onSubmit={handleSave}
      />

      <BulkEditDialog
        open={bulkEditOpen}
        onOpenChange={setBulkEditOpen}
        rules={rules.filter((rule) => selectedRuleIds.includes(rule.id))}
        menValue={bulkEditMenValue}
        onMenValueChange={setBulkEditMenValue}
        womenValue={bulkEditWomenValue}
        onWomenValueChange={setBulkEditWomenValue}
        error={bulkEditError}
        onErrorChange={setBulkEditError}
        isSaving={isSaving}
        onConfirm={() => void confirmBulkEdit()}
      />

      <DeleteDialog
        singleOpen={deleteDialogOpen}
        onSingleOpenChange={setDeleteDialogOpen}
        bulkOpen={bulkDeleteDialogOpen}
        onBulkOpenChange={setBulkDeleteDialogOpen}
        ruleToDelete={ruleToDelete}
        selectedCount={selectedRuleIds.length}
        isSaving={isSaving}
        onConfirmSingle={() => void confirmDelete()}
        onConfirmBulk={() =>
          void confirmBulkDelete(visibleRules.map((rule) => rule.id))
        }
      />
    </div>
  );
}
