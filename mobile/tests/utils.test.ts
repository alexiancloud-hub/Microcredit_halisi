import assert from 'node:assert/strict';
import { formatPhone, maskDate, normalizePhone, parseBirthDate, parseNumber, usd } from '../src/utils/format';
import { CURRENCY, LOAN_TYPE, loanToIncomeRatio, QUESTIONS } from '../src/utils/loan';

const today = new Date(2026, 10, 27);
assert.equal(CURRENCY, 'USD');
assert.equal(LOAN_TYPE, 'Small Business Growth');
assert.equal(QUESTIONS.length, 10);
assert.equal(QUESTIONS[0].id, 'q001');
assert.equal(QUESTIONS[9].id, 'q010');
assert.equal(QUESTIONS[0].options[0].valueEn, 'less than 12 months');
assert.equal(QUESTIONS[1].options[0].valueEn, 'Owner');
assert.equal(loanToIncomeRatio(100, 1000), 0.1);
assert.equal(loanToIncomeRatio(300, 1000), 0.3);
assert.equal(usd(1000).replace(/\u00A0/g, ' '), '1 000 USD');
assert.equal(maskDate('14051994'), '14/05/1994');
assert.equal(maskDate('1405'), '14/05');
assert.equal(parseBirthDate('14/05/1994', today).iso, '1994-05-14');
assert.ok(parseBirthDate('31/02/1994', today).error);
assert.ok(parseBirthDate('14/05/2015', today).error);
assert.ok(parseBirthDate('abc', today).error);
for (const p of ['97 123 4567', '0971234567', '+243 97 123 4567', '243971234567', '00243971234567']) {
  assert.equal(normalizePhone(p), '+243971234567', p);
}
assert.equal(normalizePhone('12345'), null);
assert.equal(normalizePhone('+243 77 123 4567'), null);
assert.equal(formatPhone('+243971234567'), '+243 97 123 4567');
assert.equal(parseNumber('1 500,5'), 1500.5);
assert.equal(parseNumber(''), null);
assert.equal(parseNumber('abc'), null);
console.log('utils: OK');
