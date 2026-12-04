import React, { useState, useRef, useCallback } from 'react';

import { Link, useLocation } from 'react-router';
// Import MUI components
import {
    Button,
    IconButton,
    Popper,
    Grow,
    Paper,
    MenuList,
    MenuItem,
    ListItemIcon,
} from '@mui/material';
// Import MUI icons
import {
    Public as PublicIcon,
    Search as SearchIcon,
    Code as CodeIcon,
    OpenInNew as OpenInNewIcon,
    Timeline as TimelineIcon,
    BarChart as BarChartIcon,
    Info as InfoIcon,
    Article as ArticleIcon,
    DataObject as DataObjectIcon,
    Help as HelpIcon,
    Mail as MailIcon,
    Storage as StorageIcon,
    Assignment as AssignmentIcon,
    ArrowDropDown as ArrowDropDownIcon,
    DarkMode as DarkModeIcon,
    LightMode as LightModeIcon,
} from '@mui/icons-material';
// Import constants
import { BASE_PATH, HOST_CONFIG, MDPOSIT_URL } from '../../utils/constants';
// Import CSS style
import style from './style.module.css';
import { useColorScheme } from '@mui/material/styles';

// Render all buttons in the superior header and manage the user redirection when they are clicked
// The pages of this node sit on the left (the logo links home), the links out of it and the colour scheme switch on the right
const HeaderMenu = () => {
    // Set states to control if buton panels are open or closed
    const [ isDataOpen, openData ] = useState(false);
    const [ isAboutOpen, openAbout ] = useState(false);
    // Set references for the boxes around the buttons which open panels, so we can further anchor the pop up menus
    // These boxes take the whole header height, so the panels open right below the header
    const dataRef = useRef();
    const aboutRef = useRef();
    // Read the location through the router (instead of window.location.hash directly) so this
    // component re-renders, and the active-tab highlighting updates, on every client-side navigation
    const { pathname } = useLocation();
    const isCurrent = useCallback(dir => pathname.endsWith(dir), [ pathname ]);
    // Whether one of the pages grouped under the Data/About dropdowns is the current page
    const isDataCurrent = isCurrent('statistics') || (!HOST_CONFIG.singleCollection && isCurrent('collections')) || isCurrent('meta');
    const isAboutCurrent = isCurrent('documents') || isCurrent('help') || isCurrent('contact');
    // Get the colour scheme (light or dark), which MUI keeps in the local storage
    const { colorScheme, setMode } = useColorScheme();
    const isDark = colorScheme === 'dark';
    // Set the classes of a button, which mark the current page and the open panel
    const buttonClass = (current, open) => [ style.button, current && style.current, open && style.open ].filter(Boolean).join(' ');
    const itemClass = dir => isCurrent(dir) ? `${style.item} ${style.current}` : style.item;
    // Set components in the menu
    return (<menu className={style.menu}>
        <div className={style.group}>
            <Button
                component={Link}
                color="inherit"
                to="/browse"
                startIcon={<SearchIcon />}
                className={buttonClass(isCurrent('browse'))}
            >
                Browse
            </Button>
            <div
                className={style.anchor}
                ref={dataRef}
                onMouseEnter={() => openData(true)}
                onMouseLeave={() => openData(false)}
            >
                <Button
                    color="inherit"
                    startIcon={<StorageIcon />}
                    endIcon={<ArrowDropDownIcon />}
                    className={buttonClass(isDataCurrent, isDataOpen)}
                >
                    Data
                </Button>
            </div>
            <Popper
                open={isDataOpen}
                anchorEl={dataRef.current}
                transition
                placement={'bottom-start'}
                className={style.popper}
                onMouseEnter={() => openData(true)}
                onMouseLeave={() => openData(false)}
            >
                {({ TransitionProps }) => (
                <Grow
                    {...TransitionProps}
                    style={{ transformOrigin: 'left top' }}
                >
                    <Paper elevation={8} className={style.dropdown}>
                        <MenuList>
                            <MenuItem
                                onClick={() => openData(false)}
                                component={Link}
                                to="/statistics"
                                className={itemClass('statistics')}
                            >
                                <ListItemIcon >
                                    <BarChartIcon fontSize="small" />
                                </ListItemIcon>
                                Statistics
                            </MenuItem>
                            {!HOST_CONFIG.singleCollection && <MenuItem
                                onClick={() => openData(false)}
                                component={Link}
                                to="/collections"
                                className={itemClass('collections')}
                            >
                                <ListItemIcon >
                                    <AssignmentIcon fontSize="small" />
                                </ListItemIcon>
                                Collections
                            </MenuItem>}
                            <MenuItem
                                onClick={() => openData(false)}
                                component={Link}
                                to="/meta"
                                className={itemClass('meta')}
                            >
                                <ListItemIcon >
                                    <TimelineIcon fontSize="small" />
                                </ListItemIcon>
                                Meta-analysis
                            </MenuItem>
                        </MenuList>
                    </Paper>
                </Grow>
                )}
            </Popper>
            <div
                className={style.anchor}
                ref={aboutRef}
                onMouseEnter={() => openAbout(true)}
                onMouseLeave={() => openAbout(false)}
            >
                <Button
                    color="inherit"
                    startIcon={<InfoIcon />}
                    endIcon={<ArrowDropDownIcon />}
                    className={buttonClass(isAboutCurrent, isAboutOpen)}
                >
                    About
                </Button>
            </div>
            <Popper
                open={isAboutOpen}
                anchorEl={aboutRef.current}
                transition
                placement={'bottom-start'}
                className={style.popper}
                onMouseEnter={() => openAbout(true)}
                onMouseLeave={() => openAbout(false)}
            >
                {({ TransitionProps }) => (
                <Grow
                    {...TransitionProps}
                    style={{ transformOrigin: 'left top' }}
                >
                    <Paper elevation={8} className={style.dropdown}>
                        <MenuList>
                            <MenuItem
                                onClick={() => openAbout(false)}
                                component={Link}
                                to="/documents"
                                className={itemClass('documents')}
                            >
                                <ListItemIcon >
                                    <ArticleIcon fontSize="small" />
                                </ListItemIcon>
                                Documents
                            </MenuItem>
                            {/* <MenuItem
                                onClick={() => openAbout(false)}
                                component={Link}
                                to="/software"
                                className={itemClass('software')}
                            >
                                <ListItemIcon >
                                    <DataObjectIcon fontSize="small" />
                                </ListItemIcon>
                                Software
                            </MenuItem> */}
                            <MenuItem
                                onClick={() => openAbout(false)}
                                component={Link}
                                to="/help"
                                className={itemClass('help')}
                            >
                                <ListItemIcon>
                                    <HelpIcon fontSize="small" />
                                </ListItemIcon>
                                Help
                            </MenuItem>
                            <MenuItem
                                onClick={() => openAbout(false)}
                                component={Link}
                                to="/contact"
                                className={itemClass('contact')}
                            >
                                <ListItemIcon>
                                    <MailIcon fontSize="small" />
                                </ListItemIcon>
                                Contact
                            </MenuItem>
                        </MenuList>
                    </Paper>
                </Grow>
                )}
            </Popper>
        </div>
        <div className={`${style.group} ${style.right}`}>
            <Button
                component="a"
                color="inherit"
                href={`${BASE_PATH}docs/`}
                target={"_blank"}
                startIcon={<CodeIcon />}
                className={style.button}
            >
                REST API
                <OpenInNewIcon className={style.external} />
            </Button>
            {!HOST_CONFIG.global && <Button
                component={"a"}
                color="inherit"
                href={MDPOSIT_URL}
                target={"_blank"}
                startIcon={<PublicIcon />}
                className={style.button}
            >
                Global
                <OpenInNewIcon className={style.external} />
            </Button>}
            <IconButton
                color="inherit"
                className={style.toggle}
                onClick={() => setMode(isDark ? 'light' : 'dark')}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
                {isDark ? <LightModeIcon fontSize="inherit" /> : <DarkModeIcon fontSize="inherit" />}
            </IconButton>
        </div>
    </menu>);
}


export default HeaderMenu;
