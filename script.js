
/* ==========================================
   GROUP B — MAIN EXPERIMENT CONTROLLER
   Two-day experimental procedure
========================================== */


/* 1. STORAGE SETTINGS */

const REGISTRATION_KEY = "groupBRegistrations";

const RESULTS_KEY = "groupBResults";

const SESSION_KEY = "activeParticipant";

const condition = document.body.dataset.condition;


/* ==========================================
   2. PAGE SECTIONS
========================================== */

const setupSection =
    document.getElementById("setup-section");

const instructionsSection =
    document.getElementById("instructions-section");

const drawingSection =
    document.getElementById("drawing-section");

const reviewSection =
    document.getElementById("review-section");

const breakSection =
    document.getElementById("break-section");

const completionSection =
    document.getElementById("completion-section");


/* ==========================================
   3. PAGE ELEMENTS
========================================== */

const setupStatus =
    document.getElementById("setup-status");

const setupError =
    document.getElementById("setup-error");

const drawingError =
    document.getElementById("drawing-error");

const reviewError =
    document.getElementById("review-error");

const saveStatus =
    document.getElementById("save-status");

const instructionPhase =
    document.getElementById("instruction-phase");

const instructionDescription =
    document.getElementById("instruction-description");

const referenceInstructions =
    document.getElementById("reference-instructions");

const beginButton =
    document.getElementById("begin-test");

const undoButton =
    document.getElementById("undo-button");

const clearButton =
    document.getElementById("clear-button");

const previousButton =
    document.getElementById("previous-button");

const nextButton =
    document.getElementById("next-button");

const answerInput =
    document.getElementById("constellation-answer");

const reviewBackButton =
    document.getElementById("review-back-button");

const submitSessionButton =
    document.getElementById("submit-session-button");

const phaseLabel =
    document.getElementById("test-phase");

const datasetLabel =
    document.getElementById("current-dataset");

const progressText =
    document.getElementById("progress-text");

const progressBar =
    document.getElementById("progress-bar");

const referenceLegend =
    document.getElementById("reference-legend-item");

const westernName =
    document.getElementById("western-constellation-name");

const breakParticipantID =
    document.getElementById("break-participant-id");

const day1HomeButton =
    document.getElementById("day1-home-button");

const continueSurveyButton =
    document.getElementById("continue-survey-button");


/* ==========================================
   4. EXPERIMENT VARIABLES
========================================== */

let participant = null;

let participantID = "";

let experimentID = "";

let selectedSet = "";

let constellations = [];

let experimentRecord = null;

let currentIndex = 0;

let phase = "immediate";

let taskStartTime = null;

let currentSection = null;

let experimentReady = false;

let submitting = false;

let storageConflict = false;


/* ==========================================
   5. GENERAL UTILITIES
========================================== */

function nowISO() {

    return new Date().toISOString();

}


function roundNumber(value) {

    return Number(value.toFixed(2));

}


function cloneData(value) {

    return JSON.parse(JSON.stringify(value));

}


function readStorage(key) {

    const storedData =
        localStorage.getItem(key);

    if (!storedData) {

        return [];

    }

    const records =
        JSON.parse(storedData);

    if (!Array.isArray(records)) {

        throw new Error(
            "Invalid stored experiment data."
        );

    }

    return records;

}


/* ==========================================
   6. DISPLAY PAGE SECTION
========================================== */

function showSection(section) {

    [

        setupSection,

        instructionsSection,

        drawingSection,

        reviewSection,

        breakSection,

        completionSection

    ].forEach(item => {

        item.hidden = true;

    });


    section.hidden = false;

    currentSection = section;

    window.scrollTo(0, 0);

}


/* ==========================================
   7. DAY 2 AVAILABILITY

   Available on the following calendar day.
   No strict 24-hour countdown.
========================================== */

function isDay2Available(completedAt) {

    if (!completedAt) {

        return false;

    }

    const completedDate =
        new Date(completedAt);

    const today =
        new Date();


    if (!Number.isFinite(
        completedDate.getTime()
    )) {

        throw new Error(
            "Invalid Day 1 completion date."
        );

    }


    completedDate.setHours(0, 0, 0, 0);

    today.setHours(0, 0, 0, 0);


    return today.getTime() >
        completedDate.getTime();

}


/* ==========================================
   8. RETRIEVE PARTICIPANT REGISTRATION
========================================== */

function loadParticipant() {

    const activeParticipant = JSON.parse(

        sessionStorage.getItem(SESSION_KEY)

    );


    if (

        !activeParticipant ||

        !activeParticipant.experimentID ||

        !/^P[0-9]{3}$/.test(
            activeParticipant.participantID
        )

    ) {

        throw new Error(

            "Please access the experiment through " +

            "the registered participant login."

        );

    }


    const registrations =
        readStorage(REGISTRATION_KEY);


    const matches =
        registrations.filter(record =>

            record.participantID ===
            activeParticipant.participantID

        );


    if (matches.length !== 1) {

        throw new Error(

            "Participant registration could not " +

            "be identified."

        );

    }


    participant = matches[0];


    if (

        !participant.questionnaireCompleted ||

        participant.allocationStatus !== "assigned" ||

        participant.experimentID !==
        activeParticipant.experimentID ||

        participant.condition !==
        activeParticipant.condition ||

        participant.dataset !==
        activeParticipant.dataset ||

        !["WR", "NR"].includes(
            participant.condition
        ) ||

        !["6A", "6B"].includes(
            participant.dataset
        )

    ) {

        throw new Error(

            "Invalid participant registration " +

            "or experimental allocation."

        );

    }


    if (participant.condition !== condition) {

        throw new Error(

            "This is not your assigned experiment page. " +

            "Please return to participant login."

        );

    }


    participantID =
        participant.participantID;

    experimentID =
        participant.experimentID;

    selectedSet =
        participant.dataset;

}


/* ==========================================
   9. LOAD ASSIGNED CONSTELLATION DATASET
========================================== */

async function loadDataset() {

    const response = await fetch(

        `./Data/set${selectedSet}.json`

    );


    if (!response.ok) {

        throw new Error(
            "The constellation dataset could not be loaded."
        );

    }


    const data =
        await response.json();


    constellations = Array.isArray(data)

        ? data

        : data.constellations;


    if (

        !Array.isArray(constellations) ||

        constellations.length !== 6

    ) {

        throw new Error(

            "The dataset must contain exactly " +

            "six constellations."

        );

    }


    const validData =
        constellations.every(constellation =>

            constellation.id !== undefined &&

            Array.isArray(constellation.stars) &&

            Array.isArray(constellation.westernLines) &&

            Array.isArray(constellation.chineseLines) &&

            constellation.westernName &&

            constellation.chineseName

        );


    if (!validData) {

        throw new Error(
            "Invalid constellation data."
        );

    }


    const constellationIDs =
        constellations.map(item => String(item.id));


    if (

        new Set(constellationIDs).size !==

        constellations.length

    ) {

        throw new Error(
            "Duplicate constellation identifiers found."
        );

    }

}


