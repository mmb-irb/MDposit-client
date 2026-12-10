import React, { useEffect, useState } from 'react';
import { useColorScheme } from '@mui/material/styles';
import { Tooltip } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import RDKitHandler from 'src/components/rdkit/rdkit_load';
import style from './style.module.css';

// Colours of the drawing in dark mode, as RGB fractions
// Carbons, hydrogens and bonds are white and the rest of atoms get lighter colours than the default ones
// Atoms which are not listed keep the default colour of RDKit
const DARK_PALETTE = {
    '-1': [1, 1, 1], // Default
    '0': [1, 1, 1], // Dummy atoms
    '1': [1, 1, 1], // H
    '6': [1, 1, 1], // C
    '7': [0.33, 0.41, 0.92], // N
    '8': [1, 0.2, 0.2], // O
    '9': [0.2, 0.8, 0.8], // F
    '15': [1, 0.5, 0], // P
    '16': [0.8, 0.8, 0], // S
    '17': [0, 0.8, 0], // Cl
    '35': [0.71, 0.4, 0.07], // Br
    '53': [0.89, 0.2, 1], // I
};

const MISMATCH_WARNING = 'This structure was drawn from the SMILES, whose InChI does not match the InChI of the reference. '
    + 'The representation may not be exact (e.g. in stereochemistry, tautomers, charges or explicit hydrogens).';

// Draw the 2D structure of a molecule using RDKit
// The mol block is preferred and the SMILES is used only when there is no mol block
// When drawn from the SMILES, its InChI is checked against the InChI of the reference and a warning is shown if they differ
// The background is transparent and the drawing follows the colour scheme of the page
// In compact mode the warning is only an icon with a tooltip
const MoleculeImage = ({ molBlock, smiles, inchi, width, height, className, alt, compact = false }) => {
    // The resolved scheme, since the mode is 'system' when the user has not chosen one
    const { colorScheme } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [svg, setSvg] = useState(null);
    const [mismatch, setMismatch] = useState(false);
    useEffect(() => {
        let cancelled = false;
        RDKitHandler.load().then(RDKit => {
            if (cancelled) return;
            const input = molBlock || smiles;
            const mol = RDKit.get_mol(input);
            if (!mol) throw new Error(`RDKit could not parse the ${molBlock ? 'mol block' : 'SMILES'}:\n${input}`);
            // Mol blocks with 3D coordinates are not good for a 2D drawing
            if (mol.has_coords() === 3) mol.set_new_coords();
            const options = { width, height, backgroundColour: [0, 0, 0, 0] };
            if (isDark) Object.assign(options, {
                atomColourPalette: DARK_PALETTE,
                symbolColour: [1, 1, 1],
                annotationColour: [1, 1, 1],
            });
            const drawing = mol.get_svg_with_highlights(JSON.stringify(options));
            setMismatch(!molBlock && Boolean(inchi) && mol.get_inchi() !== inchi);
            mol.delete();
            setSvg(drawing);
        });
        return () => { cancelled = true; };
    }, [molBlock, smiles, inchi, width, height, isDark]);
    const drawing = (
        <div
            role="img"
            aria-label={alt}
            style={{ width, height, flexShrink: 0 }}
            dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
        />
    );
    if (compact) return (
        <div className={`${style.compact} ${className || ''}`}>
            {drawing}
            {mismatch && (
                <Tooltip title={MISMATCH_WARNING}>
                    <WarningAmberIcon color="warning" className={style['compact-icon']} aria-label={MISMATCH_WARNING} />
                </Tooltip>
            )}
        </div>
    );
    return (
        <div className={className} style={{ width }}>
            {drawing}
            {mismatch && (
                <div className={style.warning}>
                    <WarningAmberIcon color="warning" fontSize="small" />
                    <span>{MISMATCH_WARNING}</span>
                </div>
            )}
        </div>
    );
};

export default MoleculeImage;
