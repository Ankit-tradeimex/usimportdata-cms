import type { Metadata } from 'next';
import DeviceCheck from './DeviceCheck';

export const metadata: Metadata = {
  title: 'Securing your session | USImportdata CMS',
};

// right after login (and whenever the proof has run out) the browser proves it holds its key here
export default function DevicePage() {
  return <DeviceCheck />;
}
