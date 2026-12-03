import {Redirect} from 'expo-router';

// Old build-one screen links return to the website's session-aware launch page.
export default function NotFound() {return <Redirect href="/"/>;}
