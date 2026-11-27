import {redirect} from 'next/navigation';
// Preserve the legacy entry point; support is managed by the host platform.
export default function ContactRedirect(){redirect('/contact');}
