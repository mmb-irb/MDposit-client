import { Topology, CHAIN_COLORS } from '.';

// Chain A has two proteins with references (one of them repeated) plus a ligand
// Chain B has a protein which is not referable and another one whose reference is missing in the database
// Chain C has no references at all
const topologyManager = new Topology(
  {
    atom_names: ['CA', 'CA', 'CA', 'CA', 'C1', 'CA', 'CA', 'O'],
    atom_elements: ['C', 'C', 'C', 'C', 'C', 'C', 'C', 'O'],
    atom_residue_indices: [0, 1, 2, 3, 4, 5, 6, 7],
    residue_names: ['ALA', 'GLY', 'SER', 'ALA', 'LIG', 'VAL', 'THR', 'HOH'],
    residue_numbers: [1, 2, 3, 4, 5, 1, 2, 1],
    residue_chain_indices: [0, 0, 0, 0, 0, 1, 1, 2],
    chain_names: ['A', 'B', 'C'],
    references: ['P0DTC2', 'P12345', '1234', 'noref', 'Q99999'],
    reference_types: ['protein', 'protein', 'ligand', 'protein', 'protein'],
    residue_reference_indices: [0, 0, 1, 0, 2, 3, 4, null],
  },
  {},
  {
    proteins: [
      { uniprot: 'P0DTC2', name: 'Spike glycoprotein' },
      { uniprot: 'P12345', name: 'Aspartate aminotransferase' },
    ],
    ligands: [{ pubchem: '1234', name: 'Some ligand' }],
    chains: [],
    inchikeys: [],
  },
);

describe('Chain protein names', () => {
  it('returns every UniProt name in the chain once, ignoring other references', () => {
    expect(topologyManager.getChainByIndex(0).proteinNames)
      .toEqual(['Spike glycoprotein', 'Aspartate aminotransferase']);
  });

  it('skips proteins which are not referable or missing in the database', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(topologyManager.getChainByIndex(1).proteinNames).toEqual([]);
  });

  it('returns no names for chains without references', () => {
    expect(topologyManager.getChainByIndex(2).proteinNames).toEqual([]);
  });
});

describe('Chain colors', () => {
  // Chains A and B have 5 alanines each, so they are represented in cartoon
  const residueCount = 10;
  const chainTopology = new Topology(
    {
      atom_names: Array(residueCount).fill(['N', 'CA', 'C', 'O']).flat(),
      atom_elements: Array(residueCount).fill(['N', 'C', 'C', 'O']).flat(),
      atom_residue_indices: [...Array(residueCount).keys()].flatMap(index => Array(4).fill(index)),
      residue_names: Array(residueCount).fill('ALA'),
      residue_numbers: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5],
      residue_chain_indices: [0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
      chain_names: ['A', 'B'],
    },
    {},
    { proteins: [], ligands: [], chains: [], inchikeys: [] },
  );

  it('gives every chain a different color, repeating them when there are too many chains', () => {
    expect(chainTopology.getChainByIndex(0).color).toBe(CHAIN_COLORS[0]);
    expect(chainTopology.getChainByIndex(1).color).toBe(CHAIN_COLORS[1]);
    expect(CHAIN_COLORS[0]).not.toBe(CHAIN_COLORS[1]);
  });

  // This way chains have the same color in the viewer and in the analyses
  it('paints the default representations of every chain with its color', () => {
        const cartoons = chainTopology.defaultRepresentations.filter(rep => rep.type === 'cartoon');
    expect(cartoons.map(rep => rep.color)).toEqual([CHAIN_COLORS[0], CHAIN_COLORS[1]]);
  });
});
