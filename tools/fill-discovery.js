'use strict';
// Walks the discovery consultation form (site.json form.discovery) in a Playwright page, as a visitor would:
// one required answer per step plus a few optional ones, then contact details, ending on the review step.
// Used by check.js, check-interactions.js and check-enquiry.js. Returns nothing; the caller presses Send.
module.exports = async (page, { name = 'Test', email = 'test@example.com', organization = '', note = '' } = {}) => {
  const next = () => page.click('#enquiry button[type=submit]');
  await page.click('#enquiry .choice:has-text("An executive or leadership team")'); await next();
  await page.click('#enquiry [data-q="people"] .chip:has-text("2-10")');
  await page.click('#enquiry .choice:has-text("A website that works")'); await next();
  await page.click('#enquiry [data-q="needs"] .chip:has-text("Computers and phones")');
  await page.click('#enquiry [data-q="devices"] .chip:has-text("4-5")'); await next();
  await page.click('#enquiry .choice:has-text("Steady care")'); await next();
  await page.click('#enquiry [data-q="heard"] .chip:has-text("A referral")'); await next();
  await page.fill('#f-name', name); await page.fill('#f-email', email);
  if (organization) await page.fill('#f-org', organization);
  if (note) await page.fill('#f-msg', note);
  await page.check('#f-ok'); await next();
  await page.waitForSelector('#d-review > div');
};
