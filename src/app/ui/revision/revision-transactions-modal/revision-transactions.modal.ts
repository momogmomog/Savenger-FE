import { Component, signal } from '@angular/core';
import {
  IonContent,
  IonRefresher,
  IonRefresherContent,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { ExecutedTransactionsComponent } from '../../transaction/executed-transactions/executed-transactions.component';

export class RevisionTransactionsModalPayload {
  constructor(
    public readonly budgetId: number,
    public readonly sectionTitle = 'Unrevised Transactions',
  ) {}
}

@Component({
  selector: 'app-revision-transactions-modal',
  standalone: true,
  template: `
    <ion-content [fullscreen]="true">
      <ion-refresher slot="fixed" (ionRefresh)="handleRefresh($event, txList)">
        <ion-refresher-content></ion-refresher-content>
      </ion-refresher>

      <app-executed-transactions
        #txList
        [budgetId]="payload().budgetId"
        [unrevisedOnly]="true"
        [enableSearchFilter]="true"
        [sectionTitle]="payload().sectionTitle"
        [reloadTrigger]="reloadTrigger()"
        (transactionsUpdated)="setDismissalData(true)"
      >
      </app-executed-transactions>
    </ion-content>
  `,
  imports: [
    IonContent,
    IonRefresher,
    IonRefresherContent,
    ExecutedTransactionsComponent,
  ],
})
export class RevisionTransactionsModal extends ModalContentBaseComponent<
  RevisionTransactionsModalPayload,
  boolean
> {
  reloadTrigger = signal<number>(0);

  async handleRefresh(
    event: RefresherCustomEvent,
    txList: ExecutedTransactionsComponent,
  ): Promise<void> {
    await txList.reloadTransactions();
    void event.target.complete();
  }
}
