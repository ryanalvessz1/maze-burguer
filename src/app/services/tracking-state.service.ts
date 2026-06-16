import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { filter } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class TrackingStateService {
  private readonly _request = new BehaviorSubject<string | null>(null);
  readonly trackRequest$ = this._request.asObservable().pipe(filter((id): id is string => !!id));

  openTracking(orderId: string): void {
    this._request.next(orderId);
  }

  consumeRequest(): void {
    this._request.next(null);
  }
}
