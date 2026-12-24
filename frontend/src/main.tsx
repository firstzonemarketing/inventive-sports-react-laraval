import {Website} from './SiteLayout';
import React from 'react';import {createRoot} from 'react-dom/client';import {BrowserRouter,HashRouter} from 'react-router-dom';import {QueryClient,QueryClientProvider} from '@tanstack/react-query';import App from './App';import './style.css';
import './marketplace.css';
import './academy.css';
import {isPreview} from './api';
const Router = isPreview ? HashRouter : BrowserRouter;
const client=new QueryClient({defaultOptions:{queries:{retry:1,staleTime:30000,refetchOnWindowFocus:true,refetchInterval:query=>!isPreview&&query.queryKey[0]!=='admin'?30000:false}}});createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={client}><Router><Website><App/></Website></Router></QueryClientProvider></React.StrictMode>);