/* ==========================================
   10. CREATE EMPTY TASK RECORDS
========================================== */

function createEmptyTasks() {

    return constellations.map(
        (constellation, index) => ({

            constellationID:
                constellation.id,

            taskNumber:
                index + 1,

            connections: [],

            nameAnswer: "",

            timeSeconds: 0,

            visitCount: 0,

            revisitCount: 0,

            visited: false,

            reviewed: false,

            firstVisitedAt: null,

            lastVisitedAt: null,

            lastSavedAt: null

        })
    );

}


/* ==========================================
   11. CREATE NEW EXPERIMENT RECORD
========================================== */

function createExperimentRecord() {

    return {

        recordVersion: 3,

        revision: 0,


        /* Participant information */

        experimentID: experimentID,

        participantID: participantID,

        condition: condition,

        dataset: selectedSet,


        /* Questionnaire information */

        generalFamiliarity:
            participant.generalFamiliarity,

        westernFamiliarity:
            participant.westernFamiliarity,

        chineseFamiliarity:
            participant.chineseFamiliarity,

        questionnaireCompleted: true,

        questionnaireCompletedAt:
            participant.questionnaireCompletedAt,


        /* Constellation systems */

        referenceSystem: "Western",

        targetSystem: "Chinese",


        /* Session progress */

        immediateTasks:
            createEmptyTasks(),

        delayedTasks:
            createEmptyTasks(),

        immediateCurrentIndex: 0,

        delayedCurrentIndex: 0,

        immediateScreen: "instructions",

        delayedScreen: "instructions",


        /* Final scored results */

        immediateResults: [],

        delayedResults: [],

        immediateScore: null,

        delayedScore: null,

        immediateNameScore: null,

        delayedNameScore: null,


        /* Session timestamps */

        day1StartedAt: null,

        day1CompletedAt: null,

        delayedStartedAt: null,

        day2CompletedAt: null,


        /* Retention interval */

        breakDurationSeconds: null,

        retentionIntervalSeconds: null,

        retentionIntervalHours: null,


        /* Total reconstruction time */

        immediateTotalTimeSeconds: null,

        delayedTotalTimeSeconds: null,


        /* Completion information */

        completed: false,

        surveyCompleted: false,

        createdAt: nowISO(),

        savedAt: null

    };

}


/* ==========================================
   12. RETRIEVE EXISTING EXPERIMENT
========================================== */

function loadExperimentRecord() {

    const records =
        readStorage(RESULTS_KEY);


    const matches =
        records.filter(record =>

            record.participantID === participantID

        );


    if (matches.length > 1) {

        throw new Error(

            "Multiple experiment records found. " +

            "Please contact the researcher."

        );

    }


    if (matches.length === 0) {

        experimentRecord =
            createExperimentRecord();

        return;

    }


    const savedRecord = matches[0];


    if (

        savedRecord.experimentID !== experimentID ||

        savedRecord.condition !== condition ||

        savedRecord.dataset !== selectedSet

    ) {

        throw new Error(

            "The saved experiment does not match " +

            "your participant registration."

        );

    }


    if (savedRecord.recordVersion !== 3) {

        throw new Error(

            "An older experiment record was found. " +

            "Please contact the researcher."

        );

    }


    validateSavedTasks(
        savedRecord.immediateTasks
    );

    validateSavedTasks(
        savedRecord.delayedTasks
    );


    experimentRecord = savedRecord;

}


/* ==========================================
   13. VALIDATE SAVED TASKS
========================================== */

function validateSavedTasks(tasks) {

    if (

        !Array.isArray(tasks) ||

        tasks.length !== constellations.length

    ) {

        throw new Error(
            "Invalid saved task records."
        );

    }


    tasks.forEach((task, index) => {

        if (

            String(task.constellationID) !==

            String(constellations[index].id) ||

            !Array.isArray(task.connections) ||

            typeof task.nameAnswer !== "string" ||

            !Number.isFinite(task.timeSeconds) ||

            task.timeSeconds < 0 ||

            !Number.isInteger(task.visitCount) ||

            task.visitCount < 0

        ) {

            throw new Error(

                "Saved task data does not match " +

                "the current dataset."

            );

        }

    });

}


/* ==========================================
   14. SAVE EXPERIMENT RECORD

   Each participant has one permanent record.

   Revision checking helps prevent stale pages
   from overwriting newer saved progress.
========================================== */

function persistRecord(record = experimentRecord) {

    if (storageConflict) {

        throw new Error(

            "This session is no longer current. " +

            "Please return to participant login."

        );

    }


    const records =
        readStorage(RESULTS_KEY);


    const matchingIndexes = [];


    records.forEach((item, index) => {

        if (

            item.experimentID === experimentID ||

            item.participantID === participantID

        ) {

            matchingIndexes.push(index);

        }

    });


    if (matchingIndexes.length > 1) {

        throw new Error(
            "Duplicate experiment records found."
        );

    }


    const existingIndex =

        matchingIndexes.length === 1

            ? matchingIndexes[0]

            : -1;


    if (existingIndex !== -1) {

        const existing =
            records[existingIndex];


        if (

            existing.experimentID !== experimentID ||

            existing.condition !== condition ||

            existing.dataset !== selectedSet ||

            existing.revision !==
            experimentRecord.revision

        ) {

            storageConflict = true;

            throw new Error(

                "A newer or conflicting session was found. " +

                "Please return to participant login."

            );

        }


        if (existing.completed) {

            storageConflict = true;

            throw new Error(
                "This experiment has already been submitted."
            );

        }

    } else if (experimentRecord.revision !== 0) {

        storageConflict = true;

        throw new Error(

            "The saved experiment record is missing. " +

            "Please contact the researcher."

        );

    }


    const updatedRecord = {

        ...record,

        revision:
            experimentRecord.revision + 1,

        savedAt:
            nowISO()

    };


    if (existingIndex === -1) {

        records.push(updatedRecord);

    } else {

        records[existingIndex] =
            updatedRecord;

    }


    /* Save before updating the in-memory record */

    localStorage.setItem(

        RESULTS_KEY,

        JSON.stringify(records)

    );


    experimentRecord = updatedRecord;

}


