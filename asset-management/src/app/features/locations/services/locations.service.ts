import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, throwError } from 'rxjs';
import { Location } from '../models/location.model';
import { LOCATION_DATA_SOURCE } from './location-data-source';

@Injectable({ providedIn: 'root' })
export class LocationsService {
  private readonly source = inject(LOCATION_DATA_SOURCE);

  getLocations(): Observable<Location[]> {
    return this.source.getLocations();
  }

  createLocation(name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }

    return this.source.isNameAvailable(trimmedName).pipe(
      switchMap((available) =>
        available
          ? this.source.createLocation(trimmedName)
          : throwError(() => new Error('Location name already exists')),
      ),
    );
  }

  updateLocation(id: string, name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }

    return this.source.isNameAvailable(trimmedName, id).pipe(
      switchMap((available) =>
        available
          ? this.source.updateLocation(id, trimmedName)
          : throwError(() => new Error('Location name already exists')),
      ),
    );
  }

  deleteLocation(id: string): Observable<void> {
    return this.source.deleteLocation(id);
  }

  isNameAvailable(name: string, excludedId?: string): Observable<boolean> {
    const trimmedName = name.trim();
    return this.source.isNameAvailable(trimmedName, excludedId);
  }
}
