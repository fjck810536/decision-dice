import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const baseURL='http://127.0.0.1:4183/lab/';
export default defineConfig({
  testDir:'./tests', outputDir:'../test-results/lab',
  workers:2, reporter:'list', timeout:65000, expect:{timeout:12000},
  use:{baseURL,hasTouch:true,isMobile:true,locale:'zh-TW',viewport:{width:390,height:664},
    actionTimeout:10000, screenshot:'only-on-failure',trace:'retain-on-failure'},
  projects:[
    {name:'Chrome',use:{browserName:'chromium',channel:'chrome'}},
    {name:'WebKit',use:{browserName:'webkit'}}
  ],
  webServer:{cwd:root, command:'node tools/preview.mjs --lab --test',url:baseURL},
});
