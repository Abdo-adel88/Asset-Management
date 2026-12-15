import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Person } from '../models/person.model';

export const PEOPLE_DATA_SOURCE = new InjectionToken<PeopleDataSource>('PEOPLE_DATA_SOURCE');

export interface PeopleDataSource {
  getPeople(): Observable<Person[]>;
  getPerson(id: string): Observable<Person | undefined>;
  createPerson(person: Omit<Person, 'id'>): Observable<Person>;
  updatePerson(id: string, changes: Partial<Person>): Observable<Person>;
  isIdentityAvailable(
    employeeId: string,
    email: string,
    excludedId?: string,
  ): Observable<boolean>;
}
