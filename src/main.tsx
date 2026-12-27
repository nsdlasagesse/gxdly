/** Entry point: styles, app, storage protection, offline cache. */
import { render } from 'preact';
import { App } from './app';
import './styles/base.css';
import './styles/parts.css';
import './styles/screens.css';
import './styles/motion.css';

render(<App />, document.getElementById('app')!);

// Asks the phone not to clear our data when space runs low.
void navigator.storage?.persist?.();
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register('./sw.js').catch(() => { /* the app still works online */ });
}