/* ==========================================
   15. CURRENT SESSION HELPERS
========================================== */

function getCurrentTasks() {

    return phase === "immediate"

        ? experimentRecord.immediateTasks

        : experimentRecord.delayedTasks;

}


function getCurrentTask() {

    return getCurrentTasks()[currentIndex];

}


function getIndexKey() {

    return phase === "immediate"

        ? "immediateCurrentIndex"

        : "delayedCurrentIndex";

}


function getScreenKey() {

    return phase === "immediate"

        ? "immediateScreen"

        : "delayedScreen";

}


function isCurrentSessionLocked() {

    if (!experimentRecord) {

        return true;

    }

    if (experimentRecord.completed) {

        return true;

    }

    return phase === "immediate"

        ? Boolean(
            experimentRecord.day1CompletedAt
        )

        : Boolean(
            experimentRecord.day2CompletedAt
        );

}


/* ==========================================
   16. AUTOMATIC SAVE INDICATOR
========================================== */

function updateSaveStatus(message, state) {

    saveStatus.textContent = message;

    saveStatus.dataset.state = state;

}


/* ==========================================
   17. ACTIVE TASK TIMING

   Accumulates time across visits.

   Time spent on hidden browser tabs is excluded
   when visibility events are available.
========================================== */

function startTaskTimer() {

    if (

        currentSection !== drawingSection ||

        document.hidden ||

        isCurrentSessionLocked()

    ) {

        taskStartTime = null;

        return;

    }


    taskStartTime =
        performance.now();

}


function collectTaskTime() {

    if (taskStartTime === null) {

        return;

    }


    const elapsedSeconds = Math.max(

        0,

        (performance.now() - taskStartTime) / 1000

    );


    const task =
        getCurrentTask();


    task.timeSeconds += elapsedSeconds;


    taskStartTime = document.hidden

        ? null

        : performance.now();

}


function stopTaskTimer() {

    collectTaskTime();

    taskStartTime = null;

}


/* ==========================================
   18. SAVE CURRENT DRAWING AND ANSWER
========================================== */

function saveCurrentTask() {

    if (

        !experimentReady ||

        currentSection !== drawingSection ||

        isCurrentSessionLocked()

    ) {

        return;

    }


    collectTaskTime();


    const task =
        getCurrentTask();


    task.connections =
        getUserConnections();

    task.nameAnswer =
        answerInput.value;

    task.lastSavedAt =
        nowISO();


    experimentRecord[getIndexKey()] =
        currentIndex;

    experimentRecord[getScreenKey()] =
        "drawing";


    persistRecord();


    drawingError.textContent = "";


    updateSaveStatus(

        "✓ Progress saved",

        "saved"

    );

}


/* ==========================================
   19. HANDLE SAVING ERRORS
========================================== */

function handleSaveError(error) {

    console.error(error);


    updateSaveStatus(

        "Progress could not be saved",

        "error"

    );


    drawingError.textContent =

        error.message +

        " Please notify the researcher if this continues.";


    if (storageConflict) {

        taskStartTime = null;

        previousButton.disabled = true;

        nextButton.disabled = true;

        undoButton.disabled = true;

        clearButton.disabled = true;

        answerInput.disabled = true;

        starfield.style.pointerEvents = "none";

    }

}


/* ==========================================
   20. DISPLAY EXPERIMENT INSTRUCTIONS
========================================== */

function displayInstructions() {

    const immediate =
        phase === "immediate";


    instructionPhase.textContent =

        immediate

            ? "DAY 1 — IMMEDIATE TEST"

            : "DAY 2 — DELAYED TEST";


    const showReference =

        immediate && condition === "WR";


    referenceInstructions.hidden =
        !showReference;


    instructionDescription.textContent =

        showReference

            ? "You will be presented with six star fields " +

            "containing Western constellation reference lines. " +

            "Reconstruct the Chinese constellations " +

            "that you have learned."

            : "You will be presented with six star fields " +

            "without constellation reference lines. " +

            "Reconstruct the Chinese constellations " +

            "that you have learned.";


    beginButton.textContent =

        immediate

            ? "Begin Immediate Test →"

            : "Begin Delayed Test →";


    showSection(instructionsSection);

}


/* ==========================================
   21. DISPLAY CURRENT CONSTELLATION
========================================== */

function displayConstellation() {

    const constellation =
        constellations[currentIndex];

    const task =
        getCurrentTask();


    if (!constellation || !task) {

        throw new Error(
            "Invalid constellation task."
        );

    }


    const showReference =

        condition === "WR" &&

        phase === "immediate";


    /* Display constellation information */

    westernName.textContent =
        constellation.westernName;


    phaseLabel.textContent =

        phase === "immediate"

            ? "Immediate Test"

            : "Delayed Test";


    datasetLabel.textContent =
        "Set " + selectedSet;


    progressText.textContent =

        `${currentIndex + 1} / ${constellations.length}`;


    progressBar.style.width =

        `${(currentIndex + 1) /

        constellations.length * 100}%`;


    referenceLegend.hidden =
        !showReference;


    /* Restore previous answer */

    answerInput.value =
        task.nameAnswer;


    /* Restore previous drawing */

    loadDrawing(

        constellation,

        showReference,

        task.connections

    );


    /* Configure navigation */

    previousButton.disabled =
        currentIndex === 0;


    nextButton.textContent =

        currentIndex === constellations.length - 1

            ? "Review & Submit →"

            : "Next Constellation →";


    drawingError.textContent = "";


    /* Display drawing area */

    showSection(drawingSection);

    startTaskTimer();


    updateSaveStatus(

        "✓ Progress saved",

        "saved"

    );

}


/* ==========================================
   22. RECORD TASK VISIT

   A revisit is counted when the participant
   returns to an already visited task.
========================================== */

function enterTask(index) {

    if (

        !Number.isInteger(index) ||

        index < 0 ||

        index >= constellations.length

    ) {

        throw new Error(
            "Invalid task index."
        );

    }


    const updatedRecord =
        cloneData(experimentRecord);


    const tasks =

        phase === "immediate"

            ? updatedRecord.immediateTasks

            : updatedRecord.delayedTasks;


    const task = tasks[index];


    task.visitCount += 1;

    task.revisitCount =
        Math.max(0, task.visitCount - 1);

    task.visited = true;

    task.lastVisitedAt = nowISO();


    if (!task.firstVisitedAt) {

        task.firstVisitedAt = nowISO();

    }


    updatedRecord[getIndexKey()] =
        index;

    updatedRecord[getScreenKey()] =
        "drawing";


    persistRecord(updatedRecord);


    currentIndex = index;

    displayConstellation();

}


