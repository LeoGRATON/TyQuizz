import {defineConfig} from 'vite';
export default defineConfig({
 server:{proxy:{'/api':'http://127.0.0.1:3100'}},
 // Domaines du tunnel ngrok (voir scripts/online.mjs) : Vite 6 refuse sinon les hôtes inconnus.
 preview:{allowedHosts:['.ngrok-free.app','.ngrok-free.dev','.ngrok.app']},
});
