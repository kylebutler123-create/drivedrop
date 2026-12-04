'use client';

import {useState} from 'react';
import EvidenceUpload from '@/components/EvidenceUpload';
import styles from './phone-checks.module.css';

export default function BookingPhotoCheck({bookingId,photoUrl,canUpload,hasPhoto}:{
  bookingId:string;photoUrl:string;canUpload:boolean;hasPhoto:boolean;
}) {
  const [available,setAvailable] = useState(hasPhoto);
  const [uploaded,setUploaded] = useState(false);
  const [showPhoto,setShowPhoto] = useState(false);
  const [readFailed,setReadFailed] = useState(false);
  return <div className={styles.checks}><section>
    <h2>Booking photo</h2>
    <p>{canUpload ? 'Upload a picture of an everyday object to the fictional active-a booking. Each new photo replaces the previous one.' :
      'The collection photo for your fictional active-a booking appears here after Transporter A uploads it.'}</p>
    {canUpload && <EvidenceUpload bookingId={bookingId} type="COLLECTION" onUploaded={() => {
      setAvailable(true);
      setUploaded(true);
      setShowPhoto(false);
      setReadFailed(false);
    }}/>}
    {uploaded && <p role="status" className={styles.result}>Collection photo saved to the test booking.</p>}
    {available && !showPhoto && <button className={styles.locationButton} type="button" onClick={() => {
      setShowPhoto(true);
      setReadFailed(false);
    }}>Open saved collection photo</button>}
    {showPhoto && <img className={styles.bookingPhoto} src={photoUrl} alt="Saved collection photo for the test booking"
      onError={() => {setReadFailed(true);setShowPhoto(false);}}/>}
    {readFailed && <p role="status">Couldn’t load the saved photo. Tap to try again.</p>}
  </section></div>;
}
