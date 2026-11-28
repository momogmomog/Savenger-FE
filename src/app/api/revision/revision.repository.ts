import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClientSecuredService } from '../../shared/http/http-client-secured.service';
import { Endpoints } from '../../shared/http/endpoints';
import { RouteUtils } from '../../shared/routing/route-utils';
import { Page } from '../../shared/util/page';
import { Revision } from './revision';
import { CreateRevisionPayload } from './create-revision.payload';
import { RevisionQuery } from './revision.query';

@Injectable({ providedIn: 'root' })
export class RevisionRepository {
  constructor(private http: HttpClientSecuredService) {}

  public create(payload: CreateRevisionPayload): Observable<Revision> {
    return this.http.post<CreateRevisionPayload, Revision>(
      Endpoints.REVISIONS,
      payload,
    );
  }

  public get(id: number): Observable<Revision> {
    return this.http.get<Revision>(
      RouteUtils.setPathParams(Endpoints.REVISION, [id]),
    );
  }

  public search(query: RevisionQuery): Observable<Page<Revision>> {
    return this.http.post<RevisionQuery, Page<Revision>>(
      Endpoints.REVISIONS_SEARCH,
      query,
    );
  }
}
