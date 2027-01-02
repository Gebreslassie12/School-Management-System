import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { auth } from "./firebase.js";
import {
  addRecord,
  addRecordWithAutoId,
  getRecords,
  updateRecord,
  deleteRecord
} from "./db.js";
const $ = selector => document.querySelector(selector);
let currentUser = null;
let attendanceSaving = false;
let performanceSaving = false;
let examSaving = false;
let resultSaving = false;
let editingPerformanceId = null;
let editingResultId = null;
let editingMarkListId = null;
let editingAttendanceId = null;
let markListSaving = false;
let markListExamTypes = [];
let performanceAreas = [
  "Student Progress",
  "Syllabus Coverage",
  "Lesson Preparation",
  "Punctuality",
  "Classroom Performance",
  "Assessment"
];
let performanceAreaIds = [];

const ratingOptions = [
  { value: 4, label: "Excellent" },
  { value: 3, label: "Very Good" },
  { value: 2, label: "Satisfactory" },
  { value: 1, label: "Low" }
];
const pages = {
  dashboard: `
    <h2>Dashboard</h2>
    <div class="cards">
      <div class="card">
        <h3>Students</h3>
        <div class="number" id="studentCount">0</div>
      </div>
      <div class="card">
        <h3>Teachers</h3>
        <div class="number" id="teacherCount">0</div>
      </div>
      <div class="card">
        <h3>Classes</h3>
        <div class="number" id="classCount">0</div>
      </div>
    </div>
    <div class="panel">
      <h3>Welcome</h3>
      <p>Welcome to School Management System.</p>
    </div>
  `,  
students: `
  <h2>Student Management</h2>
  <div class="panel">
    <h3>Register Student</h3>
    <label>Student Full Name</label>
    <input id="studentName" placeholder="Student full name">
    <label>Student ID</label>
    <input id="studentId" placeholder="Student ID">
    <label>Class</label>
    <select id="studentClass">
      <option value="">Loading classes...</option>
    </select>
    <label>Age</label>
    <input id="studentAge" type="number" min="1" max="100" placeholder="Age">
    <label>Sex</label>
    <select id="studentSex">
      <option value="">Select sex</option>
      <option value="Male">Male</option>
      <option value="Female">Female</option>
    </select>
    <input type="hidden" id="editingStudentId">
    <button id="addStudentButton" onclick="addStudent()">
      Add Student
    </button>
    <button id="updateStudentButton" onclick="updateStudent()" style="display:none;">
      Update Student
    </button>
    <button id="cancelStudentButton" onclick="cancelStudentEdit()" style="display:none;">
      Cancel
    </button>
    <p id="studentMessage"></p>
    <div id="studentList"></div>
  </div>
`,
teachers: `
  <h2>Teacher Management</h2>
  <div class="panel">
    <h3>Register Teacher</h3>
    <label>Teacher Full Name</label>
    <input id="teacherName" placeholder="Teacher full name">
    <label>Teacher ID</label>
    <input id="teacherId" placeholder="Teacher ID">
    <input type="hidden" id="editingTeacherId">
    <button id="addTeacherButton" onclick="addTeacher()">
      Add Teacher
    </button>
    <button id="updateTeacherButton"
      onclick="updateTeacher()" style="display:none;">
      Update Teacher
    </button>
    <button id="cancelTeacherButton"
      onclick="cancelTeacherEdit()" style="display:none;">
      Cancel
    </button>
    <p id="teacherMessage"></p>
    <div id="teacherList"></div>
  </div>
`,
  classes: `
    <h2>Classes & Subjects</h2>
    <div class="panel">
      <h3>Class Management</h3>
      <input id="className" placeholder="Class name (e.g. Grade 9A)">
      <button onclick="addClass()">Add Class</button>
      <p id="classMessage"></p>
      <div id="classList"></div>
    </div>
  `,
  performance: `
    <h2>Teacher Performance Evaluation</h2>
    <div class="panel">
      <h3>Teacher Information</h3>
      <label>Select Teacher</label>
      <select id="performanceTeacher">
        <option value="">Loading teachers...</option>
      </select>
      <label>Department / Subject</label>
      <input id="performanceDepartment" placeholder="Department or subject">
      <label>Evaluation Date</label>
      <input type="date" id="performanceDate">
      <label>Academic Year</label>
      <input id="performanceYear" placeholder="e.g. 2019 E.C.">
    </div>
    <div class="panel">
      <h3>Performance Evaluation Criteria</h3>
      <p>Select one rating for every performance area.</p>
      <div id="performanceAreas"></div>
      <hr>
      <h3>Add Performance Area</h3>
      <input id="newPerformanceArea" placeholder="Enter additional performance area">
      <button onclick="addPerformanceArea()">Add Performance Area</button>
      <p id="areaMessage"></p>
    </div>
    <div class="panel">
      <h3>Overall Performance Result</h3>
      <p>Total Score: <strong id="performanceTotal">0</strong></p>
      <p>Maximum Score: <strong id="performanceMaximum">0</strong></p>
      <p>Average: <strong id="performanceAverage">0</strong></p>
      <p>Percentage: <strong id="performancePercentage">0%</strong></p>
      <p>Overall Rating: <strong id="performanceOverall">Not evaluated</strong></p>
    </div>
    <div class="panel">
      <h3>Teacher's Strengths</h3>
      <textarea id="teacherStrengths" placeholder="Describe the teacher's strengths"></textarea>
      <h3>Areas for Improvement</h3>
      <textarea id="teacherImprovements" placeholder="Describe areas that need improvement"></textarea>
      <h3>Recommendations</h3>
      <textarea id="teacherRecommendations" placeholder="Write recommendations"></textarea>
    </div>
    <div class="panel">
      <h3>Department Head's Comment</h3>
      <textarea id="departmentComment" placeholder="Department head comment"></textarea>
      <input id="departmentHeadName" placeholder="Department head full name">
      <input id="departmentHeadSignature" placeholder="Signature">
      <label>Date</label>
      <input type="date" id="departmentHeadDate">
    </div>
    <div class="panel">
      <h3>Deputy Principal's Comment</h3>
      <textarea id="deputyComment" placeholder="Deputy principal comment"></textarea>
      <input id="deputyName" placeholder="Deputy principal full name">
      <input id="deputySignature" placeholder="Signature">
      <label>Date</label>
      <input type="date" id="deputyDate">
    </div>
    <div class="panel">
      <h3>Principal's Comment</h3>
      <textarea id="principalComment" placeholder="Principal comment"></textarea>
      <input id="principalName" placeholder="Principal full name">
      <input id="principalSignature" placeholder="Signature">
      <label>Date</label>
      <input type="date" id="principalDate">
    </div>
    <div class="panel">
      <h3>Teacher's Acknowledgement</h3>
      <textarea id="teacherComment" placeholder="Teacher's comment or response"></textarea>
      <input id="teacherSignature" placeholder="Teacher signature">
      <label>Date</label>
      <input type="date" id="teacherSignatureDate">
    </div>
    <div class="panel">
      <h3>Evaluator Information</h3>
      <input id="evaluatorName" placeholder="Evaluator full name">
      <input id="evaluatorPosition" placeholder="Evaluator position">
    </div>
    <div class="panel">
      <button id="savePerformanceButton" onclick="savePerformance()">Save Evaluation</button>
      <button id="cancelPerformanceEdit" onclick="cancelPerformanceEdit()" style="display:none;">Cancel Update</button>
      <p id="performanceMessage"></p>
    </div>
    <div class="panel">
      <h3>Saved Teacher Evaluations</h3>
      <div id="performanceList">Loading...</div>
    </div>
  `,
attendance: `
  <h2>Attendance</h2>

  <div class="panel">
    <h3>Class Attendance</h3>

    <label>Select Class</label>
    <select id="classAttendanceClass"
      onchange="loadClassAttendanceStudents()">
      <option value="">Loading classes...</option>
    </select>

    <label>Attendance Date</label>
    <input type="date" id="classAttendanceDate">

    <button type="button" onclick="loadClassAttendanceStudents()">
      Load Students
    </button>

    <div style="overflow-x:auto; margin-top:15px;">
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Student Name</th>
            <th>Student ID</th>
            <th>Attendance Status</th>
          </tr>
        </thead>
        <tbody id="classAttendanceBody">
          <tr><td colspan="4">Select a class first.</td></tr>
        </tbody>
      </table>
    </div>

    <button type="button" id="saveClassAttendanceButton"
      onclick="saveClassAttendance()">
      Save Class Attendance
    </button>

    <p id="classAttendanceMessage"></p>
<div id="classAttendanceRecords"></div>

<div class="panel">
  <h3>Individual Attendance</h3>

    <label>Attendance for</label>
    <select id="attendanceType" onchange="loadAttendanceNames()">
      <option value="students">Students</option>
      <option value="teachers">Teachers</option>
    </select>

    <label>Name</label>
    <select id="attendancePerson">
      <option value="">Loading names...</option>
    </select>

    <label>Date</label>
    <input type="date" id="attendanceDate">

    <label>Status</label>
    <select id="attendanceStatus">
      <option value="Present">Present</option>
      <option value="Absent">Absent</option>
      <option value="Late">Late</option>
    </select>

    <button id="saveAttendanceButton" onclick="saveAttendance()">
      Save Attendance
    </button>

    <p id="attendanceMessage"></p>
    <div id="attendanceList"></div>
  </div>
`,
  

  results: `
    <h2>Exams & Results</h2>

    <div class="panel">
      <h3>Create New Exam</h3>

      <label>Exam Name</label>
      <input id="examName" placeholder="e.g. Mid Examination">

      <label>Class</label>
      <select id="examClass">
        <option value="">Loading classes...</option>
      </select>

      <label>Subject</label>
      <input id="examSubject" placeholder="e.g. Mathematics">

      <label>Semester</label>
      <select id="examSemester">
        <option value="">Select Semester</option>
        <option value="Semester 1">Semester 1</option>
        <option value="Semester 2">Semester 2</option>
      </select>

      <label>Exam Date</label>
      <input type="date" id="examDate">

      <label>Total Marks</label>
      <input type="number" id="examTotalMarks" min="1" step="0.01" placeholder="e.g. 100">

      <button id="saveExamButton" onclick="saveExam()">Create Exam</button>
      <p id="examMessage"></p>
    </div>

    <div class="panel">
      <h3>Saved Examinations</h3>
      <div id="examList">Loading exams...</div>
    </div>


    <div class="panel">
      <h3>Enter Student Results</h3>

      <label>Select Examination</label>
      <select id="resultExam" onchange="loadExamDetails()">
        <option value="">Select an examination</option>
      </select>

      <div id="selectedExamInfo"></div>

      <label>Select Student</label>
      <select id="resultStudent">
        <option value="">Select an examination first</option>
      </select>

      <label>Marks Obtained</label>
      <input type="number" id="resultMarks" min="0" step="0.01" placeholder="Enter marks">

      <button id="saveResultButton" onclick="saveResult()">Save Result</button>
      <button id="cancelResultEdit" onclick="cancelResultEdit()" style="display:none;">Cancel Update</button>

      <p id="resultMessage"></p>
    </div>


        <div class="panel">
      <h3>Student Results</h3>

      <label>Filter by Examination</label>
      <select id="filterResultsExam" onchange="loadResults()">
        <option value="">All examinations</option>
      </select>

      <div id="resultsList">Loading results...</div>
    </div>
    

    <div class="panel">
      <h3>Continuous Assessment & Final Examination Mark List</h3>

     <label>Select Class</label>
<select id="markListClass" onchange="loadMarkListStudents()">
  <option value="">Select Class</option>
</select>

      <label>Subject</label>
      <input id="markListSubject" placeholder="Enter Subject">

      <label>Period</label>
      <input id="markListPeriod" placeholder="e.g. Semester 1">
<p id="markListMessage"></p>


<label>Saved Mark Lists</label>
<select id="savedMarkLists" onchange="editMarkList(true)">
  <option value="">Select saved mark list</option>
</select>

<div style="margin: 12px 0;">
<button type="button" onclick="editMarkList()">
  Edit Mark List
</button>
  <button type="button" onclick="saveMarkList()">
    Save Mark List
  </button>

  <button type="button" onclick="printMarkList()">
    Print Mark List
  </button>

  <button type="button" onclick="exportMarkListCSV()">
    Export CSV
  </button>

  <button type="button" onclick="cancelMarkListEdit()">
    Cancel Edit
  </button>
</div>


<div style="overflow-x:auto;">
        <table>
<thead>
  <tr id="assessmentMarkHead">
    <th>No.</th>
    <th>Student Name</th>
    <th>Student ID</th>
    <th>Sex</th>
    <th>Age</th>
    <th>Short Test 1 /5</th>
    <th>Short Test 2 /5</th>
    <th>Short Test 3 /5</th>
    <th>Activity /5</th>
    <th>Homework /5</th>
    <th>Mid Exam /25</th>
    <th>CA /50</th>
    <th>Final Exam /50</th>
    <th>Total /100</th>
    <th>Grade</th>
    <th>Remark</th>
  </tr>
</thead>
  <tbody id="assessmentMarkBody">
    <tr>
     <td colspan="16">Select a class first.</td>
    </tr>
  </tbody>
</table>
      </div>
    </div>
  `,
  
  
    reports: `
    <h2>School Reports</h2>

    <div class="panel">
      <h3>Generate School Report</h3>

      <label>Report Type</label>
      <select id="reportType" onchange="changeReportType()">
        <option value="overview">School Overview</option>
        <option value="attendance">Attendance Report</option>
        <option value="results">Examination Results</option>
        <option value="performance">Teacher Performance</option>
        <option value="marklist">Examination Mark List</option>
      </select>

      <div id="reportDateFilters">
        <label>From Date</label>
        <input type="date" id="reportFromDate">

        <label>To Date</label>
        <input type="date" id="reportToDate">
      </div>

      <button onclick="generateReport()">Generate Report</button>
      <button onclick="printReport()">Print / Save PDF</button>

      <h3>Send or Share Report</h3>
      <div class="report-share-actions">
        <button type="button" onclick="emailReport()">Gmail / Email</button>
        <button type="button" onclick="whatsappReport()">WhatsApp</button>
        <button type="button" onclick="telegramReport()">Telegram</button>
        <button type="button" onclick="shareReport()">Share</button>
      </div>
      <p><small>To send the report as a PDF attachment: first choose Print / Save PDF, save the PDF, then attach it in Gmail, WhatsApp or Telegram.</small></p>

      <p id="reportMessage"></p>
    </div>

    <div class="panel">
      <div id="reportOutput">
        <p>Select a report type and click Generate Report.</p>
      </div>
    </div>
  `,

  settings: `
    <h2>Settings</h2>

    <div class="panel">
      
<h3>Exam Types Management</h3>

<label>Exam Type Name</label>
<input id="examTypeName" placeholder="e.g. Short Test 1">

<label>Maximum Marks</label>
<input id="examTypeMaxMarks" type="number" min="1" step="0.01"
  placeholder="e.g. 5">

<label>Assessment Section</label>
<select id="examTypeSection">
  <option value="CA">Continuous Assessment (CA)</option>
  <option value="Final">Final Examination</option>
</select>

<button type="button" id="saveExamTypeButton" onclick="saveExamType()">
  Add Exam Type
</button>

<button type="button" id="cancelExamTypeEditButton"
  onclick="cancelEditExamType()" style="display:none;">
  Cancel Edit
</button>

<p id="examTypeMessage"></p>
</div>

<div class="panel">
  <h3>Configured Exam Types</h3>
  <div id="examTypesList">Loading exam types...</div>
</div>

  `,
};

/* GENERAL HELPERS */

/* GENERAL HELPERS */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function showPage(page, button) {
  if (!pages[page]) return;

  $("#content").innerHTML = pages[page];

  document.querySelectorAll("nav button").forEach(btn => {
    btn.classList.remove("active");
  });

  if (button) button.classList.add("active");

  if (page === "students") {
    loadStudents();
    loadStudentClasses();
  }

  if (page === "teachers") loadTeachers();
  if (page === "classes") loadClasses();
  if (page === "dashboard") loadDashboard();

  if (page === "attendance") {
    const attendanceDate = $("#attendanceDate");
    if (attendanceDate) {
      attendanceDate.value = getLocalDate();
    }

    const classAttendanceDate = $("#classAttendanceDate");
    if (classAttendanceDate) {
      classAttendanceDate.value = getLocalDate();
    }

    loadAttendanceNames();
    loadAttendanceRecords();
    loadClassAttendanceClasses();
    loadClassAttendanceRecords();
  }

  if (page === "performance") {
    $("#performanceDate").value = getLocalDate();
    loadPerformanceAreas();
    loadPerformanceTeachers();
    loadPerformanceRecords();
    updatePerformanceScore();
  }

  if (page === "results") {
    $("#examDate").value = getLocalDate();
    loadExamClasses();
    loadExams();
    loadExamOptions();
    loadResults();
    loadMarkListClasses();
    loadSavedMarkLists();
  }

   if (page === "reports") {
    changeReportType();
  }

  if (page === "settings") {
    loadExamTypes();
  }
}

