import React from 'react';
import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './style.css';
import App from './App.jsx';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    this.setState({ componentStack: info?.componentStack || '' });
    console.error('Study Drive render error:', error, info);
  }
  render() {
    if (this.state.error) {
      return <main style={{fontFamily:'sans-serif',padding:'28px',color:'#24384a',lineHeight:1.7}}>
        <h1>アプリの起動中にエラーが発生しました</h1>
        <p>原因を確認するため、次のエラー内容を開発側に送ってね。</p>
        <h2>エラーの内容</h2>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f1f4f6',padding:'14px',borderRadius:'8px'}}>{String(this.state.error?.name || 'Error')}: {String(this.state.error?.message || this.state.error)}</pre>
        <h2>発生場所の情報</h2>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f1f4f6',padding:'14px',borderRadius:'8px'}}>{String(this.state.error?.stack || 'スタック情報なし')}</pre>
        <h2>画面構成の情報</h2>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f1f4f6',padding:'14px',borderRadius:'8px'}}>{String(this.state.componentStack || '情報なし')}</pre>
        <button onClick={() => location.reload()} style={{padding:'12px 18px'}}>再読み込み</button>
      </main>;
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
window.addEventListener('error', (event) => {
  console.error('Study Drive window error:', event.error || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('Study Drive promise error:', event.reason);
});
createRoot(rootElement).render(
  <AppErrorBoundary><App /></AppErrorBoundary>
);
