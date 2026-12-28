import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesSource = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

describe('Firestore Security Rules — Structural & Dirty Dozen Invariants', () => {
  it('enforces global default-deny safety net', () => {
    assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  });

  it('never uses combined allow read or allow write shortcuts on collection rules', () => {
    const withoutDefaultDeny = rulesSource.replace(
      /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/,
      ''
    );
    assert.equal(/\ballow\s+read\b/.test(withoutDefaultDeny), false);
    assert.equal(/\ballow\s+write\b/.test(withoutDefaultDeny), false);
  });

  it('covers every collection declared in firebase-blueprint.json', () => {
    const collectionPaths = Object.keys(blueprint.firestore || {});
    assert.ok(collectionPaths.length >= 10, 'Expected at least 10 collections in blueprint');
    for (const fullPath of collectionPaths) {
      const collectionName = fullPath.split('/')[1];
      assert.ok(
        rulesSource.includes(`match /${collectionName}/`),
        `Missing match block for collection /${collectionName}`
      );
    }
  });

  it('enforces email_verified check for authenticated & admin operations', () => {
    assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
    assert.match(rulesSource, /function isAdmin\(\)\s*\{\s*return isVerifiedUser\(\)/);
  });

  it('prevents double-booking via atomic booking_slots cross-document existsAfter checks', () => {
    assert.match(
      rulesSource,
      /existsAfter\(\/databases\/\$\(database\)\/documents\/booking_slots\/\$\(incoming\(\)\.slotId\)\)/
    );
    assert.match(
      rulesSource,
      /existsAfter\(\/databases\/\$\(database\)\/documents\/appointments\/\$\(incoming\(\)\.appointmentId\)\)/
    );
  });

  it('enforces strict PII isolation on users, appointments, vouchers, enquiries, and audit_logs', () => {
    // Users cannot be listed by non-admins
    assert.match(rulesSource, /match \/users\/\{userId\}[\s\S]*?allow list: if isAdmin\(\);/);
    // Enquiries cannot be read or listed by non-admins
    assert.match(rulesSource, /match \/enquiries\/\{enquiryId\}[\s\S]*?allow get: if isValidId\(enquiryId\) && isAdmin\(\);/);
    assert.match(rulesSource, /match \/enquiries\/\{enquiryId\}[\s\S]*?allow list: if isAdmin\(\);/);
    // Audit logs are strictly immutable
    assert.match(rulesSource, /match \/audit_logs\/\{logId\}[\s\S]*?allow update, delete: if false;/);
  });

  it('locks terminal appointment states so cancelled/completed bookings cannot be mutated by customers', () => {
    assert.match(rulesSource, /existing\(\)\.status in \['pending', 'confirmed'\]/);
    assert.match(
      rulesSource,
      /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\['status', 'updatedAt'\]\)/
    );
  });

  it('validates server timestamps on creates and updates to prevent timestamp spoofing', () => {
    assert.match(rulesSource, /incoming\(\)\.createdAt == request\.time/);
    assert.match(rulesSource, /incoming\(\)\.updatedAt == request\.time/);
  });
});
