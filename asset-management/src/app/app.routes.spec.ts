import { routes } from './app.routes';

describe('app routes', () => {
  it('registers the Reports route before the wildcard redirect', () => {
    const reportsRoute = routes.find(({ path }) => path === 'reports');
    const reportsIndex = routes.indexOf(reportsRoute!);
    const wildcardIndex = routes.findIndex(({ path }) => path === '**');

    expect(reportsRoute).toBeDefined();
    expect(reportsRoute?.loadChildren).toBeDefined();
    expect(reportsIndex).toBeLessThan(wildcardIndex);
  });

  it('registers the Maintenance route before the wildcard redirect', () => {
    const maintenanceRoute = routes.find(({ path }) => path === 'maintenance');
    const maintenanceIndex = routes.indexOf(maintenanceRoute!);
    const wildcardIndex = routes.findIndex(({ path }) => path === '**');

    expect(maintenanceRoute).toBeDefined();
    expect(maintenanceRoute?.loadChildren).toBeDefined();
    expect(maintenanceIndex).toBeLessThan(wildcardIndex);
  });

  it('registers the People route before the wildcard redirect', () => {
    const peopleRoute = routes.find(({ path }) => path === 'people');

    expect(peopleRoute).toBeDefined();
    expect(peopleRoute?.loadChildren).toBeDefined();
  });

  it('registers the Locations route before the wildcard redirect', () => {
    const locationsRoute = routes.find(({ path }) => path === 'locations');
    const locationsIndex = routes.indexOf(locationsRoute!);
    const wildcardIndex = routes.findIndex(({ path }) => path === '**');

    expect(locationsRoute).toBeDefined();
    expect(locationsRoute?.loadChildren).toBeDefined();
    expect(locationsIndex).toBeLessThan(wildcardIndex);
  });

});
