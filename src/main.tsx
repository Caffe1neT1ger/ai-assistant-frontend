import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import { antdTheme } from '@/theme/antd';
import App from './App';
import '@/styles/global.css';

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <ConfigProvider theme={antdTheme} locale={ruRU}>
        <App />
      </ConfigProvider>
    </React.StrictMode>
  );
}
