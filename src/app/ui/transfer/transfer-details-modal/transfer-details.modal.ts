import { Component, model, OnInit, signal } from '@angular/core';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { Transfer, TransferFull } from '../../../api/transfer/transfer';
import { TransferTransaction } from '../../../api/transfer/transaction/transfer-transaction';
import { TransferService } from '../../../api/transfer/transfer.service';
import { TransferTransactionService } from '../../../api/transfer/transaction/transfer-transaction.service';
import { BudgetService } from '../../../api/budget/budget.service';
import { BudgetStatistics } from '../../../api/budget/budget.statistics';
import { ModalService } from '../../../shared/modal/modal.service';
import { LoaderComponent } from '../../../shared/loader/loader.component';
import { ShowLoader } from '../../../shared/loader/show.loader.decorator';
import { TransferDetailsComponent } from '../transfer-details/transfer-details.component';
import { CreateTransferTransactionModalComponent } from '../../transfer-transaction/create-transfer-transaction-modal/create-transfer-transaction-modal.component';
import { CreateTransferTransactionModalPayload } from '../../transfer-transaction/create-transfer-transaction-modal/create-transfer-transaction-modal.payload';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { BudgetSliderService } from '../../budget/budget-slider/budget-slider.service';

export class TransferDetailsModalPayload {
  constructor(
    public readonly transferTransactionId?: number,
    public readonly perspectiveBudgetId?: number,
    public readonly initialTransfer?: Transfer | TransferFull,
  ) {}
}

@Component({
  selector: 'app-transfer-details-modal',
  standalone: true,
  imports: [LoaderComponent, TransferDetailsComponent],
  template: `
    <app-loader loaderName="transferDetailsLoader"></app-loader>

    @if (transfer(); as t) {
      <app-transfer-details
        [transfer]="t"
        [transferTransaction]="transferTransaction()"
        [sourceStats]="sourceStats()"
        [receiverStats]="receiverStats()"
        [perspectiveBudgetId]="payload().perspectiveBudgetId ?? null"
        [transactionsReloadTrigger]="transactionsReloadTrigger()"
        (navigateAway)="dismiss()"
        (sendFundsTriggered)="onSendFunds()"
        (archiveTriggered)="onArchive()"
        (revertTransactionTriggered)="onRevertTransaction()"
        (transactionsUpdated)="onTransactionsUpdated()"
      ></app-transfer-details>
    }
  `,
})
export class TransferDetailsModal
  extends ModalContentBaseComponent<TransferDetailsModalPayload, boolean>
  implements OnInit
{
  transfer = model<Transfer | TransferFull>();
  transferTransaction = signal<TransferTransaction | null>(null);
  sourceStats = signal<BudgetStatistics | null>(null);
  receiverStats = signal<BudgetStatistics | null>(null);
  transactionsReloadTrigger = signal<number>(0);

  constructor(
    private transferService: TransferService,
    private transferTransactionService: TransferTransactionService,
    private budgetService: BudgetService,
    private modalService: ModalService,
    private budgetSliderService: BudgetSliderService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    if (this.payload().initialTransfer) {
      this.transfer.set(this.payload().initialTransfer);
    }
    await this.loadTransferDetails();
  }

  @ShowLoader({ name: 'transferDetailsLoader' })
  async loadTransferDetails(): Promise<void> {
    const txId = this.payload().transferTransactionId;

    if (txId) {
      try {
        const tx =
          await this.transferTransactionService.getTransferTransaction(txId);
        this.transferTransaction.set(tx);
        this.transfer.set(tx.transfer);
        await this.loadBudgetStatistics(tx.transfer);
        return;
      } catch (e) {
        console.error('Failed to load transfer transaction details', e);
        if (!this.transfer()) {
          await this.modalService.showDangerToast(
            'Failed to load transfer details',
          );
          await this.dismiss();
          return;
        }
      }
    }

    const currentTransfer = this.transfer();
    if (currentTransfer) {
      await this.loadBudgetStatistics(currentTransfer);
    } else {
      await this.modalService.showDangerToast(
        'Failed to load transfer details',
      );
      await this.dismiss();
    }
  }

  private async loadBudgetStatistics(
    t: Transfer | TransferFull,
  ): Promise<void> {
    const [sourceResp, receiverResp] = await Promise.all([
      this.budgetService.getStatistics(t.sourceBudgetId),
      this.budgetService.getStatistics(t.receiverBudgetId),
    ]);

    if (sourceResp.isSuccess && sourceResp.response) {
      this.sourceStats.set(sourceResp.response);
    }
    if (receiverResp.isSuccess && receiverResp.response) {
      this.receiverStats.set(receiverResp.response);
    }
  }

  async onSendFunds(): Promise<void> {
    const currentTransfer = this.transfer();
    if (!currentTransfer) {
      return;
    }

    const resp = await this.modalService.openAndWait(
      CreateTransferTransactionModalComponent,
      new CreateTransferTransactionModalPayload(currentTransfer),
      {
        shellType: ShellType.HEADER,
        title: 'Create Transfer Transaction',
      },
    );

    resp.ifConfirmed(async (createdTx) => {
      if (createdTx?.transferTransactionId) {
        this.transferTransaction.set(createdTx);
        this.transfer.set(createdTx.transfer);
        this.setDismissalData(true);
        await this.loadBudgetStatistics(createdTx.transfer);
        this.transactionsReloadTrigger.update((v) => v + 1);
        await this.refreshCurrentSliderStatsIfNeeded();
      }
    });
  }

  async onArchive(): Promise<void> {
    const currentTransfer = this.transfer();
    if (!currentTransfer) {
      return;
    }

    const conf = await this.modalService.prompt(
      'Do you want to hide this transfer?',
      'Yes',
    );
    if (!conf) {
      return;
    }

    const resp = await this.transferService.deleteTransfer(currentTransfer.id);
    if (!resp.isSuccess) {
      await this.modalService.showDangerToast('Could not hide transfer!');
      return;
    }

    this.transfer.set({ ...currentTransfer, active: false });
    this.setDismissalData(true);
  }

  async onRevertTransaction(): Promise<void> {
    const currentTx = this.transferTransaction();
    if (!currentTx) {
      return;
    }

    const conf = await this.modalService.prompt(
      'Do you want to revert this transfer transaction?',
      'Yes',
    );
    if (!conf) {
      return;
    }

    const resp =
      await this.transferTransactionService.deleteTransferTransaction(
        currentTx.transferTransactionId,
      );
    if (!resp.isSuccess) {
      await this.modalService.showDangerToast(
        'Could not revert transfer transaction!',
      );
      return;
    }

    this.setDismissalData(true);
    await this.refreshCurrentSliderStatsIfNeeded();
    await this.dismiss(true);
  }

  async onTransactionsUpdated(): Promise<void> {
    await this.loadTransferDetails();
    this.setDismissalData(true);
    await this.refreshCurrentSliderStatsIfNeeded();
  }

  private async refreshCurrentSliderStatsIfNeeded(): Promise<void> {
    const t = this.transfer();
    const currentSliderBudgetId = this.budgetSliderService.currentBudget().id;
    if (
      t &&
      (t.sourceBudgetId === currentSliderBudgetId ||
        t.receiverBudgetId === currentSliderBudgetId)
    ) {
      await this.budgetSliderService.refreshStatistic(currentSliderBudgetId);
    }
  }
}
