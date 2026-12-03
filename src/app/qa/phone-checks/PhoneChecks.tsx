'use client';

import {useState} from 'react';
import styles from './phone-checks.module.css';

function PhotoCheck({camera = false}: {camera?: boolean}) {
  const [result, setResult] = useState('');
  const label = camera ? 'Take a photo' : 'Choose a photo';

  return <section>
    <h2>{camera ? 'Camera' : 'Photo library'}</h2>
    <p>{camera ? 'Take a test picture of any object, then accept the photo to return here.' : 'Select a test picture from your photo library and return here.'}</p>
    <label className={styles.photoButton}>
      {label}
      <input type="file" aria-label={label}
        accept={camera ? 'image/*' : 'image/jpeg,image/png,image/webp'}
        capture={camera ? 'environment' : undefined}
        onClick={() => setResult('')}
        ref={input => {
          if (!input) return;
          const cancelled = () => setResult('Cancelled. You can try again.');
          input.addEventListener('cancel', cancelled);
          return () => input.removeEventListener('cancel', cancelled);
        }}
        onChange={event => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          const received = Boolean(file && file.size > 0 && (!file.type || file.type.startsWith('image/')));
          input.value = '';
          setResult(received ? 'Photo received on this phone.' : 'No usable photo returned. Try again.');
        }}
      />
    </label>
    <p className={styles.result} role="status">{result}</p>
  </section>;
}

export default function PhoneChecks() {
  const [location, setLocation] = useState('');
  const [locating, setLocating] = useState(false);

  function checkLocation() {
    if (!navigator.geolocation) {
      setLocation('Location is unavailable on this device.');
      return;
    }
    setLocating(true);
    setLocation('Waiting for location…');
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocating(false);
        setLocation('Location received on this phone.');
      },
      error => {
        setLocating(false);
        setLocation(error.code === 1 ? 'Location access was denied. You can allow it in your device settings and try again.'
          : error.code === 3 ? 'Location timed out. Try again.' : 'Location is unavailable. Check your device settings and try again.');
      },
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 0},
    );
  }

  return <div className={styles.checks}>
    <PhotoCheck/>
    <PhotoCheck camera/>
    <section>
      <h2>Location</h2>
      <p>Request your location once, as you would for proof of delivery.</p>
      <button className={styles.locationButton} type="button" disabled={locating} onClick={checkLocation}>Check location</button>
      <p className={styles.result} role="status">{location}</p>
    </section>
  </div>;
}
