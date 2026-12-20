import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { LocaleService } from '../../../../core/locale.service';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MultiSelectModule } from 'primeng/multiselect';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import {
  MaintenanceDirectory,
  MaintenancePriority,
  MaintenanceQuery,
  MaintenanceWorkOrder,
  MaintenanceWorkOrderRow,
  WorkOrderStatus,
} from '../../models/maintenance.model';
import { MaintenanceService } from '../../services/maintenance.service';

const EMPTY_QUERY: MaintenanceQuery = {
  search: '',
  statuses: [],
  priorities: [],
};

@Component({
  selector: 'app-maintenance-list',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    DialogModule,
    InputTextModule,
    MultiSelectModule,
    SelectModule,
    TableModule,
    TranslocoPipe,
  ],
  templateUrl: './maintenance-list.html',
  styleUrl: './maintenance-list.scss',
})
export class MaintenanceList {
  private readonly maintenanceService = inject(MaintenanceService);
  readonly locale = inject(LocaleService);
  private directoryRequestId = 0;

  readonly query = signal<MaintenanceQuery>({ ...EMPTY_QUERY });
  readonly directory = signal<MaintenanceDirectory | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly summary = computed(() =>
    this.loading() || this.loadError() ? null : (this.directory()?.summary ?? null),
  );
  readonly assetOptions = computed(
    () =>
      this.directory()?.assets.map((asset) => ({
        label: `${asset.assetTag} — ${asset.name}`,
        value: asset.id,
      })) ?? [],
  );
  readonly dialogVisible = signal(false);
  readonly statusConfirmationVisible = signal(false);
  readonly editingWorkOrder = signal<MaintenanceWorkOrderRow | null>(null);
  readonly saveError = signal('');
  readonly successMessage = signal('');
  readonly submitAttempted = signal(false);
  readonly saving = signal(false);

  readonly statusOptions: Array<{ labelKey: string; value: WorkOrderStatus }> = [
    { labelKey: 'maintenance.status.open', value: 'open' },
    { labelKey: 'maintenance.status.inProgress', value: 'inProgress' },
    { labelKey: 'maintenance.status.completed', value: 'completed' },
    { labelKey: 'maintenance.status.cancelled', value: 'cancelled' },
  ];
  readonly priorityOptions: Array<{ labelKey: string; value: MaintenancePriority }> = [
    { labelKey: 'maintenance.priority.low', value: 'low' },
    { labelKey: 'maintenance.priority.medium', value: 'medium' },
    { labelKey: 'maintenance.priority.high', value: 'high' },
    { labelKey: 'maintenance.priority.urgent', value: 'urgent' },
  ];

