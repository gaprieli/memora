const test = require('node:test');
const assert = require('node:assert/strict');
const { deleteAccountData, deletePublicProfile } = require('../functions/accountCleanup');

class FakeReference {
  constructor(store, path) { this.store = store; this.path = path; }
  async get() {
    const data = this.store.get(this.path);
    return { exists: data !== undefined, data: () => data, ref: this };
  }
}

class FakeQuery {
  constructor(store, collection, collectionGroup = false, filters = []) {
    this.store = store;
    this.collection = collection;
    this.collectionGroup = collectionGroup;
    this.filters = filters;
  }
  where(field, operator, value) {
    return new FakeQuery(this.store, this.collection, this.collectionGroup, [...this.filters, [field, operator, value]]);
  }
  async get() {
    const docs = [];
    for (const [path, data] of this.store) {
      const parts = path.split('/');
      const isInCollection = this.collectionGroup
        ? parts[parts.length - 2] === this.collection
        : parts.length === 2 && parts[0] === this.collection;
      if (isInCollection && this.filters.every(([field, operator, value]) => operator === '==' && data[field] === value)) {
        docs.push({ ref: new FakeReference(this.store, path), data: () => data });
      }
    }
    return { docs };
  }
}

class FakeFirestore {
  constructor(entries) { this.store = new Map(entries); }
  collection(name) {
    return Object.assign(new FakeQuery(this.store, name), {
      doc: (id) => new FakeReference(this.store, `${name}/${id}`),
    });
  }
  collectionGroup(name) { return new FakeQuery(this.store, name, true); }
  batch() {
    const references = [];
    return {
      delete: (reference) => references.push(reference),
      commit: async () => references.forEach((reference) => this.store.delete(reference.path)),
    };
  }
  async recursiveDelete(reference) {
    for (const path of [...this.store.keys()]) {
      if (path === reference.path || path.startsWith(`${reference.path}/`)) this.store.delete(path);
    }
  }
}

test('remove o perfil e dados relacionados, mas preserva conteúdo de outras contas', async () => {
  const db = new FakeFirestore([
    ['users/traveler', { username: 'viajante' }],
    ['users/traveler/followers/follower', { followerId: 'follower' }],
    ['users/other', { username: 'outra' }],
    ['users/other/followers/traveler', { followerId: 'traveler' }],
    ['usernames/viajante', { uid: 'traveler' }],
    ['usernames/outra', { uid: 'other' }],
    ['publicProfiles/traveler', { uid: 'traveler' }],
    ['companies/traveler', { uid: 'traveler' }],
    ['memories/owned', { userId: 'traveler' }],
    ['memories/owned/likes/other', { userId: 'other' }],
    ['memories/other', { userId: 'other' }],
    ['memories/other/likes/traveler', { userId: 'traveler' }],
    ['memories/other/reports/traveler', { reporterId: 'traveler' }],
    ['places/company-place', { companyId: 'traveler' }],
    ['places/other-place', { companyId: 'other' }],
    ['comments/authored', { authorId: 'traveler', memoryOwnerId: 'other' }],
    ['comments/other', { authorId: 'other', memoryOwnerId: 'other' }],
    ['comments/other/likes/traveler', { userId: 'traveler' }],
    ['notifications/received', { recipientId: 'traveler', actorId: 'other' }],
    ['notifications/created', { recipientId: 'other', actorId: 'traveler' }],
  ]);

  await deleteAccountData(db, 'traveler');

  for (const path of [
    'users/traveler', 'users/traveler/followers/follower', 'users/other/followers/traveler',
    'usernames/viajante', 'publicProfiles/traveler', 'companies/traveler',
    'memories/owned', 'memories/owned/likes/other', 'memories/other/likes/traveler',
    'memories/other/reports/traveler', 'places/company-place', 'comments/authored',
    'comments/other/likes/traveler', 'notifications/received', 'notifications/created',
  ]) assert.equal(db.store.has(path), false, `${path} should be deleted`);

  for (const path of ['users/other', 'usernames/outra', 'memories/other', 'places/other-place', 'comments/other']) {
    assert.equal(db.store.has(path), true, `${path} should be preserved`);
  }
});

test('remove o perfil público quando o documento de usuário é apagado diretamente', async () => {
  let deletedPath;
  const db = {
    collection: (name) => ({
      doc: (uid) => ({
        delete: async () => { deletedPath = `${name}/${uid}`; },
      }),
    }),
  };

  await deletePublicProfile(db, 'deleted-user');

  assert.equal(deletedPath, 'publicProfiles/deleted-user');
});
