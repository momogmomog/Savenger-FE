import { Component, model, OnInit } from '@angular/core';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { TransactionService } from '../../../api/transaction/transaction.service';
import { Budget } from '../../../api/budget/budget';
import { TransactionDetailed } from '../../../api/transaction/transaction';
import { LoaderComponent } from '../../../shared/loader/loader.component';
import { ShowLoader } from '../../../shared/loader/show.loader.decorator';
import { TransactionDetailsComponent } from '../transaction-details/transaction-details.component';
import { ModalService } from '../../../shared/modal/modal.service';
import { EditTransactionModal } from '../edit-transaction-modal/edit-transaction.modal';
import { EditTransactionModalPayload } from '../edit-transaction-modal/edit-transaction.modal.payload';
import { ShellType } from '../../../shared/modal/shells/modal-shell.types';
import { ModalPresetsService } from '../../../shared/modal/modal-presets.service';
import { ObjectUtils } from '../../../shared/util/object-utils';

export class TransactionDetailsModalPayload {
  constructor(
    public readonly transactionId: number,
    public readonly budget: Budget,
  ) {}
}

@Component({
  selector: 'app-transaction-details-modal',
  template: `
    <app-loader loaderName="transactionDetailsLoader"></app-loader>

    @if (transaction(); as trx) {
      <app-transaction-details
        [transaction]="trx"
        [budget]="payload().budget"
        (navigateAway)="dismiss()"
        (editTriggered)="onEdit()"
        (deleteTriggered)="onDelete()"
        (prepaymentClicked)="onOpenPrepayment($event)"
        (recurringTransactionClicked)="onOpenRecurringTransaction($event)"
        (debtClicked)="onOpenDebt($event)"
        (transferClicked)="onOpenTransfer($event)"
      ></app-transaction-details>
    }
  `,
  imports: [TransactionDetailsComponent, LoaderComponent],
})
export class TransactionDetailsModal
  extends ModalContentBaseComponent<TransactionDetailsModalPayload, boolean>
  implements OnInit
{
  transaction = model<TransactionDetailed>();

  constructor(
    private transactionService: TransactionService,
    private modalService: ModalService,
    private modalPresetsService: ModalPresetsService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    await this.loadTransaction();
  }

  @ShowLoader({ name: 'transactionDetailsLoader' })
  private async loadTransaction(): Promise<void> {
    try {
      const result = await this.transactionService.get(
        this.payload().transactionId,
      );
      this.transaction.set(result);
    } catch (e) {
      console.error('Failed to load transaction', e);
      await this.modalService.showDangerToast('Failed to load transaction');
      await this.dismiss();
    }
  }

  async onEdit(): Promise<void> {
    const resp = await this.modalService.openAndWait(
      EditTransactionModal,
      new EditTransactionModalPayload(this.transaction()!),
      { shellType: ShellType.HEADER, title: '' },
    );

    resp.ifConfirmed(async (data) => {
      if (data?.id) {
        this.setDismissalData(true);
        this.transaction.set(await this.transactionService.get(data.id));
      }
    });
  }

  async onDelete(): Promise<void> {
    const conf = await this.modalService.prompt('Confirm deleting transaction');
    if (!conf) {
      return;
    }

    const deleted = await this.transactionService.delete(
      this.payload().transactionId,
    );

    if (!deleted) {
      void this.modalService.showDangerToast('Could not delete transaction!');
      return;
    }

    void this.dismiss(true);
  }

  async onOpenPrepayment(prepaymentId: number): Promise<void> {
    const updatedPrepayment =
      await this.modalPresetsService.openPrepaymentDetails(prepaymentId);

    if (!ObjectUtils.isNil(updatedPrepayment)) {
      this.setDismissalData(true);
      await this.loadTransaction();
    }
  }

  async onOpenRecurringTransaction(
    recurringTransactionId: number,
  ): Promise<void> {
    const updatedRTransaction =
      await this.modalPresetsService.openRecurringTransactionDetailsById(
        recurringTransactionId,
        this.transaction()?.category?.categoryName,
      );

    if (!ObjectUtils.isNil(updatedRTransaction)) {
      this.setDismissalData(true);
      await this.loadTransaction();
    }
  }

  async onOpenDebt(debtId: number): Promise<void> {
    const updatedDebt = await this.modalPresetsService.openDebtDetails(
      debtId,
      this.payload().budget.id,
    );

    if (!ObjectUtils.isNil(updatedDebt)) {
      this.setDismissalData(true);
      await this.loadTransaction();
    }
  }

  async onOpenTransfer(transferTransactionId: number): Promise<void> {
    const updated = await this.modalPresetsService.openTransferDetails(
      transferTransactionId,
      this.payload().budget.id,
    );

    if (updated) {
      this.setDismissalData(true);
      await this.loadTransaction();
    }
  }
}