/* ==========================================
   23. BEGIN EXPERIMENT SESSION
========================================== */

beginButton.addEventListener("click", () => {

    if (

        !experimentReady ||

        submitting ||

        storageConflict ||

        currentSection !== instructionsSection

    ) {

        return;

    }


    beginButton.disabled = true;


    try {

        if (isCurrentSessionLocked()) {

            throw new Error(
                "This session has already been submitted."
            );

        }


        const updatedRecord =
            cloneData(experimentRecord);


        /* Begin Day 1 */

        if (phase === "immediate") {

            if (!updatedRecord.day1StartedAt) {

                updatedRecord.day1StartedAt =
                    nowISO();

            }

        }


        /* Begin Day 2 */

        else {

            if (!isDay2Available(

                updatedRecord.day1CompletedAt

            )) {

                throw new Error(

                    "Your second session is not available yet."

                );

            }


            if (!updatedRecord.delayedStartedAt) {

                updatedRecord.delayedStartedAt =
                    nowISO();


                const elapsedSeconds = (

                    new Date(
                        updatedRecord.delayedStartedAt
                    ).getTime() -

                    new Date(
                        updatedRecord.day1CompletedAt
                    ).getTime()

                ) / 1000;


                if (

                    !Number.isFinite(elapsedSeconds) ||

                    elapsedSeconds < 0

                ) {

                    throw new Error(

                        "Invalid retention interval. " +

                        "Please check the device date and time."

                    );

                }


                updatedRecord.breakDurationSeconds =
                    roundNumber(elapsedSeconds);

                updatedRecord.retentionIntervalSeconds =
                    roundNumber(elapsedSeconds);

                updatedRecord.retentionIntervalHours =
                    roundNumber(elapsedSeconds / 3600);

            }

        }


        /* Record the first task visit */

        const tasks =

            phase === "immediate"

                ? updatedRecord.immediateTasks

                : updatedRecord.delayedTasks;


        const firstTask = tasks[0];


        firstTask.visited = true;

        firstTask.visitCount += 1;

        firstTask.revisitCount =
            Math.max(0, firstTask.visitCount - 1);

        firstTask.firstVisitedAt =
            firstTask.firstVisitedAt || nowISO();

        firstTask.lastVisitedAt =
            nowISO();


        updatedRecord[getIndexKey()] = 0;

        updatedRecord[getScreenKey()] =
            "drawing";


        persistRecord(updatedRecord);


        currentIndex = 0;

        displayConstellation();


    } catch (error) {

        console.error(error);

        alert(error.message);


    } finally {

        beginButton.disabled = storageConflict;

    }

});


/* ==========================================
   24. DRAWING AUTOSAVE EVENTS
========================================== */

function autoSaveDrawing() {

    if (

        currentSection !== drawingSection ||

        submitting ||

        storageConflict

    ) {

        return;

    }


    try {

        saveCurrentTask();

    } catch (error) {

        handleSaveError(error);

    }

}


starfield.addEventListener(

    "drawingchange",

    autoSaveDrawing

);


answerInput.addEventListener(

    "input",

    autoSaveDrawing

);


/* ==========================================
   25. UNDO AND CLEAR CONTROLS
========================================== */

undoButton.addEventListener("click", () => {

    if (

        currentSection === drawingSection &&

        !storageConflict &&

        !isCurrentSessionLocked()

    ) {

        undoConnection();

    }

});


clearButton.addEventListener("click", () => {

    if (

        currentSection === drawingSection &&

        !storageConflict &&

        !isCurrentSessionLocked()

    ) {

        clearConnections();

    }

});


/* ==========================================
   26. PREVIOUS CONSTELLATION
========================================== */

previousButton.addEventListener("click", () => {

    if (

        currentIndex === 0 ||

        currentSection !== drawingSection ||

        submitting ||

        storageConflict ||

        isCurrentSessionLocked()

    ) {

        return;

    }


    try {

        saveCurrentTask();

        stopTaskTimer();

        enterTask(currentIndex - 1);


    } catch (error) {

        if (!storageConflict) {

            startTaskTimer();

        }

        handleSaveError(error);

    }

});


/* ==========================================
   27. NEXT CONSTELLATION
========================================== */

nextButton.addEventListener("click", () => {

    if (

        currentSection !== drawingSection ||

        submitting ||

        storageConflict ||

        isCurrentSessionLocked()

    ) {

        return;

    }


    try {

        saveCurrentTask();

        stopTaskTimer();


        const updatedRecord =
            cloneData(experimentRecord);


        const tasks =

            phase === "immediate"

                ? updatedRecord.immediateTasks

                : updatedRecord.delayedTasks;


        tasks[currentIndex].reviewed = true;


        /* Last constellation: show review screen */

        if (

            currentIndex ===

            constellations.length - 1

        ) {

            updatedRecord[getScreenKey()] =
                "review";


            persistRecord(updatedRecord);

            showReviewScreen();

            return;

        }


        /* Save current task before moving forward */

        persistRecord(updatedRecord);


        enterTask(currentIndex + 1);


    } catch (error) {

        if (!storageConflict) {

            startTaskTimer();

        }

        handleSaveError(error);

    }

});


/* ==========================================
   28. SESSION REVIEW SCREEN
========================================== */

function showReviewScreen() {

    taskStartTime = null;

    reviewError.textContent = "";


    submitSessionButton.textContent =

        phase === "immediate"

            ? "Submit Day 1 →"

            : "Submit Day 2 →";


    submitSessionButton.disabled =
        storageConflict;


    showSection(reviewSection);

}


/* ==========================================
   29. RETURN FROM REVIEW SCREEN
========================================== */

reviewBackButton.addEventListener("click", () => {

    if (

        submitting ||

        storageConflict ||

        currentSection !== reviewSection ||

        isCurrentSessionLocked()

    ) {

        return;

    }


    try {

        enterTask(
            constellations.length - 1
        );

    } catch (error) {

        console.error(error);

        reviewError.textContent =
            error.message;

    }

});


/* ==========================================
   30. GENERATE FINAL SCORED RESULTS

   Scores are calculated only at final
   session submission.

   Revising an answer does not create
   duplicate result rows.
========================================== */