/* STUDENTS, TEACHERS AND CLASSES */




async function displayRecords(collectionName, elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const t = {
    loading: "Loading...",
    empty: "No records found.",
    edit: "Edit",
    delete: "Delete",
    unable: "Unable to load records."
  };

  element.textContent = t.loading;

  try {
    const records = await getRecords(collectionName);

    if (!records.length) {
      element.innerHTML = `<p>${t.empty}</p>`;
      return;
    }

    element.innerHTML = records.map(record => `
      <div class="panel">
        <strong>${escapeHTML(record.name || "")}</strong>
        <p>${escapeHTML(record.code || "")}</p>

        ${collectionName === "students"
          ? `<button onclick="editStudent('${escapeHTML(record.id)}')">${t.edit}</button>`
          : ""}

        ${collectionName === "teachers"
          ? `<button onclick="editTeacher('${escapeHTML(record.id)}')">${t.edit}</button>`
          : ""}

        <button onclick="removeRecord('${escapeHTML(record.id)}','${collectionName}')">
          ${t.delete}
        </button>
      </div>
    `).join("");

  } catch (error) {
    console.error(error);
    element.textContent = t.unable;
  }
}

async function loadStudents() {
  await displayRecords("students", "studentList");
}

async function loadTeachers() {
  await displayRecords("teachers", "teacherList");
}

async function loadClasses() {
  await displayRecords("classes", "classList");
}

async function loadDashboard() {
  try {
    const [students, teachers, classes] = await Promise.all([
      getRecords("students"),
      getRecords("teachers"),
      getRecords("classes")
    ]);

    if ($("#studentCount")) $("#studentCount").textContent = students.length;
    if ($("#teacherCount")) $("#teacherCount").textContent = teachers.length;
    if ($("#classCount")) $("#classCount").textContent = classes.length;

  } catch (error) {
    console.error(error);
  }
}

async function saveRecord(collectionName, name, code, messageId, reloadFunction) {
  const message = document.getElementById(messageId);

  if (!name.trim()) {
    message.textContent = "Please enter a name.";
    return false;
  }

  try {
    await addRecord(collectionName, {
      name: name.trim(),
      code: code.trim()
    });

    message.textContent = "Saved successfully!";
    await reloadFunction();
    await loadDashboard();

    return true;

  } catch (error) {
    console.error(error);
    message.textContent = "Error: " + error.message;
    return false;
  }
}

async function editStudent(id) {
  try {
    const students = await getRecords("students");
    const student = students.find(item => String(item.id) === String(id));

    if (!student) {
      alert("Student not found.");
      return;
    }

    $("#studentName").value = student.name || "";
    $("#studentId").value = student.code || "";
    $("#studentClass").value = student.className || "";
    $("#studentAge").value = student.age ?? "";
    $("#studentSex").value = student.sex || "";
    $("#editingStudentId").value = student.id;

    $("#addStudentButton").style.display = "none";
    $("#updateStudentButton").style.display = "inline-block";
    $("#cancelStudentButton").style.display = "inline-block";
    $("#studentMessage").textContent = "Editing student information.";

  } catch (error) {
    console.error(error);
    alert("Unable to edit student: " + error.message);
  }
}

async function updateStudent() {
  const id = $("#editingStudentId")?.value || "";
  const name = $("#studentName")?.value.trim() || "";
  const code = $("#studentId")?.value.trim() || "";
  const className = $("#studentClass")?.value || "";
  const ageValue = $("#studentAge")?.value || "";
  const sex = $("#studentSex")?.value || "";
  const message = $("#studentMessage");

  if (!id || !name || !code || !className || !ageValue || !sex) {
    if (message) message.textContent = "Please complete all student fields.";
    return;
  }

  try {
    const students = await getRecords("students");

    const duplicate = students.some(student =>
      String(student.id) !== String(id) &&
      String(student.code || "").trim().toLowerCase() === code.toLowerCase()
    );

    if (duplicate) {
      message.textContent = "This Student ID already exists. Please use a different ID.";
      return;
    }

    await updateRecord("students", id, {
      name,
      code,
      className,
      age: Number(ageValue),
      sex
    });

    await loadStudents();
    await loadDashboard();
    cancelStudentEdit();

    if (message) message.textContent = "Student updated successfully.";

  } catch (error) {
    console.error(error);
    if (message) message.textContent = "Update error: " + error.message;
  }
}

function cancelStudentEdit() {
  ["#studentName", "#studentId", "#studentAge"].forEach(selector => {
    if ($(selector)) $(selector).value = "";
  });

  if ($("#studentClass")) $("#studentClass").value = "";
  if ($("#studentSex")) $("#studentSex").value = "";
  if ($("#editingStudentId")) $("#editingStudentId").value = "";

  if ($("#addStudentButton")) $("#addStudentButton").style.display = "inline-block";
  if ($("#updateStudentButton")) $("#updateStudentButton").style.display = "none";
  if ($("#cancelStudentButton")) $("#cancelStudentButton").style.display = "none";
  if ($("#studentMessage")) $("#studentMessage").textContent = "";
}



async function addStudent() {
  const name = $("#studentName")?.value.trim() || "";
  const className = $("#studentClass")?.value || "";
  const ageValue = $("#studentAge")?.value || "";
  const sex = $("#studentSex")?.value || "";
  const message = $("#studentMessage");

  if (!name || !className || !ageValue || !sex) {
    if (message) {
      message.textContent = "Please complete all student fields.";
    }
    return;
  }

  try {
    // Generate and save a unique Ethiopian-calendar Student ID
    const result = await addRecordWithAutoId("students", {
      name,
      className,
      age: Number(ageValue),
      sex
    });

    const code = result.code;

    if (message) {
      message.textContent =
        "Student registered successfully. Student ID: " + code;
    }

    ["#studentName", "#studentId", "#studentAge"].forEach(id => {
      const el = $(id);
      if (el) el.value = "";
    });

    if ($("#studentClass")) $("#studentClass").value = "";
    if ($("#studentSex")) $("#studentSex").value = "";

    await loadStudents();
    await loadDashboard();

  } catch (error) {
    console.error(error);

    if (message) {
      message.textContent = "Error: " + error.message;
    }
  }
}

async function loadStudentClasses() {
  const select = $("#studentClass");
  if (!select) return;

  try {
    const classes = await getRecords("classes");

    if (!classes.length) {
      select.innerHTML =
        `<option value="">Register a class first</option>`;
      return;
    }

    select.innerHTML =
      `<option value="">Select Class</option>` +
      classes.map(c => `
        <option value="${escapeHTML(c.name || "")}">
          ${escapeHTML(c.name || "")}
        </option>
      `).join("");

  } catch (error) {
    console.error(error);

    select.innerHTML =
      `<option value="">Unable to load classes</option>`;
  }
}




async function addTeacher() {
  const name = $("#teacherName")?.value.trim() || "";
  const message = $("#teacherMessage");

  if (!name) {
    if (message) {
      message.textContent = "Please enter teacher name.";
    }
    return;
  }

  try {
    // Generate and save a unique Ethiopian-calendar Teacher ID
    const result = await addRecordWithAutoId("teachers", {
      name
    });

    const code = result.code;

    if (message) {
      message.textContent =
        "Teacher registered successfully. Teacher ID: " + code;
    }

    if ($("#teacherName")) $("#teacherName").value = "";
    if ($("#teacherId")) $("#teacherId").value = "";

    await loadTeachers();
    await loadDashboard();

  } catch (error) {
    console.error(error);

    if (message) {
      message.textContent = "Error: " + error.message;
    }
  }
}

async function editTeacher(id) {
  try {
    const teachers = await getRecords("teachers");
    const teacher = teachers.find(item =>
      String(item.id) === String(id)
    );

    if (!teacher) {
      alert("Teacher not found.");
      return;
    }

    $("#teacherName").value = teacher.name || "";
    $("#teacherId").value = teacher.code || "";
    $("#editingTeacherId").value = teacher.id;

    $("#addTeacherButton").style.display = "none";
    $("#updateTeacherButton").style.display = "inline-block";
    $("#cancelTeacherButton").style.display = "inline-block";

    $("#teacherMessage").textContent = "Editing teacher information.";

  } catch (error) {
    console.error(error);
    alert("Unable to edit teacher: " + error.message);
  }
}

async function updateTeacher() {
  const id = $("#editingTeacherId")?.value || "";
  const name = $("#teacherName")?.value.trim() || "";
  const code = $("#teacherId")?.value.trim() || "";
  const message = $("#teacherMessage");

  if (!id || !name || !code) {
    message.textContent = "Please enter teacher name and ID.";
    return;
  }

  try {
    const teachers = await getRecords("teachers");

    const duplicate = teachers.some(teacher =>
      String(teacher.id) !== String(id) &&
      String(teacher.code || "").trim().toLowerCase() ===
      code.toLowerCase()
    );

    if (duplicate) {
      message.textContent =
        "This Teacher ID already exists. Please use a different ID.";
      return;
    }

    await updateRecord("teachers", id, {
      name,
      code
    });

    await loadTeachers();
    await loadDashboard();
    cancelTeacherEdit();

    message.textContent = "Teacher updated successfully.";

  } catch (error) {
    console.error(error);
    message.textContent = "Update error: " + error.message;
  }
}

function cancelTeacherEdit() {
  $("#teacherName").value = "";
  $("#teacherId").value = "";
  $("#editingTeacherId").value = "";

  $("#addTeacherButton").style.display = "inline-block";
  $("#updateTeacherButton").style.display = "none";
  $("#cancelTeacherButton").style.display = "none";

  $("#teacherMessage").textContent = "";
}


async function addClass() {
  const saved = await saveRecord(
    "classes",
    $("#className").value,
    "",
    "classMessage",
    loadClasses
  );

  if (saved) $("#className").value = "";
}

/* TEACHER PERFORMANCE */

async function loadPerformanceTeachers() {
  const select = $("#performanceTeacher");
  if (!select) return;

  select.innerHTML = `<option value="">Loading teachers...</option>`;

  try {
    const teachers = await getRecords("teachers");

    if (!teachers.length) {
      select.innerHTML = `<option value="">No teachers found. Register first.</option>`;
      return;
    }

    // Remove duplicate teachers by Teacher ID.
    const uniqueTeachers = [];
    const seenTeacherIds = new Set();

    teachers.forEach(teacher => {
      const teacherId = String(teacher.code || "").trim().toLowerCase();

      const uniqueKey = teacherId || String(teacher.name || "")
        .trim()
        .toLowerCase();

      if (!uniqueKey || seenTeacherIds.has(uniqueKey)) return;

      seenTeacherIds.add(uniqueKey);
      uniqueTeachers.push(teacher);
    });

    select.innerHTML = `
      <option value="">Select Teacher</option>
      ${uniqueTeachers.map(teacher => `
        <option value="${escapeHTML(teacher.id)}"
          data-name="${escapeHTML(teacher.name)}"
          data-code="${escapeHTML(teacher.code || "")}">
          ${escapeHTML(teacher.name)}
          ${teacher.code ? " — " + escapeHTML(teacher.code) : ""}
        </option>
      `).join("")}
    `;

  } catch (error) {
    console.error(error);
    select.innerHTML = `<option value="">Unable to load teachers.</option>`;
  }
}
async function loadPerformanceAreas() {
  const container = $("#performanceAreas");
  if (!container) return;

  container.textContent = "Loading performance areas...";

  const defaultAreas = [
    "Student Progress",
    "Syllabus Coverage",
    "Lesson Preparation",
    "Punctuality",
    "Classroom Performance",
    "Assessment"
  ];

  try {
    let records = await getRecords("performanceAreas");

    const initialized = records.some(
      item => item.recordType === "settings" &&
              item.key === "initialized"
    );

    let areaRecords = records.filter(
      item => item.recordType !== "settings" &&
              typeof item.name === "string" &&
              item.name.trim()
    );

    // Create the default criteria only on the first initialization.
    // The settings record prevents defaults returning after the user
    // intentionally deletes every criterion.
    if (!initialized) {
      if (areaRecords.length === 0) {
        for (const name of defaultAreas) {
          await addRecord("performanceAreas", {
            name,
            recordType: "area"
          });
        }
      }

      await addRecord("performanceAreas", {
        recordType: "settings",
        key: "initialized"
      });

      records = await getRecords("performanceAreas");
      areaRecords = records.filter(
        item => item.recordType !== "settings" &&
                typeof item.name === "string" &&
                item.name.trim()
      );
    }

    performanceAreas = areaRecords.map(item => item.name);
    performanceAreaIds = areaRecords.map(item => item.id);

    renderPerformanceAreas();
  } catch (error) {
    console.error("Unable to load performance areas:", error);
    container.textContent =
      "Unable to load performance areas: " + error.message;
  }
}


async function addPerformanceArea() {
  const input = $("#newPerformanceArea");
  const message = $("#areaMessage");
  if (!input || !message) return;

  if (editingPerformanceId) {
    message.textContent =
      "Finish editing the evaluation before changing performance areas.";
    return;
  }

  const area = input.value.trim();

  if (!area) {
    message.textContent = "Please enter a performance area.";
    return;
  }

  if (performanceAreas.some(
    item => item.toLowerCase() === area.toLowerCase()
  )) {
    message.textContent = "This performance area already exists.";
    return;
  }

  try {
    const newRecord = await addRecord("performanceAreas", {
      name: area,
      recordType: "area"
    });

    performanceAreas.push(area);
    performanceAreaIds.push(newRecord.id);

    input.value = "";
    message.textContent = "Performance area added successfully!";
    renderPerformanceAreas();
  } catch (error) {
    console.error(error);
    message.textContent = "Unable to add performance area: " + error.message;
  }
}


async function editPerformanceArea(index) {
  if (editingPerformanceId) {
    alert("Finish editing the evaluation first.");
    return;
  }

  const oldArea = performanceAreas[index];
  const areaId = performanceAreaIds[index];

  if (!oldArea || !areaId) {
    alert("Performance area not found. Please reload the page.");
    return;
  }

  const newArea = prompt("Edit Performance Area:", oldArea);
  if (newArea === null) return;

  const updatedArea = newArea.trim();

  if (!updatedArea) {
    alert("Performance area cannot be empty.");
    return;
  }

  if (performanceAreas.some((item, i) =>
    i !== index && item.toLowerCase() === updatedArea.toLowerCase()
  )) {
    alert("This performance area already exists.");
    return;
  }

  try {
    await updateRecord("performanceAreas", areaId, {
      name: updatedArea
    });

    performanceAreas[index] = updatedArea;
    renderPerformanceAreas();

    const message = $("#areaMessage");
    if (message) {
      message.textContent = "Performance area updated successfully!";
    }
  } catch (error) {
    console.error(error);
    alert("Unable to update performance area: " + error.message);
  }
}


async function deletePerformanceArea(index) {
  if (editingPerformanceId) {
    alert("Finish editing the evaluation first.");
    return;
  }

  const area = performanceAreas[index];
  const areaId = performanceAreaIds[index];

  if (!area || !areaId) {
    alert("Performance area not found. Please reload the page.");
    return;
  }

  if (!confirm(`Are you sure you want to delete "${area}"?`)) return;

  try {
    await deleteRecord("performanceAreas", areaId);

    performanceAreas.splice(index, 1);
    performanceAreaIds.splice(index, 1);

    renderPerformanceAreas();

    const message = $("#areaMessage");
    if (message) {
      message.textContent = "Performance area deleted successfully!";
    }
  } catch (error) {
    console.error(error);
    alert("Unable to delete performance area: " + error.message);
  }
}


function getPerformanceResult(percentage) {
  if (percentage >= 90) {
    return "Excellent";
  }

  if (percentage >= 75) {
    return "Very Good";
  }

  if (percentage >= 50) {
    return "Satisfactory";
  }

  return "Low";
}

