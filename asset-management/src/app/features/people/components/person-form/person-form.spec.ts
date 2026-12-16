import { TestBed } from '@angular/core/testing';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Person } from '../../models/person.model';
import { PeopleService } from '../../services/people.service';
import { LocationsService } from '../../../locations/services/locations.service';
import { PersonForm } from './person-form';

class PersonFormTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { cancel: 'Cancel', save: 'Save', retry: 'Retry' },
      people: {
        form: {
          required: 'Required field.',
          invalidEmail: 'Enter a valid email address.',
          reviewRequired: 'Complete the required fields.',
          duplicateIdentity: 'Employee ID or email already exists.',
          saveError: 'Unable to save person.',
          employeeId: 'Employee ID',
          name: 'Name',
          email: 'Email',
          department: 'Department',
          jobTitle: 'Job title',
          location: 'Location',
          chooseLocation: 'Choose location',
          locationLoadError: 'Unable to load locations.',
          noLocations: 'No locations are available. Add a location before saving a person.',
          employmentStatus: 'Employment status',
          chooseEmploymentStatus: 'Choose employment status',
          active: 'Active',
          inactive: 'Inactive',
        },
      },
    });
  }
}

const person: Person = {
  id: 'person-1',
  employeeId: 'EMP-001',
  name: 'Ahmed Hassan',
  email: 'ahmed@example.com',
  department: 'IT',
  jobTitle: 'Administrator',
  locationId: 'loc-cairo',
  employmentStatus: 'active',
};

const validFormValue = {
  employeeId: person.employeeId,
  name: person.name,
  email: person.email,
  department: person.department,
  jobTitle: person.jobTitle,
  locationId: person.locationId,
  employmentStatus: person.employmentStatus,
};

describe('PersonForm', () => {
  let createPerson: ReturnType<typeof vi.fn>;
  let updatePerson: ReturnType<typeof vi.fn>;
  let getLocations: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    createPerson = vi.fn(() => of(person));
    updatePerson = vi.fn(() => of(person));
    getLocations = vi.fn(() => of([
      { id: 'loc-cairo', name: 'Cairo' },
      { id: 'loc-alexandria', name: 'Alexandria' },
      { id: 'loc-new-cairo', name: 'New Cairo' },
    ]));

    TestBed.configureTestingModule({
      imports: [PersonForm],
      providers: [
        {
          provide: PeopleService,
          useValue: { createPerson, updatePerson },
        },
        { provide: LocationsService, useValue: { getLocations } },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: PersonFormTestTranslocoLoader,
        }),
      ],
    });
  });

  it('rejects required fields and associates visible errors with their controls', () => {
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    fixture.detectChanges();

    form.submit();
    fixture.detectChanges();

    expect(createPerson).not.toHaveBeenCalled();
    expect(form.form.invalid).toBe(true);
    expect(form.error()).toBe('Complete the required fields.');

    for (const controlId of [
      'employee-id',
      'person-name',
      'person-email',
      'person-department',
      'person-job-title',
      'person-location',
      'employment-status',
    ]) {
      const control = controlId === 'person-location'
        ? fixture.nativeElement.querySelector('p-select[formcontrolname="locationId"]')
        : fixture.nativeElement.querySelector(`#${controlId}`);
      const errorId = control.getAttribute('aria-describedby');
      expect(errorId).toBeTruthy();
      expect(fixture.nativeElement.querySelector(`#${errorId}`)?.textContent).toContain(
        'Required field.',
      );
      expect(
        fixture.nativeElement.querySelector(
          controlId === 'person-location' ? '#person-location-label' : `label[for="${controlId}"]`,
        )?.textContent,
      ).toContain('*');
    }
  });

  it('surfaces duplicate identity errors without clearing entered values or form state', () => {
    createPerson.mockImplementation(() =>
      throwError(() => new Error('Employee ID or email already exists')),
    );
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    fixture.detectChanges();
    form.form.setValue(validFormValue);
    form.form.markAsDirty();

    form.submit();
    fixture.detectChanges();

    expect(form.error()).toBe('Employee ID or email already exists.');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Employee ID or email already exists.',
    );
    expect(form.form.getRawValue()).toEqual(validFormValue);
    expect(form.form.dirty).toBe(true);
    expect(form.loading()).toBe(false);
  });

  it('resets the form and emits the saved person only after persistence succeeds', () => {
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    const saved = vi.spyOn(form.saved, 'emit');
    fixture.detectChanges();
    form.form.setValue(validFormValue);
    form.form.markAsDirty();

    form.submit();

    expect(createPerson).toHaveBeenCalledWith(validFormValue);
    expect(form.form.pristine).toBe(true);
    expect(form.form.untouched).toBe(true);
    expect(form.form.controls.name.value).toBe('');
    expect(saved).toHaveBeenCalledWith(person);
  });

  it('patches the current record and updates it in edit mode', () => {
    const fixture = TestBed.createComponent(PersonForm);
    fixture.componentRef.setInput('person', person);
    fixture.detectChanges();
    const form = fixture.componentInstance;

    expect(form.editingId()).toBe(person.id);
    expect(form.form.getRawValue()).toEqual(validFormValue);

    form.form.controls.name.setValue('Updated Name');
    form.submit();

    expect(updatePerson).toHaveBeenCalledWith(person.id, {
      ...validFormValue,
      name: 'Updated Name',
    });
    expect(createPerson).not.toHaveBeenCalled();
  });

  it('loads catalog locations and saves the selected location ID', () => {
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    fixture.detectChanges();

    expect(getLocations).toHaveBeenCalledOnce();
    expect(form.locationOptions()).toEqual([
      { id: 'loc-cairo', name: 'Cairo' },
      { id: 'loc-alexandria', name: 'Alexandria' },
      { id: 'loc-new-cairo', name: 'New Cairo' },
    ]);
    expect(form.form.get('locationId')?.value).toBe('');
    form.form.patchValue(validFormValue);
    form.submit();

    expect(createPerson).toHaveBeenCalledWith(validFormValue);
  });

  it('shows a load error, blocks unlinked submission, and recovers after retry', () => {
    getLocations
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValueOnce(of([{ id: 'loc-cairo', name: 'Cairo' }]));
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Unable to load locations.',
    );
    expect(fixture.nativeElement.querySelector('.location-load-error button')?.textContent).toContain(
      'Retry',
    );
    expect(fixture.nativeElement.querySelector('button[type="submit"]')?.disabled).toBe(true);

    form.form.setValue(validFormValue);
    form.submit();
    expect(createPerson).not.toHaveBeenCalled();
    expect(updatePerson).not.toHaveBeenCalled();

    fixture.nativeElement.querySelector('.location-load-error button').click();
    fixture.detectChanges();

    expect(getLocations).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')?.disabled).toBe(false);
    form.submit();
    expect(createPerson).toHaveBeenCalledWith(validFormValue);
  });

  it('shows a separate empty-catalog state and blocks unlinked submission', () => {
    getLocations.mockReturnValue(of([]));
    const fixture = TestBed.createComponent(PersonForm);
    const form = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No locations are available. Add a location before saving a person.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.location-load-error')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('p-select[formcontrolname="locationId"]'),
    ).toBeTruthy();
    expect(fixture.nativeElement.querySelector('input[formcontrolname="locationId"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('button[type="submit"]')?.disabled).toBe(true);

    form.form.setValue(validFormValue);
    form.submit();
    expect(createPerson).not.toHaveBeenCalled();
  });
});
