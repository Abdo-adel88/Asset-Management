import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Location } from '../models/location.model';

export const LOCATION_DATA_SOURCE = new InjectionToken<LocationDataSource>('LOCATION_DATA_SOURCE');

export interface LocationDataSource {
  getLocations(): Observable<Location[]>;
  createLocation(name: string): Observable<Location>;
  updateLocation(id: string, name: string): Observable<Location>;
  deleteLocation(id: string): Observable<void>;
  isNameAvailable(name: string, excludedId?: string): Observable<boolean>;
}