function calculatePerformance() {
  const selects = document.querySelectorAll(".performance-rating");

  let total = 0;
  let completed = 0;

  selects.forEach(select => {
    if (select.value !== "") {
      total += Number(select.value);
      completed++;
    }
  });

  const maximum = selects.length * 4;
  const average = completed ? total / completed : 0;
  const percentage = maximum ? (total / maximum) * 100 : 0;

  let overall = "";

  if (completed === selects.length && selects.length > 0) {
    overall = getPerformanceResult(percentage);
  } else {
    overall = "Incomplete evaluation";
  }

  return {
    total,
    maximum,
    completed,
    average,
    percentage,
    overall
  };
}
function updatePerformanceScore() {
  if (!$("#performanceTotal")) return;

  const result = calculatePerformance();

  $("#performanceTotal").textContent = result.total;
  $("#performanceMaximum").textContent = result.maximum;
  $("#performanceAverage").textContent =
    result.average.toFixed(2);

  $("#performancePercentage").textContent =
    result.percentage.toFixed(1) + "%";

  $("#performanceOverall").textContent =
    getRatingLabel(result.overall);
}


function getPerformanceFormData() {
  const teacherSelect = $("#performanceTeacher");
  const selectedTeacher =
    teacherSelect.options[teacherSelect.selectedIndex];

  const result = calculatePerformance();

  const areas = Array.from(
    document.querySelectorAll(".performance-rating")
  ).map(select => ({
    name: select.dataset.area,
    score: Number(select.value),
    rating: ratingOptions.find(
      option => option.value === Number(select.value)
    )?.label || ""
  }));

  return {
    teacherId: teacherSelect.value,
    teacherName: selectedTeacher?.dataset.name || "",
    teacherCode: selectedTeacher?.dataset.code || "",
    department: $("#performanceDepartment").value.trim(),
    date: $("#performanceDate").value,
    academicYear: $("#performanceYear").value.trim(),
    areas,
    totalScore: result.total,
    maximumScore: result.maximum,
    average: Number(result.average.toFixed(2)),
    percentage: Number(result.percentage.toFixed(1)),
    overallRating: result.overall,
    strengths: $("#teacherStrengths").value.trim(),
    improvements: $("#teacherImprovements").value.trim(),
    recommendations: $("#teacherRecommendations").value.trim(),
    departmentComment: $("#departmentComment").value.trim(),
    departmentHeadName: $("#departmentHeadName").value.trim(),
    departmentHeadSignature: $("#departmentHeadSignature").value.trim(),
    departmentHeadDate: $("#departmentHeadDate").value,
    deputyComment: $("#deputyComment").value.trim(),
    deputyName: $("#deputyName").value.trim(),
    deputySignature: $("#deputySignature").value.trim(),
    deputyDate: $("#deputyDate").value,
    principalComment: $("#principalComment").value.trim(),
    principalName: $("#principalName").value.trim(),
    principalSignature: $("#principalSignature").value.trim(),
    principalDate: $("#principalDate").value,
    teacherComment: $("#teacherComment").value.trim(),
    teacherSignature: $("#teacherSignature").value.trim(),
    teacherSignatureDate: $("#teacherSignatureDate").value,
    evaluatorName: $("#evaluatorName").value.trim(),
    evaluatorPosition: $("#evaluatorPosition").value.trim()
  };
}


function renderPerformanceAreas() {
  const container = $("#performanceAreas");
  if (!container) return;

  container.innerHTML = performanceAreas.map((area, index) => `
    <div class="panel">
      <label>
        <strong>${index + 1}. ${escapeHTML(area)}</strong>
      </label>

      <div style="display:flex; gap:8px; margin:8px 0;">
        <button type="button"
          onclick="editPerformanceArea(${index})">
          Edit
        </button>

        <button type="button"
          onclick="deletePerformanceArea(${index})">
          Delete
        </button>
      </div>

      <select class="performance-rating"
        data-area="${escapeHTML(area)}"
        onchange="updatePerformanceScore()">

        <option value="">Select Rating</option>

        ${ratingOptions.map(option => `
          <option value="${option.value}">
            ${option.label}
          </option>
        `).join("")}

      </select>
    </div>
  `).join("");

  updatePerformanceScore();
}



function getRatingLabel(value) {
  const ratings = {
    4: "Excellent",
    3: "Very Good",
    2: "Satisfactory",
    1: "Low",

    "Excellent": "Excellent",
    "Very Good": "Very Good",
    "Satisfactory": "Satisfactory",
    "Low": "Low",

    "ኣዝዩ ልዑል": "Excellent",
    "ልዑል": "Very Good",
    "ኣዕጋቢ": "Satisfactory",
    "ትሑት": "Low"
  };

  return ratings[value] || value || "";
}


async function loadPerformanceRecords() {
  const element = $("#performanceList");
  if (!element) return;

  const t = {
    loading: "Loading evaluations...",
    noRecords: "No evaluations found.",
    unable: "Unable to load evaluations.",
    teacherId: "Teacher ID",
    date: "Date",
    department: "Department",
    areas: "Performance Areas and Results",
    number: "No.",
    area: "Performance Area",
    rating: "Rating",
    score: "Score",
    result: "Overall Performance Result",
    total: "Total Score",
    average: "Average",
    percentage: "Percentage",
    overall: "Overall Rating",
    strengths: "Teacher's Strengths",
    improvements: "Areas for Improvement",
    recommendations: "Recommendations",
    edit: "Edit / Update",
    print: "Print Evaluation",
    delete: "Delete"
  };

  element.textContent = t.loading;

  try {
    const records = await getRecords("performance");

    if (!records.length) {
      element.innerHTML = `<p>${t.noRecords}</p>`;
      return;
    }

    records.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );

    element.innerHTML = records.map(record => `
      <div class="panel">
        <h3>${escapeHTML(record.teacherName || "")}</h3>

        <p><strong>${t.teacherId}:</strong>
          ${escapeHTML(record.teacherCode || "")}
        </p>

        <p><strong>${t.date}:</strong>
          ${escapeHTML(record.date || "")}
        </p>

        <p><strong>${t.department}:</strong>
          ${escapeHTML(record.department || "")}
        </p>

        <h4>${t.areas}</h4>

        <table>
          <thead>
            <tr>
              <th>${t.number}</th>
              <th>${t.area}</th>
              <th>${t.rating}</th>
              <th>${t.score}</th>
            </tr>
          </thead>
          <tbody>
            ${(record.areas || []).map((area, index) => `
              <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(area.name || "")}</td>
                <td>${escapeHTML(getRatingLabel(area.rating))}</td>
                <td>${escapeHTML(area.score)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h4>${t.result}</h4>

        <p><strong>${t.total}:</strong>
          ${escapeHTML(record.totalScore)} /
          ${escapeHTML(record.maximumScore)}
        </p>

        <p><strong>${t.average}:</strong>
          ${escapeHTML(record.average)}
        </p>

        <p><strong>${t.percentage}:</strong>
          ${escapeHTML(record.percentage)}%
        </p>

        <p><strong>${t.overall}:</strong>
          ${escapeHTML(getRatingLabel(record.overallRating))}
        </p>

        <h4>${t.strengths}</h4>
        <p>${escapeHTML(record.strengths || "")}</p>

        <h4>${t.improvements}</h4>
        <p>${escapeHTML(record.improvements || "")}</p>

        <h4>${t.recommendations}</h4>
        <p>${escapeHTML(record.recommendations || "")}</p>

        <button onclick="editPerformance('${escapeHTML(record.id)}')">
          ${t.edit}
        </button>

        <button onclick="printPerformance('${escapeHTML(record.id)}')">
          ${t.print}
        </button>

        <button onclick="removeRecord('${escapeHTML(record.id)}','performance')">
          ${t.delete}
        </button>
      </div>
    `).join("");

  } catch (error) {
    console.error("Load performance records error:", error);
    element.textContent = t.unable;
  }
}




async function savePerformance() {
  if (performanceSaving) return;

  const message = $("#performanceMessage");
  const button = $("#savePerformanceButton");
  const evaluation = getPerformanceFormData();
  const result = calculatePerformance();

  if (!evaluation.teacherId) {
    if (message) message.textContent = "Please select a teacher.";
    return;
  }

  if (!evaluation.date) {
    if (message) message.textContent = "Please select an evaluation date.";
    return;
  }

  if (
    !result.completed ||
    result.completed !== document.querySelectorAll(".performance-rating").length
  ) {
    if (message) message.textContent = "Please rate all performance areas.";
    return;
  }

  performanceSaving = true;

  if (button) {
    button.disabled = true;
    button.textContent = editingPerformanceId
      ? "Updating..."
      : "Saving...";
  }

  try {
    if (editingPerformanceId) {
      await updateRecord(
        "performance",
        editingPerformanceId,
        evaluation
      );

      if (message) message.textContent = "Evaluation updated successfully!";
    } else {
      await addRecord("performance", evaluation);

      if (message) message.textContent = "Evaluation saved successfully!";
    }

    editingPerformanceId = null;

    await loadPerformanceAreas();

    const cancelButton = $("#cancelPerformanceEdit");
    if (cancelButton) {
      cancelButton.style.display = "none";
    }

    await loadPerformanceRecords();

  } catch (error) {
    console.error("Save performance error:", error);

    if (message) {
      message.textContent = "Error: " + error.message;
    }

  } finally {
    performanceSaving = false;

    if (button) {
      button.disabled = false;
      button.textContent = "Save Evaluation";
    }
  }
}


async function editPerformance(id) {
  try {
    const records = await getRecords("performance");
    const record = records.find(item => String(item.id) === String(id));

    if (!record) {
      alert("Evaluation not found.");
      return;
    }

    editingPerformanceId = id;
    await loadPerformanceTeachers();

    $("#performanceTeacher").value = record.teacherId || "";
    $("#performanceDepartment").value = record.department || "";
    $("#performanceDate").value = record.date || "";
    $("#performanceYear").value = record.academicYear || "";

    // Load the school's latest criteria, then merge them with the saved
    // evaluation snapshot. Existing scores stay attached to their original
    // areas; newly added areas appear with no rating selected yet.
    const currentAreaRecords = await getRecords("performanceAreas");
    const currentAreas = currentAreaRecords.filter(item =>
      item.recordType !== "settings" &&
      typeof item.name === "string" && item.name.trim()
    );

    const savedAreas = (record.areas || []).map(area =>
      typeof area === "string"
        ? { name: area, score: "", rating: "" }
        : { ...area, name: area.name }
    );

    const savedNames = new Set(savedAreas.map(area =>
      String(area.name || "").trim().toLowerCase()
    ));

    const mergedAreas = [...savedAreas];
    currentAreas.forEach(area => {
      const normalizedName = area.name.trim().toLowerCase();
      if (!savedNames.has(normalizedName)) {
        mergedAreas.push({ name: area.name, score: "", rating: "" });
        savedNames.add(normalizedName);
      }
    });

    performanceAreas = mergedAreas.map(area => area.name);
    performanceAreaIds = mergedAreas.map(area => {
      const current = currentAreas.find(item =>
        item.name.trim().toLowerCase() === String(area.name).trim().toLowerCase()
      );
      return current ? current.id : null;
    });

    renderPerformanceAreas();

    document.querySelectorAll(".performance-rating").forEach((select, index) => {
      const savedArea = mergedAreas[index];
      if (savedArea && savedArea.score !== undefined && savedArea.score !== null && savedArea.score !== "") {
        select.value = String(savedArea.score);
      }
    });

    updatePerformanceScore();

    const fields = {
      teacherStrengths: record.strengths,
      teacherImprovements: record.improvements,
      teacherRecommendations: record.recommendations,
      departmentComment: record.departmentComment,
      departmentHeadName: record.departmentHeadName,
      departmentHeadSignature: record.departmentHeadSignature,
      departmentHeadDate: record.departmentHeadDate,
      deputyComment: record.deputyComment,
      deputyName: record.deputyName,
      deputySignature: record.deputySignature,
      deputyDate: record.deputyDate,
      principalComment: record.principalComment,
      principalName: record.principalName,
      principalSignature: record.principalSignature,
      principalDate: record.principalDate,
      teacherComment: record.teacherComment,
      teacherSignature: record.teacherSignature,
      teacherSignatureDate: record.teacherSignatureDate,
      evaluatorName: record.evaluatorName,
      evaluatorPosition: record.evaluatorPosition
    };

    Object.entries(fields).forEach(([fieldId, value]) => {
      const field = document.getElementById(fieldId);
      if (field) field.value = value || "";
    });

    $("#savePerformanceButton").textContent = "Update Evaluation";
    $("#cancelPerformanceEdit").style.display = "inline-block";
    $("#performanceMessage").textContent = "Editing saved evaluation. Make changes and click Update Evaluation.";
    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (error) {
    console.error(error);
    alert("Unable to edit evaluation: " + error.message);
  }
}

function cancelPerformanceEdit() {
  editingPerformanceId = null;

  const activeButton = document.querySelector("nav button.active");
  showPage("performance", activeButton);
}

/* PRINT TEACHER PERFORMANCE EVALUATION */


async function printPerformance(id) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Popup blocked! Please allow popups for this website and try again.");
    return;
  }

  printWindow.document.open();
  printWindow.document.write(
    "<h2 style='font-family:Arial;text-align:center'>Preparing Teacher Evaluation...</h2>"
  );
  printWindow.document.close();

  try {
    const records = await getRecords("performance");
    const record = records.find(item => String(item.id) === String(id));

    if (!record) {
      printWindow.close();
      alert("Evaluation not found.");
      return;
    }

    const areaRows = (record.areas || []).map((area, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(area.name || "")}</td>
        <td>${escapeHTML(getRatingLabel(area.rating))}</td>
        <td>${escapeHTML(area.score ?? "")}</td>
      </tr>
    `).join("");

    const commentSection = (title, comment, name, signature, date) => `
      <div class="approval">
        <h3>${title}</h3>
        <p><strong>Comment:</strong> ${escapeHTML(comment || "")}</p>
        <p><strong>Name:</strong> ${escapeHTML(name || "")}</p>
        <p><strong>Signature:</strong> ${escapeHTML(signature || "")}</p>
        <p><strong>Date:</strong> ${escapeHTML(date || "")}</p>
      </div>
    `;

    const report = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Teacher Performance Evaluation</title>
        <style>
          @page { size: A4; margin: 15mm; }
          body {
            font-family: Arial, sans-serif;
            color: #111;
            font-size: 12px;
            line-height: 1.5;
          }
          h1, h2 { text-align: center; }
          h1 { font-size: 20px; }
          h2 { font-size: 16px; }
          .subtitle {
            text-align: center;
            margin-bottom: 20px;
          }
          .info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            margin-bottom: 15px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 12px 0;
          }
          th, td {
            border: 1px solid #333;
            padding: 7px;
            text-align: left;
          }
          th { background: #eee; }
          .summary, .approval {
            border: 1px solid #333;
            padding: 10px;
            margin: 12px 0;
          }
          .approval {
            min-height: 100px;
            page-break-inside: avoid;
          }
          .approval h3 {
            text-align: left;
            margin-top: 0;
          }
          .footer {
            text-align: center;
            margin-top: 20px;
            font-size: 10px;
          }
          @media screen {
            body {
              max-width: 850px;
              margin: 20px auto;
              padding: 20px;
            }
            .print-button {
              display: block;
              margin: 20px auto;
              padding: 12px 25px;
              background: #0b1f3a;
              color: white;
              border: 0;
              border-radius: 5px;
              font-size: 16px;
            }
          }
          @media print {
            .print-button { display: none; }
          }
        </style>
      </head>
      <body>
        <button class="print-button" onclick="window.print()">
          PRINT EVALUATION
        </button>

        <h1>TEACHER PERFORMANCE EVALUATION</h1>
        <div class="subtitle">School Management System</div>

        <div class="info">
          <div><strong>Teacher:</strong> ${escapeHTML(record.teacherName || "")}</div>
          <div><strong>Teacher ID:</strong> ${escapeHTML(record.teacherCode || "")}</div>
          <div><strong>Department:</strong> ${escapeHTML(record.department || "")}</div>
          <div><strong>Evaluation Date:</strong> ${escapeHTML(record.date || "")}</div>
          <div><strong>Academic Year:</strong> ${escapeHTML(record.academicYear || "")}</div>
          <div><strong>Evaluator:</strong> ${escapeHTML(record.evaluatorName || "")}</div>
          <div><strong>Evaluator Position:</strong> ${escapeHTML(record.evaluatorPosition || "")}</div>
        </div>

        <h2>PERFORMANCE EVALUATION CRITERIA</h2>
        <table>
          <thead>
            <tr>
              <th>No.</th>
              <th>Performance Area</th>
              <th>Rating</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>${areaRows}</tbody>
        </table>

        <div class="summary">
          <h3>OVERALL PERFORMANCE RESULT</h3>
          <p>Total Score: ${escapeHTML(record.totalScore ?? "")} / ${escapeHTML(record.maximumScore ?? "")}</p>
          <p>Average: ${escapeHTML(record.average ?? "")}</p>
          <p>Percentage: ${escapeHTML(record.percentage ?? "")}%</p>
          <p><strong>Overall Rating: ${escapeHTML(
            getRatingLabel(
              record.overallRating ??
              (record.average >= 3.5 ? 4 :
               record.average >= 2.5 ? 3 :
               record.average >= 1.5 ? 2 : 1)
            )
          )}</strong></p>
        </div>

        <h3>TEACHER'S STRENGTHS</h3>
        <p>${escapeHTML(record.strengths || "")}</p>

        <h3>AREAS FOR IMPROVEMENT</h3>
        <p>${escapeHTML(record.improvements || "")}</p>

        <h3>RECOMMENDATIONS</h3>
        <p>${escapeHTML(record.recommendations || "")}</p>

        ${commentSection(
          "DEPARTMENT HEAD'S COMMENT AND SIGNATURE",
          record.departmentComment,
          record.departmentHeadName,
          record.departmentHeadSignature,
          record.departmentHeadDate
        )}

        ${commentSection(
          "DEPUTY PRINCIPAL'S COMMENT AND SIGNATURE",
          record.deputyComment,
          record.deputyName,
          record.deputySignature,
          record.deputyDate
        )}

        ${commentSection(
          "PRINCIPAL'S COMMENT AND SIGNATURE",
          record.principalComment,
          record.principalName,
          record.principalSignature,
          record.principalDate
        )}

        ${commentSection(
          "TEACHER'S ACKNOWLEDGEMENT AND SIGNATURE",
          record.teacherComment,
          record.teacherName,
          record.teacherSignature,
          record.teacherSignatureDate
        )}

        <div class="approval">
          <h3>EVALUATOR</h3>
          <p>Name: ${escapeHTML(record.evaluatorName || "")}</p>
          <p>Position: ${escapeHTML(record.evaluatorPosition || "")}</p>
        </div>

        <div class="footer">
          Teacher Performance Evaluation Report
        </div>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(report);
    printWindow.document.close();
    printWindow.focus();

  } catch (error) {
    console.error("Print error:", error);

    if (!printWindow.closed) {
      printWindow.document.body.innerHTML =
        `<h2>Unable to prepare evaluation</h2>
         <p>${escapeHTML(error.message)}</p>`;
    }

    alert("Unable to print evaluation: " + error.message);
  }
}

