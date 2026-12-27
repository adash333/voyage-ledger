import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const en of [false,true]){
 test('Company restore and backup '+(en?'EN':'JA'),async({page})=>{
  await page.goto('/trade/company/'+(en?'en/':''));
  await page.click('#setupHard');
  const download=async()=>{
   const pending=page.waitForEvent('download');
   await page.click('#exportBtn');
   return JSON.parse(readFileSync(await (await pending).path(),'utf8'));
  };
  const first=await download();
  const file={name:'company.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(first))};
  const upload=()=>page.locator('#importFile').setInputFiles(file);
  const read=()=>page.evaluate(()=>localStorage.getItem('voyage-company-v1'));
  await page.fill('#qty','2');
  await page.click('#checkTrade');
  await page.click('#tradePreview #accept');
  const before=await read(),second=await download();
  const oldMessage=await page.textContent('#message');
  let message='';
  page.once('dialog',async d=>{message=d.message();await d.dismiss();});
  await upload();
  await expect.poll(()=>message).toContain(en?'Equity':'純資産');
  for(const label of [en?'Cash':'現金',en?'Serious CEO':'本気','500','300',en?'Voyage 1':'第1航海'])expect(message).toContain(label);
  expect(await read()).toBe(before);
  page.on('dialog',d=>d.accept());
  await upload();
  const loaded=en?'Loaded':'読み込みました';
  await expect(page.locator('#saveMessage')).toContainText(loaded);
  await expect(page.locator('#message')).not.toHaveText(oldMessage);
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
  expect((await download()).state).toEqual(first.state);
  await page.reload();
  await page.click('#restoreBackup');
  await expect(page.locator('#saveMessage')).toContainText(loaded);
  expect((await download()).state).toEqual(second.state);
  const saved=await read();
  await page.evaluate(()=>{
   const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key==='voyage-company-v1')throw new DOMException('Full','QuotaExceededError');
    return write.call(this,key,value);
   };
  });
  await upload();
  await expect(page.locator('#saveMessage')).toContainText(en?'unchanged':'変わっていません');
  expect(await read()).toBe(saved);
  expect((await download()).state).toEqual(second.state);
  await page.reload();
  await page.click('#restoreBackup');
  expect((await download()).state).toEqual(first.state);
  await page.click('#checkSail');
  await page.click('#sailPreview #accept');
  await page.reload();
  expect((await download()).state.stop).toBe(1);
  await page.locator('a[href*="changelog"]').click();
  await expect(page.locator('time').first()).toHaveAttribute('datetime','2026-12-27');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
