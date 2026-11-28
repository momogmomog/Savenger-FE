import { Component, OnInit, signal } from '@angular/core';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { BudgetStatistics } from '../../../api/budget/budget.statistics';
import { BudgetService } from '../../../api/budget/budget.service';
import { Revision } from '../../../api/revision/revision';
import { ModalService } from '../../../shared/modal/modal.service';
import { LoaderComponent } from '../../../shared/loader/loader.component';
import { ShowLoader } from '../../../shared/loader/show.loader.decorator';
import { BudgetSliderService } from '../../budget/budget-slider/budget-slider.service';
import { PerformRevisionComponent } from '../perform-revision/perform-revision.component';

export class PerformRevisionModalPayload {
  constructor(
    public readonly budgetId: number,
    public readonly initialStats?: BudgetStatistics,
  ) {}
}

@Component({
  selector: 'app-perform-revision-modal',
  standalone: true,
  template: `
    <app-loader loaderName="performRevisionLoader"></app-loader>

    @if (stats(); as currentStats) {
      <app-perform-revision
        [stats]="currentStats"
        [isRefreshing]="isRefreshing()"
        (navigateAway)="dismiss()"
        (refreshRequested)="refreshStatistics()"
        (revisionCompleted)="onRevisionCompleted($event)"
      >
      </app-perform-revision>
    }
  `,
  imports: [LoaderComponent, PerformRevisionComponent],
})
export class PerformRevisionModal
  extends ModalContentBaseComponent<
    PerformRevisionModalPayload,
    Revision | null
  >
  implements OnInit
{
  stats = signal<BudgetStatistics | null>(null);
  isRefreshing = signal<boolean>(false);

  constructor(
    private budgetService: BudgetService,
    private budgetSliderService: BudgetSliderService,
    private modalService: ModalService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    const initial = this.payload().initialStats;
    if (initial && initial.budget?.id === this.payload().budgetId) {
      this.stats.set(initial);
    }
    await this.loadInitialStatistics();
  }

  @ShowLoader({ name: 'performRevisionLoader' })
  private async loadInitialStatistics(): Promise<void> {
    const resp = await this.budgetService.getStatistics(
      this.payload().budgetId,
    );
    if (!resp.isSuccess || !resp.response) {
      if (!this.stats()) {
        await this.modalService.showDangerToast(
          'Failed to load budget statistics',
        );
        await this.dismiss();
      }
      return;
    }
    this.stats.set(resp.response);
  }

  async refreshStatistics(): Promise<void> {
    this.isRefreshing.set(true);
    try {
      const resp = await this.budgetService.getStatistics(
        this.payload().budgetId,
      );
      if (resp.isSuccess && resp.response) {
        this.stats.set(resp.response);
        void this.budgetSliderService.refreshStatistic(this.payload().budgetId);
      }
    } finally {
      this.isRefreshing.set(false);
    }
  }

  async onRevisionCompleted(revision: Revision): Promise<void> {
    await this.budgetSliderService.refreshStatistic(this.payload().budgetId);
    await this.dismiss(revision);
  }
}
