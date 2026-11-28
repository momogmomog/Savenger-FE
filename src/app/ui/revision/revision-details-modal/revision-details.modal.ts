import { Component, OnInit, signal } from '@angular/core';
import { ModalContentBaseComponent } from '../../../shared/modal/modals/modal-content-base.component';
import { Revision } from '../../../api/revision/revision';
import { Budget } from '../../../api/budget/budget';
import { RevisionService } from '../../../api/revision/revision.service';
import { ModalService } from '../../../shared/modal/modal.service';
import { LoaderComponent } from '../../../shared/loader/loader.component';
import { ShowLoader } from '../../../shared/loader/show.loader.decorator';
import { RevisionDetailsComponent } from '../revision-details/revision-details.component';

export class RevisionDetailsModalPayload {
  constructor(
    public readonly revisionId: number,
    public readonly budget: Budget,
    public readonly initialRevision?: Revision,
  ) {}
}

@Component({
  selector: 'app-revision-details-modal',
  standalone: true,
  template: `
    <app-loader loaderName="revisionDetailsLoader"></app-loader>

    @if (revision(); as rev) {
      <app-revision-details
        [revision]="rev"
        [budget]="payload().budget"
        (navigateAway)="dismiss()"
      >
      </app-revision-details>
    }
  `,
  imports: [LoaderComponent, RevisionDetailsComponent],
})
export class RevisionDetailsModal
  extends ModalContentBaseComponent<RevisionDetailsModalPayload, void>
  implements OnInit
{
  revision = signal<Revision | null>(null);

  constructor(
    private revisionService: RevisionService,
    private modalService: ModalService,
  ) {
    super();
  }

  async ngOnInit(): Promise<void> {
    if (this.payload().initialRevision) {
      this.revision.set(this.payload().initialRevision!);
    }
    await this.loadRevision();
  }

  @ShowLoader({ name: 'revisionDetailsLoader' })
  private async loadRevision(): Promise<void> {
    const resp = await this.revisionService.get(this.payload().revisionId);
    if (!resp.isSuccess || !resp.response) {
      if (!this.revision()) {
        await this.modalService.showDangerToast('Failed to load revision');
        await this.dismiss();
      }
      return;
    }

    this.revision.set(resp.response);
  }
}
