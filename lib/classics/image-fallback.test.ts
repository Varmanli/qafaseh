import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveClassicsImage,CLASSICS_IMAGE_FALLBACK} from './ferdowsi/image-fallback';
test('unavailable legacy media resolves to an explicit placeholder without changing valid assets',()=>{assert.equal(resolveClassicsImage('/classics/ferdowsi/uploads/2026/09/ecbcd7c2-e986-4439-b08b-05e7f744e594.webp'),CLASSICS_IMAGE_FALLBACK);assert.equal(resolveClassicsImage('/classics/ferdowsi-assets/logo.png'),'/classics/ferdowsi-assets/logo.png');});
