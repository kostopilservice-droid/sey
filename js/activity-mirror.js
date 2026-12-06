import {
  collection,
  addDoc,
  setDoc,
  deleteDoc,
  doc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

export function getPortalActorName(user, fallback = "Учасник спільноти") {
  if (!user) return fallback;
  return (
    user.displayName ||
    (user.email ? user.email.split("@")[0] : "") ||
    fallback
  ).trim();
}

export function buildActivityDocId(sourceCollection, sourceId) {
  return `${sourceCollection}_${sourceId}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

/**
 * Публікує або оновлює подію у колекції activity_feed.
 */
export async function mirrorActivityEvent(db, user, {
  type = "listing",
  icon = "📌",
  badge = "NEOSERVICE",
  actor = "",
  actionText = "додав запис",
  title = "",
  targetUrl = "index.html",
  sourceCollection = "",
  sourceId = "",
  sourcePage = "",
  mergeOnExistingId = true
} = {}) {
  if (!db) return null;

  const cleanTitle = String(title || "").trim();
  const shortTitle = cleanTitle.length > 100
    ? cleanTitle.slice(0, 97).trim() + "..."
    : cleanTitle;

  const payload = {
    type,
    icon,
    badge,
    actor: String(actor || getPortalActorName(user)).trim(),
    actionText: String(actionText || "додав запис").trim(),
    title: shortTitle,
    targetUrl,
    sourceCollection,
    sourceId,
    sourcePage,
    userId: user?.uid || "",
    actorEmail: user?.email || "",
    hidden: false,
    createdAt: serverTimestamp()
  };

  if (sourceCollection && sourceId) {
    const docId = buildActivityDocId(sourceCollection, sourceId);
    await setDoc(doc(db, "activity_feed", docId), payload, { merge: mergeOnExistingId });
    return docId;
  }

  const created = await addDoc(collection(db, "activity_feed"), payload);
  return created.id;
}

/**
 * Видаляє пов'язану подію з activity_feed перед або після видалення основного документа.
 */
export async function removeMirroredActivityEvent(db, sourceCollection, sourceId) {
  if (!db || !sourceCollection || !sourceId) return;
  const docId = buildActivityDocId(sourceCollection, sourceId);
  try {
    await deleteDoc(doc(db, "activity_feed", docId));
  } catch (err) {
    console.warn("Не вдалося видалити подію з activity_feed:", err.message);
  }
}