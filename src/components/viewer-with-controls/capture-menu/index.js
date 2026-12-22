import React, { useMemo, useState } from 'react';
import { Button, IconButton, Popover, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCamera, faStop, faVideo } from '@fortawesome/free-solid-svg-icons';
import screenfull from 'screenfull';

import { getPictureFormats, getVideoFormats } from '../../../utils/viewer-capture';

import style from './style.module.css';

const MODES = [
  { name: 'picture', label: 'Picture' },
  { name: 'video', label: 'Video' },
];

const METHODS = [
  {
    name: 'render',
    label: 'High quality',
    title: 'The viewer renders the picture again, with twice the size. It may take a few seconds.',
  },
  {
    name: 'screen',
    label: 'Quick',
    title: 'Save the viewer as it is in the screen, with the same size. It is immediate.',
  },
];

// A labeled row of options where only one can be selected
const Options = ({ label, options, value, onChange }) => (
  <div className={style.row}>
    <span>{label}</span>
    <ToggleButtonGroup
      value={value}
      exclusive
      // The value is null when clicking the option which was already selected
      onChange={(event, newValue) => { if (newValue !== null) onChange(newValue) }}
      size="small"
      aria-label={label}
    >
      {options.map(({ name, label, title, supported = true }) => (
        <ToggleButton
          key={name}
          value={name}
          className={style.option}
          disabled={!supported}
          title={supported
            ? title
            : `Your browser can not create ${label} files. This depends on the browser, so you may try another one.`}
        >
          {label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  </div>
);

// Get the first format which is supported by the browser
const getDefaultFormat = formats => formats.find(format => format.supported).name;

// The camera button, which opens a small panel with options to take a picture or record a video
// While recording, the button stops the video instead
const CaptureMenu = ({ onPicture, onRecord, onStop, takingPicture, recording }) => {
  const [anchor, setAnchor] = useState(null);
  const pictureFormats = useMemo(getPictureFormats, []);
  const videoFormats = useMemo(getVideoFormats, []);
  const [mode, setMode] = useState('picture');
  const [method, setMethod] = useState('render');
  const [pictureFormat, setPictureFormat] = useState(() => getDefaultFormat(pictureFormats));
  const [videoFormat, setVideoFormat] = useState(() => getDefaultFormat(videoFormats));
  const isPicture = mode === 'picture';

  const handleStart = () => {
    setAnchor(null);
    if (isPicture) onPicture(method, pictureFormats.find(({ name }) => name === pictureFormat));
    else onRecord(videoFormats.find(({ name }) => name === videoFormat));
  };

  return (
    <>
      <IconButton
        title={recording ? 'Stop recording and save the video' : 'Take a picture or record a video'}
        onClick={event => { recording ? onStop() : setAnchor(event.currentTarget) }}
        color={recording ? 'error' : 'default'}
        disabled={takingPicture}
        size="large"
      >
        <FontAwesomeIcon icon={recording ? faStop : faCamera} fixedWidth />
      </IconButton>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        // Only the fullscreen element is visible in fullscreen, so the panel must be inside
        container={screenfull.element || document.body}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        disableScrollLock
        // The space bar plays or pauses the trajectory, but here it must press the focused button
        onKeyDown={event => { if (event.key === ' ') event.stopPropagation() }}
      >
        <div className={style.panel}>
          <Options label="Capture" options={MODES} value={mode} onChange={setMode} />
          {isPicture && <Options label="Quality" options={METHODS} value={method} onChange={setMethod} />}
          {isPicture
            ? <Options label="Format" options={pictureFormats} value={pictureFormat} onChange={setPictureFormat} />
            : <Options label="Format" options={videoFormats} value={videoFormat} onChange={setVideoFormat} />}
          {!isPicture && videoFormat === 'gif' && (
            <div className={style.note}>GIF files have less quality and are heavier than videos.</div>
          )}
          <Button
            variant="contained"
            onClick={handleStart}
            startIcon={<FontAwesomeIcon icon={isPicture ? faCamera : faVideo} />}
          >
            {isPicture ? 'Take picture' : 'Start recording'}
          </Button>
        </div>
      </Popover>
    </>
  );
};

export default CaptureMenu;
