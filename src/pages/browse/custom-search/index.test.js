import { isCurrentLocation, cycleOption, parseUrlFilters, parseQuery } from '.';

describe('isCurrentLocation', () => {
  it('matches the same parameters despite a different encoding or order', () => {
    const location = { pathname: '/browse', search: "?search=kin&filter=node%3Deq%3D%27mmb%27%2C%27inria%27" };
    expect(isCurrentLocation("/browse?filter=node=eq='mmb','inria'&search=kin", location)).toBe(true);
  });

  it('matches an empty search', () => {
    expect(isCurrentLocation('/browse?', { pathname: '/browse', search: '' })).toBe(true);
  });

  it('does not match when a parameter changes', () => {
    const location = { pathname: '/browse', search: '?search=kin' };
    expect(isCurrentLocation('/browse?search=kinase', location)).toBe(false);
  });

  it('does not match a different path', () => {
    const location = { pathname: '/', search: '?search=kin' };
    expect(isCurrentLocation('/browse?search=kin', location)).toBe(false);
  });
});

describe('cycleOption', () => {
  it('goes from not set to included, then excluded, then not set again', () => {
    const included = cycleOption(undefined, 'protein');
    expect(included).toEqual({ '==': ['protein'], '!=': [] });
    const excluded = cycleOption(included, 'protein');
    expect(excluded).toEqual({ '==': [], '!=': ['protein'] });
    expect(cycleOption(excluded, 'protein')).toEqual({ '==': [], '!=': [] });
  });

  it('leaves the other options as they are', () => {
    expect(cycleOption({ '==': ['dna'], '!=': ['lipid'] }, 'protein'))
      .toEqual({ '==': ['dna', 'protein'], '!=': ['lipid'] });
  });
});

describe('filters of checkbox options', () => {
  it('reads the included and the excluded options from the URL', () => {
    const query = parseUrlFilters(["keyword=eq='protein','dna'", "keyword=ne='lipid'"]);
    expect(query['metadata.SYSKEYS']).toEqual({ '==': ['protein', 'dna'], '!=': ['lipid'] });
  });

  it('writes an equal and a not equal filter, and none for an empty list', () => {
    const location = { pathname: '/browse', search: '' };
    const url = parseQuery({ 'metadata.SYSKEYS': { '==': ['protein'], '!=': ['lipid', 'dna'] } }, location);
    expect(url).toBe("/browse?filter=keyword=eq='protein'&filter=keyword=ne='lipid','dna'");
    expect(parseQuery({ 'metadata.SYSKEYS': { '==': [], '!=': ['lipid'] } }, location))
      .toBe("/browse?filter=keyword=ne='lipid'");
  });
});