function generateSessionResults(tasks) {

    if (

        tasks.length !== constellations.length ||

        !tasks.every(task =>

            task.visited && task.reviewed

        )

    ) {

        throw new Error(

            "Please review all six constellations " +

            "before submitting your session."

        );

    }


    return tasks.map((task, index) => {

        const constellation =
            constellations[index];


        const result =
            calculateScore(

                task.connections,

                constellation,

                task.nameAnswer.trim()

            );


        result.phase = phase;

        result.taskNumber = index + 1;

        result.timeSeconds =
            roundNumber(task.timeSeconds);

        result.visitCount =
            task.visitCount;

        result.revisitCount =
            task.revisitCount;

        result.firstVisitedAt =
            task.firstVisitedAt;

        result.lastVisitedAt =
            task.lastVisitedAt;

        result.referenceShown =

            condition === "WR" &&

            phase === "immediate";


        return result;

    });

}


/* ==========================================
   31. CALCULATE TOTAL RECONSTRUCTION TIME
========================================== */

function calculateTotalTime(tasks) {

    return roundNumber(

        tasks.reduce(

            (total, task) =>

                total + task.timeSeconds,

            0

        )

    );

}


/* ==========================================
   32. SUBMIT CURRENT SESSION
========================================== */

submitSessionButton.addEventListener("click", () => {

    if (

        submitting ||

        storageConflict ||

        currentSection !== reviewSection ||

        isCurrentSessionLocked()

    ) {

        return;

    }


    submitting = true;

    submitSessionButton.disabled = true;

    reviewBackButton.disabled = true;

    reviewError.textContent = "";


    try {

        const updatedRecord =
            cloneData(experimentRecord);


        const tasks =

            phase === "immediate"

                ? updatedRecord.immediateTasks

                : updatedRecord.delayedTasks;


        const results =
            generateSessionResults(tasks);


        /* ==================================
           DAY 1 FINAL SUBMISSION
        ================================== */

        if (phase === "immediate") {

            updatedRecord.immediateResults =
                results;


            updatedRecord.immediateScore =
                averageScore(results);


            updatedRecord.immediateNameScore =
                averageNameScore(results);


            updatedRecord.immediateTotalTimeSeconds =
                calculateTotalTime(tasks);


            updatedRecord.day1CompletedAt =
                nowISO();


            updatedRecord.immediateScreen =
                "completed";


            updatedRecord.completed = false;


            /* Save before displaying completion */

            persistRecord(updatedRecord);


            showDay1Completion();

        }


        /* ==================================
           DAY 2 FINAL SUBMISSION
        ================================== */

        else {

            if (

                !updatedRecord.day1CompletedAt ||

                !updatedRecord.delayedStartedAt

            ) {

                throw new Error(

                    "The previous session record is incomplete."

                );

            }


            updatedRecord.delayedResults =
                results;


            updatedRecord.delayedScore =
                averageScore(results);


            updatedRecord.delayedNameScore =
                averageNameScore(results);


            updatedRecord.delayedTotalTimeSeconds =
                calculateTotalTime(tasks);


            updatedRecord.day2CompletedAt =
                nowISO();


            updatedRecord.delayedScreen =
                "completed";


            updatedRecord.completed = true;


            /* Save final results before completion */

            persistRecord(updatedRecord);


            showFinalCompletion();

        }


    } catch (error) {

        console.error(error);


        reviewError.textContent =

            error.message +

            " Your session could not be submitted. " +

            "Please contact the researcher.";


    } finally {

        submitting = false;

        submitSessionButton.disabled =
            storageConflict;

        reviewBackButton.disabled =
            storageConflict;

    }

});


/* ==========================================
   33. DAY 1 COMPLETION SCREEN
========================================== */

function showDay1Completion() {

    taskStartTime = null;


    breakParticipantID.textContent =
        participantID;


    showSection(breakSection);

}


/* ==========================================
   34. RETURN HOME AFTER DAY 1
========================================== */

day1HomeButton.addEventListener("click", event => {

    if (!experimentRecord.day1CompletedAt) {

        event.preventDefault();

        return;

    }


    sessionStorage.removeItem(
        SESSION_KEY
    );

});


/* ==========================================
   35. FINAL EXPERIMENT COMPLETION
========================================== */

function showFinalCompletion() {

    taskStartTime = null;


    document.getElementById(

        "immediate-score"

    ).textContent =

        experimentRecord.immediateScore + "%";


    document.getElementById(

        "delayed-score"

    ).textContent =

        experimentRecord.delayedScore + "%";


    showSection(completionSection);

}


/* ==========================================
   36. CONTINUE TO FINAL SURVEY
========================================== */

continueSurveyButton.addEventListener(

    "click",

    event => {

        if (

            !experimentRecord ||

            !experimentRecord.completed

        ) {

            event.preventDefault();

            return;

        }


        sessionStorage.setItem(

            SESSION_KEY,

            JSON.stringify({

                participantID: participantID,

                experimentID: experimentID,

                condition: condition,

                dataset: selectedSet,

                generalFamiliarity:
                    participant.generalFamiliarity,

                westernFamiliarity:
                    participant.westernFamiliarity,

                chineseFamiliarity:
                    participant.chineseFamiliarity,

                questionnaireCompleted: true,

                stage: "survey-pending"

            })

        );

    }

);


/* ==========================================
   37. RESTORE UNFINISHED SESSION
========================================== */

function restoreSession() {

    const screen =
        experimentRecord[getScreenKey()];


    const savedIndex =
        experimentRecord[getIndexKey()];


    if (

        !Number.isInteger(savedIndex) ||

        savedIndex < 0 ||

        savedIndex >= constellations.length

    ) {

        throw new Error(
            "Invalid saved task position."
        );

    }


    currentIndex = savedIndex;


    if (screen === "review") {

        showReviewScreen();

        return;

    }


    if (screen === "drawing") {

        /* Reloading a page does not count
           as a new task visit. */

        displayConstellation();

        return;

    }


    if (screen === "instructions") {

        displayInstructions();

        return;

    }


    throw new Error(
        "Invalid saved session state."
    );

}


/* ==========================================
   38. DETERMINE CORRECT EXPERIMENT SESSION
========================================== */

function determineSession() {

    /* Both sessions already completed */

    if (experimentRecord.completed) {

        if (experimentRecord.surveyCompleted) {

            sessionStorage.removeItem(
                SESSION_KEY
            );

            window.location.replace("index.html");

            return;

        }

        showFinalCompletion();

        return;

    }


    /* Day 1 is not completed */

    if (!experimentRecord.day1CompletedAt) {

        phase = "immediate";

        restoreSession();

        return;

    }


    /* Day 1 completed, but still the same day */

    if (!isDay2Available(

        experimentRecord.day1CompletedAt

    )) {

        showDay1Completion();

        return;

    }


    /* Day 2 is available */

    phase = "delayed";

    restoreSession();

}


