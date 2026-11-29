import { Component, computed, effect, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, NgClass } from '@angular/common';
import {
  InfiniteScrollCustomEvent,
  IonBadge,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  calendarOutline,
  checkmarkDoneOutline,
  repeatOutline,
  timerOutline,
} from 'ionicons/icons';
import { BudgetSliderComponent } from '../../budget/budget-slider/budget-slider.component';
import { BudgetSliderService } from '../../budget/budget-slider/budget-slider.service';
import { Revision } from '../../../api/revision/revision';
import { RevisionService } from '../../../api/revision/revision.service';
import {
  RevisionQuery,
  RevisionQueryImpl,
} from '../../../api/revision/revision.query';
import { PaginatedListState } from '../../../shared/util/paginated-list.state';
import { ModalPresetsService } from '../../../shared/modal/modal-presets.service';
import { RRuleUtils } from '../../../shared/util/rrule-utils';
import { RevisionUtils } from '../../../shared/util/revision-utils';
import { SortDirection } from '../../../shared/util/sort.query';
import { PageRequestImpl } from '../../../shared/util/page-request';
import { RevisionCardComponent } from '../revision-card/revision-card.component';
import { RevisionAnalyticsChartComponent } from '../revision-analytics-chart/revision-analytics-chart.component';

const CHART_REVISION_LIMIT = 12;

@Component({
  selector: 'app-list-revisions',
  standalone: true,
  templateUrl: './list-revisions.component.html',
  styleUrls: ['./list-revisions.component.scss'],
  imports: [
    CurrencyPipe,
    DatePipe,
    NgClass,
    BudgetSliderComponent,
    RevisionCardComponent,
    RevisionAnalyticsChartComponent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonCard,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonCardContent,
    IonBadge,
    IonList,
    IonText,
    IonSpinner,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
  ],
})
export class ListRevisionsComponent {
  private budgetSliderService = inject(BudgetSliderService);
  private revisionService = inject(RevisionService);
  private modalPresetsService = inject(ModalPresetsService);

  budget = this.budgetSliderService.currentBudget;
  stats = this.budgetSliderService.currentStatistic;

  pagination = new PaginatedListState<Revision>();
  revisionsList = this.pagination.items;
  hasNextPage = this.pagination.hasNextPage;

  totalCount = signal<number>(0);
  isLoadingList = signal<boolean>(false);
  isLoadingChart = signal<boolean>(false);
  chartRevisions = signal<Revision[]>([]);

  activeBudget = computed(() => {
    const statBudget = this.stats().budget;
    const current = this.budget();
    return statBudget.id === current.id ? statBudget : current;
  });

  hasActiveBudget = computed(
    () => this.budget().id !== BudgetSliderService.INITIAL_BUDGET.id,
  );

  humanReadableRule = computed(() => {
    const rule = this.activeBudget().recurringRule;
    if (!rule) return '';
    return RRuleUtils.toHumanReadableText(rule) || rule;
  });

  dueDateStatus = computed(() =>
    RevisionUtils.getDueDateStatus(this.activeBudget().dueDate),
  );

  private query: RevisionQuery = new RevisionQueryImpl(null);
  private loadedBudgetId: number | null = null;

  constructor() {
    addIcons({
      checkmarkDoneOutline,
      calendarOutline,
      repeatOutline,
      alertCircleOutline,
      timerOutline,
    });

    effect(() => {
      const budgetId = this.budget().id;
      if (
        budgetId !== BudgetSliderService.INITIAL_BUDGET.id &&
        budgetId !== this.loadedBudgetId
      ) {
        this.loadedBudgetId = budgetId;
        void this.loadAllForBudget(budgetId);
      }
    });
  }

  private async loadAllForBudget(budgetId: number): Promise<void> {
    this.query = new RevisionQueryImpl(budgetId);
    await Promise.all([
      this.reloadRevisions(),
      this.loadChartRevisions(budgetId),
    ]);
  }

  private async reloadRevisions(): Promise<void> {
    this.isLoadingList.set(true);
    try {
      await this.pagination.reload(this.query, () => this.fetchPage());
    } finally {
      this.isLoadingList.set(false);
    }
  }

  private async fetchPage(): Promise<void> {
    const resp = await this.revisionService.search(this.query);
    if (resp.isSuccess && resp.response) {
      this.totalCount.set(resp.response.page?.totalElements ?? 0);
      this.pagination.appendPage(resp.response, this.query);
    }
  }

  private async loadChartRevisions(budgetId: number): Promise<void> {
    this.isLoadingChart.set(true);
    try {
      const chartQuery = new RevisionQueryImpl(budgetId);
      chartQuery.page = new PageRequestImpl(0, CHART_REVISION_LIMIT);
      chartQuery.sort = {
        field: 'revisionDate',
        direction: SortDirection.DESC,
      };

      const resp = await this.revisionService.search(chartQuery);
      if (resp.isSuccess && resp.response) {
        this.chartRevisions.set(resp.response.content || []);
      }
    } finally {
      this.isLoadingChart.set(false);
    }
  }

  async handleRefresh(event: RefresherCustomEvent): Promise<void> {
    const budgetId = this.budget().id;
    if (budgetId !== BudgetSliderService.INITIAL_BUDGET.id) {
      await Promise.all([
        this.budgetSliderService.refreshStatistic(budgetId),
        this.loadAllForBudget(budgetId),
      ]);
    }
    void event.target.complete();
  }

  async onIonInfinite(event: InfiniteScrollCustomEvent): Promise<void> {
    await this.pagination.loadMore(event, this.query, () => this.fetchPage());
  }

  async onRevisionClick(revision: Revision): Promise<void> {
    await this.modalPresetsService.openRevisionDetails(
      revision.id,
      this.activeBudget(),
      revision,
    );
  }

  async onPerformRevision(): Promise<void> {
    const currentBudget = this.budget();
    if (currentBudget.id === BudgetSliderService.INITIAL_BUDGET.id) {
      return;
    }

    const created = await this.modalPresetsService.openPerformRevision(
      currentBudget.id,
      this.stats(),
    );

    if (created) {
      await this.loadAllForBudget(currentBudget.id);
    }
  }
}
