// React logic
import React from 'react';

import {
  faStepBackward,
  faStepForward,
  faPause,
  faPlay,
  faExpand,
  faCompress,
  faSyncAlt,
  faVideo,
  faAdjust,
  faCube,
  faTimes,
  faLock,
  faUnlock,
  faCog,
  faLayerGroup,
  faVectorSquare,
  faStarOfLife,
  faShareAlt,
} from '@fortawesome/free-solid-svg-icons';
import {
  faDotCircle,
  faImages,
  faSquare,
} from '@fortawesome/free-regular-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Icon } from '@mui/material';
import TextLink from '../../../components/text-link';

import { HOST_CONFIG } from '../../../utils/constants';

// Check if this is the global cliente
const isGlobal = HOST_CONFIG.global;
const apiURL = HOST_CONFIG.api;

// Set the name of the webpage
const WEBPAGE_NAME = 'MDposit';

// Link to the molecular viewer documentation, used in most page descriptions
const viewer = <TextLink name={'viewer'} id={'viewer'} />;
const molecularViewer = <TextLink name={'molecular viewer'} id={'viewer'} />;

// Highlight text which tells the user something is interactive
const interactive = (text = 'interactive') => (
  <span style={{ color: 'lightGreen' }}>{text}</span>
);

// Set a bibliography reference with a link to its DOI
const doiLink = doi => (
  <TextLink name={`https://doi.org/${doi}`} url={`https://doi.org/${doi}`} />
);

