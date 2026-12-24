import { Component, signal } from '@angular/core';
import { ModalContentBaseComponent } from '../../shared/modal/modals/modal-content-base.component';
import { Tag } from '../../api/tag/tag';
import { TagService } from '../../api/tag/tag.service';
import { LoaderComponent } from '../../shared/loader/loader.component';
import { ShowLoader } from '../../shared/loader/show.loader.decorator';
import { FieldError } from '../../shared/field-error/field-error';
import { TagFormComponent, TagFormValue } from './tag-form/tag-form.component';
import { ModalService } from '../../shared/modal/modal.service';

@Component({
  template: ` <app-loader loaderName="editTagLoader"></app-loader>
    <app-tag-form
      [budgetId]="payload().budgetId"
      [tag]="payload()"
      [errors]="errors()"
      (formSubmitted)="onFormSubmit($event)"
    ></app-tag-form>`,
  imports: [LoaderComponent, TagFormComponent],
})
export class EditTagModal extends ModalContentBaseComponent<Tag, boolean> {
  errors = signal<FieldError[]>([]);

  constructor(
    private tagService: TagService,
    private modalService: ModalService,
  ) {
    super();
  }

  @ShowLoader({ name: 'editTagLoader' })
  async onFormSubmit(payload: TagFormValue): Promise<void> {
    this.errors.set([]);

    const resp = await this.tagService.update(this.payload().id, {
      tagName: payload.tagName,
      budgetCap: payload.budgetCap,
      active: payload.active,
      budgetId: payload.budgetId,
      transactionType: payload.transactionType,
      categoryIds: payload.categoryIds,
    });

    if (resp.isSuccess) {
      await this.modalService.showSuccess('Tag updated');
      void this.close(true);
      return;
    }

    this.errors.set(resp.errors);
  }
}
