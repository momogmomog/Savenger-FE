import {
  Component,
  effect,
  inject,
  input,
  output,
  signal,
  ViewChild,
} from '@angular/core';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import {
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonProgressBar,
  IonSegment,
  IonSegmentButton,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { pricetag, wallet } from 'ionicons/icons';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { Budget } from '../../../api/budget/budget';
import { AnalyticsService } from '../../../api/analytics/analytics.service';
import { AnalyticDto } from '../../../api/analytics/dto/analytic.dto';
import { CategoryAnalytic } from '../../../api/analytics/dto/category-analytic';
import { TagAnalytic } from '../../../api/analytics/dto/tag-analytic';
import {
  AnalyticsSummaryDto,
  EmptyAnalyticsSummaryDto,
} from '../../../api/analytics/dto/analytics-summary.dto';
import { TransactionQuery } from '../../../api/transaction/transactionSearchQuery';
import { ModalService } from '../../../shared/modal/modal.service';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { TransactionType } from '../../../api/transaction/transaction.type';
import { TransactionUtils } from '../../../shared/util/transaction-utils';
import {
  AnalyticsTransactionsModal,
  AnalyticsTransactionsModalPayload,
} from '../analytics-transactions-modal/analytics-transactions.modal';

enum ChartMode {
  EXPENSE = 'EXPENSE',
  INCOME = 'INCOME',
}

enum ChartSegment {
  CATEGORIES = 'CATEGORIES',
  TAGS = 'TAGS',
}

@Component({
  selector: 'app-analytics-breakdown',
  standalone: true,
  templateUrl: './analytics-breakdown.component.html',
  styleUrls: ['./analytics-breakdown.component.scss'],
  imports: [
    IonSegment,
    IonSegmentButton,
    IonLabel,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonList,
    IonItem,
    IonNote,
    IonProgressBar,
    IonIcon,
    IonText,
    IonSpinner,
    BaseChartDirective,
    CurrencyPipe,
    PercentPipe,
  ],
})
export class AnalyticsBreakdownComponent {
  @ViewChild(BaseChartDirective) chart: BaseChartDirective | undefined;

  private analyticsService = inject(AnalyticsService);
  private modalService = inject(ModalService);

  readonly ChartSegment = ChartSegment;
  readonly ChartMode = ChartMode;
  protected readonly TransactionType = TransactionType;
  protected readonly TransactionUtils = TransactionUtils;

  budget = input.required<Budget>();
  query = input.required<TransactionQuery | null>();
  reloadTrigger = input<unknown>(null);

  transactionsUpdated = output<void>();

  isLoading = signal<boolean>(false);
  categorySummary = signal<AnalyticsSummaryDto<CategoryAnalytic>>(
    new EmptyAnalyticsSummaryDto(),
  );
  tagSummary = signal<AnalyticsSummaryDto<TagAnalytic>>(
    new EmptyAnalyticsSummaryDto(),
  );
  categoryAnalytics = signal<CategoryAnalytic[]>([]);
  tagAnalytics = signal<TagAnalytic[]>([]);

  selectedSegment = signal<ChartSegment>(ChartSegment.CATEGORIES);
  chartMode = signal<ChartMode>(ChartMode.EXPENSE);

  categoryChartData = signal<ChartData<'doughnut'>>({
    labels: [],
    datasets: [],
  });
  tagChartData = signal<ChartData<'bar'>>({ labels: [], datasets: [] });
  maxTagsToDisplay = signal<number>(10);

  categoryChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: { color: TransactionUtils.CHART_TEXT_COLOR, boxWidth: 12 },
      },
    },
    elements: { arc: { borderWidth: 0 } },
  };

  tagChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { color: TransactionUtils.CHART_GRID_COLOR },
        ticks: { color: TransactionUtils.CHART_TEXT_COLOR },
      },
      y: {
        grid: { display: false },
        ticks: { color: TransactionUtils.CHART_TEXT_COLOR },
      },
    },
  };

  constructor() {
    addIcons({
      wallet,
      pricetag,
    });

    effect(() => {
      const q = this.query();
      this.reloadTrigger();

      if (
        q &&
        q.budgetId !== null &&
        q.budgetId !== undefined &&
        q.budgetId >= 0
      ) {
        void this.fetchAnalytics(q);
      }
    });
  }

  segmentChanged(ev: CustomEvent): void {
    const val = ev.detail.value as ChartSegment;
    if (val) {
      this.selectedSegment.set(val);
      this.refreshCharts();
    }
  }

  setChartMode(mode: ChartMode): void {
    this.chartMode.set(mode);
    this.refreshCharts();
  }

  private refreshCharts(): void {
    if (this.selectedSegment() === ChartSegment.CATEGORIES) {
      this.updateCategoryChart(this.categoryAnalytics());
    } else {
      this.updateTagChart(this.tagAnalytics());
    }
  }

  public async fetchAnalytics(
    q: TransactionQuery | null = this.query(),
  ): Promise<void> {
    if (
      !q ||
      q.budgetId === null ||
      q.budgetId === undefined ||
      q.budgetId < 0
    ) {
      return;
    }

    this.isLoading.set(true);
    try {
      const [catResp, tagResp] = await Promise.all([
        this.analyticsService.getCategoryAnalytics(q),
        this.analyticsService.getTagAnalytics(q),
      ]);

      if (catResp.isSuccess) {
        this.categorySummary.set(catResp.response);
        this.categoryAnalytics.set(catResp.response.items);
        this.updateCategoryChart(catResp.response.items);
      }

      if (tagResp.isSuccess) {
        this.tagSummary.set(tagResp.response);
        this.tagAnalytics.set(tagResp.response.items);
        this.updateTagChart(tagResp.response.items);
      }

      if (!catResp.isSuccess || !tagResp.isSuccess) {
        const errors = [
          ...(catResp.isSuccess ? [] : catResp.errors),
          ...(tagResp.isSuccess ? [] : tagResp.errors),
        ];
        await this.modalService.showValidationErrors(
          errors,
          'Failed to load analytics',
        );
      }
    } finally {
      this.isLoading.set(false);
    }
  }

  private updateCategoryChart(data: CategoryAnalytic[]): void {
    const isIncome = this.chartMode() === ChartMode.INCOME;

    const activeData = data
      .filter((d) => (isIncome ? d.incomes.sum > 0 : d.expenses.sum > 0))
      .sort((a, b) =>
        isIncome
          ? b.incomes.sum - a.incomes.sum
          : b.expenses.sum - a.expenses.sum,
      );

    const labels = activeData.map((d) => d.category.categoryName);
    const values = activeData.map((d) =>
      isIncome ? d.incomes.sum : d.expenses.sum,
    );

    const colors = isIncome
      ? TransactionUtils.CHART_INCOME_PALETTE
      : TransactionUtils.CHART_EXPENSE_PALETTE;

    this.categoryChartData.set({
      labels: labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          hoverOffset: 4,
        },
      ],
    });

    this.categoryAnalytics.set(
      [...this.categoryAnalytics()].sort((a, b) => {
        if (isIncome) {
          return b.incomes.sum - a.incomes.sum;
        }
        return b.expenses.sum - a.expenses.sum;
      }),
    );
  }

  private updateTagChart(data: TagAnalytic[]): void {
    const isIncome = this.chartMode() === ChartMode.INCOME;

    const activeData = data
      .filter((d) => (isIncome ? d.incomes.sum > 0 : d.expenses.sum > 0))
      .sort((a, b) =>
        isIncome
          ? b.incomes.sum - a.incomes.sum
          : b.expenses.sum - a.expenses.sum,
      )
      .slice(0, this.maxTagsToDisplay());

    this.tagChartData.set({
      labels: activeData.map((d) => '#' + d.tag.tagName),
      datasets: [
        {
          data: activeData.map((d) =>
            isIncome ? d.incomes.sum : d.expenses.sum,
          ),
          backgroundColor: isIncome
            ? TransactionUtils.CHART_INCOME_COLOR
            : TransactionUtils.CHART_EXPENSE_COLOR,
          borderRadius: 4,
          barThickness: 20,
        },
      ],
    });

    this.tagAnalytics.set(
      [...this.tagAnalytics()].sort((a, b) => {
        if (isIncome) {
          return b.incomes.sum - a.incomes.sum;
        }
        return b.expenses.sum - a.expenses.sum;
      }),
    );
  }

  getPercentage(current: number, max: number): number {
    return TransactionUtils.getUtilizationPercentage(current, max);
  }

  async onCategoryClick(item: CategoryAnalytic): Promise<void> {
    await this.openAnalyticsTransactionsModal(
      item,
      item.category.categoryName,
      item.category.categoryName,
    );
  }

  async onTagClick(item: TagAnalytic): Promise<void> {
    await this.openAnalyticsTransactionsModal(item, `#${item.tag.tagName}`);
  }

  private async openAnalyticsTransactionsModal(
    analytic: AnalyticDto,
    title: string,
    categoryName?: string,
  ): Promise<void> {
    const transactions = [
      ...(analytic.expenses?.transactions || []),
      ...(analytic.incomes?.transactions || []),
    ];

    const resp = await this.modalService.openAndWait(
      AnalyticsTransactionsModal,
      new AnalyticsTransactionsModalPayload(
        transactions,
        this.budget(),
        categoryName,
      ),
      {
        shellType: ShellType.HEADER,
        title,
      },
    );

    resp.ifConfirmed(async (reload) => {
      if (reload) {
        await this.fetchAnalytics();
        this.transactionsUpdated.emit();
      }
    });
  }
}
