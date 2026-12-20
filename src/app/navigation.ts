export type AppPage='home'|'projects'|'engines'|'workspace'|'library'|'settings'
export const workflowKeys=['overview','quality','dataset','explorer','features','preprocessing','preparation','vocabulary','training','count','evaluation','comparison','errors','residuals','visualization','profiles','playground','inference','saved','ml','benchmark'] as const
export interface AppRoute{page:AppPage;step?:string}
export function parseRoute(hash:string):AppRoute{
  const [page,step]=hash.replace(/^#\/?/,'').split('/')
  if(!['home','projects','engines','workspace','library','settings'].includes(page))return {page:'home'}
  return {page:page as AppPage,...(page==='workspace'&&workflowKeys.some(key=>key===step)?{step}:{})}
}
export function routeHash(route:AppRoute){return `#/${route.page}${route.page==='workspace'&&route.step?'/'+route.step:''}`}
export function navigateTo(route:AppRoute){const hash=routeHash(route);if(location.hash!==hash)location.hash=hash}
