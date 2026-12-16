import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Asset } from '../../../assets/models/asset.model';
import { PersonDetails as PersonDetailsRecord } from '../../models/person.model';
import { PeopleService } from '../../services/people.service';
import { LocationsService } from '../../../locations/services/locations.service';
import { PEOPLE_ROUTES } from '../../people.routes';
import { PersonDetails } from './person-details';

class PersonDetailsTestTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { retry: 'Retry' },
      assets: {
        categoryLaptop: 'Laptop',
        statusAssigned: 'Assigned',
        conditionGood: 'Good',
      },
      people: {
        name: 'Name',
        employeeId: 'Employee ID',
        email: 'Email',
        department: 'Department',
        jobTitle: 'Job title',
        location: 'Location',
        status: 'Status',
        active: 'Active',
        inactive: 'Inactive',
        editPerson: 'Edit person',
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
        details: {
          title: 'Person details',
          personalInformation: 'Personal information',
          employmentInformation: 'Employment information',
          assets: 'Currently assigned assets',
          assetTag: 'Asset tag',
          assetName: 'Asset name',
          category: 'Category',
          status: 'Status',
          condition: 'Condition',
          noAssets: 'No assets are currently assigned to this person.',
          loading: 'Loading person details...',
          loadError: 'Unable to load person details.',
          notFound: 'Person not found.',
        },
      },
    });
  }
}

const asset: Asset = {
  id: 'asset-1',
  assetTag: 'AST-001',
  name: 'Engineering laptop',
  category: 'Laptop',
  manufacturer: 'Dell',
  serialNumber: 'SN-001',
  status: 'assigned',
  condition: 'good',
  criticality: 'high',
  assignedTo: { id: 'person-1', name: 'Ahmed Hassan' },
  locationId: 'loc-cairo',
  purchaseDate: '2025-01-01',
  purchaseCost: 4500,
  createdAt: '2025-01-01',
  updatedAt: '2025-01-01',
};

const personDetails: PersonDetailsRecord = {
  id: 'person-1',
  employeeId: 'EMP-001',
  name: 'Ahmed Hassan',
  email: 'ahmed@example.com',
  department: 'IT',
  jobTitle: 'Administrator',
  locationId: 'loc-cairo',
  employmentStatus: 'active',
  assignedAssetsCount: 1,
  recordedAssetValue: 4500,
  hasPartialAssetValue: false,
  assets: [asset],
};

describe('PersonDetails', () => {
  let getPersonDetails: ReturnType<typeof vi.fn>;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    getPersonDetails = vi.fn(() => of(personDetails));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'people', children: PEOPLE_ROUTES }]),
        { provide: PeopleService, useValue: { getPersonDetails } },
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
          loader: PersonDetailsTestTranslocoLoader,
        }),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('loads personal, employment, and current assigned asset details', async () => {
    const page = await harness.navigateByUrl('/people/person-1', PersonDetails);

    expect(getPersonDetails).toHaveBeenCalledWith('person-1');
    expect(page.details()?.name).toBe('Ahmed Hassan');
    expect(harness.routeNativeElement?.textContent).toContain('ahmed@example.com');
    expect(harness.routeNativeElement?.textContent).toContain('Administrator');
    expect(harness.routeNativeElement?.textContent).toContain('Cairo');
    expect(harness.routeNativeElement?.textContent).not.toContain('loc-cairo');
    expect(harness.routeNativeElement?.textContent).toContain('Currently assigned assets');
    expect(harness.routeNativeElement?.textContent).toContain('Engineering laptop');
    expect(
      harness.routeNativeElement?.querySelector('a[href="/assets/asset-1"]')?.textContent,
    ).toContain('Engineering laptop');
  });

  it('renders assigned asset rows with cells aligned to their headers', async () => {
    await harness.navigateByUrl('/people/person-1', PersonDetails);

    expect(harness.routeNativeElement?.querySelector('.assets-table-scroll p-table')).toBeTruthy();

    const table = harness.routeNativeElement?.querySelector('p-table');
    const headers = table?.querySelectorAll('thead th');
    const cells = table?.querySelector('tbody tr')?.querySelectorAll('td');

    expect(table).toBeTruthy();
    expect(headers?.length).toBe(5);
    expect(cells?.length).toBe(headers?.length);
  });

  it('shows a not-found state for an unknown person and links back to the directory', async () => {
    getPersonDetails.mockReturnValue(of(undefined));
    const page = await harness.navigateByUrl('/people/missing', PersonDetails);

    expect(page.error()).toBe('people.details.notFound');
    expect(harness.routeNativeElement?.textContent).toContain('Person not found.');
    expect(harness.routeNativeElement?.querySelector('a[href="/people"]')).toBeTruthy();
  });

  it('can retry a failed load and show the person after the retry succeeds', async () => {
    getPersonDetails
      .mockReturnValueOnce(throwError(() => new Error('offline')))
      .mockReturnValueOnce(of(personDetails));
    const page = await harness.navigateByUrl('/people/person-1', PersonDetails);

    expect(page.error()).toBe('people.details.loadError');
    page.retry();
    harness.detectChanges();

    expect(page.error()).toBe('');
    expect(page.details()?.id).toBe('person-1');
    expect(getPersonDetails).toHaveBeenCalledTimes(2);
  });

  it('shows a separate empty state when the person has no currently assigned assets', async () => {
    getPersonDetails.mockReturnValue(of({ ...personDetails, assets: [], assignedAssetsCount: 0 }));
    const page = await harness.navigateByUrl('/people/person-1', PersonDetails);

    expect(page.details()?.assets).toEqual([]);
    expect(harness.routeNativeElement?.textContent).toContain(
      'No assets are currently assigned to this person.',
    );
  });

  it('opens the edit dialog and provides navigation back to the directory', async () => {
    const page = await harness.navigateByUrl('/people/person-1', PersonDetails);

    page.openEditDialog();
    harness.detectChanges();

    expect(page.dialogVisible()).toBe(true);
    expect(harness.routeNativeElement?.querySelector('a[href="/people"]')).toBeTruthy();
    expect(harness.routeNativeElement?.textContent).toContain('Edit person');

    page.onPersonSaved(personDetails);
    harness.detectChanges();

    expect(page.dialogVisible()).toBe(false);
    expect(getPersonDetails).toHaveBeenCalledTimes(2);
  });
});
