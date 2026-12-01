import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { vi } from 'vitest';

import RDKitHandler from 'src/components/rdkit/rdkit_load';
import MoleculeImage from '.';

afterEach(cleanup);

// A fake RDKit which remembers the inputs it was given and returns the given InChI for every molecule
const fakeRDKit = inchi => {
  const inputs = [];
  const RDKit = {
    get_mol: input => {
      inputs.push(input);
      return {
        has_coords: () => 2,
        set_new_coords: () => true,
        get_svg_with_highlights: () => '<svg data-testid="drawing"></svg>',
        get_inchi: () => inchi,
        delete: () => {},
      };
    },
  };
  vi.spyOn(RDKitHandler, 'load').mockResolvedValue(RDKit);
  return inputs;
};

const WARNING = /may not be exact/;

describe('<MoleculeImage />', () => {
  it('draws from the mol block when there is one, without checking the InChI', async () => {
    const inputs = fakeRDKit('InChI=1S/other');
    render(<MoleculeImage molBlock="MOLBLOCK" smiles="CCO" inchi="InChI=1S/ethanol" width={250} height={250} />);
    await screen.findByTestId('drawing');
    expect(inputs).toEqual(['MOLBLOCK']);
    expect(screen.queryByText(WARNING)).toBeNull();
  });

  it('draws from the SMILES when there is no mol block, with no warning if the InChI matches', async () => {
    const inputs = fakeRDKit('InChI=1S/ethanol');
    render(<MoleculeImage smiles="CCO" inchi="InChI=1S/ethanol" width={250} height={250} />);
    await screen.findByTestId('drawing');
    expect(inputs).toEqual(['CCO']);
    expect(screen.queryByText(WARNING)).toBeNull();
  });

  it('warns when the InChI of the SMILES does not match the InChI of the reference', async () => {
    fakeRDKit('InChI=1S/other');
    render(<MoleculeImage smiles="CCO" inchi="InChI=1S/ethanol" width={250} height={250} />);
    expect(await screen.findByText(WARNING)).toBeInTheDocument();
  });

  it('warns with an icon only in compact mode', async () => {
    fakeRDKit('InChI=1S/other');
    render(<MoleculeImage smiles="CCO" inchi="InChI=1S/ethanol" width={40} height={40} compact />);
    expect(await screen.findByLabelText(WARNING)).toBeInTheDocument();
    expect(screen.queryByText(WARNING)).toBeNull();
  });
});
