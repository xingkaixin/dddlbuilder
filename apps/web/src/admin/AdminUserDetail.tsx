import { useReducer, useRef, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useLocale } from '@/i18n/LocaleContext';
import { formatSignedCreditAmount } from '@/services/creditService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { ArrowLeft, Mail, Ban, PlusCircle } from '@/components/icons';
import {
  resetUserPassword,
  disableUser,
  enableUser,
  updateUserEmailVerification,
  grantUserCredits,
} from './lib/adminApi';
import {
  adminLedgerOptions,
  adminQueryKeys,
  adminUsageOptions,
  adminUserOptions,
} from '@/queries/admin';

const isValidCreditAmount = (value: string) => {
  const amount = Number(value);

  return Number.isSafeInteger(amount) && amount > 0;
};

type CreditGrant = { amount: number; note?: string; idempotencyKey: string };

type DetailFormField = 'disableReason' | 'creditAmount' | 'creditNote';

type DetailState = Record<DetailFormField, string> & {
  activeTab: string;
  disableDialogOpen: boolean;
  creditsDialogOpen: boolean;
};

type DetailEvent =
  | { type: 'tabChanged'; tab: string }
  | { type: 'disableDialogOpenChanged'; open: boolean }
  | { type: 'creditsDialogOpenChanged'; open: boolean }
  | { type: 'fieldChanged'; field: DetailFormField; value: string }
  | { type: 'userDisabled' }
  | { type: 'creditsGranted' };

const initialDetailState: DetailState = {
  activeTab: 'credits',
  disableDialogOpen: false,
  creditsDialogOpen: false,
  disableReason: '',
  creditAmount: '',
  creditNote: '',
};

function detailReducer(state: DetailState, event: DetailEvent): DetailState {
  switch (event.type) {
    case 'tabChanged':
      return { ...state, activeTab: event.tab };
    case 'disableDialogOpenChanged':
      return { ...state, disableDialogOpen: event.open };
    case 'creditsDialogOpenChanged':
      return { ...state, creditsDialogOpen: event.open };
    case 'fieldChanged':
      return { ...state, [event.field]: event.value };
    case 'userDisabled':
      return { ...state, disableDialogOpen: false, disableReason: '' };
    case 'creditsGranted':
      return { ...state, creditsDialogOpen: false, creditAmount: '', creditNote: '' };
  }
}

type AdminUserDetailProps = {
  userId: string;
  onBack: () => void;
};

