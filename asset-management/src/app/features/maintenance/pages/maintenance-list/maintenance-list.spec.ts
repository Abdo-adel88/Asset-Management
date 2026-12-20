import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { LocaleService } from '../../../../core/locale.service';
import {
  MaintenanceDirectory,
  MaintenanceWorkOrder,
  MaintenanceWorkOrderRow,
} from '../../models/maintenance.model';
import { MaintenanceService } from '../../services/maintenance.service';
import { MaintenanceList } from './maintenance-list';

describe('MaintenanceList', () => {
  const row: MaintenanceWorkOrderRow = {
    id: 'wo-1',
    assetId: 'asset-1',
    assetTag: 'AST-1001',
    assetName: 'Dell Laptop',
    title: 'Battery replacement',
    description: 'Replace a worn battery.',
    priority: 'high',
    status: 'open',
    reportedAt: '2026-12-10',
  };
  const directory: MaintenanceDirectory = {
    summary: { total: 1, open: 1, inProgress: 0, completed: 0 },
    assets: [{ id: row.assetId, assetTag: row.assetTag, name: row.assetName }],
    workOrders: [row],
  };

  function createPage(
    overrides: Partial<{
      getDirectory: () => Observable<MaintenanceDirectory>;
      createWorkOrder: (
        workOrder: Omit<MaintenanceWorkOrder, 'id'>,
      ) => Observable<MaintenanceWorkOrder>;
      updateWorkOrder: (
        id: string,
        changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>,
      ) => Observable<MaintenanceWorkOrder>;
    }> = {},
  ) {
    const maintenanceService = {
      getDirectory: vi.fn((): Observable<MaintenanceDirectory> => of(directory)),
      createWorkOrder: vi.fn((workOrder: Omit<MaintenanceWorkOrder, 'id'>) =>
        of({ ...workOrder, id: 'wo-created' }),
      ),
      updateWorkOrder: vi.fn((id: string, changes: Partial<Omit<MaintenanceWorkOrder, 'id'>>) =>
        of({ ...row, ...changes, id }),
      ),
      ...overrides,
    };
    TestBed.configureTestingModule({
      providers: [
        MaintenanceList,
        { provide: MaintenanceService, useValue: maintenanceService },
        { provide: LocaleService, useValue: { locale: () => 'en' } },
      ],
    });
    return {
      page: TestBed.inject(MaintenanceList),
      maintenanceService,
    };
  }

  it('shows loading until the directory request completes', () => {
    const response = new Subject<MaintenanceDirectory>();
    const { page } = createPage({ getDirectory: () => response.asObservable() });

    expect(page.loading()).toBe(true);
    response.next(directory);
    response.complete();
    expect(page.loading()).toBe(false);
    expect(page.directory()).toEqual(directory);
  });

  it('shows a load error and retries the directory request', () => {
    const getDirectory = vi
      .fn<() => Observable<MaintenanceDirectory>>()
      .mockReturnValueOnce(throwError(() => new Error('Unavailable')))
      .mockReturnValue(of(directory));
    const { page } = createPage({ getDirectory });

    expect(page.loadError()).toBe('maintenance.loadError');
    page.retry();

    expect(page.loadError()).toBe('');
    expect(page.directory()).toEqual(directory);
    expect(getDirectory).toHaveBeenCalledTimes(2);
  });

  it('preserves active search and filters when one filter changes', () => {
    const { page, maintenanceService } = createPage();
    page.onSearch('  battery ');
    page.onStatusesChange(['open', 'inProgress']);
    page.onPrioritiesChange(['urgent']);

    expect(maintenanceService.getDirectory).toHaveBeenLastCalledWith({
      search: '  battery ',
      statuses: ['open', 'inProgress'],
      priorities: ['urgent'],
    });
    expect(page.query()).toEqual({
      search: '  battery ',
      statuses: ['open', 'inProgress'],
      priorities: ['urgent'],
    });
  });

  it('requires form fields and leaves invalid create form open', () => {
    const { page, maintenanceService } = createPage();
    page.openCreateDialog();
    page.save();

    expect(page.form.invalid).toBe(true);
    expect(page.form.touched).toBe(true);
    expect(page.dialogVisible()).toBe(true);
    expect(maintenanceService.createWorkOrder).not.toHaveBeenCalled();
  });

  it('closes the dialog after successful create and refreshes the directory', () => {
    const { page, maintenanceService } = createPage();
    page.openCreateDialog();
    page.form.setValue({
      assetId: 'asset-1',
      title: '  Battery repair  ',
      description: '  Replace battery.  ',
      priority: 'high',
      status: 'open',
      reportedAt: '2026-12-20',
      scheduledFor: '',
      resolutionNote: '',
    });
    page.save();

    expect(maintenanceService.createWorkOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Battery repair',
        description: 'Replace battery.',
        status: 'open',
      }),
    );
    expect(page.dialogVisible()).toBe(false);
    expect(page.form.pristine).toBe(true);
    expect(maintenanceService.getDirectory).toHaveBeenCalledTimes(2);
    expect(page.successMessage()).toBe('maintenance.createSuccess');
  });

  it('confirms a status change and only sends changed edit fields', () => {
    const { page, maintenanceService } = createPage();
    page.openEditDialog(row);
    page.form.controls.title.setValue('  Battery repair  ');
    page.form.controls.status.setValue('completed');
    page.save();

    expect(page.statusConfirmationVisible()).toBe(true);
    expect(maintenanceService.updateWorkOrder).not.toHaveBeenCalled();

    page.confirmStatusChange();

    expect(maintenanceService.updateWorkOrder).toHaveBeenCalledWith('wo-1', {
      title: 'Battery repair',
      status: 'completed',
    });
    expect(page.successMessage()).toBe('maintenance.updateSuccess');
  });

  it('preserves entered values and keeps failed edit dialog open', () => {
    const updateWorkOrder = vi.fn((): Observable<MaintenanceWorkOrder> =>
      throwError(() => new Error('Save failed')),
    );
    const { page } = createPage({ updateWorkOrder });
    page.openEditDialog(row);
    page.form.controls.title.setValue('Changed title');
    page.save();

    expect(page.dialogVisible()).toBe(true);
    expect(page.form.controls.title.value).toBe('Changed title');
    expect(page.saveError()).toBe('maintenance.saveError');
  });
});
