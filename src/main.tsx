import '@fontsource-variable/geist/wght.css';
import './style.css';
import { render } from 'preact';
import { App } from './App';
import { waitForSavesOnClose } from './data/storage';

void waitForSavesOnClose();
render(<App />, document.getElementById('app')!);
