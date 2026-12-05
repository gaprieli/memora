const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const functionsV1 = require('firebase-functions/v1');
const { deleteAccountData } = require('./accountCleanup');
initializeApp();
const db = getFirestore();

exports.cleanupDeletedAccount = functionsV1
  .runWith({ failurePolicy: true, timeoutSeconds: 540 })
  .auth.user()
  .onDelete((user) => deleteAccountData(db, user.uid));

// Cinco denúncias de contas distintas encaminham a publicação para análise.
// A publicação não é apagada automaticamente: a decisão final é do administrador.
exports.reviewReportedMemory = onDocumentCreated('memories/{memoryId}/reports/{reporterUid}', async (event) => {
  const memoryRef = db.collection('memories').doc(event.params.memoryId);
  const [reports, memory] = await Promise.all([memoryRef.collection('reports').get(), memoryRef.get()]);
  if (!memory.exists) return;
  const update = { reportCount: reports.size, updatedAt: FieldValue.serverTimestamp() };
  if (reports.size >= 5 && memory.data().moderationStatus === 'approved') update.moderationStatus = 'pending_review';
  await memoryRef.update(update);
});

// A lista de termos é verificada também no servidor, evitando depender apenas do app.
async function findBlockedTerm(value) {
  const snapshot = await db.collection('blockedWords').get();
  const normalized = String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const item of snapshot.docs) {
    const word = String(item.data().word || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    if (word && new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(normalized)) return word;
  }
  return null;
}

exports.reviewNewMemoryText = onDocumentCreated('memories/{memoryId}', async (event) => {
  const data = event.data.data();
  const term = await findBlockedTerm(`${data.title || ''} ${data.story || ''} ${data.learnings || ''}`);
  if (term) await event.data.ref.update({ moderationStatus: 'pending_review', moderationReason: 'Termo bloqueado detectado', updatedAt: FieldValue.serverTimestamp() });
});

exports.removeBlockedComments = onDocumentCreated('comments/{commentId}', async (event) => {
  const data = event.data.data();
  const term = await findBlockedTerm(data.text || '');
  if (term) await event.data.ref.delete();
});
