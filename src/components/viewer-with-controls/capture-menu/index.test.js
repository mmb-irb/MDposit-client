import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('screenfull', () => ({ default: { element: null } }));
vi.mock('../../../utils/viewer-capture', () => ({
  getPictureFormats: () => [
    { name: 'png', label: 'PNG', supported: true },
    { name: 'jpg', label: 'JPEG', supported: true },
  ],
  getVideoFormats: () => [
    { name: 'mp4', label: 'MP4', supported: false },
    { name: 'webm', label: 'WebM', supported: true },
  ],
}));

const CaptureMenu = (await import('.')).default;

const renderMenu = props => {
  const callbacks = { onPicture: vi.fn(), onRecord: vi.fn(), onStop: vi.fn() };
  render(<CaptureMenu {...callbacks} {...props} />);
  return callbacks;
};
const open = () => fireEvent.click(screen.getByTitle('Take a picture or record a video'));

describe('<CaptureMenu />', () => {
  it('takes a PNG picture rendered by the viewer by default', () => {
    const { onPicture } = renderMenu();
    open();
    fireEvent.click(screen.getByText('Take picture'));
    expect(onPicture).toHaveBeenCalledWith('render', expect.objectContaining({ name: 'png' }));
  });

  it('takes a quick picture in another format', () => {
    const { onPicture } = renderMenu();
    open();
    fireEvent.click(screen.getByText('Quick'));
    fireEvent.click(screen.getByText('JPEG'));
    fireEvent.click(screen.getByText('Take picture'));
    expect(onPicture).toHaveBeenCalledWith('screen', expect.objectContaining({ name: 'jpg' }));
  });

  it('disables the formats the browser can not record, tells why and picks another one', () => {
    const { onRecord } = renderMenu();
    open();
    fireEvent.click(screen.getByText('Video'));
    expect(screen.getByText('MP4')).toBeDisabled();
    expect(screen.getByText('MP4').title).toMatch(/depends on the browser/);
    fireEvent.click(screen.getByText('Start recording'));
    expect(onRecord).toHaveBeenCalledWith(expect.objectContaining({ name: 'webm' }));
  });

  it('stops the video with the same button', () => {
    const { onStop } = renderMenu({ recording: true });
    fireEvent.click(screen.getByTitle('Stop recording and save the video'));
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});