/* ==========================================
   39. PERIODIC PROGRESS SAVING

   Saves time even if the participant is
   thinking without drawing new connections.
========================================== */

setInterval(() => {

    if (

        experimentReady &&

        currentSection === drawingSection &&

        !document.hidden &&

        !submitting &&

        !storageConflict

    ) {

        autoSaveDrawing();

    }

}, 5000);


/* ==========================================
   40. PAUSE TIMING WHEN PAGE IS HIDDEN
========================================== */

document.addEventListener(

    "visibilitychange",

    () => {

        if (

            !experimentReady ||

            currentSection !== drawingSection ||

            storageConflict

        ) {

            return;

        }


        if (document.hidden) {

            try {

                saveCurrentTask();

                taskStartTime = null;

            } catch (error) {

                taskStartTime = null;

                handleSaveError(error);

            }

        } else {

            startTaskTimer();

        }

    }

);


/* ==========================================
   41. SAVE BEFORE LEAVING PAGE
========================================== */

window.addEventListener("pagehide", () => {

    if (

        !experimentReady ||

        currentSection !== drawingSection ||

        submitting ||

        storageConflict

    ) {

        return;

    }


    try {

        saveCurrentTask();

        taskStartTime = null;

    } catch (error) {

        console.error(error);

    }

});


/* ==========================================
   42. PREVENT STALE PAGE RESTORATION
========================================== */

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        window.location.reload();

    }

});


/* ==========================================
   43. DETECT EXTERNAL STORAGE CHANGES
========================================== */

window.addEventListener("storage", event => {

    if (

        !experimentReady ||

        !experimentRecord ||

        ![RESULTS_KEY, REGISTRATION_KEY, null]

            .includes(event.key)

    ) {

        return;

    }


    try {

        const records =
            readStorage(RESULTS_KEY);


        const savedRecord =
            records.find(record =>

                record.experimentID === experimentID

            );


        const registrations =
            readStorage(REGISTRATION_KEY);


        const savedParticipant =
            registrations.find(record =>

                record.experimentID === experimentID

            );


        if (

            !savedParticipant ||

            (

                experimentRecord.revision > 0 &&

                (

                    !savedRecord ||

                    savedRecord.revision !==
                    experimentRecord.revision

                )

            ) ||

            (

                experimentRecord.revision === 0 &&

                savedRecord

            )

        ) {

            storageConflict = true;

            taskStartTime = null;

            beginButton.disabled = true;

            submitSessionButton.disabled = true;

            reviewBackButton.disabled = true;


            const error = new Error(

                "Your session has changed in another page. " +

                "Please return to participant login."

            );


            handleSaveError(error);

            reviewError.textContent = error.message;

            alert(error.message);

        }

    } catch (error) {

        storageConflict = true;

        taskStartTime = null;

        beginButton.disabled = true;

        submitSessionButton.disabled = true;

        handleSaveError(error);

        alert(error.message);

    }

});


/* ==========================================
   44. INITIALIZE EXPERIMENT
========================================== */

async function initializeExperiment() {

    showSection(setupSection);

    setupError.textContent = "";


    try {

        setupStatus.textContent =

            "Retrieving your participant information...";


        loadParticipant();


        setupStatus.textContent =

            "Loading your assigned constellation dataset...";


        await loadDataset();


        setupStatus.textContent =

            "Retrieving your saved experiment progress...";


        loadExperimentRecord();


        experimentReady = true;


        determineSession();


    } catch (error) {

        console.error(error);

        experimentReady = false;

        taskStartTime = null;


        showSection(setupSection);


        setupStatus.textContent =

            "Your experiment could not be loaded.";


        setupError.textContent =

            error.message +

            " Please return to participant login " +

            "or contact the researcher."

    }

}


/* ==========================================
   45. START APPLICATION
========================================== */

initializeExperiment();

/* ==========================================
   DAY 1 COMPLETION — LIVE COUNTDOWN
========================================== */

