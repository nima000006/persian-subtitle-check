import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'tests',testMatch:'*.spec.ts',workers:1,use:{
   browserName:'chromium',
   launchOptions:{executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,args:['--no-sandbox']},
 },
});
