// React logic
import React, { useMemo } from 'react';

// Import the map chart to display where nodes are (global client only)
import NodeMap from './nodemap';
import NodeTable from './nodetable';

// Constants
import { BASE_PATH, HOST_CONFIG } from '../../utils/constants';
// API access
import useAPI from '../../hooks/use-api';
import useBatchAPI from '../../hooks/use-batch-api';

import style from './style.module.css';
import DataSummary, { NODE_REQUEST_TIMEOUT } from '../../components/data-summary';
import Card from '../../components/data-summary/card';

// Current data summary
export default () => {

    // Check if this is the global client
    const isGlobal = HOST_CONFIG.global;

    // Get nodes info
    const nodesUrl = isGlobal ? `${BASE_PATH}/current/nodes` : null;
    const { payload: nodesPayload, error: nodesError } = useAPI(nodesUrl);

    if (nodesError) console.error(nodesError.message);

    // Ask every node for its stats once and share the answers
    // The table reads the size of every node from them and the summary adds them all up, and
    // each of these requests costs a preflight on top, since they go to another host
    // Note that a node with no API URL is left out, as the data summary does, so both end up
    // with the very same list of URLs and the summary can tell when every node has answered
    const nodeStatsUrls = useMemo(() => {
        if (!Array.isArray(nodesPayload)) return [];
        return nodesPayload
            .map(node => node?.api_url)
            .filter(Boolean)
            .map(apiUrl => `${apiUrl}rest/current/stats`);
    }, [nodesPayload]);
    const nodeStats = useBatchAPI(nodeStatsUrls, 'json', NODE_REQUEST_TIMEOUT);

    return (<>
        {isGlobal && <Card title="Node locations" className={style.nodes}>
            <NodeMap nodeData={nodesPayload} className={style.nodemap} />
            <NodeTable nodeData={nodesPayload} nodeStats={nodeStats} />
        </Card>}
        <DataSummary nodeData={nodesPayload} nodeStats={nodeStats} />
    </>);
};