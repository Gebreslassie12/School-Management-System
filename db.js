
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  runTransaction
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
   GET ETHIOPIAN CALENDAR YEAR
   Ethiopian New Year: Meskerem 1
========================================= */

function getEthiopianYear() {
  const formatter = new Intl.DateTimeFormat(
    "en-US-u-ca-ethiopic",
    { year: "numeric" }
  );

  const parts = formatter.formatToParts(new Date());

  const yearPart = parts.find(
    part => part.type === "year"
  );

  if (!yearPart) {
    throw new Error("Unable to determine Ethiopian calendar year.");
  }

  return Number(yearPart.value);
}

/* =========================================
   ADD RECORD WITH AUTOMATIC ID
   Separate counters for students and teachers
========================================= */

export async function addRecordWithAutoId(
  name,
  data,
  idField = "code"
) {
  validateRecordData(data);

  if (name !== "students" && name !== "teachers") {
    throw new Error("Automatic ID is only for students and teachers.");
  }

  if (idField !== "code") {
    throw new Error("Invalid automatic ID field.");
  }

  const user = auth.currentUser;

  if (!user) {
    throw new Error("Please login first.");
  }

  const year = getEthiopianYear();

  const recordsRef = getSchoolCollection(name);

  const counterRef = doc(
    db,
    "schools",
    user.uid,
    "idCounters",
    `${name}-${year}`
  );

  return await runTransaction(db, async transaction => {

    const counterSnapshot = await transaction.get(counterRef);

    const recordsSnapshot = await transaction.get(recordsRef);

    let highestNumber = counterSnapshot.exists()
      ? Number(counterSnapshot.data().lastNumber) || 0
      : 0;

    const pattern = new RegExp(`^(\\d+)\\/${year}$`);

    recordsSnapshot.docs.forEach(item => {
      const record = item.data();
      const existingCode = String(record.code || "").trim();

      const match = existingCode.match(pattern);

      if (match) {
        highestNumber = Math.max(
          highestNumber,
          Number(match[1])
        );
      }
    });

    const nextNumber = highestNumber + 1;

    const generatedId =
      String(nextNumber).padStart(3, "0") +
      "/" +
      year;

    const newRecordRef = doc(recordsRef);

    transaction.set(newRecordRef, {
      ...data,
      [idField]: generatedId,
      createdAt: serverTimestamp()
    });

    transaction.set(counterRef, {
      lastNumber: nextNumber,
      year: year,
      updatedAt: serverTimestamp()
    });

    return {
      id: newRecordRef.id,
      code: generatedId
    };
  });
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
