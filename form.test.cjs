// Run with Node.js 18+ and Playwright. Optionally pass the deployed URL.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = process.argv[2] || pathToFileURL(__dirname + '/index.html').href;

async function check(browser, width, height, hasTouch) {
  const page = await browser.newPage({viewport:{width,height},hasTouch,locale:'ru-RU'});
  page.setDefaultTimeout(3500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  const click = id => page.locator('[data-act="'+id+'"]').first().click();
  const tab = () => page.locator('.ft-app').getAttribute('data-tab');
  const calculate = page.locator('form .cta');
  const attempted = () => page.locator('form.attempted').count();
  const marked = el => el.evaluate(input => getComputedStyle(input).backgroundColor !== 'rgba(0, 0, 0, 0)');
  async function warning(id, pattern) {
    const input = page.locator('#'+id);
    const message = page.locator('#error-'+id);
    assert.ok(await message.isVisible(), 'Missing visible warning for '+id);
    assert.equal(await input.getAttribute('aria-describedby'), 'error-'+id);
    assert.match(await message.innerText(), pattern);
  }
  await page.evaluate(() => {
    window.invalidFields = [];
    document.addEventListener('invalid', e => window.invalidFields.push(e.target.id), true);
  });
  async function enter(id, value, valid, key='Enter') {
    const input = page.locator('#'+id);
    await input.fill(value);
    await page.evaluate(() => { window.invalidFields = []; });
    await input.press(key);
    const label = id+'='+value+' '+key;
    assert.equal(await tab(), '0', label);
    assert.equal(await input.inputValue(), value, label);
    assert.equal(await input.evaluate(el => el.validity.valid), valid, label);
    assert.deepEqual(await page.evaluate(() => window.invalidFields), valid ? [] : [id], label);
    assert.equal(await input.evaluate(el => document.activeElement === el), !valid, label);
    assert.equal(await marked(input), !valid, label);
    assert.equal(await attempted(), 0, label);
    if (valid) assert.equal(await page.locator('#error-'+id).isVisible(),false,label);
    else {
      const [min,max] = await input.evaluate(el => [el.min,el.max]);
      await warning(id, new RegExp('от '+min.replace('.',',')+' до '+max.replace('.',',')));
    }
  }

  // A single edit must not flag the rest of a partially filled form.
  await page.fill('#weight','24');
  await warning('weight', /Текущий вес.*от 25 до 350 кг/);
  await enter('weight','24',false);
  await enter('weight','25',true);
  await enter('age','19',false);
  await warning('age', /Возраст.*от 20 до 100 лет/);
  await enter('age','20',true);
  await enter('age','',false);
  await enter('age','20.5',false);
  await warning('age', /целое число/);
  await enter('age','100',true);
  await page.locator('#waist').fill('221');
  await page.locator('#waist').press('Tab');
  assert.ok(await marked(page.locator('#waist')));
  await warning('waist', /Талия.*от 35 до 220 см/);
  await calculate.click();
  assert.equal(await tab(),'0');
  assert.equal(await attempted(),1);
  await warning('height', /Рост.*от 100 до 250 см/);

  await click('preset');
  await page.locator('[data-card="0-1"]').click();
  for (const id of ['weight','age','height','chest','waist','hips','neck','abdomen','wrist','bodyfat']) {
    const [min,max] = await page.locator('#'+id).evaluate(e => [Number(e.min),Number(e.max)]);
    await enter(id,String(max+1),false,'NumpadEnter');
    await enter(id,String(max),true,'NumpadEnter');
    await enter(id,String(min-1),false);
    await enter(id,String(min),true);
  }
  await enter('bodyfat','',true);
  await enter('weight','107.11',false);
  await warning('weight', /знак после запятой/);
  await enter('weight','107.1',true);
  await enter('bodyfat','22',true);
  await calculate.press('Enter');
  assert.equal(await tab(),'1');
  await click(0);
  assert.equal(await page.inputValue('#weight'),'107.1');
  assert.equal(await page.inputValue('#bodyfat'),'22');
  await click('settings'); await click('units1'); await click('settings');
  await enter('feet','9',false);
  await enter('feet','5',true);
  await enter('inches','12',false);
  await enter('inches','0',true);
  // Valid parts can still make an invalid combined height.
  await page.fill('#feet','3');
  await page.press('#feet','Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id),'inches');
  assert.ok(await marked(page.locator('#inches')));
  await warning('inches', /3′ 3,4″.*8′ 2,4″/);
  assert.equal(await attempted(),0);
  await enter('inches','3.4',true);
  await click(0);
  const extra = page.locator('[data-card="0-1"]');
  if (await extra.getAttribute('aria-expanded') === 'false') await extra.click();
  await page.fill('#bodyfat','71');
  await extra.click();
  await calculate.click();
  assert.equal(await tab(),'0');
  assert.equal(await extra.getAttribute('aria-expanded'),'true');
  assert.ok(await marked(page.locator('#bodyfat')));
  await warning('bodyfat', /от 2 до 70 %/);
  await page.fill('#bodyfat','22');
  await calculate.click();
  assert.equal(await tab(),'1');
  await click(0);
  await click('settings'); await click('lang1'); await click('settings');
  await page.fill('#weight','20');
  await page.locator('.entryTitle').click();
  await warning('weight', /Current weight.*55\.1.*771\.6 lb/);
  await page.fill('#weight','160');
  assert.equal(await page.locator('#error-weight').isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS',width,height,url);
}

(async () => {
  const browser = await chromium.launch({channel:process.env.FFS_BROWSER});
  try {
    for (const viewport of [[1440,900,false],[820,1180,true],[390,844,true]]) {
      await check(browser,...viewport);
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
