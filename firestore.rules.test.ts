import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules covers all collections declared in firebase-blueprint.json', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);

  const expectedMatchHeaders = [
    'match /users/{userId}',
    'match /publicProfiles/{userId}',
    'match /courses/{courseId}',
    'match /lessons/{lessonId}',
    'match /posts/{postId}',
    'match /replies/{replyId}',
    'match /votes/{voteId}',
    'match /enrollments/{enrollmentId}',
    'match /presence_logs/{logId}',
    'match /platform_meta/{metaId}',
  ];

  for (const header of expectedMatchHeaders) {
    assert.ok(rules.includes(header), `Missing security rule block: ${header}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, expectedMatchHeaders.length);
});

test('Dirty Dozen security invariants are explicitly enforced in firestore.rules', () => {
  const rules = fs.readFileSync(rulesPath, 'utf8');

  // 1 & 2: No self-assigned admin/teacher on signup or update
  assert.ok(rules.includes("(incoming().role == 'student' || isBootstrappedAdmin())"));
  assert.ok(rules.includes('incoming().role == existing().role'));

  // 3: PII isolation on /users/{userId}
  assert.ok(rules.includes('allow get: if isSignedIn() && isValidId(userId) && (isOwner(userId) || isAdmin());'));

  // 4: Email verification mandatory for bootstrapped admin
  assert.ok(rules.includes('request.auth.token.email_verified == true'));

  // 5: Shadow field rejection via hasOnly
  assert.ok(rules.includes('data.keys().hasOnly('));
  assert.ok(rules.includes('affectedKeys().hasOnly('));

  // 6 & 7: Master Gate parent existence check for subcollections
  assert.ok(rules.includes('exists(/databases/$(database)/documents/courses/$(courseId))'));

  // 8: ID Poisoning guard
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));

  // 9 & 10: Author integrity and teacher-only verification/pinning
  assert.ok(rules.includes('incoming().hasVerifiedAnswer == false'));
  assert.ok(rules.includes('incoming().isVerifiedAnswer == false'));
  assert.ok(rules.includes('(incoming().pinned == false || isTeacherOrAdmin())'));

  // 11 & 12: Strict server timestamps & bounded presence minutes
  assert.ok(rules.includes('incoming().createdAt == request.time'));
  assert.ok(rules.includes('incoming().updatedAt == request.time'));
  assert.ok(rules.includes('data.minutes is int && data.minutes >= 1 && data.minutes <= 240'));
});
