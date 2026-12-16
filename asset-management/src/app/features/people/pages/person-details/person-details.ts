import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { Asset } from '../../../assets/models/asset.model';
import {
  Person,
  PersonDetails as PersonDetailsRecord,
  EmploymentStatus,
} from '../../models/person.model';
import { PeopleService } from '../../services/people.service';
import { PersonForm } from '../../components/person-form/person-form';
import { Location } from '../../../locations/models/location.model';
import { LocationsService } from '../../../locations/services/locations.service';

@Component({
  selector: 'app-person-details',
  imports: [
    CommonModule,
    RouterLink,
    ButtonModule,
    DialogModule,
    TableModule,
    PersonForm,
    TranslocoPipe,
  ],
  templateUrl: './person-details.html',
  styleUrl: './person-details.scss',
})
export class PersonDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly peopleService = inject(PeopleService);
  private readonly locationsService = inject(LocationsService);
  private readonly transloco = inject(TranslocoService);

  readonly details = signal<PersonDetailsRecord | undefined>(undefined);
  readonly locations = signal<Location[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly dialogVisible = signal(false);

  private currentId = '';

  constructor() {
    this.locationsService.getLocations().subscribe((locations) => this.locations.set(locations));
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.currentId = id;
        this.load(id);
      } else {
        this.loading.set(false);
        this.error.set('people.details.notFound');
      }
    });
  }

  openEditDialog(): void {
    this.dialogVisible.set(true);
  }

  onPersonSaved(_person: Person): void {
    this.dialogVisible.set(false);
    this.load(this.currentId);
  }

  retry(): void {
    if (this.currentId) this.load(this.currentId);
  }

  statusLabel(status: Asset['status']): string {
    return this.transloco.translate(
      `assets.status${status.charAt(0).toUpperCase()}${status.slice(1)}`,
    );
  }

  conditionLabel(condition: Asset['condition']): string {
    return this.transloco.translate(
      `assets.condition${condition.charAt(0).toUpperCase()}${condition.slice(1)}`,
    );
  }

  categoryLabel(category: string): string {
    const keyMap: Record<string, string> = {
      Laptop: 'Laptop',
      Desktop: 'Desktop',
      Monitor: 'Monitor',
      Mobile: 'Mobile',
      Printer: 'Printer',
      Server: 'Server',
      'Network Device': 'Network',
    };
    return this.transloco.translate(`assets.category${keyMap[category] ?? category}`);
  }

  employmentStatusLabel(status: EmploymentStatus): string {
    return this.transloco.translate(`people.${status}`);
  }

  locationName(locationId: string): string {
    return this.locations().find((location) => location.id === locationId)?.name ?? locationId;
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.peopleService.getPersonDetails(id).subscribe({
      next: (details) => {
        this.loading.set(false);
        this.details.set(details);
        if (!details) this.error.set('people.details.notFound');
      },
      error: () => {
        this.loading.set(false);
        this.error.set('people.details.loadError');
      },
    });
  }
}
