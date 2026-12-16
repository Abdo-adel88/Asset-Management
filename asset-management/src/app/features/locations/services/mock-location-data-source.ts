import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { Location } from '../models/location.model';
import { LocationDataSource } from './location-data-source';

@Injectable({ providedIn: 'root' })
export class MockLocationDataSource implements LocationDataSource {
  private locations: Location[] = [
    { id: 'loc-cairo', name: 'Cairo' },
    { id: 'loc-alexandria', name: 'Alexandria' },
    { id: 'loc-new-cairo', name: 'New Cairo' },
  ];

  private nextLocationNumber = 1;

  getLocations(): Observable<Location[]> {
    return of(this.locations.map((location) => ({ ...location })));
  }

  createLocation(name: string): Observable<Location> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }
    if (!this.isNameAvailableSync(trimmedName)) {
      return throwError(() => new Error('Location name already exists'));
    }

    const created: Location = {
      id: `loc-${this.nextLocationNumber++}`,
      name: trimmedName,
    };
    this.locations = [created, ...this.locations];
    return of({ ...created });
  }

  updateLocation(id: string, name: string): Observable<Location> {
    const index = this.locations.findIndex((location) => location.id === id);
    if (index < 0) {
      return throwError(() => new Error('Location not found'));
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      return throwError(() => new Error('Location name is required'));
    }
    if (!this.isNameAvailableSync(trimmedName, id)) {
      return throwError(() => new Error('Location name already exists'));
    }

    const updated: Location = { ...this.locations[index], name: trimmedName, id };
    this.locations = this.locations.map((location, locationIndex) =>
      locationIndex === index ? updated : location,
    );
    return of({ ...updated });
  }

  deleteLocation(id: string): Observable<void> {
    const index = this.locations.findIndex((location) => location.id === id);
    if (index < 0) {
      return throwError(() => new Error('Location not found'));
    }

    this.locations = this.locations.filter((location) => location.id !== id);
    return of(undefined);
  }

  isNameAvailable(name: string, excludedId?: string): Observable<boolean> {
    return of(this.isNameAvailableSync(name, excludedId));
  }

  private isNameAvailableSync(name: string, excludedId?: string): boolean {
    const normalizedName = this.normalizeName(name);
    if (!normalizedName) return false;

    return !this.locations.some(
      (location) =>
        location.id !== excludedId &&
        this.normalizeName(location.name) === normalizedName,
    );
  }

  private normalizeName(name: string): string {
    return name.trim().toLocaleLowerCase();
  }
}
