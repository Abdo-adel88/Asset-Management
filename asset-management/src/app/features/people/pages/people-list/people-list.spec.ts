import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { App } from '../../../../app';
import { LocaleService } from '../../../../core/locale.service';
import { ThemeService } from '../../../../core/theme.service';
import { routes } from '../../../../app.routes';
import { Person, PersonDirectoryRow, PeopleDirectory } from '../../models/person.model';
import { PeopleService } from '../../services/people.service';
import { LocationsService } from '../../../locations/services/locations.service';
import { PeopleList } from './people-list';

class PeopleListTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { add: 'Add', edit: 'Edit', cancel: 'Cancel', retry: 'Retry', clear: 'Clear' },
      shell: {
        brand: 'WhiteMatter',
        product: 'Asset Operations',
        workspace: 'Workspace',
        operations: 'Operations',
        people: 'People',
        assets: 'Assets',
        dashboard: 'Dashboard',
        locations: 'Locations',
        maintenance: 'Maintenance',
        activity: 'Activity',
        reports: 'Reports',
        managerRole: 'IT Asset Manager',
        closeNavigation: 'Close navigation',
        toggleNavigation: 'Toggle navigation',
        toggleArabic: 'Switch to Arabic',
        toggleEnglish: 'Switch to English',
        search: 'Search',
        notifications: 'Notifications',
      },
      assets: { assetTag: 'Asset tag', assetName: 'Asset name', category: 'Category' },
      people: {
        title: 'People',
        description: 'Manage employees and their current assets.',
        addPerson: 'Add person',
        editPerson: 'Edit person',
        totalPeople: 'Total people',
        withAssets: 'With assets',
        withoutAssets: 'Without assets',
        searchPlaceholder: 'Search people',
        department: 'Department',
        location: 'Location',
        employmentStatus: 'Employment status',
        assignedAssets: 'Assigned assets',
        all: 'All',
        yes: 'Yes',
        no: 'No',
        clearFilters: 'Clear filters',
        employeeId: 'Employee ID',
        name: 'Name',
        email: 'Email',
        jobTitle: 'Job title',
        status: 'Status',
        assetCount: 'Assigned assets',
        assetValue: 'Recorded asset value',
        partialValue: 'Some asset costs are not recorded.',
        actions: 'Actions',
        active: 'Active',
        inactive: 'Inactive',
        loading: 'Loading people...',
        loadError: 'Unable to load people.',
        emptyTitle: 'No people yet',
        emptyDescription: 'Add a person to get started.',
        noResultsTitle: 'No people found',
        noResultsDescription: 'Try adjusting your search or filters.',
        form: {
          employeeId: 'Employee ID',
          name: 'Name',
          email: 'Email',
          department: 'Department',
          jobTitle: 'Job title',
          location: 'Location',
          employmentStatus: 'Employment status',
          active: 'Active',
          inactive: 'Inactive',
          required: 'Required field.',
          invalidEmail: 'Enter a valid email address.',
          reviewRequired: 'Complete required fields.',
          duplicateIdentity: 'Employee ID or email already exists.',
          saveError: 'Unable to save person.',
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

const row: PersonDirectoryRow = {
  ...person,
  assignedAssetsCount: 2,
  recordedAssetValue: 4500,
  hasPartialAssetValue: true,
};

const directory: PeopleDirectory = {
  summary: { total: 5, withAssignedAssets: 3, withoutAssignedAssets: 2 },
  people: [row],
};

describe('PeopleList', () => {
  let getDirectory: ReturnType<typeof vi.fn>;
  let getLocations: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getDirectory = vi.fn(() => of(directory));
    getLocations = vi.fn(() => of([
      { id: 'loc-cairo', name: 'Cairo' },
      { id: 'loc-alexandria', name: 'Alexandria' },
      { id: 'loc-new-cairo', name: 'New Cairo' },
    ]));
    TestBed.configureTestingModule({
      imports: [PeopleList],
      providers: [
        { provide: PeopleService, useValue: { getDirectory } },
        { provide: LocationsService, useValue: { getLocations } },
        provideRouter([]),
        { provide: LocaleService, useValue: { locale: signal<'en' | 'ar'>('en') } },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: PeopleListTestTranslocoLoader,
        }),
      ],
    });
  });

  it('renders the global people summary and directory records', () => {
    const fixture = TestBed.createComponent(PeopleList);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('5');
    expect(fixture.nativeElement.textContent).toContain('3');
    expect(fixture.nativeElement.textContent).toContain('2');
    expect(fixture.nativeElement.textContent).toContain(person.name);
    expect(fixture.nativeElement.textContent).toContain('4,500');
    expect(fixture.nativeElement.textContent).toContain('Some asset costs are not recorded.');
  });

  it('renders directory rows with the same column structure as the header', () => {
    const fixture = TestBed.createComponent(PeopleList);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.people-table-scroll p-table')).toBeTruthy();

    const table = fixture.nativeElement.querySelector('p-table');
    const headers = table?.querySelectorAll('thead th');
    const cells = table?.querySelector('tbody tr')?.querySelectorAll('td');

    expect(table).toBeTruthy();
    expect(headers?.length).toBe(10);
    expect(cells?.length).toBe(headers?.length);
  });

  it('reloads the directory when search and each filter group changes', () => {
    const fixture = TestBed.createComponent(PeopleList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    getDirectory.mockClear();

    page.onSearch('  ahmed ');
    page.onDepartmentsChange(['IT', 'HR']);
    page.onLocationsChange(['loc-cairo']);
    page.onEmploymentStatusesChange(['active']);
    page.onHasAssignedAssetsChange('yes');

    expect(getDirectory).toHaveBeenLastCalledWith({
      search: '  ahmed ',
      departments: ['IT', 'HR'],
      locations: ['loc-cairo'],
      employmentStatuses: ['active'],
      hasAssignedAssets: 'yes',
    });
    expect(getDirectory).toHaveBeenCalledTimes(5);
  });

  it('opens create and edit forms and reloads the current query after save', () => {
    const fixture = TestBed.createComponent(PeopleList);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    page.openCreateDialog();
    expect(page.dialogVisible()).toBe(true);
    expect(page.dialogPerson()).toBeNull();

    page.onSearch('Ahmed');
    page.openEditDialog(row);
    expect(page.dialogVisible()).toBe(true);
    expect(page.dialogPerson()).toEqual(person);
    getDirectory.mockClear();

    page.onPersonSaved(person);
    expect(page.dialogVisible()).toBe(false);
    expect(getDirectory).toHaveBeenCalledWith({
      search: 'Ahmed',
      departments: [],
      locations: [],
      employmentStatuses: [],
      hasAssignedAssets: 'all',
    });
  });

  it('shows a retryable load error and clears it after a successful retry', () => {
    getDirectory.mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(PeopleList);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    expect(page.error()).toBe('people.loadError');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Unable to load people.',
    );

    page.retry();
    fixture.detectChanges();

    expect(page.error()).toBe('');
    expect(page.loading()).toBe(false);
    expect(page.directory()).toEqual(directory);
  });

  it('distinguishes an empty directory from a directory with no matching results', () => {
    getDirectory
      .mockReturnValueOnce(
        of({ summary: { total: 0, withAssignedAssets: 0, withoutAssignedAssets: 0 }, people: [] }),
      )
      .mockReturnValueOnce(of({ summary: directory.summary, people: [] }));
    const fixture = TestBed.createComponent(PeopleList);
    const page = fixture.componentInstance;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No people yet');

    page.onSearch('no match');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No people found');
  });

  it('renders catalog location names while retaining IDs for location filters', () => {
    const fixture = TestBed.createComponent(PeopleList);
    const page = fixture.componentInstance;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('tbody tr')?.textContent).toContain('Cairo');
    expect(page.locationOptions()).toContainEqual({ label: 'Cairo', value: 'loc-cairo' });
  });
});

