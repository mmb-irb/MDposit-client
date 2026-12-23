// React logic
import React, { useMemo } from 'react';
import { useParams } from 'react-router';
// Hooks
import useAPI from 'src/hooks/use-api'; // API acces

// Additional components
import Loading from 'src/components/loading'; // Displays an animated "loading" circle
import Card from 'src/components/animated-card';
import LogoImg from 'src/components/logo-img';
import { DecoratedList, DecoratedListItem } from 'src/components/decorated-list';
import ProjectBrowser from 'src/components/project-browser';
import { CardContent, Typography, Button } from '@mui/material';
import { Link } from 'react-router';

// Constants
import {
    BASE_VERSIONED_PATH,
    BASE_PATH_PROJECTS
} from 'src/utils/constants';
// Reference handler
import { Reference } from 'src/utils/reference-manager';
// Filters builder
import { buildFilter, buildReturn, stringifyQuery } from 'src/utils/filters';


// Set option fields to search among projects which belong to a collection
const PROJECT_OPTIONS = {
    'Authors': 'metadata.AUTHORS',
    'Groups': 'metadata.GROUPS',
    'System keywords': 'metadata.SYSKEYS',
};

// The main component
const Collection = () => {
    // Get the project accession according to the URL
    // Get the actual page where the user is going according to the URL
    const { id: collectionId } = useParams();
    // Get the reference data for the corresponding reference id
    const referenceURL = `${BASE_VERSIONED_PATH}/references/collections/${collectionId}`
    const {
        loading: referenceLoading,
        payload: referenceData,
        error: referenceError
    } = useAPI(referenceURL);

    // Use the reference handler
    const reference = useMemo(() => {
        if (!referenceData) return;
        return new Reference('collections', referenceData);
    }, [referenceData]);

    // Using the options API endpoint, get a summary of values from simulations in this collection
    // Use the id in the reference, since the one in the URL may be a collection accession (e.g. 'MDC-A0001')
    const collectionFilter = reference && buildFilter('metadata.COLLECTIONS', '==', reference.id);
    const returned = buildReturn(Object.values(PROJECT_OPTIONS));
    const optionsUrl = collectionFilter ?
        `${BASE_PATH_PROJECTS}/options?${stringifyQuery({ filter: collectionFilter })}&${returned}` : null;
    const { payload: optionsPayload, error: optionsError } = useAPI(optionsUrl);

    // Set also the internal filters for the project browser
    const browserInternalFilters = useMemo(() => [ collectionFilter ], [collectionFilter]);

    if (referenceLoading) return <Loading />;
    if (referenceError) return referenceError.toString();
    if (optionsError) return optionsError.toString();
    if (!reference) return <Loading />;
    
    // Return the accession routes
    return (<>
        <Button
            component={Link}
            to="/collections"
            variant="outlined"
            size="small"
            style={{ marginBottom: '1em' }}
        >
            ← Back to collections
        </Button>
        <Card>
        <CardContent>
            <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1em',
                }} >
                <div>
                    <Typography marginBottom={'10px'} variant="h6" sx={{ fontSize: '1.4rem' }}>
                        {reference.name}
                    </Typography>
                    <div style={{ 'marginBottom': '0.5em' }}>{reference.description}</div>
                    <DecoratedList>
                    {Object.entries(PROJECT_OPTIONS).map(([optionName, optionField]) => {
                        if (!optionsPayload) return;
                        // Get the option values
                        const optionValues = optionsPayload[optionField];
                        // Remove null values form the option values
                        delete optionValues[null];
                        // If the final object is empty then do not show the section at all
                        if (Object.keys(optionValues).length === 0) return;
                        return (<DecoratedListItem key={optionName} title={optionName} breakWord>
                            {Object.keys(optionValues).join(', ')}
                        </DecoratedListItem>)
                    })}
                    {reference.doi && <DecoratedListItem title="DOI" breakWord>
                        <a
                        href={`https://doi.org/${reference.doi}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        >
                        {reference.doi}
                        </a>
                    </DecoratedListItem>}
                    {reference.links && reference.links.length > 0 &&
                    <DecoratedListItem title="Links" breakWord>
                        {reference.links.map((link, l) => (
                        <div key={l}>
                            <a
                            href={link.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            >
                            {link.name}
                            </a>
                        </div>
                        ))}
                    </DecoratedListItem>}
                    </DecoratedList>
                </div>
                {reference.image && <LogoImg src={reference.image} loading="lazy" alt={`Collection logo`}
                    style={{ maxWidth: '30%', height: 'auto', margin: '0 1em' }}
                />}
            </div>
            {reference.citation && <div style={{ marginTop: '0.5em' }}>
                The use of any trajectory data in any reports or publications of
                results obtained with the trajectory data should be acknowledged
                by including a citation to:
                <div>{reference.citation}</div>
            </div>}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1em' }}>
            <Button
                component={Link}
                to={`/collection/${collectionId}/statistics`}
                variant="outlined"
                size="small"
            >
                View statistics
            </Button>
        </div>
        </CardContent>
        <hr style={{ color: 'lightGrey' }} />
        
        <ProjectBrowser internalFilters={browserInternalFilters} />
        </Card>
    </> );
};

export default Collection;