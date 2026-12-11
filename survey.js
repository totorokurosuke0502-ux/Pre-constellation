
/* ==========================================
   GROUP B — FINAL SURVEY
   Persistent participant-specific responses
========================================== */


/* 1. STORAGE SETTINGS */

const REGISTRATION_KEY = "groupBRegistrations";

const RESULTS_KEY = "groupBResults";

const SESSION_KEY = "activeParticipant";

const SURVEY_VERSION = 1;


/* ==========================================
   2. SURVEY QUESTIONS

   Replace these placeholder questions
   when the final survey is approved.
========================================== */

const questions = [

    {
        id: "q1",
        text: "Lorem ipsum dolor sit amet, consectetur adipiscing elit."
    },

    {
        id: "q2",
        text: "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
    },

    {
        id: "q3",
        text: "Ut enim ad minim veniam, quis nostrud exercitation."
    },

    {
        id: "q4",
        text: "Duis aute irure dolor in reprehenderit in voluptate."
    },

    {
        id: "q5",
        text: "Excepteur sint occaecat cupidatat non proident."
    }

];


/* ==========================================
   3. PAGE ELEMENTS
========================================== */

const surveySection =
    document.getElementById("survey-section");

const completionSection =
    document.getElementById("survey-completion");

const surveyForm =
    document.getElementById("survey-form");

const questionsContainer =
    document.getElementById("survey-questions");

const participantDisplay =
    document.getElementById("participant-display");

const progressText =
    document.getElementById("survey-progress-text");

const progressBar =
    document.getElementById("survey-progress-bar");

const submitButton =
    document.getElementById("submit-survey");

const commentsInput =
    document.getElementById("additional-comments");

const errorMessage =
    document.getElementById("survey-error");

const completedParticipant =
    document.getElementById("completed-participant");


/* ==========================================
   4. SURVEY VARIABLES
========================================== */

let answers = {};

let participant = null;

let activeParticipant = null;

let experimentID = null;

let surveyReady = false;

let submitting = false;

let storageConflict = false;


/* ==========================================
   5. AUTOMATIC SAVE STATUS
========================================== */

const saveStatus =
    document.createElement("p");

saveStatus.id = "survey-save-status";

saveStatus.setAttribute("role", "status");

saveStatus.setAttribute("aria-live", "polite");

saveStatus.style.fontSize = "12px";

saveStatus.style.margin = "12px 0";

saveStatus.style.color = "#9eb5a3";

submitButton.before(saveStatus);


/* ==========================================
   6. GENERAL UTILITIES
========================================== */

function nowISO() {

    return new Date().toISOString();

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
            "Invalid stored participant data."
        );

    }

    return records;

}


function isValidRating(value) {

    return (

        Number.isInteger(value) &&

        value >= 1 &&

        value <= 5

    );

}


function getQuestionSignature() {

    return JSON.stringify(questions);

}


/* ==========================================
   7. VALIDATE PARTICIPANT IDENTITY
========================================== */

function matchesParticipant(record) {

    return (

        record.experimentID ===
        activeParticipant.experimentID &&

        record.participantID ===
        activeParticipant.participantID &&

        record.condition ===
        activeParticipant.condition &&

        record.dataset ===
        activeParticipant.dataset

    );

}


function validateRegistration() {

    const registrations =
        readStorage(REGISTRATION_KEY);


    const matches =
        registrations.filter(record =>

            record.participantID ===
            activeParticipant.participantID

        );


    if (

        matches.length !== 1 ||

        !matchesParticipant(matches[0]) ||

        !matches[0].questionnaireCompleted ||

        matches[0].allocationStatus !== "assigned"

    ) {

        throw new Error(

            "The participant registration " +

            "could not be verified."

        );

    }

}


/* ==========================================
   8. RETRIEVE EXPERIMENT RECORD
========================================== */

function getParticipantRecord() {

    const records =
        readStorage(RESULTS_KEY);


    const matchingIndexes = [];


    records.forEach((record, index) => {

        if (

            record.experimentID === experimentID ||

            record.participantID ===
            activeParticipant.participantID

        ) {

            matchingIndexes.push(index);

        }

    });


    if (matchingIndexes.length !== 1) {

        throw new Error(

            "A unique participant record " +

            "could not be found."

        );

    }


    const index = matchingIndexes[0];

    const record = records[index];


    if (!matchesParticipant(record)) {

        throw new Error(

            "The saved experiment does not match " +

            "the active participant."

        );

    }


    if (

        record.recordVersion !== 3 ||

        !Number.isInteger(record.revision)

    ) {

        throw new Error(

            "An incompatible experiment record was found."

        );

    }


    /* Verify that both experimental sessions
       have been successfully submitted. */

    if (

        !record.completed ||

        !record.day1CompletedAt ||

        !record.delayedStartedAt ||

        !record.day2CompletedAt ||

        !Array.isArray(record.immediateResults) ||

        !Array.isArray(record.delayedResults) ||

        record.immediateResults.length !== 6 ||

        record.delayedResults.length !== 6

    ) {

        throw new Error(

            "Please complete both experimental " +

            "sessions before accessing the final survey."

        );

    }


    return {

        records,

        index,

        record

    };

}


