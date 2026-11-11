import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
// Synthetic browser regression for TC-FR-018-WEB-06. Run against the SPA dev server.
const out=process.argv[2];
if (!out) throw new Error('Pass an evidence output directory');
mkdirSync(out, {recursive:true});
const base=process.argv[3] ?? 'http://127.0.0.1:5174';
const T='2026-10-17T03:00:00.000Z';
const ID='00000000-0000-4000-8000-000000000001';
const code='INSP-OUT-TEN-DEMO-04';
const bill='FINAL-CYC-SMP-2026-09-TEN-DEMO-04';
const report='DR-INSP-OUT-TEN-DEMO-04-CABINET-01';
const inspection={inspectionCode:code,tenancyCode:'TEN-DEMO-04',kind:'move_out',status:'performed',requestedAt:T,performedAt:T,performedBy:ID,createdAt:T};
const charge={inspectionCode:code,tenancyCode:'TEN-DEMO-04',reportCodes:[report],amountCentavos:275000,currency:'PHP',classificationSnapshot:'tenant_caused',verifiedBy:ID,verifiedAt:T,evidenceRefs:[],state:'billed',billNumber:bill,createdAt:T};
const me={user:{id:ID,email:'synthetic@example.test',role:'admin',status:'active',tenantCode:null,createdAt:T},propertyScope:{kind:'all'},csrfToken:'synthetic-browser-csrf'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH ?? '/usr/bin/chromium',headless:true});
const results=[];
try {
for (const width of [375,1024,1280]) {
 const page=await browser.newPage({viewport:{width,height:900}});
 await page.route('**/v1/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  const body=path==='/v1/auth/me'?me:path===`/v1/inspections/${code}`?inspection:path.endsWith('/verified-charge')?charge:{items:path==='/v1/inspections'?[inspection]:[],page:1,limit:100,total:path==='/v1/inspections'?1:0};
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});
 });
 await page.goto(`${base}/inspections/${code}`);
 const link=page.getByRole('link',{name:bill,exact:true});
 await link.waitFor();
 const result=await page.evaluate(({bill,report})=>{
  const link=[...document.querySelectorAll('a')].find(n=>n.textContent===bill);
  const item=[...document.querySelectorAll('li')].find(n=>n.textContent===report);
  const bounds=n=>({left:n.getBoundingClientRect().left,right:n.getBoundingClientRect().right,breaks:n.querySelectorAll('wbr').length});
  return {viewport:innerWidth,document:document.documentElement.scrollWidth,bill:bounds(link),report:bounds(item)};
 },{bill,report});
 if(result.document>width || result.bill.right>width || result.report.right>width) throw new Error(JSON.stringify(result));
 results.push(result);
 await page.screenshot({path:`${out}/inspection-${width}.png`,fullPage:true});
 await page.close();
}
writeFileSync(`${out}/browser.json`,JSON.stringify({fixture:'Synthetic API responses, no database',results},null,2)+'\n');
console.log(JSON.stringify(results));
} finally {await browser.close();}
