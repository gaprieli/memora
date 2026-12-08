async function deleteReferences(db, references) {
  const uniqueReferences = [...new Map(references.map((reference) => [reference.path, reference])).values()];
  for (let offset = 0; offset < uniqueReferences.length; offset += 400) {
    const batch = db.batch();
    uniqueReferences.slice(offset, offset + 400).forEach((reference) => batch.delete(reference));
    await batch.commit();
  }
}

async function deleteAccountData(db, uid) {
  const userRef = db.collection('users').doc(uid);
  const userSnapshot = await userRef.get();
  const username = userSnapshot.data()?.username;
  const usernameRef = typeof username === 'string' && username
    ? db.collection('usernames').doc(username)
    : null;

  const [
    memories,
    places,
    authoredComments,
    ownedComments,
    receivedNotifications,
    sentNotifications,
    followers,
    likes,
    reports,
    usernameSnapshot,
  ] = await Promise.all([
    db.collection('memories').where('userId', '==', uid).get(),
    db.collection('places').where('companyId', '==', uid).get(),
    db.collection('comments').where('authorId', '==', uid).get(),
    db.collection('comments').where('memoryOwnerId', '==', uid).get(),
    db.collection('notifications').where('recipientId', '==', uid).get(),
    db.collection('notifications').where('actorId', '==', uid).get(),
    db.collectionGroup('followers').where('followerId', '==', uid).get(),
    db.collectionGroup('likes').where('userId', '==', uid).get(),
    db.collectionGroup('reports').where('reporterId', '==', uid).get(),
    usernameRef ? usernameRef.get() : Promise.resolve(null),
  ]);

  const recursiveReferences = new Map();
  [memories, places, authoredComments, ownedComments].forEach((snapshot) => {
    snapshot.docs.forEach((item) => recursiveReferences.set(item.ref.path, item.ref));
  });
  for (const reference of recursiveReferences.values()) await db.recursiveDelete(reference);

  const references = [
    ...receivedNotifications.docs.map((item) => item.ref),
    ...sentNotifications.docs.map((item) => item.ref),
    ...followers.docs.map((item) => item.ref),
    ...likes.docs.map((item) => item.ref),
    ...reports.docs.map((item) => item.ref),
    db.collection('publicProfiles').doc(uid),
    db.collection('companies').doc(uid),
  ];
  if (usernameRef && usernameSnapshot?.exists && usernameSnapshot.data()?.uid === uid) references.push(usernameRef);
  await deleteReferences(db, references);
  await db.recursiveDelete(userRef);
}

async function deletePublicProfile(db, uid) {
  await db.collection('publicProfiles').doc(uid).delete();
}

module.exports = { deleteAccountData, deletePublicProfile };
