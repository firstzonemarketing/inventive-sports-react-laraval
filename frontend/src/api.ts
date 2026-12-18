import axios from 'axios';
import {useQuery} from '@tanstack/react-query';
import type {Settings} from './data';
declare global {
  interface Window { inventivePreviewAssets?: Record<string, string>; inventivePreviewData?: Record<string, {data: unknown; meta?: unknown}> }
}
export const isPreview = !!window.inventivePreviewAssets;

export const api=axios.create({baseURL:import.meta.env.VITE_API_BASE_URL||'http://localhost:8000/api',withCredentials:true,withXSRFToken:true,headers:{Accept:'application/json'}});
if (isPreview) {
  api.interceptors.request.use(config => {
    const path = config.url === '/events' && config.params?.period === 'past' ? '/events?period=past' : config.url;
    const payload = config.method === 'get' ? window.inventivePreviewData?.[path ?? ''] : undefined;
    if (!payload) throw new Error('This operation requires the connected website.');
    config.adapter = async () => ({data: payload, status: 200, statusText: 'OK', headers: {}, config});
    return config;
  });
}
export async function get<T>(path:string):Promise<T>{return (await api.get(path)).data.data;}
export function useShopEnabled() {
  const settings = useQuery({queryKey: ['settings'], queryFn: () => get<Settings>('/settings'), enabled: !isPreview});
  return !isPreview && settings.data?.shop_enabled === true;
}
export function useSchoolProgrammesEnabled() {
  const settings = useQuery({queryKey: ['settings'], queryFn: () => get<Settings>('/settings'), enabled: !isPreview});
  return !isPreview && settings.data?.school_programmes_enabled === true;
}
export async function csrf(){await api.get('/sanctum/csrf-cookie',{baseURL:(api.defaults.baseURL||'').replace(/\/api\/?$/,'')});}
export function message(e:unknown){if(axios.isAxiosError(e)){return Object.values(e.response?.data?.errors||{}).flat().join(' ')||e.response?.data?.message||'Could not reach the server. Please try again.';}return 'Something went wrong. Please try again.';}
export const asset=(url?:string)=>window.inventivePreviewAssets?.[url || ''] ?? (url?.startsWith('/storage/')?(api.defaults.baseURL||'').replace(/\/api\/?$/,'')+url:url);
