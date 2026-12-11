
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { db, auth } from "./firebase.js";

const allowedCollections = [
  "students",
  "teachers",
  "classes",
  "attendance",
  "exams",
  "results",
  "performance",
  "markLists",
  "performanceAreas"
];

// Get the current school's collection
function getSchoolCollection(name) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login first.");
  }

  if (!allowedCollections.includes(name)) {
    throw new Error("Invalid collection name.");
  }

  return collection(db, "schools", user.uid, name);
}

// Get a document from the current school's collection
function getSchoolDocument(name, id) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login first.");
  }

  if (!allowedCollections.includes(name)) {
    throw new Error("Invalid collection name.");
  }

  if (!id) {
    throw new Error("Document ID is required.");
  }

  return doc(db, "schools", user.uid, name, id);
}

// Add a new record
export async function addRecord(name, data) {
  return await addDoc(getSchoolCollection(name), {
    ...data,
    createdAt: serverTimestamp()
  });
}

// Get all records
export async function getRecords(name) {
  const snapshot = await getDocs(getSchoolCollection(name));

  return snapshot.docs.map(item => ({
    ...item.data(),
    id: item.id
  }));
}

// Update an existing record
export async function updateRecord(name, id, data) {
  return await updateDoc(
    getSchoolDocument(name, id),
    data
  );
}

// Delete a record
export async function deleteRecord(name, id) {
  return await deleteDoc(
    getSchoolDocument(name, id)
  );
}

// Find records by a specific field
export async function findRecords(name, field, value) {
  const q = query(
    getSchoolCollection(name),
    where(field, "==", value)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map(item => ({
    ...item.data(),
    id: item.id
  }));
}
