import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { LocationsService } from '../../services/locations.service';
import { LocationDirectoryRow } from '../../models/location.model';
import { LocationsList } from './locations-list';

class LocationsTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { add: 'Add', edit: 'Edit', delete: 'Delete', cancel: 'Cancel', save: 'Save', retry: 'Retry', clear: 'Clear' },
      shell: { locations: 'Locations', product: 'Asset Operations' },
      locations: {
        title: 'Locations', description: 'Manage locations.',
        addLocation: 'Add location', editLocation: 'Edit location', deleteLocation: 'Delete location',
        searchPlaceholder: 'Search locations', locationName: 'Location name',
        assetCount: 'Assets', employeeCount: 'People', actions: 'Actions',
        required: 'Location name is required.', duplicateName: 'Location name already exists.',
        saveError: 'Unable to save location.', loadError: 'Unable to load locations.',
        deleteError: 'Unable to delete location.', inUse: 'This location is in use and cannot be deleted.',
        deleteConfirmation: 'Delete {{ name }}?', deleteDescription: 'This action cannot be undone.',
        deleted: 'Location deleted.', loading: 'Loading locations...',
        emptyTitle: 'No locations yet', emptyDescription: 'Add a location to get started.',
        noResultsTitle: 'No locations found', noResultsDescription: 'Try another search.',
        clearSearch: 'Clear search', reviewRequired: 'Enter a location name.',
        summaryTitle: 'Location summary', summaryLocations: 'Locations',
        summaryAssets: 'Assigned assets', summaryPeople: 'People'
      }
    });
  }
}

const rows: LocationDirectoryRow[] = [
  { id: 'loc-cairo', name: 'Cairo', assignedAssetsCount: 2, employeeCount: 3 },
  { id: 'loc-new-cairo', name: 'New Cairo', assignedAssetsCount: 0, employeeCount: 0 },
];

