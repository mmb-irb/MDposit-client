import processHostConfig from './process-host-config';
import defaultQueryFields from './query-fields';

const getPaths = hostConfig => processHostConfig(hostConfig).availableFields.map(field => field.path);

describe('processHostConfig', () => {
  it('offers the fields of the global API only in global clients', () => {
    const globalField = 'references.collections.accession';
    const local = getPaths({ production: true });
    expect(local).toContain('accession');
    expect(local).not.toContain(globalField);
    const global = getPaths({ production: true, global: true });
    expect(global).toContain('accession');
    expect(global).toContain(globalField);
  });

  it('does not remove fields from the default ones', () => {
    processHostConfig({ production: true });
    expect(defaultQueryFields['General annotations'].some(field => field.global)).toBe(true);
  });
});
