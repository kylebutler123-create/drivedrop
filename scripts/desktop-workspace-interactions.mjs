/** Extra desktop interactions use existing controls with isolated CI sessions. */
import {writeFile} from 'node:fs/promises';
import path from 'node:path';

export async function mobileAdminNotificationsUseAppDesign(page) {
  const back = page.getByRole('link', {name: 'Back to home'});
  const firstCard = page.locator('.notificationCard').first();
  return await back.getAttribute('href') === '/admin'
    && await back.locator('svg').isVisible()
    && !(await back.locator('.notificationLegacyBack').isVisible())
    && await firstCard.locator('.notificationIcon svg:visible').count() > 0;
}

export async function checkWorkspaceInteractions({browser, base, states, out, record}) {
  for (const role of ['customer', 'transporter', 'admin']) {
    const context = await browser.newContext({storageState: states[`updated-${role}`], viewport: {width: 1440, height: 1000}, locale: 'en-GB', timezoneId: 'Europe/London', reducedMotion: 'reduce', deviceScaleFactor: 1});
    context.setDefaultTimeout(15000);
    await context.route('**/*', req => {
      const u = new URL(req.request().url());
      return ['localhost', '127.0.0.1'].includes(u.hostname) || ['data:', 'blob:', 'about:'].includes(u.protocol) ? req.continue() : req.abort();
    });
    const page = await context.newPage();
    const check = async (name, callback) => {
      try {
        await callback();
        await page.screenshot({path: path.join(out, `interaction-${role}-${name}.png`), fullPage: true, animations: 'disabled', caret: 'hide'});
      } catch (error) {
        record(`${role} interaction ${name}`, false, error.message);
        await page.screenshot({path: path.join(out, `error-interaction-${role}-${name}.png`), fullPage: true}).catch(() => {});
      }
    };
    try {
      if (role === 'admin' || role === 'transporter') {
        await check('dashboard-counter-contrast', async () => {
          await page.goto(base + '/' + role, {waitUntil: 'domcontentloaded'});
          const selector = role === 'admin' ? '.adminOverview .adminStat strong, .adminOverview .adminStat small' : '.transporterHero .dashboardSummary strong, .transporterHero .dashboardSummary > * > span:not(.dashboardSummaryActivity)';
          await page.locator(selector).first().waitFor({state: 'visible'});
          if (role === 'transporter') await page.waitForFunction(() => document.querySelector('[data-booked-proceeds-summary] strong')?.textContent !== '—');
          const contrasts = await page.locator(selector).evaluateAll(elements => {
            const rgb = value => (value.match(/[\d.]+/g) || []).map(Number);
            const luminance = values => values.slice(0, 3).map(v => {const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;}).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
            return elements.map(element => {
              const text = getComputedStyle(element).color;
              let parent = element, background = [255,255,255];
              while (parent) {
                const candidate = rgb(getComputedStyle(parent).backgroundColor);
                if (candidate.length === 3 || candidate[3] === 1) {background = candidate; break;}
                parent = parent.parentElement;
              }
              const a = luminance(rgb(text)), b = luminance(background);
              return {text: element.textContent, ratio: (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
            });
          });
          record(`${role}: dashboard counter text contrast at least 4.5:1`, contrasts.length > 0 && contrasts.every(item => item.ratio >= 4.5), JSON.stringify(contrasts));
        });
      }
      await check('conversation', async () => {
        await page.goto(base + '/messages', {waitUntil: 'domcontentloaded'});
        await page.locator('.conversationCard').first().click();
        const pane = page.locator('.inlineConversationPanel');
        await pane.locator('.messageComposer textarea').waitFor({state: 'visible'});
        record(`${role}: one conversation composer`, await page.locator('.messageComposer textarea').count() === 1);
        const panelBox = await pane.boundingBox();
        const inboxBox = await page.locator('.conversationCard').first().boundingBox();
        const fits=Boolean(panelBox&&inboxBox&&panelBox.x>=0&&panelBox.x+panelBox.width<=1441);
        record(`${role}: conversation follows the approved desktop layout`, fits&&(role==='admin'?panelBox.x>=inboxBox.x+inboxBox.width:panelBox.y>=inboxBox.y+inboxBox.height),JSON.stringify({panelBox,inboxBox}));
        await pane.locator('.messageComposer textarea').fill('Unsent isolated layout check');
        record(`${role}: composer accepts text`, await pane.locator('.messageComposer textarea').inputValue() === 'Unsent isolated layout check');
        await pane.locator('.messageComposer textarea').fill('');
        record(`${role}: delete conversation control remains`, await pane.getByRole('button', {name: 'Delete conversation', exact: true}).isVisible());
      });
      if (role === 'customer') {
        await check('expanded-delivery', async () => {
          await page.goto(base + '/customer?view=bookings', {waitUntil: 'domcontentloaded'});
          const card = page.locator('.bookingCard[data-booking-id="ci-booking-active"]');
          await card.locator('.customerCardToggle').click();
          record('Customer: booking details expand', await card.locator('.customerCardToggle').getAttribute('aria-expanded') === 'true');
          record('Customer: message transporter visible', await card.getByRole('link',{name:'Message transporter about Audi A6',exact:true}).filter({visible:true}).isVisible());
          record('Customer: call transporter visible', await card.getByRole('link',{name:'Call transporter CI Transporter',exact:true}).filter({visible:true}).isVisible());
        });
      }
      if (role === 'transporter') {
        await check('collection-form', async () => {
          await page.goto(base + '/transporter?view=deliveries', {waitUntil: 'domcontentloaded'});
          const card = page.locator('.transporterBooking[data-booking-id="ci-booking-active"]');
          const collectionAction = card.locator('.tdActiveCompactActions');
          await collectionAction.waitFor({state:'visible'});
          await collectionAction.getByRole('button', {name: 'Complete collection', exact: true}).click();
          record('Transporter: collection signature available', await card.locator('[data-poc] canvas').isVisible());
          record('Transporter: collection photos available', await card.locator('[data-poc] input[type="file"]').isVisible());
          record('Transporter: collection confirmation available', await card.locator('[data-poc] input[type="checkbox"]').isVisible());
        });
        await check('delivery-form', async () => {
          await page.goto(base + '/transporter?view=deliveries', {waitUntil: 'domcontentloaded'});
          const card = page.locator('.transporterBooking[data-booking-id="ci-booking-transit"]');
          const deliveryAction = card.locator('.tdActiveCompactActions');
          await deliveryAction.waitFor({state:'visible'});
          await deliveryAction.getByRole('button', {name: 'Complete delivery', exact: true}).click();
          record('Transporter: delivery signature available', await card.locator('.podMount canvas').isVisible());
          record('Transporter: delivery photos available', await card.locator('.podMount input[type="file"]').isVisible());
          record('Transporter: optional location button available', await card.getByRole('button', {name: 'Share delivery location', exact: true}).isVisible());
          record('Transporter: location not captured automatically', await card.locator('.podLocationSuccess').count() === 0);
        });
      }
      if (role === 'admin') {
        await check('payout-card-details', async () => {
          await page.goto(base + '/admin/payouts', {waitUntil:'domcontentloaded'});
          const card=page.locator('.payoutPolished').first();
          const summary=card.locator('.payoutPolishedSummary');
          record('Admin: compact payout shows one net amount',await card.locator('.payoutPolishedAmount').count()===1);
          record('Admin: payment breakdown hidden until expanded',await card.locator('.payoutPolishedBreakdown').count()===0);
          await summary.click();
          record('Admin: payout details expand',await summary.getAttribute('aria-expanded')==='true'&&await card.locator('.payoutPolishedBreakdown').isVisible());
          record('Admin: release checks retained',await card.locator('.payoutPolishedChecks').isVisible());
          record('Admin: one visible test release action',await card.getByRole('button',{name:'Release test payout',exact:true}).isVisible());
          await card.locator('.payoutPolishedEvidence summary').first().click();
          record('Admin: evidence disclosure opens',await card.locator('.payoutPolishedEvidence details').first().getAttribute('open')!==null);
          await summary.click();
          record('Admin: payout details collapse',await card.locator('.payoutPolishedDetails').count()===0);
        });
        await check('custom-dispute-fine', async () => {
          await page.goto(base + '/admin', {waitUntil: 'domcontentloaded'});
          await page.getByRole('navigation',{name:'Administration',exact:true}).getByRole('link',{name:'Dispute management',exact:true}).click();
          const card=page.locator('.disputeReviewCard').filter({hasText:'DD-ING-HELD'});
          await card.locator('.disputeReviewSummary').click();
          record('Admin: full route visible on compact dispute',await card.locator('.disputeCompactRoute').isVisible()&&(await card.locator('.disputeCompactRoute').innerText()).includes('Manchester'));
          record('Admin: payment breakdown visible without additional details',await card.locator('.disputePaymentPanel').isVisible()&&(await card.locator('.disputePaymentPanel').innerText()).includes('£330.00'));
          record('Admin: three desktop dispute columns',await card.locator('.disputeReviewColumns').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length===3));
          const amount=card.locator('.disputeDesktopFine').getByLabel('Fine amount (£)',{exact:true});
          await amount.fill('0');
          await card.locator('.disputeDesktopFine').getByRole('button',{name:'Fine transporter…',exact:true}).click();
          record('Admin: zero dispute fine rejected',await page.getByRole('alert').filter({hasText:'Enter a valid fine amount'}).isVisible());
          await amount.fill('75.25');
          const dialogPromise=page.waitForEvent('dialog');
          const clicked=card.locator('.disputeDesktopFine').getByRole('button',{name:'Fine transporter…',exact:true}).click();
          const dialog=await dialogPromise;
          record('Admin: confirmation shows entered £75.25 fine',dialog.message().includes('£75.25'));
          await dialog.dismiss();await clicked;
          record('Admin: cancelled confirmation preserves editable amount',await amount.inputValue()==='75.25'&&await card.locator('.disputeFineRecorded').count()===0);
        });
        for (const title of ['User management','Transporter verification','Dispute management','Bookings & deliveries']) {
          await check(`rail-${title.toLowerCase().replace(/[^a-z]+/g,'-')}`, async () => {
            await page.goto(base + '/admin', {waitUntil: 'domcontentloaded'});
            const rail = page.getByRole('navigation',{name:'Administration',exact:true});
            const link = rail.getByRole('link',{name:title,exact:true});
            await link.click();
            await page.locator('.adminWorkspaceContent').getByRole('heading',{name:title,exact:true}).first().waitFor({state:'visible'});
            record(`Admin: sidebar opens ${title}`, await link.getAttribute('aria-current') === 'page');
            const sidebar = await page.locator('.adminDesignSidebar').boundingBox();
            // Verification uses display:contents, so its wrapper has no layout box.
            // Measure the union of rendered content, including its visible descendants.
            const content = await page.locator('.adminWorkspaceContent').evaluate(el => {
              const boxes = [el,...el.querySelectorAll('*')].filter(node => getComputedStyle(node).visibility !== 'hidden').map(node => node.getBoundingClientRect()).filter(box => box.width > 0 && box.height > 0);
              return boxes.length ? {left:Math.min(...boxes.map(box=>box.left)),right:Math.max(...boxes.map(box=>box.right))} : null;
            });
            record(`Admin: ${title} content does not overlap rail`, Boolean(sidebar && content && content.left >= sidebar.x + sidebar.width && content.right <= 1441), JSON.stringify({sidebar,content}));
          });
        }
      }
    } finally {
      await context.close();
    }
  }
  await writeFile(path.join(out, 'interaction-scope.txt'), 'These checks open existing forms and conversations using isolated CI fixture accounts. They do not submit evidence, capture location, send messages or change live user data.\n');
}