describe('LocationsList', () => {
  let getDirectory: ReturnType<typeof vi.fn>;
  let createLocation: ReturnType<typeof vi.fn>;
  let updateLocation: ReturnType<typeof vi.fn>;
  let deleteLocation: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getDirectory = vi.fn(() => of(rows));
    createLocation = vi.fn((name: string) => of({ id: 'loc-created', name }));
    updateLocation = vi.fn((id: string, name: string) => of({ id, name }));
    deleteLocation = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      imports: [LocationsList],
      providers: [
        { provide: LocationsService, useValue: { getDirectory, createLocation, updateLocation, deleteLocation } },
        provideRouter([]),
        provideTransloco({
          config: { availableLangs: ['en'], defaultLang: 'en', fallbackLang: 'en', reRenderOnLangChange: true, prodMode: true },
          loader: LocationsTestTranslocoLoader,
        }),
      ],
    });
  });

  it('renders seeded location rows and stable counts', () => {
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cairo');
    expect(fixture.nativeElement.textContent).toContain('New Cairo');
    expect(fixture.nativeElement.textContent).toContain('2');
    expect(fixture.nativeElement.textContent).toContain('3');
  });

  it('renders summary totals for the current directory rows', () => {
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();

    const values = Array.from(
      fixture.nativeElement.querySelectorAll('.summary-value'),
      (element: Element) => element.textContent?.trim(),
    );
    expect(values).toEqual(['2', '2', '3']);
  });

  it('shows zero summary totals when a search has no matches', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    getDirectory.mockReturnValueOnce(of([]));

    page.onSearch('missing');
    fixture.detectChanges();

    const values = Array.from(
      fixture.nativeElement.querySelectorAll('.summary-value'),
      (element: Element) => element.textContent?.trim(),
    );
    expect(values).toEqual(['0', '0', '0']);
  });

  it('does not show stale summary totals while a search is pending', () => {
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();
    getDirectory.mockReturnValueOnce(new Subject<LocationDirectoryRow[]>());

    fixture.componentInstance.onSearch('pending');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.location-summary')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.summary-values')).toBeNull();
    expect(fixture.nativeElement.querySelector('.summary-state')?.textContent).toContain(
      'Loading locations...',
    );
  });

  it('does not show stale summary totals after a search fails', () => {
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();
    getDirectory.mockReturnValueOnce(throwError(() => new Error('offline')));

    fixture.componentInstance.onSearch('failed');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.location-summary')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.summary-values')).toBeNull();
    expect(fixture.nativeElement.querySelector('.summary-state')?.textContent).toContain(
      'Unable to load locations.',
    );
  });

  it('ignores stale directory responses and errors after a newer search succeeds', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    const olderRequest = new Subject<LocationDirectoryRow[]>();
    const newerRequest = new Subject<LocationDirectoryRow[]>();
    getDirectory.mockReturnValueOnce(olderRequest).mockReturnValueOnce(newerRequest);

    page.onSearch('older');
    page.onSearch('newer');
    newerRequest.next([
      { id: 'loc-newer', name: 'Newer result', assignedAssetsCount: 7, employeeCount: 4 },
    ]);
    olderRequest.next([
      { id: 'loc-older', name: 'Older result', assignedAssetsCount: 2, employeeCount: 1 },
    ]);
    fixture.detectChanges();

    expect(page.rows().map((row) => row.name)).toEqual(['Newer result']);
    expect(fixture.nativeElement.querySelectorAll('.summary-value')[1].textContent.trim()).toBe('7');
    expect(page.loading()).toBe(false);
    expect(page.error()).toBe('');

    olderRequest.error(new Error('stale failure'));
    fixture.detectChanges();

    expect(page.rows().map((row) => row.name)).toEqual(['Newer result']);
    expect(fixture.nativeElement.querySelectorAll('.summary-value')[1].textContent.trim()).toBe('7');
    expect(page.loading()).toBe(false);
    expect(page.error()).toBe('');
  });

  it('renders the table inside its horizontal scroll wrapper', () => {
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.table-scroll-wrapper table')).not.toBeNull();
  });

  it('shows no-search-results state when the search has no matches', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    getDirectory.mockReturnValueOnce(of([]));

    page.onSearch('missing');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No locations found');
    expect(fixture.nativeElement.textContent).not.toContain('No locations yet');
  });

  it('searches and clears search', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    getDirectory.mockClear();
    page.onSearch('  cairo ');
    expect(getDirectory).toHaveBeenCalledWith('  cairo ');
    page.clearSearch();
    expect(getDirectory).toHaveBeenCalledWith('');
  });

  it('opens create/edit dialogs and reloads after save', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openCreateDialog();
    page.form.controls.name.setValue(' Giza ');
    page.save();
    expect(createLocation).toHaveBeenCalledWith('Giza');
    expect(page.dialogVisible()).toBe(false);

    page.openEditDialog(rows[0]);
    page.form.controls.name.setValue('Old Cairo');
    page.save();
    expect(updateLocation).toHaveBeenCalledWith('loc-cairo', 'Old Cairo');
  });

  it('retains entered values after save errors', () => {
    createLocation.mockReturnValue(throwError(() => new Error('Location name already exists')));
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openCreateDialog();
    page.form.controls.name.setValue(' Cairo ');
    page.save();
    expect(page.form.controls.name.value).toBe(' Cairo ');
    expect(page.saveError()).toBe('locations.duplicateName');
  });

  it('keeps a generic save error visible', () => {
    createLocation.mockReturnValue(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openCreateDialog();
    page.form.controls.name.setValue('Giza');
    page.save();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.save-error')?.textContent).toContain('Unable to save location.');
  });

  it('requires a trimmed name', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openCreateDialog();
    page.form.controls.name.setValue('   ');
    page.save();
    expect(createLocation).not.toHaveBeenCalled();
    expect(page.form.controls.name.hasError('required')).toBe(true);
  });

  it('confirms delete and reloads counts after success', () => {
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openDeleteDialog(rows[1]);
    expect(page.deleteDialogVisible()).toBe(true);
    page.confirmDelete();
    expect(deleteLocation).toHaveBeenCalledWith('loc-new-cairo');
    expect(page.deleteDialogVisible()).toBe(false);
  });

  it('shows guarded in-use delete feedback', () => {
    deleteLocation.mockReturnValue(throwError(() => new Error('Location is in use')));
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openDeleteDialog(rows[0]);
    page.confirmDelete();
    expect(page.deleteError()).toBe('locations.inUse');
  });

  it('keeps a generic delete error visible', () => {
    deleteLocation.mockReturnValue(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    page.openDeleteDialog(rows[1]);
    page.confirmDelete();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.delete-error')?.textContent).toContain('Unable to delete location.');
  });

  it('shows retryable load errors and clears them after retry', () => {
    getDirectory.mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(page.error()).toBe('locations.loadError');
    getDirectory.mockReturnValue(of(rows));
    page.retry();
    expect(page.error()).toBe('');
  });

  it('shows the empty-catalog state', () => {
    getDirectory.mockReturnValue(of([]));
    const fixture = TestBed.createComponent(LocationsList);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No locations yet');
  });

  it('shows loading state while directory request is pending', () => {
    getDirectory.mockReturnValue({ subscribe: () => undefined } as never);
    const fixture = TestBed.createComponent(LocationsList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(page.loading()).toBe(true);
  });
});
