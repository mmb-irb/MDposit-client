import React from 'react';
import { render } from '@testing-library/react';
import DataSummary from './index';
import useAPI from '../../hooks/use-api';
import { HOST_CONFIG } from '../../utils/constants';
import { buildFilter, getAlias } from '../../utils/filters';

// No request is answered: only the requested URLs matter here
vi.mock('../../hooks/use-api', () => ({ default: vi.fn(() => ({ loading: true })) }));
vi.mock('../../hooks/use-batch-api', () => ({ default: vi.fn(() => []) }));
// The frame step plot needs ResizeObserver, which jsdom does not have
vi.mock('./framestep', () => ({ default: () => null }));

// Fields the summary never shows, whose options are the slowest to count
const HIDDEN_PATHS = ['files.name', 'mds.files.name', 'mds.analyses.name'];

describe('DataSummary options request', () => {
    it('does not ask for the options of the hidden fields', () => {
        // Make sure the host fields include them, or this test would prove nothing
        const optionPaths = HOST_CONFIG.availableFields.filter(field => field.options).map(field => field.path);
        HIDDEN_PATHS.forEach(path => expect(optionPaths).toContain(path));

        render(<DataSummary internalFilters={[ buildFilter('metadata.COLLECTIONS', '==', 'PLAS-20K') ]} />);

        // Find the request for the options of every field, the one counting MDs too
        const optionsUrl = useAPI.mock.calls.map(([ url ]) => url)
            .find(url => url && url.includes('/options?') && url.includes('countMds=true'));
        const returned = new URL(optionsUrl, 'http://localhost').searchParams.getAll('return');
        HIDDEN_PATHS.forEach(path => expect(returned).not.toContain(getAlias(path)));
        // The rest of the fields are still requested
        expect(returned).toContain(getAlias('metadata.PDBIDS'));
    });
});
