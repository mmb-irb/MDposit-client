import React, { useState, useRef, useCallback } from 'react';

import { Link, useLocation } from 'react-router';
// Import MUI components
import {
    Button,
    IconButton,
    Popper,
    Grow,
    Paper,
    Menu,
    MenuList,
    MenuItem,
    ListItemIcon,
    ListSubheader,
    Divider,
} from '@mui/material';
// Import MUI icons
import {
    Public as PublicIcon,
    Search as SearchIcon,
    Code as CodeIcon,
    OpenInNew as OpenInNewIcon,
    Menu as MenuIcon,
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

// The pages grouped under the Data and About dropdowns, which the narrow window menu lists too
const DATA_PAGES = [
    { dir: 'statistics', label: 'Statistics', Icon: BarChartIcon },
    !HOST_CONFIG.singleCollection && { dir: 'collections', label: 'Collections', Icon: AssignmentIcon },
    { dir: 'meta', label: 'Meta-analysis', Icon: TimelineIcon },
].filter(Boolean);
const ABOUT_PAGES = [
    { dir: 'documents', label: 'Documents', Icon: ArticleIcon },
    // { dir: 'software', label: 'Software', Icon: DataObjectIcon },
    { dir: 'help', label: 'Help', Icon: HelpIcon },
    { dir: 'contact', label: 'Contact', Icon: MailIcon },
];
const API_DOCS_URL = `${BASE_PATH}docs/`;

// Render all buttons in the superior header and manage the user redirection when they are clicked
// The pages of this node sit on the left (the logo links home), the links out of it and the colour scheme switch on the right
// In narrow windows the links out show only their icons, and in narrower ones every entry moves to a single menu
const HeaderMenu = () => {
    // Set states to control if buton panels are open or closed
    const [ isDataOpen, openData ] = useState(false);
    const [ isAboutOpen, openAbout ] = useState(false);
    const [ isMenuOpen, openMenu ] = useState(false);
    // Set references for the boxes around the buttons which open panels, so we can further anchor the pop up menus
    // These boxes take the whole header height, so the panels open right below the header
    const dataRef = useRef();
    const aboutRef = useRef();
    const menuRef = useRef();
    // Read the location through the router (instead of window.location.hash directly) so this
    // component re-renders, and the active-tab highlighting updates, on every client-side navigation
    const { pathname } = useLocation();
    const isCurrent = useCallback(dir => pathname.endsWith(dir), [ pathname ]);
    // Whether one of the pages grouped under the Data/About dropdowns is the current page
    const isDataCurrent = DATA_PAGES.some(page => isCurrent(page.dir));
    const isAboutCurrent = ABOUT_PAGES.some(page => isCurrent(page.dir));
    // Get the colour scheme (light or dark), which MUI keeps in the local storage
    const { colorScheme, setMode } = useColorScheme();
    const isDark = colorScheme === 'dark';
    const switchMode = () => setMode(isDark ? 'light' : 'dark');
    const switchLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    const ModeIcon = isDark ? LightModeIcon : DarkModeIcon;
    const closeMenu = () => openMenu(false);
    // Set the classes of a button, which mark the current page and the open panel
    const buttonClass = (current, open) => [ style.button, current && style.current, open && style.open ].filter(Boolean).join(' ');
    const itemClass = dir => isCurrent(dir) ? `${style.item} ${style.current}` : style.item;
    // Set the menu items of some pages, which close their menu when clicked
    const pageItems = (pages, close) => pages.map(({ dir, label, Icon }) => (
        <MenuItem key={dir} onClick={close} component={Link} to={`/${dir}`} className={itemClass(dir)}>
            <ListItemIcon>
                <Icon fontSize="small" />
            </ListItemIcon>
            {label}
        </MenuItem>
    ));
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
                            {pageItems(DATA_PAGES, () => openData(false))}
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
                            {pageItems(ABOUT_PAGES, () => openAbout(false))}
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
                href={API_DOCS_URL}
                target={"_blank"}
                startIcon={<CodeIcon />}
                className={`${style.button} ${style.link}`}
                title="REST API"
            >
                <span className={style.label}>REST API</span>
                <OpenInNewIcon className={style.external} />
            </Button>
            {!HOST_CONFIG.global && <Button
                component={"a"}
                color="inherit"
                href={MDPOSIT_URL}
                target={"_blank"}
                startIcon={<PublicIcon />}
                className={`${style.button} ${style.link}`}
                title="Global"
            >
                <span className={style.label}>Global</span>
                <OpenInNewIcon className={style.external} />
            </Button>}
            <IconButton
                color="inherit"
                className={style.round}
                onClick={switchMode}
                title={switchLabel}
                aria-label={switchLabel}
            >
                <ModeIcon fontSize="inherit" />
            </IconButton>
        </div>
        {/* The single menu of narrow windows */}
        <div className={style.compact}>
            <div className={style.anchor} ref={menuRef}>
                <IconButton
                    color="inherit"
                    className={`${style.round} ${isMenuOpen ? style.open : ''}`}
                    onClick={() => openMenu(true)}
                    title="Menu"
                    aria-label="Menu"
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                >
                    <MenuIcon fontSize="inherit" />
                </IconButton>
            </div>
            <Menu
                anchorEl={menuRef.current}
                open={isMenuOpen}
                onClose={closeMenu}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                // The page keeps its scrollbar, since the header reserves its room (scrollbar-gutter)
                disableScrollLock
                slotProps={{ paper: { className: `${style.dropdown} ${style.compactMenu}` } }}
            >
                <MenuItem onClick={closeMenu} component={Link} to="/browse" className={itemClass('browse')}>
                    <ListItemIcon>
                        <SearchIcon fontSize="small" />
                    </ListItemIcon>
                    Browse
                </MenuItem>
                <ListSubheader className={style.subheader}>Data</ListSubheader>
                {pageItems(DATA_PAGES, closeMenu)}
                <ListSubheader className={style.subheader}>About</ListSubheader>
                {pageItems(ABOUT_PAGES, closeMenu)}
                <Divider className={style.divider} />
                <MenuItem onClick={closeMenu} component="a" href={API_DOCS_URL} target="_blank" className={style.item}>
                    <ListItemIcon>
                        <CodeIcon fontSize="small" />
                    </ListItemIcon>
                    REST API
                    <OpenInNewIcon className={style.external} />
                </MenuItem>
                {!HOST_CONFIG.global && <MenuItem onClick={closeMenu} component="a" href={MDPOSIT_URL} target="_blank" className={style.item}>
                    <ListItemIcon>
                        <PublicIcon fontSize="small" />
                    </ListItemIcon>
                    Global
                    <OpenInNewIcon className={style.external} />
                </MenuItem>}
                <Divider className={style.divider} />
                <MenuItem onClick={() => { switchMode(); closeMenu(); }} className={style.item}>
                    <ListItemIcon>
                        <ModeIcon fontSize="small" />
                    </ListItemIcon>
                    {isDark ? 'Light mode' : 'Dark mode'}
                </MenuItem>
            </Menu>
        </div>
    </menu>);
}


export default HeaderMenu;
