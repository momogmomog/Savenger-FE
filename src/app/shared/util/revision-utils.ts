import { Revision } from '../../api/revision/revision';
import { BudgetStatistics } from '../../api/budget/budget.statistics';

export interface DueDateStatus {
  label: string;
  color: string;
  isOverdue: boolean;
}

export class RevisionUtils {
  public static readonly CHART_BALANCE_COLOR = '#428cff';
  public static readonly CHART_EXPENSE_LINE_COLOR = '#eb445a';
  public static readonly CHART_INCOME_LINE_COLOR = '#2dd36f';

  public static roundAmount(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  public static calculateHistoricalRealBalance(revision: Revision): number {
    const debtReceived = revision.debtReceivedAmount ?? 0;
    const debtLended = revision.debtLendedAmount ?? 0;
    const prepayments = revision.prepaymentsAmount ?? 0;

    return RevisionUtils.roundAmount(
      revision.balance + debtReceived - debtLended - prepayments,
    );
  }

  public static hasHistoricalBalanceDomains(revision: Revision): boolean {
    return (
      (revision.debtReceivedAmount ?? 0) !== 0 ||
      (revision.debtLendedAmount ?? 0) !== 0 ||
      (revision.prepaymentsAmount ?? 0) !== 0
    );
  }

  public static calculateBudgetBalanceFromRealBalance(
    enteredRealBalance: number,
    stats: BudgetStatistics,
  ): number {
    const debtReceived = stats.debtReceivedAmount ?? 0;
    const debtLended = stats.debtLendedAmount ?? 0;
    const prepayments = stats.prepaymentsAmount ?? 0;

    return RevisionUtils.roundAmount(
      enteredRealBalance - debtReceived + debtLended + prepayments,
    );
  }

  public static calculateDiscrepancy(
    enteredRealBalance: number,
    expectedRealBalance: number,
  ): number {
    return RevisionUtils.roundAmount(enteredRealBalance - expectedRealBalance);
  }

  public static getDaysUntilDue(
    dueDate: string | Date | null | undefined,
  ): number | null {
    if (!dueDate) {
      return null;
    }

    const target = new Date(dueDate);
    if (Number.isNaN(target.getTime())) {
      return null;
    }

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const startOfTarget = new Date(
      target.getFullYear(),
      target.getMonth(),
      target.getDate(),
    );

    const diffMs = startOfTarget.getTime() - startOfToday.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }

  public static getDueDateStatus(
    dueDate: string | Date | null | undefined,
  ): DueDateStatus | null {
    const days = RevisionUtils.getDaysUntilDue(dueDate);
    if (days === null) {
      return null;
    }

    if (days < 0) {
      const absDays = Math.abs(days);
      return {
        label: `Overdue by ${absDays} ${absDays === 1 ? 'day' : 'days'}`,
        color: 'danger',
        isOverdue: true,
      };
    }

    if (days === 0) {
      return {
        label: 'Due today',
        color: 'warning',
        isOverdue: false,
      };
    }

    if (days <= 3) {
      return {
        label: `Due in ${days} ${days === 1 ? 'day' : 'days'}`,
        color: 'warning',
        isOverdue: false,
      };
    }

    return {
      label: `Due in ${days} days`,
      color: 'primary',
      isOverdue: false,
    };
  }
}
