import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { Location } from '../../../locations/models/location.model';
import { LocationsService } from '../../../locations/services/locations.service';
import { Person, EmploymentStatus } from '../../models/person.model';
import { PeopleService } from '../../services/people.service';

@Component({
  selector: 'app-person-form',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TranslocoPipe,
  ],
  templateUrl: './person-form.html',
  styleUrl: './person-form.scss',
})
export class PersonForm {
  private readonly fb = inject(FormBuilder);
  private readonly peopleService = inject(PeopleService);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);

  readonly person = input<Person | null>(null);
  readonly saved = output<Person>();
  readonly cancelled = output<void>();

  readonly editingId = signal<string | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly employmentStatuses: EmploymentStatus[] = ['active', 'inactive'];
  readonly locations = signal<Location[]>([]);
  readonly locationOptions = signal<Array<{ name: string; id: string }>>([]);
  readonly locationsLoading = signal(true);
  readonly locationsLoaded = signal(false);
  readonly locationLoadError = signal(false);
  readonly locationsReady = computed(
    () =>
      this.locationsLoaded() &&
      !this.locationsLoading() &&
      !this.locationLoadError() &&
      this.locations().length > 0,
  );

  readonly form = this.fb.nonNullable.group({
    employeeId: ['', Validators.required],
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    department: ['', Validators.required],
    jobTitle: ['', Validators.required],
    locationId: ['', Validators.required],
    employmentStatus: this.fb.nonNullable.control<EmploymentStatus | ''>('', Validators.required),
  });

  constructor() {
    this.loadLocations();

    effect(() => {
      const person = this.person();
      this.editingId.set(person?.id);
      this.form.reset(
        person
          ? {
              employeeId: person.employeeId,
              name: person.name,
              email: person.email,
              department: person.department,
              jobTitle: person.jobTitle,
              locationId: person.locationId,
              employmentStatus: person.employmentStatus,
            }
          : undefined,
      );
    });
  }

  submit(): void {
    this.error.set('');

    if (!this.locationsReady()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.transloco.translate('people.form.reviewRequired'));
      return;
    }

    const { employmentStatus, ...personFields } = this.form.getRawValue();
    if (employmentStatus === '') {
      this.form.markAllAsTouched();
      this.error.set(this.transloco.translate('people.form.reviewRequired'));
      return;
    }

    const value = { ...personFields, employmentStatus };
    this.loading.set(true);
    const id = this.editingId();
    const request = id
      ? this.peopleService.updatePerson(id, value)
      : this.peopleService.createPerson(value);

    request.subscribe({
      next: (person) => {
        this.loading.set(false);
        this.form.reset();
        this.saved.emit(person);
      },
      error: (saveError: Error) => {
        this.loading.set(false);
        this.error.set(
          saveError.message === 'Employee ID or email already exists'
            ? this.transloco.translate('people.form.duplicateIdentity')
            : this.transloco.translate('people.form.saveError'),
        );
      },
    });
  }

  fieldInvalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }

  fieldError(name: keyof typeof this.form.controls): string {
    const control = this.form.controls[name];
    const key = control.hasError('email') ? 'people.form.invalidEmail' : 'people.form.required';
    return this.transloco.translate(key);
  }

  retryLocations(): void {
    this.loadLocations();
  }

  private loadLocations(): void {
    this.locationsLoading.set(true);
    this.locationLoadError.set(false);
    this.locationsLoaded.set(false);
    this.locationsService.getLocations().subscribe({
      next: (locations) => {
        this.locations.set(locations);
        this.locationOptions.set(locations.map(({ id, name }) => ({ id, name })));
        this.locationsLoading.set(false);
        this.locationsLoaded.set(true);
      },
      error: () => {
        this.locations.set([]);
        this.locationOptions.set([]);
        this.locationsLoading.set(false);
        this.locationLoadError.set(true);
      },
    });
  }
}
