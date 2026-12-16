import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import {
  Person,
  PersonDirectoryRow,
  PeopleDirectory,
  PeopleQuery,
  EmploymentStatus,
} from '../../models/person.model';
import { PeopleService } from '../../services/people.service';
import { PersonForm } from '../../components/person-form/person-form';
import { LocaleService } from '../../../../core/locale.service';
import { Location } from '../../../locations/models/location.model';
import { LocationsService } from '../../../locations/services/locations.service';

const EMPTY_QUERY: PeopleQuery = {
  search: '',
  departments: [],
  locations: [],
  employmentStatuses: [],
  hasAssignedAssets: 'all',
};

@Component({
  selector: 'app-people-list',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ButtonModule,
    DialogModule,
    InputTextModule,
    MultiSelectModule,
    SelectModule,
    TableModule,
    PersonForm,
    TranslocoPipe,
  ],
  templateUrl: './people-list.html',
  styleUrl: './people-list.scss',
})
export class PeopleList {
  private readonly peopleService = inject(PeopleService);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);
  readonly locale = inject(LocaleService);

  readonly query = signal<PeopleQuery>({ ...EMPTY_QUERY });
  readonly directory = signal<PeopleDirectory | undefined>(undefined);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly dialogVisible = signal(false);
  readonly dialogPerson = signal<Person | null>(null);
  readonly locations = signal<Location[]>([]);
  readonly locationOptions = signal<Array<{ label: string; value: string }>>([]);

  readonly departmentOptions = ['IT', 'HR', 'Finance', 'Marketing', 'Operations'].map((value) => ({
    label: value,
    value,
  }));
  readonly employmentStatusOptions: Array<{ labelKey: string; value: EmploymentStatus }> = [
    { labelKey: 'people.active', value: 'active' },
    { labelKey: 'people.inactive', value: 'inactive' },
  ];
  readonly assignedAssetOptions = [
    { labelKey: 'people.all', value: 'all' },
    { labelKey: 'people.yes', value: 'yes' },
    { labelKey: 'people.no', value: 'no' },
  ];

  constructor() {
    this.locationsService.getLocations().subscribe((locations) => {
      this.locations.set(locations);
      this.locationOptions.set(
        locations.map((location) => ({ label: location.name, value: location.id })),
      );
    });
    this.loadDirectory();
  }

  onSearch(search: string): void {
    this.updateQuery({ search });
  }

  onDepartmentsChange(departments: string[]): void {
    this.updateQuery({ departments });
  }

  onLocationsChange(locations: string[]): void {
    this.updateQuery({ locations });
  }

  onEmploymentStatusesChange(employmentStatuses: EmploymentStatus[]): void {
    this.updateQuery({ employmentStatuses });
  }

  onHasAssignedAssetsChange(hasAssignedAssets: PeopleQuery['hasAssignedAssets']): void {
    this.updateQuery({ hasAssignedAssets });
  }

  clearFilters(): void {
    this.query.set({ ...EMPTY_QUERY });
    this.loadDirectory();
  }

  openCreateDialog(): void {
    this.dialogPerson.set(null);
    this.dialogVisible.set(true);
  }

  openEditDialog(row: PersonDirectoryRow): void {
    const { assignedAssetsCount, recordedAssetValue, hasPartialAssetValue, ...person } = row;
    this.dialogPerson.set(person);
    this.dialogVisible.set(true);
  }

  onPersonSaved(_person: Person): void {
    this.dialogVisible.set(false);
    this.dialogPerson.set(null);
    this.loadDirectory();
  }

  retry(): void {
    this.loadDirectory();
  }

  statusLabel(status: EmploymentStatus): string {
    return this.transloco.translate(`people.${status}`);
  }

  locationName(locationId: string): string {
    return this.locations().find((location) => location.id === locationId)?.name ?? locationId;
  }

  private updateQuery(changes: Partial<PeopleQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
    this.loadDirectory();
  }

  private loadDirectory(): void {
    this.loading.set(true);
    this.error.set('');
    this.peopleService.getDirectory(this.query()).subscribe({
      next: (directory) => {
        this.directory.set(directory);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('people.loadError');
      },
    });
  }
}