(function initializeRetentionCountdown() {

    "use strict";

    const breakScreen = document.getElementById(
        "break-section"
    );

    const homeButton = document.getElementById(
        "day1-home-button"
    );

    if (!breakScreen || !homeButton) return;

    let timer = null;
    let activeExperimentID = null;


    /* ======================================
       1. CREATE COUNTDOWN INTERFACE
    ====================================== */

    const panel = document.createElement("section");

    panel.id = "retention-countdown";

    panel.className = "retention-countdown";

    panel.hidden = true;

    panel.innerHTML = `
        <p class="retention-eyebrow">
            NEXT SESSION
        </p>

        <h2>Day 2 Availability</h2>

        <div class="retention-clock" role="timer">

            <div class="retention-unit">
                <strong id="retention-hours">00</strong>
                <span>Hours</span>
            </div>

            <span class="retention-separator">:</span>

            <div class="retention-unit">
                <strong id="retention-minutes">00</strong>
                <span>Minutes</span>
            </div>

            <span class="retention-separator">:</span>

            <div class="retention-unit">
                <strong id="retention-seconds">00</strong>
                <span>Seconds</span>
            </div>

        </div>

        <div class="retention-progress-track">

            <div id="retention-progress-bar"
                 class="retention-progress-bar">
            </div>

        </div>

        <p id="retention-date"
           class="retention-date">
        </p>

        <p class="retention-note">
            Please return at the session time
            arranged with the researcher.
        </p>

        <button type="button"
                id="retention-session-button"
                class="primary-button retention-button">

            View Next Session

        </button>

        <p id="retention-message"
           class="retention-message"
           role="status"
           aria-live="polite"
           hidden>
        </p>
    `;

    homeButton.before(panel);


    /* ======================================
       2. COUNTDOWN ELEMENTS
    ====================================== */

    const hoursDisplay = document.getElementById(
        "retention-hours"
    );

    const minutesDisplay = document.getElementById(
        "retention-minutes"
    );

    const secondsDisplay = document.getElementById(
        "retention-seconds"
    );

    const progressDisplay = document.getElementById(
        "retention-progress-bar"
    );

    const dateDisplay = document.getElementById(
        "retention-date"
    );

    const sessionButton = document.getElementById(
        "retention-session-button"
    );

    const messageDisplay = document.getElementById(
        "retention-message"
    );


    /* ======================================
       3. READ SAVED PARTICIPANT DATA
    ====================================== */

    function getSavedRecord() {

        const session = JSON.parse(

            sessionStorage.getItem(
                "activeParticipant"
            ) || "null"

        );

        if (!session || !session.experimentID) {

            return null;

        }

        const registrations = JSON.parse(

            localStorage.getItem(
                "groupBRegistrations"
            ) || "[]"

        );

        const results = JSON.parse(

            localStorage.getItem(
                "groupBResults"
            ) || "[]"

        );

        if (
            !Array.isArray(registrations) ||
            !Array.isArray(results)
        ) {

            throw new Error(
                "Invalid experiment storage."
            );

        }

        const matchingRegistrations =
            registrations.filter(participant =>

                participant &&
                participant.experimentID ===
                session.experimentID &&
                participant.participantID ===
                session.participantID

            );

        if (matchingRegistrations.length !== 1) {

            return null;

        }

        const registration =
            matchingRegistrations[0];

        if (
            registration.condition !== session.condition ||
            registration.dataset !== session.dataset ||
            registration.allocationStatus !== "assigned"
        ) {

            return null;

        }

        const matchingResults = results.filter(record =>

            record &&
            record.experimentID === session.experimentID &&
            record.participantID === session.participantID &&
            record.condition === session.condition &&
            record.dataset === session.dataset

        );

        if (matchingResults.length !== 1) {

            return null;

        }

        const record = matchingResults[0];

        if (
            record.recordVersion !== 3 ||
            !record.day1CompletedAt ||
            !Array.isArray(record.immediateResults) ||
            record.immediateResults.length !== 6
        ) {

            return null;

        }

        return record;

    }


    /* ======================================
       4. CALCULATE DAY 2 AVAILABILITY
    ====================================== */

    function getUnlockDate(completedAt) {

        const date = new Date(completedAt);

        if (Number.isNaN(date.getTime())) {

            throw new Error(
                "Invalid Day 1 completion time."
            );

        }

        date.setDate(date.getDate() + 1);

        date.setHours(0, 0, 0, 0);

        return date;

    }


    function formatDate(date) {

        return new Intl.DateTimeFormat("en-GB", {

            weekday: "long",

            day: "numeric",

            month: "long",

            year: "numeric",

            hour: "2-digit",

            minute: "2-digit",

            hourCycle: "h23"

        }).format(date);

    }


    function padNumber(number) {

        return String(number).padStart(2, "0");

    }


    /* ======================================
       5. STOP COUNTDOWN
    ====================================== */

    function stopTimer() {

        if (timer !== null) {

            clearInterval(timer);

            timer = null;

        }

    }


    /* ======================================
       6. UPDATE COUNTDOWN
    ====================================== */

    function updateTimer() {

        if (breakScreen.hidden) {

            stopTimer();

            return;

        }

        try {

            const record = getSavedRecord();

            if (!record) {

                stopTimer();

                panel.hidden = true;

                return;

            }

            if (
                activeExperimentID !==
                record.experimentID
            ) {

                activeExperimentID =
                    record.experimentID;

                messageDisplay.hidden = true;

                messageDisplay.textContent = "";

            }

            panel.hidden = false;

            const completedDate = new Date(
                record.day1CompletedAt
            );

            const unlockDate = getUnlockDate(
                record.day1CompletedAt
            );

            const remaining = Math.max(

                0,

                unlockDate.getTime() - Date.now()

            );

            const totalSeconds = Math.ceil(
                remaining / 1000
            );

            const hours = Math.floor(
                totalSeconds / 3600
            );

            const minutes = Math.floor(
                (totalSeconds % 3600) / 60
            );

            const seconds = totalSeconds % 60;


            /* Update visible clock */

            hoursDisplay.textContent =
                padNumber(hours);

            minutesDisplay.textContent =
                padNumber(minutes);

            secondsDisplay.textContent =
                padNumber(seconds);


            /* Update progress bar */

            const totalDuration =

                unlockDate.getTime() -
                completedDate.getTime();

            const elapsedDuration =

                Date.now() -
                completedDate.getTime();

            const progress = totalDuration > 0

                ? Math.max(

                    0,

                    Math.min(

                        100,

                        elapsedDuration /
                        totalDuration * 100

                    )

                )

                : 100;

            progressDisplay.style.width =
                progress + "%";


            /* Display availability */

            dateDisplay.textContent =

                "Available from " +

                formatDate(unlockDate);


            /* Button is never disabled while waiting */

            sessionButton.disabled = false;


            if (remaining === 0) {

                sessionButton.textContent =
                    "Continue to Participant Access";

                panel.classList.add("retention-ready");

                dateDisplay.textContent =
                    "Your next session is now available.";

                stopTimer();

            } else {

                sessionButton.textContent =
                    "View Next Session";

                panel.classList.remove("retention-ready");

            }

        } catch (error) {

            console.error(error);

            stopTimer();

            panel.hidden = true;

        }

    }


    /* ======================================
       7. START COUNTDOWN
    ====================================== */

    function startTimer() {

        stopTimer();

        if (
            breakScreen.hidden ||
            document.hidden
        ) {

            return;

        }

        updateTimer();

        if (
            !panel.hidden &&
            !panel.classList.contains("retention-ready")
        ) {

            timer = setInterval(

                updateTimer,

                1000

            );

        }

    }


    /* ======================================
       8. INTERACTIVE SESSION BUTTON
    ====================================== */

    sessionButton.addEventListener("click", () => {

        try {

            const record = getSavedRecord();

            if (!record) {

                throw new Error(
                    "Your saved registration could not be found."
                );

            }

            const unlockDate = getUnlockDate(
                record.day1CompletedAt
            );

            if (Date.now() >= unlockDate.getTime()) {

                stopTimer();

                window.location.href = "login.html";

                return;

            }

            messageDisplay.textContent =

                "Your Day 1 results have been saved. " +

                "Day 2 becomes available on " +

                formatDate(unlockDate) +

                ". Please return at your scheduled time.";

            messageDisplay.hidden = false;

        } catch (error) {

            messageDisplay.textContent =

                error.message +

                " Please contact the researcher.";

            messageDisplay.hidden = false;

        }

    });


    /* ======================================
       9. DETECT DAY 1 COMPLETION
    ====================================== */

    const observer = new MutationObserver(() => {

        if (!breakScreen.hidden) {

            startTimer();

        } else {

            stopTimer();

        }

    });

    observer.observe(breakScreen, {

        attributes: true,

        attributeFilter: ["hidden"]

    });


    /* ======================================
       10. HANDLE IPAD SLEEP AND BACKGROUND
    ====================================== */

    document.addEventListener(

        "visibilitychange",

        () => {

            if (document.hidden) {

                stopTimer();

            } else {

                startTimer();

            }

        }

    );


    /* ======================================
       11. HANDLE DELETED PARTICIPANTS
    ====================================== */

    window.addEventListener("storage", event => {

        if (
            event.key === "groupBRegistrations" ||
            event.key === "groupBResults" ||
            event.key === null
        ) {

            startTimer();

        }

    });


    /* ======================================
       12. PAGE LIFECYCLE
    ====================================== */

    window.addEventListener(

        "pagehide",

        stopTimer

    );

    window.addEventListener(

        "pageshow",

        startTimer

    );


    startTimer();

})();


