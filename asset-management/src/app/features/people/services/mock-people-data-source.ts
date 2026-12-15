import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { Person } from '../models/person.model';
import { PeopleDataSource } from './people-data-source';

@Injectable({ providedIn: 'root' })
export class MockPeopleDataSource implements PeopleDataSource {
  private people: Person[] = [
    {
      id: 'emp-1',
      employeeId: 'EMP-001',
      name: 'Ahmed Hassan',
      email: 'ahmed.hassan@example.com',
      department: 'IT',
      jobTitle: 'Senior Asset Analyst',
      location: 'Cairo',
      employmentStatus: 'active',
    },
    {
      id: 'emp-2',
      employeeId: 'EMP-002',
      name: 'Sara Ibrahim',
      email: 'sara.ibrahim@example.com',
      department: 'HR',
      jobTitle: 'People Operations Specialist',
      location: 'Cairo',
      employmentStatus: 'active',
    },
    {
      id: 'emp-3',
      employeeId: 'EMP-003',
      name: 'Omar Khaled',
      email: 'omar.khaled@example.com',
      department: 'Marketing',
      jobTitle: 'Marketing Coordinator',
      location: 'Alexandria',
      employmentStatus: 'active',
    },
    {
      id: 'emp-4',
      employeeId: 'EMP-004',
      name: 'Layla Mostafa',
      email: 'layla.mostafa@example.com',
      department: 'Finance',
      jobTitle: 'Financial Analyst',
      location: 'Cairo',
      employmentStatus: 'active',
    },
    {
      id: 'emp-5',
      employeeId: 'EMP-005',
      name: 'Nour Adel',
      email: 'nour.adel@example.com',
      department: 'Operations',
      jobTitle: 'Operations Coordinator',
      location: 'Alexandria',
      employmentStatus: 'active',
    },
  ];

  private nextPersonNumber = 1;

  getPeople(): Observable<Person[]> {
    return of(this.people.map((person) => ({ ...person }))).pipe(delay(220));
  }

  getPerson(id: string): Observable<Person | undefined> {
    const person = this.people.find((item) => item.id === id);
    return of(person ? { ...person } : undefined).pipe(delay(220));
  }

  createPerson(person: Omit<Person, 'id'>): Observable<Person> {
    if (!this.isIdentityAvailableSync(person.employeeId, person.email)) {
      return throwError(() => new Error(this.identityError(person.employeeId, person.email)));
    }

    const created: Person = {
      ...person,
      id: `person-${this.nextPersonNumber++}`,
    };
    this.people = [created, ...this.people];
    return of({ ...created }).pipe(delay(220));
  }

  updatePerson(id: string, changes: Partial<Person>): Observable<Person> {
    const index = this.people.findIndex((person) => person.id === id);
    if (index < 0) return throwError(() => new Error('Person not found'));

    const employeeId = changes.employeeId ?? this.people[index].employeeId;
    const email = changes.email ?? this.people[index].email;
    if (!this.isIdentityAvailableSync(employeeId, email, id)) {
      return throwError(() => new Error(this.identityError(employeeId, email, id)));
    }

    const updated: Person = { ...this.people[index], ...changes, id };
    this.people = this.people.map((person, personIndex) =>
      personIndex === index ? updated : person,
    );
    return of({ ...updated }).pipe(delay(220));
  }

  isIdentityAvailable(
    employeeId: string,
    email: string,
    excludedId?: string,
  ): Observable<boolean> {
    return of(this.isIdentityAvailableSync(employeeId, email, excludedId));
  }

  private isIdentityAvailableSync(
    employeeId: string,
    email: string,
    excludedId?: string,
  ): boolean {
    const normalizedEmployeeId = employeeId.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmployeeId || !normalizedEmail) return false;

    return !this.people.some((person) =>
      person.id !== excludedId &&
      (
        person.id.trim().toLowerCase() === normalizedEmployeeId ||
        person.employeeId.trim().toLowerCase() === normalizedEmployeeId ||
        person.email.trim().toLowerCase() === normalizedEmail
      ),
    );
  }

  private identityError(employeeId: string, email: string, excludedId?: string): string {
    const normalizedEmployeeId = employeeId.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const employeeIdExists = this.people.some((person) =>
      person.id !== excludedId &&
      (
        person.id.trim().toLowerCase() === normalizedEmployeeId ||
        person.employeeId.trim().toLowerCase() === normalizedEmployeeId
      ),
    );
    if (employeeIdExists) return 'Employee ID already exists';

    const emailExists = this.people.some((person) =>
      person.id !== excludedId &&
      person.email.trim().toLowerCase() === normalizedEmail,
    );
    if (emailExists) return 'Email already exists';
    return 'Employee ID and email are required';
  }
}