/* ATTENDANCE */

/* ATTENDANCE */

async function loadAttendanceNames() {
  const type = $("#attendanceType")?.value;
  const select = $("#attendancePerson");

  if (!type || !select) return;

  select.innerHTML = `<option value="">Loading...</option>`;

  try {
    const people = await getRecords(type);

    if (!people.length) {
      select.innerHTML = `<option value="">No names found. Register first.</option>`;
      return;
    }

    select.innerHTML = `
      <option value="">Select a name</option>
      ${people.map(person => `
        <option value="${escapeHTML(person.id)}"
          data-name="${escapeHTML(person.name || "")}"
          data-code="${escapeHTML(person.code || "")}">
          ${escapeHTML(person.name || "Unnamed")}
          ${person.code ? " — " + escapeHTML(person.code) : ""}
        </option>
      `).join("")}
    `;

  } catch (error) {
    console.error("Attendance names error:", error);
    select.innerHTML = `<option value="">Could not load names.</option>`;
  }
}

async function saveAttendance() {
  if (attendanceSaving) return;

  const type = $("#attendanceType")?.value;
  const personSelect = $("#attendancePerson");
  const selectedOption = personSelect?.options[personSelect.selectedIndex];

  const personId = personSelect?.value;
  const personName = selectedOption?.dataset.name || "";
  const personCode = selectedOption?.dataset.code || "";
  const date = $("#attendanceDate")?.value;
  const status = $("#attendanceStatus")?.value;

  const message = $("#attendanceMessage");
  const button = $("#saveAttendanceButton");
  const isEditing = editingAttendanceId !== null;

  if (!type || !["students", "teachers"].includes(type)) {
    if (message) message.textContent = "Please select a valid person type.";
    return;
  }

  if (!personId) {
    if (message) message.textContent = "Please select a student or teacher.";
    return;
  }

  if (!date) {
    if (message) message.textContent = "Please select a date.";
    return;
  }

  if (!status) {
    if (message) message.textContent = "Please select an attendance status.";
    return;
  }

  attendanceSaving = true;

  if (button) {
    button.disabled = true;
    button.textContent = isEditing ? "Updating..." : "Saving...";
  }

  try {
    const existing = await getRecords("attendance");

    const duplicate = existing.find(record =>
      String(record.id) !== String(editingAttendanceId) &&
      String(record.personId) === String(personId) &&
      String(record.personType) === String(type) &&
      String(record.date) === String(date)
    );

    if (duplicate) {
      if (message) {
        message.textContent =
          "Attendance for this person on this date already exists.";
      }
      return;
    }

    const attendanceData = {
      personId,
      name: personName,
      code: personCode,
      personType: type,
      date,
      status
    };

    if (isEditing) {
      await updateRecord("attendance", editingAttendanceId, attendanceData);
      if (message) message.textContent = "Attendance updated successfully!";
      editingAttendanceId = null;
    } else {
      await addRecord("attendance", attendanceData);
      if (message) message.textContent = "Attendance saved successfully!";
    }

    await loadAttendanceRecords();

    if (personSelect) personSelect.value = "";
    if ($("#attendanceDate")) $("#attendanceDate").value = "";
    if ($("#attendanceStatus")) $("#attendanceStatus").value = "";

  } catch (error) {
    console.error(error);
    if (message) message.textContent = "Error: " + error.message;

  } finally {
    attendanceSaving = false;

    if (button) {
      button.disabled = false;
      button.textContent = "Save Attendance";
    }
  }
}


async function editAttendance(id) {
  try {
    const records = await getRecords("attendance");

    const record = records.find(item =>
      String(item.id) === String(id)
    );

    if (!record) {
      alert("Attendance record not found.");
      return;
    }

    editingAttendanceId = id;

    $("#attendanceType").value = record.personType || "students";

    await loadAttendanceNames();

    $("#attendancePerson").value = record.personId || "";
    $("#attendanceDate").value = record.date || "";
    $("#attendanceStatus").value = record.status || "";

    const button = $("#saveAttendanceButton");
    if (button) button.textContent = "Update Attendance";

    const message = $("#attendanceMessage");
    if (message) {
      message.textContent = "Editing attendance record...";
    }

    document.getElementById("attendanceType")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

  } catch (error) {
    console.error(error);
    alert("Unable to edit attendance: " + error.message);
  }
}



async function loadAttendanceRecords() {
  const element = $("#attendanceList");
  if (!element) return;

  element.textContent = "Loading attendance...";

  try {
    const records = await getRecords("attendance");

    // Show only individual attendance records
    const individualRecords = records.filter(record =>
      record.recordType !== "class"
    );

    if (!individualRecords.length) {
      element.innerHTML = "<p>No individual attendance records found.</p>";
      return;
    }

    individualRecords.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );

    element.innerHTML = `
      <h3>Individual Attendance Records</h3>

      ${individualRecords.map(record => `
        <div class="panel">
          <strong>${escapeHTML(record.name || "")}</strong>

          <p>
            ${escapeHTML(
              record.personType === "teachers" ? "Teacher" : "Student"
            )}
            ${record.code ? " — " + escapeHTML(record.code) : ""}
          </p>

          <p>Date: ${escapeHTML(record.date || "")}</p>
          <p>Status: ${escapeHTML(record.status || "")}</p>

          <button onclick="editAttendance('${escapeHTML(record.id)}')">
            Edit
          </button>

          <button onclick="removeRecord('${escapeHTML(record.id)}','attendance')">
            Delete
          </button>
        </div>
      `).join("")}
    `;
  } catch (error) {
    console.error(error);
    element.textContent = "Unable to load attendance records.";
  }
}


async function loadClassAttendanceRecords() {
  const element = $("#classAttendanceRecords");
  if (!element) return;

  element.textContent = "Loading class attendance...";

  try {
    const records = await getRecords("attendance");

    const classRecords = records
      .filter(record => record.recordType === "class")
      .sort((a, b) =>
        String(b.date || "").localeCompare(String(a.date || ""))
      );

    if (!classRecords.length) {
      element.innerHTML = "<p>No class attendance records found.</p>";
      return;
    }

    // Group records by Class and Date
    const groups = {};

    classRecords.forEach(record => {
      const key = `${record.className || ""}_${record.date || ""}`;

      if (!groups[key]) {
        groups[key] = {
          className: record.className || "",
          date: record.date || "",
          students: []
        };
      }

      groups[key].students.push(record);
    });

    element.innerHTML = `
      <h3>Class Attendance Records</h3>

      ${Object.values(groups).map(group => `
        <div class="panel">
          <h3>${escapeHTML(group.className)}</h3>
          <p><strong>Date:</strong> ${escapeHTML(group.date)}</p>

          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Student Name</th>
                <th>Student ID</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${group.students.map((record, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td>${escapeHTML(record.name || "")}</td>
                  <td>${escapeHTML(record.code || "")}</td>
                  <td>${escapeHTML(record.status || "")}</td>
                  <td>
                    <button onclick="editClassAttendance('${escapeHTML(record.id)}')">
                      Edit
                    </button>
                    <button onclick="removeRecord('${escapeHTML(record.id)}','attendance')">
                      Delete
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `).join("")}
    `;

  } catch (error) {
    console.error(error);
    element.textContent = "Unable to load class attendance records.";
  }
}

async function editClassAttendance(id) {
  try {
    const records = await getRecords("attendance");

    const record = records.find(item =>
      String(item.id) === String(id) &&
      item.recordType === "class"
    );

    if (!record) {
      alert("Class attendance record not found.");
      return;
    }

    await loadClassAttendanceClasses();

    $("#classAttendanceClass").value = record.className || "";
    $("#classAttendanceDate").value = record.date || "";

    await loadClassAttendanceStudents();

    const rows = $("#classAttendanceBody")
      ?.querySelectorAll("tr[data-student-id]") || [];

    rows.forEach(row => {
      if (String(row.dataset.studentId) === String(record.personId)) {
        const statusSelect = row.querySelector(".class-attendance-status");

        if (statusSelect) {
          statusSelect.value = record.status || "Present";
        }
      }
    });

    const message = $("#classAttendanceMessage");

    if (message) {
      message.textContent =
        `Editing attendance for ${record.name || "student"}.`;
    }

    $("#classAttendanceBody")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });

  } catch (error) {
    console.error(error);
    alert("Unable to edit class attendance: " + error.message);
  }
}
  
/* EXAMS & RESULTS */

/* Load registered classes into the exam form */
async function loadExamClasses() {
  const select = $("#examClass");
  if (!select) return;

  try {
    const classes = await getRecords("classes");

    select.innerHTML = `
      <option value="">Select Class</option>
      ${classes.map(item => `
        <option value="${escapeHTML(item.name || "")}">
          ${escapeHTML(item.name || "")}
        </option>
      `).join("")}
    `;

    if (!classes.length) {
      select.innerHTML = `
        <option value="">No classes found. Register a class first.</option>
      `;
    }
  } catch (error) {
    console.error(error);
    select.innerHTML = `<option value="">Unable to load classes</option>`;
  }
}

/* Create and save an examination */

async function saveExam() {
  if (examSaving) return;

  const name = $("#examName")?.value.trim();
  const className = $("#examClass")?.value;
  const subject = $("#examSubject")?.value.trim();
  const semester = $("#examSemester")?.value;
  const date = $("#examDate")?.value;
  const totalMarksValue = $("#examTotalMarks")?.value;
  const totalMarks = Number(totalMarksValue);

  const message = $("#examMessage");
  const button = $("#saveExamButton");

  if (!name || !className || !subject || !semester || !date || totalMarksValue === "") {
    if (message) message.textContent = "Please complete all examination fields, including Semester.";
    return;
  }

  if (!Number.isFinite(totalMarks) || totalMarks <= 0) {
    if (message) message.textContent = "Total marks must be greater than zero.";
    return;
  }

  examSaving = true;

  if (button) {
    button.disabled = true;
    button.textContent = "Saving...";
  }

   try {
    const existingExams = await getRecords("exams");

    const duplicateExam = existingExams.some(exam =>
      String(exam.name || "").trim().toLowerCase() === name.toLowerCase() &&
      String(exam.className || "").trim().toLowerCase() === className.trim().toLowerCase() &&
      String(exam.subject || "").trim().toLowerCase() === subject.toLowerCase() &&
      String(exam.semester || "").trim().toLowerCase() === semester.trim().toLowerCase() &&
      String(exam.date || "") === date &&
      Number(exam.totalMarks) === totalMarks
    );

    if (duplicateExam) {
      if (message) {
        message.textContent = "This examination already exists. Duplicate examination is not allowed.";
      }
      return;
    }

    await addRecord("exams", {
      name,
      className,
      subject,
      semester,
      date,
      totalMarks
    });

    if (message) {
      message.textContent = "Examination created successfully!";
    }

    $("#examName").value = "";
    $("#examClass").value = "";
    $("#examSubject").value = "";
    $("#examSemester").value = "";
    $("#examDate").value = getLocalDate();
    $("#examTotalMarks").value = "";

    await loadExams();
    await loadExamOptions();

  } catch (error) {
    console.error(error);
    if (message) message.textContent = "Error: " + error.message;

  } finally {
    examSaving = false;

    if (button) {
      button.disabled = false;
      button.textContent = "Create Exam";
    }
  }
}

/* Load exams into result selectors */
async function loadExamOptions() {
  const resultSelect = $("#resultExam");
  const filterSelect = $("#filterResultsExam");

  try {
    const exams = await getRecords("exams");

    const options = exams.map(exam => `
      <option value="${escapeHTML(exam.id)}">
        ${escapeHTML(exam.name || "")} -
        ${escapeHTML(exam.className || "")} -
        ${escapeHTML(exam.subject || "")} -
        ${escapeHTML(exam.date || "No date")}
      </option>
    `).join("");

    if (resultSelect) {
      resultSelect.innerHTML =
        `<option value="">Select an examination</option>${options}`;
    }

    if (filterSelect) {
      const previousValue = filterSelect.value;

      filterSelect.innerHTML =
        `<option value="">All examinations</option>${options}`;

      if (exams.some(exam => String(exam.id) === String(previousValue))) {
        filterSelect.value = previousValue;
      }
    }

  } catch (error) {
    console.error(error);

    if (resultSelect) {
      resultSelect.innerHTML =
        `<option value="">Unable to load examinations</option>`;
    }

    if (filterSelect) {
      filterSelect.innerHTML =
        `<option value="">Unable to load examinations</option>`;
    }
  }
}
/* Load saved examinations */

async function loadExams() {
  const element = $("#examList");
  if (!element) return;

  try {
    const exams = await getRecords("exams");

    if (!exams.length) {
      element.innerHTML = "<p>No examinations created yet.</p>";
      return;
    }

    exams.sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    );

    element.innerHTML = exams.map(exam => `
      <div class="panel">
        <strong>${escapeHTML(exam.name || "")}</strong>
        <p>Class: ${escapeHTML(exam.className || "")}</p>
        <p>Subject: ${escapeHTML(exam.subject || "")}</p>
        <p>Semester: ${escapeHTML(exam.semester || "Not specified")}</p>
        <p>Date: ${escapeHTML(exam.date || "")}</p>
        <p>Total Marks: ${escapeHTML(String(exam.totalMarks ?? ""))}</p>
      </div>
    `).join("");

  } catch (error) {
    console.error("Error loading exams:", error);
    element.textContent = "Unable to load examinations.";
  }
}