describe('People navigation', () => {
  it('recognizes /people and activates the localized sidebar link', async () => {
    const locale = { locale: signal<'en' | 'ar'>('en'), toggle: vi.fn() };
    const theme = { mode: signal<'light' | 'dark' | 'system'>('light'), setMode: vi.fn() };
    TestBed.configureTestingModule({
      imports: [App, PeopleList],
      providers: [
        provideRouter(routes),
        { provide: LocaleService, useValue: locale },
        { provide: ThemeService, useValue: theme },
        { provide: PeopleService, useValue: { getDirectory: () => of(directory) } },
        {
          provide: LocationsService,
          useValue: { getLocations: () => of([{ id: 'loc-cairo', name: 'Cairo' }]) },
        },
        provideTransloco({
          config: {
            availableLangs: ['en'],
            defaultLang: 'en',
            fallbackLang: 'en',
            reRenderOnLangChange: true,
            prodMode: true,
          },
          loader: PeopleListTestTranslocoLoader,
        }),
      ],
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    fixture.detectChanges();
    await router.navigateByUrl('/people');
    await fixture.whenStable();
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('a[routerLink="/people"]');
    expect(router.url).toBe('/people');
    expect(link?.textContent).toContain('People');
    expect(link?.classList.contains('active')).toBe(true);
  });
});