/* ==========================================
   9. LOAD ACTIVE PARTICIPANT
========================================== */

function loadParticipant() {

    activeParticipant = JSON.parse(

        sessionStorage.getItem(SESSION_KEY)

        || "null"

    );


    if (

        !activeParticipant ||

        !activeParticipant.experimentID ||

        !/^P[0-9]{3}$/.test(

            activeParticipant.participantID

        ) ||

        !["WR", "NR"].includes(

            activeParticipant.condition

        ) ||

        !["6A", "6B"].includes(

            activeParticipant.dataset

        )

    ) {

        throw new Error(

            "No valid active participant found. " +

            "Please return to participant login."

        );

    }


    experimentID =
        activeParticipant.experimentID;


    validateRegistration();


    const savedData =
        getParticipantRecord();


    participant =
        savedData.record;


    participantDisplay.textContent =

        "Participant: " +

        participant.participantID;


    if (participant.surveyCompleted) {

        showCompletion();

        return false;

    }


    return true;

}


/* ==========================================
   10. RESTORE UNFINISHED SURVEY
========================================== */

function restoreSurveyDraft() {

    answers = {};

    commentsInput.value = "";


    const draft =
        participant.surveyDraft;


    if (!draft) {

        return;

    }


    /* Prevent old answers from being assigned
       to different survey questions. */

    if (

        draft.version !== SURVEY_VERSION ||

        draft.questionSignature !==
        getQuestionSignature()

    ) {

        throw new Error(

            "The survey questions have changed " +

            "since this survey was started. " +

            "Please contact the researcher."

        );

    }


    questions.forEach(question => {

        const value =
            draft.answers?.[question.id];


        if (isValidRating(value)) {

            answers[question.id] = value;

        }

    });


    commentsInput.value =

        typeof draft.additionalComments === "string"

            ? draft.additionalComments

            : "";


    updateSaveStatus(

        "✓ Previous survey progress restored",

        "saved"

    );

}


/* ==========================================
   11. GENERATE SURVEY QUESTIONS
========================================== */

function renderQuestions() {

    questionsContainer.innerHTML = "";


    questions.forEach((question, index) => {

        const card =
            document.createElement("section");

        card.className = "survey-card";


        /* Question number */

        const number =
            document.createElement("p");

        number.className = "question-number";

        number.textContent =
            "Question " + (index + 1);


        /* Question text */

        const heading =
            document.createElement("h2");

        heading.textContent =
            question.text;

        heading.id =
            "heading-" + question.id;


        /* Rating options */

        const ratingOptions =
            document.createElement("div");

        ratingOptions.className =
            "rating-options";

        ratingOptions.setAttribute(

            "role",

            "group"

        );

        ratingOptions.setAttribute(

            "aria-labelledby",

            heading.id

        );


        /* Generate five rating buttons */

        for (let value = 1; value <= 5; value++) {

            const button =
                document.createElement("button");


            button.type = "button";

            button.className = "rating-option";

            button.textContent = value;

            button.dataset.value = value;


            const selected =

                answers[question.id] === value;


            button.classList.toggle(

                "selected",

                selected

            );


            button.setAttribute(

                "aria-label",

                value + " out of 5"

            );


            button.setAttribute(

                "aria-pressed",

                String(selected)

            );


            button.addEventListener("click", () => {

                if (

                    !surveyReady ||

                    submitting ||

                    storageConflict

                ) {

                    return;

                }


                selectAnswer(

                    question.id,

                    value,

                    ratingOptions

                );

            });


            ratingOptions.appendChild(button);

        }


        /* Rating scale labels */

        const labels =
            document.createElement("div");


        labels.className =
            "survey-rating-labels";


        labels.innerHTML =

            "<span>Strongly disagree</span>" +

            "<span>Strongly agree</span>";


        card.appendChild(number);

        card.appendChild(heading);

        card.appendChild(ratingOptions);

        card.appendChild(labels);


        questionsContainer.appendChild(card);

    });


    updateProgress();

}


/* ==========================================
   12. SELECT SURVEY ANSWER
========================================== */

function selectAnswer(

    questionID,

    value,

    ratingOptions

) {

    if (!isValidRating(value)) {

        return;

    }


    answers[questionID] = value;


    const buttons =
        ratingOptions.querySelectorAll(

            ".rating-option"

        );


    buttons.forEach(button => {

        const selected =

            Number(button.dataset.value) === value;


        button.classList.toggle(

            "selected",

            selected

        );


        button.setAttribute(

            "aria-pressed",

            String(selected)

        );

    });


    updateProgress();

    autoSaveSurvey();

}


