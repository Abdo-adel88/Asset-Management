import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { LocationDirectoryRow } from '../../models/location.model';
import { LocationsService } from '../../services/locations.service';

@Component({
  selector: 'app-locations-list',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    TranslocoPipe,
  ],
  templateUrl: './locations-list.html',
  styleUrl: './locations-list.scss',
})
export class LocationsList {
  private readonly locationsService = inject(LocationsService);
  private directoryRequestId = 0;

  readonly search = signal('');
  readonly rows = signal<LocationDirectoryRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly summary = computed(() => {
    if (this.loading() || this.error()) return null;

    const rows = this.rows();
    return {
      locationCount: rows.length,
      assetCount: rows.reduce((total, row) => total + row.assignedAssetsCount, 0),
      employeeCount: rows.reduce((total, row) => total + row.employeeCount, 0),
    };
  });
  readonly dialogVisible = signal(false);
  readonly editingLocation = signal<LocationDirectoryRow | null>(null);
  readonly saveError = signal('');
  readonly deleteDialogVisible = signal(false);
  readonly deletingLocation = signal<LocationDirectoryRow | null>(null);
  readonly deleteError = signal('');
  readonly saving = signal(false);
  readonly deleting = signal(false);

  readonly form = new FormGroup({
    name: new FormControl('', [Validators.required]),
  });

  constructor() {
    this.loadDirectory();
  }

  onSearch(search: string): void {
    this.search.set(search);
    this.loadDirectory();
  }

  clearSearch(): void {
    this.search.set('');
    this.loadDirectory();
  }

  retry(): void {
    this.loadDirectory();
  }

  openCreateDialog(): void {
    this.editingLocation.set(null);
    this.saveError.set('');
    this.form.reset({ name: '' });
    this.dialogVisible.set(true);
  }

  openEditDialog(row: LocationDirectoryRow): void {
    this.editingLocation.set(row);
    this.saveError.set('');
    this.form.reset({ name: row.name });
    this.dialogVisible.set(true);
  }

  save(): void {
    const nameControl = this.form.controls.name;
    const name = (nameControl.value ?? '').trim();
    if (!name) {
      nameControl.setErrors({ required: true });
      nameControl.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.saveError.set('');
    const editing = this.editingLocation();
    const result = editing
      ? this.locationsService.updateLocation(editing.id, name)
      : this.locationsService.createLocation(name);

    result.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogVisible.set(false);
        this.form.reset({ name: '' });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.loadDirectory();
      },
      error: (error: Error) => {
        this.saving.set(false);
        nameControl.setValue(nameControl.value ?? '');
        if (error.message === 'Location name already exists') {
          this.saveError.set('locations.duplicateName');
          nameControl.setErrors({ duplicate: true });
        } else if (error.message === 'Location name is required') {
          this.saveError.set('locations.required');
        } else {
          this.saveError.set('locations.saveError');
        }
      },
    });
  }

  openDeleteDialog(row: LocationDirectoryRow): void {
    this.deletingLocation.set(row);
    this.deleteError.set('');
    this.deleteDialogVisible.set(true);
  }

  confirmDelete(): void {
    const row = this.deletingLocation();
    if (!row) return;
    this.deleting.set(true);
    this.deleteError.set('');
    let completed = false;
    this.locationsService.deleteLocation(row.id).subscribe({
      next: () => {
        completed = true;
        this.finishDelete();
      },
      complete: () => {
        if (!completed) this.finishDelete();
      },
      error: (error: Error) => {
        this.deleting.set(false);
        this.deleteError.set(
          error.message === 'Location is in use'
            ? 'locations.inUse'
            : error.message === 'Location not found'
              ? 'locations.deleteError'
              : 'locations.deleteError',
        );
      },
    });
  }

  private finishDelete(): void {
    this.deleting.set(false);
    this.deleteDialogVisible.set(false);
    this.deletingLocation.set(null);
    this.loadDirectory();
  }

  cancelDelete(): void {
    this.deleteDialogVisible.set(false);
    this.deleteError.set('');
    this.deletingLocation.set(null);
  }

  private loadDirectory(): void {
    const requestId = ++this.directoryRequestId;
    this.loading.set(true);
    this.error.set('');
    this.locationsService.getDirectory(this.search()).subscribe({
      next: (rows) => {
        if (requestId !== this.directoryRequestId) return;
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        if (requestId !== this.directoryRequestId) return;
        this.rows.set([]);
        this.loading.set(false);
        this.error.set('locations.loadError');
      },
    });
  }
}
