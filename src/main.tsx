import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

import {boot} from './engine/desktop';

const root=document.getElementById('root')!;
boot().then(()=>ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)).catch(e=>{
  root.style.cssText='color:#f4d293;background:#16141a;padding:10vh 8vw;user-select:text';
  root.textContent='本地存档初始化失败，未写入新数据。 '+String(e);
});
