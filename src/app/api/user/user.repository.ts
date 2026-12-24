import { Injectable } from '@angular/core';
import { HttpClientSecuredService } from '../../shared/http/http-client-secured.service';
import { Observable } from 'rxjs';
import { OtherUser, User } from './user';
import { Endpoints } from '../../shared/http/endpoints';
import { RouteUtils } from '../../shared/routing/route-utils';
import {
  UpdatePasswordPayload,
  UpdateUserPayload,
} from './dto/update-user.payload';

@Injectable({ providedIn: 'root' })
export class UserRepository {
  constructor(private http: HttpClientSecuredService) {}

  public getUser(): Observable<User> {
    return this.http.get<User>(Endpoints.USER_DETAILS);
  }

  public updateUser(payload: UpdateUserPayload): Observable<User> {
    return this.http.put<UpdateUserPayload, User>(
      Endpoints.USER_DETAILS,
      payload,
    );
  }

  public updatePassword(payload: UpdatePasswordPayload): Observable<void> {
    return this.http.put<UpdatePasswordPayload, void>(
      Endpoints.USER_PASSWORD,
      payload,
    );
  }

  public getOtherUser(username: string): Observable<OtherUser> {
    return this.http.get<OtherUser>(
      RouteUtils.setPathParams(Endpoints.OTHER_USER_DETAILS, { username }),
    );
  }
}
