'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const { git } = require('./helpers');
it('git 能呼叫內建的登入元件', async () => {
  const env = { HOME: os.tmpdir(), GCM_INTERACTIVE: 'never' };
  await assert.rejects(git.run(os.tmpdir(), ['credential', 'fill'], { network: true, env, input: 'protocol=https\nhost=version-helper.invalid\n\n' }), (e) => {
    assert.match(e.data, process.platform === 'win32' ? /aka\.ms\/gcm/i : /interactiv/i); assert.doesNotMatch(e.data, /does not exist|not found/i); return true;
  });
});
