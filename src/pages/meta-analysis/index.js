// React logic
import React, { useRef, useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router';

// This allows to render markdown
import ReactMarkdown from 'react-markdown'

// Visual assets
import Loading from 'src/components/loading';
import TextLink from 'src/components/text-link';
import { MenuList, MenuItem, Typography } from '@mui/material';

import style from './style.module.css';

import { HOST_CONFIG, BASE_PATH } from 'src/utils/constants';

import YAML from 'yaml';

// biobb logos, as in the biobb website
import logoBiobb from 'src/images/logo-biobb.png';
import logoBiobbWebP from 'src/images/logo-biobb.webp';
import iconBiobb from 'src/images/icon-biobb.png';
import iconBiobbWebP from 'src/images/icon-biobb.webp';

// Set some markdown badges
// Gallery -> https://ileriayo.github.io/markdown-badges/
const githubBadge = '![GitHub repository](https://badgen.net/badge/icon/github?icon=github&label)';
const gitlabBadge = '![GitLab repository](https://img.shields.io/badge/gitlab-%23181717.svg?style=for-the-badge&logo=gitlab&logoColor=white)';
const jupyterBadge = '![Jupyter Notebook](https://img.shields.io/badge/jupyter-%23FA0F00.svg?style=for-the-badge&logo=jupyter&logoColor=white)';
const binderBadge = '![Binder](https://mybinder.org/badge_logo.svg)';
const colabBadge = '![Open in Colab](https://img.shields.io/badge/Google%20Colab-Open-orange?logo=google-colab)';

// biobb links
const BIOBB_URL = 'https://mmb.irbbarcelona.org/biobb/';
const BIOBB_TUTORIALS_URL = 'https://mmb.irbbarcelona.org/biobb/availability/tutorials';
const BIOBB_MDDB_URL = 'https://github.com/bioexcel/biobb_mddb';
const BIOBB_MDDB_DOCS_URL = 'https://biobb-mddb.readthedocs.io/en/latest/';

// Set the links to a GitHub or GitLab repository and to the notebooks in it
// Notebook paths are relative to the notebooks directory, which is the repository root if not set
const getRepoLinks = (repoBaseURL, notebooksDir = '') => {
  const pathSplits = repoBaseURL.split('/');
  const repoOwner = pathSplits[pathSplits.length-2];
  const repoName = pathSplits[pathSplits.length-1];
  const repoBase = `${repoOwner}/${repoName}`;
  const url = `https://${repoBaseURL}`;
  if (repoBaseURL.includes('github')) return {
    url,
    badge: githubBadge,
    // The index file including display instructions for this page
    indexUrl: `https://raw.githubusercontent.com/${repoBase}/refs/heads/main/index.yaml`,
    // The GitHub jupyter notebook viewer
    jupyterUrl: notebook => `${url}/blob/main/${notebooksDir}${notebook}`,
    // Binder, which builds the environment in the repository and runs the notebook
    binderUrl: notebook => `https://mybinder.org/v2/gh/${repoBase}/HEAD?labpath=${encodeURIComponent(notebooksDir + notebook)}`,
    // Google Colab, which opens notebooks from GitHub only
    // Note that notebooks must be prepared to run in Colab, so sections must ask for it
    colabUrl: notebook => `https://colab.research.google.com/github/${repoBase}/blob/main/${notebooksDir}${notebook}`,
    // Colab also opens the repository itself, where the user picks one of its notebooks
    colabRepoUrl: `https://colab.research.google.com/github/${repoBase}`,
  };
  if (repoBaseURL.includes('gitlab')) return {
    url,
    badge: gitlabBadge,
    // DANI: Here I had problems with 'Cross-Origin Request Blocked'
    indexUrl: `${url}/raw/main/index.yaml`,
    jupyterUrl: notebook => `${url}/-/blob/main/${notebooksDir}${notebook}`,
    binderUrl: notebook => `https://mybinder.org/v2/git/${repoBaseURL}/main?urlpath=lab/tree/${notebooksDir}${notebook}`,
    colabUrl: null,
    colabRepoUrl: null,
  };
  throw new Error(`Only GitHub and GitLab repositories are supported, not ${repoBaseURL}`);
};

// The GitHub or GitLab repository from the host configuration, which has the index file and most notebooks
const mainRepo = getRepoLinks(HOST_CONFIG.metaURL, 'notebooks/');

// The biobb workflows, which are not in the main repository but in the biobb_wf_mddb repository
// They are set here, since this repository has no index file for this page
// Notebook paths are relative to the root of the repository
const BIOBB_SECTION = {
  id: 'biobb',
  title: 'Workflows with BioExcel Building Blocks',
  repository: 'github.com/bioexcel/biobb_wf_mddb',
  biobb: true,
  // These notebooks are prepared to run in Google Colab as well
  colab: true,
  docs: 'Step by step tutorials which process and analyse simulations downloaded from MDDB using the same tools '
    + 'as the MDDB workflow, wrapped as BioExcel Building Blocks in the biobb_mddb package.',
  entries: [
    {
      id: 'biobb_workflow',
      title: 'Trajectory processing and RMSD per residue',
      docs: 'The basic MDDB workflow: process a simulation and run a first analysis, the RMSD per residue, '
        + 'which tells how much each residue of the protein moves along the trajectory.',
      notebook: 'biobb_wf_mddb/notebooks/workflow/biobb_wf_mddb_workflow.ipynb',
    },
    {
      id: 'biobb_protein_dynamics',
      title: 'Protein dynamics',
      docs: 'Stability, flexibility, principal components and conformational clustering of a protein, '
        + 'using a simulation of trypsin bound to its inhibitor BPTI.',
      notebook: 'biobb_wf_mddb/notebooks/protein_dynamics/biobb_wf_mddb_protein_dynamics.ipynb',
    },
    {
      id: 'biobb_protein_interactions',
      title: 'Protein interactions and surface',
      docs: 'Distances, hydrogen bonds, interaction energies and solvent accessible surface between two proteins, '
        + 'using a simulation of the SARS-CoV papain-like protease bound to ubiquitin.',
      notebook: 'biobb_wf_mddb/notebooks/protein_interactions/biobb_wf_mddb_protein_interactions.ipynb',
    },
    {
      id: 'biobb_membrane',
      title: 'Membrane analysis',
      docs: 'Density, thickness, area per lipid, lipid order and lipid-protein contacts of a membrane, '
        + 'using a simulation of the SARS-CoV-2 envelope protein embedded in a POPC membrane.',
      notebook: 'biobb_wf_mddb/notebooks/membrane/biobb_wf_mddb_membrane.ipynb',
    },
  ],
};

// A section may take its notebooks from another repository, with paths relative to its root
const getSectionRepo = section => section.repository ? getRepoLinks(section.repository) : mainRepo;

// The biobb logo, on the dark background it is designed for, linking to the biobb website
const BiobbLogo = () => (
  <a href={BIOBB_URL} target="_blank" rel="noreferrer noopener" className={style['biobb-logo']}
    title="BioExcel Building Blocks (biobb)"
  >
    <picture>
      <source type="image/webp" srcSet={logoBiobbWebP} />
      <img src={logoBiobb} alt="biobb" />
    </picture>
  </a>
);

// A small biobb icon to mark the notebooks which use biobb
const BiobbIcon = () => (
  <picture className={style['biobb-icon']}>
    <source type="image/webp" srcSet={iconBiobbWebP} />
    <img src={iconBiobb} alt="biobb" title="Built with BioExcel Building Blocks (biobb)" />
  </picture>
);

// Explain what biobb is, with links to its website and to the biobb_mddb package
const BiobbBanner = ({ repo }) => (
  <div className={style['biobb-banner']}>
    <BiobbLogo />
    <div>
      These workflows are built with the{' '}
      <TextLink name={'BioExcel Building Blocks (biobb)'} url={BIOBB_URL} />, a library of Python wrappers
      which make common biomolecular simulation tools interoperable, so they can be chained into reproducible
      workflows. They use <TextLink name={'biobb_mddb'} url={BIOBB_MDDB_URL} />, the building blocks which
      wrap the MDDB workflow tools (<TextLink name={'documentation'} url={BIOBB_MDDB_DOCS_URL} />).
      <br />
      Notebooks, the environment and installation instructions are in the{' '}
      <TextLink name={'biobb_wf_mddb repository'} url={repo.url} />. More biobb workflows are available in
      the <TextLink name={'biobb tutorials'} url={BIOBB_TUTORIALS_URL} />.
      {repo.colabRepoUrl && <div className={style.badges}>
        <ReactMarkdown linkTarget="_blank">{`[${colabBadge}](${repo.colabRepoUrl})`}</ReactMarkdown>
      </div>}
    </div>
  </div>
);

// Set the links to open a notebook: view it, run it in Binder and, if asked and possible, in Colab
const NotebookLinks = ({ repo, notebook, colab }) => (
  <div className={style.badges}>
    <ReactMarkdown linkTarget="_blank">{`[${jupyterBadge}](${repo.jupyterUrl(notebook)})`}</ReactMarkdown>
    <ReactMarkdown linkTarget="_blank">{`[${binderBadge}](${repo.binderUrl(notebook)})`}</ReactMarkdown>
    {colab && repo.colabUrl && <ReactMarkdown linkTarget="_blank">{`[${colabBadge}](${repo.colabUrl(notebook)})`}</ReactMarkdown>}
  </div>
);

const MetaAnalysis = () => {
  // Get the location
  const location = useLocation();

  // Display instructions
  const [displayIndex, setDisplayIndex] = useState(null);

  // References to all documentation blocks will be stored here
  const containerRefs = useRef();
  const linkRefs = useRef({});

  // Scroll down to the asked reference
  useEffect(() => {
    if (displayIndex === null) return;
    if (displayIndex.error) return;
    const container = containerRefs.current;
    const refId = location.hash.slice(1);
    const linkRef = linkRefs.current[refId];
    container.scrollTop = linkRef.offsetTop - container.offsetTop;
  }, [location.hash, linkRefs]);

  // Fetch data just once
  useEffect(() => {
    // Request the GitHub index file which has the display instructions for this page
    fetch(mainRepo.indexUrl)
      .then(async response => {
        const actualResponse = await response.text();
        const parsedResponse = YAML.parse(actualResponse);
        // Add the biobb workflows after the sections in the main repository
        setDisplayIndex([ ...parsedResponse, BIOBB_SECTION ]);
      })
      .catch(error => {
        console.error(error);
        console.error(`Failed to download ${mainRepo.indexUrl}`);
        setDisplayIndex({ error })
      });
  }, []);

  // Wait for data to be available
  if (displayIndex === null) return <Loading />
  if (displayIndex.error)
    return 'Something went wrong when downloading the page configuration. Look at the console.';

  return (
    <div className={style.horizontal}>
      <MenuList className={style.menu}>
        {// Iterate sections including multiple notebooks
        displayIndex.map(section => [
          <MenuItem key={section.id} component={Link} to={`/meta#${section.id}`}
            style={{ whiteSpace: 'normal', fontWeight: 'bold', fontSize: 'larger' }}
          >
            {section.title}
          </MenuItem>,
          // Iterate notebooks
          ...section.entries.map(notebook => (
            <MenuItem key={notebook.id} component={Link} to={`/meta#${notebook.id}`}
              style={{ whiteSpace: 'normal', fontWeight: 'normal', fontSize: 'normal' }}
            >
              {section.biobb && <BiobbIcon />}
              {notebook.title}
            </MenuItem>
          ))
        ])}
      </MenuList>
      <div className={style.text} ref={containerRefs}>
        <Typography variant={'h5'} className={style.header}>
          Meta-analysis
        </Typography>
        In this page we have prepared <span className={style.highlight}>tutorials</span>{' '}
        and <span className={style.highlight}>use cases</span> of meta-analyses.
        <br />
        <br />
        Meta-analyses are analyses which use several MDs as input. This database is specially suited for this task 
        since it is endowed with a <TextLink name={'REST API'} url={BASE_PATH + 'docs/'} />. 
        Programmatic access to the database allows to automatize data requests and thus build powerful meta-analyses.
        The following examples are supported by <TextLink name={'Binder'} url={'https://mybinder.org/'} />, 
        which opens interactive <span className={style.highlight}>Jupyter Notebooks</span>.
        Some of them are workflows built with the{' '}
        <TextLink name={'BioExcel Building Blocks (biobb)'} url={BIOBB_URL} />, marked with the biobb logo,
        which may also be run in <TextLink name={'Google Colab'} url={'https://colab.research.google.com/'} />.
        Note that you can edit code or run the analysis online with no need to install any software.
        Here we suggest some meta-analyses but you are very welcome to make your own ones!
        <br />
        <br />
        Original notebooks and the environment setup to run the examples are available here:
        <ReactMarkdown
          children={`[${mainRepo.badge}](${mainRepo.url})`}
          linkTarget="_blank"
        />
        <hr className={style.hr} />
        {displayIndex.map(section => { const repo = getSectionRepo(section); return (
          <div key={section.id} id={section.id}
            ref={r => (linkRefs.current[section.id] = r)}
            className={style.paragraph}
          >
            <Typography variant={'h5'} className={style.header}>
              {section.title}
            </Typography>
            {section.biobb && <BiobbBanner repo={repo} />}
            {section.docs && <div key={'text'}>{section.docs}</div>}
            {section.entries.map(notebook => (
              <div
                key={notebook.id} id={notebook.id}
                ref={r => (linkRefs.current[notebook.id] = r)}
                className={style.paragraph}
              >
                <Typography variant={'h6'} className={style.header}>
                  {section.biobb && <BiobbIcon />}
                  {notebook.title}
                </Typography>
                {notebook.docs && <div key={'text'}>{notebook.docs}</div>}
                <NotebookLinks repo={repo} notebook={notebook.notebook} colab={section.colab} />
                <hr className={style.hr} />
              </div>
            ))}
          </div>
        ); })}
      </div>
    </div>
  );
};

export default MetaAnalysis;
