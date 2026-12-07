import {headers} from 'next/headers';
import styles from './AppDownloadBanner.module.css';

const appleId = 6842228159;
const bundleId = 'uk.co.moveamotor.app';
const appleUrl = `https://apps.apple.com/gb/app/id${appleId}`;
const playUrl = `https://play.google.com/store/apps/details?id=${bundleId}`;

async function isOnUkAppStore() {
  try {
    const response = await fetch(`https://itunes.apple.com/lookup?country=gb&id=${appleId}`, {
      next: {revalidate: 3600},
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return false;
    const {results} = await response.json();
    return Array.isArray(results) && results.some(app =>
      app?.trackId === appleId && app.bundleId === bundleId && app.wrapperType === 'software'
    );
  } catch {
    return false;
  }
}

export default async function AppDownloadBanner() {
  const userAgent = (await headers()).get('user-agent') ?? '';
  if (/MoveAMotor\//i.test(userAgent)) return null;

  const android = /Android/i.test(userAgent);
  const ios = /iPhone|iPad|iPod|Macintosh.*Mobile\//i.test(userAgent);
  const apple = !android && await isOnUkAppStore();
  // Enable after Google Play production is available in the UK. Closed testing uses a different audience.
  const play = !ios && process.env.MOVEAMOTOR_GOOGLE_PLAY_PUBLIC === 'true';
  if (!apple && !play) return null;

  return (
    <aside className={styles.banner} aria-label="Get the MoveAMotor app">
      <div className={styles.inner}>
        <strong>Get the MoveAMotor app</strong>
        <div className={styles.links}>
          {apple && <a href={appleUrl}>Download for iPhone</a>}
          {play && <a href={playUrl}>Download for Android</a>}
        </div>
      </div>
    </aside>
  );
}
