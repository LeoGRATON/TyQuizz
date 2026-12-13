import {defineConfig} from 'vite';
export default defineConfig({
 server:{proxy:{'/api':'http://127.0.0.1:3100'}},
 // Domaines du tunnel ngrok (voir scripts/online.mjs) et domaine public du serveur
 // (PUBLIC_HOST, ou COOLIFY_FQDN fourni par Coolify) : Vite 6 refuse sinon les hôtes inconnus.
 preview:{allowedHosts:['.ngrok-free.app','.ngrok-free.dev','.ngrok.app',...publicHosts()]},
});

function publicHosts(){
 return [process.env.PUBLIC_HOST,process.env.COOLIFY_FQDN].join(',').split(',')
  .map(host=>host.trim().replace(/^https?:\/\//,'').replace(/[:/].*$/,''))
  .filter(Boolean);
}