/* ==========================================
   13. UPDATE SURVEY PROGRESS
========================================== */

function updateProgress() {

    const answered =
        questions.filter(question =>

            isValidRating(
                answers[question.id]
            )

        ).length;


    const total =
        questions.length;


    const percentage =

        total > 0

            ? answered / total * 100

            : 0;


    progressText.textContent =

        answered + " / " + total;


    progressBar.style.width =

        percentage + "%";


    submitButton.disabled =

        !surveyReady ||

        submitting ||

        storageConflict ||

        total === 0 ||

        answered !== total;

}


/* ==========================================
   14. UPDATE AUTOMATIC SAVE INDICATOR
========================================== */

function updateSaveStatus(message, state) {

    saveStatus.textContent = message;


    saveStatus.style.color =

        state === "error"

            ? "#e99a9a"

            : state === "saving"

                ? "#b6bdca"

                : "#9eb5a3";

}


/* ==========================================
   15. SAVE PARTICIPANT RECORD
========================================== */

function persistSurveyRecord(updatedRecord) {

    if (storageConflict) {

        throw new Error(

            "This survey is no longer current."

        );

    }


    validateRegistration();


    const savedData =
        getParticipantRecord();


    const existing =
        savedData.record;


    if (existing.surveyCompleted) {

        participant = existing;

        showCompletion();

        return false;

    }


    /* Prevent an older page from overwriting
       a newer version of the same survey. */

    if (existing.revision !== participant.revision) {

        storageConflict = true;

        throw new Error(

            "Your survey has changed in another page. " +

            "Please return to participant login."

        );

    }


    const newRecord = {

        ...updatedRecord,

        revision: existing.revision + 1,

        savedAt: nowISO()

    };


    savedData.records[savedData.index] =
        newRecord;


    /* Save before displaying a success message */

    localStorage.setItem(

        RESULTS_KEY,

        JSON.stringify(savedData.records)

    );


    participant = newRecord;


    return true;

}


/* ==========================================
   16. SAVE UNFINISHED SURVEY DRAFT
========================================== */

function saveSurveyDraft() {

    if (

        !surveyReady ||

        submitting ||

        storageConflict ||

        !participant ||

        participant.surveyCompleted

    ) {

        return;

    }


    const validAnswers = {};


    questions.forEach(question => {

        if (isValidRating(answers[question.id])) {

            validAnswers[question.id] =
                answers[question.id];

        }

    });


    const updatedRecord = {

        ...participant,


        surveyStartedAt:

            participant.surveyStartedAt ||

            nowISO(),


        surveyDraft: {

            version: SURVEY_VERSION,

            questionSignature:
                getQuestionSignature(),

            answers: validAnswers,

            additionalComments:
                commentsInput.value,

            updatedAt: nowISO()

        }

    };


    if (persistSurveyRecord(updatedRecord)) {

        errorMessage.textContent = "";


        updateSaveStatus(

            "✓ Survey progress saved",

            "saved"

        );

    }

}


/* ==========================================
   17. HANDLE STORAGE ERRORS
========================================== */

function handleSaveError(error) {

    console.error(error);


    errorMessage.textContent =

        error.message +

        " Please ask the researcher for assistance.";


    updateSaveStatus(

        "Survey progress could not be saved",

        "error"

    );


    if (storageConflict) {

        surveyReady = false;

        disableSurveyControls();

    }


    updateProgress();

}


/* ==========================================
   18. AUTOMATIC SURVEY SAVING
========================================== */

function autoSaveSurvey() {

    if (

        !surveyReady ||

        submitting ||

        storageConflict

    ) {

        return;

    }


    try {

        saveSurveyDraft();

    } catch (error) {

        handleSaveError(error);

    }

}


/* Save optional comments as they are typed */

commentsInput.addEventListener(

    "input",

    autoSaveSurvey

);


/* ==========================================
   19. ENABLE / DISABLE SURVEY CONTROLS
========================================== */

function disableSurveyControls() {

    questionsContainer.querySelectorAll(

        ".rating-option"

    ).forEach(button => {

        button.disabled = true;

    });


    commentsInput.disabled = true;

    submitButton.disabled = true;

}


function enableSurveyControls() {

    questionsContainer.querySelectorAll(

        ".rating-option"

    ).forEach(button => {

        button.disabled = false;

    });


    commentsInput.disabled = false;

    updateProgress();

}


/* ==========================================
   20. FINAL SURVEY SUBMISSION
========================================== */

