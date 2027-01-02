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
  const marked = el => el.evaluate(input => {
    const css=getComputedStyle(input);
    const color=getComputedStyle(document.querySelector('.ft-app')).getPropertyValue('--error');
    const swatch=document.createElement('span');
    swatch.style.color=color;
    input.form.append(swatch);
    const red=getComputedStyle(swatch).color;
    swatch.remove();
    return (css.outlineWidth==='1px' && css.outlineColor===red) ||
           (css.borderTopWidth==='1px' && css.borderTopColor===red);
  });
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
    const previous = await input.inputValue();
    await input.fill(value);
    const premature = await page.locator('#error-'+id).isVisible();
    await page.evaluate(() => { window.invalidFields = []; });
    await input.press(key);
    const label = id+'='+value+' '+key;
    assert.equal(await tab(), '0', label);
    assert.equal(await input.inputValue(), valid ? value : previous, label);
    assert.equal(premature,false,'Wait for confirmation: '+id);
    assert.equal(await input.evaluate(el => el.validity.valid), valid, label);
    assert.deepEqual(await page.evaluate(() => window.invalidFields), valid ? [] : [id], label);
    assert.equal(await input.evaluate(el => document.activeElement === el), !valid, label);
    assert.equal(await marked(input), !valid, label);
    assert.equal(await attempted(), 0, label);
    if (valid) assert.equal(await page.locator('#error-'+id).isVisible(),false,label);
    else {
      const [min,max] = await input.evaluate(el => [el.min,el.max]);
      await warning(id, new RegExp('от '+min.replace('.',',')+' до '+max.replace('.',',')));
      const box=await page.locator('#error-'+id).boundingBox();
      assert.ok(box.x>=0 && box.x+box.width<=width && box.width<=300, label);
    }
  }

  async function emptyForm(){
    assert.equal(await tab(),'0');
    assert.equal(await attempted(),0);
    assert.equal(await page.locator('#sex').getAttribute('aria-pressed'),'false');
    assert.equal(await page.locator('form input,form select').evaluateAll(els=>els.every(e=>e.value==='')),true);
    assert.equal(await page.locator('form input').evaluateAll(els=>els.every(e=>!!e.placeholder)),true);
    const en=await page.getAttribute('html','lang')==='en';
    const imperial=await page.locator('#feet').count()>0;
    const examples=await page.locator('form input').evaluateAll(nodes=>Object.fromEntries(nodes.map(e=>[e.id,e.placeholder])));
    const decimal=n=>en?n:n.replace('.',',');
    assert.equal(examples.weight,decimal(imperial?'144.4':'65.5'));
    assert.equal(examples.wrist,decimal(imperial?'6.4':'16.2'));
    for (const [id,text] of Object.entries(examples)) {
      if(!['weight','wrist','bodyfat'].includes(id))assert.match(text,/^\d+$/,id);
    }
    assert.equal(await page.locator('form [aria-invalid=true],form .reveal.on').count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('ffs.data')),null);
  }
  await emptyForm();
  assert.equal(await page.locator('.clearData').innerText(),'Очистить');
  await click('settings');
  const titleGap=await page.locator('.choices h2').evaluate(el=>
    el.nextElementSibling.getBoundingClientRect().top-el.getBoundingClientRect().bottom);
  assert.ok(Math.abs(titleGap-(width<760 && height<=800 ? 54 : 57))<1,'Settings gap '+titleGap);
  await click('settings');
  const labelSizes=await page.locator('.basics>*>span,.measure .caption,.picker>span')
    .evaluateAll(els=>els.map(el=>getComputedStyle(el).fontSize));
  assert.equal(labelSizes.length,11);
  assert.equal(new Set(labelSizes).size,1,'Data label sizes '+labelSizes);
  // Roles share the whole type style, including controls with browser defaults.
  async function sameType(selector,count) {
    const styles=await page.locator(selector).evaluateAll(nodes=>nodes.map(node=>{
      const s=getComputedStyle(node);
      return [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing].join(' ');
    }));
    assert.equal(styles.length,count,selector);
    assert.equal(new Set(styles).size,1,selector+' — '+[...new Set(styles)].join(' / '));
  }
  await page.evaluate(()=>document.fonts.ready);
  await sameType('form .switch>span:first-child',2);
  const labels='.weightCaption,.basics>*>span,.measure .caption,.surface .line>span';
  const parameters='.weightInput small,.basics b,.basics input,.measure input,.suffix,form select,#bodyfat';
  await sameType(labels,13);
  await sameType(parameters,19);
  for(const [selector,size,weight] of [['.weightCaption',15,400],['#age',19,700]]){
    const type=await page.locator(selector).evaluate(el=>[getComputedStyle(el).fontSize,getComputedStyle(el).fontWeight]);
    assert.deepEqual(type,[size+'px',String(weight)]);
  }
  await sameType('.clearData,form .cta',2);
  await sameType('.dock button',6);
  const frame=await page.locator('.ft-app').boundingBox();
  const wide=width>height||!hasTouch||width>=1100;
  assert.equal(frame.width,wide?Math.min(800,width):width);
  assert.ok(Math.abs(frame.x-(width-frame.width)/2)<1);
  // A padded value must never survive typing or a paste-like replacement.
  const weight=page.locator('#weight');
  await weight.pressSequentially('0000000000');
  assert.equal(await weight.inputValue(),'','Leading zeroes must not appear');
  await weight.pressSequentially('105.5');
  await weight.press('Enter');
  assert.equal(await weight.inputValue(),'105.5');
  await weight.fill('000099');
  assert.doesNotMatch(await weight.inputValue(),/^0/);
  await click('clear');
  await emptyForm();
  assert.equal(await page.getAttribute('#bodyfat','placeholder'),'если знаете');
  for(const id of ['weight','wrist']){
    const input=page.locator('#'+id);
    const example=await input.getAttribute('placeholder');
    await input.pressSequentially(example);
    await input.press('Enter');
    assert.equal(await input.inputValue(),example.replace(',','.'));
  }
  await click('clear');
  await emptyForm();
  await calculate.click();
  assert.equal(await tab(),'0');
  assert.equal(await page.locator('form [aria-invalid=true]').count(),11);
  await warning('weight',/25.*350/);
  await click('clear');
  await emptyForm();
  // A single edit must not flag the rest of a partially filled form.
  await enter('weight','24',false);
  await warning('weight', /Текущий вес.*от 25 до 350 кг/);
  assert.equal(await page.inputValue('#weight'),'');
  await enter('weight','25',true);
  await enter('weight','999',false);
  await warning('weight', /от 25 до 350 кг/);
  assert.equal(await page.inputValue('#weight'),'25');
  await enter('weight','25',true);
  await enter('age','19',false);
  await warning('age', /Возраст.*от 20 до 100 лет/);
  await sameType('.footnotes p,.activityHint,#error-age',6);
  await enter('age','20',true);
  await enter('age','',false);
  await enter('age','20.5',false);
  await warning('age', /целое число/);
  await enter('age','100',true);
  await page.locator('#waist').fill('221');
  await page.locator('#waist').press('Tab');
  assert.equal(await page.inputValue('#waist'),'');
  assert.ok(await marked(page.locator('#waist')));
  await warning('waist', /Талия.*от 35 до 220 см/);
  await calculate.click();
  assert.equal(await tab(),'0');
  assert.equal(await attempted(),1);
  await page.focus('#height');
  await warning('height', /Рост.*от 100 до 250 см/);

  await click('preset');
  // Compare the entire app to the shared reference styles on Data.
  const typeSamples=selectors=>page.evaluate(selectors=>selectors.flatMap((selector,index)=>
    [...document.querySelectorAll(selector)].map(node=>{
      const s=getComputedStyle(node);
      return [index, [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing].join(' ')];
    })),selectors);
  const reference=await typeSamples(['#weight','form .entry + .surface .switch','#age','.weightCaption','.cta','.footnotes p:first-child','.dock button:first-child','.pageTitle']);
  assert.equal(reference.length,8);
  // Original palette in the order Data, Shape, Assessment, Composition, Nutrition, Summary.
  const tints=['#ceefde','#d5eaf8','#dfe6ee','#e3edcc','#f2dfef','#c9edeb'];
  const titles=['Данные','Форма тела','Оценка тела','Состав Тела','КБЖУ','Итог'];
  const captions=['Текущий вес','Индекс Гранта','Индекс WHtR','Процент Жира','Суточная калорийность','Ваш нормальный вес'];
  for(const section of [0,1,2,3,4,5,'settings']){
    await click(section);
    assert.equal(await page.locator('[data-act="preset"]').count(),section===0?1:0);
    assert.equal(await page.locator('.logo,.hero .eyebrow').count(),0);
    if(section!=='settings'){
      assert.equal(await page.locator('.pageTitle').innerText(),titles[section]);
      assert.equal(await page.locator('.top .tabIcon svg').count(),1);
      if(section!==0)assert.equal(await page.locator('.hero button,.hero .reveal,.hero .indicator').count(),0);
      if(section!==5)assert.ok(await page.locator('.main > .cta').evaluate(button=>{
        const main=button.parentElement;
        const top=button.offsetParent===main?0:main.offsetTop;
        const bottom=top+main.offsetHeight-parseFloat(getComputedStyle(main).paddingBottom);
        return Math.abs(bottom-button.offsetTop-button.offsetHeight)<2;
      }),'Next button stays at the bottom of tab '+section);
      if(section===1||section===2)assert.equal(await page.locator('.hero .big small').count(),0);
      assert.ok(await page.locator('.main>.surface').evaluateAll(cards=>cards.every(card=>getComputedStyle(card).flexGrow==='0')));
      if(section===3){
        assert.equal(await page.locator('.hero + .fatTable + .bodyAnalysis').count(),1);
        assert.deepEqual(await page.locator('.surface .switch').allTextContents(),['Таблица % жира','Анализ состава тела']);
        assert.match(await page.locator('.bodyAnalysis .short').innerText(),/Текущий вес\s*109\s*кг/);
        assert.equal(await page.locator('.hero .big').textContent(),'28%');
        assert.equal(await page.locator('.bodyAnalysis .inside').evaluate(node=>node.firstChild.data),'28%');
        assert.deepEqual(await page.locator('.fatTable .reference .line span').allTextContents(),
          ['Минимум','Атлеты','Фитнес','Норма','Избыточный вес','Ожирение']);
        assert.equal(await page.locator('.fatTable .match b').innerText(),'28%+');
        assert.deepEqual(await page.locator('.fatTable .reference b').allTextContents(),
          ['2–5%','6–13%','14–17%','18–21%','22–27%','28%+']);
        const analysis=page.locator('.bodyAnalysis');
        await analysis.locator('.switch').click();
        assert.equal(await analysis.locator('.reveal.on p').count(),3);
        assert.equal(await analysis.locator('.reveal p:last-child > strong').innerText(),'Главное - удерживать свою жировую массу в пределах здоровой нормы!');
        await analysis.locator('.switch').click();
      }
      assert.equal((await page.locator('.hero .leadCaption').allTextContents()).join(''),captions[section]);
      const layout=await page.evaluate(()=>{
        const css=selector=>getComputedStyle(document.querySelector(selector));
        return [parseFloat(css('.pageTitle').fontSize),parseFloat(css('.surface .switch').fontSize),
          document.querySelector('.lead').offsetHeight];
      });
      assert.equal(layout[0],layout[1]*1.25);
      assert.ok(Math.abs(layout[2]-(width<760?174:198))<=1,'Lead height on tab '+section+' = '+layout[2]);
      if(section===4){
        assert.deepEqual(await page.locator('.hero .pair span').allTextContents(),['Цель','Суточная активность']);
        assert.deepEqual(await page.locator('.hero .pair b').allTextContents(),['Снижение веса','Лёгкая']);
      }
      const appearance=await page.evaluate(()=>{
        const bg=selector=>getComputedStyle(document.querySelector(selector)).backgroundColor;
        const cards=[...document.querySelectorAll('.main > section')];
        return {
          background:bg('.ft-app'),
          tint:bg('.main > .hero'),
          outlined:cards.length>1&&cards.every(card=>getComputedStyle(card).boxShadow.includes('inset')),
          white:cards.filter(card=>card.matches('.surface')).every(card=>getComputedStyle(card).backgroundColor==='rgb(255, 255, 255)')
        };
      });
      const rgb=tints[section].slice(1).match(/../g).map(hex=>parseInt(hex,16)).join(', ');
      assert.deepEqual(appearance,{background:'rgb(243, 246, 244)',tint:'rgb('+rgb+')',outlined:true,white:true},'Card palette on tab '+section);
      const colors=await page.locator('.switch').evaluateAll(buttons=>buttons.map(button=>{
        const indicator=button.querySelector('.indicator');
        const hero=getComputedStyle(document.querySelector('.main > .hero'));
        const expected=[hero.backgroundColor,hero.color];
        if(button.closest('.hero'))expected.reverse();
        const read=()=>[getComputedStyle(indicator).backgroundColor,getComputedStyle(indicator).color];
        const before=read();
        button.click();
        const after=read();
        button.click();
        return {before,after,expected};
      }));
      assert.ok(colors.length);
      for(const {before,after,expected} of colors){
        assert.deepEqual(before,expected,'Disclosure palette on tab '+section);
        assert.deepEqual(before,after,'Disclosure colors on tab '+section);
      }
    }
    if(section===0)continue;
    const samples=await typeSamples([
      '.big','.surface .switch,.main h2,.main h3:not(.choices h3),.main h4',
      '.big small,.pair b,.trio b,.line>b,.inside,.cal,.matrix>b',
      '.leadCaption,.pair span,.trio .caption,.line>span,.matrix>span,.choices h3',
      '.cta,.choice button','.info p,.info li,.info li *,.reference small,.inside small,.version,.points','.dock button','.pageTitle'
    ]);
    for(const [index,style] of samples){
      assert.equal(style,reference[index][1],section+' / style 0'+(index+1));
    }
  }
  await click(1);
  assert.match(await page.locator('.hero .big').innerText(),/9,25/);
  assert.match(await page.locator('.hero .pair').innerText(),/Ширококостный/);
  const frameTable=page.locator('.frameDetails');
  assert.equal(await page.locator('.main > section').count(),3);
  assert.equal(await page.locator('.main > .hero + .frameDetails + .grantIntro').count(),1);
  assert.equal(await frameTable.locator('.switch').innerText(),'Таблица типов телосложения');
  assert.deepEqual(await frameTable.locator('.line > span').allTextContents(),['Тонкокостный','Среднекостный','Ширококостный']);
  assert.match(await frameTable.locator('.match').innerText(),/Ширококостный/);
  const toggle=frameTable.locator('.switch');
  const grantRanges=async expected=>{
    assert.deepEqual(await frameTable.locator('.line > b:visible').allTextContents(),expected);
    assert.doesNotMatch(await frameTable.textContent(),/обхват запястья|wrist circumference/i);
    assert.deepEqual(await frameTable.locator('.reveal').allTextContents(),
      await page.evaluate(()=>window.PHRASES.grant_descriptions[document.documentElement.lang]));
    assert.doesNotMatch(await frameTable.textContent(),/Ваш тип|Your type/i);
    const highlighted=frameTable.locator('.reference.match');
    assert.equal(await highlighted.count(),1);
    const background=el=>getComputedStyle(el).backgroundColor;
    assert.notEqual(await highlighted.evaluate(background),await frameTable.locator('.reference:not(.match)').first().evaluate(background));
    assert.doesNotMatch(await page.locator('.grantIntro').textContent(),/[0-9÷≈=<>]/);
    assert.doesNotMatch(await frameTable.textContent(),/[÷≈=<>]/);
  };
  const maleRanges=['10,4 и выше','9,6–10,4','Менее 9,6'];
  const rowSpacing=()=>frameTable.locator('.reference').evaluateAll(async rows=>{
    await Promise.all(rows.flatMap(row=>row.getAnimations().map(a=>a.finished)));
    return rows.slice(1).map(row=>parseFloat(getComputedStyle(row).marginTop));
  });
  const compact=await rowSpacing();
  await grantRanges(maleRanges);
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await frameTable.locator('.reveal[aria-hidden=true]').count(),3);
  await toggle.click();
  assert.equal(await frameTable.locator('.reference > .reveal.on[aria-hidden=false] small:first-child').count(),3);
  assert.ok((await rowSpacing()).every((gap,i)=>gap>=compact[i]+18));
  await grantRanges(maleRanges);
  await toggle.click();
  assert.equal(await frameTable.locator('.reveal.on').count(),0);
  assert.deepEqual(await rowSpacing(),compact);
  await grantRanges(maleRanges);
  const checkAssessment=async (name,label,range,count)=>{
    await click(2);
    const hero=page.locator('.main>.hero');
    assert.equal(await page.locator('.pageTitle').innerText(),name);
    assert.equal(await hero.locator('.pair > div').count(),1);
    assert.equal(await hero.locator('.pair b').innerText(),label);
    assert.equal(await page.locator('.main > section').count(),3);
    const chart=page.locator('.assessmentTable');
    const info=page.locator('.whtrIntro');
    const chartButton=chart.locator('.switch');
    const infoButton=info.locator('.switch');
    assert.match(await infoButton.innerText(),/WHtR/);
    const ru=await page.locator('html').getAttribute('lang')==='ru';
    assert.equal(await chartButton.innerText(),ru?'Таблица значений WHtR':'WHtR ranges');
    assert.equal(await info.locator('.info > p').count(),1);
    assert.equal(await info.locator('.reveal').getAttribute('aria-hidden'),'true');
    const checkRows=async n=>{
      await page.waitForFunction(expected=>{
        const panels=[...document.querySelectorAll('.assessmentTable .reveal')];
        return panels.every(el=>el.getAnimations().length===0)&&
          panels.filter(el=>el.offsetHeight>0).length===expected-3;
      },n);
      const visible=chart.locator('.reference:not([inert] *)');
      assert.equal(await visible.count(),n);
      assert.equal(await visible.locator('span').filter({hasText:label}).count(),1);
      assert.equal(await chart.locator('.match .line span').innerText(),label);
      assert.equal(await chart.locator('.match .line b').innerText(),range);
    };
    await checkRows(3);
    await chartButton.click();
    await checkRows(count);
    await infoButton.click();
    assert.equal(await infoButton.getAttribute('aria-expanded'),'true');
    assert.equal(await info.locator('.reveal h4').innerText(),ru?'Что показывает индекс WHtR':'What WHtR tells you');
    const points=await info.locator('.reveal li').allTextContents();
    assert.equal(points.length,4);
    if(ru)assert.deepEqual(points,[
      'Риски для здоровья: избыток висцерального жира повышает риск диабета второго типа, гипертонии, болезней печени и сердца.',
      '«Скрытое ожирение»: выявляет лишний жир на животе даже при нормальном весе.',
      'Реальный прогресс: фиксирует уход жира с талии, даже когда вес на весах стоит на месте.',
      'Дефицит массы. сигнализирует о возможной нехватке веса и рисках для гормонов и костей.'
    ]);
    assert.doesNotMatch(await info.innerText(),/\d[.,]\d/);
    assert.equal(await info.locator('.reveal').getAttribute('aria-hidden'),'false');
    await checkRows(count);
    await chartButton.click();
    await checkRows(3);
    assert.equal(await infoButton.getAttribute('aria-expanded'),'true');
    await click(1);
    await click(2);
    assert.equal(await page.locator('.main .reveal.on').count(),0);
    await checkRows(3);
  };
  await checkAssessment('Оценка тела','Избыточный вес','0,54–0,57',6);
  assert.equal(await page.locator('.hero .pair span').innerText(),'Состояние тела');
  assert.match(await page.locator('.hero .big').innerText(),/0,56/);
  await click(0);
  assert.equal(await weight.inputValue(),'109');
  await click('preset');
  await emptyForm();
  await click('preset');
  await enter('weight','351',false);
  await page.keyboard.type('111');
  await page.keyboard.press('Enter');
  assert.equal(await page.inputValue('#weight'),'111');
  assert.equal(await tab(),'0');
  await enter('weight','109',true);
  await page.locator('#weight').fill('');
  await page.locator('#weight').pressSequentially('1099');
  await calculate.click();
  assert.equal(await tab(),'0');
  assert.equal(await page.inputValue('#weight'),'109');
  await warning('weight', /от 25 до 350 кг/);
  await click('settings'); await click('settings');
  assert.equal(await page.inputValue('#weight'),'109');
  await click('preset'); await click('preset');
  await page.locator('[data-card="0-1"]').click();
  await page.locator('#bodyfat').scrollIntoViewIfNeeded();
  const gaps=await page.evaluate(()=>{
    const rect=q=>document.querySelector(q).getBoundingClientRect();
    return [rect('.fatEdit').top-rect('.activityHint').bottom, rect('#bodyfat').top-rect('.fatEdit').top-1];
  });
  assert.deepEqual(gaps,[44,44]);
  await sameType('#weight,.weightLine>span',2);
  await sameType(labels,13);
  await sameType(parameters,19);
  for (const id of ['weight','age','height','chest','waist','hips','neck','abdomen','wrist','bodyfat']) {
    const [min,max] = await page.locator('#'+id).evaluate(e => [Number(e.min),Number(e.max)]);
    await enter(id,String(max+1),false,'NumpadEnter');
    await enter(id,String(max),true,'NumpadEnter');
    await enter(id,String(min-1),false);
    await enter(id,String(min),true);
  }
  for(const id of ['age','height','chest','hips','abdomen','waist','neck','bodyfat']){
    const min=await page.locator('#'+id).evaluate(el=>Number(el.min));
    await enter(id,String(min+0.5),false);
    await warning(id,/целое число/);
    await enter(id,String(min),true);
  }
  await enter('wrist','16.23',false);
  await enter('wrist','16.2',true);
  await enter('bodyfat','',true);
  await enter('weight','107.11',false);
  await warning('weight', /знак после запятой/);
  await enter('weight','107.1',true);
  await enter('bodyfat','22',true);
  await calculate.press('Enter');
  assert.equal(await tab(),'1');
  const lead=page.locator('.main>.hero');
  assert.equal(await page.locator('.pageTitle').innerText(),'Форма тела');
  assert.equal(await lead.locator('button,.indicator,.reveal').count(),0);
  assert.equal(await lead.locator('.pair>div').count(),1);
  assert.equal(await lead.locator('.pair span').innerText(),'Тип телосложения');
  assert.doesNotMatch(await lead.innerText(),/Запястье/);
  const details=page.locator('.main>.grantIntro');
  const grantToggle=details.locator('.switch');
  const grantPanel=details.locator('.reveal');
  assert.equal(await grantToggle.innerText(),'Индекс Гранта');
  const checkGrant=async open=>{
    assert.equal(await grantToggle.getAttribute('aria-expanded'),String(open));
    assert.equal(await grantPanel.getAttribute('aria-hidden'),String(!open));
    assert.equal(await details.locator('.info > p').innerText(),await page.evaluate(()=>window.PHRASES.grant_intro.ru));
    assert.deepEqual(await grantPanel.locator('p').allTextContents(),await page.evaluate(()=>[
      window.PHRASES.grant_purpose.ru,window.PHRASES.grant_weight_note.ru
    ]));
    assert.equal(await grantPanel.evaluate(async panel=>{
      await Promise.all(panel.getAnimations().map(a=>a.finished));
      return panel.offsetHeight>0;
    }),open);
  };
  await checkGrant(false);
  await grantToggle.click();
  await checkGrant(true);
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  assert.equal(await frameTable.locator('.reference:visible').count(),3);
  assert.equal(await frameTable.locator('.match:visible').count(),1);
  assert.equal(await page.locator('.main .switch').count(),2);
  await page.locator('.main .switch').first().click();
  assert.equal(await page.locator('.main .switch').first().getAttribute('aria-expanded'),'true');
  await checkGrant(true);
  await grantToggle.click();
  await checkGrant(false);
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
  assert.equal(await frameTable.locator('.reference:visible').count(),3);
  await click(0);
  await click(1);
  assert.equal(await page.locator('.main .reveal.on').count(),0);
  assert.equal(await frameTable.locator('.reference:visible').count(),3);
  await page.locator('.main .switch').last().click();
  await page.locator('.main .cta').click();
  await click(1);
  assert.equal(await page.locator('.main .reveal.on').count(),0);
  await click(0);
  assert.equal(await page.inputValue('#weight'),'107.1');
  assert.equal(await page.inputValue('#bodyfat'),'22');
  await click('settings'); await click('units1'); await click('settings');
  await enter('feet','9',false);
  await enter('feet','5',true);
  await enter('inches','12',false);
  await enter('inches','0',true);
  await page.locator('#inches').pressSequentially('0');
  assert.equal(await page.inputValue('#inches'),'0');
  // Valid parts can still make an invalid combined height.
  await page.fill('#feet','3');
  await page.press('#feet','Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id),'feet');
  assert.equal(await page.inputValue('#feet'),'5');
  assert.ok(await marked(page.locator('#feet')));
  await warning('feet', /3′ 3″.*8′ 2″/);
  await enter('feet','5',true);
  assert.equal(await attempted(),0);
  await enter('inches','3.4',false);
  await warning('inches',/целое число/);
  await enter('inches','3',true);
  await click(0);
  const extra = page.locator('[data-card="0-1"]');
  if (await extra.getAttribute('aria-expanded') === 'false') await extra.click();
  await page.fill('#bodyfat','71');
  await extra.click();
  assert.equal(await page.inputValue('#bodyfat'),'22');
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
  assert.equal(await page.getAttribute('#bodyfat','placeholder'),'if known');
  await page.fill('#weight','20');
  await page.locator('.entryTitle').click();
  assert.notEqual(await page.inputValue('#weight'),'20');
  await warning('weight', /Current weight.*55\.1.*771\.6 lb/);
  await page.fill('#weight','160');
  assert.equal(await page.locator('#error-weight').isVisible(),false);
  await click('clear');
  await emptyForm();
  assert.equal(await page.locator('.clearData').innerText(),'Clear');
  assert.equal(await page.locator('#inches').count(),1);
  await click('settings');
  await click('mode2'); await click('sound0'); await click('units0'); await click('settings');
  const prefs=await page.evaluate(()=>localStorage.getItem('ffs.settings'));
  for(const action of ['clear','preset']){
    for(const [id,value] of Object.entries({weight:65,age:35,height:165,chest:94,waist:78,hips:100,neck:33,abdomen:85,wrist:16})){
      await page.fill('#'+id,String(value));
    }
    await page.selectOption('#goal','maintain');
    await page.selectOption('#activity','1.375');
    await calculate.click();
    assert.equal(await tab(),'1');
    assert.match(await page.locator('.frameDetails .match').innerText(),/Medium/);
    await grantRanges(['11.0 and above','10.1–11.0','Less than 10.1']);
    await checkAssessment('Body assessment','Healthy range','0.42–0.49',7);
    await click(4);
    assert.deepEqual(await page.locator('.hero .pair b').allTextContents(),['Maintain weight','Light']);
    assert.ok(await page.evaluate(()=>localStorage.getItem('ffs.data')));
    await click(0);
    if(action==='preset')await click('preset');
    await click(action);
    await emptyForm();
    await page.reload();
    await emptyForm();
    assert.equal(await page.evaluate(()=>localStorage.getItem('ffs.settings')),prefs);
    await click(5);
    assert.ok(await page.locator('.message').isVisible());
    await click(0);
  }
  if(width===390){
    await click('preset');
    const swipe=dx=>page.evaluate(dx=>{
      const start=document.querySelector('.main .big');
      const finger=x=>new Touch({identifier:0,target:start,clientX:x,clientY:130});
      start.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[finger(190)]}));
      const move=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[finger(190+dx)]});
      start.dispatchEvent(move);
      if(!move.defaultPrevented)throw Error('Horizontal swipe left to browser');
      start.dispatchEvent(new TouchEvent('touchend',{bubbles:true,changedTouches:[finger(190+dx)]}));
      return document.querySelector('.dockMark').getAnimations().length;
    },dx);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await swipe(-130),1);
    assert.equal(await tab(),'1');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await swipe(130),0);
    assert.equal(await tab(),'0');
    await page.emulateMedia({reducedMotion:'no-preference'});
    const motion=await page.evaluate(()=>{
      document.querySelector('.dock [data-act="3"]').click();
      const timing=node=>node.getAnimations()[0].effect;
      const delays=[...document.querySelectorAll('.main > section')].map(el=>timing(el).getTiming().delay);
      const frames=timing(document.querySelector('.main > .cta')).getKeyframes();
      return {delays,zoom:frames.some(f=>f.transform.includes('scale')),fixed:frames.every(f=>!('opacity' in f||'backgroundColor' in f))};
    });
    assert.ok(motion.zoom&&motion.fixed&&motion.delays[0]===0&&motion.delays[1]>0&&motion.delays[2]>motion.delays[1]);
    await click(0);
    const fatTable=page.locator('.fatTable');
    for(const [value,index] of [[2,0],[19,3],[28,5]]){
      await page.locator('[data-card="0-1"]').click();
      await page.fill('#bodyfat',String(value));
      await calculate.click();
      await click(3);
      const visible=()=>fatTable.locator('.reference:not([inert] *) .line').allTextContents();
      const descriptions=fatTable.locator('.reference small:not([inert] *)');
      const compact=await visible();
      assert.equal(await descriptions.count(),0);
      await fatTable.locator('.switch').click();
      const full=await visible();
      assert.equal(full.length,6);
      assert.equal(await descriptions.count(),6);
      assert.equal(await fatTable.locator('.reference:has(.line + small, .line + .reveal small)').count(),6);
      const start=Math.max(0,Math.min(index-1,3));
      assert.deepEqual(compact,full.slice(start,start+3));
      assert.deepEqual(await fatTable.locator('.reference.match .line').allTextContents(),[full[index]]);
      await fatTable.locator('.switch').click();
      assert.deepEqual(await visible(),compact);
      assert.equal(await descriptions.count(),0);
      await click(0);
    }
    await page.locator('#sex').click();
    await page.locator('[data-card="0-1"]').click();
    await page.fill('#bodyfat','2');
    await calculate.click();
    await click(3);
    const firstRows=await fatTable.locator('.reference:not([inert] *)').allTextContents();
    assert.deepEqual(firstRows,(await fatTable.locator('.reference').allTextContents()).slice(0,3));
    assert.equal(await fatTable.locator('.reference.match').count(),0);
    assert.match(await fatTable.locator('.belowMinimum').innerText(),/Below minimum/);
    await click(0);
    await page.locator('#sex').click();
    const table=page.locator('.assessmentTable');
    const visibleRows=()=>table.locator('.reference:not([inert] *)').allTextContents();
    for(const female of [false,true]){
      const waists=female?[61,72,87,96,103,111,120]:[61,72,87,103,111,120];
      if(female)await page.locator('#sex').click();
      for(const [i,waist] of waists.entries()){
        await page.fill('#waist',String(waist));
        await calculate.click();
        await click(2);
        const compact=await visibleRows();
        await table.locator('.switch').click();
        const all=await visibleRows();
        assert.equal(all.length,waists.length);
        assert.deepEqual(await table.locator('.match').allTextContents(),[all[i]]);
        const first=i===0?0:i===all.length-1?i-2:i-1;
        assert.deepEqual(compact,all.slice(first,first+3));
        await table.locator('.switch').click();
        assert.deepEqual(await visibleRows(),compact);
        await click(0);
      }
    }
  }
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
