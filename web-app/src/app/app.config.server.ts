import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering } from '@angular/ssr'; // ✅ Import both from @angular/ssr
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    // ✅ Pass the routing architecture as a feature configuration here
    provideServerRendering() 
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);