  readonly form = new FormGroup({
    assetId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    priority: new FormControl<MaintenancePriority>('medium', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    status: new FormControl<WorkOrderStatus>('open', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    reportedAt: new FormControl(this.localDate(), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    scheduledFor: new FormControl('', { nonNullable: true }),
    resolutionNote: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    this.loadDirectory();
  }

  onSearch(search: string): void {
    this.updateQuery({ search });
  }

  onStatusesChange(statuses: WorkOrderStatus[]): void {
    this.updateQuery({ statuses });
  }

  onPrioritiesChange(priorities: MaintenancePriority[]): void {
    this.updateQuery({ priorities });
  }

  clearFilters(): void {
    this.query.set({ ...EMPTY_QUERY });
    this.loadDirectory();
  }

  retry(): void {
    this.loadDirectory();
  }

  openCreateDialog(): void {
    this.editingWorkOrder.set(null);
    this.saveError.set('');
    this.successMessage.set('');
    this.submitAttempted.set(false);
    this.statusConfirmationVisible.set(false);
    this.form.reset({
      assetId: '',
      title: '',
      description: '',
      priority: 'medium',
      status: 'open',
      reportedAt: this.localDate(),
      scheduledFor: '',
      resolutionNote: '',
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.dialogVisible.set(true);
  }

  openEditDialog(workOrder: MaintenanceWorkOrderRow): void {
    this.editingWorkOrder.set(workOrder);
    this.saveError.set('');
    this.successMessage.set('');
    this.submitAttempted.set(false);
    this.statusConfirmationVisible.set(false);
    this.form.reset({
      assetId: workOrder.assetId,
      title: workOrder.title,
      description: workOrder.description,
      priority: workOrder.priority,
      status: workOrder.status,
      reportedAt: workOrder.reportedAt,
      scheduledFor: workOrder.scheduledFor ?? '',
      resolutionNote: workOrder.resolutionNote ?? '',
    });
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.dialogVisible.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.submitAttempted.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const editing = this.editingWorkOrder();
    if (editing && editing.status !== this.form.controls.status.value) {
      this.statusConfirmationVisible.set(true);
      return;
    }

    this.performSave();
  }

  confirmStatusChange(): void {
    this.statusConfirmationVisible.set(false);
    this.performSave();
  }

  cancelStatusChange(): void {
    this.statusConfirmationVisible.set(false);
  }

  private performSave(): void {
    const value = this.form.getRawValue();
    const title = value.title.trim();
    const description = value.description.trim();
    if (!title) this.form.controls.title.setErrors({ required: true });
    if (!description) this.form.controls.description.setErrors({ required: true });
    if (!title || !description || this.form.invalid) {
      this.submitAttempted.set(true);
      this.form.markAllAsTouched();
      return;
    }

    const input: Omit<MaintenanceWorkOrder, 'id'> = {
      ...value,
      title,
      description,
      scheduledFor: value.scheduledFor || undefined,
      resolutionNote: value.resolutionNote.trim() || undefined,
    };
    const editing = this.editingWorkOrder();
    const changes = editing ? this.getChangedFields(editing, input) : input;
    this.saving.set(true);
    this.saveError.set('');
    const request = editing
      ? this.maintenanceService.updateWorkOrder(editing.id, changes)
      : this.maintenanceService.createWorkOrder(input);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogVisible.set(false);
        this.successMessage.set(
          editing ? 'maintenance.updateSuccess' : 'maintenance.createSuccess',
        );
        this.editingWorkOrder.set(null);
        this.form.reset();
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.submitAttempted.set(false);
        this.loadDirectory();
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.saveError.set(
          error.message === 'Asset not found'
            ? 'maintenance.assetNotFound'
            : 'maintenance.saveError',
        );
      },
    });
  }

  private getChangedFields(
    existing: MaintenanceWorkOrder,
    input: Omit<MaintenanceWorkOrder, 'id'>,
  ): Partial<Omit<MaintenanceWorkOrder, 'id'>> {
    const changes: Partial<Omit<MaintenanceWorkOrder, 'id'>> = {};
    const fields: Array<keyof Omit<MaintenanceWorkOrder, 'id'>> = [
      'assetId',
      'title',
      'description',
      'priority',
      'status',
      'reportedAt',
      'scheduledFor',
      'resolutionNote',
    ];
    for (const field of fields) {
      if (existing[field] !== input[field]) Object.assign(changes, { [field]: input[field] });
    }
    return changes;
  }

  statusLabelKey(status: WorkOrderStatus): string {
    return `maintenance.status.${status}`;
  }

  priorityLabelKey(priority: MaintenancePriority): string {
    return `maintenance.priority.${priority}`;
  }

  private updateQuery(changes: Partial<MaintenanceQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
    this.loadDirectory();
  }

  private loadDirectory(): void {
    const requestId = ++this.directoryRequestId;
    const query = this.query();
    this.loading.set(true);
    this.loadError.set('');
    this.maintenanceService
      .getDirectory({
        ...query,
        statuses: [...query.statuses],
        priorities: [...query.priorities],
      })
      .subscribe({
        next: (directory) => {
          if (requestId !== this.directoryRequestId) return;
          this.directory.set(directory);
          this.loading.set(false);
        },
        error: () => {
          if (requestId !== this.directoryRequestId) return;
          this.loading.set(false);
          this.loadError.set('maintenance.loadError');
        },
      });
  }

  private localDate(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
