import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import './index.css'


const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// DEBUG ONLY - trace siapa yang memanggil AbortController.abort()
// const __origAbort = AbortController.prototype.abort;
// AbortController.prototype.abort = function (...args: any[]) {
//   console.trace('[DEBUG] AbortController.abort called', args);
//   // @ts-ignore
//   return __origAbort.apply(this, args);
// };


const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
