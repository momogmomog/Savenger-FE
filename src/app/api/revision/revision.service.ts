import { Injectable } from '@angular/core';
import { RevisionRepository } from './revision.repository';
import { CreateRevisionPayload } from './create-revision.payload';
import {
  FieldErrorWrapper,
  WrappedResponse,
} from '../../shared/util/field-error-wrapper';
import { Revision } from './revision';
import { RevisionQuery } from './revision.query';
import { Page } from '../../shared/util/page';

@Injectable({ providedIn: 'root' })
export class RevisionService {
  constructor(private repository: RevisionRepository) {}

  public async create(
    payload: CreateRevisionPayload,
  ): Promise<WrappedResponse<Revision>> {
    return await new FieldErrorWrapper(() =>
      this.repository.create(payload),
    ).execute();
  }

  public async get(id: number): Promise<WrappedResponse<Revision>> {
    return await new FieldErrorWrapper(() => this.repository.get(id)).execute();
  }

  public async search(
    query: RevisionQuery,
  ): Promise<WrappedResponse<Page<Revision>>> {
    return await new FieldErrorWrapper(() =>
      this.repository.search(query),
    ).execute();
  }
}