// All text to be displayed is set previously here
export const documentation = [
  {
    id: 'introduction',
    title: 'Introduction',
    body: (
      <>
        Welcome to the {WEBPAGE_NAME} documentation page.
        <br />
        <br />
        {WEBPAGE_NAME} is an open platform designed to provide web access to
        molecular dynamics (MD) simulations. The aim of this initiative is to
        ease and promote data sharing along the world-wide scientific community
        in order to contribute in research.
        <br />
        <br />
        For any doubt please contact{' '}
        <a href="mailto:daniel.beltran@irbbarcelona.org">
          daniel.beltran@irbbarcelona.org
        </a>
      </>
    ),
    children: [
      {
        id: 'context',
        header: 'Context',
        body: (
          <>
            {WEBPAGE_NAME} is part of the{' '}
            <TextLink name={'MDDB'} url={'https://mddbr.eu/'} /> project.
            The platform is being developed from the{' '}
            <TextLink
              name={'Molecular Modeling and Bioinformatics'}
              url={'http://mmb.irbbarcelona.org/www/'}
            />{' '}
            group at{' '}
            <TextLink
              name={'IRB Barcelona'}
              url={'https://www.irbbarcelona.org/en'}
            />{' '}
            in collaboration with the{' '}
            <TextLink
              name={'Barcelona Supercomputing Center'}
              url={'https://www.bsc.es/'}
            />
            . This project has been also developed under the scope of{' '}
            <TextLink name={'BioExcel'} url={'https://bioexcel.eu/'} /> center.
            The original project started as a branch of the MoDEL-CNS project, which
            was supported by the{' '}
            <TextLink
              name={'Human Brain Project'}
              url={'https://www.humanbrainproject.eu/en/'}
            />
            .
          </>
        ),
      },
      {
        id: 'citing',
        header: 'How to cite',
        body: (
          <>
            If you use data from {WEBPAGE_NAME} in your research, please cite
            the original authors of the simulation (see the citation field in
            the overview page of every project) and the{' '}
            <TextLink name={'MDposit paper'} id={'mdposit'} />.
            <br />
            <br />
            If you use any of the analyses, please consider citing also the
            tools they rely on. The tools used by every analysis are listed in
            its description and their references are found in the{' '}
            <TextLink name={'bibliography'} id={'bibliography'} /> section.
          </>
        ),
      },
    ]
  },
  {
    id: 'data',
    title: 'Data',
    body: (
      <>
        Here is summarized the data life cycle, since we receive raw data from the providers
        until the final data is made available to the consumers.
      </>
    ),
    children: [
      {
        id: 'source',
        header: 'Data source',
        body: (
          <>
            Simulations in {WEBPAGE_NAME} proceed from several different sources.
            Some simulations are downloaded from global repositories such as{' '}
            <TextLink name={'MolSSI'} url={'https://covid.molssi.org/'} />. In
            addition, the platform contains simulations sent from research
            groups. In case you want to share your simulations with{' '}
            {WEBPAGE_NAME} please{' '}
            <TextLink
              name={'contact us'}
              url={'http://mmb.irbbarcelona.org/www/locationmap'}
            />
            .
          </>
        ),
      },
      {
        id: 'processing',
        header: 'Data processing',
        body: (
          <>
            Before a simulation is uploaded to the {WEBPAGE_NAME} database, it is
            processed through the{' '}
            <TextLink name={'MDDB workflow'} url={'https://github.com/mmb-irb/MDDB-workflow'} />.
            This workflow standarizes the data format, checks the data quality,
            gathers reference data and then analyzes the simulation in order to
            upload the analysis results also to the database. Some important
            aspects of this processing are detailed here.
            <br />
            <br />
            <b>Format conversion</b><br />
            Structure, topology and trajectory files are converted to standard
            formats (PDB, XTC and a standard topology in JSON) with the aid of{' '}
            <TextLink name={'Gromacs'} id={'gromacs'} />,{' '}
            <TextLink name={'MDtraj'} id={'mdtraj'} />,{' '}
            <TextLink name={'MDAnalysis'} id={'mdanalysis'} />,{' '}
            <TextLink name={'PyTraj'} id={'pytraj'} /> and{' '}
            <TextLink name={'VMD'} id={'vmd'} />. Trajectories may also be
            imaged and fitted with Gromacs.
            <br />
            <br />
            <b>Quality control</b><br />
            Several checks are run to make sure the data is coherent. When a
            check fails, the simulation is not uploaded unless the authors
            explicitly skip the check, in which case a warning is shown in the
            overview page of the project.
            <br />- Stable bonds: atom bonds in the structure must match the
            topology bonds (or bonds guessed by distance along the trajectory
            when the topology has no bonds). This checks that the structure and
            the trajectory belong to the topology and that atoms are in the
            right order.
            <br />- Coherent bonds: atoms must have a reasonable number of bonds
            according to their element.
            <br />- Trajectory integrity: there must be no sudden jumps in the
            trajectory, which would reveal missing or disordered frames. The
            RMSD of bonded atom distances between consecutive frames is
            computed and frames standing out from the rest are reported.
            <br />- Contacts across periodic boundaries: atoms which are not
            solvent, ions or lipids must not be in contact with periodic images
            of other atoms. This reveals trajectories which have not been
            properly imaged.
            <br />
            In addition, residues with an excess of atoms or with disconnected
            atoms are reported and wrong or missing atom elements are corrected.
            <br />
            <br />
            <b>Periodic boundary conditions</b><br />
            Residues which may cross periodic boundary conditions (PBC) are
            solvent, counter ions and lipids. Most analyses exclude these residues
            since they are prone to jump across the boundaries.
            <br />
            <br />
            <b>Interactions</b><br />
            Interactions are set manually by the author or a technician, or
            automatically for every pair of chains. Each interaction is defined
            by a name and two "interacting agents". Each agent is defined by a
            name and an atom selection. After the interaction has been defined,
            atoms in the interface are found with{' '}
            <TextLink name={'VMD'} id={'vmd'} /> by using a distance cutoff of
            5 Ångstroms (Å) for up to 1000 frames along the trajectory (i.e. if
            two atoms from different agents are closer than the cutoff in at least
            one frame then both of their residues are considered interface
            residues). Interactions which happen in less than 10% of the frames
            are considered failed. Then all interaction analyses are run for each
            of the interactions (e.g. hydrogen bonds).
            <br />
            <br />
            <b>Reference sequences</b><br />
            Protein chains are mapped against their corresponding{' '}
            <TextLink name={'UniProt'} id={'uniprot'} /> reference sequences.
            References are provided by the authors, taken from the original{' '}
            <TextLink name={'PDB'} id={'pdb'} /> structure or found with a{' '}
            <TextLink name={'BLAST'} id={'blast'} /> search against Swiss-Prot.
            Sequences are aligned with{' '}
            <TextLink name={'Biopython'} id={'biopython'} />. This allows to
            number residues in the structure according to the widely known
            reference numeration (which may not match the original topology
            numeration). In addition, this mapping allows to show
            residue-related bibliographic data for residues in the structure
            (e.g. epitopes). Families, domains and sites of every protein chain
            are predicted with <TextLink name={'InterProScan'} id={'interpro'} />.
            <br />
            <br />
            <b>Ligands and lipids</b><br />
            Small molecules are identified by their InChI and InChIKey, which are
            generated with <TextLink name={'RDKit'} id={'rdkit'} />. Ligands are
            then matched against <TextLink name={'PubChem'} id={'pubchem'} />,
            which also provides cross references to{' '}
            <TextLink name={'ChEMBL'} id={'chembl'} /> and{' '}
            <TextLink name={'DrugBank'} id={'drugbank'} />. Lipids are matched
            against <TextLink name={'LIPID MAPS'} id={'lipidmaps'} /> and{' '}
            <TextLink name={'SwissLipids'} id={'swisslipids'} />. Membranes are
            then found and split in leaflets, which is required by all
            membrane analyses.
          </>
        ),
      },
      {
        id: 'storage',
        header: 'Data storage',
        body: (
          <>
            {isGlobal
              ? <>This is the global node</>
              : <>This is a federated node</>
            }
            <br />
            <br />
            <b>The global node</b><br />
            The global node stores an "index" of every simulation in every federated node.
            It also stores all the relevant metadata to support queries along all nodes,
            including reference data such as PDB or UniProt data. The global node does not
            duplicate trajectory data or analysis results, but it redirects to the corresponding
            federated node when asked for any of those.
            <br />
            <br />
            <b>The federated nodes</b><br />
            Federated nodes store the actual data, including the simulation metadata,
            trajectory coordinates, analysis results and additional files. Data is stored in a{' '}
            <TextLink name={'MongoDB'} url={'https://www.mongodb.com/'} /> database.
            <br />
            <br />
            <b>Trajectory data</b><br />
            Atom positions along the trajectory are stored as files where each
            coordinate is a 32 bit float in Little Endian binary and there are
            no separators between coordinates, atoms or frames. The file has not
            headers or footers either. This format is size efficient and allows
            to retrieve specific frame and atom coordinates without the need of
            reading the file. The byte position of any range of coordinates may
            be easily calculated beforehand. Data is stored through Mongo's GridFS.
            <br />
            <br />
            <b>Metadata and analyses</b><br />
            Both metadata and analysis results are stored as plain Mongo documents.
            <br />
            <br />
            <b>Additional files</b><br />
            Any other downloadable file is stored through the Mongo's GridFS.
          </>
        ),
      },
      {
        id: 'available',
        header: 'Data availability',
        body: (
          <>
            <b>The federated nodes</b><br />
            Federated nodes may upload or delete data at their discretion.
            In addition, data may be hidden or made visible and every
            simulation may be flagged as "published" or "not published".
            Every simulation in the node will have its own identifier (ID).
            Simulation IDs in a single federated node are guaranteed to be unique.
            However these IDs are not persistent and they may disappear when data is deleted.
            Federated IDs do not follow a common format. They may be customized and diverse.
            <br />
            <br />
            <b>The global node</b><br />
            The global node feeds on all federated nodes periodically.
            If a simulation has been flagged as "published" by its node then the global node will issue
            a new persistent ID for it and the simulation will become available in production.
            Persistent IDs will remain traceable even if data is removed from the source federated node.
            Persistent IDs will always have the following format: MD-XXXXXX, where "X" are alphanumeric
            upper characters.
          </>
        ),
      },
      {
        id: 'retrieval',
        header: 'Data retrieval',
        body: (
          <>
            Data in this node may be retrieved through a{' '}
            <TextLink name={'REST API'} url={apiURL} />. Data of every page in a
            project may also be explored in raw format by adding "/data" at the
            end of the page URL.
            <br />
            <br />
            <b>Trajectory data</b><br />
            Trajectory data may be retrieved in the source format or it may be
            exported to other formats. The API has a built in parser to mdcrd
            format. In order to export to other formats (xtc, trr, netcdf, dcd)
            the API has implemented <TextLink name={'Chemfiles'} id={'chemfiles'} />.
            <br />
            <br />
            <b>Metadata and analyses</b><br />
            Metadata and analyses are retrieved in json format.
            <br />
            <br />
            <b>Additional files</b><br />
            Any other downloadable file is retrieved in its original format.
          </>
        ),
      },
      {
        id: 'summary',
        header: 'Data summary and statistics',
        body: (
          <>
            A summary of current data is available in
            the <TextLink name={'statistics page'} page={'statistics'} />.
          </>
        ),
      }
    ],
  },
  {
    id: 'analyses',
    title: 'Analyses',
    children: [
      {
        id: 'rmsds',
        header: 'RMSDs',
        body: (
          <>
            RMSDs page includes both <TextLink name={'RMSD'} id={'rmsd'} /> and{' '}
            <TextLink name={'TM score'} id={'tm-score'} /> analyses together.
          </>
        ),
        page: (
          <>
            This is the RMSDs analysis.
            <br />
            <br />
            This page includes both RMSD and TM score analyses together. Each
            analysis has been run against the first frame and against the
            average structure of the whole trajectory. Use the tabs above the
            first table to switch between those analyses.
            <br />
            <br />
            RMSD analyses are run over different atom selections.
            By default, it is computed for all atoms, protein atoms, nucleic acid
            atoms and all atoms in every ligand. Some projects may contain additional
            RMSD analyses for custom atom selections. The first table displays the
            mean, standard deviation and maximum values of each atom selection in
            Ångstroms (Å). In addition, there is a checkbox next to each atom
            selection name which allows to hide or show data in the graph below.
            <br />
            <br />
            The graph displays the RMSD/TM score values along the trajectory. RMSD is
            computed for every frame in the trajectory, but frames are grouped in
            consecutive blocks and only a summary of each block is displayed: the
            line stands for the block mean value and the colored area around it
            stands for the block standard deviation. The horizontal axis stands for
            the trajectory time in nanoseconds (or frames, when the time is not
            known or the simulation is an ensemble). The vertical axis may stand
            for the RMSD in Ångstroms (Å) or the TM score. The graph is{' '}
            {interactive()}. Use the mouse wheel to zoom in a specific region.
            Click and hold at any point in the graph to drag it left or right.
            Hover any point in the graph to show the corresponding RMSD/TM score
            value and the range of frames in the block. Click any point in the
            graph to open a {viewer} showing the structure conformation at the
            frame with the maximum RMSD in the selected block. This is useful to
            inspect sudden jumps in the RMSD, which may happen in a few specific
            frames only. When several atom selections are displayed, the frame
            is picked from the selection whose maximum stands out the most. Hide
            the other selections in the table above to inspect a specific
            selection.
          </>
        ),
      },
      {
        id: 'rmsd',
        header: 'RMSD',
        body: (
          <>
            RMSD analyses have been run against the first frame and against the
            average structure of the whole trajectory.
            The RMSD is computed for every frame in the trajectory.
            Then frames are grouped in 100 consecutive blocks and the mean, standard
            deviation and maximum values of each block are stored, together with
            the frame where the maximum value is found.
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            <br />
            <br />
            This analysis is powered by <TextLink name={'Gromacs'} id={'gromacs'} />.
          </>
        ),
      },
      {
        id: 'tm-score',
        header: 'TM score',
        body: (
          <>
            TM score analyses are run against the first frame and against the
            average structure of the whole trajectory. TM score analyses are run
            over alpha carbon atoms. The TM score value of the structure is
            stored on up to 200 frames along the trajectory.
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            <br />
            <br />
            This analysis is powered by <TextLink name={'Biotite'} id={'biotite'} />.
            Learn more about the <TextLink name={'TM score'} id={'tm-score-ref'} />.
          </>
        ),
      },
      {
        id: 'rmsd-perres',
        header: 'RMSD per residue',
        body: (
          <>
            The RMSD (Root Mean Squared Deviation) per residue analysis computes
            the RMSD between each residue in its original conformation (first
            frame) and its conformations in up to 100 frames along the
            trajectory. Residues under periodic boundary conditions (PBC), such
            as membrane residues, are excluded from this analysis since
            they are prone to jump across boundaries thus having high RMSD
            values.
            <br />
            <br />
            This analysis is powered by <TextLink name={'PyTraj'} id={'pytraj'} />.
          </>
        ),
        page: (
          <>
            This is the RMSD per residue analysis.
            <br />
            <br />
            RMSD values are calculated against the trajectory first frame. The first
            panel is the residue selector. Residues are divided by chains.
            Chains are delimited by their titles and residues may be expanded or
            compressed for each chain independently. Each residue is represented
            by a single letter. The 'X' letter represents non-standard residues
            (i.e. not natural aminoacids). Residues sequence is split and
            numerated every 10 residues. Each residue is coloured according to
            its average RMSD value. The color scale ranges from white (lowest values)
            to yellow and red (highest values). Hover any residue to show its mean
            RMSD and standard deviation.{' '}
            {interactive('Click any residue')} to display its RMSD along
            the trajectory and highlight its atoms in the {viewer}. Multiple
            residues may be selected at the same time. In this case, each selected
            residue is tagged with a different color. Use the 'Clean selections'
            button to remove all selections.
            <br />
            <br />
            The graph displays the RMSD of selected residues. The vertical axis
            represents the RMSD value in Ångstroms (Å) while the horizontal axis
            represents the simulation time in nanoseconds (ns) or frames. The graph
            is {interactive()}. Use the mouse wheel to zoom in a specific region.
            Click and hold at any point in the graph to drag it left or right.
            Hover any point in the graph to show the corresponding RMSD and time
            values. Click any point in the graph to make the viewer represent the
            corresponding frame.
            <br />
            <br />
            The viewer shows the trajectory. The structure is coloured according
            to residue RMSD values, from grey (lowest values) to yellow and red
            (highest values).
          </>
        ),
      },
      {
        id: 'rmsd-pairwise',
        header: 'RMSD pairwise',
        body: (
          <>
            The RMSD (Root Mean Squared Deviation) pairwise analysis computes the
            RMSD between every pair of frames for up to 200 frames along the
            trajectory. The analysis is done for the whole structure and for the
            interface residues in each interaction. Note that the overall analysis
            is performed only with alpha carbons (CA) in proteins and C5' atoms in
            nucleic acids for performance reasons, while interaction analyses use
            all atoms in the interface.
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            <br />
            <br />
            This analysis is powered by <TextLink name={'PyTraj'} id={'pytraj'} />.
          </>
        ),
        page: (
          <>
            This is the RMSD pairwise analysis.
            <br />
            <br />
            An RMSD pairwise analysis is run for the whole structure (Overall), which
            is the default displayed analysis. However, another analysis is run for
            every defined interaction, where interface residues are considered.
            Use the residues selection over the heatmap to select the analysis to
            be displayed.
            <br />
            <br />
            The heatmap represents the RMSD between each pair of frames along the
            trajectory. Both horizontal and vertical axes stand for frame
            numbers. The color stands for the RMSD value and it ranges from red
            (low) to white and blue (high). The legend below shows the corresponding
            values in Ångstroms (Å). The heatmap is {interactive()}. Hover any
            cell to show a tooltip with the pair of corresponding frames and the
            RMSD value between them. Click any cell on the heatmap to open a{' '}
            {viewer} displaying both corresponding frames overlapped. The
            horizontal axis frame is coloured in red while the vertical axis frame
            is coloured in blue. When an interaction is selected, its interface
            residues are highlighted in both frames.
          </>
        ),
      },
      {
        id: 'rgyr',
        header: 'Radius of gyration',
        body: (
          <>
            The radius of gyration analysis computes the radius of gyration of
            the structure and the radii of gyration about the x-, y- and z-axes,
            as a function of time. The radius is computed by geometry (i.e. atoms
            are not mass weighted).
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            This analysis is performed over up to 5000 frames along the trajectory.
            <br />
            <br />
            This analysis is powered by <TextLink name={'Gromacs'} id={'gromacs'} />.
          </>
        ),
        page: (
          <>
            This is the Radius of gyration (Rgyr) analysis.
            <br />
            <br />
            There are four data sets: the overall radius and the radii about the
            x (red), y (green) and z (blue) axes. The statistics table shows the
            mean and standard deviation values for the overall Rgyr and each
            axis, as "overall (x, y, z)". Values are in Ångstroms (Å).
            <br />
            <br />
            The graph displays the Rgyr values for each frame along the
            trajectory. Data is displayed (more opaque lines) alongside
            corresponding mean value (light horizontal line) and mean ± 1
            standard deviation (lighter horizontal bands). Use the legend in the
            graph to show or hide each data set. The horizontal axis stands for
            the trajectory time in nanoseconds (or frames). The vertical axis
            stands for the Rgyr in Ångstroms (Å). The graph is {interactive()}.
            Use the mouse wheel to zoom in a specific region. Click and hold at
            any point in the graph to drag it left or right. Hover any point in
            the graph to show the corresponding Rgyr and time values. Click any
            point in the graph to open a {viewer} showing the structure
            conformation at the selected frame.
          </>
        ),
      },
      {
        id: 'fluctuation',
        header: 'Fluctuation',
        body: (
          <>
            The fluctuation analysis computes the RMSF (Root Mean Square
            Fluctuation, i.e. standard deviation) of atomic positions along the
            whole trajectory.
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            <br />
            <br />
            This analysis is powered by <TextLink name={'MDAnalysis'} id={'mdanalysis'} />.
          </>
        ),
        page: (
          <>
            This is the atoms fluctuation analysis.
            <br />
            <br />
            The statistics table includes the mean and standard deviation of the
            fluctuation. Values are in Ångstroms (Å).
            <br />
            <br />
            The graph below represents the fluctuation of each atom, coloured by
            element. Data is displayed alongside the corresponding mean value
            (light horizontal line) and mean ± 1 standard deviation (lighter
            horizontal bands). The horizontal axis stands for the atoms
            numeration. The vertical axis stands for the fluctuation in
            Ångstroms (Å). The graph is {interactive()}. Use the mouse wheel to
            zoom in a specific region. Click and hold at any point in the graph
            to drag it left or right. Click any point in the graph to open a{' '}
            {viewer} showing the trajectory with selected atoms and their
            residues highlighted. Multiple atoms may be selected at the same
            time and clicking a selected atom again deselects it. Hover any point
            in the graph to show the highlighted atom in the viewer if it is
            already opened. The 'Clear selection' button below removes all graph
            selections and the viewer.
          </>
        ),
      },
      {
        id: 'pca',
        header: 'PCA',
        body: (
          <>
            PCA (Principal Component Analysis) calculates and diagonalizes the
            covariance matrix from up to 2000 frames along the trajectory in
            order to obtain a set of orthogonal eigenvectors and their associated
            eigenvalues. Frames are previously superposed to the first frame.
            Then a set of conformations (20 frames) are projected into the
            eigenvectors space for the relevant eigenvectors (the ones with
            explained variance greater than 1%). Note that the PCA analysis is
            performed only with backbone atoms of proteins and nucleic acids for
            performance reasons.
            Atoms under periodic boundary conditions (PBC) are ignored in this analysis.
            <br />
            <br />
            This analysis is powered by <TextLink name={'scikit-learn'} id={'sklearn'} />.
            Frames are superposed and projections are generated with{' '}
            <TextLink name={'MDtraj'} id={'mdtraj'} />.
          </>
        ),
        page: (
          <>
            This is the PCA analysis.
            <br />
            <br />
            The blue bars in the first graph stand for the eigenvalue,
            according to the left axis, and the explained variance, according to
            the right axis, of every principal component. The yellow line stands
            for the cumulative explained variance, according to the right axis.
            Bars with lower opacity have no projection data available.
            <br />
            <br />
            The graph is {interactive()}. Hover any bar to show its eigenvalue,
            explained variance and cumulative explained variance. Click one or
            more bars with projection data to select or deselect them. Selected
            bars are coloured in green.
            <br />
            <br />
            In case one bar is selected then a {viewer} will appear with the
            corresponding projection of the trajectory along this component, which
            shows the motion it describes. Note that only the atoms in the
            analysis (i.e. the backbone) are represented.
            <br />
            <br />
            In case two bars are selected then the projections of the trajectory
            frames along the chosen components are shown. The color stands for the
            trajectory time. Select a region in the graph to zoom in. Click any
            point in the graph to open a {viewer} showing the selected frame.
            <br />
            <br />
            In case more than 2 bars are selected then just the sum of their
            explained variance is shown.
          </>
        ),
      },
      {
        id: 'sasa',
        header: 'Solvent accessible surface',
        body: (
          <>
            The Solvent Accessible Surface (SAS) analysis computes the area of
            contact between the solvent and each residue for up to 100 frames
            along the trajectory. Only heavy atoms are considered. Then values are
            divided by the number of atoms on each residue in order to get the
            relative SAS (i.e. SAS per atom) of every residue. Residues under
            periodic boundary conditions (PBC) are considered when calculating the
            surface, since they may hide other residues (e.g. membrane), but their
            own values are not reported. Solvent and ions are excluded.
            <br />
            <br />
            This analysis is powered by <TextLink name={'Gromacs'} id={'gromacs'} />.
          </>
        ),
        page: (
          <>
            This is the Solvent accessible surface analysis.
            <br />
            <br />
            The first panel is the residue selector. Residues are divided by chains.
            Chains are delimited by their titles and residues may be expanded or
            compressed for each chain independently. Each residue is represented
            by a single letter. The 'X' letter represents non-standard residues
            (i.e. not natural aminoacids). Residues sequence is split and
            numerated every 10 residues. Each residue is coloured according to
            its average relative SAS value. The color scale ranges from white
            (lowest values) to yellow and red (highest values). Hover any residue
            to show its mean SAS and standard deviation.{' '}
            {interactive('Click any residue')} to display its relative
            SAS along the trajectory and highlight its atoms in the {viewer}.
            Multiple residues may be selected at the same time. In this case, each
            selected residue is tagged with a different color. Use the 'Clean
            selections' button to remove all selections.
            <br />
            <br />
            The graph displays the relative SAS of selected residues. The vertical
            axis represents the surface in squared Ångstroms (Å²) while the
            horizontal axis represents the simulation time in nanoseconds (ns) or
            frames. The graph is {interactive()}. Use the mouse wheel to zoom in a
            specific region. Click and hold at any point in the graph to drag it
            left or right. Hover any point in the graph to show the corresponding
            SAS and time values. Click any point in the graph to make the viewer
            represent the corresponding frame.
            <br />
            <br />
            The viewer shows the trajectory. The structure is coloured according
            to residue relative SAS values, from grey (lowest values) to yellow
            and red (highest values).
          </>
        ),
      },
      {
        id: 'dssp',
        header: 'Secondary structure',
        body: (
          <>
            The secondary structure analysis assigns a DSSP code to every protein
            residue for up to 1000 frames along the trajectory (fewer for proteins
            over 4000 residues). Codes come from the hydrogen bonds and the geometry
            of the protein backbone: alpha helix (H), 3-10 helix (G), pi helix (I),
            polyproline II helix (P), strand (E), isolated bridge (B), turn (T),
            bend (S) and loop (~). Residues under periodic boundary conditions
            (PBC) and coarse grained residues are not analysed.
            <br />
            <br />
            This analysis is powered by <TextLink name={'Gromacs'} id={'gromacs'} />{' '}
            (gmx dssp, an implementation of DSSP 4).
          </>
        ),
        page: (
          <>
            This is the secondary structure analysis.
            <br />
            <br />
            The heatmap shows the code of every residue (vertical axis) along the
            trajectory (horizontal axis), in time or frames. The heatmap is{' '}
            {interactive()}. Use the mouse wheel to zoom in and drag it to move
            around. Hover any cell to show its residue, time and code.{' '}
            {interactive('Click any cell')} to make the {viewer} represent the
            corresponding frame and highlight the residue. The legend on its right
            shows the percentage of every code over all residues and frames.
            <br />
            <br />
            The graph displays the percentage of residues in helices (H, G, I),
            strands (E, B) and other codes (P, T, S, loop) along the trajectory.
            Click any point in the graph to make the viewer represent the
            corresponding frame.
            <br />
            <br />
            The viewer shows one frame of the trajectory at a time, with every
            residue colored by its code in this frame, with the colors of the
            legend. Use the buttons or the progress bar to move along the frames.
          </>
        ),
      },
      {
        id: 'dist-perres',
        header: 'Distance per residue',
        body: (
          <>
            The distance per residue analysis computes the distance between each
            pair of residues from both agents in each interaction for up to 200
            frames along the trajectory. Distance is calculated between the
            geometric centers of residues. Distance average and standard deviation
            are calculated. In very big interactions only the interface residues
            are considered.
            <br />
            <br />
            This analysis is powered by <TextLink name={'PyTraj'} id={'pytraj'} />.
          </>
        ),
        page: (
          <>
            This is the Distance per residue analysis.
            <br />
            <br />
            A distance per residue analysis is run for each interaction,
            recording the mean and standard deviation of distances along the
            trajectory between each residue in each different interaction agent.
            Use the selector to choose the interaction to be displayed in the
            heatmap below. Only the interaction interface residues are shown
            by default, but all residues of each interacting agent may be
            displayed as well, unless the analysis covers interface residues only.
            <br />
            <br />
            The heatmap represents the mean distance between selected residues
            from different interacting agents along the trajectory. The horizontal
            and vertical axes stand for the residues of each agent. The color
            stands for the distance and it ranges from red (close) to white and
            blue (far). The legend below shows the corresponding values in
            Ångstroms (Å). Use the tabs over the heatmap to switch between the
            mean distance and the standard deviation. The heatmap is{' '}
            {interactive()}. Hover any cell to show a tooltip with the pair of
            corresponding residues and the mean distance / standard deviation
            value between them. Click any cell on the heatmap to open a {viewer}{' '}
            displaying the trajectory with both corresponding residues
            highlighted and the distance between their alpha carbons.
          </>
        ),
      },
      {
        id: 'electrostatic',
        header: 'Electrostatic potential surface',
        body: (
          <>
            The Electrostatic potential surface is not an analysis but a
            representation. Interface residues from both interacting agents are
            displayed. One of them is represented as a surface which is colored
            according to the atomic charges. In case atomic charges are missing
            a default electrostatic color scheme is used. The other interface is
            represented in balls+sticks and colored by elements. Both
            representation systems are switchable.
          </>
        ),
        page: (
          <>
            This is the electrostatic potential surface representation.
            <br />
            <br />
            Use the 'Interaction' selector to change the represented interaction
            in the {molecularViewer} below. By default, the interface residues
            from one of the interacting agents are represented as a surface
            coloured by atomic charge, from red (negative) to white and blue
            (positive). The interface residues from the other agent are
            represented in balls and sticks coloured by element. The rest of the
            structure is represented with low opacity. Both the 'surfaced' and
            the 'sticked' agent names are shown next to the interaction selector.
            The representation of both agent interfaces may be switched with the
            toggle button between their names.
            <br />
            <br />
            Note that the trajectory is not loaded in this context because the
            surface representation is too heavy to be updated dynamically. A
            single reference frame is loaded instead.
          </>
        ),
      },
      {
        id: 'hbonds',
        header: 'Hydrogen bonds',
        body: (
          <>
            The hydrogen bonds analysis finds whenever a hydrogen bond is formed
            along the whole trajectory. Only hydrogen bonds between different
            interacting agents are observed. An acceptor and a donor atom are
            considered to form a hydrogen bond when the distance between them is
            lower than 3 Ångstroms and the 'acceptor - hydrogen - donor' atoms
            angle is higher than 135 degrees. The trajectory is split in 100
            consecutive blocks and the percent of frames where every hydrogen
            bond happens is stored for every block.
            <br />
            <br />
            This analysis is powered by <TextLink name={'PyTraj'} id={'pytraj'} />.
          </>
        ),
        page: (
          <>
            This is the hydrogen bonds analysis.
            <br />
            <br />
            A hydrogen bonds analysis is run for each defined interaction. Use
            the 'Interaction' selector to switch between these analyses.
            <br />
            <br />
            The table below lists hydrogen bonds. The first three columns display
            the first interacting agent atoms, hydrogen atoms and the second
            interacting agent atoms respectively. Interacting agent atoms are
            labeled with the format "chain:residue number(residue name).atom name"
            while hydrogen atoms are labeled with the atom name only. Hydrogen
            atoms are also represented with a long hyphen pointing to the donor
            atom, which may be either the first or the second interacting agent
            atom. The fourth column represents the hydrogen bond status along the
            trajectory from the beginning (left) to the end (right). Blue regions
            stand for periods where the hydrogen bond happened while light grey
            regions stand for periods where it did not. Hydrogen bonds are grouped
            by both acceptor and donor atoms. Note that some bonds may be repeated
            in two different groups for this reason. Bond groups are sorted from
            most to least stability in the table.
            <br />
            <br />
            You can {interactive('click')} in the colored bar in order
            to open a {viewer} showing the trajectory with both the acceptor and
            the donor atoms from the selected bond and their residues highlighted.
            In addition, the distance between these atoms and the 'acceptor -
            hydrogen - donor' atoms angle are represented.
          </>
        ),
      },
      {
        id: 'energies',
        header: 'Energies',
        body: (
          <>
            The energies analysis computes the electrostatic and Van der Waals
            interaction energies and the sum of both values for all atoms from
            each pair of interacting agents for up to 100 frames along the
            trajectory. Energy averages are calculated for the overall, start and
            end of the trajectory. The start and end averages are calculated from
            the first 20% and last 20% of the analyzed frames. Energies are
            calculated for each atom individually and then added by residues.
            Atoms with energies above 100 kcal/mol are considered clashes and
            their energies are discarded. In case of strong bonds (e.g. covalent
            bonds) between two interacting agents the strong bond itself will be
            ignored. Both atoms implicated in the bond will be excluded from the
            analysis. Strong bonds are guessed by atoms distance and radius, using
            the <TextLink name={'VMD'} id={'vmd'} /> logic.
            <br />
            <br />
            This analysis requires atomic charges to work and thus it will not
            be run when charges are not provided by authors.
            <br />
            <br />
            This analysis is powered by <TextLink name={'CMIP'} id={'cmip'} />.
            Some analyses may instead have been computed with an alternative
            grid-free method, where electrostatics use a{' '}
            <TextLink name={'distance-dependent dielectric'} id={'mehler'} />{' '}
            and Van der Waals energies use CMIP parameters.
          </>
        ),
        page: (
          <>
            This is the energies analysis.
            <br />
            <br />
            Use the interaction selector in the top of the page to select which
            interaction energies analysis is to be displayed. The displayed
            energy values and residues in the table and graphs below correspond
            to the 'Host' when interacting with the 'Guest'. In order to switch
            which interacting agent is the Host and which is the Guest use the
            toggle button next to the interaction selector. Use the
            'Residues / Atoms' switch, when available, to display energies per
            residue or per atom.
            <br />
            <br />
            The overall energies table shows the sum of all residue energies
            together for each energy (electrostatic, Van der Waals and both) and
            each set (overall, initial and final).
            <br />
            <br />
            Graphs represent from top to bottom the electrostatic energy, the
            Van der Waals energy and the sum of both values per each residue
            respectively. Energy averages are calculated for the overall, start
            and end of the trajectory. These averages are represented in black,
            red and blue colors respectively. Use the legend to show or hide each
            of them. Horizontal axes stand for the host residues. Residue
            numeration is according to the reference sequence. Residues with no
            reference use the data source numeration and are marked with a '*'
            symbol. Vertical axes stand for the interaction energy in kcal/mol.
            Strong bonds between the host and the guest are marked in light
            orange color.
            <br />
            <br />
            Graphs are {interactive()}. Use the mouse wheel to zoom in a specific
            region. Click and hold at any point in the graph to drag it left or
            right. Click any point in the graph to open a {viewer} displaying the
            trajectory with the corresponding highlighted residue and the guest
            interface atoms.
          </>
        ),
      },
      {
        id: 'dihenergies',
        header: 'Dihedral energies',
        body: (
          <>
            The dihedral energies analysis computes the energy of every dihedral
            in the structure for up to 100 frames along the trajectory, according
            to the force field parameters in the topology. Three energy terms are
            calculated for every dihedral: the torsion energy and the
            electrostatic and Van der Waals energies between the first and the
            fourth atoms of the dihedral (1-4 interactions). The average of every
            energy along the trajectory is stored.
            <br />
            <br />
            This analysis requires an Amber topology and thus it will not be run
            for other topology formats.
            <br />
            <br />
            Dihedral angles and atom distances are computed with{' '}
            <TextLink name={'MDtraj'} id={'mdtraj'} />.
          </>
        ),
        page: (
          <>
            This is the dihedral energies analysis.
            <br />
            <br />
            Use the 'Chain' selector to choose the chain to be displayed and the
            'Dihedral' selector to choose the backbone or side chain dihedral
            (e.g. alpha, beta, chi). Use the 'Per dihedral / Per residue' switch
            to display the energies of the selected dihedral only or the sum of
            all dihedral energies in every residue.
            <br />
            <br />
            The average fields show the average torsion, electrostatic, Van der
            Waals and total energies in kcal/mol. The graphs below represent each
            of these energies per residue.
            <br />
            <br />
            Graphs are {interactive()}. Click any point in the graph to open a{' '}
            {viewer} displaying the selected chain coloured according to the
            total energy of every residue, from grey (lowest) to yellow and red
            (highest).
          </>
        ),
      },
      {
        id: 'pockets',
        header: 'Pockets',
        body: (
          <>
            The pockets analysis searches for cavities along the trajectory. First,
            a preliminary analysis is run in order to generate a three-dimensional
            frequency grid of 1 Ångstrom resolution. Grid points are considered
            only if they are found in more than 50% of frames. Then pockets are
            defined as groups of connected grid points with a minimum width of 3
            points (i.e. 3 Ångstroms) in all three dimensions. Finally, the 10
            biggest pockets are analyzed individually by computing their volume
            for up to 100 frames along the trajectory. Atoms surrounding each
            cavity are also found. This analysis is provisionally not run for
            systems with residues under periodic boundary conditions (PBC), such
            as solvent or membranes, for technical reasons.
            <br />
            <br />
            This analysis is powered by{' '}
            <TextLink name={'MDpocket'} id={'mdpocket'} />, which is part
            of <TextLink name={'fpocket'} id={'fpocket'} />.
          </>
        ),
        page: (
          <>
            This is the pockets analysis.
            <br />
            <br />
            Only the ten biggest pockets are analyzed and shown here. The table
            lists these pockets and their average volume along the trajectory.
            Hover any pocket row to highlight the pocket region in the viewer.
            Click any pocket checkbox to show the pocket permanently in the
            viewer and display its volume through the trajectory in the graph.
            Toggle the overall pockets checkbox to show/hide all pocket
            regions.
            <br />
            <br />
            The {viewer} shows the selected pockets. Pockets are labeled
            according to their table name. The represented pocket surfaces are
            average surfaces and they do not change when the frame in the viewer
            is modified. Pockets are colored grey by default. The hovered pocket
            is highlighted in yellow and each selected pocket is colored with a
            unique color corresponding to table colors. In addition, the surface
            of atoms which form the selected pockets is also represented in grey.
            Pocket surface atoms are always the same along the trajectory.
            <br />
            <br />
            The graph below displays the selected pocket volumes along the
            trajectory. Each line is colored corresponding to both table and
            viewer colors. The vertical axis represents the pocket volume in cubic
            Ångstroms (Å³). The horizontal axis represents trajectory frames. The
            graph is {interactive()}. Click any point to represent the
            corresponding frame in the viewer.
          </>
        ),
      },
      {
        id: 'mutations',
        header: 'Mutations',
        body: (
          <>
            Entropies for each residue were obtained from the{' '}
            <TextLink name={'Nextstrain'} id={'nextstrain'} /> web page, which
            relies on the <TextLink name={'GISAID'} id={'gisaid'} /> database.
            The reference sequence is{' '}
            <TextLink
              name={'Wuhan-Hu-1/2019'}
              url={'https://www.ncbi.nlm.nih.gov/nuccore/MN908947'}
            />
            .
          </>
        ),
        page: (
          <>
            This is the mutations analysis.
            <br />
            <br />
            The {viewer} represents the entropy of each residue in a logarithmic
            color scale which ranges from grey (low entropy) to yellow and red
            (high entropy). Residues with no reference are white. Use the residue
            selector below to highlight one or more residues in the viewer.
          </>
        ),
      },
      {
        id: 'epitopes',
        header: 'Epitopes',
        body: (
          <>
            Epitopes were mined from the <TextLink name={'PDB'} id={'pdb'} />.
            A systematic search was performed with the parameters 'Source
            Organism Taxonomy Name' as 'SARS-CoV-2' + 'Homo sapiens' and
            'Additional Structure Keywords' contains phrase 'antibody'. Last
            search was performed on December 2021 with more than 260 results.
            For each structure, SARS-CoV-2 interface residues with the
            antibody were found by using a distance cutoff of 5 Ångstroms
            between atoms. In addition, the Solvent Accessible Surface (SAS) was
            calculated for these residues alone (removing all other residues).
            This value is considered as the 100% exposition SAS and then used
            for reference.
          </>
        ),
        page: (
          <>
            This is the epitopes viewer.
            <br />
            <br />
            Epitopes present in the structure are listed in the table. The left
            column lists the PDB code of the corresponding SARS-CoV-2 + human
            antibody structure. The right column includes the average Solvent
            Accessible Surface (SAS) of the epitope in Å² and its exposition in
            percent along the trajectory for each chain. Partial epitopes are
            marked with a '*' character since the exposure is an estimation made
            from this part of the epitope.
            <br />
            <br />
            Epitopes can be represented in the {viewer}, over the overall
            structure in low opacity. Click in the overall 'Epitopes' checkbox to
            show the region covered by all epitopes together in purple color.
            Hover any epitope to highlight its residues in yellow color. Click on
            any epitope checkbox to display its residues in a specific color and
            its exposition percent along the trajectory in the graph below. Lines
            of each epitope are represented with a different color. The line of
            each chain is represented with a different dash pattern. Click
            anywhere on the graph to change the viewer trajectory frame.
            <br />
            <br />
            Several epitopes may be selected in order to compare them. Note that
            if overlapping epitopes are selected then epitopes above in the list
            will eclipse epitopes below in the viewer.
          </>
        ),
      },
      {
        id: 'populations',
        header: 'Populations',
        body: (
          <>
            Populations data is provided by the authors of the Markov state
            model ensemble. Data includes the MSM-derived equilibrium population
            for each frame in the ensemble.
          </>
        ),
        page: (
          <>
            This is the populations viewer.
            <br />
            <br />
            All populations over a 0.1% cutoff are listed in the table in
            decreasing order. Each population includes also its frame in the
            ensemble. Click any row in the table to display the corresponding
            frame in the {viewer}.
          </>
        ),
      },
      {
        id: 'allostery',
        header: 'Allostery',
        body: (
          <>
            Allosteric communication network analysis using{' '}
            <TextLink name={'ComPASS'} id={'compass'} /> (Communication Pathway
            Analysis within Protein-Nucleic Acid Complexes). This analysis is
            calculated using up to 1000 frames along the trajectory.
            <br />
            <br />
            Residues are the nodes of a graph and links between them are weighted according to how
            strongly they communicate along the trajectory. Link weights come from an adjacency matrix
            which integrates three residue pairwise metrics: the generalized correlation of residue
            motions (using CA atoms in proteins and C5' atoms in nucleic acids), the frequency of
            interactions between residues (non-bonded contacts, salt bridges and hydrogen bonds) and
            the communication propensity, which is derived from the variance of the distance between
            residues along the trajectory. Only residues within a distance cutoff are linked in the graph.
            <br />
            <br />
            Several graph theory properties are then calculated over the network. Allosteric hotspots
            are the top 5% most important residues in the network according to their centrality
            (betweenness, closeness and degree). Communities are clusters of residues which are densely
            connected among themselves, and they are found using the{' '}
            <TextLink name={'Leiden algorithm'} id={'leiden'} />. Cliques are fully
            connected subgraphs, i.e. groups of residues where every residue is linked to every other
            residue in the group.
          </>
        ),
        page: (
          <>
            This is the allosteric communication network.
            <br />
            <br />
            Links between residues are displayed in the {molecularViewer}.
            Stronger links are thicker and more opaque. Link strengths range from
            0% to 100%. Hover any link to see the residues it connects and its
            strength.
            <br />
            <br />
            Use the 'Painted regions' selector to paint hotspots, cliques or
            communities over the structure, or to color links by their strength
            instead. Click any region in the legend to highlight its residues.
            <br />
            <br />
            Use the sliders to hide links which are weaker than a minimum strength, or links between
            residues of the same chain which are closer in sequence than a minimum step. For instance,
            a minimum step of 2 hides links between consecutive residues, which are expected to be
            strongly coupled anyway since they are covalently bonded. The number of displayed links
            is shown below.
          </>
        ),
      },
      {
        id: 'chemical-shifts',
        header: 'Chemical shifts',
        body: (
          <>
            Protein NMR chemical shifts predicted along the trajectory (up to 1000 frames) using{' '}
            <TextLink name={'LEGOLAS'} id={'legolas'} />, a machine learning model
            which predicts chemical shifts from protein structures. Chemical shifts
            are predicted for backbone nitrogen (N), amide hydrogen (H), alpha
            carbon (CA) and hydrogen (HA), beta carbon (CB) and carbonyl carbon
            (C) atoms. Chemical shifts are in parts per million (ppm).
            <br />
            <br />
            For every atom, the average chemical shift and its standard deviation along the
            trajectory are provided. LEGOLAS predictions come from an ensemble of 5 models, and the
            standard deviation between models is a measure of the prediction confidence. The mean
            of this deviation along the trajectory is also provided for every atom, where
            higher values stand for less reliable predictions.
            <br />
            <br />
            The trajectory is also split in 10 consecutive frame ranges and the average chemical
            shift and its standard deviation are provided for every atom in every range, so changes
            in the chemical shift along the trajectory can be followed.
          </>
        ),
        page: (
          <>
            These are the predicted chemical shifts.
            <br />
            <br />
            Use the selectors to choose which atom name (CA, CB, C, HA, H or N)
            and which residue names are displayed in the top graph. Dots represent
            the average chemical shift of every atom and vertical bars represent
            its standard deviation along the trajectory. Dots are colored
            according to the reliability of their prediction, from blue (reliable)
            to red (not reliable).
            <br />
            <br />
            Click any atom in the top graph to highlight it in the{' '}
            {molecularViewer} and see how its chemical shift changes along the
            trajectory in the bottom graph. Atoms may also be selected by clicking
            them in the viewer. The line represents the average chemical shift in
            every frame range and the shaded area represents its standard
            deviation.
            <br />
            <br />
            The viewer loads one frame for every frame range, which is the central frame of the
            range. Click any frame range in the bottom graph to display its frame in the viewer.
          </>
        ),
      },
      {
        id: 'clusters',
        header: 'Clusters',
        body: (
          <>
            The clusters analysis groups the trajectory frames in conformational states. One analysis is
            run for the overall structure, using alpha carbons (CA) in proteins and C5' atoms in nucleic
            acids (or all heavy atoms if there are none), and one more for every interaction, using the
            heavy atoms of its interface residues.
            <br />
            <br />
            Frames are superposed to the first frame over the selected atoms, and their coordinates are
            reduced with PCA (Principal Component Analysis), keeping as many components as needed to
            explain 95% of the variance. When frames are a time series with a known time step,{' '}
            <TextLink name={'TICA'} id={'tica'} /> (Time-lagged Independent Component Analysis) is then
            applied with a lag time of 1 ns. TICA finds the slowest motions, so clusters stand for
            long-lived states rather than for wide but fast fluctuations. TICA is not applied to
            ensembles, nor to trajectories too short to observe repeated transitions between states
            (shorter than 10 times the time the slowest motion takes to relax). At most 10 components
            are passed to the clustering.
            <br />
            <br />
            Frames are clustered with <TextLink name={'HDBSCAN'} id={'hdbscan'} />,
            a density-based algorithm which finds the number of clusters by itself. A cluster must hold
            at least 1% of the frames (and at least 3 frames). Frames out of any dense region are left
            as noise: noise frames between two different clusters are transition frames, while noise
            frames which leave a cluster and come back to it are an excursion. If no dense region is
            found then all frames form a single cluster. Transitions between clusters are counted along
            the trajectory, skipping noise frames.
            <br />
            <br />
            The most representative frame of each cluster is the closest one to the cluster center, and
            the least representative frame is the farthest one. The screenshot of each cluster shows its
            most representative frame, with the least representative one behind as a transparent
            silhouette.
            <br />
            <br />
            Analyses run with older versions of the workflow clustered up to 1000 frames according to the
            RMSD between them, adjusting the RMSD cutoff until about 20 clusters were found. These analyses
            have no excursions nor transition frames.
            <br />
            <br />
            This analysis is powered by <TextLink name={'scikit-learn'} id={'sklearn'} /> and{' '}
            <TextLink name={'MDtraj'} id={'mdtraj'} />. Screenshots are made with{' '}
            <TextLink name={'VMD'} id={'vmd'} />.
          </>
        ),
        page: (
          <>
            This is the clusters analysis.
            <br />
            <br />
            Use the selector over the graph to switch between the overall clusters and the clusters of
            each interaction interface.
            <br />
            <br />
            Each node in the graph is a cluster, i.e. a conformational state, and shows a screenshot of
            its most representative frame. The transparent silhouette behind it, if any, is its least
            representative frame. Node areas are proportional to the number of frames in the cluster.
            Arrows stand for transitions between clusters, and loops stand for excursions, where the
            trajectory leaves a cluster and comes back to it without reaching another cluster. The more
            times a transition or an excursion happens, the wider and darker its arrow.
            <br />
            <br />
            The graph is {interactive()}. Hover any node to show its population among the displayed
            clusters and its most representative frame, and to fade the arrows which are not connected
            to it. Hover any arrow or loop to show how many times it happens. Click any node to open
            a {viewer} showing its most representative frame. Click any arrow or loop to open a viewer
            playing the frames of the first time it happened. Transitions with no frames in between,
            and those from analyses run with older versions of the workflow, can not be clicked.
            <br />
            <br />
            Use the sliders below the graph to change how many clusters are displayed, the most populated
            first, and how many transitions, the most frequent first. Use the switch to show or hide the
            excursion loops. Represented transitions is the percent of all transitions between clusters
            which is drawn by the displayed arrows.
          </>
        ),
      },
      {
        id: 'markov',
        header: 'Markov Graph',
        body: (
          <>
            Equilibrium populations are provided by the authors of the Markov State Model ensemble.
            The RMSD between each pair of states is precalculated with{' '}
            <TextLink name={'MDtraj'} id={'mdtraj'} />. Data includes the 20 most
            populated states only. Screenshots are made with{' '}
            <TextLink name={'VMD'} id={'vmd'} />.
          </>
        ),
        page: (
          <>
            This is the Markov graph.
            <br />
            <br />
            States with the highest equilibrium population in the Markov State Model are displayed.
            Each state is represented by a node with a screenshot of the corresponding structure.
            Node areas are proportional to their state equilibrium populations.
            Links between states represent their RMSD similarity.
            The thickness of each link is an interpolation between the lower (thicker) and higher
            (thinner) RMSD values among the displayed links.
            Hover any node to show its state equilibrium population and corresponding ensemble frame.
            Click any node to show the state structure in the {molecularViewer}.
            Use the sliders below to change the number of nodes or links to be displayed in the graph.
          </>
        ),
      },
      {
        id: 'density',
        header: 'Density',
        body: (
          <>
            The density analysis calculates the linear density of every chain
            and of the membrane headgroups along the z axis, which is the axis
            perpendicular to the membrane, by slicing it every 0.25 Å. It is
            calculated for up to 1000 frames along the trajectory. The density
            is calculated by number of atoms (N), mass (Da) and electrons (e⁻).
            To obtain a volumetric density divide the linear density by the area
            of the cross-section formed by the other two dimensions. Headgroups
            are represented by the most charged atom of each lipid. This analysis
            is run only for systems with planar membranes.
            <br />
            <br />
            This analysis is powered by <TextLink name={'PyTraj'} id={'pytraj'} />.
          </>
        ),
        page: (
          <>
            This is the density analysis.
            <br />
            <br />
            The graph shows the linear density of every chain and of the membrane
            headgroups along the z axis. Use the tabs to switch between the density
            by mass (Da/Å), by number of atoms (N/Å) and by electrons (e⁻/Å). Use
            the checkboxes in the table to show or hide every component. The table
            also shows the mean density and the mean of standard deviations.
            <br />
            <br />
            Note that trajectories are normally fitted so the protein stays in the center.
            <br />
            <br />
            The plot is {interactive()}. Click on any point to open a {viewer}{' '}
            displaying the components and, with the NGL viewer, a plane at the
            corresponding position in the z axis.
          </>
        ),
      },
      {
        id: 'thickness',
        header: 'Thickness',
        body: (
          <>
            The membrane thickness is measured as the distance between the mean z
            positions of the headgroups in both leaflets for up to 100 frames
            along the trajectory. Headgroups are represented by the most charged
            atom of each lipid. This analysis is run only for systems with planar
            membranes.
            <br />
            <br />
            This analysis is powered by <TextLink name={'LiPyphilic'} id={'lipyphilic'} />.
          </>
        ),
        page: (
          <>
            This is the membrane thickness analysis.
            <br />
            <br />
            The graph shows the membrane thickness along the trajectory, together
            with the position of the upper and lower leaflets relative to the
            membrane midplane, in Ångstroms (Å). Use the checkboxes in the table
            to show or hide each of them. Click any point in the graph to display
            the corresponding frame in the viewer.
            <br />
            <br />
            The {viewer} shows the headgroups of the membrane coloured by the
            local distortion of the membrane, where thinning is displayed in red
            and thickening in blue, starting from white.
          </>
        ),
      },
      {
        id: 'apl',
        header: 'Area per lipid',
        body: (
          <>
            Area per lipid (APL) analysis. The area of each lipid is the area of the cell of its
            head group atom (its most charged atom) in a periodic 2D Voronoi tessellation of
            its leaflet, like the AreaPerLipid analysis of{' '}
            <a
              href="https://lipyphilic.readthedocs.io/"
              target="_blank"
              rel="noreferrer noopener"
            >
              LiPyphilic
            </a>. The protein backbone atoms within 10 Å of the head groups of a leaflet are
            also cells of the tessellation, so the area occupied by the protein is not given to
            the lipids around it. Each point of the maps has the area of the lipid whose cell
            covers it, averaged over up to 100 frames of the trajectory.
            <br />
            <br />
            Older analyses were performed with <TextLink name={'FATSLiM'} id={'fatslim'} />,
            through the <TextLink name={'BioExcel Building Blocks'} id={'biobb'} />,
            interpolating the areas in a grid and without leaving out the area of the protein.
            The oldest ones only used the first frame.
          </>
        ),
        page: (
          <>
            This is the Area per Lipid analysis page.
            <br />
            <br />
            Two heatmaps are displayed showing the local area per lipid distribution
            for the upper and lower leaflets of the membrane, seen from above (XY plane)
            and keeping the proportions of the simulation box. The color scale
            represents deviations from the median APL value, where:
            <br />
            - Red indicates areas with smaller APL (compressed regions)
            <br />
            - White indicates areas close to the median APL
            <br />
            - Blue indicates areas with larger APL (expanded regions)
            <br />
            - Grey indicates the area occupied by the protein, where there is no lipid data (in older
            analyses, the places the interpolation did not reach)
            <br />
            <br />
            By default both leaflets share the same color scale, centered on the median
            APL of all lipids. When the leaflets have different areas per lipid, for example
            because they have a different number of lipids, one of them may look all red or
            all blue. Turn off "Same color scale for both leaflets" to center each leaflet on
            the mean APL of its own map, with its own standard deviation, and see its local
            variations.
            <br />
            <br />
            The color scale range can be adjusted using the slider below the heatmaps,
            which controls how many standard deviations (σ) from its center are shown.
            A larger value will show more extreme variations while a smaller value
            will highlight subtle differences.
            <br />
            <br />
            Hover over any point in the heatmaps to see the exact coordinates and
            area per lipid value at that position. The units are in square Ångstroms (Å²).
          </>
        ),
      },
      {
        id: 'lipid-order',
        header: 'Lipid order parameter',
        body: (
          <>
            The order parameter analysis calculates the order parameter of lipid
            tails in the membrane for up to 100 frames along the trajectory. This
            parameter provides insights into the degree of order or disorder
            within the lipid bilayer. The analysis is performed for each lipid
            type present in the membrane, and the results are given for every
            carbon along the lipid tails. The mean and standard deviation values
            are provided for each lipid tail. This analysis is run only for
            systems with planar membranes.
            <br />
            <br />
            In atomistic systems, the order parameter is calculated from the angle
            between carbon-hydrogen bonds and the membrane normal, using custom
            scripts based on <TextLink name={'MDAnalysis'} id={'mdanalysis'} />.
            In coarse-grained and united-atom systems, it is calculated with{' '}
            <TextLink name={'gorder'} id={'gorder'} />.
          </>
        ),
        page: (
          <>
            This is the lipid order parameter analysis.
            <br />
            <br />
            Use the tabs at the top to choose the lipid type. The table shows the
            lipid tails and lets you toggle their display in the graph.
            <br />
            <br />
            The graph shows the order parameter of every carbon along the lipid
            tails. The horizontal axis represents the carbon position, and the
            vertical axis represents the order parameter. Use the checkboxes to
            show the standard deviation or to invert the vertical axis.
            <br />
            <br />
            Click any carbon in the graph to open a {viewer} where the lipid is
            highlighted together with the selected carbon atom of every tail.
          </>
        ),
      },
      {
        id: 'lipid-inter',
        header: 'Lipid-protein interactions',
        body: (
          <>
            The lipid-protein interactions analysis identifies and quantifies interactions between protein residues
            and membrane lipids for up to 100 frames along the trajectory. This analysis helps identify
            preferential binding spots on the protein surface and characterize lipid binding patterns.
            <br />
            <br />
            For each protein residue, the analysis calculates the frequency of interactions with different lipid types
            by counting the number of frames where any lipid atom comes within a 6 Å cutoff distance.
            Interactions with the lipid head groups and tails are counted separately.
            <br />
            <br />
            This analysis is powered by custom scripts based on{' '}
            <TextLink name={'MDAnalysis'} id={'mdanalysis'} />.
          </>
        ),
        page: (
          <>
            This is the lipid-protein interactions analysis.
            <br />
            <br />
            This visualization shows how membrane lipids interact with the protein throughout the trajectory.
            Select different lipid types using the tabs above to view their specific interaction patterns with
            the protein. When available, use the 'Head group / Tails' toggle to display the interactions with
            each part of the lipid.
            <br />
            <br />
            The protein structure is colored according to the frequency of interactions with the selected lipid type.
            The color gradient ranges from white (no interaction) through orange to dark red (high interaction frequency),
            indicating how often each protein residue interacts with the selected lipid during the simulation.
            Protein residues are considered to interact with a lipid when any lipid atom comes within a 6 Å distance
            of the residue.
            <br />
            <br />
            The selected lipid type is also displayed in the {viewer} with an orange licorice representation, allowing
            you to visualize its position relative to the protein.
          </>
        ),
      },
      {
        id: 'channels',
        header: 'Channels',
        body: (
          <>
            The channels analysis finds the pore of membrane channels and
            characterizes its radius and hydrophobicity along the channel for
            up to 10 frames along the trajectory. Only protein atoms inside the
            membrane are considered when searching for the pore. Residues lining
            the pore are also found, distinguishing between residues whose side
            chains face the pore (pore-facing) and residues which line it
            (pore-lining). This analysis is run only for systems with planar
            membranes and proteins.
            <br />
            <br />
            This analysis is powered by <TextLink name={'CHAP'} id={'chap'} />.
          </>
        ),
        page: (
          <>
            This is the channels analysis.
            <br />
            <br />
            The {viewer} represents the channel pore as a surface. Use the
            'Property' selector to colour the surface by radius, pore-lining
            hydrophobicity or pore-facing hydrophobicity, and the 'Frame' selector
            to choose the analyzed frame. Pore-lining residues are shown in orange
            and pore-facing residues in yellow.
            <br />
            <br />
            The graph shows the radius (red), the pore-lining hydrophobicity
            (orange) and the pore-facing hydrophobicity (yellow) along the
            channel coordinate. Use the legend checkboxes to show or hide each
            profile.
          </>
        ),
      },
    ],
  },
  {
    id: 'features',
    title: 'Features',
    children: [
      {
        id: 'browser',
        header: 'Browser',
        body: (
          <>
            The browser is useful to search a specific simulation when you know
            what you are looking for.
            <br />
            <br />
            The search bar searches the database by any total or partial
            coincidence with the accession number, simulation name, description,
            author or group names. Internal accessions may also be used to search a
            simulation. In this case the id must be whole, not partial.
            <br />
            <br />
            In the browse page, results may be further filtered by specific fields
            and sorted by accession, name, or added and update dates. For more
            complex queries use the advanced search.
          </>
        ),
        text:
          'Use the browser to search a specific simulation by its accession number, name, description, author or group names. Any total or partial coincidence works.',
      },
      {
        id: 'overview',
        header: 'Overview page',
        body: (
          <>
            Data in this page is mostly provided by the simulation authors.
            Additional details about the original structure are mined from
            the <TextLink name={'PDB'} id={'pdb'} />, protein references are
            mined from <TextLink name={'UniProt'} id={'uniprot'} /> and ligand
            references are mined from <TextLink name={'PubChem'} id={'pubchem'} />,{' '}
            <TextLink name={'LIPID MAPS'} id={'lipidmaps'} /> and{' '}
            <TextLink name={'SwissLipids'} id={'swisslipids'} />. Ligand
            structures are drawn with <TextLink name={'RDKit'} id={'rdkit'} />.
          </>
        ),
        page: (
          <>
            This is the overview page.
            <br />
            <br />
            Data in this page may include the name and description of the
            simulation, author and group names, type of simulation (trajectory
            or ensemble), simulation method, program and force fields, a
            screenshot of the system, related links and collections, the license,
            citation and acknowledgements, and project information such as its
            accession and dates.
            <br />
            <br />
            In addition, it includes reference data: original PDB structures,
            protein and nucleic acid sequences with their UniProt references,
            and ligands with their 2D structure and references to PubChem,
            ChEMBL, DrugBank, LIPID MAPS and SwissLipids. Ligand descriptors are
            available for every ligand.
            <br />
            <br />
            When the simulation has provenance data, a button gives access to the
            provenance graph. Warnings from the data processing, if any, are also
            shown here.
          </>
        ),
      },
      {
        id: 'mordred-descriptors',
        header: 'Mordred descriptors',
        body: (
          <>
            The Mordred descriptors provide detailed information about a molecule's
            structure, properties, and behavior. They help translate chemical structures
            into numerical values, which are useful for tasks like drug discovery,
            property prediction, and machine learning in chemistry. Descriptors are
            calculated with <TextLink name={'Mordred'} id={'mordred'} /> over{' '}
            <TextLink name={'RDKit'} id={'rdkit'} /> molecules.
          </>
        ),
        page: (
          <>
            <p>
              The Mordred descriptors shown in the table represent numerical values that describe various
              structural and chemical features of the ligand molecules. These values are generated using
              different descriptor calculators, each capturing a specific aspect of molecular behavior.
              Use the search field to find a specific descriptor.
            </p>
            <p>
              The descriptors were calculated using <strong>RDKit</strong> in combination with the
              <strong> Mordred</strong> library.
            </p>
            <p>For this analysis, the following calculators were used:</p>
            <ul>
              <li><strong>ABCIndex</strong>: Measures the branching of the molecule's structure.</li>
              <li><strong>AcidicGroupCount</strong> (<code>nAcid</code>): Counts acidic functional groups.</li>
              <li><strong>BasicGroupCount</strong> (<code>nBase</code>): Counts basic functional groups.</li>
              <li><strong>RingCount</strong> (<code>nRing</code>, <code>n3Ring</code>, <code>n4Ring</code>): Detects rings and their sizes.</li>
              <li><strong>Constitutional</strong>: Basic properties like atom count and molecular weight.</li>
              <li><strong>TopologicalCharge</strong>: Shape, partial charges, and polarity indicators.</li>
              <li><strong>HydrogenBond</strong>: Hydrogen bond donors and acceptors.</li>
              <li><strong>Lipinski</strong>: Evaluates drug-likeness (Lipinski's Rule of Five).</li>
              <li><strong>FragmentComplexity</strong>: Analyzes complex molecular substructures.</li>
              <li><strong>PathCount</strong>: Counts molecular paths of varying lengths.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'morgan-fingerprint',
        header: 'Morgan fingerprint',
        body: (
          <>
            The <TextLink name={'Morgan fingerprint'} id={'ecfp'} /> is a type of
            molecular fingerprint that encodes the structure of a molecule into a
            binary vector. It enables mapping of specific structural patterns
            within a defined bond radius, and is commonly used to represent
            molecular features for similarity searching and machine learning
            applications. Fingerprints are calculated with{' '}
            <TextLink name={'RDKit'} id={'rdkit'} />.
          </>
        ),
        page: (
          <>
            <p>
              The Morgan fingerprint is a widely used method to represent molecular structures as binary vectors,
              capturing circular atom environments within a certain radius. It is especially useful for tasks such as
              molecular similarity, clustering, and predictive modeling in cheminformatics.
            </p>
            <p>
              The Morgan fingerprint was generated using <strong>RDKit</strong> with a radius of <code>2</code> and
              a vector size of <code>2048</code> bits. The binary array encodes structural patterns around each atom,
              allowing for efficient comparison of molecular features.
            </p>
            <p>
              The atoms which set every bit of the fingerprint are also stored. Use the fragment selector to
              highlight in red the atoms responsible for a specific bit in the molecule drawing. Use the button
              below to display the whole fingerprint array.
            </p>
          </>
        ),
      },
      {
        id: 'trajectory',
        header: 'Trajectory page',
        body: (
          <>
            The trajectory displayed in the {viewer} is a subset of frames
            from the project main trajectory (between 10 and 50 frames by
            default, depending on the connection speed). Loading all frames is
            not allowed for performance reasons.
            <br />
            <br />
            Predefined representation sets come from three different sources:
            <br />- Documented domains in the reference sequence (manually
            gathered from <TextLink name={'UniProt'} id={'uniprot'} />)
            <br />- Each defined interacting agent (see{' '}
            <TextLink name={'data processing'} id={'processing'} />)
            <br />
            - Custom sets defined by the simulation authors
            <br />
            <br />
            Some metadata values are mined from the topology and trajectory
            files while others are supplied by the authors.
            <br />
            <br />
            The protein functional analysis contains the families, domains, and
            sites, that an <TextLink name={'InterProScan'} id={'interpro'} />{' '}
            analysis revealed for each of the chain sequences. This is a
            prediction that might be helpful to discover functions, or to find
            similar structures for example.
          </>
        ),
        page: (
          <>
            This is the trajectory page.
            <br />
            <br />
            The {viewer} displays the main simulation dynamically and
            interactively. Use the mouse inside the viewer to move, rotate or zoom
            the camera. You can get topology data of any atom by placing the mouse
            over it. Also some controls are available under the viewer in order to
            play/pause the trajectory, take a picture or record a video, go
            fullscreen or change the viewer settings. Place the mouse over any button to show a summary title.
            Note that this is not the whole trajectory, but a small subset of
            frames picked along the trajectory. You can modify the number of
            frames to be loaded from the settings menu.
            <br />
            <br />
            Over the viewer there is a menu where each bubble will make the
            viewer show a predefined set of representations on click. This tool
            allows to highlight an important region in the structure (e.g. known
            domains). You may hold the Control/Cmd or Shift key while clicking on a
            bubble in order to overlap up to 2 representation sets at the same
            time. Note that the overlapped set will always appear with the fill
            representation type and reduced opacity.
            <br />
            <br />
            Below the viewer there is the trajectory metadata menu. Click in the
            title to drop a table with metadata values. Hover any data field
            with the mouse to show a brief title. The system composition chart
            below shows the share of every kind of molecule in the system.
            <br />
            <br />
            Below there is the protein functional analysis.
            Recognized families, domains, and sites are displayed for every chain.
            Hover over them to see their details and a link to the corresponding
            page in the <TextLink name={'InterPro website'} url={'https://www.ebi.ac.uk/interpro/'} />,
            if any. Click residues or features to highlight them in the viewer
            above. Hold Shift to select a range of residues or Control/Cmd to
            add more regions. Scroll over the visualisation or use the navigation
            bar at the top to zoom in and out of the sequence.
          </>
        ),
      },
      {
        id: 'viewer',
        header: 'Molecular viewer',
        body: (
          <>
            The molecular viewer is a dynamic component used to represent
            molecular structures and trajectories which the user can interact
            with. Two different engines may be used to render the viewer:{' '}
            <TextLink name={'NGL'} id={'ngl'} /> (default) and{' '}
            <TextLink name={'Mol*'} id={'molstar'} />. Use the switch in the
            settings panel to change the engine. Your choice is remembered for
            all viewers.
            <br />
            <br />
            This component may be integrated in the web page structure (e.g. in
            the "trajectory" sheet) or an independent pop-up window which is
            draggable and resizable. To do so, hold left click in the window
            borders and drag.
            <br />
            <br />
            Use the mouse inside the viewer to move the camera (hold right
            click), rotate the camera around its focus (hold left click) or zoom
            the camera (mouse wheel). Hover any atom with the mouse to get extra
            topology data (e.g. atom name, residue number or chain id) or left
            click on any atom to make the camera focus on it.
            <br />
            <br />
            When there is a trajectory, a progress bar under the viewer shows the
            current frame and time. Click or drag the bar to jump to a specific
            frame. Also some controls are available under the viewer:
            <br />
            <Icon>
              <FontAwesomeIcon icon={faTimes} />
            </Icon>{' '}
            (Only in pop-up) The "close" button is used to remove the whole
            viewer pop-up window.
            <br />
            <Icon>
              <FontAwesomeIcon icon={faUnlock} />
            </Icon>
            {' / '}
            <Icon color="disabled">
              <FontAwesomeIcon icon={faLock} />
            </Icon>{' '}
            (Only in pop-up) The "nail" button is used to make the current
            viewer pop-up window stay as it is. So when a new selection is
            requested a new window is opened instead of updating the nailed
            window.
            <br />
            <Icon>
              <FontAwesomeIcon icon={faStepBackward} />
            </Icon>
            {', '}
            <Icon>
              <FontAwesomeIcon icon={faStepForward} />
            </Icon>{' '}
            (Only with trajectory data) The "Previous frame" and "Next frame"
            buttons respectively are used to move through trajectory frames one
            by one.
            <br />
            <Icon>
              <FontAwesomeIcon icon={faPlay} />
            </Icon>
            {' / '}
            <Icon>
              <FontAwesomeIcon icon={faPause} />
            </Icon>{' '}
            (Only with trajectory data) The "Play / Pause" button is used to
            start or stop the trajectory animation.
            <br />
            <Icon>
              <FontAwesomeIcon icon={faExpand} />
            </Icon>
            {' / '}
            <Icon>
              <FontAwesomeIcon icon={faCompress} />
            </Icon>{' '}
            The "Enter / Exit full screen" button is used to make the viewer
            expand to full screen or compress back to its normal size. User can
            also press "Esc" key to exit the full screen mode.
            <br />
            <Icon>
              <FontAwesomeIcon icon={faCog} />
            </Icon>{' '}
            The "Settings" button opens a new panel inside the viewer which
            allows to change the display of the viewer and the representations
            themselves. The panel includes a list with all current
            representations. It is allowed to show or hide, change the atom
            selection, drawing method, colouring method and opacity of each
            representation as well as adding new representations with custom atom
            selections. Atom selections use the{' '}
            <TextLink
              name={'NGL selection language'}
              url={'https://nglviewer.org/ngl/api/manual/usage/selection-language.html'}
            />{' '}
            in both engines. The panel also includes some controls:
            <br />- The "Toggle spin" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faSyncAlt} />
            </Icon>{' '}
            is used to make the camera slowly rotate around the y-axis.
            <br /> - The "Center focus" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faDotCircle} />
            </Icon>{' '}
            is used to make the camera return to its original focus.
            <br />- (Only with trajectory data and NGL) The "Smooth interpolation"
            button{' '}
            <Icon>
              <FontAwesomeIcon icon={faImages} />
            </Icon>{' '}
            /{' '}
            <Icon>
              <FontAwesomeIcon icon={faVideo} />
            </Icon>{' '}
            is used to smooth the jump between frames by adding extra frames
            in-between where the atom positions are interpolated.
            <br />- The "Invert background color" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faAdjust} />
            </Icon>{' '}
            is used to switch background color between dark and light.
            <br />- The "Orthographic / Perspective" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faSquare} />
            </Icon>{' '}
            /{' '}
            <Icon>
              <FontAwesomeIcon icon={faCube} />
            </Icon>{' '}
            is used to change the view mode between 2D projection (orthographic
            or isometric) and 3D projection (perspective).
            <br />- (Only with membranes) The "Simplified membrane" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faLayerGroup} />
            </Icon>{' '}
            is used to show a simplified representation of the membrane.
            <br />- (Only with NGL) The "Simulation box" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faVectorSquare} />
            </Icon>{' '}
            is used to show or hide the simulation box.
            <br />- The "Switch viewer" button{' '}
            <Icon>
              <FontAwesomeIcon icon={faStarOfLife} />
            </Icon>{' '}
            /{' '}
            <Icon>
              <FontAwesomeIcon icon={faShareAlt} />
            </Icon>{' '}
            is used to change the engine between NGL and Mol*.
            <br />
            - The "Speed" bar is used to set how fast is the trajectory
            animation.
            <br />
            - The "Clipping" checkbox and bar are used to hide everything out of a
            slab of the given thickness around the focus.
            <br />
            - The "Frames" bar allows to set how many frames along the
            trajectory are loaded in the viewer.
            <br />
            <br />
            Note that some features, such as density planes, are only available
            with NGL.
          </>
        ),
      },
    ],
  },
  {
    id: 'bibliography',
    title: 'Bibliography',
    children: [
      {
        id: 'mdposit',
        header: 'MDposit',
        body: (
          <>
            Beltrán D, Hospital A, Gelpí JL, Orozco M. A new paradigm for
            molecular dynamics databases: the COVID-19 database, the legacy of a
            titanic community effort. Nucleic Acids Research. 2024; 52(D1):
            D393–D403. {doiLink('10.1093/nar/gkad991')}
          </>
        ),
      },
      {
        id: 'biobb',
        header: 'BioExcel Building Blocks',
        body: (
          <>
            Andrio P, Hospital A, Conejero J, Jordá L, Del Pino M, Codo L,
            Soiland-Reyes S, Goble C, Lezzi D, Badia RM, Orozco M, Gelpí JL.
            BioExcel Building Blocks, a software library for interoperable
            biomolecular simulation workflows. Scientific Data. 2019; 6: 169.{' '}
            {doiLink('10.1038/s41597-019-0177-4')}
          </>
        ),
      },
      {
        id: 'biopython',
        header: 'Biopython',
        body: (
          <>
            Cock PJA, Antao T, Chang JT, Chapman BA, Cox CJ, Dalke A, Friedberg
            I, Hamelryck T, Kauff F, Wilczynski B, de Hoon MJL. Biopython: freely
            available Python tools for computational molecular biology and
            bioinformatics. Bioinformatics. 2009; 25(11): 1422–1423.{' '}
            {doiLink('10.1093/bioinformatics/btp163')}
          </>
        ),
      },
      {
        id: 'biotite',
        header: 'Biotite',
        body: (
          <>
            Kunzmann P, Hamacher K. Biotite: a unifying open source computational
            biology framework in Python. BMC Bioinformatics. 2018; 19: 346.{' '}
            {doiLink('10.1186/s12859-018-2367-z')}
          </>
        ),
      },
      {
        id: 'blast',
        header: 'BLAST',
        body: (
          <>
            Camacho C, Coulouris G, Avagyan V, Ma N, Papadopoulos J, Bealer K,
            Madden TL. BLAST+: architecture and applications. BMC
            Bioinformatics. 2009; 10: 421.{' '}
            {doiLink('10.1186/1471-2105-10-421')}
          </>
        ),
      },
      {
        id: 'chap',
        header: 'CHAP',
        body: (
          <>
            Klesse G, Rao S, Sansom MSP, Tucker SJ. CHAP: a versatile tool for
            the structural and functional annotation of ion channel pores.
            Journal of Molecular Biology. 2019; 431(17): 3353–3365.{' '}
            {doiLink('10.1016/j.jmb.2019.06.003')}
          </>
        ),
      },
      {
        id: 'chembl',
        header: 'ChEMBL',
        body: (
          <>
            Zdrazil B, et al. The ChEMBL Database in 2023: a drug
            discovery platform spanning multiple bioactivity data types and time
            periods. Nucleic Acids Research. 2024; 52(D1): D1180–D1192.{' '}
            {doiLink('10.1093/nar/gkad1004')}
          </>
        ),
      },
      {
        id: 'chemfiles',
        header: 'Chemfiles',
        body: (
          <>
            Fraux G, et al. Chemfiles: a library for reading and writing
            chemistry files. Zenodo. {doiLink('10.5281/zenodo.3653157')}
          </>
        ),
      },
      {
        id: 'cmip',
        header: 'CMIP',
        body: (
          <>
            Gelpí JL, Kalko SG, Barril X, Cirera J, de la Cruz X, Luque FJ,
            Orozco M. Classical molecular interaction potentials: improved setup
            procedure in molecular dynamics simulations of proteins. Proteins.
            2001; 45: 428–437. {doiLink('10.1002/prot.1159')}
          </>
        ),
      },
      {
        id: 'compass',
        header: 'ComPASS',
        body: (
          <>
            Bheemireddy S, González Alemán R, Bignon E, Karami Y. Communication pathway analysis
            within protein-nucleic acid complexes. bioRxiv. 2025.{' '}
            {doiLink('10.1101/2025.02.14.638259')}
          </>
        ),
      },
      {
        id: 'drugbank',
        header: 'DrugBank',
        body: (
          <>
            Knox C, et al. DrugBank 6.0: the DrugBank
            Knowledgebase for 2024. Nucleic Acids Research. 2024; 52(D1):
            D1265–D1275. {doiLink('10.1093/nar/gkad976')}
          </>
        ),
      },
      {
        id: 'ecfp',
        header: 'Extended-connectivity (Morgan) fingerprints',
        body: (
          <>
            Rogers D, Hahn M. Extended-connectivity fingerprints. Journal of
            Chemical Information and Modeling. 2010; 50(5): 742–754.{' '}
            {doiLink('10.1021/ci100050t')}
          </>
        ),
      },
      {
        id: 'fatslim',
        header: 'FATSLiM',
        body: (
          <>
            Buchoux S. FATSLiM: a fast and robust software to analyze MD
            simulations of membranes. Bioinformatics. 2017; 33(1): 133–134.{' '}
            {doiLink('10.1093/bioinformatics/btw563')}
          </>
        ),
      },
      {
        id: 'fpocket',
        header: 'fpocket',
        body: (
          <>
            Le Guilloux V, Schmidtke P, Tuffery P. Fpocket: an open source
            platform for ligand pocket detection. BMC Bioinformatics. 2009; 10:
            168. {doiLink('10.1186/1471-2105-10-168')}
          </>
        ),
      },
      {
        id: 'gisaid',
        header: 'GISAID',
        body: (
          <>
            Shu Y, McCauley J. GISAID: Global initiative on sharing all influenza
            data – from vision to reality. Eurosurveillance. 2017; 22(13): 30494.{' '}
            {doiLink('10.2807/1560-7917.ES.2017.22.13.30494')}
          </>
        ),
      },
      {
        id: 'gorder',
        header: 'gorder',
        body: (
          <>
            Bartoš L, Pajtinka P, Vácha R. gorder: Comprehensive tool for
            calculating lipid order parameters from molecular simulations.
            SoftwareX. 2025; 31: 102254.{' '}
            {doiLink('10.1016/j.softx.2025.102254')}
          </>
        ),
      },
      {
        id: 'gromacs',
        header: 'Gromacs',
        body: (
          <>
            Abraham MJ, Murtola T, Schulz R, Páll S, Smith JC, Hess B, Lindahl
            E. GROMACS: High performance molecular simulations through
            multi-level parallelism from laptops to supercomputers. SoftwareX.
            2015; 1–2: 19–25. {doiLink('10.1016/j.softx.2015.06.001')}
            <br />
            <br />
            Pronk S, Páll S, Schulz R, Larsson P, Bjelkmar P, Apostolov R,
            Shirts MR, Smith JC, Kasson PM, van der Spoel D, Hess B, Lindahl E.
            GROMACS 4.5: a high-throughput and highly parallel open source
            molecular simulation toolkit. Bioinformatics. 2013; 29(7): 845–854.{' '}
            {doiLink('10.1093/bioinformatics/btt055')}
            <br />
            <br />
            Hess B, Kutzner C, van der Spoel D, Lindahl E. GROMACS 4: Algorithms
            for highly efficient, load-balanced, and scalable molecular
            simulation. Journal of Chemical Theory and Computation. 2008; 4(3):
            435–447. {doiLink('10.1021/ct700301q')}
            <br />
            <br />
            van der Spoel D, Lindahl E, Hess B, Groenhof G, Mark AE, Berendsen
            HJC. GROMACS: fast, flexible, and free. Journal of Computational
            Chemistry. 2005; 26(16): 1701–1718. {doiLink('10.1002/jcc.20291')}
            <br />
            <br />
            Berendsen HJC, van der Spoel D, van Drunen R. GROMACS: a
            message-passing parallel molecular dynamics implementation. Computer
            Physics Communications. 1995; 91(1–3): 43–56.{' '}
            {doiLink('10.1016/0010-4655(95)00042-E')}
          </>
        ),
      },
      {
        id: 'hdbscan',
        header: 'HDBSCAN',
        body: (
          <>
            Campello RJGB, Moulavi D, Sander J. Density-based clustering based on
            hierarchical density estimates. In: Advances in Knowledge Discovery
            and Data Mining (PAKDD 2013). Lecture Notes in Computer Science, vol
            7819. Springer; 2013. p. 160–172.{' '}
            {doiLink('10.1007/978-3-642-37456-2_14')}
          </>
        ),
      },
      {
        id: 'interpro',
        header: 'InterPro and InterProScan',
        body: (
          <>
            Blum M, et al. InterPro: the protein sequence classification resource in
            2025. Nucleic Acids Research. 2025; 53(D1): D444–D456.{' '}
            {doiLink('10.1093/nar/gkae1082')}
            <br />
            <br />
            Jones P, Binns D, Chang HY, Fraser M, Li W, McAnulla C, McWilliam H,
            Maslen J, Mitchell A, Nuka G, Pesseat S, Quinn AF, Sangrador-Vegas A,
            Scheremetjew M, Yong SY, Lopez R, Hunter S. InterProScan 5:
            genome-scale protein function classification. Bioinformatics. 2014;
            30(9): 1236–1240. {doiLink('10.1093/bioinformatics/btu031')}
          </>
        ),
      },
      {
        id: 'legolas',
        header: 'LEGOLAS',
        body: (
          <>
            Darrows MY, Kodituwakku D, Xue J, Pickering I, Terrel NS, Roitberg AE. LEGOLAS: a
            Machine Learning method for rapid and accurate predictions of protein NMR chemical
            shifts. Journal of Chemical Theory and Computation. 2025; 21(8): 4266–4275.{' '}
            {doiLink('10.1021/acs.jctc.5c00026')}
          </>
        ),
      },
      {
        id: 'leiden',
        header: 'Leiden algorithm',
        body: (
          <>
            Traag VA, Waltman L, van Eck NJ. From Louvain to Leiden:
            guaranteeing well-connected communities. Scientific Reports. 2019;
            9: 5233. {doiLink('10.1038/s41598-019-41695-z')}
          </>
        ),
      },
      {
        id: 'lipidmaps',
        header: 'LIPID MAPS',
        body: (
          <>
            Conroy MJ, et al. LIPID MAPS: update to databases and tools for the lipidomics
            community. Nucleic Acids Research. 2024; 52(D1): D1677–D1682.{' '}
            {doiLink('10.1093/nar/gkad896')}
          </>
        ),
      },
      {
        id: 'lipyphilic',
        header: 'LiPyphilic',
        body: (
          <>
            Smith P, Lorenz CD. LiPyphilic: a Python toolkit for the analysis of
            lipid membrane simulations. Journal of Chemical Theory and
            Computation. 2021; 17(9): 5907–5919.{' '}
            {doiLink('10.1021/acs.jctc.1c00447')}
          </>
        ),
      },
      {
        id: 'mdanalysis',
        header: 'MDAnalysis',
        body: (
          <>
            Michaud-Agrawal N, Denning EJ, Woolf TB, Beckstein O. MDAnalysis: a
            toolkit for the analysis of molecular dynamics simulations. Journal
            of Computational Chemistry. 2011; 32(10): 2319–2327.{' '}
            {doiLink('10.1002/jcc.21787')}
            <br />
            <br />
            Gowers RJ, Linke M, Barnoud J, Reddy TJE, Melo MN, Seyler SL,
            Domański J, Dotson DL, Buchoux S, Kenney IM, Beckstein O. MDAnalysis:
            a Python package for the rapid analysis of molecular dynamics
            simulations. In: Proceedings of the 15th Python in Science
            Conference. 2016. p. 98–105.{' '}
            {doiLink('10.25080/Majora-629e541a-00e')}
          </>
        ),
      },
      {
        id: 'mdpocket',
        header: 'MDpocket',
        body: (
          <>
            Schmidtke P, Bidon-Chanal A, Luque FJ, Barril X. MDpocket: open-source
            cavity detection and characterization on molecular dynamics
            trajectories. Bioinformatics. 2011; 27(23): 3276–3285.{' '}
            {doiLink('10.1093/bioinformatics/btr550')}
          </>
        ),
      },
      {
        id: 'mdtraj',
        header: 'MDtraj',
        body: (
          <>
            McGibbon RT, Beauchamp KA, Harrigan MP, Klein C, Swails JM,
            Hernández CX, Schwantes CR, Wang LP, Lane TJ, Pande VS. MDTraj: a
            modern open library for the analysis of molecular dynamics
            trajectories. Biophysical Journal. 2015; 109(8): 1528–1532.{' '}
            {doiLink('10.1016/j.bpj.2015.08.015')}
          </>
        ),
      },
      {
        id: 'mehler',
        header: 'Distance-dependent dielectric',
        body: (
          <>
            Mehler EL, Solmajer T. Electrostatic effects in proteins: comparison
            of dielectric and charge models. Protein Engineering. 1991; 4(8):
            903–910. {doiLink('10.1093/protein/4.8.903')}
          </>
        ),
      },
      {
        id: 'molstar',
        header: 'Mol*',
        body: (
          <>
            Sehnal D, Bittrich S, Deshpande M, Svobodová R, Berka K, Bazgier V,
            Velankar S, Burley SK, Koča J, Rose AS. Mol* Viewer: modern web app
            for 3D visualization and analysis of large biomolecular structures.
            Nucleic Acids Research. 2021; 49(W1): W431–W437.{' '}
            {doiLink('10.1093/nar/gkab314')}
          </>
        ),
      },
      {
        id: 'mordred',
        header: 'Mordred',
        body: (
          <>
            Moriwaki H, Tian YS, Kawashita N, Takagi T. Mordred: a molecular
            descriptor calculator. Journal of Cheminformatics. 2018; 10: 4.{' '}
            {doiLink('10.1186/s13321-018-0258-y')}
          </>
        ),
      },
      {
        id: 'nextstrain',
        header: 'Nextstrain',
        body: (
          <>
            Hadfield J, Megill C, Bell SM, Huddleston J, Potter B, Callender C,
            Sagulenko P, Bedford T, Neher RA. Nextstrain: real-time tracking of
            pathogen evolution. Bioinformatics. 2018; 34(23): 4121–4123.{' '}
            {doiLink('10.1093/bioinformatics/bty407')}
          </>
        ),
      },
      {
        id: 'ngl',
        header: 'NGL',
        body: (
          <>
            Rose AS, Bradley AR, Valasatava Y, Duarte JM, Prlić A, Rose PW. NGL
            viewer: web-based molecular graphics for large complexes.
            Bioinformatics. 2018; 34(21): 3755–3758.{' '}
            {doiLink('10.1093/bioinformatics/bty419')}
            <br />
            <br />
            Rose AS, Hildebrand PW. NGL Viewer: a web application for molecular
            visualization. Nucleic Acids Research. 2015; 43(W1): W576–W579.{' '}
            {doiLink('10.1093/nar/gkv402')}
          </>
        ),
      },
      {
        id: 'pdb',
        header: 'Protein Data Bank',
        body: (
          <>
            Berman HM, Westbrook J, Feng Z, Gilliland G, Bhat TN, Weissig H,
            Shindyalov IN, Bourne PE. The Protein Data Bank. Nucleic Acids
            Research. 2000; 28(1): 235–242.{' '}
            {doiLink('10.1093/nar/28.1.235')}
          </>
        ),
      },
      {
        id: 'pubchem',
        header: 'PubChem',
        body: (
          <>
            Kim S, et al. PubChem 2025
            update. Nucleic Acids Research. 2025; 53(D1): D1516–D1525.{' '}
            {doiLink('10.1093/nar/gkae1059')}
          </>
        ),
      },
      {
        id: 'pytraj',
        header: 'PyTraj / CPPTRAJ',
        body: (
          <>
            Roe DR, Cheatham TE III. PTRAJ and CPPTRAJ: software for processing
            and analysis of molecular dynamics trajectory data. Journal of
            Chemical Theory and Computation. 2013; 9(7): 3084–3095.{' '}
            {doiLink('10.1021/ct400341p')}
          </>
        ),
      },
      {
        id: 'rdkit',
        header: 'RDKit',
        body: (
          <>
            RDKit: Open-source cheminformatics.{' '}
            <TextLink name={'https://www.rdkit.org'} url={'https://www.rdkit.org'} />.{' '}
            {doiLink('10.5281/zenodo.591637')}
          </>
        ),
      },
      {
        id: 'sklearn',
        header: 'scikit-learn',
        body: (
          <>
            Pedregosa F, Varoquaux G, Gramfort A, Michel V, Thirion B, Grisel O,
            et al. Scikit-learn: machine learning in Python. Journal of Machine
            Learning Research. 2011; 12: 2825–2830.
          </>
        ),
      },
      {
        id: 'swisslipids',
        header: 'SwissLipids',
        body: (
          <>
            Aimo L, et al. The SwissLipids knowledgebase for lipid
            biology. Bioinformatics. 2015; 31(17): 2860–2866.{' '}
            {doiLink('10.1093/bioinformatics/btv285')}
          </>
        ),
      },
      {
        id: 'tica',
        header: 'TICA',
        body: (
          <>
            Pérez-Hernández G, Paul F, Giorgino T, De Fabritiis G, Noé F.
            Identification of slow molecular order parameters for Markov model
            construction. The Journal of Chemical Physics. 2013; 139(1): 015102.{' '}
            {doiLink('10.1063/1.4811489')}
          </>
        ),
      },
      {
        id: 'tm-score-ref',
        header: 'TM score',
        body: (
          <>
            Zhang Y, Skolnick J. Scoring function for automated assessment of
            protein structure template quality. Proteins. 2004; 57(4): 702–710.{' '}
            {doiLink('10.1002/prot.20264')}
          </>
        ),
      },
      {
        id: 'uniprot',
        header: 'UniProt',
        body: (
          <>
            The UniProt Consortium. UniProt: the Universal Protein Knowledgebase
            in 2025. Nucleic Acids Research. 2025; 53(D1): D609–D617.{' '}
            {doiLink('10.1093/nar/gkae1010')}
          </>
        ),
      },
      {
        id: 'vmd',
        header: 'VMD',
        body: (
          <>
            Humphrey W, Dalke A, Schulten K. VMD: Visual Molecular Dynamics.
            Journal of Molecular Graphics. 1996; 14(1): 33–38.{' '}
            {doiLink('10.1016/0263-7855(96)00018-5')}
          </>
        ),
      },
    ],
  },
];

// Show the analyses in alphabetical order, whatever their order above
documentation
  .find(doc => doc.id === 'analyses')
  .children.sort((a, b) => a.header.localeCompare(b.header));

// Get all blocks, including parent and children documentation blocks, in a single array
export const docs = documentation.reduce((previous, current) => {
  previous.push(current);
  current.children && current.children.forEach(child => previous.push(child));
  return previous;
}, []);