/* Select an exam from the saved exam list */
async function selectExamForResults(examId) {
  const select = $("#resultExam");
  if (!select) return;

  select.value = examId;
  await loadExamDetails();

  $("#resultMarks")?.focus();
  $("#resultStudent")?.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

/* Load exam details and student names */
async function loadExamDetails() {
  const examId = $("#resultExam")?.value;
  const info = $("#selectedExamInfo");
  const studentSelect = $("#resultStudent");

  if (!examId) {
    if (info) info.innerHTML = "";
    if (studentSelect) {
      studentSelect.innerHTML =
        `<option value="">Select an examination first</option>`;
    }
    return;
  }

  try {
    const [exams, students] = await Promise.all([
      getRecords("exams"),
      getRecords("students")
    ]);

    const exam = exams.find(item =>
      String(item.id) === String(examId)
    );

    if (!exam) {
      if (info) info.textContent = "Examination not found.";
      return;
    }

    if (info) {
      info.innerHTML = `
        <div class="panel">
          <p><strong>Exam:</strong> ${escapeHTML(exam.name || "")}</p>
          <p><strong>Class:</strong> ${escapeHTML(exam.className || "")}</p>
          <p><strong>Subject:</strong> ${escapeHTML(exam.subject || "")}</p>
          <p><strong>Date:</strong> ${escapeHTML(exam.date || "")}</p>
          <p><strong>Total Marks:</strong> ${escapeHTML(exam.totalMarks ?? "")}</p>
        </div>
      `;
    }

    const classStudents = students.filter(student =>
      !student.className ||
      String(student.className).trim().toLowerCase() ===
      String(exam.className).trim().toLowerCase()
    );

    if (!classStudents.length) {
      studentSelect.innerHTML =
        `<option value="">No students found in this class.</option>`;
      return;
    }

    studentSelect.innerHTML = `
      <option value="">Select Student</option>
      ${classStudents.map(student => `
        <option value="${escapeHTML(student.id)}"
          data-name="${escapeHTML(student.name || "")}"
          data-code="${escapeHTML(student.code || "")}">
          ${escapeHTML(student.name || "Unnamed")}
          ${student.code ? " — " + escapeHTML(student.code) : ""}
        </option>
      `).join("")}
    `;

  } catch (error) {
    console.error(error);

    if (info) info.textContent = "Unable to load examination details.";

    if (studentSelect) {
      studentSelect.innerHTML =
        `<option value="">Unable to load students</option>`;
    }
  }
}


/* Calculate student grade */
function calculateGrade(percentage) {
  const value = Number(percentage);

  if (!Number.isFinite(value)) return "N/A";
  if (value >= 90) return "A";
  if (value >= 80) return "B";
  if (value >= 70) return "C";
  if (value >= 60) return "D";
  if (value >= 50) return "E";

  return "F";
}

/* Save or update one student's result */
async function saveResult() {
  if (resultSaving) return;

  const examId = $("#resultExam")?.value;
  const studentSelect = $("#resultStudent");
  const studentOption = studentSelect?.options[studentSelect.selectedIndex];

  const studentId = studentSelect?.value;
  const studentName = studentOption?.dataset.name || "";
  const studentCode = studentOption?.dataset.code || "";
  const marksValue = $("#resultMarks")?.value;
  const marks = Number(marksValue);

  const message = $("#resultMessage");
  const button = $("#saveResultButton");

  if (!examId) {
    if (message) message.textContent = "Please select an examination.";
    return;
  }

  if (!studentId) {
    if (message) message.textContent = "Please select a student.";
    return;
  }

  if (marksValue === "" || !Number.isFinite(marks) || marks < 0) {
    if (message) message.textContent = "Please enter valid marks.";
    return;
  }

  resultSaving = true;

  if (button) {
    button.disabled = true;
    button.textContent = editingResultId ? "Updating..." : "Saving...";
  }

  try {
    const exams = await getRecords("exams");
    const exam = exams.find(item =>
      String(item.id) === String(examId)
    );

    if (!exam) {
      throw new Error("Selected examination was not found.");
    }

    const totalMarks = Number(exam.totalMarks);

    if (!Number.isFinite(totalMarks) || totalMarks <= 0) {
      throw new Error("The examination total marks are invalid.");
    }

    if (marks > totalMarks) {
      if (message) {
        message.textContent = `Marks cannot be greater than ${totalMarks}.`;
      }
      return;
    }

    const percentage = (marks / totalMarks) * 100;

    const resultData = {
      examId,
      examName: exam.name,
      className: exam.className,
      subject: exam.subject,
      examDate: exam.date,
      totalMarks,
      studentId,
      studentName,
      studentCode,
      marks,
      percentage: Number(percentage.toFixed(2)),
      grade: calculateGrade(percentage)
    };

    if (editingResultId) {
      await updateRecord("results", editingResultId, resultData);
      editingResultId = null;

      if (message) {
        message.textContent = "Student result updated successfully!";
      }

    } else {
      const existingResults = await getRecords("results");

      const duplicate = existingResults.find(item =>
        String(item.examId) === String(examId) &&
        String(item.studentId) === String(studentId)
      );

      if (duplicate) {
        if (message) {
          message.textContent =
            "A result for this student and examination already exists. Use Edit to update it.";
        }
        return;
      }

      await addRecord("results", resultData);

      if (message) {
        message.textContent = "Student result saved successfully!";
      }
    }

    if ($("#resultMarks")) $("#resultMarks").value = "";
    if ($("#resultStudent")) $("#resultStudent").value = "";

    if ($("#saveResultButton")) {
      $("#saveResultButton").textContent = "Save Result";
    }

    if ($("#cancelResultEdit")) {
      $("#cancelResultEdit").style.display = "none";
    }

    await loadResults();

  } catch (error) {
    console.error(error);
    if (message) message.textContent = "Error: " + error.message;

  } finally {
    resultSaving = false;

    if (button) {
      button.disabled = false;
      button.textContent = editingResultId ? "Update Result" : "Save Result";
    }
  }
}


/* Display results and calculate rank */
async function loadResults() {
  const element = $("#resultsList");
  if (!element) return;

  element.textContent = "Loading results...";

  try {
    const results = await getRecords("results");

    const filterExamId = $("#filterResultsExam")?.value || "";

    const filtered = filterExamId
      ? results.filter(item =>
          String(item.examId) === String(filterExamId)
        )
      : results;

    if (!filtered.length) {
      element.innerHTML = "<p>No student results found.</p>";
      return;
    }

    const grouped = {};

    filtered.forEach(result => {
      const key = result.examId || "unknown";

      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(result);
    });

    element.innerHTML = Object.entries(grouped).map(([, group]) => {
      group.sort((a, b) =>
        Number(b.percentage || 0) - Number(a.percentage || 0)
      );

      let previousPercentage = null;
      let currentRank = 0;

      const rows = group.map((result, index) => {
        const percentage = Number(result.percentage || 0);

        if (
          previousPercentage === null ||
          percentage !== previousPercentage
        ) {
          currentRank = index + 1;
        }

        previousPercentage = percentage;

        return `
          <tr>
            <td>${currentRank}</td>
            <td>${escapeHTML(result.studentName || "")}</td>
            <td>${escapeHTML(result.studentCode || "")}</td>
            <td>${escapeHTML(result.marks ?? "")}</td>
            <td>${escapeHTML(result.totalMarks ?? "")}</td>
            <td>${percentage.toFixed(2)}%</td>
            <td><strong>${escapeHTML(result.grade || "")}</strong></td>
            <td>
              <button onclick="editResult('${escapeHTML(result.id)}')">Edit</button>
              <button onclick="removeRecord('${escapeHTML(result.id)}','results')">Delete</button>
            </td>
          </tr>
        `;
      }).join("");

      const first = group[0];

      return `
        <div class="panel">
          <h3>${escapeHTML(first.examName || "Examination")}</h3>
          <p><strong>Class:</strong> ${escapeHTML(first.className || "")}</p>
          <p><strong>Subject:</strong> ${escapeHTML(first.subject || "")}</p>
          <p><strong>Date:</strong> ${escapeHTML(first.examDate || "")}</p>

          <div style="overflow-x:auto;">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Mark</th>
              
                  
                  <th>Total</th>
                  <th>Percentage</th>
                  <th>Grade</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>

          <p><strong>Number of students:</strong> ${group.length}</p>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    element.textContent = "Unable to load student results.";
  }
}


/* Edit saved result */
async function editResult(id) {
  try {
    const results = await getRecords("results");

    const record = results.find(item =>
      String(item.id) === String(id)
    );

    if (!record) {
      alert("Result not found.");
      return;
    }

    editingResultId = id;

    await loadExamOptions();

    $("#resultExam").value = record.examId || "";
    await loadExamDetails();

    $("#resultStudent").value = record.studentId || "";
    $("#resultMarks").value = record.marks ?? "";

    $("#saveResultButton").textContent = "Update Result";
    $("#cancelResultEdit").style.display = "inline-block";
    $("#resultMessage").textContent =
      "Edit the marks and click Update Result.";

    $("#resultExam").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

  } catch (error) {
    console.error(error);
    alert("Unable to edit result: " + error.message);
  }
}

function cancelResultEdit() {
  editingResultId = null;

  if ($("#resultMarks")) $("#resultMarks").value = "";
  if ($("#resultStudent")) $("#resultStudent").value = "";

  if ($("#saveResultButton")) {
    $("#saveResultButton").textContent = "Save Result";
  }

  if ($("#cancelResultEdit")) {
    $("#cancelResultEdit").style.display = "none";
  }

  if ($("#resultMessage")) {
    $("#resultMessage").textContent = "";
  }
}


/* Delete an examination and its related results */
async function removeExam(examId) {
  const confirmed = confirm(
    "Delete this examination and all its saved student results?"
  );

  if (!confirmed) return;

  try {
    const results = await getRecords("results");

    const relatedResults = results.filter(result =>
      String(result.examId) === String(examId)
    );

    for (const result of relatedResults) {
      await deleteRecord("results", result.id);
    }

    await deleteRecord("exams", examId);

    alert("Examination and its results deleted successfully.");

    await loadExams();
    await loadExamOptions();
    await loadResults();

  } catch (error) {
    console.error(error);
    alert("Unable to delete examination: " + error.message);
  }
}

/* CONTINUOUS ASSESSMENT MARK LIST */

async function loadMarkListClasses() {
  const select = document.getElementById("markListClass");
console.log("Mark List Class dropdown:", select);
  if (!select) return;

  const previousValue = select.value;

  try {
    const classes = await getRecords("classes");

    select.innerHTML = `
      <option value="">Select Class</option>
      ${classes.map(item => `
        <option value="${escapeHTML(item.name || "")}">
          ${escapeHTML(item.name || "")}
        </option>
      `).join("")}
    `;

    if (previousValue) {
      select.value = previousValue;
    }

  } catch (error) {
    console.error(error);
    select.innerHTML = `<option value="">Unable to load classes</option>`;
  }
}

async function loadClassAttendanceClasses() {
  const select = $("#classAttendanceClass");
  if (!select) return;

  try {
    const classes = await getRecords("classes");

    select.innerHTML = `
      <option value="">Select Class</option>
      ${classes.map(item => `
        <option value="${escapeHTML(item.name || "")}">
          ${escapeHTML(item.name || "")}
        </option>
      `).join("")}
    `;

  } catch (error) {
    console.error(error);
    select.innerHTML = `
      <option value="">Unable to load classes</option>
    `;
  }
}

async function loadClassAttendanceStudents() {
  const className = $("#classAttendanceClass")?.value;
  const date = $("#classAttendanceDate")?.value;
  const body = $("#classAttendanceBody");
  const message = $("#classAttendanceMessage");

  if (!body) return;

  if (!className || !date) {
    body.innerHTML = `
      <tr><td colspan="4">Select a class and date first.</td></tr>
    `;
    return;
  }

  body.innerHTML = `
    <tr><td colspan="4">Loading students...</td></tr>
  `;

  try {
    const students = await getRecords("students");
    const attendanceRecords = await getRecords("attendance");

    const classStudents = students.filter(student =>
      String(student.className || "").trim().toLowerCase() ===
      className.trim().toLowerCase()
    );

    if (!classStudents.length) {
      body.innerHTML = `
        <tr><td colspan="4">No students found in this class.</td></tr>
      `;
      return;
    }

    body.innerHTML = classStudents.map((student, index) => {
      const savedRecord = attendanceRecords.find(record =>
        record.recordType === "class" &&
        String(record.personId) === String(student.id) &&
        String(record.className || "").trim().toLowerCase() ===
          className.trim().toLowerCase() &&
        String(record.date || "") === date
      );

      const savedStatus = savedRecord?.status || "Present";

      return `
        <tr data-student-id="${escapeHTML(student.id || "")}">
          <td>${index + 1}</td>
          <td>${escapeHTML(student.name || "")}</td>
          <td>${escapeHTML(student.code || "")}</td>
          <td>
            <select class="class-attendance-status">
              <option value="Present" ${savedStatus === "Present" ? "selected" : ""}>Present</option>
              <option value="Absent" ${savedStatus === "Absent" ? "selected" : ""}>Absent</option>
              <option value="Late" ${savedStatus === "Late" ? "selected" : ""}>Late</option>
            </select>
          </td>
        </tr>
      `;
    }).join("");

    if (message) {
      message.textContent =
        `${classStudents.length} students loaded. Existing attendance records restored where available.`;
    }

  } catch (error) {
    console.error(error);

    body.innerHTML = `
      <tr><td colspan="4">Unable to load students.</td></tr>
    `;
  }
}
  
async function saveClassAttendance() {
  const className = $("#classAttendanceClass")?.value;
  const date = $("#classAttendanceDate")?.value;
  const body = $("#classAttendanceBody");
  const message = $("#classAttendanceMessage");
  const button = $("#saveClassAttendanceButton");

  if (!className || !date) {
    if (message) message.textContent = "Please select a class and date.";
    return;
  }

  const rows = body?.querySelectorAll("tr[data-student-id]") || [];

  if (!rows.length) {
    if (message) message.textContent = "Please load students first.";
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = "Saving...";
  }

  try {
    const students = await getRecords("students");
    const existing = await getRecords("attendance");

    for (const row of rows) {
      const studentId = row.dataset.studentId;

      const student = students.find(item =>
        String(item.id) === String(studentId)
      );

      if (!student) continue;

      const status =
        row.querySelector(".class-attendance-status")?.value || "Present";

      const attendanceData = {
        personId: student.id,
        name: student.name || "",
        code: student.code || "",
        personType: "students",
        recordType: "class",
        className,
        date,
        status
      };

      const duplicate = existing.find(record =>
        record.recordType === "class" &&
        String(record.personId) === String(student.id) &&
        String(record.date) === String(date) &&
        String(record.className || "").trim().toLowerCase() ===
          className.trim().toLowerCase()
      );

      if (duplicate) {
        await updateRecord("attendance", duplicate.id, attendanceData);
      } else {
        await addRecord("attendance", attendanceData);
      }
    }

    if (message) {
      message.textContent = "Class attendance saved successfully!";
    }

    await loadClassAttendanceRecords();

  } catch (error) {
    console.error("Class attendance save error:", error);

    if (message) {
      message.textContent = "Unable to save attendance: " + error.message;
    }

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Save Class Attendance";
    }
  }
}


async function loadMarkListStudents(includeInactive = false) {
  const className = $("#markListClass")?.value;
  const body = $("#assessmentMarkBody");

  if (!body) return;

  try {
    const allExamTypes = await getRecords("examTypes");
    const students = await getRecords("students");

markListExamTypes = (
  includeInactive
    ? allExamTypes
    : allExamTypes.filter(type => type.active !== false)
)
.filter(type =>
  !String(type.section || "").toLowerCase().includes("final")
)
.sort((a, b) => {
  const order = [
    "short test 1",
    "short test",
    "short test 2",
    "short test 3",
    "activity",
    "home work",
    "homework",
    "mid exam"
  ];

  const nameA = String(a.name || "").trim().toLowerCase();
  const nameB = String(b.name || "").trim().toLowerCase();

  const indexA = order.indexOf(nameA);
  const indexB = order.indexOf(nameB);

  return (indexA === -1 ? 999 : indexA) -
         (indexB === -1 ? 999 : indexB);
});
    // Keep editingMarkListId unchanged.
    if (!className) {
      body.innerHTML = `
        <tr><td colspan="14">Select a class first.</td></tr>
      `;
      return;
    }

    body.innerHTML = `
      <tr><td colspan="14">Loading students...</td></tr>
    `;

    const classStudents = students.filter(student =>
      String(student.className || "").trim().toLowerCase() ===
      className.trim().toLowerCase()
    ).slice(0, 70);

    if (!classStudents.length) {
      body.innerHTML = `
        <tr><td colspan="14">No students registered in this class.</td></tr>
      `;
      return;
    }

    body.innerHTML = classStudents.map((student, index) => `
      <tr data-student-id="${escapeHTML(student.id || student.studentId || "")}">
        <td>${index + 1}</td>
        <td>${escapeHTML(student.name || "")}</td>
<td>${escapeHTML(student.code || "")}</td>
<td>${escapeHTML(student.sex || "")}</td>
<td>${escapeHTML(String(student.age ?? ""))}</td>
        ${markListExamTypes.map(type => `
          <td>
            <input
              type="number"
              class="mark-input"
              data-field="${escapeHTML(type.id)}"
              data-max="${Number(type.maxMarks)}"
              data-section="${escapeHTML(type.section)}"
              min="0"
              max="${Number(type.maxMarks)}"
              step="0.01"
              value="0"
              oninput="calculateMarkListRow(this)"
              style="width:65px;"
            >
          </td>
        `).join("")}

        <td class="ca-total">0</td>
<td>
  <input
    type="number"
    class="final-exam-input"
    min="0"
    max="50"
    step="0.01"
    value="0"
    oninput="calculateMarkListRow(this)"
    style="width:65px;"
  >
</td>
<td class="total">0</td>
        <td class="grade">F</td>
        <td class="remark">Fail</td>
      </tr>
    `).join("");

    calculateAllMarkListRows();

    const message = $("#markListMessage");

    if (message) {
      message.textContent =
        `${classStudents.length} students loaded.`;
    }

  } catch (error) {
    console.error("Load Mark List Students Error:", error);

    body.innerHTML = `
      <tr><td colspan="14">Unable to load students.</td></tr>
    `;
  }
}

function calculateMarkListRow(input) {
  const row = input.closest("tr");
  if (!row) return;

  let ca = 0;
  let finalExam = 0;

  row.querySelectorAll(".mark-input").forEach(fieldInput => {
    const max = Number(fieldInput.dataset.max || 0);
    const section = fieldInput.dataset.section;

    let value = Number(fieldInput.value || 0);

    if (!Number.isFinite(value)) value = 0;

    value = Math.max(0, Math.min(max, value));
    fieldInput.value = value;

    if (section === "CA") {
      ca += value;
    } else if (section === "Final") {
      finalExam += value;
    }
  });

 const finalInput = row.querySelector(".final-exam-input");

if (finalInput) {
  let value = Number(finalInput.value || 0);

  if (!Number.isFinite(value)) value = 0;

  value = Math.max(0, Math.min(50, value));
  finalInput.value = value;

  finalExam += value;
}

const total = ca + finalExam;

  let grade = "F";
  let remark = "Fail";

  if (total > 85) {
    grade = "A";
    remark = "Excellent";
  } else if (total >= 76) {
    grade = "B";
    remark = "Very Good";
  } else if (total >= 50) {
    grade = "C";
    remark = "Pass";
  }

  const caCell = row.querySelector(".ca-total");

  const totalCell = row.querySelector(".total");
  const gradeCell = row.querySelector(".grade");
  const remarkCell = row.querySelector(".remark");

  if (caCell) caCell.textContent = ca.toFixed(2);
 
  if (totalCell) totalCell.textContent = total.toFixed(2);
  if (gradeCell) gradeCell.textContent = grade;
  if (remarkCell) remarkCell.textContent = remark;
}

function calculateAllMarkListRows() {
  document.querySelectorAll("#assessmentMarkBody tr").forEach(row => {
    const input =
      row.querySelector(".mark-input") ||
      row.querySelector(".final-exam-input");

    if (input) calculateMarkListRow(input);
  });
}

async function saveMarkList() {

  if (!editingMarkListId) {
    alert("Please click Edit Mark List before saving.");
    return;
  }
  
  if (markListSaving) return;

  const className = $("#markListClass")?.value;
  const subject = $("#markListSubject")?.value.trim();
  const period = $("#markListPeriod")?.value.trim();

  if (!className || !subject || !period) {
    alert("Please select a class and enter subject and period.");
    return;
  }

  const rows = [
    ...document.querySelectorAll("#assessmentMarkBody tr[data-student-id]")
  ];

  if (!rows.length) {
    alert("No students found. Select a class first.");
    return;
  }

  if (!markListExamTypes.length) {
    alert("No active exam types configured in Settings.");
    return;
  }

  const students = rows.map(row => {
    const marksByType = {};

    let ca = 0;
    let finalExam = 0;

    markListExamTypes.forEach(type => {
      const input = row.querySelector(
        `[data-field="${type.id}"]`
      );

      const mark = Number(input?.value || 0);

      marksByType[type.id] = mark;

      if (type.section === "CA") {
        ca += mark;
      } else if (type.section === "Final") {
        finalExam += mark;
      }
    });

    const finalInput = row.querySelector(".final-exam-input");

    let finalMark = Number(finalInput?.value || 0);

    if (!Number.isFinite(finalMark)) {
      finalMark = 0;
    }

    finalMark = Math.max(0, Math.min(50, finalMark));

    if (finalInput) {
      finalInput.value = finalMark;
    }

    finalExam += finalMark;
    
    const total = ca + finalExam;

    return {
      studentId: row.dataset.studentId,
      name: row.cells[1].textContent.trim(),
      code: row.cells[2].textContent.trim(),
      marksByType,
      ca,
      finalExam,
      total,
      grade: total > 85 ? "A" :
             total >= 76 ? "B" :
             total >= 50 ? "C" : "F",
      remark: total > 85 ? "Excellent" :
              total >= 76 ? "Very Good" :
              total >= 50 ? "Pass" : "Fail"
    };
  });

  const data = {
    className,
    subject,
    period,
    students,
    updatedAt: new Date().toISOString()
  };

  markListSaving = true;

  try {
    const savedLists = await getRecords("markLists");

    if (!editingMarkListId) {
      const normalizeClass = value =>
        String(value || "").replace(/\s+/g, "").toLowerCase();

      const normalizeText = value =>
        String(value || "").trim().replace(/\s+/g, " ").toLowerCase();

      const duplicate = savedLists.some(list =>
        normalizeClass(list.className) === normalizeClass(className) &&
        normalizeText(list.subject) === normalizeText(subject) &&
        normalizeText(list.period) === normalizeText(period)
      );

      if (duplicate) {
        alert("This mark list already exists. Please select the saved mark list and use Edit to update it.");
        return;
      }

      await addRecord("markLists", data);
      alert("Mark list saved successfully.");

    } else {
      await updateRecord("markLists", editingMarkListId, data);
      alert("Mark list updated successfully.");
    }

    if ($("#savedMarkLists")) {
      $("#savedMarkLists").value = "";
    }

    editingMarkListId = null;

    await loadSavedMarkLists();

  } catch (error) {
    console.error(error);
    alert("Unable to save mark list: " + error.message);
  } finally {
    markListSaving = false;
  }
}
async function loadSavedMarkLists() {
  const select = $("#savedMarkLists");
  if (!select) return;

  try {
    const lists = await getRecords("markLists");

    const normalize = value =>
      String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

    const uniqueMap = new Map();

    lists.forEach(item => {
      const className = normalize(item.className);
      const subject = normalize(item.subject);
      const period = normalize(item.period);

      if (className === "grade 10tha") return;

      const key = `${className}|${subject}|${period}`;

      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, item);
      }
    });

    const uniqueLists = Array.from(uniqueMap.values());

    // Rebuild dropdown completely
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select saved mark list";
    select.appendChild(placeholder);

    uniqueLists.forEach(item => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent =
        `${item.className || ""} - ${item.subject || ""} - ${item.period || ""}`;

      select.appendChild(option);
    });

    console.log("Total Firebase records:", lists.length);
    console.log("Unique dropdown entries:", uniqueLists.length);
    console.log(
      "Actual dropdown entries:",
      select.options.length - 1
    );

  } catch (error) {
    console.error("Error loading saved mark lists:", error);
    select.innerHTML =
      '<option value="">Unable to load saved lists</option>';
  }
}



async function editMarkList(viewOnly = false) {
  const id = $("#savedMarkLists")?.value;

  if (!id) {
    alert("Please select a saved mark list.");
    return;
  }

  try {
    const lists = await getRecords("markLists");

    const selected = lists.find(
      item => String(item.id) === String(id)
    );

    if (!selected) {
      alert("Saved mark list not found.");
      return;
    }

    const classSelect = $("#markListClass");
    const subjectInput = $("#markListSubject");
    const periodInput = $("#markListPeriod");

    if (!classSelect || !subjectInput || !periodInput) {
      throw new Error("Mark list fields are missing.");
    }

    const normalize = value =>
      String(value || "").trim().toLowerCase();

    const matchingOption = [...classSelect.options].find(
      option =>
        normalize(option.value) === normalize(selected.className)
    );

    if (!matchingOption) {
      throw new Error("Saved class was not found in class options.");
    }

    classSelect.value = matchingOption.value;
    subjectInput.value = selected.subject || "";
    periodInput.value = selected.period || "";

    // Load current active exam types and students.
  await loadMarkListStudents(true);

    // Do not change this ID until the list is successfully loaded.
  editingMarkListId = viewOnly ? null : selected.id;
    const savedStudents = Array.isArray(selected.students)
      ? selected.students
      : [];

    const rows = document.querySelectorAll(
      "#assessmentMarkBody tr[data-student-id]"
    );

    let matchedCount = 0;

    rows.forEach(row => {
      const studentId = String(row.dataset.studentId || "");

      const saved = savedStudents.find(
        student =>
          String(student.studentId || "") === studentId
      );

      if (!saved) return;

      matchedCount++;

      markListExamTypes.forEach(type => {
        const input = row.querySelector(
          `[data-field="${type.id}"]`
        );

        if (!input) return;

        let value = 0;

        // New dynamic saved mark format.
        if (
          saved.marksByType &&
          Object.prototype.hasOwnProperty.call(
            saved.marksByType,
            type.id
          )
        ) {
          value = Number(saved.marksByType[type.id]);
        } else {
          // Compatibility with old saved mark lists.
          const oldFields = {
            "short test 1": "test1",
            "short test 2": "test2",
            "short test 3": "test3",
            "activity": "activity",
            "homework": "homework",
            "mid exam": "midExam",
            "final exam": "finalExam"
          };

          const oldField = oldFields[
            normalize(type.name)
          ];

          if (oldField && saved[oldField] !== undefined) {
            value = Number(saved[oldField]);
          }
        }

        if (!Number.isFinite(value)) value = 0;

        const max = Number(type.maxMarks || 0);

        input.value = Math.max(0, Math.min(max, value));
      });

      const finalInput = row.querySelector(".final-exam-input");

if (finalInput) {
  let finalValue = Number(saved.finalExam || 0);

  if (!Number.isFinite(finalValue)) {
    finalValue = 0;
  }

  finalInput.value = Math.max(0, Math.min(50, finalValue));
}

    const firstInput =
  row.querySelector(".mark-input") ||
  row.querySelector(".final-exam-input");

if (firstInput) {
  calculateMarkListRow(firstInput);
}
    });

    rows.forEach(row => {
  row.querySelectorAll("input").forEach(input => {
    input.disabled = viewOnly;
  });
});

    console.log("EDITING MARK LIST ID:", editingMarkListId);
    console.log("MATCHED STUDENTS:", matchedCount);
    console.log("SAVED STUDENT DATA:", savedStudents);

    const message = $("#markListMessage");

   if (message) {
  message.textContent = viewOnly
    ? `Saved mark list loaded. ${matchedCount} student(s) loaded. View only.`
    : `Editing saved mark list. ${matchedCount} student(s) loaded.`;
}
    if (matchedCount === 0) {
      alert("No matching students found in the saved mark list.");
    }

  } catch (error) {
    console.error("Edit Mark List Error:", error);
    alert("Unable to open saved mark list: " + error.message);
  }
}


async function cancelMarkListEdit() {
  editingMarkListId = null;

  const savedSelect = $("#savedMarkLists");

  if (savedSelect && savedSelect.value) {
    await editMarkList(true);
    return;
  }

  const body = $("#assessmentMarkBody");
  const message = $("#markListMessage");

  if (body) {
    body.innerHTML = `
      <tr>
        <td colspan="14">Select a class first.</td>
      </tr>
    `;
  }

  if (message) {
    message.textContent = "Mark list editing cancelled.";
  }
}

function printMarkList() {
  const className = $("#markListClass")?.value || "";
  const subject = $("#markListSubject")?.value || "";
const period = $("#markListPeriod")?.value || "";
 const printDate = new Date().toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "long",
  year: "numeric"
}); 

  const rows = [
    ...document.querySelectorAll(
      "#assessmentMarkBody tr[data-student-id]"
    )
  ].sort((a, b) =>
    (a.cells[1]?.textContent || "").trim().localeCompare(
      (b.cells[1]?.textContent || "").trim(),
      undefined,
      { sensitivity: "base" }
    )
  );

  if (!rows.length) {
    alert("Please select a class first.");
    return;
  }

  const tableRows = rows.map((row, index) => {
    const dynamicMarks = markListExamTypes.map(type => {
      const input = row.querySelector(
        `[data-field="${type.id}"]`
      );
      return `<td>${input?.value || "0"}</td>`;
    }).join("");

    return `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(row.cells[1]?.textContent || "")}</td>
        <td>${escapeHTML(row.cells[2]?.textContent || "")}</td>
        <td>${escapeHTML(row.cells[3]?.textContent || "")}</td>
        <td>${escapeHTML(row.cells[4]?.textContent || "")}</td>
        ${dynamicMarks}
        <td>${row.querySelector(".ca-total")?.textContent || "0"}</td>
        <td>${row.querySelector(".final-exam-input")?.value || "0"}</td>
        <td>${row.querySelector(".total")?.textContent || "0"}</td>
        <td>${row.querySelector(".grade")?.textContent || "F"}</td>
        <td>${row.querySelector(".remark")?.textContent || "Fail"}</td>
      </tr>
    `;
  }).join("");

  // RESULT STATISTICS
  const ranges = [
    { label: "Below 50%", min: 0, max: 49.99 },
    { label: "50–75%", min: 50, max: 75 },
    { label: "76–85%", min: 76, max: 85 },
    { label: "Above 85%", min: 85, max: 100.01 }
  ];

  const statisticsRows = ranges.map(range => {
    const students = rows.filter(row => {
      const total = Number(
        row.querySelector(".total")?.textContent || 0
      );
      return total >= range.min && total < range.max + 0.001;
    });

    const male = students.filter(row =>
      ["M", "MALE"].includes(
        (row.cells[1]?.textContent || "").trim().toUpperCase()
      )
    ).length;

    const female = students.filter(row =>
      ["F", "FEMALE"].includes(
        (row.cells[1]?.textContent || "").trim().toUpperCase()
      )
    ).length;

    return `
      <tr>
        <td>${range.label}</td>
        <td>${male}</td>
        <td>${female}</td>
        <td>${students.length}</td>
      </tr>
    `;
  }).join("");

  const dynamicHeaders = markListExamTypes.map(type => {
    return `<th>${escapeHTML(type.name)} /${Number(type.maxMarks)}</th>`;
  }).join("");

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Please allow pop-ups to print the mark list.");
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Examination Mark List</title>
      <style>
        @page {
          size: A4 landscape;
          margin: 10mm;
        }

        body {
          font-family: Arial, sans-serif;
          padding: 15px;
          color: black;
        }

        h2, h3, p {
          text-align: center;
        }

        h2 {
          font-size: 18px;
        }

        h3 {
          margin-top: 25px;
          font-size: 15px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin: 12px 0;
        }

        th, td {
          border: 1px solid black;
          padding: 5px;
          text-align: center;
          font-size: 10px;
        }

        th {
          background: #eee;
        }

        .signatures p {
          text-align: left;
          margin: 12px 0;
        }

        @media print {
          body {
            padding: 0;
          }
        }
      </style>
    </head>

    <body>
      <h2>CONTINUOUS ASSESSMENT & FINAL EXAMINATION MARK LIST</h2>

      <p><strong>Class:</strong> ${escapeHTML(className)}</p>
      <p><strong>Subject:</strong> ${escapeHTML(subject)}</p>
      <p><strong>Period:</strong> ${escapeHTML(period)}</p>
      <p><strong>Print Date:</strong> ${printDate}</p>
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Student Name</th>
            <th>Student ID</th>
            <th>Sex</th>
            <th>Age</th>
            ${dynamicHeaders}
            <th>CA /50</th>
            <th>Final Exam /50</th>
            <th>Total /100</th>
            <th>Grade</th>
            <th>Remark</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>

      <h3>STUDENT RESULT SUMMARY</h3>

      <table>
        <thead>
          <tr>
            <th rowspan="2">Result Range</th>
            <th colspan="3">Number of Students</th>
          </tr>
          <tr>
            <th>Male (M)</th>
            <th>Female (F)</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          ${statisticsRows}
        </tbody>
      </table>

      <div class="signatures">
        <p>Subject Teacher: __________________________________</p>
        <p>Department Head: __________________________________</p>
        <p>V/Director: ________________________________________</p>
        <p>School Director: ___________________________________</p>
        <p>Date: _____________________________________________</p>
      </div>

      <script>
        window.onload = function() {
          window.print();
        };
      <\/script>
    </body>
    </html>
  `);

  printWindow.document.close();
}

function exportMarkListCSV() {
  const className = $("#markListClass")?.value || "";
  const subject = $("#markListSubject")?.value || "";
  const period = $("#markListPeriod")?.value || "";

  const rows = [
    ...document.querySelectorAll(
      "#assessmentMarkBody tr[data-student-id]"
    )
  ];

  if (!rows.length) {
    alert("Please select a class first.");
    return;
  }

  const csvRows = [
    [
      "No.",
      "Student Name",
      "Student ID",
      "Short Test 1 /5",
      "Short Test 2 /5",
      "Short Test 3 /5",
      "Activity /5",
      "Homework /5",
      "Mid Exam /25",
      "CA /50",
      "Final Exam /50",
      "Total /100",
      "Grade",
      "Remark"
    ],
    ...rows.map((row, index) => {
      const mark = field =>
        row.querySelector(`[data-field="${field}"]`)?.value || "0";

      return [
        index + 1,
        row.cells[1].textContent,
        row.cells[2].textContent,
        mark("test1"),
        mark("test2"),
        mark("test3"),
        mark("activity"),
        mark("homework"),
        mark("midExam"),
        row.querySelector(".ca-total").textContent,
        mark("finalExam"),
       row.querySelector(".total")?.textContent || "0",
        row.querySelector(".grade").textContent,
        row.querySelector(".remark").textContent
      ];
    })
  ];

  const csv = [
    ["Class", className],
    ["Subject", subject],
    ["Period", period],
    [],
    ...csvRows
  ].map(row =>
    row.map(value =>
      `"${String(value ?? "").replace(/"/g, '""')}"`
    ).join(",")
  ).join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `Mark-List-${className}-${subject}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

// Make functions available to HTML onclick handlers
window.addStudent = addStudent;
window.editStudent = editStudent;
window.updateStudent = updateStudent;
window.cancelStudentEdit = cancelStudentEdit;
window.showPage = showPage;
window.removeRecord = removeRecord;
window.editTeacher = editTeacher;
window.updateTeacher = updateTeacher;
window.cancelTeacherEdit = cancelTeacherEdit;

/* DELETE RECORDS */

async function removeRecord(id, collectionName) {
  const confirmed = confirm("Are you sure you want to delete this record?");
  if (!confirmed) return;

  try {
    await deleteRecord(collectionName, id);

    if (collectionName === "students") await loadStudents();
    if (collectionName === "teachers") await loadTeachers();
    if (collectionName === "classes") await loadClasses();
if (collectionName === "attendance") {
  await loadAttendanceRecords();
  await loadClassAttendanceRecords();
}
    if (collectionName === "performance") await loadPerformanceRecords();
    if (collectionName === "results") await loadResults();
    if (collectionName === "markLists") await loadSavedMarkLists();

    await loadDashboard();
  } catch (error) {
    console.error(error);
    alert("Unable to delete record: " + error.message);
  }
}


/* REPORTS */

function changeReportType() {
  const type = $("#reportType")?.value;
  const filters = $("#reportDateFilters");
  const output = $("#reportOutput");
  const message = $("#reportMessage");

  if (!type || !filters) return;

  filters.style.display = type === "overview" ? "none" : "block";

  document.getElementById("markListFilters")?.remove();

  if (type === "marklist") {
    filters.insertAdjacentHTML(
      "afterend",
      `
        <div id="markListFilters" class="panel">
          <label>Select Class</label>
<select id="markListClass" onchange="loadMarkListStudents()">
  <option value="">Select Class</option>
</select>

          <label>Subject</label>
         <select id="reportMarkListSubject">
  <option value="">All Subjects</option>
</select>
        </div>
      `
    );

    loadMarkListFilters();
  }

  if (output) {
    output.innerHTML = "<p>Click Generate Report to create the selected report.</p>";
  }

  if (message) message.textContent = "";
}


async function loadMarkListFilters() {
  try {
    const [classes, results, exams] = await Promise.all([
      getRecords("classes"),
      getRecords("results"),
      getRecords("exams")
    ]);

    const classSelect = $("#markListFilters #reportMarkListClass");
const subjectSelect = $("#markListFilters #reportMarkListSubject");
    if (classSelect) {
      classSelect.innerHTML =
        `<option value="">All Classes</option>` +
        classes.map(item =>
          `<option value="${escapeHTML(item.name || "")}">${escapeHTML(item.name || "")}</option>`
        ).join("");
    }

    const subjects = [
      ...new Set([
        ...results.map(item => item.subject),
        ...exams.map(item => item.subject)
      ].filter(Boolean))
    ].sort();

    if (subjectSelect) {
      subjectSelect.innerHTML =
        `<option value="">All Subjects</option>` +
        subjects.map(subject =>
          `<option value="${escapeHTML(subject)}">${escapeHTML(subject)}</option>`
        ).join("");
    }
  } catch (error) {
    console.error("Unable to load mark list filters:", error);
  }
}


function reportDateMatches(date, fromDate, toDate) {
  if (!date) return false;

  const value = String(date);

  if (fromDate && value < fromDate) return false;
  if (toDate && value > toDate) return false;

  return true;
}


function getReportDateRange() {
  return {
    fromDate: $("#reportFromDate")?.value || "",
    toDate: $("#reportToDate")?.value || ""
  };
}


/* OVERVIEW REPORT */

async function generateOverviewReport(output) {
  const [
    students,
    teachers,
    classes,
    attendance,
    exams,
    results,
    performance
  ] = await Promise.all([
    getRecords("students"),
    getRecords("teachers"),
    getRecords("classes"),
    getRecords("attendance"),
    getRecords("exams"),
    getRecords("results"),
    getRecords("performance")
  ]);

  output.innerHTML = `
    <h2 style="text-align:center;">SCHOOL OVERVIEW REPORT</h2>
    <p><strong>Generated:</strong> ${escapeHTML(getLocalDate())}</p>

    <table>
      <thead>
        <tr>
          <th>Category</th>
          <th>Total Records</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Students</td><td>${students.length}</td></tr>
        <tr><td>Teachers</td><td>${teachers.length}</td></tr>
        <tr><td>Classes</td><td>${classes.length}</td></tr>
        <tr><td>Attendance Records</td><td>${attendance.length}</td></tr>
        <tr><td>Examinations</td><td>${exams.length}</td></tr>
        <tr><td>Student Results</td><td>${results.length}</td></tr>
        <tr><td>Teacher Evaluations</td><td>${performance.length}</td></tr>
      </tbody>
    </table>
  `;
}


/* ATTENDANCE REPORT */

async function generateAttendanceReport(output, fromDate, toDate) {
  const records = await getRecords("attendance");

  const filtered = records.filter(record =>
    reportDateMatches(record.date, fromDate, toDate)
  );

  const students = filtered.filter(record =>
    record.personType === "students"
  );

  const teachers = filtered.filter(record =>
    record.personType === "teachers"
  );

  const renderAttendanceSection = (title, sectionRecords) => {
    const countStatus = status =>
      sectionRecords.filter(record =>
        String(record.status || "").toLowerCase() === status.toLowerCase()
      ).length;

    const rows = sectionRecords
      .slice()
      .sort((a, b) =>
        String(b.date || "").localeCompare(String(a.date || ""))
      )
      .map(record => `
        <tr>
          <td>${escapeHTML(record.date || "")}</td>
          <td>${escapeHTML(record.name || "")}</td>
          <td>${escapeHTML(record.code || "")}</td>
          <td>${escapeHTML(record.status || "")}</td>
        </tr>
      `).join("");

    return `
      <h2 style="text-align:center;">${escapeHTML(title)}</h2>

      <h3>Attendance Summary</h3>
      <table>
        <tbody>
          <tr><th>Total Records</th><td>${sectionRecords.length}</td></tr>
          <tr><th>Present</th><td>${countStatus("Present")}</td></tr>
          <tr><th>Absent</th><td>${countStatus("Absent")}</td></tr>
          <tr><th>Late</th><td>${countStatus("Late")}</td></tr>
        </tbody>
      </table>

      <h3>Attendance Details</h3>
      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>ID</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${rows || `<tr><td colspan="4">No attendance records found.</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  };

  output.innerHTML = `
    <h2 style="text-align:center;">ATTENDANCE REPORT</h2>

    <p>
      <strong>Period:</strong>
      ${escapeHTML(fromDate || "All dates")} to
      ${escapeHTML(toDate || "All dates")}
    </p>

    ${renderAttendanceSection("STUDENT ATTENDANCE SUMMARY AND DETAILS", students)}

    <hr style="margin:30px 0;">

    ${renderAttendanceSection("TEACHER ATTENDANCE SUMMARY AND DETAILS", teachers)}
  `;
}


/* EXAMINATION RESULTS REPORT */

async function generateResultsReport(output, fromDate, toDate) {
  const results = await getRecords("results");

  const filtered = results.filter(result =>
    reportDateMatches(result.examDate, fromDate, toDate)
  );

  const rows = filtered
    .slice()
    .sort((a, b) =>
      String(a.examName || "").localeCompare(String(b.examName || ""))
    )
    .map(result => `
      <tr>
        <td>${escapeHTML(result.examName || "")}</td>
        <td>${escapeHTML(result.className || "")}</td>
        <td>${escapeHTML(result.subject || "")}</td>
        <td>${escapeHTML(result.studentName || "")}</td>
        <td>${escapeHTML(result.studentCode || "")}</td>
        <td>${escapeHTML(result.marks ?? "")}</td>
        <td>${escapeHTML(result.totalMarks ?? "")}</td>
        <td>${Number(result.percentage || 0).toFixed(2)}%</td>
        <td>${escapeHTML(result.grade || "")}</td>
      </tr>
    `).join("");

  const average = filtered.length
    ? filtered.reduce((sum, item) =>
        sum + Number(item.percentage || 0), 0
      ) / filtered.length
    : 0;

  output.innerHTML = `
    <h2 style="text-align:center;">EXAMINATION RESULTS REPORT</h2>

    <p>
      <strong>Period:</strong>
      ${escapeHTML(fromDate || "All dates")} to
      ${escapeHTML(toDate || "All dates")}
    </p>

    <p><strong>Total Student Results:</strong> ${filtered.length}</p>
    <p><strong>Average Percentage:</strong> ${average.toFixed(2)}%</p>

    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Exam</th>
            <th>Class</th>
            <th>Subject</th>
            <th>Student</th>
            <th>Student ID</th>
            <th>Mark</th>
            <th>Total</th>
            <th>Percentage</th>
            <th>Grade</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td colspan="9">No examination results found.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}


/* TEACHER PERFORMANCE REPORT */

async function generatePerformanceReport(output, fromDate, toDate) {
  const records = await getRecords("performance");

  const filtered = records.filter(record =>
    reportDateMatches(record.date, fromDate, toDate)
  );

  const rows = filtered
    .slice()
    .sort((a, b) =>
      String(b.date || "").localeCompare(String(a.date || ""))
    )
    .map(record => `
      <tr>
        <td>${escapeHTML(record.teacherName || "")}</td>
        <td>${escapeHTML(record.teacherCode || "")}</td>
        <td>${escapeHTML(record.department || "")}</td>
        <td>${escapeHTML(record.date || "")}</td>
        <td>
          ${escapeHTML(record.totalScore ?? "")}/
          ${escapeHTML(record.maximumScore ?? "")}
        </td>
        <td>${Number(record.percentage || 0).toFixed(1)}%</td>
      <td>${escapeHTML(getRatingLabel(record.overallRating || ""))}</td>
      </tr>
    `).join("");

  const average = filtered.length
    ? filtered.reduce((sum, item) =>
        sum + Number(item.percentage || 0), 0
      ) / filtered.length
    : 0;

  output.innerHTML = `
    <h2 style="text-align:center;">TEACHER PERFORMANCE REPORT</h2>

    <p>
      <strong>Period:</strong>
      ${escapeHTML(fromDate || "All dates")} to
      ${escapeHTML(toDate || "All dates")}
    </p>

    <p><strong>Total Evaluations:</strong> ${filtered.length}</p>
    <p><strong>Average Performance:</strong> ${average.toFixed(2)}%</p>

    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Teacher</th>
            <th>Teacher ID</th>
            <th>Department</th>
            <th>Date</th>
            <th>Score</th>
            <th>Percentage</th>
            <th>Rating</th>
          </tr>
        </thead>
        <tbody>
          ${rows || `<tr><td colspan="7">No teacher evaluations found.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}


/* EXAMINATION MARK LIST HELPERS */

function findStudentMark(results, markLists, studentId, category) {
  const resultMatches = results.filter(result =>
    String(result.studentId) === String(studentId) &&
    getMarkListCategory(result.examName) === category
  );

  if (resultMatches.length) {
    resultMatches.sort((a, b) =>
      String(b.examDate || "").localeCompare(String(a.examDate || ""))
    );
    return resultMatches[0];
  }

  const fields = {
    short1: "test1",
    short2: "test2",
    short3: "test3",
    activity: "activity",
    homework: "homework",
    mid: "midExam",
    final: "finalExam"
  };

  const field = fields[category];
  if (!field) return null;

  for (const list of (markLists || [])) {
    const student = (list.students || []).find(item =>
      String(item.studentId) === String(studentId)
    );

    if (student && student[field] !== undefined) {
      return {
        marks: student[field],
        totalMarks: field === "midExam" ? 25 :
                    field === "finalExam" ? 50 : 5
      };
    }
  }

  return null;
}


function getWeightedMark(result, weight) {
  if (!result) return null;

  if (result.totalMarks === undefined) {
    return Number(result.marks);
  }

  const marks = Number(result.marks);
  const total = Number(result.totalMarks);

  if (!Number.isFinite(marks) || !Number.isFinite(total) || total <= 0) {
    return null;
  }

  return (marks / total) * weight;
}

function getStudentSexLabel(sex) {
  const value = String(sex || "").trim().toLowerCase();

  if (value === "m" || value === "male") {
    return "M (Male)";
  }

  if (value === "f" || value === "female") {
    return "F (Female)";
  }

  return "";
}

/* GENERATE CONSOLIDATED EXAMINATION MARK LIST */

async function generateMarkListReport(output, fromDate, toDate) {
  try {
    const [students, markLists] = await Promise.all([
      getRecords("students"),
      getRecords("markLists")
    ]);

    const className =
  $("#markListFilters #reportMarkListClass")?.value || "";

const subject =
  $("#markListFilters #reportMarkListSubject")?.value?.trim() || "";

    let filteredLists = markLists.filter(list => {
      const matchesClass = !className ||
        String(list.className || "").trim().toLowerCase() ===
        className.trim().toLowerCase();

      const matchesSubject = !subject ||
        String(list.subject || "").trim().toLowerCase() ===
        subject.toLowerCase();

      const dateValue = list.updatedAt || "";

      const matchesDate =
        (!fromDate && !toDate) ||
        reportDateMatches(dateValue, fromDate, toDate);

      return matchesClass && matchesSubject && matchesDate;
    });

    if (!filteredLists.length) {
      output.innerHTML = `
        <h2 style="text-align:center;">
          CONTINUOUS ASSESSMENT & FINAL EXAMINATION MARK LIST
        </h2>
        <p>No saved mark lists match the selected filters.</p>
      `;
      return;
    }

    const sections = filteredLists.map(list => {
      const rows = (list.students || []).map((mark, index) => {
        const registeredStudent = students.find(student =>
          String(student.id) === String(mark.studentId)
        );

        const test1 = Number(mark.test1 || 0);
        const test2 = Number(mark.test2 || 0);
        const test3 = Number(mark.test3 || 0);
        const activity = Number(mark.activity || 0);
        const homework = Number(mark.homework || 0);
        const mid = Number(mark.midExam || 0);
        const finalExam = Number(mark.finalExam || 0);

        const caTotal =
          test1 + test2 + test3 + activity + homework + mid;

        const total = caTotal + finalExam;

        const grade = mark.grade ||
          (total >= 85 ? "A" :
           total >= 76 ? "B" :
           total >= 50 ? "C" : "F");

        const remark = mark.remark ||
          calculateMarkListRemark(total);

        return `
          <tr>
            <td>${index + 1}</td>
            <td>${escapeHTML(
              mark.name || registeredStudent?.name ||
              registeredStudent?.fullName || ""
            )}</td>
            <td>${escapeHTML(registeredStudent?.age ?? "")}</td>
            <td>${escapeHTML(
              getStudentSexLabel(
                registeredStudent?.sex || registeredStudent?.gender
              )
            )}</td>
            <td>${test1.toFixed(2)}</td>
            <td>${test2.toFixed(2)}</td>
            <td>${test3.toFixed(2)}</td>
            <td>${activity.toFixed(2)}</td>
            <td>${homework.toFixed(2)}</td>
            <td>${mid.toFixed(2)}</td>
            <td>${caTotal.toFixed(2)}</td>
            <td>${finalExam.toFixed(2)}</td>
            <td>${total.toFixed(2)}</td>
            <td>${escapeHTML(grade)}</td>
            <td>${escapeHTML(remark)}</td>
          </tr>
        `;
      }).join("");

      return `
        <section class="mark-list-section">
          <h2>CONTINUOUS ASSESSMENT & FINAL EXAMINATION MARK LIST</h2>

          <div class="mark-list-info">
            <div><strong>School:</strong>
              ${escapeHTML(currentUser?.displayName || "School")}
            </div>
            <div><strong>Class:</strong>
              ${escapeHTML(list.className || "")}
            </div>
            <div><strong>Subject:</strong>
              ${escapeHTML(list.subject || "")}
            </div>
            <div><strong>Period:</strong>
              ${escapeHTML(list.period || "")}
            </div>
          </div>

          <div class="mark-list-table-wrap">
            <table class="mark-list-table">
              <thead>
                <tr>
                  <th rowspan="2">No.</th>
                  <th rowspan="2">Name</th>
                  <th rowspan="2">Age</th>
                  <th rowspan="2">Sex</th>
                  <th colspan="7">Continuous Assessment (50%)</th>
                  <th rowspan="2">Final Exam (50%)</th>
                  <th rowspan="2">Total (100%)</th>
                  <th rowspan="2">Grade</th>
                  <th rowspan="2">Remark</th>
                </tr>
                <tr>
                  <th>Short Test 1 (5%)</th>
                  <th>Short Test 2 (5%)</th>
                  <th>Short Test 3 (5%)</th>
                  <th>Activity (5%)</th>
                  <th>Homework (5%)</th>
                  <th>Mid Exam (25%)</th>
                  <th>Subtotal (50%)</th>
                </tr>
              </thead>
              <tbody>
                ${rows || `
                  <tr>
                    <td colspan="15">No students found in this saved mark list.</td>
                  </tr>
                `}
              </tbody>
            </table>
          </div>

          <div class="mark-list-legend">
  <h3>Classification</h3>

  <p>
    <strong>M:</strong> Male |
    <strong>F:</strong> Female
  </p>

  <p>
    <strong>Below 50%:</strong> Below 50% |
    <strong>50–75%:</strong> 50–75% |
    <strong>76–85%:</strong> 76–85% |
    <strong>Above 85%:</strong> Above 85%
  </p>
</div>

          <div class="mark-list-signatures">
            <div>Subject Teacher: ____________________</div>
            <div>Department Head: ____________________</div>
            <div>School Director: ____________________</div>
            <div>Date: ____________________</div>
          </div>
        </section>
      `;
    });

    output.innerHTML = sections.join(
      `<div style="page-break-after:always;"></div>`
    );

  } catch (error) {
    console.error("Mark list report error:", error);
    output.innerHTML = `
      <p>Unable to generate mark list report: ${
        escapeHTML(error.message)
      }</p>
    `;
  }
}
/* GENERATE SELECTED REPORT */

async function generateReport() {
  const output = $("#reportOutput");
  const message = $("#reportMessage");
  const type = $("#reportType")?.value;

  if (!output || !type) return;

  const { fromDate, toDate } = getReportDateRange();

 if (fromDate && toDate && fromDate > toDate) {
  if (message) {
    message.textContent = "Start date cannot be after end date.";
  }
  return;
}

  output.innerHTML = "<p>Generating report...</p>";

  if (message) message.textContent = "";

  try {
    if (type === "overview") {
      await generateOverviewReport(output);
    } else if (type === "attendance") {
      await generateAttendanceReport(output, fromDate, toDate);
    } else if (type === "results") {
      await generateResultsReport(output, fromDate, toDate);
    } else if (type === "marklist") {
      await generateMarkListReport(output, fromDate, toDate);
    } else if (type === "performance") {
      await generatePerformanceReport(output, fromDate, toDate);
    } else {
      throw new Error("Please select a valid report type.");
    }

    if (message) message.textContent = "Report generated successfully.";
  } catch (error) {
    console.error("Report error:", error);
    output.innerHTML = "<p>Unable to generate report.</p>";

    if (message) {
      message.textContent = "Error: " + error.message;
    }
  }
}


/* SHARE REPORT */

function getReportShareContent() {
  const output = $("#reportOutput");

  if (
    !output ||
    !output.innerHTML.trim() ||
    output.textContent.includes("Select a report type")
  ) {
    alert("Please generate a report first.");
    return null;
  }

  const title =
    output.querySelector("h2")?.textContent?.trim() ||
    "LSAN WIN School Report";

  const textContent = output.innerText || output.textContent || "";

  return {
    title,
    text: `${title}\nLSAN WIN School Management System\n\n${textContent}`
  };
}


function emailReport() {
  const report = getReportShareContent();
  if (!report) return;

  const subject = encodeURIComponent(
    report.title + " - LSAN WIN School Management System"
  );

  const body = encodeURIComponent(
    report.text +
    "\n\nFor a PDF copy, print the report and choose Save as PDF."
  );

  window.location.href = `mailto:?subject=${subject}&body=${body}`;
}


function whatsappReport() {
  const report = getReportShareContent();
  if (!report) return;

  window.open(
    `https://wa.me/?text=${encodeURIComponent(report.text)}`,
    "_blank",
    "noopener"
  );
}


function telegramReport() {
  const report = getReportShareContent();
  if (!report) return;

  window.open(
    `https://t.me/share/url?url=&text=${encodeURIComponent(report.text)}`,
    "_blank",
    "noopener"
  );
}


async function shareReport() {
  const report = getReportShareContent();
  if (!report) return;

  if (navigator.share) {
    try {
      await navigator.share({
        title: report.title,
        text: report.text
      });
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Report sharing failed:", error);
        alert("Unable to share the report. Please try Gmail, WhatsApp or Telegram.");
      }
    }
  } else {
    try {
      await navigator.clipboard.writeText(report.text);
      alert("Report text copied. You can paste it into your preferred app.");
    } catch (error) {
      alert("Sharing is not supported by this browser. Please use Gmail, WhatsApp or Telegram.");
    }
  }
}


/* PRINT REPORT */

function printReport() {
  const output = $("#reportOutput");

  if (!output || !output.innerHTML.trim()) {
    alert("Please generate a report first.");
    return;
  }

  const dynamicHeaders = markListExamTypes.map(type => {
  return `<th>${escapeHTML(type.name)} /${Number(type.maxMarks)}</th>`;
}).join("");
  
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    alert("Popup blocked. Please allow popups and try again.");
   
    return;
  }

  const isMarkList = $("#reportType")?.value === "marklist";
  const pageSize = isMarkList ? "A3 landscape" : "A4 landscape";

  printWindow.document.open();

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>LSAN WIN - School Report</title>

      <style>
        @page {
          size: ${pageSize};
          margin: 10mm;
        }

        * {
          box-sizing: border-box;
        }

        body {
          font-family: Arial, sans-serif;
          color: #111827;
          font-size: 11px;
          margin: 0;
          line-height: 1.4;
        }

        h2 {
          text-align: center;
          font-size: 18px;
          margin: 8px 0 14px;
        }

        h3 {
          font-size: 14px;
          margin: 12px 0 7px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin: 12px 0;
        }

        th, td {
          border: 1px solid #374151;
          padding: 6px;
          text-align: center;
          vertical-align: middle;
        }

        th {
          background: #e5e7eb;
          font-weight: bold;
        }

        p {
          margin: 5px 0;
        }

        .mark-list-section {
          width: 100%;
        }

        .mark-list-info {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px;
          margin: 10px 0;
        }

        .mark-list-table {
          font-size: 9px;
          table-layout: auto;
        }

        .mark-list-table th,
        .mark-list-table td {
          padding: 5px 3px;
          white-space: nowrap;
        }

        .mark-list-legend {
          border: 1px solid #555;
          padding: 8px;
          margin-top: 14px;
        }

        .mark-list-signatures {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 25px;
          margin-top: 35px;
        }

        .mark-list-signatures div {
          padding-top: 8px;
        }

        button {
          padding: 9px 18px;
          margin-bottom: 15px;
          cursor: pointer;
        }

        @media screen {
          body {
            max-width: 1500px;
            margin: 20px auto;
            padding: 20px;
          }
        }

        @media print {
          button {
            display: none !important;
          }

          tr {
            page-break-inside: avoid;
          }

          .mark-list-section {
            page-break-inside: avoid;
          }

          .mark-list-table {
            font-size: 8px;
          }
        }
      </style>
    </head>

    <body>
      <button onclick="window.print()">PRINT REPORT</button>
      ${output.innerHTML}
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();
}

/* APP INITIALIZATION AND GLOBAL HANDLERS */

Object.assign(window, {
  showPage,
  addStudent,
  addTeacher,
  addClass,
  removeRecord,

  renderPerformanceAreas,
  addPerformanceArea,
  editPerformanceArea,
  deletePerformanceArea,
  updatePerformanceScore,
  savePerformance,
  editPerformance,
  cancelPerformanceEdit,
  printPerformance,

  loadAttendanceNames,
saveAttendance,
loadAttendanceRecords,
editAttendance,

loadClassAttendanceClasses,
loadClassAttendanceStudents,
saveClassAttendance,
loadClassAttendanceRecords,
editClassAttendance,
  
  loadExamClasses,
  saveExam,
  loadExams,
  loadExamOptions,
  loadExamDetails,
  selectExamForResults,

  saveResult,
  loadResults,
  editResult,
  cancelResultEdit,
  removeExam,

  loadMarkListClasses,
  loadMarkListStudents,
  calculateMarkListRow,
  calculateAllMarkListRows,
  saveMarkList,
  loadSavedMarkLists,
  editMarkList,
  cancelMarkListEdit,
  printMarkList,
  exportMarkListCSV,

  changeReportType,
  generateReport,
  printReport,
  emailReport,
  whatsappReport,
  telegramReport,
  shareReport
});

// ================================
// EXAM TYPES SETTINGS
// ================================



let editingExamTypeId = null;

async function loadExamTypes() {
  const container = document.getElementById("examTypesList");
  if (!container) return;

  container.textContent = "Loading exam types...";

  try {
    const examTypes = await getRecords("examTypes");

    if (examTypes.length === 0) {
      container.textContent = "No exam types configured yet.";
      return;
    }

    container.innerHTML = "";

    examTypes.forEach(type => {
      const item = document.createElement("div");
      item.className = "panel";

      const name = document.createElement("strong");
      name.textContent = type.name || "";

      const details = document.createElement("p");
      details.textContent =
        `Maximum Marks: ${type.maxMarks} | Section: ${type.section} | Status: ${type.active === false ? "Inactive" : "Active"}`;

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.textContent = "Edit";
      editButton.onclick = () => editExamType(type.id);

      const deactivateButton = document.createElement("button");
      deactivateButton.type = "button";
      deactivateButton.textContent =
        type.active === false ? "Activate" : "Deactivate";

      deactivateButton.onclick = () =>
        toggleExamTypeStatus(type.id, type.active !== false);

      item.append(name, details, editButton, deactivateButton);
      container.appendChild(item);
    });

  } catch (error) {
    console.error("Load exam types error:", error);
    container.textContent = "Error loading exam types: " + error.message;
  }
}


function editExamType(id) {
  getRecords("examTypes").then(examTypes => {
    const type = examTypes.find(item =>
      String(item.id) === String(id)
    );

    if (!type) {
      alert("Exam type not found.");
      return;
    }

    editingExamTypeId = type.id;

    document.getElementById("examTypeName").value = type.name || "";
    document.getElementById("examTypeMaxMarks").value = type.maxMarks || "";
    document.getElementById("examTypeSection").value = type.section || "CA";

    document.getElementById("saveExamTypeButton").textContent = "Update Exam Type";
    document.getElementById("cancelExamTypeEditButton").style.display = "inline-block";

    document.getElementById("examTypeMessage").textContent =
      "Editing: " + type.name;

    document.getElementById("examTypeName").focus();
  }).catch(error => {
    console.error(error);
    alert("Unable to edit exam type: " + error.message);
  });
}

window.editExamType = editExamType;


function cancelEditExamType() {
  editingExamTypeId = null;

  document.getElementById("examTypeName").value = "";
  document.getElementById("examTypeMaxMarks").value = "";
  document.getElementById("examTypeSection").value = "CA";

  document.getElementById("saveExamTypeButton").textContent = "Add Exam Type";
  document.getElementById("cancelExamTypeEditButton").style.display = "none";

  document.getElementById("examTypeMessage").textContent =
    "Edit cancelled.";
}

window.cancelEditExamType = cancelEditExamType;



async function saveExamType() {
  const nameInput = document.getElementById("examTypeName");
  const maxInput = document.getElementById("examTypeMaxMarks");
  const sectionInput = document.getElementById("examTypeSection");
  const message = document.getElementById("examTypeMessage");

  const name = nameInput?.value.trim();
  const maxMarks = Number(maxInput?.value);
  const section = sectionInput?.value;

  if (
    !name ||
    !maxInput?.value ||
    !Number.isFinite(maxMarks) ||
    maxMarks <= 0 ||
    !["CA", "Final"].includes(section)
  ) {
    if (message) {
      message.textContent = "Please enter valid exam type details.";
    }
    return;
  }

  try {
    const existingTypes = await getRecords("examTypes");

    const duplicate = existingTypes.some(type =>
      String(type.name || "").trim().toLowerCase() === name.toLowerCase() &&
      String(type.id) !== String(editingExamTypeId)
    );

    if (duplicate) {
      if (message) message.textContent = "This exam type already exists.";
      return;
    }

    const data = {
      name,
      maxMarks,
      section
    };

    if (editingExamTypeId) {
      await updateRecord("examTypes", editingExamTypeId, data);
      cancelEditExamType();

      if (message) {
        message.textContent = "Exam type updated successfully!";
      }
    } else {
      await addRecord("examTypes", {
        ...data,
        active: true
      });

      nameInput.value = "";
      maxInput.value = "";

      if (message) {
        message.textContent = "Exam type saved successfully!";
      }
    }

    await loadExamTypes();

  } catch (error) {
    console.error("Save exam type error:", error);

    if (message) {
      message.textContent = "Error: " + error.message;
    }
  }
}

window.saveExamType = saveExamType;
window.loadExamTypes = loadExamTypes;


async function toggleExamTypeStatus(id, currentlyActive) {
  const action = currentlyActive ? "deactivate" : "activate";

  if (!confirm(`Are you sure you want to ${action} this exam type?`)) {
    return;
  }

  try {
    await updateRecord("examTypes", id, {
      active: !currentlyActive
    });

    await loadExamTypes();

  } catch (error) {
    console.error("Exam type status error:", error);
    alert("Unable to change exam type status: " + error.message);
  }
}

window.toggleExamTypeStatus = toggleExamTypeStatus;


// RESTORE AUTHENTICATION STATE

onAuthStateChanged(auth, user => {
  currentUser = user || null;

  if (!user) {
    window.location.replace("./login.html");
    return;
  }

  const content = document.getElementById("content");

  if (content) {
    showPage("dashboard");
  }
});