export function AdminUserDetailView({ userId, onBack }: AdminUserDetailProps) {
  const { t } = useTranslation();
  const { resolvedLocale } = useLocale();
  const queryClient = useQueryClient();

  const [
    { activeTab, disableDialogOpen, creditsDialogOpen, disableReason, creditAmount, creditNote },
    dispatch,
  ] = useReducer(detailReducer, initialDetailState);
  const userQuery = useQuery(adminUserOptions(userId));
  const ledgerQuery = useQuery(adminLedgerOptions(userId, 50));

  const usageQuery = useQuery({
    ...adminUsageOptions(userId, 50, 0),
    enabled: activeTab === 'usage',
  });

  const creditGrantRef = useRef<CreditGrant | null>(null);

  const resetPasswordMutation = useMutation({
    mutationFn: () => resetUserPassword(userId),
    retry: false,
  });
  const disableMutation = useMutation({
    mutationFn: (reason?: string) => disableUser(userId, reason),
    retry: false,
  });
  const enableMutation = useMutation({
    mutationFn: () => enableUser(userId),
    retry: false,
  });
  const emailVerificationMutation = useMutation({
    mutationFn: (verified: boolean) => updateUserEmailVerification(userId, verified),
    retry: false,
  });
  const grantCreditsMutation = useMutation({
    mutationFn: ({ amount, note, idempotencyKey }: CreditGrant) =>
      grantUserCredits(userId, amount, idempotencyKey, note),
    retry: false,
  });

  const handleResetPassword = async () => {
    try {
      await resetPasswordMutation.mutateAsync();
      toast.success(t('admin.detail.resetEmailSent'));
    } catch {
      toast.error(t('admin.detail.errors.resetPassword'));
    }
  };

  const handleDisable = async () => {
    try {
      await disableMutation.mutateAsync(disableReason || undefined);
      toast.success(t('admin.detail.disableSuccess'));
      dispatch({ type: 'userDisabled' });
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot });
    } catch {
      toast.error(t('admin.detail.errors.disable'));
    }
  };

  const handleEnable = async () => {
    try {
      await enableMutation.mutateAsync();
      toast.success(t('admin.detail.enableSuccess'));
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot });
    } catch {
      toast.error(t('admin.detail.errors.enable'));
    }
  };

  const handleEmailVerification = async (verified: boolean) => {
    try {
      await emailVerificationMutation.mutateAsync(verified);
      toast.success(
        verified
          ? t('admin.detail.markEmailVerifiedSuccess')
          : t('admin.detail.markEmailUnverifiedSuccess'),
      );
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot });
    } catch {
      toast.error(t('admin.detail.errors.emailVerification'));
    }
  };

  const handleGrantCredits = async (e: FormEvent) => {
    e.preventDefault();

    if (grantCreditsMutation.isPending || !isValidCreditAmount(creditAmount)) return;
    const amount = Number(creditAmount);
    const note = creditNote || undefined;
    const previous = creditGrantRef.current;

    const idempotencyKey =
      previous?.amount === amount && previous.note === note
        ? previous.idempotencyKey
        : crypto.randomUUID();

    creditGrantRef.current = { amount, note, idempotencyKey };

    try {
      await grantCreditsMutation.mutateAsync({ amount, note, idempotencyKey });
      creditGrantRef.current = null;
      toast.success(t('admin.detail.creditsAdded', { amount }));
      dispatch({ type: 'creditsGranted' });
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot });
    } catch {
      toast.error(t('admin.detail.errors.grantCredits'));
    }
  };

  if (userQuery.isPending) {
    return <div className="flex items-center justify-center py-20 text-muted-foreground">...</div>;
  }

  if (userQuery.isError) {
    return (
      <div className="py-20 text-center">
        <p className="text-destructive">
          {userQuery.error instanceof Error
            ? userQuery.error.message
            : t('admin.detail.errors.loadUser')}
        </p>
        <Button variant="outline" className="mt-4" onClick={() => void userQuery.refetch()}>
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  const user = userQuery.data;
  const ledger = ledgerQuery.data ?? [];
  const usageEvents = usageQuery.data?.items ?? [];
  const usageTotal = usageQuery.data?.total ?? 0;

  const formatKind = (kind: string) => {
    switch (kind) {
      case 'grant':
        return t('admin.detail.credits.grant');
      case 'consume':
        return t('admin.detail.credits.consume');
      case 'refund':
        return t('admin.detail.credits.refund');
      default:
        return kind;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          {t('admin.detail.back')}
        </Button>
      </div>

      <div className="rounded-lg border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">
              {user.name || '-'}
              {user.disabled && (
                <span className="ml-2 inline-flex items-center rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">
                  {t('admin.users.disabled')}
                </span>
              )}
            </h2>
            <p className="font-mono text-sm text-muted-foreground">{user.email}</p>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span>
                {t('admin.users.verified')}:{' '}
                {user.emailVerified
                  ? t('admin.detail.emailVerified')
                  : t('admin.detail.emailUnverified')}
              </span>
              <span className="tabular-nums">
                {t('admin.users.balance')}: {user.balance}
              </span>
              <span className="tabular-nums">
                {t('admin.users.createdAt')}:{' '}
                {new Date(user.createdAt).toLocaleDateString(resolvedLocale)}
              </span>
              {user.lastActiveAt && (
                <span className="tabular-nums">
                  {t('admin.detail.lastActive')}:{' '}
                  {new Date(user.lastActiveAt).toLocaleDateString(resolvedLocale)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetPassword}
              disabled={resetPasswordMutation.isPending}
            >
              <Mail className="mr-1.5 h-4 w-4" />
              {t('admin.detail.sendResetEmail')}
            </Button>

            {user.emailVerified ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleEmailVerification(false)}
                disabled={emailVerificationMutation.isPending}
              >
                {t('admin.detail.markEmailUnverified')}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleEmailVerification(true)}
                disabled={emailVerificationMutation.isPending}
              >
                {t('admin.detail.markEmailVerified')}
              </Button>
            )}

            {user.disabled ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleEnable}
                disabled={enableMutation.isPending}
              >
                <PlusCircle className="mr-1.5 h-4 w-4" />
                {t('admin.detail.enableUser')}
              </Button>
            ) : (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => dispatch({ type: 'disableDialogOpenChanged', open: true })}
              >
                <Ban className="mr-1.5 h-4 w-4" />
                {t('admin.detail.disableUser')}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: 'creditsDialogOpenChanged', open: true })}
            >
              <PlusCircle className="mr-1.5 h-4 w-4" />
              {t('admin.detail.addCredits')}
            </Button>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(tab) => dispatch({ type: 'tabChanged', tab })}>
        <TabsList>
          <TabsTrigger value="credits">{t('admin.detail.tabs.credits')}</TabsTrigger>
          <TabsTrigger value="usage">{t('admin.detail.tabs.usage')}</TabsTrigger>
        </TabsList>

        <TabsContent value="credits" className="mt-4">
          {ledgerQuery.isPending ? (
            <div className="flex min-h-48 items-center justify-center text-muted-foreground">
              ...
            </div>
          ) : ledgerQuery.isError ? (
            <div className="py-8 text-center text-destructive">
              {t('admin.detail.errors.loadLedger')}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium">
                      {t('admin.detail.credits.kind')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t('admin.detail.credits.source')}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t('admin.detail.credits.amount')}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t('admin.detail.credits.balanceAfter')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t('admin.detail.credits.createdAt')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        {t('common.noData')}
                      </td>
                    </tr>
                  ) : (
                    ledger.map((item) => (
                      <tr key={item.id} className="border-b last:border-b-0">
                        <td className="px-4 py-3">
                          <span
                            className={
                              item.kind === 'grant'
                                ? 'text-green-600 dark:text-green-400'
                                : item.kind === 'consume'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-blue-600 dark:text-blue-400'
                            }
                          >
                            {formatKind(item.kind)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{item.source}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatSignedCreditAmount(item)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{item.balanceAfter}</td>
                        <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString(resolvedLocale)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="usage" className="mt-4">
          {usageQuery.isPending ? (
            <div className="flex min-h-48 items-center justify-center text-muted-foreground">
              ...
            </div>
          ) : usageQuery.isError ? (
            <div className="py-8 text-center text-destructive">
              {t('admin.detail.errors.loadUsage')}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left font-medium">
                      {t('admin.detail.usage.route')}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t('admin.detail.usage.estimatedTokens')}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      {t('admin.detail.usage.actualTokens')}
                    </th>
                    <th className="px-4 py-3 text-center font-medium">
                      {t('admin.detail.usage.status')}
                    </th>
                    <th className="px-4 py-3 text-left font-medium">
                      {t('admin.detail.usage.createdAt')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usageEvents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                        {t('common.noData')}
                      </td>
                    </tr>
                  ) : (
                    usageEvents.map((item) => (
                      <tr key={item.id} className="border-b last:border-b-0">
                        <td className="px-4 py-3 font-mono text-xs">{item.routeKey}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {item.estimatedTokens}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {item.actualTotalTokens ?? '-'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={
                              item.status === 'succeeded'
                                ? 'text-green-600 dark:text-green-400'
                                : item.status === 'failed'
                                  ? 'text-red-600 dark:text-red-400'
                                  : ''
                            }
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString(resolvedLocale)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div className="border-t px-4 py-2 text-xs tabular-nums text-muted-foreground">
                {t('admin.detail.usage.total', { count: usageTotal })}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog
        open={disableDialogOpen}
        onOpenChange={(open) => dispatch({ type: 'disableDialogOpenChanged', open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('admin.detail.disableUser')}</AlertDialogTitle>
            <AlertDialogDescription>{t('admin.detail.disableConfirm')}</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={disableReason}
            onChange={(e) =>
              dispatch({ type: 'fieldChanged', field: 'disableReason', value: e.target.value })
            }
            placeholder={t('admin.detail.disableReason')}
            rows={2}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDisable}>
              {t('admin.detail.disableUser')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={creditsDialogOpen}
        onOpenChange={(open) =>
          !grantCreditsMutation.isPending && dispatch({ type: 'creditsDialogOpenChanged', open })
        }
      >
        <AlertDialogContent>
          <form onSubmit={handleGrantCredits}>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('admin.detail.addCredits')}</AlertDialogTitle>
              <AlertDialogDescription />
            </AlertDialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('admin.detail.amount')}</label>
                <Input
                  type="number"
                  min={1}
                  max={Number.MAX_SAFE_INTEGER}
                  step={1}
                  value={creditAmount}
                  onChange={(e) =>
                    dispatch({ type: 'fieldChanged', field: 'creditAmount', value: e.target.value })
                  }
                  placeholder="100"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t('admin.detail.note')}</label>
                <Input
                  value={creditNote}
                  onChange={(e) =>
                    dispatch({ type: 'fieldChanged', field: 'creditNote', value: e.target.value })
                  }
                  placeholder={t('admin.detail.notePlaceholder')}
                />
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={grantCreditsMutation.isPending}>
                {t('common.cancel')}
              </AlertDialogCancel>
              <Button
                type="submit"
                disabled={grantCreditsMutation.isPending || !isValidCreditAmount(creditAmount)}
              >
                {t('admin.detail.addCreditsSubmit')}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
