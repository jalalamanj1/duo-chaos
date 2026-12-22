import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';

class EB extends Component<{ children: ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(err: unknown) { return { err: String((err as any)?.stack || err) }; }
  render() {
    if (this.state.err) return <pre style={{ whiteSpace: 'pre-wrap', padding: 16, color: '#fff', background: '#1a1030', font: '14px/1.5 monospace', minHeight: '100vh' }} dir="ltr">{this.state.err}</pre>;
    return this.props.children;
  }
}

window.addEventListener('error', (e) => {
  const el = document.getElementById('root');
  if (el && el.childElementCount === 0) {
    el.innerHTML = `<pre style="white-space:pre-wrap;padding:16px;color:#fff;background:#1a1030;font:14px/1.5 monospace" dir="ltr">${String(e.error?.stack || e.message)}</pre>`;
  }
});

createRoot(document.getElementById('root')!).render(<EB><App /></EB>);
