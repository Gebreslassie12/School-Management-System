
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

/* =========================================
   ALLOWED COLLECTIONS
========================================= */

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

/* =========================================
   VALIDATE COLLECTION NAME
========================================= */

function validateCollectionName(name) {
  if (!allowedCollections.includes(name)) {
    throw new Error("Invalid collection name.");
  }
}

/* =========================================
   GET CURRENT SCHOOL COLLECTION
========================================= */

function getSchoolCollection(name) {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login first.");
  }

  validateCollectionName(name);

  return collection(
    db,
    "schools",
    user.uid,
    name
  );
}

/* =========================================
   GET SCHOOL DOCUMENT
========================================= */

function getSchoolDocument(name, id) {
  if (typeof id !== "string" || !id.trim()) {
    throw new Error("A valid document ID is required.");
  }

  return doc(
    getSchoolCollection(name),
    id
  );
}

/* =========================================
   VALIDATE RECORD DATA
========================================= */

function validateRecordData(data) {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error("Invalid record data.");
  }
}

/* =========================================
   ADD NEW RECORD
========================================= */

export async function addRecord(name, data) {
  validateRecordData(data);

  const record = {
    ...data,
    createdAt: serverTimestamp()
  };

  return await addDoc(
    getSchoolCollection(name),
    record
  );
}

/* =========================================
   GET ALL RECORDS
========================================= */

export async function getRecords(name) {
  const snapshot = await getDocs(
    getSchoolCollection(name)
  );

  return snapshot.docs.map(item => ({
    ...item.data(),
    id: item.id
  }));
}

/* =========================================
   UPDATE EXISTING RECORD
========================================= */

export async function updateRecord(name, id, data) {
  validateRecordData(data);

  return await updateDoc(
    getSchoolDocument(name, id),
    data
  );
}

/* =========================================
   DELETE RECORD
========================================= */

export async function deleteRecord(name, id) {
  return await deleteDoc(
    getSchoolDocument(name, id)
  );
}

/* =========================================
   FIND RECORDS BY FIELD
========================================= */

export async function findRecords(name, field, value) {
  if (typeof field !== "string" || !field.trim()) {
    throw new Error("A valid field name is required.");
  }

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