/* ==========================================
   END OF RETENTION COUNTDOWN
========================================== */
/* ==========================================
   RETENTION PERIOD — FINAL CORRECTION
   24-hour countdown without access restriction
========================================== */

isDay2Available = function (completedAt) {

    if (!completedAt) return false;

    const completedTime =
        new Date(completedAt).getTime();

    if (!Number.isFinite(completedTime)) {

        throw new Error(
            "Invalid Day 1 completion date."
        );

    }

    return true;

};


/* Replace the previous countdown interface */

(function correctRetentionCountdown() {

    const originalPanel =
        document.getElementById("retention-countdown");

    if (!originalPanel) return;

    const panel = originalPanel.cloneNode(true);

    originalPanel.replaceWith(panel);

    const hoursDisplay =
        panel.querySelector("#retention-hours");

    const minutesDisplay =
        panel.querySelector("#retention-minutes");

    const secondsDisplay =
        panel.querySelector("#retention-seconds");

    const progressDisplay =
        panel.querySelector("#retention-progress-bar");

    const dateDisplay =
        panel.querySelector("#retention-date");

    const sessionButton =
        panel.querySelector("#retention-session-button");

    const messageDisplay =
        panel.querySelector("#retention-message");

    const duration = 24 * 60 * 60 * 1000;

    let timer = null;

    panel.querySelector("h2").textContent =
        "Recommended Day 2 Session";

    panel.querySelector(".retention-note").textContent =
        "The countdown indicates the recommended session time. " +
        "You may begin Day 2 earlier if instructed by the researcher.";


    function stopTimer() {

        if (timer !== null) {

            clearInterval(timer);

            timer = null;

        }

    }


    function getRecord() {

        const session = JSON.parse(
            sessionStorage.getItem(SESSION_KEY) || "null"
        );

        if (!session) return null;

        const registration = readStorage(REGISTRATION_KEY)
            .find(item =>
                item.experimentID === session.experimentID &&
                item.participantID === session.participantID &&
                item.condition === session.condition &&
                item.dataset === session.dataset &&
                item.allocationStatus === "assigned"
            );

        if (!registration) return null;

        return readStorage(RESULTS_KEY).find(item =>

            item.experimentID === session.experimentID &&
            item.participantID === session.participantID &&
            item.condition === session.condition &&
            item.dataset === session.dataset &&
            item.recordVersion === 3 &&
            item.day1CompletedAt &&
            Array.isArray(item.immediateResults) &&
            item.immediateResults.length === 6

        ) || null;

    }


    function updateCountdown() {

        if (breakSection.hidden || document.hidden) {

            stopTimer();

            return;

        }

        try {

            const record = getRecord();

            if (!record) {

                panel.hidden = true;

                stopTimer();

                return;

            }

            const completedTime =
                new Date(record.day1CompletedAt).getTime();

            if (!Number.isFinite(completedTime)) {

                throw new Error(
                    "Invalid Day 1 completion time."
                );

            }

            const recommendedTime =
                completedTime + duration;

            const remaining = Math.max(
                0,
                recommendedTime - Date.now()
            );

            const totalSeconds =
                Math.ceil(remaining / 1000);

            const hours =
                Math.floor(totalSeconds / 3600);

            const minutes =
                Math.floor((totalSeconds % 3600) / 60);

            const seconds =
                totalSeconds % 60;

            hoursDisplay.textContent =
                String(hours).padStart(2, "0");

            minutesDisplay.textContent =
                String(minutes).padStart(2, "0");

            secondsDisplay.textContent =
                String(seconds).padStart(2, "0");

            const progress = Math.max(
                0,
                Math.min(
                    100,
                    (Date.now() - completedTime) /
                    duration * 100
                )
            );

            progressDisplay.style.width =
                progress + "%";

            const formattedDate =
                new Intl.DateTimeFormat("en-GB", {

                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    hourCycle: "h23"

                }).format(new Date(recommendedTime));

            panel.hidden = false;

            sessionButton.disabled = false;

            sessionButton.textContent = "Begin Day 2";

            panel.classList.remove("retention-ready");

            if (remaining === 0) {

                dateDisplay.textContent =
                    "Recommended retention interval reached.";

                stopTimer();

            } else {

                dateDisplay.textContent =
                    "Recommended session: " + formattedDate;

            }

        } catch (error) {

            console.error(error);

            panel.hidden = true;

            stopTimer();

        }

    }


    function startTimer() {

        stopTimer();

        if (breakSection.hidden || document.hidden) {

            return;

        }

        timer = setInterval(updateCountdown, 1000);

        updateCountdown();

    }


    sessionButton.addEventListener("click", () => {

        try {

            const record = getRecord();

            if (!record) {

                throw new Error(
                    "Your saved participant record could not be found."
                );

            }

            stopTimer();

            window.location.href = "login.html";

        } catch (error) {

            messageDisplay.textContent = error.message;

            messageDisplay.hidden = false;

        }

    });


    const observer = new MutationObserver(() => {

        if (breakSection.hidden) {

            stopTimer();

        } else {

            startTimer();

        }

    });

    observer.observe(breakSection, {

        attributes: true,

        attributeFilter: ["hidden"]

    });


    document.addEventListener("visibilitychange", () => {

        if (document.hidden) {

            stopTimer();

        } else {

            startTimer();

        }

    });


    window.addEventListener("storage", event => {

        if (

            event.key === REGISTRATION_KEY ||

            event.key === RESULTS_KEY ||

            event.key === null

        ) {

            startTimer();

        }

    });


    window.addEventListener("pagehide", stopTimer);

    window.addEventListener("pageshow", startTimer);

    startTimer();

})();