surveyForm.addEventListener("submit", event => {

    event.preventDefault();


    if (

        !surveyReady ||

        !participant ||

        submitting ||

        storageConflict

    ) {

        return;

    }


    errorMessage.textContent = "";


    const allAnswered =

        questions.length > 0 &&

        questions.every(question =>

            isValidRating(
                answers[question.id]
            )

        );


    if (!allAnswered) {

        errorMessage.textContent =

            "Please answer all questions.";


        return;

    }


    submitting = true;

    disableSurveyControls();


    try {

        const updatedRecord = {

            ...participant,


            /* Survey version */

            surveyVersion:
                SURVEY_VERSION,


            /* Final survey responses */

            surveyAnswers:

                questions.map(question => ({

                    questionID: question.id,

                    questionText: question.text,

                    answer: answers[question.id]

                })),


            /* Optional comments */

            additionalComments:
                commentsInput.value.trim(),


            /* Survey timestamps */

            surveyStartedAt:

                participant.surveyStartedAt ||

                nowISO(),


            surveyCompletedAt:
                nowISO(),


            /* Completion status */

            surveyCompleted: true

        };


        /* Remove temporary draft after submission */

        delete updatedRecord.surveyDraft;


        /* Persist final survey answers */

        if (persistSurveyRecord(updatedRecord)) {

            showCompletion();

        }


    } catch (error) {

        console.error(error);


        errorMessage.textContent =

            "Unable to submit your survey. " +

            error.message +

            " Please ask the researcher for assistance.";


        updateSaveStatus(

            "Survey submission failed",

            "error"

        );


    } finally {

        submitting = false;


        if (surveyReady && !storageConflict) {

            enableSurveyControls();

        }

    }

});


/* ==========================================
   21. SHOW FINAL COMPLETION SCREEN
========================================== */

function showCompletion() {

    surveyReady = false;

    submitting = false;


    disableSurveyControls();


    surveySection.hidden = true;

    completionSection.hidden = false;


    completedParticipant.textContent =

        participant.participantID;


    /* End the active participant session */

    try {

        const currentSession = JSON.parse(

            sessionStorage.getItem(SESSION_KEY)

            || "null"

        );


        if (

            currentSession &&

            currentSession.experimentID === experimentID

        ) {

            sessionStorage.removeItem(SESSION_KEY);

        }

    } catch (error) {

        console.error(

            "Unable to clear active session:",

            error

        );

    }


    window.scrollTo(0, 0);

}


/* ==========================================
   22. SAVE BEFORE LEAVING THE SURVEY
========================================== */

window.addEventListener("pagehide", () => {

    if (

        surveyReady &&

        !submitting &&

        !storageConflict

    ) {

        try {

            saveSurveyDraft();

        } catch (error) {

            console.error(error);

        }

    }

});


/* ==========================================
   23. SAVE WHEN BROWSER BECOMES HIDDEN
========================================== */

document.addEventListener(

    "visibilitychange",

    () => {

        if (

            document.hidden &&

            surveyReady &&

            !submitting &&

            !storageConflict

        ) {

            autoSaveSurvey();

        }

    }

);


/* ==========================================
   24. PREVENT STALE PAGE RESTORATION
========================================== */

window.addEventListener("pageshow", event => {

    if (event.persisted) {

        window.location.reload();

    }

});


/* ==========================================
   25. DETECT EXTERNAL STORAGE CHANGES
========================================== */

window.addEventListener("storage", event => {

    if (

        !surveyReady ||

        !participant ||

        ![RESULTS_KEY, REGISTRATION_KEY, null]

            .includes(event.key)

    ) {

        return;

    }


    try {

        validateRegistration();


        const savedData =
            getParticipantRecord();


        const existing =
            savedData.record;


        if (existing.surveyCompleted) {

            participant = existing;

            showCompletion();

            return;

        }


        if (existing.revision !== participant.revision) {

            throw new Error(

                "This survey has been modified " +

                "in another page. " +

                "Please return to participant login."

            );

        }


    } catch (error) {

        storageConflict = true;

        surveyReady = false;

        disableSurveyControls();

        handleSaveError(error);

    }

});


/* ==========================================
   26. INITIALIZE FINAL SURVEY
========================================== */

function initializeSurvey() {

    submitButton.disabled = true;

    errorMessage.textContent = "";


    try {

        const validParticipant =
            loadParticipant();


        if (!validParticipant) {

            return;

        }


        restoreSurveyDraft();


        surveyReady = true;


        renderQuestions();

        enableSurveyControls();


        /* Record the beginning of the survey */

        autoSaveSurvey();


    } catch (error) {

        console.error(error);


        surveyReady = false;


        disableSurveyControls();


        errorMessage.textContent =

            error.message +

            " Please ask the researcher for assistance.";

    }

}


/* ==========================================
   27. START APPLICATION
========================================== */

initializeSurvey();
