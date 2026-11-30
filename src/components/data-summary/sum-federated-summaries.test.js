import { sumFederatedSummaries } from './index';

// Set the summary URLs of a few nodes, as the global client builds them
const URLS = [
    'https://irb.mddbr.eu/api/rest/current/projects/summary',
    'https://cineca.mddbr.eu/api/rest/current/projects/summary',
    'https://jsc.mddbr.eu/api/rest/current/projects/summary',
];

// Set a node summary, as the API returns it
const summary = projectsCount => ({
    projectsCount,
    mdCount: projectsCount * 2,
    totalTime: '100',
    totalFrames: 10,
    totalFiles: 10,
    totalAnalyses: 10,
});

const answered = (url, projectsCount) => ({ url, loading: false, payload: summary(projectsCount), error: null });
const loading = url => ({ url, loading: true });
const failed = url => ({ url, loading: false, payload: null, error: new Error('The node is not responding') });

describe('sumFederatedSummaries', () => {
    it('adds up the summaries of all nodes once they have all answered', () => {
        const responses = [answered(URLS[0], 4674), answered(URLS[1], 29648), answered(URLS[2], 5414)];
        const { displaySummaryPayload, summaryCoverage } = sumFederatedSummaries(responses, URLS);
        expect(displaySummaryPayload.projectsCount).toBe(39736);
        expect(displaySummaryPayload.mdCount).toBe(79472);
        expect(summaryCoverage).toEqual({ available: 3, total: 3 });
    });

    // The slowest nodes to answer are usually the largest ones, so a partial sum is not just
    // incomplete: it misses most of the data while looking like the global total
    it('returns nothing while any node is still loading', () => {
        const responses = [answered(URLS[0], 4674), loading(URLS[1]), answered(URLS[2], 5414)];
        expect(sumFederatedSummaries(responses, URLS)).toEqual({
            displaySummaryPayload: null,
            summaryCoverage: null,
            summaryPending: true,
        });
    });

    it('returns nothing while some node has not been requested yet', () => {
        const responses = [answered(URLS[0], 4674)];
        expect(sumFederatedSummaries(responses, URLS)).toEqual({
            displaySummaryPayload: null,
            summaryCoverage: null,
            summaryPending: true,
        });
    });

    it('returns nothing while the list of nodes has not arrived yet', () => {
        expect(sumFederatedSummaries([], [])).toEqual({
            displaySummaryPayload: null,
            summaryCoverage: null,
            summaryPending: true,
        });
    });

    it('ignores responses which do not belong to the requested URLs', () => {
        const responses = [
            answered('https://oxford.mddbr.eu/api/rest/current/projects/summary', 9129),
            answered(URLS[0], 4674), answered(URLS[1], 29648), answered(URLS[2], 5414),
        ];
        const { displaySummaryPayload, summaryCoverage } = sumFederatedSummaries(responses, URLS);
        expect(displaySummaryPayload.projectsCount).toBe(39736);
        expect(summaryCoverage).toEqual({ available: 3, total: 3 });
    });

    it('adds up the nodes which answered and reports the coverage when some node failed', () => {
        const responses = [answered(URLS[0], 4674), failed(URLS[1]), answered(URLS[2], 5414)];
        const { displaySummaryPayload, summaryCoverage } = sumFederatedSummaries(responses, URLS);
        expect(displaySummaryPayload.projectsCount).toBe(10088);
        expect(summaryCoverage).toEqual({ available: 2, total: 3 });
    });

    it('returns nothing when every node failed', () => {
        const responses = URLS.map(failed);
        expect(sumFederatedSummaries(responses, URLS)).toEqual({
            displaySummaryPayload: null,
            summaryCoverage: null,
            summaryPending: false,
        });
    });
});
